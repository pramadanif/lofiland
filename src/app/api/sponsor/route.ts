// Gas on us: the game pays the gas for its own on-chain moments, so a new
// player with an empty wallet can still light the Well of Light, post a
// score or claim a plush. The browser sends the transaction's commands
// (no gas data); we check that every command is one of our own calls
// on our package, wrap it with one of the sponsor's gas coins and sign as
// the gas owner. The player's wallet signs too, and the game executes it
// with both signatures. Donations themselves are never sponsored: the
// player's own SUI goes to Lofi Foundation on mainnet; only recording that
// gift (and its PatronLantern) on testnet is.
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { Transaction } from '@mysten/sui/transactions';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { fromBase64, toBase64 } from '@mysten/sui/utils';
import deployment from '../../../sui/deployment.json';

export const runtime = 'nodejs';

const ALLOWED = new Set(['den::light_well', 'arena::submit_score', 'plush::claim_plush', 'tycoon::open_mine', 'tycoon::claim', 'tycoon::upgrade', 'donate::record_mainnet_gift', 'lofimon::open', 'lofimon::save']);
// the first package and its upgrades (Cave Tycoon's mines; then mainnet gifts; then Lofimon)
const D = deployment as { packageId: string; tycoonPackage?: string; giftPackage?: string; lofimonPackage?: string };
const PACKAGES = new Set([D.packageId, D.tycoonPackage, D.giftPackage, D.lofimonPackage].filter(Boolean));
const PER_DAY = 25; // sponsored transactions per address per day
const PER_IP_DAY = 80; // and per IP, so fresh addresses (Guest Passes are free to make) can't drain the station
const PER_CHAIN_DAY = Number(process.env.SPONSOR_DAILY_CAP) || 600; // and for everyone together per Sui epoch (about a day), counted on chain
const BUDGET = 30_000_000; // 0.03 SUI, far more than any of them needs
const COIN_LOCK_MS = 30_000; // a gas coin is held this long so two transactions never share it

const client = new SuiGrpcClient({ network: deployment.network as 'testnet', baseUrl: 'https://fullnode.testnet.sui.io:443' });
const busy = new Map<string, number>();
const daily = new Map<string, { day: string; n: number }>();

// What the station has paid for this epoch, read from the chain itself, so a restarted or second
// server instance can't forget it: how many transactions, and how many per player. Read at most
// every 20 s and carried on from the last page; `recent` covers what the indexer hasn't seen yet.
const GRAPHQL = 'https://graphql.testnet.sui.io/graphql';
const SEEN_MS = 20_000;
type Seen = { epoch: number; since: number; cursor: string | null; total: number; by: Map<string, number>; at: number };
type Page = { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: { sender: { address: string } | null; gasInput: { gasSponsor: { address: string } | null } | null }[] };
let seen: Seen | null = null, looking: Promise<void> | null = null;
let recent: { who: string; at: number }[] = [];

async function gql<T>(query: string): Promise<T> {
  const r = await fetch(GRAPHQL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }), cache: 'no-store', signal: AbortSignal.timeout(4000) });
  const j = await r.json();
  if (j.errors) throw new Error(j.errors[0]?.message || 'graphql');
  return j.data;
}
async function look(station: string) {
  const { epoch } = await gql<{ epoch: { epochId: number; checkpoints: { nodes: { sequenceNumber: number }[] } } }>('{ epoch { epochId checkpoints(first: 1) { nodes { sequenceNumber } } } }');
  const s: Seen = seen?.epoch === epoch.epochId ? { ...seen, by: new Map(seen.by) } : { epoch: epoch.epochId, since: epoch.checkpoints.nodes[0].sequenceNumber, cursor: null, total: 0, by: new Map(), at: 0 };
  for (let i = 0; i < 30 && s.total < PER_CHAIN_DAY; i++) {
    const { transactions: t } = await gql<{ transactions: Page }>(`{ transactions(first: 50${s.cursor ? `, after: ${JSON.stringify(s.cursor)}` : ''}, filter: { affectedAddress: "${station}", afterCheckpoint: ${s.since} }) { pageInfo { hasNextPage endCursor } nodes { sender { address } gasInput { gasSponsor { address } } } } }`);
    for (const n of t.nodes) {
      const who = n.sender?.address;
      if (!who || who === station || n.gasInput?.gasSponsor?.address !== station) continue;
      s.total++;
      s.by.set(who, (s.by.get(who) ?? 0) + 1);
    }
    if (t.pageInfo.endCursor) s.cursor = t.pageInfo.endCursor;
    if (!t.pageInfo.hasNextPage) break;
  }
  s.at = Date.now();
  seen = s;
}
async function spent(station: string, who: string) {
  if (!seen || Date.now() - seen.at > SEEN_MS) {
    looking ??= look(station).finally(() => { looking = null; });
    await looking.catch(() => {}); // the chain can't be read: the counts below still hold on this instance
  }
  recent = recent.filter((r) => r.at > Date.now() - 2 * SEEN_MS);
  return { all: (seen?.total ?? 0) + recent.length, mine: (seen?.by.get(who) ?? 0) + recent.filter((r) => r.who === who).length };
}

function sponsor() {
  const key = process.env.SPONSOR_SECRET_KEY;
  return key ? Ed25519Keypair.fromSecretKey(key) : null;
}
const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function GET() {
  return Response.json({ enabled: !!sponsor() });
}

export async function POST(req: Request) {
  const kp = sponsor();
  if (!kp) return fail('gas sponsorship is off on this server', 503);
  let body: { kind?: string; sender?: string };
  try { body = await req.json(); } catch { return fail('bad JSON'); }
  const { kind, sender } = body;
  if (typeof sender !== 'string' || !/^0x[0-9a-fA-F]{1,64}$/.test(sender)) return fail('sender must be a Sui address');
  if (typeof kind !== 'string') return fail('kind must be base64 transaction-kind bytes');

  let tx: Transaction;
  try { tx = Transaction.fromKind(fromBase64(kind)); } catch { return fail('not a transaction kind'); }
  const commands = tx.getData().commands;
  const ok = commands.length > 0 && commands.every((c) => c.$kind === 'MoveCall' && c.MoveCall
    && PACKAGES.has(c.MoveCall.package) && ALLOWED.has(`${c.MoveCall.module}::${c.MoveCall.function}`));
  if (!ok) return fail('only Lofiland\'s own calls are sponsored');

  const who = sender.toLowerCase(), day = new Date().toISOString().slice(0, 10);
  const ip = `ip:${(req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim()}`;
  const count = (k: string) => { const r = daily.get(k); return r?.day === day ? r : { day, n: 0 }; };
  const today = count(who), fromIp = count(ip);
  if (today.n >= PER_DAY || fromIp.n >= PER_IP_DAY) return fail('that\'s today\'s free gas used up; your own wallet can still pay', 429);

  // a gas coin nobody else is using right now
  const station = kp.toSuiAddress();
  const [used, { objects }] = await Promise.all([spent(station, `0x${who.slice(2).padStart(64, '0')}`), client.listCoins({ owner: station, coinType: '0x2::sui::SUI' })]);
  if (used.mine >= PER_DAY || used.all >= PER_CHAIN_DAY) return fail('that\'s today\'s free gas used up; your own wallet can still pay', 429);
  const now = Date.now();
  const coin = objects.find((c) => BigInt(c.balance) > BigInt(BUDGET) && (busy.get(c.objectId) ?? 0) < now);
  if (!coin) return fail('the gas station is busy, try again in a few seconds', 503);
  busy.set(coin.objectId, now + COIN_LOCK_MS);

  try {
    tx.setSender(who);
    tx.setGasOwner(kp.toSuiAddress());
    tx.setGasPayment([{ objectId: coin.objectId, version: coin.version, digest: coin.digest }]);
    tx.setGasBudget(BUDGET);
    const bytes = await tx.build({ client });
    const { signature } = await kp.signTransaction(bytes);
    today.n++;
    fromIp.n++;
    daily.set(who, today);
    daily.set(ip, fromIp);
    recent.push({ who: `0x${who.slice(2).padStart(64, '0')}`, at: Date.now() });
    return Response.json({ bytes: toBase64(bytes), sponsorSignature: signature });
  } catch (e) {
    busy.delete(coin.objectId);
    return fail(`couldn't build the transaction: ${String((e as Error)?.message || e).slice(0, 160)}`, 500);
  }
}

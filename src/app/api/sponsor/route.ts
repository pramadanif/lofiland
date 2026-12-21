// Gas on us: the game pays the gas for its own on-chain moments, so a new
// player with an empty wallet can still light the Well of Light, post a
// score or claim a plush. The browser sends the transaction's commands
// (no gas data); we check that every command is one of those three calls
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

const ALLOWED = new Set(['den::light_well', 'arena::submit_score', 'plush::claim_plush', 'tycoon::open_mine', 'tycoon::claim', 'tycoon::upgrade', 'donate::record_mainnet_gift']);
// the first package and its upgrades (Cave Tycoon's mines; then mainnet gifts)
const D = deployment as { packageId: string; tycoonPackage?: string; giftPackage?: string };
const PACKAGES = new Set([D.packageId, D.tycoonPackage, D.giftPackage].filter(Boolean));
const PER_DAY = 25; // sponsored transactions per address per day
const PER_IP_DAY = 80; // and per IP, so fresh addresses can't drain the station
const BUDGET = 30_000_000; // 0.03 SUI, far more than any of the three needs
const COIN_LOCK_MS = 30_000; // a gas coin is held this long so two transactions never share it

const client = new SuiGrpcClient({ network: deployment.network as 'testnet', baseUrl: 'https://fullnode.testnet.sui.io:443' });
const busy = new Map<string, number>();
const daily = new Map<string, { day: string; n: number }>();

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
  const now = Date.now();
  const { objects } = await client.listCoins({ owner: kp.toSuiAddress(), coinType: '0x2::sui::SUI' });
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
    return Response.json({ bytes: toBase64(bytes), sponsorSignature: signature });
  } catch (e) {
    busy.delete(coin.objectId);
    return fail(`couldn't build the transaction: ${String((e as Error)?.message || e).slice(0, 160)}`, 500);
  }
}

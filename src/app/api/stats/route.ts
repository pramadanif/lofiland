// Lofiland's own numbers on Sui, counted from the package's events on testnet: how many different wallets have
// played on chain, scores posted, Well lights, Cave Tycoon mines, plushies won, and gifts to Lofi Foundation made
// from inside the park (real SUI on mainnet, each recorded here with its mainnet digest). Shown in the Sui panel and
// open to anyone at /api/stats. Read at most once a minute.
import D from '../../../sui/deployment.json';

export const runtime = 'nodejs';
export const maxDuration = 30;

const GRAPHQL = 'https://graphql.testnet.sui.io/graphql';
const FRESH_MS = 60_000;
const PAGES = 20; // up to 1,000 of each event
// an event's type carries the package version that first defined it: the original for most, an upgrade for the newer ones
const TYPES = {
  scores: `${D.packageId}::arena::ScoreSubmitted`, lights: `${D.packageId}::den::WellLit`, mines: `${D.tycoonPackage}::tycoon::MineOpened`,
  plushies: `${D.packageId}::plush::PlushWon`, gifts: `${D.giftPackage}::donate::MainnetGiftRecorded`,
} as const;

type Stats = { players: number; scores: number; lights: number; mines: number; plushies: number; gifts: number; giftSui: number; at: string };
type Node = { sender: { address: string } | null; contents: { json: Record<string, string> } };
let cache: { stats: Stats; at: number } | null = null;
let loading: Promise<Stats> | null = null;

async function all(type: string) {
  const out: Node[] = [];
  let after: string | null = null;
  for (let i = 0; i < PAGES; i++) {
    const query: string = `{ events(first: 50${after ? `, after: ${JSON.stringify(after)}` : ''}, filter: { type: ${JSON.stringify(type)} }) { pageInfo { hasNextPage endCursor } nodes { sender { address } contents { json } } } }`;
    const r = await fetch(GRAPHQL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }), cache: 'no-store', signal: AbortSignal.timeout(10_000) });
    const j: { errors?: { message?: string }[]; data: { events: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: Node[] } } } = await r.json();
    if (j.errors) throw new Error(j.errors[0]?.message || 'graphql');
    out.push(...j.data.events.nodes);
    if (!j.data.events.pageInfo.hasNextPage) break;
    after = j.data.events.pageInfo.endCursor;
  }
  return out;
}

async function load(): Promise<Stats> {
  const [scores, lights, mines, plushies, gifts] = await Promise.all(Object.values(TYPES).map(all));
  const wallets = new Set<string>();
  for (const n of [...scores, ...lights, ...mines, ...plushies, ...gifts]) {
    const who = n.contents.json.player || n.contents.json.donor || n.sender?.address;
    if (who) wallets.add(who);
  }
  const giftSui = gifts.reduce((s, n) => s + Number(n.contents.json.amount || 0) / 1e9, 0);
  return { players: wallets.size, scores: scores.length, lights: lights.length, mines: mines.length, plushies: plushies.length, gifts: gifts.length, giftSui: Math.round(giftSui * 100) / 100, at: new Date().toISOString() };
}

export async function GET() {
  if (!cache || Date.now() - cache.at > FRESH_MS) {
    loading ??= load().then((stats) => { cache = { stats, at: Date.now() }; return stats; }).finally(() => { loading = null; });
    try { await loading; } catch (e) { if (!cache) return Response.json({ error: String(e) }, { status: 502 }); }
  }
  return Response.json(cache!.stats, { headers: { 'cache-control': 'public, max-age=30, s-maxage=60' } });
}

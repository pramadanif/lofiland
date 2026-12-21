// What Lofi Foundation's official donation address has received, read live
// from Sui mainnet: every SUI and USDC gift ever sent to it (from anyone, not
// only from this game), and the latest few. The Well of Light shows the
// total and lights up when a new gift lands (src/game/fun/foundation.js).
// The first call reads the address's whole history (a few hundred
// transactions, newest page first); after that only what's new since the
// last look, at most once a minute.
import { after } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 60; // the very first read walks the address's whole history (about 10 s)

// published on donate.lofifoundation.com
const FOUNDATION = '0xb1a99b2135e594ed62506352a79362a146dda11398cacb187cb42533b66ce69c';
const GRAPHQL = 'https://graphql.mainnet.sui.io/graphql';
const FRESH_MS = 60_000;
const PAGES = 40; // 2,000 transactions: far more than the address has

type Gift = { coin: 'SUI' | 'USDC'; amount: number; at: string; digest: string };
type Node = { digest: string; effects: { timestamp: string; balanceChanges: { nodes: { owner: { address: string } | null; amount: string; coinType: { repr: string } }[] } } };

const st = { sui: 0, usdc: 0, gifts: 0, latest: [] as Gift[], head: null as string | null, at: 0, loading: null as Promise<void> | null };

async function gql(query: string) {
  const r = await fetch(GRAPHQL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }), cache: 'no-store' });
  const j = await r.json();
  if (j.errors) throw new Error(j.errors[0]?.message || 'graphql');
  return j.data.transactions as { pageInfo: { hasPreviousPage: boolean; hasNextPage: boolean; startCursor: string | null; endCursor: string | null }; nodes: Node[] };
}
const FIELDS = `pageInfo { hasPreviousPage hasNextPage startCursor endCursor } nodes { digest effects { timestamp balanceChanges { nodes { owner { address } amount coinType { repr } } } } }`;

// the gifts in a page of transactions, oldest first: money arriving at the address
function giftsIn(nodes: Node[]) {
  const out: Gift[] = [];
  for (const n of nodes)
    for (const c of n.effects.balanceChanges.nodes) {
      if (c.owner?.address !== FOUNDATION || c.amount.startsWith('-')) continue;
      const coin = c.coinType.repr.endsWith('::sui::SUI') ? 'SUI' : c.coinType.repr.endsWith('::usdc::USDC') ? 'USDC' : null;
      if (coin) out.push({ coin, amount: Number(c.amount) / (coin === 'SUI' ? 1e9 : 1e6), at: n.effects.timestamp, digest: n.digest });
    }
  return out;
}
function add(gifts: Gift[]) {
  for (const g of gifts) {
    if (g.coin === 'SUI') st.sui += g.amount; else st.usdc += g.amount;
    st.gifts++;
  }
  st.latest = [...gifts.slice().reverse(), ...st.latest].slice(0, 8);
}

async function refresh() {
  if (st.head === null) {
    // the whole history, newest page first
    const pages: Gift[][] = [];
    let before: string | null = null;
    for (let i = 0; i < PAGES; i++) {
      const t = await gql(`{ transactions(last: 50${before ? `, before: ${JSON.stringify(before)}` : ''}, filter: { affectedAddress: ${JSON.stringify(FOUNDATION)} }) { ${FIELDS} } }`);
      if (i === 0) st.head = t.pageInfo.endCursor;
      pages.unshift(giftsIn(t.nodes));
      if (!t.pageInfo.hasPreviousPage) break;
      before = t.pageInfo.startCursor;
    }
    st.sui = st.usdc = st.gifts = 0;
    st.latest = [];
    add(pages.flat());
  } else {
    // just what's new
    for (let i = 0; i < 5; i++) {
      const t = await gql(`{ transactions(first: 50, after: ${JSON.stringify(st.head)}, filter: { affectedAddress: ${JSON.stringify(FOUNDATION)} }) { ${FIELDS} } }`);
      add(giftsIn(t.nodes));
      if (t.pageInfo.endCursor) st.head = t.pageInfo.endCursor;
      if (!t.pageInfo.hasNextPage) break;
    }
  }
  st.at = Date.now();
}

export async function GET() {
  if (Date.now() - st.at > FRESH_MS) {
    const job = (st.loading ??= refresh().catch((e) => { console.warn('foundation:', e); }).finally(() => { st.loading = null; }));
    // only the very first read waits; after that the last totals go out while new gifts are read, and after() keeps
    // the function alive until that read is done (on Vercel it would otherwise be frozen as soon as it answers)
    if (!st.at) await job;
    else after(job);
  }
  if (!st.at) return Response.json({ error: 'Sui mainnet is out of reach just now' }, { status: 503 });
  return Response.json(
    { address: FOUNDATION, sui: Math.round(st.sui), usdc: Math.round(st.usdc), gifts: st.gifts, latest: st.latest, at: st.at },
    { headers: { 'cache-control': 'public, s-maxage=60, stale-while-revalidate=300' } },
  );
}

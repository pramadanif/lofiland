// The score and prize attestor. The game asks here before posting a score
// to an arena's on-chain leaderboard or claiming a Giant Claw plush; we
// check what we can, then sign exactly the bytes the Move contract rebuilds
// (see move/lofiglow/README.md) with the ed25519 key whose public half is
// set on the ArenaRegistry and the PlushMachine.
//
// Arenas marked `verify`, and every Lofi Arcade cabinet, go further: the
// round comes with its seed (sealed by /api/round) and its recorded inputs,
// and we play it again here with the game's own code (src/game/arenas/
// replay.js, src/game/arcade/kit.js). The score is signed only if the
// replay reaches exactly the same number.
//
// Gifts: the player sends real SUI to Lofi Foundation on mainnet; here we read
// that transaction on mainnet, and if it succeeded, came from this player and
// paid the Foundation, we sign (player, amount, digest) so
// `donate::record_mainnet_gift` can give them a PatronLantern on testnet. The
// contract records the digest, so one gift lights one lantern.
//
// What this does not prove: that a human, rather than a bot, pressed the
// keys. Scores above an arena's maxScore are refused, every address is
// rate-limited, and the rarest plushies are capped per day.
import { createHash, createPrivateKey, randomBytes, sign, timingSafeEqual } from 'node:crypto';
import * as THREE from 'three';
import deployment from '../../../sui/deployment.json';
import arenas from '../../../game/arenas/registry.js';
import { replay, STEP } from '../../../game/arenas/replay.js';
import cabinets from '../../../game/arcade/registry.js';
import rides from '../../../game/rides/games.js';
import { replay as replayCabinet } from '../../../game/arcade/kit.js';
import { sealSeed } from '../../../sui/seal';
import { fromBase58 } from '@mysten/sui/utils';

export const runtime = 'nodejs';
export const maxDuration = 30; // a replayed round, or a look at mainnet for a gift

const SCORE_DOMAIN = Buffer.from('LOFIGLOW_SCORE_V1', 'ascii');
const PLUSH_DOMAIN = Buffer.from('LOFIGLOW_PLUSH_V1', 'ascii');
const GIFT_DOMAIN = Buffer.from('LOFIGLOW_GIFT_V1', 'ascii');
const MAINNET_GRAPHQL = 'https://graphql.mainnet.sui.io/graphql';
const SUI_TYPE = '0x0000000000000000000000000000000000000000000000000000000000000002::sui::SUI';
const PKCS8_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');
const TTL_MS = 5 * 60_000;

// the Den's own games plus every community arena, by on-chain slug
type Spec = { id: string; maxScore: number; duration: number; size?: number; verify?: boolean; setup: unknown };
const MAX_SCORE: Record<string, number> = { 'snowball-smash': 1500, 'gift-catch': 1500 };
const SPECS: Record<string, Spec> = {};
for (const a of arenas as Spec[]) { MAX_SCORE[a.id] = a.maxScore; SPECS[a.id] = a; }
type Cabinet = { id: string; maxScore: number; maxTicks: number };
const CABINETS: Record<string, Cabinet> = {};
for (const c of [...cabinets, ...rides] as Cabinet[]) { MAX_SCORE[c.id] = c.maxScore; CABINETS[c.id] = c; } // rides replay the same way
const usedRounds = new Set<string>(); // a sealed seed backs one score only

// per address: when it last got a score signed, and today's plush claims by kind
const lastScore = new Map<string, number>();
const plushToday = new Map<string, { day: string; kinds: number[] }>();
const PLUSH_PER_DAY = [6, 4, 3, 2, 1]; // common … legendary
const PLUSH_IP = 5; // times that, for everyone on one network
const SCORE_GAP_MS = 8_000;

const u64 = (n: bigint | number) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
const address = (a: string) => Buffer.from(a.toLowerCase().replace(/^0x/, '').padStart(64, '0'), 'hex');
const isAddress = (a: unknown): a is string => typeof a === 'string' && /^0x[0-9a-fA-F]{1,64}$/.test(a);

function signer() {
  const secret = process.env.ATTESTOR_SECRET_KEY;
  if (!secret) return null;
  const key = createPrivateKey({ key: Buffer.concat([PKCS8_PREFIX, Buffer.from(secret, 'base64')]), format: 'der', type: 'pkcs8' });
  return (msg: Buffer) => sign(null, msg, key).toString('base64');
}

const fail = (error: string, status = 400) => Response.json({ error }, { status });

// a transaction on mainnet: who sent it, whether it worked, and the SUI it paid Lofi Foundation
async function mainnetGift(digest: string) {
  const query = `{ transaction(digest: ${JSON.stringify(digest)}) { sender { address } effects { status balanceChanges { nodes { owner { address } amount coinType { repr } } } } } }`;
  const r = await fetch(MAINNET_GRAPHQL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }), cache: 'no-store' });
  const t = (await r.json())?.data?.transaction;
  if (!t?.effects) return null;
  let mist = 0n;
  for (const c of t.effects.balanceChanges.nodes)
    if (c.owner?.address === deployment.foundation && c.coinType?.repr === SUI_TYPE) mist += BigInt(c.amount);
  return { sender: String(t.sender?.address || '').toLowerCase(), status: t.effects.status as string, mist };
}

export async function POST(req: Request) {
  const signMsg = signer();
  if (!signMsg) return fail('the attestor key is not configured on this server', 503);
  type Run = { seed: number; expires: number; token: string; ticks: number; presses: [number, string | null][]; held: [number, string][] | [number, number][] };
  let body: { kind?: string; player?: unknown; arena?: unknown; score?: unknown; plush?: unknown; round?: Run; digest?: unknown };
  try { body = await req.json(); } catch { return fail('bad JSON'); }
  const { player } = body;
  if (!isAddress(player)) return fail('player must be a Sui address');
  const who = player.toLowerCase();
  let nonce = randomBytes(8).readBigUInt64LE();
  const expiresMs = Date.now() + TTL_MS;

  if (body.kind === 'score') {
    const slug = String(body.arena);
    const arenaId = (deployment.arenas as Record<string, number>)[slug];
    const score = Number(body.score);
    if (arenaId === undefined) return fail('that arena is not on chain yet');
    if (!Number.isInteger(score) || score <= 0) return fail('score must be a positive whole number');
    if (score > (MAX_SCORE[slug] ?? 0)) return fail('that score is higher than this arena allows');
    // the rate limit comes before the replay, so a refused try never uses up its round
    const last = lastScore.get(who) ?? 0;
    if (Date.now() - last < SCORE_GAP_MS) return fail('slow down a little', 429);
    const spec = SPECS[slug], cabinet = CABINETS[slug];
    if (spec?.verify || cabinet) {
      // replay the round: the seed must be ours, fresh and unused, the length believable
      const run = body.round, secret = process.env.ATTESTOR_SECRET_KEY as string;
      if (!run || typeof run.seed !== 'number' || typeof run.token !== 'string') return fail('this arena needs the round to replay it');
      const want = Buffer.from(sealSeed(secret, slug, run.seed, run.expires), 'hex'), got = Buffer.from(run.token, 'hex');
      if (want.length !== got.length || !timingSafeEqual(want, got)) return fail('that round seed was not issued here');
      if (Date.now() > run.expires + 5 * 60_000) return fail('that round is too old to post');
      if (usedRounds.has(run.token)) return fail('that round has already been posted');
      let replayed = -1;
      if (cabinet) {
        // a cabinet round is its held buttons, run-length coded: [[mask, steps], ...]
        const held = run.held as unknown[];
        if (!Array.isArray(held) || held.length > 40_000 || !held.every((h) => Array.isArray(h) && h.length === 2 && Number.isInteger(h[0]) && h[0] >= 0 && h[0] < 64 && Number.isInteger(h[1]) && h[1] > 0)) return fail('that round looks wrong');
        try { replayed = replayCabinet(cabinet, run.seed, held as [number, number][]); } catch { return fail('the round could not be replayed'); }
      } else {
        if (!Number.isInteger(run.ticks) || run.ticks < 1 || run.ticks > (spec.duration + 2) / STEP) return fail('that round is the wrong length');
        if (!Array.isArray(run.presses) || !Array.isArray(run.held) || run.presses.length > 5000 || run.held.length > 5000) return fail('that round looks wrong');
        try { replayed = replay(THREE, spec as never, run, { radius: Math.min(7, Math.max(3, spec.size || 6)) }); } catch { return fail('the round could not be replayed'); }
      }
      if (replayed !== score) return fail(`that score doesn't match its replay (${replayed})`);
      usedRounds.add(run.token);
      // the nonce comes from the round itself, so the chain's used-nonce table refuses a second
      // post of the same round even if another server instance (with its own usedRounds) signs it
      nonce = createHash('sha256').update(run.token).digest().readBigUInt64LE();
    }
    lastScore.set(who, Date.now());
    const msg = Buffer.concat([SCORE_DOMAIN, u64(arenaId), address(who), u64(score), u64(nonce), u64(expiresMs)]);
    return Response.json({ arenaId, score, nonce: nonce.toString(), expiresMs, signature: signMsg(msg) });
  }

  if (body.kind === 'plush') {
    const kind = Number(body.plush);
    if (!Number.isInteger(kind) || kind < 0 || kind > 4) return fail('plush must be 0..4');
    const day = new Date().toISOString().slice(0, 10);
    const rec = plushToday.get(who);
    const today = rec?.day === day ? rec : { day, kinds: [0, 0, 0, 0, 0] };
    // a Guest Pass costs nothing to make, so a network has its own (wider) cap
    const ip = `ip:${(req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim()}`;
    const recIp = plushToday.get(ip), todayIp = recIp?.day === day ? recIp : { day, kinds: [0, 0, 0, 0, 0] };
    if (today.kinds[kind] >= PLUSH_PER_DAY[kind] || todayIp.kinds[kind] >= PLUSH_PER_DAY[kind] * PLUSH_IP) return fail('that is all of those for today, come back tomorrow', 429);
    today.kinds[kind]++;
    todayIp.kinds[kind]++;
    plushToday.set(ip, todayIp);
    plushToday.set(who, today);
    const msg = Buffer.concat([PLUSH_DOMAIN, Buffer.from([kind]), address(who), u64(nonce), u64(expiresMs)]);
    return Response.json({ plush: kind, nonce: nonce.toString(), expiresMs, signature: signMsg(msg) });
  }

  if (body.kind === 'gift') {
    const digest = String(body.digest || '');
    let raw: Uint8Array;
    try { raw = fromBase58(digest); } catch { return fail('digest must be a Sui transaction digest'); }
    if (raw.length !== 32) return fail('digest must be a Sui transaction digest');
    const gift = await mainnetGift(digest);
    if (!gift) return fail('that transaction is not on mainnet yet, try again in a moment', 404);
    if (gift.status !== 'SUCCESS') return fail('that transaction failed on mainnet');
    if (gift.sender !== who) return fail('that gift was sent from another address', 403);
    if (gift.mist <= 0n) return fail('that transaction did not send SUI to Lofi Foundation');
    const expiresMs = Date.now() + TTL_MS;
    const msg = Buffer.concat([GIFT_DOMAIN, address(who), u64(gift.mist), Buffer.from(raw), u64(expiresMs)]);
    return Response.json({ amount: gift.mist.toString(), digest: Buffer.from(raw).toString('base64'), expiresMs, signature: signMsg(msg) });
  }

  return fail('kind must be "score", "plush" or "gift"');
}

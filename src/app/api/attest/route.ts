// The score and prize attestor. The game asks here before posting a score
// to an arena's on-chain leaderboard or claiming a Giant Claw plush; we
// check what we can, then sign exactly the bytes the Move contract rebuilds
// (see move/lofiglow/README.md) with the ed25519 key whose public half is
// set on the ArenaRegistry and the PlushMachine.
//
// What this does not prove: that a human played the round. Scores above an
// arena's maxScore are refused and every address is rate-limited, and the
// rarest plushies are capped per day, but the round itself runs in the
// browser.
import { createPrivateKey, randomBytes, sign } from 'node:crypto';
import deployment from '../../../sui/deployment.json';
import arenas from '../../../game/arenas/registry.js';

export const runtime = 'nodejs';

const SCORE_DOMAIN = Buffer.from('LOFIGLOW_SCORE_V1', 'ascii');
const PLUSH_DOMAIN = Buffer.from('LOFIGLOW_PLUSH_V1', 'ascii');
const PKCS8_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');
const TTL_MS = 5 * 60_000;

// the Den's own games plus every community arena, by on-chain slug
const MAX_SCORE: Record<string, number> = { 'snowball-smash': 1500, 'gift-catch': 1500 };
for (const a of arenas as { id: string; maxScore: number }[]) MAX_SCORE[a.id] = a.maxScore;

// per address: when it last got a score signed, and today's plush claims by kind
const lastScore = new Map<string, number>();
const plushToday = new Map<string, { day: string; kinds: number[] }>();
const PLUSH_PER_DAY = [6, 4, 3, 2, 1]; // common … legendary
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

export async function POST(req: Request) {
  const signMsg = signer();
  if (!signMsg) return fail('the attestor key is not configured on this server', 503);
  let body: { kind?: string; player?: unknown; arena?: unknown; score?: unknown; plush?: unknown };
  try { body = await req.json(); } catch { return fail('bad JSON'); }
  const { player } = body;
  if (!isAddress(player)) return fail('player must be a Sui address');
  const who = player.toLowerCase();
  const nonce = randomBytes(8).readBigUInt64LE();
  const expiresMs = Date.now() + TTL_MS;

  if (body.kind === 'score') {
    const slug = String(body.arena);
    const arenaId = (deployment.arenas as Record<string, number>)[slug];
    const score = Number(body.score);
    if (arenaId === undefined) return fail('that arena is not on chain yet');
    if (!Number.isInteger(score) || score <= 0) return fail('score must be a positive whole number');
    if (score > (MAX_SCORE[slug] ?? 0)) return fail('that score is higher than this arena allows');
    const last = lastScore.get(who) ?? 0;
    if (Date.now() - last < SCORE_GAP_MS) return fail('slow down a little', 429);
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
    if (today.kinds[kind] >= PLUSH_PER_DAY[kind]) return fail('that is all of those for today, come back tomorrow', 429);
    today.kinds[kind]++;
    plushToday.set(who, today);
    const msg = Buffer.concat([PLUSH_DOMAIN, Buffer.from([kind]), address(who), u64(nonce), u64(expiresMs)]);
    return Response.json({ plush: kind, nonce: nonce.toString(), expiresMs, signature: signMsg(msg) });
  }

  return fail('kind must be "score" or "plush"');
}

// Seeds for verified rounds: a random seed for one round of one arena or
// arcade cabinet, with an HMAC (keyed by the attestor secret) so the score
// server knows it issued it, when it expires and which game it was for. See
// src/game/arenas/replay.js and src/game/arcade/kit.js.
import { randomBytes } from 'node:crypto';
import arenas from '../../../game/arenas/registry.js';
import cabinets from '../../../game/arcade/registry.js';
import rides from '../../../game/rides/games.js';
import { sealSeed } from '../../../sui/seal';

export const runtime = 'nodejs';

const VERIFIED = new Set([
  ...(arenas as { id: string; verify?: boolean }[]).filter((a) => a.verify).map((a) => a.id),
  ...(cabinets as { id: string }[]).map((c) => c.id), // every cabinet game is replayed
  ...(rides as { id: string }[]).map((r) => r.id), // and every ride
]);
const TTL_MS = 10 * 60_000;

export async function POST(req: Request) {
  const secret = process.env.ATTESTOR_SECRET_KEY;
  if (!secret) return Response.json({ error: 'the attestor key is not configured on this server' }, { status: 503 });
  let arena = '';
  try { arena = String((await req.json()).arena || ''); } catch { /* falls through to the check below */ }
  if (!VERIFIED.has(arena)) return Response.json({ error: 'that arena is not replay-verified' }, { status: 400 });
  const seed = randomBytes(4).readUInt32LE();
  const expires = Date.now() + TTL_MS;
  return Response.json({ seed, expires, token: sealSeed(secret, arena, seed, expires) });
}

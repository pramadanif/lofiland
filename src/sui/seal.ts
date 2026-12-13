// The HMAC that seals a verified round's seed (keyed by the attestor
// secret), shared by /api/round, which issues seeds, and /api/attest,
// which checks them. Server only.
import { createHmac } from 'node:crypto';

export function sealSeed(secret: string, arena: string, seed: number, expires: number) {
  return createHmac('sha256', Buffer.from(secret, 'base64')).update(`${arena}.${seed}.${expires}`).digest('hex');
}

// Signs Lofiglow arena scores and claw-machine prizes the way
// `lofiglow::arena::submit_score` and `lofiglow::plush::claim_plush` check them.
//
// No dependencies: node's built-in crypto only, so this ports cleanly into a
// Next.js API route (runtime: 'nodejs').
//
// The signed message is exactly 81 bytes:
//
//   "LOFIGLOW_SCORE_V1"   17 bytes, ASCII
//   arena_id              8 bytes, u64 little-endian
//   player                32 bytes, the Sui address
//   score                 8 bytes, u64 little-endian
//   nonce                 8 bytes, u64 little-endian
//   expires_ms            8 bytes, u64 little-endian (unix ms, compared to the Sui Clock)
//
// A plush claim is exactly 66 bytes:
//
//   "LOFIGLOW_PLUSH_V1"   17 bytes, ASCII
//   kind                  1 byte, u8 (0..4)
//   player                32 bytes, the Sui address
//   nonce                 8 bytes, u64 little-endian
//   expires_ms            8 bytes, u64 little-endian
//
// Both are signed with the same attestor key. The different domain tags keep
// a score signature from ever passing as a prize claim.
//
// The secret is the 32-byte ed25519 seed, base64-encoded (ATTESTOR_SECRET_KEY).
//
// Run `node scripts/sign-score.mjs` for a self-check.

import {
  createPrivateKey,
  createPublicKey,
  generateKeyPairSync,
  randomBytes,
  sign,
  verify,
} from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DOMAIN = Buffer.from('LOFIGLOW_SCORE_V1', 'ascii');
const PLUSH_DOMAIN = Buffer.from('LOFIGLOW_PLUSH_V1', 'ascii');
const GIFT_DOMAIN = Buffer.from('LOFIGLOW_GIFT_V1', 'ascii');
const PLUSH_KINDS = 5;

// DER headers that wrap a raw 32-byte ed25519 key so node's crypto accepts it.
const PKCS8_PREFIX = Buffer.from('302e020100300506032b657004220420', 'hex');
const SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

const U64_MAX = (1n << 64n) - 1n;

function u64le(value, label) {
  const n = BigInt(value);
  if (n < 0n || n > U64_MAX) throw new RangeError(`${label} does not fit in a u64`);
  const out = Buffer.alloc(8);
  out.writeBigUInt64LE(n);
  return out;
}

// A Sui address is 32 bytes. Short forms like "0x2" are left-padded with zeros.
function addressBytes(address) {
  const hex = String(address).toLowerCase().replace(/^0x/, '');
  if (!/^[0-9a-f]{1,64}$/.test(hex)) throw new TypeError(`not a Sui address: ${address}`);
  return Buffer.from(hex.padStart(64, '0'), 'hex');
}

/** The exact bytes the contract rebuilds and verifies. */
export function scoreMessage({ arenaId, player, score, nonce, expiresMs }) {
  return Buffer.concat([
    DOMAIN,
    u64le(arenaId, 'arenaId'),
    addressBytes(player),
    u64le(score, 'score'),
    u64le(nonce, 'nonce'),
    u64le(expiresMs, 'expiresMs'),
  ]);
}

/** The exact bytes `claim_plush` rebuilds and verifies. */
export function plushMessage({ kind, player, nonce, expiresMs }) {
  const k = Number(kind);
  if (!Number.isInteger(k) || k < 0 || k >= PLUSH_KINDS) throw new RangeError('kind must be 0..4');
  return Buffer.concat([
    PLUSH_DOMAIN,
    Buffer.from([k]),
    addressBytes(player),
    u64le(nonce, 'nonce'),
    u64le(expiresMs, 'expiresMs'),
  ]);
}

function privateKeyFromSeed(seed) {
  if (seed.length !== 32) throw new Error('ed25519 seed must be 32 bytes');
  return createPrivateKey({ key: Buffer.concat([PKCS8_PREFIX, seed]), format: 'der', type: 'pkcs8' });
}

/** Raw 32-byte public key for a base64 secret seed (what set_attestor takes). */
export function publicKeyFromSecret(secretB64) {
  const spki = createPublicKey(privateKeyFromSeed(Buffer.from(secretB64, 'base64')))
    .export({ format: 'der', type: 'spki' });
  return new Uint8Array(spki.subarray(spki.length - 32));
}

/** Returns the 64-byte ed25519 signature as a Uint8Array. */
export function signScore({ secretB64, arenaId, player, score, nonce, expiresMs }) {
  const key = privateKeyFromSeed(Buffer.from(secretB64, 'base64'));
  const msg = scoreMessage({ arenaId, player, score, nonce, expiresMs });
  return new Uint8Array(sign(null, msg, key));
}

/**
 * The bytes `donate::record_mainnet_gift` rebuilds: "LOFIGLOW_GIFT_V1" ++ donor (32)
 * ++ u64le(amount in MIST) ++ the mainnet transaction digest (32 raw bytes) ++ u64le(expiresMs).
 */
export function giftMessage({ donor, amount, digest, expiresMs }) {
  const d = Buffer.from(digest);
  if (d.length !== 32) throw new RangeError('a transaction digest is 32 bytes');
  return Buffer.concat([GIFT_DOMAIN, addressBytes(donor), u64le(amount, 'amount'), d, u64le(expiresMs, 'expiresMs')]);
}

/** Returns the 64-byte ed25519 signature for a mainnet gift. */
export function signGift({ secretB64, donor, amount, digest, expiresMs }) {
  const key = privateKeyFromSeed(Buffer.from(secretB64, 'base64'));
  return new Uint8Array(sign(null, giftMessage({ donor, amount, digest, expiresMs }), key));
}

/** Returns the 64-byte ed25519 signature for a plush claim. */
export function signPlush({ secretB64, kind, player, nonce, expiresMs }) {
  const key = privateKeyFromSeed(Buffer.from(secretB64, 'base64'));
  return new Uint8Array(sign(null, plushMessage({ kind, player, nonce, expiresMs }), key));
}

function publicKeyObject(publicKey) {
  return createPublicKey({
    key: Buffer.concat([SPKI_PREFIX, Buffer.from(publicKey)]),
    format: 'der',
    type: 'spki',
  });
}

/** Checks a score signature against a raw 32-byte public key, as the contract does. */
export function verifyScore({ publicKey, signature, ...fields }) {
  return verify(null, scoreMessage(fields), publicKeyObject(publicKey), Buffer.from(signature));
}

/** Checks a plush claim signature against a raw 32-byte public key. */
export function verifyPlush({ publicKey, signature, ...fields }) {
  return verify(null, plushMessage(fields), publicKeyObject(publicKey), Buffer.from(signature));
}

/** A fresh random u64 nonce (as a bigint). Nonces are single-use on chain. */
export function randomNonce() {
  return randomBytes(8).readBigUInt64LE();
}

/** A new attestor key: base64 secret seed + raw public key. */
export function generateAttestorKey() {
  const { privateKey } = generateKeyPairSync('ed25519');
  const pkcs8 = privateKey.export({ format: 'der', type: 'pkcs8' });
  const secretB64 = Buffer.from(pkcs8.subarray(pkcs8.length - 32)).toString('base64');
  return { secretB64, publicKey: publicKeyFromSecret(secretB64) };
}

// --- self-check -----------------------------------------------------------

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { secretB64, publicKey } = generateAttestorKey();
  const fields = {
    arenaId: 0,
    player: '0xfd772cf73b7234594c34edf10650fcd71040e90566ce63b53c7434ac79c4461a',
    score: 1234,
    nonce: randomNonce(),
    expiresMs: Date.now() + 5 * 60_000,
  };
  const signature = signScore({ secretB64, ...fields });
  const msg = scoreMessage(fields);

  const checks = {
    'message is 81 bytes': msg.length === 81,
    'signature is 64 bytes': signature.length === 64,
    'signature verifies': verifyScore({ publicKey, signature, ...fields }),
    'edited score fails': !verifyScore({ publicKey, signature, ...fields, score: 1235 }),
    'other player fails': !verifyScore({ publicKey, signature, ...fields, player: '0xb0b' }),
  };

  const claim = { kind: 3, player: fields.player, nonce: randomNonce(), expiresMs: fields.expiresMs };
  const plushSig = signPlush({ secretB64, ...claim });
  Object.assign(checks, {
    'plush message is 66 bytes': plushMessage(claim).length === 66,
    'plush signature verifies': verifyPlush({ publicKey, signature: plushSig, ...claim }),
    'plush edited kind fails': !verifyPlush({ publicKey, signature: plushSig, ...claim, kind: 4 }),
    'plush other player fails': !verifyPlush({ publicKey, signature: plushSig, ...claim, player: '0xb0b' }),
  });
  for (const [name, ok] of Object.entries(checks)) console.log(ok ? 'ok  ' : 'FAIL', name);
  if (Object.values(checks).some((ok) => !ok)) process.exit(1);
}

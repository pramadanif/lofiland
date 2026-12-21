// Today's Lucky Ride (move/lofiglow/sources/daily.move): which cave ride Sui's random beacon picked for this UTC
// day. If nobody has drawn today yet, the first request draws it, paid by the game's gas station, so every player
// sees the same ride and nobody chooses it. Cached by the CDN for a minute.
import { SuiGrpcClient } from '@mysten/sui/grpc';
import { Transaction } from '@mysten/sui/transactions';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import deployment from '../../../sui/deployment.json';

export const runtime = 'nodejs';

const D = deployment as { network: string; daily?: string; dailyPackage?: string };
const DAY_MS = 86_400_000;
const client = new SuiGrpcClient({ network: D.network as 'testnet', baseUrl: 'https://fullnode.testnet.sui.io:443' });
let rolling: Promise<unknown> | null = null;

async function read() {
  const { object } = await client.getObject({ objectId: D.daily!, include: { json: true } });
  const j = object.json as { day: string; ride: string; rolls: string };
  return { day: Number(j.day), ride: Number(j.ride), rolls: Number(j.rolls) };
}

async function roll() {
  const key = process.env.SPONSOR_SECRET_KEY;
  if (!key) return;
  const kp = Ed25519Keypair.fromSecretKey(key);
  const tx = new Transaction();
  tx.moveCall({ target: `${D.dailyPackage}::daily::roll`, arguments: [tx.object(D.daily!), tx.object.random(), tx.object.clock()] });
  tx.setGasBudget(20_000_000);
  await client.signAndExecuteTransaction({ transaction: tx, signer: kp });
}

export async function GET() {
  if (!D.daily || !D.dailyPackage) return Response.json({ error: 'no daily draw on this deployment' }, { status: 404 });
  try {
    let d = await read();
    const today = Math.floor(Date.now() / DAY_MS);
    if (d.rolls === 0 || d.day < today) {
      rolling ??= roll().catch((e) => console.warn('daily roll:', e)).finally(() => { rolling = null; });
      await rolling;
      d = await read();
    }
    return Response.json({ ...d, today: d.day === today, object: D.daily }, { headers: { 'cache-control': 'public, s-maxage=60, stale-while-revalidate=300' } });
  } catch {
    return Response.json({ error: 'Sui testnet is out of reach just now' }, { status: 503 });
  }
}

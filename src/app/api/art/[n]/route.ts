// A Mystic Yeti's art, passed through from the collection's Walrus Site (mysticyetinft.wal.app), which sends no
// CORS headers: the Mystic Wardrobe hangs it in a frame in its dressing room, and a WebGL texture needs them.
// Only the collection's own numbers are fetched, and the CDN keeps each one.
export const runtime = 'nodejs';

const SITE = 'https://mysticyetinft.wal.app/images';

export async function GET(_req: Request, { params }: { params: Promise<{ n: string }> }) {
  const n = Number((await params).n);
  if (!Number.isInteger(n) || n < 1 || n > 5555) return new Response('no such yeti', { status: 404 });
  const r = await fetch(`${SITE}/${n}.png`);
  if (!r.ok) return new Response('the Walrus Site is out of reach just now', { status: 502 });
  return new Response(r.body, {
    headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400, s-maxage=31536000, immutable', 'access-control-allow-origin': '*' },
  });
}

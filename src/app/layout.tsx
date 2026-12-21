import type { Metadata, Viewport } from 'next';
import './globals.css';

// where the game is served, so link previews (opengraph-image, twitter-image) get absolute URLs
const site = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
const description = 'Free to play: Lofi the Yeti\'s voxel theme park on Sui. 15 rides and games, played together; your Mystic Yeti, worn by Lofi; and every light stands for clean water.';

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: 'Lofiland · Lofi the Yeti\'s theme park on Sui',
  description,
  openGraph: { title: 'Lofiland · free to play on Sui', description, type: 'website', siteName: 'Lofiland' },
  twitter: { card: 'summary_large_image', title: 'Lofiland · free to play on Sui', description, creator: '@lofitheyeti' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* pixel fonts, and the Mystic Games' cartoon letters: the canvas UI (minimap, signs) needs them by their real family names */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;600;700&family=VT323&family=Lilita+One&family=Nunito:wght@600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}

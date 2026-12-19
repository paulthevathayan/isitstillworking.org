import type { Metadata } from 'next';
import Link from 'next/link';
import { Space_Grotesk } from 'next/font/google';
import { getUser } from '@/lib/supabase/server';
import Nav from '@/components/Nav';
import './globals.css';

const font = Space_Grotesk({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'is it still working?', template: '%s · is it still working?' },
  description:
    'Log the things you own. Once a year, we ask if they still work. The answers show what really lasts.',
  metadataBase: new URL('https://isitstillworking.org'),
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getUser();
  return (
    <html lang="en" className={font.variable}>
      <body>
        <div className="wrap">
          <header className="top">
            <Link className="logo" href="/">
              <span className="dot" aria-hidden="true" />
              is it still working?
            </Link>
            <Nav signedIn={!!user} />
          </header>
          <main id="main">{children}</main>
          <footer className="row sp">
            <span>A personal, non-commercial project. No ads, sponsors or affiliate links.</span>
            <span className="row" style={{ gap: 20 }}>
              <Link href="/about">About</Link>
              <span>isitstillworking.org</span>
            </span>
          </footer>
        </div>
      </body>
    </html>
  );
}

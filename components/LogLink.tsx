'use client';
import Link from 'next/link';
import { chime } from '@/lib/chime';

// The gold "Log" link: plays a little chime when tapped. Moving to the next page happens inside
// the site (no full reload), so the sound keeps playing.
export default function LogLink({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={className} onClick={chime}>
      {children}
    </Link>
  );
}

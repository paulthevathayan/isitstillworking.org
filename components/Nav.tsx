'use client';
import Link from 'next/link';
import LogLink from '@/components/LogLink';
import { usePathname } from 'next/navigation';

// Small line icons next to each nav link.
const ICONS: Record<string, React.ReactNode> = {
  // Compass: a ring with a needle.
  '/browse': (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 3.5 9.6 8 8 12.5 6.4 8Z" fill="currentColor" stroke="none" />
    </>
  ),
  // A box seen from above.
  '/my-stuff': (
    <>
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
      <path d="M2.5 6.5h11" />
    </>
  ),
  // Spanner.
  '/settings': (
    <path
      transform="scale(0.6667)"
      strokeWidth="2.1"
      d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
    />
  ),
};

export default function Nav({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  const links = signedIn
    ? [['/browse', 'Browse'], ['/my-stuff', 'My stuff'], ['/settings', 'Settings']]
    : [['/browse', 'Browse'], ['/signin', 'Sign in']];
  return (
    <nav className="main" aria-label="Main">
      {links.map(([href, label]) => {
        const on = path === href || path.startsWith(href + '/');
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? 'page' : undefined}
            style={on ? { textDecoration: 'underline', textUnderlineOffset: 6, fontWeight: 600 } : undefined}
          >
            {ICONS[href] && (
              <svg
                width="15"
                height="15"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {ICONS[href]}
              </svg>
            )}
            {label}
          </Link>
        );
      })}
      {path !== '/add' && path !== '/' && (
        <LogLink className="btn log navlog" href={signedIn ? '/add' : '/signin?next=/add'}>
          <span className="plus" aria-hidden="true">+</span>Log
        </LogLink>
      )}
    </nav>
  );
}

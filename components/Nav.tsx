'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Small line icons that turn slowly next to each nav link (still if the visitor prefers less motion).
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
  // Gear: a ring with eight teeth.
  '/settings': (
    <>
      <circle cx="8" cy="8" r="2.25" />
      <path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4" />
    </>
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
                className="spin"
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
    </nav>
  );
}

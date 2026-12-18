'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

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
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

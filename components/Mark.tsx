import type { Shown } from '@/lib/labels';

// Status marker: filled = working, half = kind of, ring = stopped, dashed ring = passed on.
export default function Mark({ s }: { s: Shown }) {
  return <span className={`mark m-${s}`} aria-hidden="true" />;
}

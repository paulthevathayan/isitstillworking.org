import Link from 'next/link';

export type OverviewRow = {
  id: string;
  slug: string;
  make: string;
  model: string;
  category: string;
  logged: number;
  pct_working_3_5: number | null;
};

export default function ProductList({ rows }: { rows: OverviewRow[] }) {
  if (!rows.length) return <p className="faint" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>No products yet.</p>;
  return (
    <ul className="list">
      {rows.map((p) => (
        <li key={p.id}>
          <Link className="it" href={`/p/${p.slug}`}>
            <span className="grow" style={{ fontWeight: 500, fontSize: 17 }}>
              {p.make} {p.model}{' '}
              <span className="faint" style={{ fontWeight: 400, fontSize: 15 }}>{p.logged} logged</span>
            </span>
            <span className="row" style={{ flex: '0 1 340px', gap: 14, flexWrap: 'nowrap' }}>
              {p.pct_working_3_5 == null ? (
                <>
                  <span className="bar none" />
                  <span className="sm faint" style={{ width: 150 }}>None at 3–5 yrs yet</span>
                </>
              ) : (
                <>
                  <span className="bar" aria-hidden="true"><i style={{ width: `${p.pct_working_3_5}%` }} /></span>
                  <span className="sm" style={{ width: 150 }}>{p.pct_working_3_5}% working at 3–5 yrs</span>
                </>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

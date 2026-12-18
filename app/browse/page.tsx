import Link from 'next/link';
import type { Metadata } from 'next';
import { getUser } from '@/lib/supabase/server';
import ProductSearch from '@/components/ProductSearch';
import ProductList, { type OverviewRow } from '@/components/ProductList';

export const metadata: Metadata = { title: 'Browse' };

export default async function Browse({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const { supabase, user } = await getUser();
  // Only products someone has logged. Everything else is still found by the search box.
  const { data } = await supabase.rpc('products_overview', { p_category: null, p_limit: 500 });
  const logged = ((data ?? []) as OverviewRow[]).filter((p) => p.logged > 0);
  const categories = [...new Set(logged.map((p) => p.category))].sort();
  const rows = c ? logged.filter((p) => p.category === c) : logged;
  return (
    <>
      <h1>Browse</h1>
      <div style={{ maxWidth: 560, margin: '24px 0 28px' }}>
        <ProductSearch signedIn={!!user} />
      </div>
      <div className="chips" style={{ marginBottom: 24 }}>
        <Link href="/browse" aria-current={!c ? 'true' : undefined}>All</Link>
        {categories.map((cat) => (
          <Link key={cat} href={`/browse?c=${encodeURIComponent(cat)}`} aria-current={c === cat ? 'true' : undefined}>
            {cat}
          </Link>
        ))}
      </div>
      {rows.length ? (
        <ProductList rows={rows} />
      ) : (
        <p className="faint" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
          Nothing logged here yet. Search above for something you own and be the first.
        </p>
      )}
    </>
  );
}

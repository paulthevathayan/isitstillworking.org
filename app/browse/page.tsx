import Link from 'next/link';
import type { Metadata } from 'next';
import { getUser } from '@/lib/supabase/server';
import ProductSearch from '@/components/ProductSearch';
import ProductList, { type OverviewRow } from '@/components/ProductList';

export const metadata: Metadata = { title: 'Browse' };

export default async function Browse({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const { supabase, user } = await getUser();
  const [{ data }, { data: cats }] = await Promise.all([
    supabase.rpc('products_overview', { p_category: c ?? null, p_limit: 500 }),
    supabase.from('products').select('category').limit(5000),
  ]);
  const categories = [...new Set((cats ?? []).map((r) => r.category as string))].sort();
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
      <ProductList rows={(data ?? []) as OverviewRow[]} />
    </>
  );
}

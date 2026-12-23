import Link from 'next/link';
import LogLink from '@/components/LogLink';
import { getUser } from '@/lib/supabase/server';
import ProductSearch from '@/components/ProductSearch';
import ProductList, { type OverviewRow } from '@/components/ProductList';

export default async function Home() {
  const { supabase, user } = await getUser();
  const { data } = await supabase.rpc('products_overview', { p_category: null, p_limit: 6 });
  const top = ((data ?? []) as OverviewRow[]).filter((p) => p.logged > 0);
  return (
    <>
      <section className="hero">
        <h1>Is it still working?</h1>
        <p className="mute lede">Log what you own. Once a year, we ask. The answers show what really lasts.</p>
        <span className="log-wrap">
          <span className="spark" aria-hidden="true">✦</span>
          <span className="spark" aria-hidden="true">✦</span>
          <span className="spark" aria-hidden="true">✦</span>
          <LogLink className="btn big log" href={user ? '/add' : '/signin?next=/add'}>
            <span className="plus" aria-hidden="true">+</span>
            Log something you own
            <span className="glint" aria-hidden="true" />
          </LogLink>
        </span>
        <p className="sm mute" style={{ marginTop: 16 }}>
          {user ? (
            <Link href="/my-stuff">Go to my stuff</Link>
          ) : (
            <>Takes a minute. Every log earns a <span className="gold">★</span>.</>
          )}
        </p>
        <div className="hero-search">
          <p className="sm faint" style={{ marginBottom: 4 }}>Or look up a product</p>
          <ProductSearch signedIn={!!user} />
        </div>
      </section>
      <section className="how">
        <div>
          <p className="faint sm">1</p>
          <h2>Add what you own</h2>
          <p className="mute">Make, model, the year you got it, and whether it still works. Your list is private.</p>
        </div>
        <div>
          <p className="faint sm">2</p>
          <h2>Answer once a year</h2>
          <p className="mute">If you opt in, one email a year. Yes, kind of, no, or “I don&apos;t have it any more”.</p>
        </div>
        <div>
          <p className="faint sm">3</p>
          <h2>See what lasts</h2>
          <p className="mute">Each product shows how many still work, by age. Totals only, never names.</p>
        </div>
      </section>
      <section style={{ paddingTop: 72, borderTop: '1px solid var(--line)' }}>
        <div className="row sp" style={{ marginBottom: 20 }}>
          <h2 style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-.03em', margin: 0 }}>Most logged</h2>
          <Link href="/browse" className="sm" style={{ padding: '10px 0' }}>All products</Link>
        </div>
        {top.length ? (
          <ProductList rows={top} />
        ) : (
          <p className="faint" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
            Nothing logged yet. Log something you own and be the first.
          </p>
        )}
      </section>
    </>
  );
}

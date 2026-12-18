'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export type ProductHit = { id: string; slug: string; make: string; model: string; category: string };

// Search the shared products list as you type. Every word must match the make, model, category or aliases.
export async function searchProducts(q: string, limit = 8): Promise<ProductHit[]> {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
  if (!words.length) return [];
  let query = createClient().from('products').select('id, slug, make, model, category');
  for (const w of words) query = query.ilike('search_text', `%${w.replace(/[%_\\]/g, '\\$&')}%`);
  const { data } = await query.order('make').order('model').limit(limit);
  return data ?? [];
}

export function useProductSearch(q: string) {
  const [hits, setHits] = useState<ProductHit[]>([]);
  const seq = useRef(0);
  useEffect(() => {
    const n = ++seq.current;
    if (!q.trim()) {
      setHits([]);
      return;
    }
    const t = setTimeout(async () => {
      const res = await searchProducts(q);
      if (n === seq.current) setHits(res);
    }, 150);
    return () => clearTimeout(t);
  }, [q]);
  return hits;
}

export const SearchIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </svg>
);

// The search box on Home and Browse: picking a result opens its product page.
export default function ProductSearch({ big = false, signedIn = false }: { big?: boolean; signedIn?: boolean }) {
  const [q, setQ] = useState('');
  const hits = useProductSearch(q);
  const router = useRouter();
  return (
    <div className={`search${big ? ' big' : ''}`} role="search">
      <label htmlFor="product-search" className="sr-only">Search a product</label>
      <input
        id="product-search"
        className="under"
        type="search"
        autoComplete="off"
        placeholder="Search a make or model, e.g. Dyson"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && hits[0]) {
            e.preventDefault();
            router.push(`/p/${hits[0].slug}`);
          }
        }}
      />
      <SearchIcon />
      {q.trim() && (
        <ul className="sugg">
          {hits.map((p) => (
            <li key={p.id}>
              <a href={`/p/${p.slug}`}>
                <b style={{ fontWeight: 600 }}>{p.make}</b> {p.model} <span className="faint">· {p.category}</span>
              </a>
            </li>
          ))}
          {!hits.length && (
            <li className="empty">
              Nothing yet.{' '}
              <a href={signedIn ? '/add' : '/signin?next=/add'} style={{ display: 'inline', padding: 0, border: 0, width: 'auto' }}>
                {signedIn ? 'Add it' : 'Sign in and add it'}
              </a>
              , and it&apos;ll be the first.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createClient, getUser } from '@/lib/supabase/server';
import Mark from '@/components/Mark';
import ReportButton from '@/components/ReportButton';
import { LABEL, shown, type Status } from '@/lib/labels';

type Summary = {
  logged: number;
  owners: number;
  enough: boolean;
  totals: { working: number; kind_of: number; stopped: number; passed_on: number } | null;
  bands:
    | { label: string; enough: boolean; n: number | null; yes: number | null; kind_of: number | null; no: number | null }[]
    | null;
};
type Note = { item_id: string; note: string; age_years: number; status: Status; still_have: boolean };

async function getProduct(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.from('products').select('id, slug, make, model, category').eq('slug', slug).maybeSingle();
  return data;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  return { title: p ? `${p.make} ${p.model}` : 'Not found' };
}

const BANDS = ['0–2 yrs', '3–5 yrs', '6–9 yrs', '10+ yrs'];
const pc = (x: number | null, n: number | null) => (n ? `${((x ?? 0) / n) * 100}%` : '0%');

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProduct(slug);
  if (!p) notFound();
  const { supabase, user } = await getUser();
  const [{ data: summary }, { data: notes }, mine] = await Promise.all([
    supabase.rpc('product_summary', { p_product: p.id }),
    supabase.rpc('product_notes', { p_product: p.id }),
    user
      ? supabase.from('items').select('id').eq('product_id', p.id).limit(1)
      : Promise.resolve({ data: [] as { id: string }[] }),
  ]);
  const s = summary as Summary;
  const myItem = mine.data?.[0];
  const t = s.totals;

  return (
    <>
      <p className="sm faint" style={{ marginBottom: 6 }}>
        <Link href={`/browse?c=${encodeURIComponent(p.category)}`} className="faint">{p.category}</Link> · {p.make}
      </p>
      <div className="row sp" style={{ alignItems: 'flex-end', marginBottom: 44 }}>
        <h1 style={{ margin: 0 }}>{p.model}</h1>
        {myItem ? (
          <Link className="btn o" href={`/item/${myItem.id}`}>In my stuff</Link>
        ) : (
          <Link className="btn" href={user ? `/add?product=${p.slug}` : `/signin?next=${encodeURIComponent(`/add?product=${p.slug}`)}`}>
            I own one
          </Link>
        )}
      </div>

      <div className="stats">
        <div><b>{s.logged}</b><span>logged</span></div>
        {t ? (
          <>
            <div><b>{t.working}</b><span><Mark s="yes" />working</span></div>
            <div><b>{t.kind_of}</b><span><Mark s="kind_of" />kind of</span></div>
            <div><b>{t.stopped}</b><span><Mark s="no" />stopped</span></div>
            <div><b style={{ color: 'var(--faint)' }}>{t.passed_on}</b><span><Mark s="gone" />passed on</span></div>
          </>
        ) : (
          <div style={{ gridColumn: 'span 3' }}>
            <p className="mute" style={{ margin: 0 }}>
              Totals show once 5 or more people have logged one.{' '}
              {s.owners < 5 && `${5 - s.owners} more to go.`}
            </p>
          </div>
        )}
      </div>

      <div className="cols">
        <section>
          <h2>By age</h2>
          {BANDS.map((label, i) => {
            const b = s.bands?.[i];
            return (
              <div className="band" key={label}>
                <span>{label}</span>
                {b?.enough ? (
                  <>
                    <span className="stack3" aria-hidden="true">
                      <i style={{ width: pc(b.yes, b.n), background: 'var(--ink)' }} />
                      <i style={{ width: pc(b.kind_of, b.n), background: 'var(--mid)' }} />
                      <i style={{ width: pc(b.no, b.n), background: 'var(--low)' }} />
                    </span>
                    <span style={{ textAlign: 'right' }}>{(b.yes ?? 0) + (b.kind_of ?? 0)} of {b.n} working</span>
                  </>
                ) : (
                  <>
                    <span style={{ borderTop: '1px dashed var(--line)' }} />
                    <span className="faint" style={{ textAlign: 'right' }}>Too few yet</span>
                  </>
                )}
              </div>
            );
          })}
          <div className="legend">
            <span><i style={{ background: 'var(--ink)' }} />Working</span>
            <span><i style={{ background: 'var(--mid)' }} />Kind of</span>
            <span><i style={{ background: 'var(--low)' }} />Stopped</span>
            <span>Numbers show once a group has 5 or more owners.</span>
          </div>
        </section>
        <aside>
          <h2>Owners&apos; notes</h2>
          {(notes as Note[] | null)?.length ? (
            (notes as Note[]).map((n) => (
              <figure key={n.item_id}>
                <blockquote>{n.note}</blockquote>
                <figcaption className="row sp sm faint">
                  <span>{n.age_years} {n.age_years === 1 ? 'year' : 'years'} · {LABEL[shown(n)].toLowerCase()}</span>
                  <ReportButton itemId={n.item_id} />
                </figcaption>
              </figure>
            ))
          ) : (
            <p className="faint" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>No shared notes yet.</p>
          )}
        </aside>
      </div>
    </>
  );
}

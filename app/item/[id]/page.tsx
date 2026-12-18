import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import Mark from '@/components/Mark';
import { HOWS, LABEL, SOURCE, gotWhen, shown, type ItemFact, type Status } from '@/lib/labels';

export const metadata: Metadata = { title: 'My item' };

type CheckIn = { id: number; status: Status; source: string; note: string; checked_on: string };

export default async function Item({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect('/signin');
  const [{ data }, { data: hist }] = await Promise.all([
    supabase.from('item_facts').select('*').eq('id', id).maybeSingle(),
    supabase.from('check_ins').select('id, status, source, note, checked_on').eq('item_id', id).order('created_at', { ascending: false }).order('id', { ascending: false }),
  ]);
  const it = data as ItemFact | null;
  if (!it) notFound();
  const s = shown(it);

  return (
    <>
      <Link href="/my-stuff" className="sm mute back">← My stuff</Link>
      <p className="sm faint" style={{ margin: '0 0 6px' }}>{it.make}</p>
      <div className="row sp" style={{ alignItems: 'flex-end', marginBottom: 28 }}>
        <h1 style={{ margin: 0 }}>{it.model}</h1>
        <div className="row">
          <Link className="btn o" href={`/p/${it.slug}`}>Product page</Link>
          <Link className="btn" href={`/item/${it.id}/edit`}>Edit</Link>
        </div>
      </div>
      <div className="stats" style={{ marginBottom: 48 }}>
        <div><b className="st"><Mark s={s} />{LABEL[s]}</b><span>now</span></div>
        <div><b>{it.age_years}</b><span>years old{it.year_made ? ` (made ${it.year_made})` : ''}</span></div>
        <div><b>{gotWhen(it)}</b><span>you got it{it.bought_new ? '' : ', used'}</span></div>
        {!it.still_have && it.left_how && (
          <div><b>{it.year_left}</b><span>{HOWS[it.left_how].toLowerCase()}</span></div>
        )}
      </div>
      <div className="cols">
        <section>
          <h2>History</h2>
          <ul className="tl">
            {(hist as CheckIn[] | null ?? []).map((h) => (
              <li key={h.id}>
                <span>{h.checked_on.slice(0, 4)}</span>
                <Mark s={h.status} />
                <span>
                  {LABEL[h.status]}{' '}
                  <span className="faint">· {SOURCE[h.source] ?? h.source}{h.note ? ` · ${h.note}` : ''}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="sm faint" style={{ marginTop: 18 }}>Every answer is kept, so the history builds year by year.</p>
        </section>
        <aside>
          <h2>Notes</h2>
          <p className={it.notes ? '' : 'faint'} style={{ borderTop: '1px solid var(--line)', paddingTop: 14, whiteSpace: 'pre-wrap' }}>
            {it.notes || 'None'}
          </p>
          <p className="sm faint">
            {it.notes_hidden ? 'Hidden from the product page after a report.' : it.notes_public ? 'Shared on the product page, without your name.' : 'Private.'}
          </p>
        </aside>
      </div>
    </>
  );
}

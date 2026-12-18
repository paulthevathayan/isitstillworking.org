import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import Mark from '@/components/Mark';
import { HOWS, LABEL, shown, type ItemFact, type Shown } from '@/lib/labels';

export const metadata: Metadata = { title: 'My stuff' };

const TABS: [string, string][] = [['all', 'All'], ['yes', 'Working'], ['kind_of', 'Kind of'], ['no', 'Stopped'], ['gone', 'Passed on']];

export default async function MyStuff({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const { f = 'all' } = await searchParams;
  const { supabase, user } = await getUser();
  if (!user) redirect('/signin?next=/my-stuff');
  const [{ data }, { data: profile }] = await Promise.all([
    supabase.from('item_facts').select('*').order('created_at', { ascending: false }),
    supabase.from('profiles').select('yearly_email').eq('id', user.id).maybeSingle(),
  ]);
  const items = ((data ?? []) as ItemFact[]).map((i) => ({ i, s: shown(i) }));
  const count = (k: string) => (k === 'all' ? items.length : items.filter((x) => x.s === k).length);
  const list = items.filter((x) => f === 'all' || x.s === f);

  const years = (i: ItemFact) =>
    !i.still_have ? `${i.year_bought} to ${i.year_left ?? '?'}` : i.status === 'no' && i.year_stopped ? `${i.year_bought} to ${i.year_stopped}` : `since ${i.year_bought}`;
  const sub = (i: ItemFact) =>
    [
      i.bought_new ? 'Bought new' : `Bought used${i.year_made ? `, made ${i.year_made}` : ''}`,
      !i.still_have && i.left_how ? `${HOWS[i.left_how]}, ${LABEL[i.status].toLowerCase()} when it left` : '',
      i.notes,
    ].filter(Boolean).join(' · ');

  return (
    <>
      <div className="row sp" style={{ alignItems: 'flex-end', marginBottom: 28 }}>
        <div>
          <h1>My stuff</h1>
          <p className="mute" style={{ margin: 0 }}>
            Only you can see this list. {profile?.yearly_email ? 'Yearly email is on.' : <>Yearly email is off. <Link href="/settings">Turn it on</Link></>}
          </p>
        </div>
        <Link className="btn" href="/add">Add an item</Link>
      </div>
      <div className="tabs">
        {TABS.map(([k, l]) => (
          <Link key={k} href={k === 'all' ? '/my-stuff' : `/my-stuff?f=${k}`} aria-current={f === k ? 'true' : undefined}>
            {l} {count(k)}
          </Link>
        ))}
      </div>
      {list.length ? (
        <ul className="list">
          {list.map(({ i, s }) => (
            <li key={i.id}>
              <Link className="it" href={`/item/${i.id}`}>
                <span className="grow">
                  <span style={{ display: 'block', fontWeight: 500, fontSize: 17 }}>{i.make} {i.model}</span>
                  <span className="sm faint">{sub(i)}</span>
                </span>
                <span className="mute" style={{ flex: '0 0 130px', fontSize: 15 }}>{years(i)}</span>
                <span className="st" style={{ flex: '0 0 120px', color: s === 'gone' ? 'var(--faint)' : undefined }}>
                  <Mark s={s as Shown} />{LABEL[s]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="faint" style={{ padding: '32px 0', borderTop: '1px solid var(--line)' }}>
          {items.length ? 'Nothing here.' : 'Your list is empty. Add the first thing you own.'}
        </p>
      )}
      <p className="sm faint" style={{ marginTop: 18 }}>Every answer is kept, so each item&apos;s history builds year by year.</p>
    </>
  );
}

import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import Mark from '@/components/Mark';
import Star from '@/components/Star';
import Celebrate from '@/components/Celebrate';
import { POINTS, pointsFor, score } from '@/lib/score';
import { HOWS, LABEL, gotWhen, shown, type ItemFact, type Shown } from '@/lib/labels';

export const metadata: Metadata = { title: 'My stuff' };

const TABS: [string, string][] = [['all', 'All'], ['yes', 'Working'], ['kind_of', 'Kind of'], ['no', 'Stopped'], ['gone', 'Passed on']];

export default async function MyStuff({ searchParams }: { searchParams: Promise<{ f?: string; logged?: string }> }) {
  const { f = 'all', logged } = await searchParams;
  const { supabase, user } = await getUser();
  if (!user) redirect('/signin?next=/my-stuff');
  const [{ data }, { data: profile }] = await Promise.all([
    supabase.from('item_facts').select('*').order('created_at', { ascending: false }),
    supabase.from('profiles').select('yearly_email').eq('id', user.id).maybeSingle(),
  ]);
  const items = ((data ?? []) as ItemFact[]).map((i) => ({ i, s: shown(i) }));
  const count = (k: string) => (k === 'all' ? items.length : items.filter((x) => x.s === k).length);
  const list = items.filter((x) => f === 'all' || x.s === f);
  const total = score(items.map((x) => x.i));
  const just = logged ? items.find((x) => x.i.id === logged)?.i : undefined;

  const years = (i: ItemFact) =>
    !i.still_have ? `${gotWhen(i)} to ${i.year_left ?? '?'}` : i.status === 'no' && i.year_stopped ? `${gotWhen(i)} to ${i.year_stopped}` : `since ${gotWhen(i)}`;
  const sub = (i: ItemFact) =>
    [
      i.bought_new ? 'Bought new' : `Bought used${i.year_made ? `, made ${i.year_made}` : ''}`,
      !i.still_have && i.left_how ? `${HOWS[i.left_how]}, ${LABEL[i.status].toLowerCase()} when it left` : '',
      i.notes,
    ].filter(Boolean).join(' · ');

  return (
    <>
      {just && <Celebrate name={`${just.make} ${just.model}`} gained={pointsFor(just)} stars={items.length} total={total} />}
      <div className="row sp" style={{ alignItems: 'flex-end', marginBottom: 28 }}>
        <div>
          <h1>My stuff</h1>
          <p className="mute" style={{ margin: 0 }}>
            Only you can see this list. {profile?.yearly_email ? 'Yearly email is on.' : <>Yearly email is off. <Link href="/settings">Turn it on</Link></>}
          </p>
        </div>
        <Link className="btn log" href="/add"><span className="plus" aria-hidden="true">+</span>Log something</Link>
      </div>
      <div className="scorebar">
        <span className="stars" aria-label={`${items.length} stars`}>
          {items.slice(0, 24).map((x, n) => (
            <span key={x.i.id} className={x.i.id === logged ? 'pop' : undefined} style={{ animationDelay: `${n * 25}ms` }}>
              <Star size={18} />
            </span>
          ))}
          {items.length > 24 && <span className="sm mute">+{items.length - 24}</span>}
          {!items.length && <span className="sm faint">No stars yet</span>}
        </span>
        <span><b>{total}</b> <span className="mute">points</span></span>
        <span className="sm faint" style={{ flexBasis: '100%' }}>
          {POINTS.log} points a log, +{POINTS.note} with a note, +{POINTS.old} if it&apos;s 5 years or older.
        </span>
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
            <li key={i.id} className={i.id === logged ? 'fresh' : undefined}>
              <Link className="it" href={`/item/${i.id}`}>
                <span className="grow">
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500, fontSize: 17 }}>
                    {i.make} {i.model}
                    <span className="faint sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 400 }}>
                      <Star size={12} />{pointsFor(i)}
                    </span>
                  </span>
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

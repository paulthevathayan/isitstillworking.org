import Link from 'next/link';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import { signOut } from '@/app/actions';
import { YearlyEmail, DeleteAccount } from './SettingsControls';

export const metadata: Metadata = { title: 'Settings' };

const rowBtn: React.CSSProperties = { color: 'var(--ink)', textDecoration: 'none', padding: '16px 0', width: '100%', textAlign: 'left', display: 'block' };

export default async function Settings() {
  const { supabase, user } = await getUser();
  if (!user) redirect('/signin?next=/settings');
  const { data: profile } = await supabase.from('profiles').select('yearly_email').eq('id', user.id).maybeSingle();
  return (
    <>
      <h1>Settings</h1>
      <div className="form" style={{ marginTop: 32 }}>
        <YearlyEmail on={!!profile?.yearly_email} />
        <div className="field">
          <span className="l">How your data is used</span>
          <p className="mute sm">
            Your list is private. Product pages show only totals, and only once 5 or more people are in a group.
            Notes appear only if you tick “share” on that item, without your name. Nothing is sold or shared with anyone. <Link href="/about#data">More about your data</Link>
          </p>
        </div>
        <ul className="list" style={{ marginBottom: 28 }}>
          <li><a className="link" href="/settings/export" style={rowBtn}>Download my list (CSV)</a></li>
          <li>
            <form action={signOut}><button className="link" style={rowBtn}>Sign out</button></form>
          </li>
          <li><DeleteAccount /></li>
        </ul>
        <p className="sm faint">Signed in as {user.email}</p>
      </div>
    </>
  );
}

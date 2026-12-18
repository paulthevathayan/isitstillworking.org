'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function SignInForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(linkError ? 'That sign-in link didn’t work or has expired. Ask for a new one.' : '');

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${location.origin}/auth/confirm?next=${encodeURIComponent(next)}` },
    });
    setBusy(false);
    if (error) setErr(error.message.includes('rate') ? 'Too many emails just now. Wait a minute and try again.' : 'Could not send the email. Check the address and try again.');
    else setSent(true);
  }

  if (sent) {
    return (
      <div className="form centered">
        <h1>Check your inbox</h1>
        <p className="mute">
          We sent a sign-in link to <b>{email}</b>. Open it on this device. It works for one hour.
        </p>
        <button className="link sm" type="button" onClick={() => setSent(false)} style={{ marginTop: 12 }}>
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <div className="form centered">
      <h1>Sign in</h1>
      <p className="mute" style={{ marginBottom: 32 }}>New or returning, it&apos;s the same. We email you a link, no password.</p>
      <form onSubmit={send}>
        <div className="field">
          <label className="l" htmlFor="em">Email</label>
          <input className="under" id="em" type="email" required placeholder="you@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <p className="err" role="alert">{err}</p>
        <button className="btn full" disabled={busy}>{busy ? 'Sending…' : 'Email me a sign-in link'}</button>
      </form>
    </div>
  );
}

'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

// Sign in with a one-time code: enter your email, we email a code, type it here.
export default function SignInForm({ next, linkError }: { next: string; linkError: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(linkError ? 'That sign-in didn’t work or has expired. Ask for a new code.' : '');

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setErr('');
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      // Only used if the email still contains a link as well as the code.
      options: { emailRedirectTo: `${location.origin}/auth/confirm?next=${encodeURIComponent(next)}` },
    });
    setBusy(false);
    if (error) {
      setErr(/rate|seconds/i.test(error.message) ? 'Too many emails just now. Wait a minute and try again.' : 'Could not send the email. Check the address and try again.');
    } else {
      setSent(true);
      setCode('');
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    const token = code.replace(/\D/g, '');
    if (token.length < 6) return setErr('Enter the code from the email.');
    setBusy(true);
    setErr('');
    const { error } = await createClient().auth.verifyOtp({ email: email.trim(), token, type: 'email' });
    if (error) {
      setBusy(false);
      setErr('That code didn’t work. Check it, or send a new one.');
      return;
    }
    router.replace(next);
    router.refresh();
  }

  if (sent) {
    return (
      <div className="form centered">
        <h1>Check your inbox</h1>
        <p className="mute" style={{ marginBottom: 32 }}>
          We sent a code to <b>{email}</b>. Type it below. It works for one hour.
        </p>
        <form onSubmit={verify}>
          <div className="field">
            <label className="l" htmlFor="code">Code</label>
            <input
              className="under"
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={10}
              autoFocus
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              style={{ fontSize: 24, letterSpacing: '.2em' }}
            />
          </div>
          <p className="err" role="alert">{err}</p>
          <button className="btn full" disabled={busy}>{busy ? 'Checking…' : 'Sign in'}</button>
        </form>
        <div className="row" style={{ marginTop: 12, gap: 20 }}>
          <button className="link sm" type="button" disabled={busy} onClick={() => send()}>Send a new code</button>
          <button className="link sm" type="button" onClick={() => { setSent(false); setErr(''); }}>Use a different email</button>
        </div>
      </div>
    );
  }

  return (
    <div className="form centered">
      <h1>Sign in</h1>
      <p className="mute" style={{ marginBottom: 32 }}>New or returning, it&apos;s the same. We email you a code, no password.</p>
      <form onSubmit={send}>
        <div className="field">
          <label className="l" htmlFor="em">Email</label>
          <input className="under" id="em" type="email" required placeholder="you@example.com" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <p className="err" role="alert">{err}</p>
        <button className="btn full" disabled={busy}>{busy ? 'Sending…' : 'Email me a code'}</button>
      </form>
    </div>
  );
}

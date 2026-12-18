'use client';
import { useState, useTransition } from 'react';
import { setYearlyEmail, deleteAccount } from '@/app/actions';
import { CONSENT_WORDING } from '@/lib/labels';

// The yearly email is off until someone ticks the box themselves.
export function YearlyEmail({ on }: { on: boolean }) {
  const [checked, setChecked] = useState(on);
  const [saved, setSaved] = useState('');
  const [pending, start] = useTransition();
  return (
    <div className="field">
      <span className="l">Yearly “still working?” email</span>
      <div className="box">
        <label className="chk">
          <input
            type="checkbox"
            checked={checked}
            disabled={pending}
            onChange={(e) => {
              const v = e.target.checked;
              setChecked(v);
              start(async () => {
                await setYearlyEmail(v);
                setSaved(v ? 'Yearly email on.' : 'Yearly email off.');
              });
            }}
          />
          <span>{CONSENT_WORDING}</span>
        </label>
      </div>
      <p className="hint" role="status">
        {saved || 'One email each December listing everything you still have. Each answer is one tap.'}
      </p>
    </div>
  );
}

export function DeleteAccount() {
  const [sure, setSure] = useState(false);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  return (
    <>
      <button
        type="button"
        className="link"
        disabled={pending}
        style={{ textDecoration: 'none', padding: '16px 0', width: '100%', textAlign: 'left' }}
        onClick={() => {
          if (!sure) return setSure(true);
          start(async () => {
            const res = await deleteAccount();
            if (res?.error) setErr(res.error);
          });
        }}
      >
        {pending ? 'Deleting…' : sure ? 'Press again: this deletes your account and list for good' : 'Delete my account and list'}
      </button>
      {err && <p className="err" role="alert">{err}</p>}
    </>
  );
}

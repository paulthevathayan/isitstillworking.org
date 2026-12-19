import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'About' };

export default function About() {
  return (
    <div className="form" style={{ maxWidth: 640 }}>
      <h1>About</h1>
      <p className="mute" style={{ fontSize: 20, marginBottom: 40 }}>
        Is it still working? collects real answers from real owners about how long things last.
      </p>

      <section className="field">
        <h2>Why</h2>
        <p>
          Reviews are written in the first few weeks, when everything still works. What most of us want to know
          is how a phone, a sofa or a coffee machine is doing after five or ten years. That information mostly
          doesn&apos;t exist, so this site tries to build it, one owner at a time.
        </p>
      </section>

      <section className="field">
        <h2>How it works</h2>
        <p>
          You list the things you own: the make and model, the year you got it, and whether it still works.
          If you opt in, we email you once a year to ask again. Yes, kind of, no, or “I don&apos;t have it any more”.
        </p>
        <p>
          Every answer is kept, so each product builds up a record over time. Product pages show how many are
          still working at each age, and only once five or more people have logged that product, so no one
          person&apos;s answers can be picked out.
        </p>
      </section>

      <section className="field">
        <h2>Who runs it</h2>
        <p>
          It&apos;s a small personal project, made to learn and to be useful. It&apos;s free, with no ads, sponsors
          or affiliate links, and it&apos;s not trying to sell you anything.
        </p>
      </section>

      <section className="field" id="data">
        <h2>Your personal data</h2>
        <ul style={{ paddingLeft: 20, margin: 0 }}>
          <li>We only ask for your email address, to sign you in and, if you tick the box, to send the yearly email.</li>
          <li>Your list is private. Product pages show totals only, never names or email addresses.</li>
          <li>Your notes stay private unless you choose to share them, and shared notes don&apos;t show who wrote them.</li>
          <li>Nothing is sold or shared with anyone. There are no ads or tracking cookies, only the one that keeps you signed in.</li>
          <li>
            You can download your list or delete your account and everything in it at any time in{' '}
            <Link href="/settings">Settings</Link>.
          </li>
        </ul>
      </section>
    </div>
  );
}

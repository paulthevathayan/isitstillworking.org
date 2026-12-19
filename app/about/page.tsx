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
        <p>One of the main things I want to know when buying a product is how long it will last.</p>
        <p>Most reviews are produced in the first few weeks of ownership, when everything still works.</p>
        <p>
          The aim of this site is to collect open data on how things are holding up 2, 4, 6 or more years after
          they were bought.
        </p>
        <p>
          It isn&apos;t another general review site. Plenty of those exist already, Reddit included. Instead, it
          asks one question: how long does it last?
        </p>
        <p>
          Of course, lots of things affect how long something lasts, like how hard it&apos;s used and whether it
          gets repaired.
        </p>
        <p>
          But the hope is that with enough owners logging their things, those differences start to even out, and
          we can see which products really last and which tend to give up early.
        </p>
      </section>

      <section className="field">
        <h2>How it works</h2>
        <p>
          You list the things you own: the make and model, the year you got it, and whether it still works.
        </p>
        <p>
          If you opt in, I&apos;ll email you once a year to ask again: is it still working? You can answer yes,
          kind of, no, or “I don&apos;t have it any more”.
        </p>
        <p>
          Please do opt in if you can. The yearly email is what makes this useful, because it follows each thing
          over the years instead of taking one snapshot.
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
          My name is Paul, and this is a small personal project, made to learn and to be useful. It&apos;s free
          and always will be, with no ads, sponsors, affiliate links or marketing of any kind.
        </p>
        <p>
          You can contact me at <a href="mailto:paul@isitstillworking.org">paul@isitstillworking.org</a>
        </p>
        <p>I&apos;d love to hear how the site could be better.</p>
      </section>

      <section className="field" id="data">
        <h2>Personal data</h2>
        <ul style={{ paddingLeft: 20, margin: 0 }}>
          <li>
            I only ask for your email address. It&apos;s used to sign you in and, if you tick the box, to send the
            yearly email.
          </li>
          <li>Your list is private. Product pages show totals only, never names or email addresses.</li>
          <li>
            Your notes stay private unless you choose to share them, and shared notes don&apos;t show who wrote
            them. Please don&apos;t put anything that could identify you in a shared note.
          </li>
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

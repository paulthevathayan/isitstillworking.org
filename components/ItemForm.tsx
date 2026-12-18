'use client';
import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { saveItem, deleteItem, type ItemInput } from '@/app/actions';
import { useProductSearch, type ProductHit } from '@/components/ProductSearch';
import { createClient } from '@/lib/supabase/client';
import { CONSENT_WORDING, HOWS, thisYear, type LeftHow, type Status } from '@/lib/labels';

type Picked = { id: string; make: string; model: string };

export type ItemFormProps = {
  editId: string | null;
  product: Picked | null;
  makes: string[];
  categories: string[];
  showConsent: boolean;
  initial?: Partial<FormState>;
};

type FormState = {
  boughtNew: boolean;
  yearBought: string;
  yearMade: string;
  stillHave: boolean;
  leftHow: LeftHow;
  yearLeft: string;
  status: Status;
  yearStopped: string;
  notes: string;
  notesPublic: boolean;
};

const BLANK: FormState = {
  boughtNew: true,
  yearBought: '',
  yearMade: '',
  stillHave: true,
  leftHow: 'sold',
  yearLeft: '',
  status: 'yes',
  yearStopped: '',
  notes: '',
  notesPublic: false,
};

function Seg<T extends string | boolean>({ label, value, options, onChange }: {
  label: string;
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

export default function ItemForm({ editId, product, makes, categories, showConsent, initial }: ItemFormProps) {
  const YEAR = thisYear();
  const [f, setF] = useState<FormState>({ ...BLANK, ...initial });
  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));

  // Product: picked from search, or a new one typed in.
  const [picked, setPicked] = useState<Picked | null>(product);
  const [q, setQ] = useState('');
  const hits = useProductSearch(q);
  const [adding, setAdding] = useState(false);
  const [make, setMake] = useState('');
  const [otherMake, setOtherMake] = useState('');
  const [model, setModel] = useState('');
  const [category, setCategory] = useState('');
  const [family, setFamily] = useState<ProductHit[]>([]);

  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState('');
  const [pending, start] = useTransition();
  const [sure, setSure] = useState(false);

  const realMake = make === '__other' ? otherMake.trim() : make;

  // Nudge to a specific model: while typing "iPhone", show the iPhones already listed.
  useEffect(() => {
    if (!adding || !realMake || model.trim().length < 2) {
      setFamily([]);
      return;
    }
    const t = setTimeout(async () => {
      const { data } = await createClient()
        .from('products')
        .select('id, slug, make, model, category')
        .ilike('make', realMake.replace(/[%_\\]/g, '\\$&'))
        .ilike('model', `%${model.trim().replace(/[%_\\]/g, '\\$&')}%`)
        .order('model')
        .limit(8);
      setFamily(data ?? []);
    }, 200);
    return () => clearTimeout(t);
  }, [adding, realMake, model]);

  function startAdding() {
    const words = q.trim().split(/\s+/);
    const first = words[0] ?? '';
    const known = makes.find((m) => m.toLowerCase() === first.toLowerCase());
    if (known) {
      setMake(known);
      setModel(words.slice(1).join(' '));
    } else {
      setMake('');
      setModel(q.trim());
    }
    setAdding(true);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!picked && !adding) return setErr('Pick the make and model first.');
    if (adding && (!realMake || !model.trim())) return setErr('Pick the make and add the model.');
    const input: ItemInput = {
      editId,
      productId: picked?.id ?? null,
      newProduct: !picked && adding ? { make: realMake, model, category } : null,
      ...f,
      consent,
    };
    start(async () => {
      const res = await saveItem(input);
      if (res?.error) setErr(res.error);
    });
  }

  const hint = {
    yes: 'Works as it should.',
    kind_of: 'Works, but with a fault: a loose hinge, a weak battery.',
    no: f.stillHave ? 'Broken, or you stopped using it because of a fault.' : 'It was broken when it left you.',
  }[f.status];
  const vague = adding && model.trim() && !/\d/.test(model) && model.trim().split(/\s+/).length < 2;

  return (
    <>
      <Link href={editId ? `/item/${editId}` : '/my-stuff'} className="sm mute back">← Back</Link>
      <h1>{editId ? 'Edit item' : 'Add an item'}</h1>
      <form className="form" style={{ marginTop: 32 }} onSubmit={submit} noValidate>
        {/* ---------- make and model ---------- */}
        <div className="field">
          <span className="l">Make and model</span>
          {picked ? (
            <div className="row sp" style={{ borderBottom: '1.5px solid var(--ink)', padding: '10px 2px' }}>
              <span style={{ fontSize: 17 }}><b style={{ fontWeight: 600 }}>{picked.make}</b> {picked.model}</span>
              {!editId && (
                <button type="button" className="link sm" onClick={() => { setPicked(null); setQ(''); }}>Change</button>
              )}
            </div>
          ) : adding ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="two">
                <div>
                  <label className="sm mute" htmlFor="nmk">Make</label>
                  <select className="under" id="nmk" value={make} onChange={(e) => setMake(e.target.value)}>
                    <option value="">Choose a brand</option>
                    {makes.map((m) => <option key={m} value={m}>{m}</option>)}
                    <option value="__other">Another brand…</option>
                  </select>
                </div>
                <div>
                  <label className="sm mute" htmlFor="nmd">Model</label>
                  <input className="under" id="nmd" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Serie 4 SMS4HVI33G" />
                </div>
              </div>
              {make === '__other' && (
                <div>
                  <label className="sm mute" htmlFor="nmo">Brand name</label>
                  <input className="under" id="nmo" value={otherMake} onChange={(e) => setOtherMake(e.target.value)} placeholder="As it's written on the product" />
                </div>
              )}
              {family.length > 0 && (
                <div className="nudge">
                  <p style={{ margin: '0 0 10px' }}>Is it one of these? Picking one keeps everyone&apos;s answers together.</p>
                  <div className="chips">
                    {family.map((p) => (
                      <button key={p.id} type="button" onClick={() => { setPicked(p); setAdding(false); }}>{p.model}</button>
                    ))}
                  </div>
                </div>
              )}
              {vague && !family.length && (
                <p className="hint" style={{ margin: 0 }}>
                  Add the exact model if you can, like “iPhone 13 mini” rather than “iPhone”. It&apos;s usually on a label underneath or on the box.
                </p>
              )}
              <div>
                <label className="sm mute" htmlFor="ncat">Category</label>
                <input className="under" id="ncat" list="cats" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Dishwashers" />
                <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
              </div>
              <button type="button" className="link sm" style={{ alignSelf: 'flex-start' }} onClick={() => setAdding(false)}>
                Search again instead
              </button>
            </div>
          ) : (
            <>
              <div style={{ position: 'relative' }}>
                <input
                  className="under"
                  id="pq"
                  autoComplete="off"
                  placeholder="Start typing, e.g. bosch"
                  aria-label="Search make and model"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (hits[0]) setPicked(hits[0]);
                    }
                  }}
                />
                {q.trim() && (
                  <ul className="sugg">
                    {hits.map((p) => (
                      <li key={p.id}>
                        <button type="button" onClick={() => setPicked(p)}>
                          <b style={{ fontWeight: 600 }}>{p.make}</b> {p.model} <span className="faint">· {p.category}</span>
                        </button>
                      </li>
                    ))}
                    <li>
                      <button type="button" onClick={startAdding}>+ Not listed? Add “{q.trim()}” as a new product</button>
                    </li>
                  </ul>
                )}
              </div>
              <p className="hint">Pick a match so everyone&apos;s answers land on the same product.</p>
            </>
          )}
        </div>

        {/* ---------- how and when ---------- */}
        <div className="field">
          <span className="l">How did you get it?</span>
          <Seg label="How did you get it?" value={f.boughtNew} options={[[true, 'Bought new'], [false, 'Bought used']]} onChange={(v) => set('boughtNew', v)} />
          <div className="two" style={{ marginTop: 16 }}>
            <div>
              <label className="sm mute" htmlFor="got">Year you got it</label>
              <input className="under" id="got" inputMode="numeric" maxLength={4} value={f.yearBought} onChange={(e) => set('yearBought', e.target.value)} placeholder={`e.g. ${YEAR - 3}`} />
            </div>
            {!f.boughtNew ? (
              <div>
                <label className="sm mute" htmlFor="made">Year it was made <span className="faint">optional</span></label>
                <input className="under" id="made" inputMode="numeric" maxLength={4} value={f.yearMade} onChange={(e) => set('yearMade', e.target.value)} placeholder="Roughly" />
              </div>
            ) : <div />}
          </div>
          {!f.boughtNew && <p className="hint">Or when it was first sold new. A guess is fine, or leave it blank. We count its age from then.</p>}
        </div>

        {/* ---------- still have it? ---------- */}
        <div className="field">
          <span className="l">Do you still have it?</span>
          <Seg label="Do you still have it?" value={f.stillHave} options={[[true, 'Yes'], [false, 'No, it’s gone']]} onChange={(v) => set('stillHave', v)} />
          {!f.stillHave && (
            <>
              <div className="chips" role="group" aria-label="What happened to it?" style={{ marginTop: 14 }}>
                {(Object.entries(HOWS) as [LeftHow, string][]).map(([k, l]) => (
                  <button key={k} type="button" aria-pressed={f.leftHow === k} onClick={() => set('leftHow', k)}>{l}</button>
                ))}
              </div>
              <div className="two" style={{ marginTop: 16 }}>
                <div>
                  <label className="sm mute" htmlFor="left">Year it left you</label>
                  <input className="under" id="left" inputMode="numeric" maxLength={4} value={f.yearLeft} onChange={(e) => set('yearLeft', e.target.value)} placeholder={`e.g. ${YEAR - 1}`} />
                </div>
                <div />
              </div>
            </>
          )}
        </div>

        {/* ---------- working? ---------- */}
        <div className="field">
          <span className="l">{f.stillHave ? 'Is it still working?' : 'Was it working when it left you?'}</span>
          <Seg label="Is it working?" value={f.status} options={[['yes', 'Yes'], ['kind_of', 'Kind of'], ['no', 'No']]} onChange={(v) => set('status', v)} />
          <p className="hint">{hint}</p>
          {f.status === 'no' && f.stillHave && (
            <div className="two" style={{ marginTop: 8 }}>
              <div>
                <label className="sm mute" htmlFor="stopped">Year it stopped <span className="faint">optional</span></label>
                <input className="under" id="stopped" inputMode="numeric" maxLength={4} value={f.yearStopped} onChange={(e) => set('yearStopped', e.target.value)} />
              </div>
              <div />
            </div>
          )}
        </div>

        {/* ---------- notes ---------- */}
        <div className="field">
          <label className="l" htmlFor="notes">Notes <span className="faint" style={{ fontWeight: 400 }}>optional</span></label>
          <textarea className="under" id="notes" rows={2} maxLength={2000} value={f.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Repairs, quirks, anything worth knowing" />
          <label className="chk sm mute" style={{ marginTop: 14 }}>
            <input type="checkbox" checked={f.notesPublic} onChange={(e) => set('notesPublic', e.target.checked)} />
            Share my notes on the product page, without my name
          </label>
        </div>

        {showConsent && (
          <div className="box field">
            <label className="chk">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                <b style={{ fontWeight: 600 }}>{CONSENT_WORDING.split('. ')[0]}.</b> {CONSENT_WORDING.split('. ').slice(1).join('. ')}{' '}
                <Link href="/settings" className="mute">How my data is used</Link>
              </span>
            </label>
          </div>
        )}

        <p className="err" role="alert">{err}</p>
        <button className="btn full" disabled={pending}>
          {pending ? 'Saving…' : editId ? 'Save changes' : 'Save to my list'}
        </button>
        {editId && (
          <button
            type="button"
            className="link sm"
            style={{ marginTop: 16 }}
            onClick={() => (sure ? start(() => deleteItem(editId)) : setSure(true))}
          >
            {sure ? 'Press again to remove it for good' : 'Remove from my list'}
          </button>
        )}
      </form>
    </>
  );
}

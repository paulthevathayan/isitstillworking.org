'use client';
import { useEffect, useState } from 'react';
import Star from '@/components/Star';

// Shown once, right after something is logged: a star pops in, sparks fly out and the score counts up.
export default function Celebrate({ name, gained, stars, total }: { name: string; gained: number; stars: number; total: number }) {
  const [shown, setShown] = useState(total - gained);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    // Drop ?logged from the address so a refresh doesn't replay it.
    window.history.replaceState(window.history.state, '', '/my-stuff');
    const from = total - gained;
    const start = performance.now() + 450;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - start) / 700));
      setShown(Math.round(from + gained * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const t = setTimeout(() => setOpen(false), 6000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, [total, gained]);

  if (!open) return null;
  return (
    <div className="cele" role="status">
      <span className="cele-star">
        {Array.from({ length: 10 }, (_, n) => (
          <i key={n} style={{ '--a': `${n * 36}deg` } as React.CSSProperties} />
        ))}
        <Star size={44} />
      </span>
      <span className="grow">
        <b>Logged! {name}</b>
        <span className="mute sm" style={{ display: 'block' }}>
          Star number {stars}. Thanks, every log makes the numbers more real.
        </span>
      </span>
      <span className="cele-pts">
        <span className="cele-gain">+{gained}</span>
        <b>{shown}</b>
        <span className="sm mute">points</span>
      </span>
      <button className="cele-x" onClick={() => setOpen(false)} aria-label="Close">×</button>
    </div>
  );
}

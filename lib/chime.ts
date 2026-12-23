'use client';
// A short bright "ding-ding-ding" made in the browser, so there is no sound file to load.
let ctx: AudioContext | null = null;

export function chime() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = 0.22;
    out.connect(ctx.destination);
    // Rising major arpeggio, each note a sine with a soft octave shimmer on top.
    [1318.5, 1661.2, 1975.5, 2637].forEach((f, n) => {
      const t = now + n * 0.07;
      for (const [mult, vol] of [[1, 1], [2, 0.25]] as const) {
        const o = ctx!.createOscillator();
        const g = ctx!.createGain();
        o.type = 'sine';
        o.frequency.value = f * mult;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(vol * (n === 3 ? 0.8 : 1), t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (n === 3 ? 0.9 : 0.35));
        o.connect(g).connect(out);
        o.start(t);
        o.stop(t + 1);
      }
    });
  } catch {
    // No sound is fine.
  }
}

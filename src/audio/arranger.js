// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE ARRANGER: turns a tune and its chords (data/score.js) and the feeling it should have (data/moods.js) into an
   orchestra, a sixteenth at a time, the way a film is scored. Nothing in it keeps time on a drum. What moves the music on:
     the bed      each chord spread wide over the strings, every bar a breath in and out
     the tune     sung: each note runs into the next, swells and falls, on whoever the feeling asks for
     the second   long notes inside the harmony, that hang over from one chord and settle into the next
     the motion   harp, rolling low strings, waves: `moves`
     the crest    horns and a run in the violins into the top of a phrase; the only place a timpani belongs
   A phrase starts under its level and climbs to its third bar (arch), and slows a hair at its end (audio/music.js lean).

   makeArranger(k): k is the instruments as audio/music.js has them. step(s) plays one sixteenth of:
     t when · ls 0..63 in the phrase · sd a sixteenth's length · I how much orchestra (0..1) · S the mood · M { prog, lead }
     nf(semitone) → Hz · up, wide: see FORMS · next: the next phrase's first chord · moves: instead of the mood's own */
const tier = I => I < 0.4 ? 0 : I < 0.74 ? 1 : 2;
const ROLL = [0, 2, 3, 4, 3, 2], WAVE = [0, 1, 2, 3, 4, 5, 6, 7, 7, 6, 5, 4, 3, 2, 1, 0];
export const SOLO = { horn: 0.5, lowhorn: 0.6 };
export const arch = ls => 0.82 + 0.26 * Math.sin(Math.PI * Math.min(1, (ls + 6) / 78));

export function makeArranger(k){
  const { play, soon, voice, pluck, timpRoll, timpani, swell } = k;
  const SING = { a: 0.11, rel: 0.4, arc: [0.6, 0.45, 0.72] }, BLOW = { a: 0.06, rel: 0.3, arc: [0.72, 0.4, 0.8] }, BED = { a: 0.7, rel: 0.9, arc: [0.5, 0.5, 0.55] };
  // a soft note is a dark one, whoever plays it
  const dark = (o, I, lo, hi) => ({ ...o, lp: lo + I * hi });
  const str = (t, f, d, g, I) => play('str', t, f, d, g, dark(SING, I, 1500, 5500));
  const hn = (t, f, d, g, I) => play('horn', t, f, d, g, dark(BLOW, I, 900, 3600));

  /* who can have a tune (data/moods.js `tune`, `under`): t when, f its pitch, d how long, g how much of it, I the intensity */
  const VOICES = {
    violins: (t, f, d, g, I) => { str(t, f, d, 0.06 * g, I); soon(() => str(t + 0.012, f * 2, d, 0.044 * g, I)); },
    high:    (t, f, d, g, I) => { str(t, f * 2, d, 0.042 * g, I); soon(() => play('flute', t, f, d, 0.036 * g, SING)); },
    violas:  (t, f, d, g, I) => str(t, f, d, 0.026 * g, I),
    celli:   (t, f, d, g, I) => str(t, f / 2, d, 0.032 * g, I),
    cellos:  (t, f, d, g, I) => { play('cello', t, f / 2, d, 0.05 * g, SING); soon(() => { str(t + 0.01, f / 2, d, 0.034 * g, I); str(t, f, d, 0.028 * g, I); }); },
    horns:   (t, f, d, g, I) => { hn(t, f / 2, d, 0.03 * g, I); soon(() => str(t, f, d, 0.02 * g, I)); },
    grand:   (t, f, d, g, I) => { VOICES.violins(t, f, d, g, I); soon(() => { hn(t, f / 2, d, 0.028 * g, I); if (I > 0.82) play('tpt', t, f, d, 0.009 * g, dark(BLOW, I, 1200, 2600)); }); },
    brass:   (t, f, d, g, I) => { hn(t, f / 2, d, 0.03 * g, I); soon(() => { play('tbn', t, f / 2, d, 0.018 * g, dark(BLOW, I, 700, 2400)); str(t, f, d, 0.022 * g, I); if (I > 0.86) play('tpt', t, f, d, 0.009 * g, dark(BLOW, I, 1200, 2600)); }); },
    dark:    (t, f, d, g, I) => { play('aah', t, f, d, 0.036 * g, SING); soon(() => { str(t, f / 2, d, 0.036 * g, I); play('tbn', t, f / 2, d, 0.012 * g, dark(BLOW, I, 500, 1500)); }); },
    crypt:   (t, f, d, g, I) => { play('ooh', t, f / 2, d, 0.034 * g, SING); soon(() => { play('aah', t, f, d, 0.014 * g, SING); play('tbn', t, f / 4, d, 0.018 * g, dark(BLOW, I, 500, 1500)); str(t, f / 2, d, 0.024 * g, I); }); },
    howl:    (t, f, d, g, I) => { hn(t, f / 2, d, 0.032 * g, I); soon(() => { play('cello', t, f / 2, d, 0.04 * g, SING); str(t, f, d, 0.02 * g, I); }); },
  };
  // (one horn is louder than one flute: what evens the soloists out. As a second line, a horn is quieter still)
  const sing = (who, t, f, d, g, I) => VOICES[who] ? VOICES[who](t, f, d, g, I) : k.INSTR[who](t, f, d, 0.055 * (SOLO[who] || 1) * g);
  const UNDER = { horn: 0.55, horns: 0.4, cello: 0.7, cellos: 0.55, high: 0.6 };

  // how far above the bass the chord has a third, or a fifth, or whatever stands nearest to one (chords come in any inversion)
  const over = (P, want) => { let b = want, far = 99; for (const c of P.chord){ const n = (((c - P.bass) % 12) + 12) % 12; if (n && Math.abs(n - want) < far){ far = Math.abs(n - want); b = n; } } return b; };
  let scale = null, scaleOf = null;   // the notes a tune's own chords are made of
  const inScale = (prog, n) => { if (scaleOf !== prog){ scaleOf = prog; scale = new Set(prog.flatMap(p => p.chord.map(c => ((c % 12) + 12) % 12))); } return scale.has(((n % 12) + 12) % 12); };
  // a chord spread over the strings: the root and its fifth low, the third up where it can be heard
  const spread = (P, bed) => { const [a, b, c] = [...P.chord].sort((x, y) => x - y);
    return bed === 'open' ? [[P.bass, 1], [P.bass + over(P, 7), 0.6], [a, 0.6], [c, 0.7]] : bed === 'glass' ? [[P.bass, 0.8], [c, 0.45], [a + 12, 0.7], [b + 12, 0.7], [c + 12, 0.5]]
      : bed === 'dark' ? [[P.bass, 1.2], [P.bass + 12, 0.6], [a, 0.9], [b, 0.8], [c, 0.7]] : [[P.bass, 1], [a, 0.8], [c, 0.8], [b + 12, bed === 'cold' ? 0.55 : 0.8]]; };
  // the second line: the chord tone nearest the last one that isn't it, hanging over from the bar before when it is a step away
  let inner = 19, was = 19;
  function second(P, lead){ was = inner;
    let best = null, far = 99; for (const c of P.chord) for (const o of [0, 12]){ const n = c + o, d = Math.abs(n - inner); if (n < 12 || n > 27) continue; const cost = (d === 0 ? 4 : d) + (lead % 12 === n % 12 ? 2 : 0); if (cost < far){ far = cost; best = n; } }
    inner = best == null ? P.chord[1] : best; }

  function bed(s, P, bar, A){ const { t, sd, I, S, nf } = s, d = sd * 16;
    const lp = (S.bed === 'warm' ? 1500 : S.bed === 'dark' ? 700 : 1100) + I * 3000, g = (0.012 + I * 0.012) * A;
    for (const [n, w] of spread(P, S.bed)) soon(() => play('str', t, nf(n), d, g * w, { ...BED, lp }));
    if (S.nine && inScale(s.M.prog, P.bass + 2)) soon(() => play('str', t, nf((((P.bass + 2) % 12) + 12) % 12 + 36), d, g * 0.4, { ...BED, lp: 2600 }));
    voice(t, nf(P.bass - 12), d * 1.02, { type: 'sine', gain: 0.03 + I * 0.03, attack: 0.4, filter: 300 });
    if (I > S.choir) for (const c of P.chord) soon(() => play(I > 0.7 ? 'aah' : 'ooh', t, nf(c + (I > 0.7 ? 12 : 0)), d, (0.007 + I * 0.01) * A, BED));
    if (I > S.brass){ const h = { a: 0.35, rel: 0.6, arc: [0.4, 0.55, 0.6], lp: 700 + I * 1600 };   // the low brass breathe with them, never stab
      soon(() => { play('tbn', t, nf(P.bass + 12), d, 0.017 * I * A, h); play('horn', t, nf(P.chord[0]), d, 0.014 * I * A, h); play('horn', t, nf(P.chord[2]), d, 0.012 * I * A, h); }); }
  }

  function motion(s, P, bar, inBar, A){ const { t, sd, I, S, nf } = s, how = s.moves || S.moves[tier(I)], b = P.bass + 12, [c0, c1, c2] = P.chord, third = over(P, 3.5), fifth = over(P, 7);
    const g = (0.01 + I * 0.014) * A, lp = 900 + I * 3200;
    if (how === 'harp'){ if (inBar % 2) return; const up = [c0, c2, c1 + 12, c0 + 24, c2 + 12, c1 + 12, c0 + 12, c2];
      pluck(t, nf(up[inBar >> 1]), sd * 4, (inBar ? 0.02 : 0.03) * A, 'harp'); }
    else if (how === 'roll'){   // threes against the bar's fours: it rolls instead of marching
      if (inBar % 4) return; const R = [b, b + fifth, b + 12, b + 12 + third, b + 12 + fifth], q = sd * 4 / 3;
      for (let i = 0; i < 3; i++){ const j = (inBar / 4 * 3 + i) % 6, w = 0.7 + 0.3 * Math.sin(Math.PI * (inBar + i * 1.3) / 16);
        soon(() => play('str', t + i * q, nf(R[ROLL[j]]), q * 1.15, g * 1.1 * w * (i ? 0.8 : 1), { a: 0.05, rel: 0.22, lp })); } }
    else if (how === 'wave'){ const R = [b, b + fifth, c0 + 12, c1 + 12, c2 + 12, c0 + 24, c1 + 24, c2 + 24], i = WAVE[inBar];
      play('str', t, nf(R[i]), sd * 1.5, g * (0.5 + i * 0.085), { a: 0.035, rel: 0.2, lp: lp + 600 }); }
    else if (how === 'surge'){ if (inBar % 2) return; const x = ((bar & 1) * 16 + inBar) / 32, w = 0.45 + 0.75 * x, hi = inBar % 8 === 6;
      play('str', t, nf(b + (hi ? fifth : 0)), sd * 1.9, g * 1.35 * w, { a: 0.03, rel: 0.16, lp: 600 + lp * w }); if (I > 0.6) play('str', t, nf(b + 12 + (hi ? third : inBar % 8 === 4 ? fifth : 0)), sd * 1.9, g * w, { a: 0.03, rel: 0.16, lp: 600 + lp * w }); }
    else if (how === 'drive'){ const x = (bar * 16 + inBar) / 64, w = 0.5 + 0.6 * x, n = [b, b + 12, b + (inBar > 12 ? third : fifth), b + 12][inBar % 4];
      play('spic', t, nf(n), sd * 0.9, g * 0.75 * w * (inBar % 4 ? 0.7 : 1), { lp: 1100 + I * 2600 * w, det: Math.random() * 8 - 4 });
      if (inBar % 4 === 0) play('str', t, nf(b), sd * 4, g * 1.1 * w, { a: 0.05, rel: 0.25, lp }); }
    else if (how === 'swell'){ if (inBar % 8) return; play('str', t, nf(b - 12), sd * 7.6, g * 2.1, { a: 0.3, rel: 0.5, arc: [0.25, 0.5, 0.25], lp: 500 + I * 900 });
      play('str', t, nf(b), sd * 7.6, g * 1.2, { a: 0.3, rel: 0.5, arc: [0.25, 0.5, 0.25], lp: 700 + I * 1400 }); }
    else if (how === 'shimmer'){ if (inBar) return; for (const [c, w] of [[c0 + 24, 0.8], [c1 + 24, 0.6]]) play('trem', t, nf(c), sd * 16, g * 0.62 * w, { a: 0.9, rel: 0.6, arc: [0.3, 0.6, 0.35], lp: 3200 }); }
  }

  // a run up the violins into the next phrase, through the notes the tune's own chords are made of
  function run(s, prog, A){ const { t, sd, I, nf } = s, to = s.next.chord[0] + 24;
    const up = []; for (let n = to - 1; up.length < 7 && n > to - 24; n--) if (inScale(prog, n)) up.unshift(n);
    up.forEach((n, i) => soon(() => play('str', t + i * sd * 8 / up.length, nf(n), sd * 1.5, (0.008 + i * 0.0022) * (0.5 + I) * A, { a: 0.03, rel: 0.14, lp: 2600 + I * 4000 }))); }

  function step(s){
    const { ls, S, M, nf, t, sd } = s, bar = ls >> 4, inBar = ls % 16, A = arch(ls), I = s.I;
    // at half speed the tune's first or second half takes the whole phrase
    const src = s.wide ? (s.wide - 1) * 32 + ls / 2 : ls, P = M.prog[Math.floor(src / 16)], full = tier(I);
    if (inBar === 0){
      bed(s, P, bar, A);
      const top = M.lead.find(L => L[0] >= Math.floor(src)); second(P, top ? top[1] : 0);
      if (S.under && I > 0.24){ const w = (0.55 + I * 0.25) * (UNDER[S.under] || 1), hang = Math.abs(was - inner) <= 2 && was !== inner && bar > 0;
        if (hang) soon(() => sing(S.under, t, nf(was), sd * 4.4, w * 0.9, I));
        soon(() => sing(S.under, t + (hang ? sd * 4 : 0), nf(inner), sd * (hang ? 12 : 16), w * A, I)); }
    }
    motion(s, P, bar, inBar, A);
    // the way to the top: horns climb, the violins run, and on a big phrase a roll and a cymbal go with them
    if (bar === 3 && inBar === 8 && I > 0.5 && !s.last){
      if (S.runs && full) run(s, M.prog, A);
      if (full === 2) soon(() => { play('horn', t, nf(s.next.chord[0]), sd * 8, 0.016 * I, { swell: true, lp: 2600 }); play('tbn', t, nf(s.next.bass + 12), sd * 8, 0.014 * I, { swell: true, lp: 1800 }); });
      if (I > S.crest && s.crest){ swell(t, 0.016 + I * 0.012, sd * 8); timpRoll(t + sd * 2, nf(s.next.bass + 12), sd * 6, 0.03 + I * 0.04); } }
    if (ls === 0 && I > S.crest && s.top) timpani(t, nf(P.bass + 12), 0.1 + I * 0.08);
    // the tune: each note runs on into the one after it
    for (let i = 0; i < M.lead.length; i++){ const L = M.lead[i]; if (L[0] !== src) continue;
      const nx = M.lead[i + 1], gap = (nx ? nx[0] : 64) - L[0], len = Math.min(gap, L[2] + 2) * (s.wide ? 2 : 1) * sd * 1.06, g = (0.75 + I * 0.45) * A * (L[0] % 16 === 0 ? 1.06 : 1);
      sing(S.tune[s.wide ? 2 : full], t, nf(L[1]), len, g, I);
      if (s.up && full) soon(() => play('flute', t, nf(L[1] + 12), len, 0.016 * g, SING)); }
  }
  return { step, sing, VOICES };
}

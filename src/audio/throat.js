// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THROATS: what the enemies, the bosses and the squad sound like when they open their mouths. Nobody says a word. A LINE
// is a shape: how many syllables, how long each is, where the pitch goes. A VOICE is a throat: how big, how rough, and
// what it speaks through, a helmet's radio, a droid's tin speaker, a Sith lord's mask (data/voices.js has both). One is
// said by the other here, written into a short buffer (audio/voices.js plays it). Nothing here is a recording, and no two
// goes at a line come out the same.
//
// The throat itself is the old speech-synthesis one: a train of pulses (the vocal cords) and breath, through a row of
// resonances (the mouth) that move from vowel to vowel. Everything after that is what stands between the mouth and you.

export const VOICE_SR = 24000;
const SR = VOICE_SR, TAU = Math.PI * 2, H = 60;   // H: samples between two looks at the mouth (2.5 ms)
const rnd = Math.random, R = (a, b) => a + rnd() * (b - a), pick = l => l[Math.floor(rnd() * l.length)];
/* a value a share u of the way along a list: [1, 1.4, 0.8] rises, then falls */
const along = (l, u) => { if (!Array.isArray(l)) return l; const x = u * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)); return i < 0 ? l[0] : l[i] + (l[i + 1] - l[i]) * (x - i); };

/* the mouth's first three resonances, Hz, for a grown man's; a voice's `size` scales them all */
const VOWEL = {
  a: [730, 1090, 2440], y: [660, 1720, 2410], e: [530, 1840, 2480], i: [290, 2250, 2900], o: [560, 850, 2410], u: [320, 870, 2240], x: [620, 1190, 2390], r: [480, 1300, 1660],
  m: [270, 950, 2200],   // (lips shut)
};
/* how a syllable starts: [seconds before the vowel, what the mouth does]: a stop shuts it off and bursts (at Hz), s hisses, h breathes,
   m hums, w y r slide in from another vowel */
const ONSET = { k: { shut: 0.03, burst: 1900 }, t: { shut: 0.026, burst: 3900 }, p: { shut: 0.03, burst: 800 }, g: { shut: 0.02, burst: 1500, soft: 1 }, d: { shut: 0.018, burst: 3000, soft: 1 },
  s: { hiss: 0.055, burst: 5200 }, f: { hiss: 0.05, burst: 2600 }, h: { breath: 0.045 }, m: { hum: 0.05, from: 'm' }, n: { hum: 0.04, from: 'm' }, w: { from: 'u' }, y: { from: 'i' }, r: { from: 'r' }, '': {} };

/* ---------- the line, as the mouth moves through it: one row of numbers every H samples ---------- */
function plan(V, L){
  // (a set piece, `ds`, says how long each syllable is; anything else is n of them, each some length between d's two)
  const n = L.ds ? L.ds.length : Math.round(R(...L.n)), syl = [], tempo = V.tempo || 1; let t = L.lead || 0.01;
  for (let i = 0; i < n; i++){
    const u = n > 1 ? i / (n - 1) : 0.5, on = ONSET[pick(L.ds && L.on ? [L.on[i % L.on.length]] : L.on || V.on || ['', 'h', 'k', 't', 'g', 'd', 'm', 'w', 'r', 's'])];
    const pre = (on.shut || on.hiss || on.breath || on.hum || 0) / tempo, d = (L.ds ? L.ds[i] * R(0.92, 1.08) : R(...L.d)) / tempo, v = VOWEL[pick(L.v || V.v || 'aeouxyi')], to = L.to ? VOWEL[pick(L.to)] : rnd() < 0.3 ? VOWEL[pick(V.v || 'aeoux')] : v;
    syl.push({ t0: t + pre, t1: t + pre + d, pre, on, v, to, u, k: along(L.g ?? 1, u) * R(0.85, 1.1), sp: R(-1, 1) * (V.sing ?? 0.07) });
    t += pre + d + (L.gap || 0) * R(0.5, 1.5);
  }
  const N = Math.ceil((t + (L.tail || 0.06)) * SR / H), F = [0, 1, 2].map(() => new Float32Array(N)), f0 = new Float32Array(N), av = new Float32Array(N), ah = new Float32Array(N), af = new Float32Array(N), ff = new Float32Array(N).fill(3000);
  const T0 = syl[0].t0, T1 = syl[n - 1].t1, bend = L.bend || (n > 1 ? [1.05, 0.92] : [1, 1]);   // (the pitch's path runs the length of the line)
  for (let j = 0, s = 0; j < N; j++){
    const T = j * H / SR;
    while (s < syl.length - 1 && T > (syl[s].t1 + syl[s + 1].t0 - syl[s + 1].pre) / 2) s++;
    const S = syl[s], x = Math.max(0, Math.min(1, (T - S.t0) / (S.t1 - S.t0))), O = S.on, slide = O.from ? Math.max(0, 1 - (T - S.t0 + 0.01) / 0.05) : 0;
    for (let k = 0; k < 3; k++){ let f = S.v[k] + (S.to[k] - S.v[k]) * x; if (slide > 0) f += (VOWEL[O.from][k] - f) * Math.min(1, slide); F[k][j] = f; }
    f0[j] = V.f0 * along(L.p, Math.max(0, Math.min(1, (T - T0) / (T1 - T0)))) * along(bend, x) * (1 + S.sp);
    if (V.steps) f0[j] = V.f0 * Math.pow(2, Math.round(Math.log2(f0[j] / V.f0) * V.steps) / V.steps);   // (a machine speaks in notes)
    const up = L.up || 0.014, down = L.down || 0.045;
    if (T >= S.t0) av[j] = S.k * Math.min(1, (T - S.t0) / up) * (T > S.t1 - down ? Math.max(0, (S.t1 - T) / down) : 1) * (1 - 0.25 * x);
    else if (T >= S.t0 - S.pre){
      if (O.hum) av[j] = 0.35 * S.k;
      if (O.breath) ah[j] = 0.5 * S.k * (1 - (S.t0 - T) / S.pre * 0.6);
      if (O.hiss){ af[j] = 0.4 * S.k; ff[j] = O.burst; }
    }
    if (O.shut && Math.abs(T - S.t0) < 0.008){ af[j] = (O.soft ? 0.4 : 0.8) * S.k; ff[j] = O.burst; }
    if (O.shut && !O.soft && T >= S.t0 && T < S.t0 + 0.022) ah[j] = Math.max(ah[j], 0.45 * S.k);
  }
  const ease = (a, tau) => { const k = 1 - Math.exp(-H / SR / tau); for (let j = 1; j < N; j++) a[j] = a[j - 1] + (a[j] - a[j - 1]) * k; };
  for (const a of F) ease(a, 0.011); ease(f0, 0.012); ease(av, 0.003); ease(ah, 0.006); ease(af, 0.0025);
  return { N, F, f0, av, ah, af, ff };
}

/* ---------- the throat ---------- */
/* r: another throat saying the same thing at r times the pitch, out of a head to match (FX with) */
function sing(P, V, L, r = 1){
  const N = P.N, o = new Float32Array(N * H), size = (V.size || 1) * Math.pow(r, 0.35), rough = (V.rough || 0) * (L.rough ?? 1) + (L.addRough || 0), breath = (V.breath ?? 0.12) * (L.breath ?? 1);
  // the row of resonances: three that move, two that don't, each fed by the last (written out by hand: this is the hot loop)
  const bw = 1 + rough * 0.6, rad = b => Math.exp(-Math.PI * b * bw / SR), r1 = rad(80), r2 = rad(100), r3 = rad(150), r4 = rad(260), r5 = rad(340);
  const cos = f => 2 * Math.cos(TAU * Math.min(f, SR * 0.47) / SR), b4 = r4 * cos(3500 * size), b5 = r5 * cos(4500 * size), c1 = r1 * r1, c2 = r2 * r2, c3 = r3 * r3, c4 = r4 * r4, c5 = r5 * r5;
  let p1 = 0, q1 = 0, p2 = 0, q2 = 0, p3 = 0, q3 = 0, p4 = 0, q4 = 0, p5 = 0, q5 = 0, z1 = 0, z2 = 0, last = 0;
  let ph = 0, k = 0, amp = 1, jit = 1, dark = 0, flut = R(0, TAU);
  const open = 0.46, shut = V.soft ?? 0.13, drop = open / shut / 2, tilt = 1 - Math.exp(-TAU * (V.bright || 3000) * (L.bright || 1) / SR), fr = TAU * (V.flutter || 26) / SR;
  for (let j = 0; j < N; j++){
    const n = Math.min(N - 1, j + 1), f0 = P.f0[j], f1 = P.f0[n] - f0, a0 = P.av[j], a1 = P.av[n] - a0, h0 = P.ah[j], s0 = P.af[j] * 0.3;
    const b1 = r1 * cos(Math.max(180, P.F[0][j] * size)), b2 = r2 * cos(P.F[1][j] * size), b3 = r3 * cos(P.F[2][j] * size), g1 = 1 - b1 + c1, g2 = 1 - b2 + c2, g3 = 1 - b3 + c3, g4 = 1 - b4 + c4, g5 = 1 - b5 + c5;
    const sc = 0.9 * cos(P.ff[j]), growl = 1 - rough * 0.42 * (0.5 + 0.5 * Math.sin(flut + 1.7 * Math.sin(flut * 0.37))); flut += fr * H;
    const rasp = rough * (V.rasp ?? 0.05);
    for (let m = 0; m < H; m++){
      const x = m / H, a = a0 + a1 * x, w = rnd() * 2 - 1;
      ph += (f0 + f1 * x) * r * jit / SR;
      if (ph >= 1){   // the next pulse: never quite the last one again. A rough throat drops every other, and loses its place
        ph -= 1; k ^= 1; jit = 1 + (rnd() - 0.5) * (0.012 + rough * 0.13); amp = (1 - rough * 0.62 * k) * (1 - rnd() * (0.05 + rough * 0.4));
      }
      const g = ph < open ? Math.sin(Math.PI * ph / open) * 0.5 : ph < open + shut ? -Math.sin(Math.PI / 2 * (ph - open) / shut) * drop : 0;   // (the cords open slowly and snap shut)
      dark += (g * amp - dark) * tilt;
      let y = dark * a * growl + w * (h0 * 0.22 + a * breath * (ph < open ? 0.3 : 0.12));
      y = g1 * y + b1 * p1 - c1 * q1; q1 = p1; p1 = y;
      y = g2 * y + b2 * p2 - c2 * q2; q2 = p2; p2 = y;
      y += w * a * rasp * amp * (ph < open ? 1 : 0.3);   // (a growl's rasp: air torn by the pulses, above where the vowel is)
      y = g3 * y + b3 * p3 - c3 * q3; q3 = p3; p3 = y;
      y = g4 * y + b4 * p4 - c4 * q4; q4 = p4; p4 = y;
      y = g5 * y + b5 * p5 - c5 * q5; q5 = p5; p5 = y;
      const s = w * s0 + sc * z1 - 0.81 * z2; z2 = z1; z1 = s;   // (a stop's burst, an s)
      o[j * H + m] = y + (y - last) * 3 + s * 0.3; last = y;   // (the rest of the mouth's resonances, all at once: a voice isn't dull)
    }
  }
  return o;
}

/* ---------- what stands between the mouth and you ---------- */
function biquad(o, type, f, q = 0.707){
  const w = TAU * Math.min(f, SR * 0.46) / SR, c = Math.cos(w), al = Math.sin(w) / 2 / q, a0 = 1 + al, a1 = -2 * c / a0, a2 = (1 - al) / a0; let b0, b1, b2;
  if (type === 'lp'){ b1 = (1 - c) / a0; b0 = b2 = b1 / 2; } else if (type === 'hp'){ b1 = -(1 + c) / a0; b0 = b2 = -b1 / 2; } else { b0 = al / a0; b1 = 0; b2 = -b0; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < o.length; i++){ const x = o[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] = y; }
  return o;
}
const peak = o => { let m = 1e-9; for (const v of o) if (Math.abs(v) > m) m = Math.abs(v); return m; };
const scale = (o, k) => { for (let i = 0; i < o.length; i++) o[i] *= k; return o; };
const longer = (o, secs) => { const n = new Float32Array(o.length + (secs * SR | 0)); n.set(o); return n; };
/* one sound laid over another, `at` seconds late */
const over = (o, src, at, k) => { const a = at * SR | 0; for (let i = 0; i < src.length && i + a < o.length; i++) o[i + a] += k * src[i]; };
const FX = {
  // swells in out of nothing, as if it ran backwards
  swell(o, u){ const n = o.length * u | 0; for (let i = 0; i < n; i++) o[i] *= Math.pow(i / n, 2.2); return o; },
  // a machine's voice: multiplied by a hum at f Hz
  ring(o, [f, k]){ for (let i = 0; i < o.length; i++) o[i] *= 1 - k + k * Math.sin(TAU * f * i / SR) * 1.4; return o; },
  // a cheap converter: the sample held, hz times a second
  crush(o, hz){ const n = SR / hz; let v = 0; for (let i = 0, next = 0; i < o.length; i++){ if (i >= next){ v = o[i]; next += n; } o[i] = v; } return o; },
  // a tin box, a mask, a helm: [ms, how long it rings on, how much]…
  box(o, list){ for (const [ms, fb, k] of list){ const d = Math.max(1, ms * SR / 1000 | 0), b = new Float32Array(o.length); for (let i = 0; i < o.length; i++){ b[i] = o[i] + (i >= d ? b[i - d] * fb : 0); } const g = 1 - Math.abs(fb) * 0.6; for (let i = 0; i < o.length; i++) o[i] += (b[i] * g - o[i]) * k; } return o; },
  drive(o, k){ scale(o, 1 / peak(o)); const n = Math.tanh(k); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] * k) / n; return o; },
  hp(o, f){ return biquad(biquad(o, 'hp', f), 'hp', f); },
  lp(o, f){ return biquad(biquad(o, 'lp', f), 'lp', f); },
  mid(o, [f, q, k]){ const b = biquad(o.slice(), 'bp', f, q); for (let i = 0; i < o.length; i++) o[i] += b[i] * k; return o; },
  trem(o, [hz, k]){ for (let i = 0; i < o.length; i++) o[i] *= 1 - k * (0.5 + 0.5 * Math.sin(TAU * hz * i / SR)); return o; },
  // a helmet's radio: keyed open with a click, a little static under the voice, and let go with a rush of it.
  // cut: it's never let go, the carrier just dies
  radio(o, { air = 0.05, click = 0.5, rush = 0.4, cut } = {}){
    const lead = 0.028 * SR | 0, tail = (cut ? 0.05 : 0.085) * SR | 0, n = o.length, r = new Float32Array(lead + n + tail), p = peak(o); let c = 0;
    for (let i = 0; i < r.length; i++){
      const w = rnd() * 2 - 1; c += (w - c) * 0.55;
      let v = i >= lead && i < lead + n ? o[i - lead] / p : 0;
      if (cut && i > lead + n * 0.8 && rnd() < 0.5) v = 0;   // (breaking up)
      const key = i < 60 ? click * Math.exp(-i / 14) * (i & 4 ? 1 : -1) : 0, a = i < lead ? air * 1.6 : i < lead + n ? air : (cut ? 1.6 : 1) * rush * Math.exp(-(i - lead - n) / (tail * (cut ? 0.25 : 0.5)));
      r[i] = v + key + c * a;
    }
    return biquad(biquad(r, 'hp', 420), 'lp', 3000, 0.9);
  },
  echo(o, list){ let far = 0; for (const [at] of list) far = Math.max(far, at); const src = o.slice(); o = longer(o, far); for (const [at, k] of list) over(o, src, at, k); return o; },
};
const ORDER = ['swell', 'ring', 'crush', 'box', 'drive', 'hp', 'lp', 'mid', 'trem', 'radio', 'echo'];

/* the loudest moment of it, as the ear weighs it */
function level(o){
  const w = SR * 0.045 | 0, k = 1 - Math.exp(-TAU * 160 / SR); let h = 0, h2 = 0, s = 0, m = 0; const q = new Float32Array(o.length);
  for (let i = 0; i < o.length; i++){ h += (o[i] - h) * k; let v = o[i] - h; h2 += (v - h2) * k; v -= h2; q[i] = v * v; s += q[i]; if (i >= w) s -= q[i - w]; if (s > m) m = s; }
  return Math.sqrt(m / w);
}
const LOUD = 0.16;
/* one voice says one line: the samples at VOICE_SR, all to the same loudness. A voice's own `lines` go over the shared ones */
export function speak(V, L){
  const fx = { ...V.fx, ...L.fx }, P = plan(V, L); let o = sing(P, V, L);
  // more throats at once: [pitch ratio, seconds late, level] each (a lord's under-voice, a choir)
  if (fx.with){ const one = level(o); o = longer(o, Math.max(...fx.with.map(w => w[1]))); for (const [r, at, k] of fx.with){ const u = sing(P, V, L, r); over(o, u, at, k * one / (level(u) || 1)); } }
  if (fx.radio && L.cut) fx.radio = { ...(fx.radio === true ? {} : fx.radio), cut: true };
  for (const k of ORDER) if (fx[k]) o = FX[k](o, fx[k] === true ? undefined : fx[k]) || o;
  const k = LOUD / (level(o) || 1); let top = 0, n = o.length;
  for (let i = 0; i < n; i++){ const v = o[i] * k, m = Math.abs(v); o[i] = m > 0.8 ? Math.sign(v) * (0.8 + 0.2 * Math.tanh((m - 0.8) / 0.2)) : v; if (m > top) top = m; }
  while (n > SR * 0.06 && Math.abs(o[n - 1]) < Math.min(top, 1) * 0.004) n--;
  const f = SR * 0.012 | 0; for (let i = 0; i < f; i++) o[n - 1 - i] *= i / f;
  return o.slice(0, n);
}

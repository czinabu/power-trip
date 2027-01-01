// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// EVENTS: the sounds of what a mission is about. A cable letting go, a press winding up, the lights failing, a ring of
// the Force rolling out across a floor: each plays from the spot it happens at, so you hear where to look. Nothing here
// is a beep, unless it's a machine that beeps.
//   event(name, pos, o)      once. o: { k (loudness, 1 as written), u (how far along it is, 0..1), secs (how long it takes) }
//   eventAll(name, pos, o)   the same, for code only the host runs (a mission's own): a co-op partner's screen plays it too
//   going(name, pos, u, k)   something that lasts, called every frame while it does: a torch on a door, a magnet winding
//                            up. It follows pos, u works it, and it dies away by itself once the calls stop
//   goingAll(…)              the same, for code only the host runs
// Something about to hurt YOU (a shell on its way down, a mine you've trodden on) is a warning: audio/warnings.js.

import { AE, hush, loop, noiseReady, place, play, tooSoon, warmNoise } from './engine.js';
import { call } from './calls.js';
import { gunShot } from './guns.js';
import { hit } from './hits.js';
import { S } from './sfx.js';
import { hooks } from '../net/run.js';
import { shared } from '../state.js';
import { clamp, rand } from '../utils.js';

const lo = (f, f2, t) => ({ type: 'lowpass', f, f2, t }), bp = (f, q = 1, f2, t) => ({ type: 'bandpass', f, q, f2, t }), hi = (f, f2, t) => ({ type: 'highpass', f, f2, t });
const times = (n, f) => { for (let i = 0; i < n; i++) f(i); };
const some = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const chop = (r, d = 1) => ({ r, d, type: 'square' });
// a texture (audio/textures.js) if it has been written, plain noise until then. All three get written on the first event
const TEX = ['leaves', 'blaze', 'whisper'], tex = n => { if (noiseReady(n)) return n; warmNoise([n]); return 'pink'; };
let warmed = false;
// a small hard knock · metal under more than it was made for: it sticks and slips · a low weight
const tap = (A, at, f, g, d = 0.012, q = 2) => A({ at, src: 'noise', g, a: 0.0008, d, filt: bp(f, q) });
const strain = (A, at, g, d, f = 30, band = 700) => A({ at, type: 'sawtooth', f, f2: f * rand(0.6, 1.6), fc: 'lin', g, a: d * 0.25, d: d * 0.75, filt: bp(band, 4.5, band * rand(0.8, 1.3)), jit: 0.1 });
const weight = (A, at, g, f = 70, f2 = 36, d = 0.35) => A({ at, type: 'sine', f, f2, g, a: 0.003, d, panK: 0.5 });

/* each: [how loud, the sound, s before the same one can start again in the same place]. A(spec) is play() at the spot;
   o has u, secs and the rest of what was asked, the spot itself (at), and o.hit(blow, stuff, …) and o.call(name, k) there */
export const EVENTS = {
  /* ---------- the big ones ---------- */
  // everything falls silent for `secs`, and then it comes (audio/engine.js hush): for whoever is near enough to feel it
  breath: [1, (A, o) => { if (place(o.at).d < 60) hush(o.secs + 0.08, 0.07, o.sure); }],
  // a blast. k: how big
  boom: [1, (A, o) => S.boom(o.at, o.k ?? 1)],

  /* ---------- hands on a machine ---------- */
  // a charge clamped on: the magnets bite, the latch turns, and it arms
  charge: [2.1, (A, o) => {
    o.hit('blunt', 'metal', { k: 0.6, rate: 1.35 }); tap(A, 0.07, 2600, 0.2); tap(A, 0.13, 1700, 0.25, 0.02);
    for (const [at, f] of [[0.3, 1150], [0.41, 1530]]) A({ at, type: 'square', f, g: 0.035, a: 0.002, d: 0.045, filt: lo(3200), jit: 0 });
  }],
  // a console being worked: a key, and what it answers, higher as you get in
  work: [1.9, (A, { u }) => {
    tap(A, 0, 1900, 0.12, 0.009); tap(A, 0.014, 520, 0.1, 0.02, 1.2);
    times(some(2, 3), i => A({ at: 0.05 + i * 0.045, type: 'square', f: 520 * (1 + u * 0.8) * [1, 1.12, 1.26, 1.5][some(0, 3)], g: 0.03, a: 0.002, d: 0.025, filt: lo(2400), jit: 0.005 }));
  }, 0.04],
  // a charge counting down
  tick: [1.5, (A, { u }) => { A({ type: 'square', f: 1050 + u * 500, g: 0.05, a: 0.0015, d: 0.032, filt: lo(3600), jit: 0 }); tap(A, 0, 3000, 0.1, 0.006); }, 0.04],
  // men setting themselves against a door
  brace: [2.1, (A, o) => { o.hit('clatter', 'armor', { k: 0.7 }); o.hit('step', 'metal', { k: 1, at: 0.09 }); }],
  // somebody shouting for help down a comm
  radio: [0.65, (A, o) => { o.call('squelch', 5); tap(A, 0, 2100, 0.12, 0.01); }, 0.3],
  // a base's horns: n blasts
  klaxon: [0.45, (A, { n = 3, hz = 330, gap = 0.62 }) => times(Math.min(n, 6), i => {
    for (const [m, g] of [[1, 0.12], [1.335, 0.08]]) A({ at: i * gap, type: 'sawtooth', f: hz * m * 0.93, f2: hz * m, ft: 0.08, g, a: 0.02, hold: gap * 0.5, d: gap * 0.25, drive: 0.5, filt: bp(900, 0.8), verb: 0.25, reach: 45, far: 140, jit: 0 });
  }), 0.3],
  // the storm horn on Vell's breakwater: two long low notes, a long way off
  stormhorn: [0.9, (A) => { for (const [at, f] of [[0, 77.8], [2.3, 73.4]]) for (const [m, g] of [[1, 0.2], [1.5, 0.09], [2.01, 0.07]]) A({ at, type: 'sawtooth', f: f * m * 0.96, f2: f * m, ft: 0.3, g, a: 0.22, hold: 1.2, d: 0.7, drive: 0.4, filt: lo(620), verb: 0.4, reach: 500, far: 1400, jit: 0 }); }, 4],
  // the pilots' bell at Tull's Landing
  stormbell: [0.8, (A) => { for (const [f, g, d] of [[392, 0.16, 1.5], [784, 0.07, 0.9], [1049, 0.05, 0.6], [196, 0.08, 1.8]]) A({ type: 'sine', f, g, a: 0.003, d, verb: 0.3, reach: 90, far: 420, jit: 0 }); tap(A, 0, 1800, 0.12, 0.02); }, 1],
  // a walker's head guns
  cannon: [1, (A, o) => gunShot('cannon', { pos: o.at, k: (o.k ?? 1) * 1.2 })],
  // a grenade lobbed, from your own side
  toss: [4.2, (A) => { tap(A, 0, 2300, 0.14); A({ at: 0.03, src: 'noise', color: 'pink', g: 0.14, a: 0.04, d: 0.12, filt: bp(480, 1.1, 1500) }); }],
  // a jetpack kicking somebody up off the ground
  jet: [0.7, (A) => { A({ src: 'noise', color: 'pink', g: 0.4, a: 0.02, d: 0.4, filt: bp(380, 0.8, 1900) }); weight(A, 0, 0.2, 120, 58, 0.25); }],
  // a crew setting up a launcher: the legs down, the tube in, the sight round
  setup: [1.6, (A, o) => { for (const at of [0, 0.16]) o.hit('blunt', 'metal', { at, k: 0.6, rate: 1.1 }); A({ at: 0.4, src: 'noise', g: 0.1, a: 0.1, d: 0.08, filt: bp(1400, 1.5, 2400) }); o.hit('blunt', 'metal', { at: 0.56, k: 0.8, rate: 0.9 }); times(5, i => tap(A, 0.8 + i * 0.05, 2300, 0.14, 0.01)); }],

  /* ---------- the power ---------- */
  // a lamp catching and dropping
  flicker: [1.7, (A) => {
    const d = rand(0.02, 0.07);
    tap(A, 0, 1700, 0.16, 0.008, 1.5);
    A({ src: 'noise', g: 0.05, a: 0.002, hold: d, d: 0.04, filt: bp(2600, 0.8), trem: chop(100) });
    A({ type: 'sawtooth', f: 100, g: 0.06, a: 0.002, hold: d, d: 0.04, filt: bp(900, 0.8), jit: 0.005 });
  }, 0.03],
  // the lights stutter and go: breakers dropping out, the hum running down
  failing: [1.35, (A, o) => {
    A({ type: 'sawtooth', f: 100, f2: 27, g: 0.12, a: 0.01, d: 1.1, filt: lo(800, 90), trem: { r: 17, d: 0.7, type: 'square' }, jit: 0.005 });
    A({ type: 'sine', f: 2300, f2: 170, g: 0.014, a: 0.01, d: 0.95 });
    for (const [at, k] of [[0, 0.8], [0.34, 0.55], [0.62, 0.9]]) o.hit('blunt', 'metal', { at, k, rate: 0.62 });
  }],
  // and then there's nothing but the last fan coming to a stop
  blackout: [0.85, (A, o) => { o.hit('blunt', 'metal', { k: 1, rate: 0.5 }); weight(A, 0, 0.2, 62, 26, 0.5); A({ src: 'noise', color: 'pink', g: 0.05, a: 0.01, d: 1.8, filt: bp(620, 2, 90) }); }],
  // a field coming up: the hum climbs, spits, and locks
  power: [1, (A, o) => {
    A({ type: 'sawtooth', f: 48, f2: 104, g: 0.1, a: 0.7, d: 0.5, filt: lo(220, 1300), jit: 0.005 }); A({ type: 'sawtooth', f: 72, f2: 157, g: 0.05, a: 0.7, d: 0.4, filt: lo(260, 1700), jit: 0.005 });
    A({ at: 0.25, src: 'noise', g: 0.05, a: 0.45, d: 0.12, filt: bp(2600, 1.2, 4400), trem: chop(43) });
    o.hit('bolt', 'field', { at: 0.76, k: 1.2, rate: 0.8 });
  }],
  // one that shuts at a stroke, over a hole in a hull
  seal: [1.5, (A, o) => { o.hit('bolt', 'field', { k: 1.3, rate: 0.75 }); A({ type: 'sawtooth', f: 208, f2: 104, g: 0.07, a: 0.004, d: 0.6, filt: lo(1800, 300) }); A({ src: 'noise', color: 'pink', g: 0.12, a: 0.002, d: 0.2, filt: bp(700, 0.8, 250) }); }],
  // an ion gun, or its burst
  ion: [0.85, (A) => {
    A({ type: 'sawtooth', f: 1700, f2: 85, g: 0.1, a: 0.003, d: 0.75, drive: 0.5, filt: bp(2600, 0.9, 420), verb: 0.2, reach: 26, far: 140 });
    A({ src: 'noise', g: 0.14, a: 0.002, d: 0.6, filt: bp(3400, 0.8, 900), trem: chop(58, 0.9), reach: 26, far: 140 });
    weight(A, 0, 0.3, 92, 32, 0.6);
    times(5, () => tap(A, rand(0.3, 1.1), rand(2600, 5200), 0.12, 0.01, 1));
  }],
  // a remote, shot out of the air
  pop: [1.35, (A, o) => { o.hit('bolt', 'shell', { k: 0.9 }); A({ type: 'square', f: 1100, f2: 130, g: 0.05, a: 0.002, d: 0.34, filt: bp(1500, 1, 500), trem: chop(31, 0.6) }); o.hit('clatter', 'shell', { at: 0.42, k: 0.7 }); }],
  // one darting round you on its little jets
  dart: [2.1, (A) => { A({ type: 'sawtooth', f: rand(210, 260), f2: 420, g: 0.05, a: 0.02, d: 0.11, filt: bp(1500, 1.6, 2600) }); A({ src: 'noise', g: 0.05, a: 0.015, d: 0.12, filt: bp(3000, 1, 1800) }); }, 0.05],
  // a droid sounding the ground ahead of it, and the ground answering
  ping: [1, (A) => { A({ type: 'triangle', f: 640, f2: 610, g: 0.05, a: 0.004, d: 0.26, verb: 0.4, jit: 0 }); A({ src: 'noise', g: 0.2, a: 0.003, d: 0.2, filt: bp(1250, 5, 900) }); A({ at: 0.24, src: 'noise', color: 'brown', g: 0.22, a: 0.01, d: 0.2, filt: lo(300, 120) }); }],
  found: [2.2, (A) => { for (const at of [0, 0.11]){ A({ at, type: 'square', f: 780, g: 0.04, a: 0.002, d: 0.04, filt: lo(2600), jit: 0 }); tap(A, at, 2400, 0.1, 0.008); } }],

  /* ---------- cable, plate and press ---------- */
  // a hook bites, and the line comes taut
  hook: [1.7, (A, o) => { A({ src: 'noise', g: 0.12, a: 0.05, d: 0.05, filt: bp(1800, 2, 5200) }); o.hit('blunt', 'metal', { at: 0.09, k: 0.9, rate: 1.3 }); tap(A, 0.17, 2300, 0.2); strain(A, 0.2, 0.3, 0.4, 36, 900); }],
  // a turn of it round a leg: tighter every time
  wind: [2.3, (A, { u }) => { times(5, i => tap(A, i * 0.034, 2200 + u * 500, 0.16, 0.009)); strain(A, 0.1, 0.35, 0.32, 24 + u * 24, 560 + u * 700); }, 0.05],
  // it parts: a crack, the end whipping back, and what's left of it ringing slack
  snap: [1.4, (A, o) => {
    A({ src: 'noise', g: 0.5, a: 0.0005, d: 0.025, filt: hi(1100), drive: 0.5 }); weight(A, 0, 0.12, 120, 50, 0.16);
    A({ type: 'sawtooth', f: 205, f2: 68, g: 0.16, a: 0.002, d: 0.55, filt: bp(1300, 1.6, 380), trem: { r: 27, d: 0.6, type: 'sine' } });
    A({ at: 0.06, src: 'noise', g: 0.22, a: 0.05, d: 0.2, filt: bp(4200, 1.2, 800) });
    o.hit('clatter', 'metal', { at: 0.4, k: 0.8 });
  }],
  // metal bending that was never meant to
  buckle: [1, (A, o) => { strain(A, 0, 0.45, 1.1, 34, 420); strain(A, 0.25, 0.3, 0.7, 52, 980); o.call('groan', 3); for (const at of [0.35, 0.62, 0.95]) tap(A, at, rand(1300, 2100), 0.3, 0.02); }],
  // a plate torn off what it was riveted to
  pry: [1.3, (A, o) => {
    A({ type: 'sawtooth', f: 590, f2: 205, g: 0.14, a: 0.02, d: 0.42, fm: { r: 2.7, i: 0.8, i2: 0.3 }, drive: 0.5, filt: bp(1900, 1.2, 700) }); A({ src: 'noise', g: 0.12, a: 0.01, d: 0.34, filt: bp(3000, 1, 1200), trem: chop(47, 0.9) });
    times(3, i => tap(A, i * 0.06, rand(1500, 2400), 0.3, 0.015)); o.hit('blunt', 'metal', { at: 0.5, k: 1.1, rate: 0.85 });
  }],
  // a magnet the size of a room takes hold
  grip: [0.6, (A, o) => { o.hit('blunt', 'metal', { k: 1.3, rate: 0.5 }); weight(A, 0, 0.34, 66, 34, 0.7); A({ type: 'sawtooth', f: 100, g: 0.13, a: 0.004, d: 1, drive: 0.5, filt: lo(1100, 160), jit: 0.004 }); times(6, () => tap(A, rand(0.05, 0.5), rand(2200, 4600), 0.12, 0.012, 1)); }],
  // a stamping press comes down on its bed, and lets its steam go
  press: [0.66, (A, o) => { o.hit('blunt', 'metal', { k: 1.4, rate: 0.45 }); o.hit('rubble', 'metal', { k: 0.35, rate: 0.7, at: 0.03 }); weight(A, 0, 0.5, 74, 30, 0.45); A({ at: 0.16, src: 'noise', g: 0.05, a: 0.05, hold: 0.15, d: 0.5, filt: hi(1900, 3200) }); }],

  /* ---------- stone, sea and air ---------- */
  // a crack running through what's over your head, and the grit it lets go
  crack: [1.3, (A, o) => { o.hit('bolt', 'stone', { k: 0.8, rate: 0.55 }); o.hit('rubble', 'stone', { k: 0.4, rate: 1.1, at: 0.05 }); o.call('pebbles', 1.2); }],
  // a slab of floor torn up out of it by nothing you can see. u: how far along a row of them it is, each a little higher
  upheave: [0.9, (A, o) => {
    if (!o.u){ o.hit('bolt', 'stone', { k: 0.9, rate: 0.5 }); A({ src: 'noise', color: 'brown', g: 0.45, a: 0.1, hold: 0.2, d: 0.7, filt: lo(170, 520) }); weight(A, 0, 0.3, 52, 74, 0.5); }
    o.hit('rubble', 'stone', { at: 0.02, k: 0.65, rate: 0.65 + o.u * 0.4 });
    A({ type: 'sine', f: 88 + o.u * 60, f2: 150 + o.u * 110, g: 0.12, a: 0.16, d: 0.3, verb: 0.3, jit: 0.01 });
  }, 0.05],
  // …and let fall back where it came from
  slab: [1.1, (A, o) => { o.hit('fall', 'stone', { k: 1.2, rate: 0.5 }); o.hit('rubble', 'stone', { at: 0.03, k: 0.8, rate: 0.75 }); weight(A, 0, 0.34, 80, 32, 0.35); }, 0.05],
  // a floor giving way under a whole hall
  split: [0.9, (A, o) => {
    A({ src: 'noise', color: 'brown', g: 0.5, a: 0.08, hold: 0.5, d: 1.4, filt: lo(420, 80), panK: 0.5 }); weight(A, 0, 0.3, 58, 27, 1.3);
    times(6, i => o.hit(i % 2 ? 'rubble' : 'bolt', 'stone', { at: i * 0.17 + rand(0, 0.1), k: rand(0.5, 1), rate: rand(0.5, 0.75) }));
  }],
  // a tall shelf going over: it creaks, it leans, everything on it slides
  topple: [2.5, (A, o) => { strain(A, 0, 0.5, 0.8, 21, 560); strain(A, 0.35, 0.4, 0.6, 34, 820); times(4, i => o.hit('clatter', 'wood', { at: 0.45 + i * 0.13, k: 0.4 + i * 0.15 })); }],
  // rock on its way down a slope
  slide: [0.9, (A, o) => {
    A({ src: 'noise', color: 'brown', g: 0.5, a: o.secs * 0.7, d: o.secs * 0.6, filt: lo(170, 420), reach: 20, far: 110 });
    times(7, i => o.hit('fall', 'stone', { at: o.secs * (i + Math.random()) / 7, k: 0.3 + i * 0.1, rate: rand(0.45, 0.7), reach: 20 }));
  }],
  // a crate working loose on a deck that isn't level any more
  slip: [1.8, (A, o) => { o.hit('scrape', 'metal', { k: 1.2, rate: 0.8 }); strain(A, 0, 0.3, Math.min(0.9, o.secs), 26, 560); o.hit('scrape', 'metal', { k: 1.6, rate: 0.9, at: o.secs * 0.6 }); }],
  // something heavy bowling along: each time it comes down
  tumble: [0.9, (A, { hit: H, stuff = 'stone' }) => { H('fall', stuff, { k: 1.1, rate: rand(0.5, 0.65) }); H('rubble', stuff, { k: 0.35, rate: 0.9 }); weight(A, 0, 0.18, 78, 40, 0.14); }, 0.1],
  // hands and a lever in a fall of rubble
  dig: [1.3, (A, o) => { o.hit('scrape', 'stone', { k: 1.4 }); o.hit('clatter', 'stone', { k: 0.8, at: 0.12 }); }, 0.1],
  // a floor of a city going into the sea
  founder: [0.85, (A, o) => { o.call('groan', 4); strain(A, 0.2, 0.4, 1.3, 24, 380); A({ src: 'noise', color: 'brown', g: 0.4, a: 0.3, hold: 0.2, d: 1.5, filt: lo(260, 90) }); A({ at: 0.35, src: 'noise', color: 'pink', g: 0.1, a: 0.3, d: 1.1, filt: bp(900, 0.6, 400) }); }],
  // a wall of water drawing itself up
  surge: [1, (A, { secs }) => {
    A({ src: 'noise', color: 'brown', g: 0.4, a: secs * 0.85, d: secs * 0.6, filt: lo(150, 520), reach: 30, far: 120 }); A({ src: 'noise', color: 'pink', g: 0.12, a: secs * 0.9, d: secs * 0.5, filt: bp(420, 0.6, 1500), reach: 30, far: 120 });
    A({ at: secs * 0.45, src: 'noise', g: 0.03, a: secs * 0.5, d: 0.8, filt: hi(3000), reach: 30, far: 120 });
  }, 1],
  // a ship heeling over: her hull complains, and whatever's loose on deck goes across it
  heel: [0.9, (A, o) => { o.call('groan', 3); strain(A, 0.3, 0.25, 0.9, 27, 520); times(3, i => o.hit('clatter', 'wood', { at: 0.4 + i * rand(0.15, 0.3), k: 0.4 })); A({ at: 0.5, src: 'noise', color: 'pink', g: 0.12, a: 0.15, d: 0.9, filt: bp(1200, 0.6, 500) }); }, 0.8],
  // a seam going in a hull, `secs` before it's a hole
  tear: [0.7, (A, { secs }) => {
    A({ type: 'sawtooth', f: 165, f2: 330, fc: 'lin', g: 0.1, a: secs * 0.9, d: 0.1, fm: { r: 2.7, i: 0.3, i2: 0.9 }, filt: bp(1300, 1.6, 2600) }); A({ src: 'noise', g: 0.2, a: secs * 0.92, d: 0.08, filt: bp(1900, 0.8, 3600) });
    times(6, i => tap(A, secs * (1 - Math.pow(1 - (i + 1) / 7, 1.6)), rand(1300, 2300), 0.3, 0.02));
  }],
  // and the air going out through it
  outrush: [1, (A, { secs, hit: H }) => {
    const hold = Math.max(0.1, secs - 0.7);
    A({ src: 'noise', color: 'pink', g: 0.4, a: 0.05, hold, d: 0.6, filt: bp(620, 0.6, 380) }); A({ src: 'noise', color: 'brown', g: 0.3, a: 0.05, hold, d: 0.6, filt: lo(260) });
    A({ src: 'noise', g: 0.3, a: 0.25, hold: hold - 0.2, d: 0.6, filt: bp(1250, 13, 1020), vib: { r: 3, d: 60 } });
    times(5, () => H('clatter', 'metal', { at: rand(0.1, secs * 0.8), k: rand(0.3, 0.7) }));
  }, 0.5],
  // the weight going off everything in a ship at once…
  float: [0.55, (A, o) => {
    A({ type: 'sine', f: 128, f2: 31, g: 0.24, a: 0.02, d: 1.3 }); A({ type: 'sawtooth', f: 84, f2: 24, g: 0.07, a: 0.02, d: 1.2, filt: lo(600, 90) }); A({ src: 'noise', color: 'pink', g: 0.14, a: 0.6, d: 0.9, filt: bp(260, 0.9, 1500) });
    times(4, () => o.hit('clatter', 'metal', { at: rand(0.2, 1.1), k: rand(0.2, 0.4), rate: 1.15 }));
  }],
  // …and coming back
  settle: [0.6, (A, o) => { weight(A, 0, 0.5, 72, 28, 0.6); o.hit('blunt', 'metal', { k: 1.2, rate: 0.5 }); times(6, i => o.hit(i % 2 ? 'fall' : 'clatter', 'metal', { at: 0.02 + i * rand(0.02, 0.08), k: rand(0.5, 1) })); }],
  // a crate or a stall broken to pieces
  smash: [1.6, (A, { hit: H, stuff = 'wood' }) => { H('rubble', stuff, { k: 1 }); H('fall', stuff, { k: 0.8, rate: 0.8 }); H('clatter', stuff, { at: 0.18, k: 0.7 }); }],
  // a crate hauled up off the ground by nothing you can see, `secs` before it's thrown
  heave: [0.7, (A, { secs, hit: H }) => { A({ src: 'noise', color: 'pink', g: 0.24, a: secs * 0.9, d: 0.15, filt: bp(190, 1, 900) }); A({ type: 'sine', f: 58, f2: 104, g: 0.12, a: secs * 0.9, d: 0.12 }); strain(A, 0, 0.3, Math.min(0.8, secs), 24, 600); H('scrape', 'wood', { k: 1 }); }],
  // a load let go overhead: the rope runs, the air under it whistles, `secs` before it's down
  shed: [1.5, (A, { secs, hit: H }) => { strain(A, 0, 0.4, Math.max(0.3, secs * 0.7), 26, 640); A({ src: 'noise', g: 0.1, a: 0.02, hold: secs * 0.5, d: secs * 0.4, filt: bp(1500, 1.4, 2700), trem: chop(39, 0.7) }); A({ src: 'noise', color: 'pink', g: 0.2, a: secs * 0.9, d: 0.1, filt: bp(1300, 1.2, 320) }); H('clatter', 'wood', { at: 0.1, k: 0.6 }); }],
  // a smoke pellet
  smoke: [0.8, (A, o) => { o.hit('blunt', 'cloth', { k: 0.8 }); A({ src: 'noise', g: 0.09, a: 0.01, d: 0.9, filt: bp(2600, 0.6, 900) }); A({ src: 'noise', color: 'brown', g: 0.2, a: 0.01, d: 0.3, filt: lo(500, 120) }); }],

  /* ---------- the ground itself: a hazard gathers for `secs`, then it's live for `secs` (world/hazards.js) ---------- */
  shockUp: [0.87, (A, { secs }) => { A({ type: 'sawtooth', f: 50, f2: 118, g: 0.1, a: secs * 0.95, d: 0.06, filt: lo(260, 1700), trem: chop(29, 0.6), jit: 0.01 }); A({ src: 'noise', g: 0.05, a: secs * 0.95, d: 0.05, filt: bp(2400, 1.2, 4600), trem: chop(47) }); }, 0.3],
  shock: [0.85, (A, { secs, hit: H }) => {
    H('bolt', 'field', { k: 1.2 }); weight(A, 0, 0.16, 110, 48, 0.2);
    A({ type: 'square', f: 60, g: 0.1, a: 0.003, hold: secs * 0.75, d: secs * 0.25, drive: 0.4, filt: bp(1100, 0.8), trem: chop(17, 0.5), jit: 0.01 }); A({ src: 'noise', g: 0.14, a: 0.002, hold: secs * 0.7, d: secs * 0.3, filt: bp(3600, 0.8, 2600), trem: chop(83) });
  }, 0.3],
  fireUp: [0.63, (A, { secs }) => { A({ src: 'noise', g: 0.06, a: secs * 0.95, d: 0.06, filt: bp(2600, 0.7, 4200) }); A({ src: 'noise', color: 'brown', g: 0.3, a: secs * 0.95, d: 0.08, filt: lo(120, 380) }); }, 0.3],
  fire: [0.35, (A, { secs }) => {
    A({ src: 'noise', color: 'brown', g: 0.55, a: 0.02, d: 0.5, filt: lo(900, 160), drive: 0.3 }); A({ src: 'noise', color: tex('blaze'), g: 0.34, a: 0.03, hold: secs * 0.6, d: secs * 0.5, filt: lo(3400, 900) }); A({ src: 'noise', color: 'pink', g: 0.2, a: 0.03, hold: secs * 0.5, d: secs * 0.5, filt: bp(620, 0.6, 260) });
  }, 0.3],
  voidUp: [0.5, (A, { secs }) => { A({ type: 'sine', f: 34, f2: 66, g: 0.2, a: secs * 0.95, d: 0.08, trem: { r: 7, d: 0.7, type: 'sine' } }); A({ src: 'noise', color: tex('whisper'), g: 0.09, a: secs * 0.95, d: 0.06, filt: hi(500) }); }, 0.3],
  void: [0.43, (A, { secs }) => { weight(A, 0, 0.4, 88, 30, 0.8); A({ type: 'sawtooth', f: 104, f2: 46, g: 0.12, a: 0.01, d: secs, filt: lo(900, 160), trem: { r: 11, d: 0.7, type: 'sine' } }); A({ src: 'noise', color: tex('whisper'), g: 0.16, a: 0.02, d: secs, filt: hi(420) }); }, 0.3],
  iceUp: [1.5, (A, o) => { times(3, i => o.hit('bolt', 'ice', { at: o.secs * i * 0.3, k: 0.25 + i * 0.12, rate: rand(0.6, 0.8) })); strain(A, o.secs * 0.3, 0.2, o.secs * 0.6, 40, 1500); }, 0.3],
  ice: [1.1, (A, o) => { o.hit('rubble', 'ice', { k: 1.2 }); o.hit('fall', 'ice', { k: 1, rate: 0.7 }); weight(A, 0, 0.2, 90, 42, 0.2); o.call('icefall', 1); }, 0.3],

  /* ---------- people, beasts and the Force ---------- */
  // someone who can't shoot back is hit. down: and knocked off their feet
  struck: [1.1, (A, { hit: H, stuff = 'armor', down }) => { H('bolt', stuff, { k: 0.9 }); if (down) H('fall', stuff, { at: 0.28, k: 0.8 }); }],
  // a man goes down in his armour
  fallen: [1.15, (A, o) => { o.hit('fall', 'soil', { k: 1 }); o.hit('clatter', 'armor', { at: 0.07, k: 1 }); }],
  // a marksman lets go, at somebody who isn't you
  sniper: [1, (A, o) => gunShot('sniper', { pos: o.at, k: o.k ?? 1 })],
  // somebody small and badly frightened: a breath caught, held, and let go in pieces
  gasp: [3.1, (A) => {
    A({ src: 'noise', color: 'pink', g: 0.16, a: 0.13, d: 0.05, filt: bp(1350, 2.2, 2500) }); A({ src: 'noise', g: 0.04, a: 0.12, d: 0.04, filt: bp(3600, 1.5, 4600) });
    for (const [at, g] of [[0.34, 0.09], [0.47, 0.06], [0.58, 0.04]]) A({ at, src: 'noise', color: 'pink', g, a: 0.015, d: 0.08, filt: bp(1500, 1.6, 950) });
  }],
  // …and away on quick light feet
  scamper: [1.8, (A, { hit: H, stuff = 'stone' }) => times(7, i => H('step', stuff, { at: i * 0.115 + rand(0, 0.02), k: 0.9 - i * 0.06, rate: rand(1.3, 1.5) }))],
  // one hand over his mouth, and he's let down easy
  choke: [1, (A, o) => { o.hit('blunt', 'cloth', { k: 0.8 }); A({ at: 0.05, src: 'noise', g: 0.05, a: 0.02, d: 0.14, filt: bp(1100, 2, 700) }); o.hit('fall', 'cloth', { at: 0.34, k: 0.55 }); }],
  // boots landing on something high up
  perch: [1, (A, { hit: H, stuff = 'stone' }) => { H('step', stuff, { k: 2 }); H('step', stuff, { k: 1.4, at: 0.06 }); A({ at: 0.03, src: 'noise', color: 'pink', g: 0.06, a: 0.03, d: 0.2, filt: bp(1400, 0.7, 700) }); }],
  // through a hedge
  brush: [0.35, (A, o) => { A({ src: 'noise', color: tex('leaves'), g: 0.4, a: 0.05, hold: 0.08, d: 0.45, filt: bp(2700, 0.5) }); o.call('twig', 1.3); }, 0.2],
  // and out of it at you
  pounce: [1.15, (A, o) => {
    A({ src: 'noise', color: tex('leaves'), g: 0.5, a: 0.01, hold: 0.06, d: 0.4, filt: bp(2900, 0.5) }); o.call('twig', 1.5);
    for (const [f, g, band, q] of [[96, 0.3, 560, 1.2], [97.4, 0.2, 1250, 1.8]]) A({ type: 'sawtooth', f, f2: f * 1.5, ft: 0.16, g, a: 0.03, d: 0.42, drive: 0.4, filt: bp(band, q, band * 1.5, 0.16), trem: { r: 31, d: 0.8, type: 'sine' } });
    A({ src: 'noise', color: 'pink', g: 0.12, a: 0.03, d: 0.35, filt: bp(1300, 1, 800), trem: { r: 31, d: 0.7, type: 'sine' } });
  }],
  // a war horn. down: it's telling them to run
  horn: [0.3, (A, { down }) => {
    for (const [at, f, d] of down ? [[0, 175, 0.24], [0.26, 131, 0.8]] : [[0, 131, 0.26], [0.28, 175, 0.85]]) for (const det of [-7, 6]){
      A({ at, type: 'sawtooth', f: f * 0.97, f2: f, ft: 0.09, det, g: 0.13, a: 0.07, hold: d * 0.5, d: d * 0.5, drive: 0.2, filt: lo(380, 1500, 0.16), verb: 0.4, reach: 40, far: 140, jit: 0.004 });
    }
    A({ src: 'noise', g: 0.03, a: 0.03, d: 0.3, filt: bp(900, 1), reach: 40 });
  }],
  // a row of men getting up all at once, shouting. n: how many of them you can tell apart
  cheer: [0.8, (A, { n = 5 }) => {
    A({ src: 'noise', color: tex('crowd'), g: 0.29, a: 0.12, hold: 0.5, d: 0.9, filt: bp(780, 0.7, 1150), verb: 0.25, reach: 26, far: 110 });
    times(n, i => {
      const f = rand(150, 255), at = rand(0, 0.22) + i * 0.03, up = rand(1.2, 1.45), V = { at, a: 0.05, hold: rand(0.25, 0.5), d: rand(0.25, 0.45), vib: { r: rand(5, 8), d: 40 }, verb: 0.3, reach: 22, far: 110, jit: 0.02 };
      for (const [band, q, g] of [[690, 3, 0.11], [1180, 4, 0.07]]) A({ ...V, type: 'sawtooth', f, f2: f * up, ft: 0.14, g, drive: 0.3, filt: bp(band * rand(0.92, 1.08), q) });
    });
  }, 1],
  // a note, sung with no words to it: hz, secs
  sung: [0.7, (A, { hz = 220, secs }) => {
    const V = { a: Math.min(0.08, secs * 0.25), hold: secs * 0.55, d: secs * 0.4, vib: { r: 5.3, d: 16 }, verb: 0.4, jit: 0 };
    for (const [band, q, g] of [[Math.max(560, hz * 1.02), 3.2, 0.3], [1060, 4, 0.16], [2700, 5, 0.05]]) A({ ...V, type: 'sawtooth', f: hz * 0.985, f2: hz, ft: 0.1, g, filt: bp(band, q) });
    A({ ...V, type: 'sine', f: hz, g: 0.035 }); A({ ...V, vib: undefined, src: 'noise', color: 'pink', g: 0.02, filt: bp(1400, 1) });
  }, 0.1],
  // a note stopped short: it breaks, slides off, and there's only breath behind it
  stifle: [1.6, (A, { hz = 220 }) => {
    for (const [band, g] of [[Math.max(560, hz), 0.3], [1060, 0.18]]) A({ type: 'sawtooth', f: hz, f2: hz * 0.62, g, a: 0.02, d: 0.3, filt: bp(band, 3.2, band * 0.7), vib: { r: 17, d: 90 }, verb: 0.35, jit: 0 });
    A({ at: 0.1, src: 'noise', color: 'pink', g: 0.12, a: 0.03, d: 0.3, filt: bp(1300, 1.4, 700) });
  }],
  // wind through somewhere big and empty
  moan: [1.5, (A, o) => o.call('moan', 1.6)],
  // a signal gathering, `secs` before it goes out
  gather: [1.25, (A, { secs }) => {
    A({ type: 'sawtooth', f: 58, f2: 96, g: 0.1, a: secs * 0.95, d: 0.08, filt: lo(180, 1300), trem: { r: 6, d: 0.5, type: 'sine' }, jit: 0 }); A({ type: 'sawtooth', f: 87.4, f2: 144, g: 0.06, a: secs * 0.95, d: 0.08, filt: lo(180, 1300), trem: { r: 6, d: 0.5, type: 'sine' }, jit: 0 });
    A({ src: 'noise', g: 0.04, a: secs * 0.97, d: 0.05, filt: bp(1500, 2, 3800), trem: chop(23) });
  }, 0.5],
  // whistled up through her fingers, or called off again (down)
  whistle: [1, (A, { down }) => { for (const [at, f, f2, d] of down ? [[0, 2250, 1500, 0.3]] : [[0, 1450, 2150, 0.14], [0.19, 1600, 2500, 0.26]]){ A({ at, type: 'sine', f, f2, g: 0.07, a: 0.02, d, verb: 0.3, jit: 0.004 }); A({ at, src: 'noise', g: 0.12, a: 0.02, d, filt: bp(f * 1.1, 7, f2 * 1.1) }); } }],
  // gone, like a flame between two fingers
  vanish: [0.62, (A) => { A({ src: 'noise', color: tex('whisper'), g: 0.2, a: 0.02, d: 0.8, filt: hi(600) }); A({ src: 'noise', color: 'pink', g: 0.2, a: 0.16, d: 0.12, filt: bp(1900, 1.6, 240) }); A({ at: 0.2, type: 'sine', f: 104, f2: 36, g: 0.2, a: 0.004, d: 0.5 }); }],
  // a ring of the Force going out across the ground
  wave: [0.58, (A) => { A({ type: 'sine', f: 96, f2: 38, g: 0.3, a: 0.03, d: 0.9 }); A({ type: 'sawtooth', f: 128, f2: 58, g: 0.09, a: 0.02, d: 0.8, filt: lo(700, 130), trem: { r: 13, d: 0.6, type: 'sine' } }); A({ src: 'noise', color: 'pink', g: 0.22, a: 0.06, d: 0.7, filt: bp(320, 0.8, 1500) }); }, 0.15],
  // a threshold taken: the stone settles under you, and the air in it warms
  seat: [0.77, (A, o) => { o.hit('fall', 'stone', { k: 1, rate: 0.5 }); weight(A, 0, 0.2, 74, 49, 0.5); for (const [f, g] of [[98, 0.09], [147, 0.06], [196, 0.04]]) A({ at: 0.04, type: 'triangle', f, g, a: 0.18, d: 1.1, verb: 0.5, jit: 0.002 }); }],
  // an old shot, played back: all the weight gone out of it
  memory: [1.8, (A) => { A({ type: 'sawtooth', f: 860, f2: 250, g: 0.09, a: 0.002, d: 0.12, filt: bp(1500, 1.6, 700), verb: 0.5 }); A({ src: 'noise', g: 0.03, a: 0.002, d: 0.16, filt: hi(3500), trem: chop(61) }); }, 0.05],
  // and the man who fired it flickering out
  fade: [2, (A) => { times(6, i => A({ at: i * 0.055, type: 'square', f: 760 * Math.pow(0.84, i) * rand(0.97, 1.03), g: 0.035 * (1 - i * 0.11), a: 0.002, d: 0.045, filt: lo(2600) })); A({ src: 'noise', g: 0.05, a: 0.02, d: 0.6, filt: bp(3000, 0.8, 700), trem: chop(37) }); }],
  // battle droids: fall in…
  muster: [2.8, (A) => { for (const [at, f] of [[0, 620], [0.13, 820]]){ A({ at, type: 'square', f, g: 0.05, a: 0.002, d: 0.09, filt: bp(1700, 0.8), drive: 0.3, jit: 0 }); tap(A, at, 2600, 0.08, 0.008); } }, 0.5],
  // …a rank of them on one footfall, near enough…
  tramp: [0.8, (A, o) => { times(4, i => o.hit('step', 'metal', { at: i * 0.012 + rand(0, 0.008), k: 1, rate: rand(0.78, 0.95) })); weight(A, 0, 0.12, 95, 52, 0.12); }, 0.2],
  // …and its rifles all coming down
  rifles: [1.3, (A, o) => { times(4, i => o.hit('blunt', 'metal', { at: i * 0.018, k: 0.6, rate: rand(1, 1.25) })); times(3, i => tap(A, 0.1 + i * 0.02, rand(1700, 2500), 0.16)); }],
  // a lightsaber spun, or hauled back into a cut: the hum of it rising as it comes round
  whirl: [1.6, (A) => { A({ type: 'sawtooth', f: 88, f2: 158, g: 0.1, a: 0.11, d: 0.17, filt: bp(420, 1.1, 1400), jit: 0.06 }); A({ src: 'noise', color: 'pink', g: 0.09, a: 0.09, d: 0.15, filt: bp(620, 1.2, 2000) }); }, 0.12],
  // two blades locked, and the other one bearing down: it climbs for `secs`, and tops out as it drives. (Your cue to answer it)
  bear: [1.8, (A, { secs }) => {
    const up = { bus: 'cue', a: secs * 0.94, d: 0.05, ft: secs, jit: 0.02 };
    A({ ...up, type: 'sawtooth', f: 150, f2: 330, g: 0.16, filt: bp(700, 1.6, 2500, secs), trem: chop(29, 0.4) }); A({ ...up, src: 'noise', g: 0.08, filt: bp(1900, 1.4, 4600, secs), trem: chop(53, 0.8) });
  }],
  // a hurt closing up under somebody's hand
  mended: [0.77, (A) => { for (const [f, g] of [[196, 0.05], [294, 0.03]]) A({ type: 'triangle', f, g, a: 0.3, d: 0.7, verb: 0.5, jit: 0.002 }); A({ src: 'noise', color: tex('whisper'), g: 0.08, a: 0.25, d: 0.5, filt: hi(700) }); }],
  // something hidden close by: a breath of a note, over there
  near: [0.48, (A) => { for (const [f, g, a] of [[262, 0.05, 0.3], [393, 0.03, 0.45]]) A({ type: 'sine', f, f2: f * 1.004, g, a, d: 1, verb: 0.6, jit: 0 }); A({ src: 'noise', color: tex('whisper'), g: 0.05, a: 0.4, d: 0.8, filt: hi(900) }); }, 2],
  // a blade brought up in salute: the hum turning in front of your face
  salute: [2.2, (A) => { A({ type: 'sawtooth', f: 92, f2: 124, g: 0.09, a: 0.16, d: 0.3, filt: bp(480, 1, 1500) }); A({ src: 'noise', color: 'pink', g: 0.05, a: 0.14, d: 0.26, filt: bp(1300, 1.4, 3000) }); }],
};

/* play one */
export function event(name, pos, o = {}){
  const E = Object.hasOwn(EVENTS, name) && EVENTS[name];   // (a name can come over the network: net/foefire.js)
  if (!AE.ready || !E || tooSoon('event ' + name + (pos ? ' ' + Math.round(pos.x / 4) + ' ' + Math.round(pos.z / 4) : ''), E[2] ?? 0.08)) return;
  if (!warmed){ warmed = true; warmNoise(TEX); }
  const k = E[0] * clamp(o.k ?? 1, 0, 2), secs = clamp(o.secs || 1, 0.1, 8), reach = o.reach;
  E[1](s => play({ pos, reach, ...s, g: s.g * k }), { u: 0, ...o, secs, at: pos,
    hit: (blow, stuff, h = {}) => hit(blow, stuff, { pos, reach, ...h, k: (h.k ?? 1) * k }), call: (n, c = 1) => call(n, { pos, reach, bus: 'sfx', pri: 1 }, c * k) });
}

export function eventAll(name, pos, o){ event(name, pos, o); if (hooks.event) hooks.event(name, pos, o); }

/* ---------- what lasts ----------
   spec: a loop (audio/engine.js). at(u): [how loud, the filter's Hz, the pitch] when it's u of the way along. cue: it's
   after you, so it plays as a warning does */
const GOING = {
  // a door being cut: the arc, and the spatter coming off it
  torch:  { spec: { filt: bp(2800, 0.6), trem: chop(97, 0.6), lfo: { r: 5.3, d: 700 }, base: 100, layers: [{ noise: 'white', g: 1 }, { type: 'sawtooth', f: 100, g: 0.7 }] }, at: u => [0.086 + 0.023 * u, 2300 + u * 700, 100] },
  // a console being torn open by a hand that isn't touching it
  rip:    { spec: { filt: bp(520, 2.4), lfo: { r: 2.3, d: 190 }, base: 36, layers: [{ type: 'sawtooth', f: 36, g: 1 }, { type: 'sawtooth', f: 54.6, g: 0.7 }, { noise: 'pink', g: 0.8 }] }, at: u => [0.18 + 0.22 * u, 400 + u * 700, 36 + u * 20] },
  // something held up by the Force: wind that isn't blowing anywhere
  lifted: { spec: { filt: bp(300, 0.8), lfo: { r: 0.7, d: 60 }, base: 98, layers: [{ noise: 'pink', g: 1 }, { type: 'sine', f: 98, g: 0.28 }, { type: 'sine', f: 147.5, g: 0.14 }] }, at: u => [0.17 + 0.14 * u, 260 + u * 420, 98 * (1 + u * 0.5)] },
  // a magnet winding up
  magnet: { spec: { filt: lo(300), drive: 0.4, base: 50, layers: [{ type: 'sawtooth', f: 50, g: 1 }, { type: 'sawtooth', f: 100.6, g: 0.5 }, { type: 'square', f: 151, g: 0.2 }] }, at: u => [0.022 + 0.063 * u, 220 + u * u * 1900, 50 * (1 + u * 0.7)] },
  // a press being pumped up
  pump:   { spec: { filt: bp(900, 1.6), trem: { r: 9, d: 0.35, type: 'sine' }, base: 210, layers: [{ noise: 'pink', g: 1 }, { type: 'sawtooth', f: 210, g: 0.22 }, { type: 'sawtooth', f: 317, g: 0.12 }] }, at: u => [0.17 + 0.25 * u, 700 + u * 1700, 210 * (1 + u * 0.9)] },
  // a wall of rays, near enough to feel on your face
  field:  { spec: { filt: bp(900, 0.7), trem: chop(120, 0.35), lfo: { r: 0.9, d: 220 }, base: 60, layers: [{ type: 'sawtooth', f: 60, g: 1 }, { type: 'sawtooth', f: 120.4, g: 0.6 }, { noise: 'white', g: 0.16 }] }, at: u => [0.038 + 0.133 * u * u, 600 + u * 1300, 60] },
  // the edge of a sea coming in over the floor, and of a floor going molten
  sea:    { spec: { filt: bp(520, 0.5), lfo: { r: 0.6, d: 170 }, base: 1, layers: [{ noise: 'pink', g: 1 }, { noise: 'brown', g: 1.1 }] }, at: u => [0.09 + 0.3 * u * u, 380 + u * 700, 1] },
  // a wall of sand coming over the country, and being inside it (Jakku: game/jakku.js)
  gale:   { spec: { filt: bp(460, 0.9), lfo: { r: 0.45, d: 240 }, base: 1, layers: [{ noise: 'pink', g: 1.1 }, { noise: 'brown', g: 1 }, { noise: 'white', g: 0.1 }] }, at: u => [0.05 + 0.26 * u * u, 300 + u * 620, 1] },
  molten: { spec: { filt: lo(420), trem: { r: 5.3, d: 0.4, type: 'sine' }, lfo: { r: 1.7, d: 130 }, base: 1, layers: [{ noise: 'brown', g: 1.6 }, { noise: 'pink', g: 0.45 }] }, at: u => [0.06 + 0.2 * u * u, 300 + u * 800, 1] },
  // the edge of a ring racing across the floor at you
  front:  { spec: { filt: bp(420, 0.6), lfo: { r: 7, d: 120 }, base: 54, layers: [{ noise: 'pink', g: 1 }, { type: 'sawtooth', f: 54, g: 0.35 }, { type: 'sine', f: 81, g: 0.4 }] }, at: u => [0.11 + 0.44 * u * u, 320 + u * 1100, 54 + u * 14] },
  // a hunter in the brush, behind you
  growl:  { cue: true, spec: { filt: bp(430, 1), trem: { r: 25, d: 0.85, type: 'sine' }, lfo: { r: 1.6, d: 130 }, drive: 0.3, base: 68, layers: [{ type: 'sawtooth', f: 68, g: 1 }, { type: 'sawtooth', f: 69.3, g: 0.8 }, { noise: 'pink', g: 0.5 }] }, at: u => [0.065 + 0.125 * u, 400 + u * 500, 68 + u * 18] },
  // a marksman settling on somebody who isn't you (one on you: audio/director.js)
  aim:    { spec: { filt: bp(1600, 1.4), base: 420, layers: [{ type: 'sawtooth', f: 420, g: 0.8 }, { type: 'sawtooth', f: 634, g: 0.4 }] }, at: u => [0.038 + 0.095 * u * u, 1100 + u * 1700, 420 * Math.pow(2, u * 1.5)] },
};
const held = new Map();   // what's going now: name (and whose) → { h, L, at, pos, u, k }
const MOST = 5;
export function going(name, pos, u = 0, k = 1, whose = '', life = 0.2){   // life: s it holds on without another call
  const L = Object.hasOwn(GOING, name) && GOING[name], key = name + whose;
  if (!AE.ready || !L || shared.AC.state !== 'running') return;
  let H = held.get(key);
  if (!H){
    if (held.size >= MOST || place(pos).d > 60) return;
    const h = loop({ ...L.spec, bus: L.cue ? 'cue' : 'sfx', verb: 0.12 });
    held.set(key, H = { h, L });
  }
  H.at = shared.AC.currentTime; H.pos = { x: pos.x, y: pos.y || 0, z: pos.z }; H.u = clamp(u, 0, 1); H.k = k; H.life = life;
}
const told = new Map();
export function goingAll(name, pos, u = 0, k = 1, whose = ''){
  going(name, pos, u, k, whose);
  const key = name + whose, t = performance.now();
  if (!hooks.event || t - (told.get(key) ?? -1e9) < 150) return;   // (a partner is told a few times a second)
  told.set(key, t); hooks.event(name, pos, { go: 1, u: Math.round(u * 100) / 100, k, whose });
}
/* every frame (audio/director.js) */
export function updateGoing(){
  const t = shared.AC.currentTime;
  for (const [key, H] of held){
    if (t - H.at > H.life){ H.h.stop(); held.delete(key); continue; }
    const P = place(H.pos, H.L.cue ? 26 : 11, H.L.cue), [g, hz, pitch] = H.L.at(H.u);
    H.h.set(g * H.k * P.gain * (H.L.cue && P.back ? 1.3 : 1), Math.min(hz, P.lp), pitch, 0.07);
    H.h.at(P.pan);
  }
}
export const GOING_NAMES = Object.keys(GOING);

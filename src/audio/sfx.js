// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Sound effects: audio start-up, the volume controls, the legacy one-line sfx() tone, and the sound bank S.
//
// Every sound here is synthesized (only the score uses recordings: orchestra.js). S holds the designed, layered sounds: each is a few voices built by
// play() in engine.js (tone + noise + filter sweeps), with small random variation so repeats never sound identical.
// Most take an optional world position `pos`, which pans the sound and quiets it with distance.

import { caption } from './captions.js';
import { MUSIC } from './music.js';
import { AE, initEngine, play, tooSoon, duck, setBusVol } from './engine.js';
import * as SB from './saber.js';
import { FORM_SOUND, swing, formSwing } from './saber.js';
import * as FX from './force.js';
import { clamp, rand } from '../utils.js';
import { shared, G, player, isGunner } from '../state.js';

/* ---------- start-up + volume ---------- */

export function audioInit(){
  if (shared.AC){ if (shared.AC.state !== 'running') shared.AC.resume(); MUSIC.init(); return; }
  try {
    shared.AC = new (window.AudioContext || window.webkitAudioContext)();
    shared.masterGain = shared.AC.createGain(); shared.masterGain.gain.value = shared.masterVol; shared.masterGain.connect(shared.AC.destination);
    initEngine();
  } catch(e){ shared.AC = null; }
  MUSIC.init();   // start the adaptive score on the first audio-enabled gesture
}
export function setMasterVol(v){
  shared.masterVol = clamp(v, 0, 1);
  try { localStorage.setItem('sw_vol', shared.masterVol); } catch(e){}
  if (shared.masterGain) shared.masterGain.gain.value = shared.masterVol;
  syncSlider('vol', shared.masterVol);
}
export function setMusicVol(v){ setBusVol('music', v); syncSlider('mus', AE.vol.music); }
export function setSfxVol(v){ setBusVol('sfx', v); syncSlider('fx', AE.vol.sfx); }
function syncSlider(id, v){
  const val = document.getElementById(id + 'val'); if (val) val.textContent = Math.round(v * 100) + '%';
  const sl = document.getElementById(id + 'sl'); if (sl && +sl.value !== v) sl.value = v;
}

/* ---------- the legacy tone ----------
   sfx(freq, dur, type, vol, slide): one oscillator gliding from freq to slide. Still used for small cues (UI
   chirps, fuse beeps, heat warnings). It now routes through the mixer with a soft attack, a touch of room, light
   pitch variation, and a throttle so identical calls in the same frame don't stack into a click. */
export function sfx(freq, dur, type, vol, slide){
  type = type || 'square';
  if (tooSoon('L' + type + (freq | 0), 0.014)) return;
  play({ type, f: freq, f2: slide || 0, g: (vol || 0.08) * 0.9, a: 0.003, d: dur, verb: 0.07, pri: 0,
         filt: (type === 'square' || type === 'sawtooth') ? { type: 'lowpass', f: 6500 } : undefined });
}

/* ---------- building blocks ---------- */
const N = o => play(Object.assign({ src: 'noise' }, o));
const T = o => play(o);
const ui = o => play(Object.assign({ bus: 'ui', jit: 0.01 }, o));

/* the PLAYER's blaster bolt: a bright tone diving fast with an FM "spring" wobble — the films' pew — plus a crisp
   snap at the muzzle and a little low body so it has weight */
function blaster(dual){
  const f = dual ? 2300 : 1750;
  T({ type: 'sawtooth', f, f2: dual ? 430 : 250, ft: dual ? 0.1 : 0.15, g: dual ? 0.065 : 0.085, d: dual ? 0.11 : 0.17,
      fm: { r: 0.5, i: 1.1, i2: 0.05 }, filt: { type: 'lowpass', f: 6500, f2: 1400 }, verb: 0.08, pri: 2 });
  T({ type: 'sine', f: f * 0.5, f2: 140, g: 0.07, d: 0.12 });
  N({ g: 0.045, a: 0.001, d: 0.03, filt: { type: 'highpass', f: 3800 } });
  if (!dual) T({ type: 'triangle', f: 150, f2: 55, g: 0.09, d: 0.09 });
}

/* an explosion: a dark roar of brown noise closing down, a sub drop, a crack at the front and debris crackle */
function boom(pos, size){
  size = size || 1;
  const s = Math.sqrt(size);
  N({ pos, color: 'brown', g: 0.42 * s, a: 0.003, d: 0.85 * s, filt: { type: 'lowpass', f: 2800, f2: 90 }, drive: 0.5, verb: 0.35, pri: 2 });
  N({ pos, g: 0.16 * s, d: 0.22, filt: { type: 'bandpass', f: 1300, f2: 300, q: 0.9 } });
  T({ pos, type: 'sine', f: 74, f2: 26, g: 0.38 * s, d: 0.6 * s, pri: 2 });
  for (let i = 0; i < 5; i++) N({ pos, at: rand(0.08, 0.6) * s, g: 0.035, d: 0.03, filt: { type: 'highpass', f: 2800 } });
  duck(0.4 * Math.min(1, size), 0.18);
}

const pw01 = v => clamp(v ?? 1, 0.4, 1.8);

/* ---------- the sound bank ---------- */
export const S = {
  // ── lightsaber ──
  // kind: 'fast' | 'medium' | 'strong' | 'dark', or a lightsaber form id (its own voice: FORM_SOUND). pos: a foe's
  // blade, placed in the world (a form master's swing); the hero's own swing has none
  swing: (kind, pos) => {
    if (tooSoon(pos ? 'fswing' : 'swing', 0.05)) return;
    if (FORM_SOUND[kind]) return formSwing(FORM_SOUND[kind], pos, kind);
    if (kind === 'fast') swing(1.15, 0.85);
    else if (kind === 'strong') swing(0.82, 1.35);
    else if (kind === 'dark') swing(0.68, 1.2, true);
    else swing(1, 1);
  },
  // a lightsaber striking something that turns it (a shield, the hero's own body): the blade-contact clash (saber.js), a
  // heavy blow as a big one
  saberHit: (pos, power, form) => { if (!tooSoon('shit', 0.04)) SB.clash(pos, (power || 1) >= 1.3, form); },
  // a lightsaber cut that LANDS on a foe or the boss: the sear (saber.js cut), so a hit never sounds like a block
  saberCut: (pos, power, form) => { if (!tooSoon('shit', 0.04)) SB.cut(pos, (power || 1) >= 1.3, form); },
  // the snap-hiss: kind is a form id ('staff' lights both ends) or 'dark' (the Darksaber); retract is the reverse;
  // reignite drops the blade and lights it again in a new form (from = the form it was in)
  // (full: the showpiece version, for the ignite / retract key and a draw from the belt)
  ignite: (kind, pos, full) => { if (!tooSoon('ign', 0.05)) SB.ignite(kind, { pos, full }); },
  retract: (kind, pos, full) => { if (!tooSoon('ret', 0.05)) SB.retract(kind, { pos, full }); },
  reignite: (kind, from) => { if (!tooSoon('ign', 0.05)) SB.reignite(kind, from); },
  // a blade dragged through a wall: first = it just bit in (fx/trail.js)
  saberWall: (pos, first, dark) => SB.wall(pos, first, dark),
  // a saber lock (enemies/duel.js; the held grind is director.js): an arc spitting out of the bind, the bind snapping apart
  lockArc: (pos, big) => { if (!tooSoon(big ? 'larcB' : 'larc', big ? 0.05 : 0.02)) SB.lockArc(pos, big); },
  lockSnap: (pos) => { if (!tooSoon('lsnap', 0.1)) SB.lockSnap(pos); },
  // ── blasters ──
  blaster: () => blaster(false),
  blasterDual: () => blaster(true),
  bolt: () => blaster(true),   // light gadget shots
  disruptor: () => {
    T({ type: 'sawtooth', f: 1400, f2: 70, ft: 0.45, g: 0.11, d: 0.5, drive: 0.6, fm: { r: 0.25, i: 2, i2: 0.1 }, filt: { type: 'lowpass', f: 7000, f2: 400 }, verb: 0.3, pri: 2 });
    N({ g: 0.11, d: 0.6, filt: { type: 'bandpass', f: 4000, f2: 600, q: 1.5 }, verb: 0.2 });
    T({ type: 'sine', f: 90, f2: 30, g: 0.22, d: 0.4 });
    duck(0.25, 0.08);
  },
  // an enemy's shot: lower and harsher than yours, placed in the world, thinned out when a whole squad fires at once
  enemyShot: (pos, heavy) => {
    caption('shot', pos);
    if (tooSoon('eshot', 0.035)) return;
    T({ pos, type: 'square', f: heavy ? 1000 : 1350, f2: heavy ? 140 : 200, ft: 0.16, g: heavy ? 0.075 : 0.055, d: 0.18,
        fm: { r: 0.47, i: 0.9, i2: 0.05 }, filt: { type: 'lowpass', f: 4200, f2: 900 }, verb: 0.12, pri: 1 });
    T({ pos, type: 'sine', f: 600, f2: 120, g: 0.05, d: 0.1 });
  },
  // a bolt tearing past your head without hitting
  whiz: (pos) => {
    if (tooSoon('whiz', 0.07)) return;
    T({ pos, type: 'sawtooth', f: 1100, f2: 480, g: 0.045, a: 0.02, d: 0.14, filt: { type: 'bandpass', f: 1800, q: 2 } });
    N({ pos, g: 0.04, a: 0.03, d: 0.12, filt: { type: 'bandpass', f: 2600, f2: 900, q: 1.5 } });
  },
  boltImpact: (pos) => {
    if (tooSoon('bimp', 0.025)) return;
    N({ pos, g: 0.06, d: 0.07, filt: { type: 'highpass', f: 1800 }, drive: 0.4 });
    T({ pos, type: 'sine', f: 720, f2: 150, g: 0.04, d: 0.07 });
  },
  blastHit: (pos, power) => {
    if (tooSoon('bhit', 0.02)) return;
    const p = pw01(power);
    N({ pos, g: 0.07 * p, d: 0.07, filt: { type: 'bandpass', f: 2100, q: 0.9 }, drive: 0.4, pri: 2 });
    T({ pos, type: 'sine', f: 900, f2: 200, g: 0.045, d: 0.08 });
    T({ pos, type: 'triangle', f: 180, f2: 60, g: 0.08 * p, d: 0.08 });
  },
  punch: (pos, power) => {
    if (tooSoon('punch', 0.02)) return;
    const p = pw01(power);
    N({ pos, color: 'brown', g: 0.16 * p, d: 0.09, filt: { type: 'lowpass', f: 900 } });
    T({ pos, type: 'sine', f: 130, f2: 50, g: 0.15 * p, d: 0.1 });
  },
  // a connect voiced by what landed it: a saber burns, a Mando bolt pops, a fist / kick / spear thumps
  impact: (pos, power) => {
    if (player.atkT > 0 || player.darkT > 0 || shared.saberProj) S.saberCut(pos, power);
    else if (isGunner() && !(player.meleeT > 0)) S.blastHit(pos, power);
    else S.punch(pos, power);
  },
  hit: (pos) => S.impact(pos, 0.8),
  // a foe's weapon cutting the air
  whoosh: (pos, heavy) => {
    if (tooSoon('ewhoosh', 0.04)) return;
    N({ pos, color: 'pink', g: heavy ? 0.1 : 0.07, a: 0.03, d: heavy ? 0.22 : 0.14, filt: { type: 'bandpass', f: heavy ? 300 : 600, f2: heavy ? 1100 : 2000, q: 1.3 } });
  },
  // a foe goes down: their armour clatters and the body hits the floor a beat later
  kill: (pos, heavy) => {
    if (tooSoon('kill', 0.03)) return;
    for (let i = 0; i < 3; i++) N({ pos, at: rand(0.05, 0.28), g: 0.045, d: 0.05, filt: { type: 'bandpass', f: rand(2200, 4200), q: 9 } });
    if (heavy) T({ pos, at: 0.06, type: 'sine', f: 420, fm: { r: 1.53, i: 3, i2: 0.1 }, g: 0.07, d: 0.4, verb: 0.2 });
    T({ pos, at: 0.32, type: 'sine', f: heavy ? 90 : 120, f2: 40, g: heavy ? 0.16 : 0.1, d: 0.14 });
    N({ pos, at: 0.32, color: 'brown', g: heavy ? 0.16 : 0.09, d: 0.12, filt: { type: 'lowpass', f: 500 } });
  },
  // the KILL CONFIRM, on the hero's own felling blow (not a squadmate's): a deep drop and a soft rush of air under the
  // hit, so a kill reads apart from a hit without looking
  killSting: (heavy) => {
    if (tooSoon('ksting', 0.06)) return;
    T({ type: 'sine', f: heavy ? 110 : 140, f2: 38, ft: 0.18, g: heavy ? 0.14 : 0.1, a: 0.002, d: heavy ? 0.3 : 0.22, drive: 0.3, pri: 2 });
    N({ color: 'brown', g: 0.05, a: 0.004, d: 0.2, filt: { type: 'lowpass', f: 1400, f2: 300, t: 0.2 }, pri: 1 });
  },
  // ── defence ──
  deflect: (pos) => { if (!tooSoon('defl', 0.03)) SB.deflect(pos); },
  // form: whose blade rings (the hero's form, or a form master's): FORM_SOUND
  block: (pos, form) => SB.clash(pos, false, form),
  clash: (pos, big, form, ring) => SB.clash(pos, big, form, 1, 1, ring),   // ring: pitched up off a guard about to give
  // a PERFECT parry: a big clash that flares into a surge of the hum and a spitting shower, the perfect-parry reward on
  // top (the sub shockwave), and the score and ambience duck ~6 dB for half a second under it
  parry: (pos, form) => {
    SB.clash(pos, true, form);
    SB.parryFlare(pos);
    SB.parryChime(pos);
    duck(0.5, 0.45);
  },
  // a PERFECT parry of a blaster bolt: the deflect's layers, the reward layers over them (its implosion, parryRise,
  // already rose into the hit from enemies/bolts.js), and the same half-second duck
  boltParry: (pos) => {
    SB.deflect(pos);
    SB.parryChime(pos);
    duck(0.5, 0.45);
  },
  // a heavy cut's charge (player/jedi/weight.js): the snap when it's full, and the cut on release, weighed by the charge
  chargeFull: () => SB.chargeFull(),
  chargeRelease: (form, c) => SB.chargeRelease(form, c),
  parryRise: (pos, eta) => { if (!tooSoon('prise', 0.1)) SB.parryRise(pos, eta); },
  // the riposte answer — a heavy decisive slash
  riposte: () => {
    swing(0.85, 1.3);
    T({ type: 'sawtooth', f: 300, f2: 70, g: 0.1, d: 0.2, filt: { type: 'lowpass', f: 1500 }, drive: 0.4 });
    T({ type: 'sine', f: 110, f2: 38, g: 0.22, d: 0.25 });
    duck(0.25, 0.08);
  },
  // weighty connect for Strong-stance / heavy blows
  heavy: (pos) => {
    T({ pos, type: 'sine', f: 95, f2: 30, g: 0.22, d: 0.3 });
    N({ pos, color: 'brown', g: 0.15, d: 0.16, filt: { type: 'lowpass', f: 700 }, drive: 0.3 });
  },
  shieldHit: (pos) => {
    T({ pos, type: 'square', f: 300, f2: 170, g: 0.055, d: 0.12, filt: { type: 'lowpass', f: 1300 } });
    T({ pos, type: 'sine', f: 1250, fm: { r: 0.5, i: 1, i2: 0.05 }, g: 0.05, d: 0.14, verb: 0.15 });
  },
  // ── the Force ── (layered: audio/force.js; push and pull: a heavy, bassy gust of wind). pos = a foe's or a partner's
  // power, placed in the world; none = your own
  push: (pos) => FX.push(pos),
  pull: (pos) => FX.pull(pos),
  // the 360° blast: the push all round you, its crash an explosion's roar (audio/force.js)
  repulse: (pos, big) => FX.repulse(pos, big),
  barrier: () => FX.barrier(),
  // one strike of chained lightning landing (Force Judgement's ticks; self = yours)
  arc: (pos, self) => { if (!tooSoon(self ? 'arc' : 'farc', 0.07)) FX.arc(pos, self); },
  slam: (pos) => {
    T({ pos, type: 'sine', f: 72, f2: 22, g: 0.36, d: 0.7, pri: 2 });
    N({ pos, color: 'brown', g: 0.38, d: 0.7, filt: { type: 'lowpass', f: 1300, f2: 80 }, drive: 0.4, verb: 0.4 });
    N({ pos, g: 0.1, at: 0.02, d: 0.35, filt: { type: 'bandpass', f: 700, q: 1 } });   // stone grit
    duck(0.4, 0.15);
  },
  // Force lightning / electric zaps: the ignition spark, the fry and the tear, stuttering through the tremolo
  zap: (pos) => FX.zap(pos),
  // Force Mend: the channel turning inward, and the bloom when it lands
  mend: () => FX.mend(),
  mendDone: () => FX.mendDone(),
  forceRise: () => FX.forceRise(),   // the Force Level rises (ui/force-toast.js)
  // the Armorer strikes a new piece onto the Mando's beskar (game/armorer.js): two hammer rings on hot metal and a hiss
  forge: () => {
    T({ type: 'triangle', f: 1180, f2: 1120, g: 0.09, d: 0.9, verb: 0.4, fm: { r: 2.76, i: 0.6, i2: 0.05 } });
    N({ g: 0.12, d: 0.05, filt: { type: 'bandpass', f: 3200, q: 2 } });
    T({ type: 'triangle', f: 1240, f2: 1180, g: 0.07, d: 0.8, at: 0.32, verb: 0.4, fm: { r: 2.76, i: 0.5, i2: 0.05 } });
    N({ at: 0.32, g: 0.09, d: 0.05, filt: { type: 'bandpass', f: 3400, q: 2 } });
    N({ at: 0.55, color: 'pink', g: 0.06, a: 0.05, d: 0.7, filt: { type: 'highpass', f: 2600 } });
  },
  // the trooper's promotion (game/promotion.js): a short brass call, three notes up
  promote: () => {
    T({ type: 'sawtooth', f: 392, g: 0.05, d: 0.18, filt: { type: 'lowpass', f: 1800 } });
    T({ type: 'sawtooth', f: 523, g: 0.05, d: 0.18, at: 0.16, filt: { type: 'lowpass', f: 1900 } });
    T({ type: 'sawtooth', f: 659, g: 0.06, d: 0.6, at: 0.32, filt: { type: 'lowpass', f: 2100 }, verb: 0.3 });
    T({ type: 'sine', f: 131, g: 0.08, d: 0.5, at: 0.32 });
  },
  // ── movement ──
  dash: () => { if (tooSoon('dash', 0.06)) return; N({ color: 'pink', g: 0.1, a: 0.02, d: 0.17, filt: { type: 'bandpass', f: 700, f2: 2300, q: 1.4 } }); },
  jump: () => { if (tooSoon('dash', 0.06)) return; N({ color: 'pink', g: 0.06, a: 0.015, d: 0.12, filt: { type: 'bandpass', f: 500, f2: 1400, q: 1.2 } }); },
  land: (power) => {
    const p = clamp(power, 0, 1);
    N({ color: 'brown', g: 0.08 + p * 0.16, d: 0.1 + p * 0.08, filt: { type: 'lowpass', f: 380 + p * 300 } });
    T({ type: 'sine', f: 95, f2: 40, g: 0.07 + p * 0.15, d: 0.1 + p * 0.1 });
  },
  // ── taking damage ──
  hurt: () => {
    N({ color: 'brown', g: 0.24, d: 0.12, filt: { type: 'lowpass', f: 1600 }, pri: 2 });
    T({ type: 'sine', f: 160, f2: 55, g: 0.2, d: 0.18 });
    T({ type: 'sawtooth', f: 92, g: 0.05, d: 0.15, filt: { type: 'lowpass', f: 600 } });
    AE.hurtAt = shared.AC ? shared.AC.currentTime : 0;   // the director muffles the world for a beat
  },
  // dazed / stunned: a woozy ringing
  stun: (pos) => {
    T({ pos, type: 'sine', f: 620, g: 0.06, a: 0.02, d: 0.7, vib: { r: 16, d: 110 }, verb: 0.3 });
    T({ pos, type: 'triangle', f: 930, fm: { r: 1.5, i: 0.6, i2: 0.05 }, g: 0.04, a: 0.02, d: 0.6, vib: { r: 11, d: 80 }, verb: 0.3 });
    T({ pos, type: 'sine', f: 120, f2: 50, g: 0.14, d: 0.25 });
  },
  boom: (pos, size) => { caption('boom', pos); boom(pos, size); },
  // ── enemies ──
  // a melee foe commits to a swing — a rising metallic shing (a growl for brutes) so you can ready a parry
  windup: (pos, heavy) => {
    caption('windup', pos);
    if (tooSoon('wind', 0.05)) return;
    if (heavy){
      T({ pos, type: 'sawtooth', f: 70, f2: 110, g: 0.1, a: 0.04, d: 0.3, drive: 0.5, filt: { type: 'lowpass', f: 900 } });
      N({ pos, color: 'brown', g: 0.08, a: 0.06, d: 0.25, filt: { type: 'lowpass', f: 600 } });
    } else T({ pos, type: 'sawtooth', f: 300, f2: 1150, g: 0.045, a: 0.02, d: 0.16, filt: { type: 'bandpass', f: 1600, q: 2 } });
  },
  // a Sith's roar: detuned saws through two vowel formants, with breath over the top
  roar: (pos) => {
    caption('roar', pos);
    if (tooSoon('roar', 0.4)) return;
    for (const [f, fq] of [[66, 720], [99, 1180]])
      T({ pos, type: 'sawtooth', f, f2: f * 0.85, g: 0.11, a: 0.08, d: 0.8, vib: { r: 6, d: 30 }, drive: 0.4, filt: { type: 'bandpass', f: fq, q: 3 }, verb: 0.35, pri: 2 });
    N({ pos, color: 'pink', g: 0.07, a: 0.1, d: 0.7, filt: { type: 'bandpass', f: 900, q: 2 } });
    duck(0.25, 0.3);
  },
  // ── Mando gadgets ──
  rocket: (pos) => {
    N({ pos, g: 0.14, a: 0.01, d: 0.5, filt: { type: 'bandpass', f: 3200, f2: 700, q: 0.8 } });
    T({ pos, type: 'sawtooth', f: 220, f2: 90, g: 0.06, d: 0.4, drive: 0.3, filt: { type: 'lowpass', f: 1800 } });
    T({ pos, type: 'sine', f: 75, f2: 40, g: 0.12, d: 0.2 });
  },
  jetIgnite: () => {
    N({ color: 'pink', g: 0.18, a: 0.01, d: 0.28, filt: { type: 'bandpass', f: 380, f2: 2500, q: 0.9 } });
    T({ type: 'sine', f: 130, f2: 60, g: 0.12, d: 0.18 });
  },
  // ── UI (never muffled by the pause filter) ──
  uiHover: () => { if (tooSoon('uih', 0.03)) return; ui({ type: 'sine', f: 2400, g: 0.018, a: 0.001, d: 0.035 }); ui({ src: 'noise', g: 0.008, d: 0.015, filt: { type: 'highpass', f: 6000 } }); },
  uiClick: () => { ui({ type: 'triangle', f: 880, f2: 1320, ft: 0.04, g: 0.05, d: 0.08 }); ui({ type: 'sine', f: 1760, at: 0.045, g: 0.025, d: 0.12 }); },
  uiDeny: () => { ui({ type: 'square', f: 180, f2: 120, g: 0.035, d: 0.1, filt: { type: 'lowpass', f: 900 } }); ui({ type: 'square', f: 150, f2: 100, at: 0.08, g: 0.035, d: 0.12, filt: { type: 'lowpass', f: 900 } }); },
  // launching a run: an air swell into an open fifth
  uiStart: () => {
    ui({ src: 'noise', color: 'pink', g: 0.08, a: 0.18, d: 0.25, filt: { type: 'bandpass', f: 300, f2: 3000, q: 1, t: 0.2 } });
    for (const [f, at] of [[220, 0.12], [330, 0.15], [440, 0.18]]) ui({ type: 'triangle', f, at, g: 0.05, a: 0.01, d: 0.7, verb: 0.4 });
  },
  // a reward: an up-arpeggio. tier 0 small (xp), 1 upgrade, 2 legendary / final tier
  reward: (tier) => {
    tier = tier || 0;
    const notes = tier >= 2 ? [0, 4, 7, 12, 16, 19] : tier ? [0, 4, 7, 12] : [0, 7, 12];
    const base = 523.25;
    notes.forEach((n, i) => ui({ type: i % 2 ? 'sine' : 'triangle', f: base * Math.pow(2, n / 12), at: i * 0.055, g: 0.05, d: 0.35 + tier * 0.1, verb: 0.45 }));
    if (tier) ui({ type: 'sine', f: 130.8, g: 0.07, a: 0.04, d: 0.5 });
    if (tier >= 2) ui({ src: 'noise', g: 0.025, a: 0.2, d: 0.6, filt: { type: 'highpass', f: 7000 } });
  },
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Sound effects: audio start-up, the volume controls, the legacy one-line sfx() tone, and the sound bank S.
//
// Every sound here is synthesized (only the score uses recordings: orchestra.js). S holds the designed, layered sounds: each is a few voices built by
// play() in engine.js (tone + noise + filter sweeps), with small random variation so repeats never sound identical.
// Most take an optional world position `pos`, which pans the sound and quiets it with distance.

import { caption } from './captions.js';
import { MUSIC } from './music.js';
import { AE, initEngine, place, play, tooSoon, duck, hush, setBusVol } from './engine.js';
import * as SB from './saber.js';
import { FORM_SOUND, swing, formSwing } from './saber.js';
import * as FX from './force.js';
import * as GUN from './guns.js';
import * as WARN from './warnings.js';
import * as VOICE from './voices.js';
import { hit, bodyOf, bodyAt, heroBody, heft } from './hits.js';
import { underfoot, solidNear, matterOf, isWet } from '../world/matter.js';
import { clamp } from '../utils.js';
import { shared, G, player, isGunner } from '../state.js';
import { blastAt } from '../beasts/ears.js';
import { beastSound } from './beasts.js';
import * as STEEL from './steel.js';
import { solidOn } from '../game/wood.js';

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
export function sfx(freq, dur, type, vol, slide, bus){   // bus: 'ui' for one that has to be heard through a silence (engine.js hush)
  type = type || 'square';
  if (tooSoon('L' + type + (freq | 0), 0.014)) return;
  play({ type, f: freq, f2: slide || 0, g: (vol || 0.08) * 0.9, a: 0.003, d: dur, verb: 0.07, pri: 0, bus,
         filt: (type === 'square' || type === 'sawtooth') ? { type: 'lowpass', f: 6500 } : undefined });
}

/* ---------- building blocks ---------- */
const N = o => play(Object.assign({ src: 'noise' }, o));
const T = o => play(o);
const ui = o => play(Object.assign({ bus: 'ui', jit: 0.01 }, o));

/* an explosion: a dark roar of brown noise closing down, a sub drop, a crack at the front, and pieces of whatever it went
   off beside (or of the ground under it) coming back down */
function boom(pos, size){
  size = size || 1; blastAt(pos, size);   // (and whatever is out there pricks up its ears: beasts/ears.js)
  const s = Math.sqrt(size), at = pos || player.group.position, off = pos ? clamp((place(pos).d - 22) / 40, 0, 1) : 0;
  N({ pos, color: 'brown', g: 0.42 * s, a: 0.003, d: 0.85 * s, filt: { type: 'lowpass', f: 2800, f2: 90 }, drive: 0.5, verb: 0.35, pri: 2 });
  N({ pos, g: 0.16 * s, d: 0.22, filt: { type: 'bandpass', f: 1300, f2: 300, q: 0.9 } });
  T({ pos, type: 'sine', f: 74, f2: 26, g: 0.38 * s, d: 0.6 * s, pri: 2 });
  const by = solidNear(at, 3);
  if (at.y < 5 || by) hit('rubble', by ? matterOf(by) : underfoot(at), { pos, at: 0.1 * s, k: clamp(s, 0.6, 1.4), rate: heft(s), verb: 0.12 });
  if (off) N({ pos, color: 'brown', g: 0.18 * s * off, a: 0.05, hold: 0.12, d: 1.5 * s, filt: { type: 'lowpass', f: 420, f2: 70 }, drive: 0.3, verb: 0.5, reach: 40, far: 260 });   // (far off, what's left of it is a long low roll)
  duck(0.4 * Math.min(1, size) * (1 - 0.75 * off), 0.18);
}

const pw01 = v => clamp(v ?? 1, 0.4, 1.8);

/* ---------- the sound bank ---------- */
export const S = {
  beast: beastSound,   // (e, what): a wild animal's voice, feet and blows (audio/beasts.js)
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
  // a lightsaber stopped by beskar: the clash, and the plate ringing under it
  beskar: (pos) => { if (tooSoon('beskar', 0.05)) return; S.saberHit(pos, 1); hit('blunt', 'plate', { pos, k: 1, rate: 1.25, pri: 2 }); },
  // a lightsaber cut that LANDS on a foe or the boss: the sear (saber.js cut), so a hit never sounds like a block
  saberCut: (pos, power, form, e) => { if (!tooSoon('shit', 0.04)) SB.cut(pos, (power || 1) >= 1.3, form, e ? bodyOf(e) : bodyAt(pos)); },
  // the snap-hiss: kind is a form id ('staff' lights both ends) or 'dark' (the Darksaber); retract is the reverse;
  // reignite drops the blade and lights it again in a new form (from = the form it was in)
  // (full: the showpiece version, for the ignite / retract key and a draw from the belt)
  ignite: (kind, pos, full) => { if (!tooSoon('ign', 0.05)) SB.ignite(kind, { pos, full }); },
  retract: (kind, pos, full) => { if (!tooSoon('ret', 0.05)) SB.retract(kind, { pos, full }); },
  reignite: (kind, from) => { if (!tooSoon('ign', 0.05)) SB.reignite(kind, from); },
  // a blade dragged through a wall: first = it just bit in, stuff = what the wall is made of (fx/trail.js)
  snapSteel: (pos) => STEEL.snap(pos), steelDrop: (pos) => STEEL.drop(pos),   // the vibrosword broken, and a piece of it landing (game/first-blade.js)
  saberWall: (pos, first, dark, stuff) => SB.wall(pos, first, dark, stuff),
  // a saber lock (enemies/duel.js; the held grind is director.js): an arc spitting out of the bind, the bind snapping apart
  lockArc: (pos, big) => { if (!tooSoon(big ? 'larcB' : 'larc', big ? 0.05 : 0.02)) SB.lockArc(pos, big); },
  lockSnap: (pos) => { if (!tooSoon('lsnap', 0.1)) SB.lockSnap(pos); },
  // ── blasters ── (each gun's voice: data/gun-voices.js, audio/guns.js)
  gun: GUN.gunShot,          // (id, { pos, k, p, pan, hot, charged }): the hero's own, or placed: a partner's
  foeShot: GUN.foeShot,      // (pos, id, you): an enemy's, louder when it's meant for you
  squadShot: GUN.squadShot,  // (pos, role): one of the squad's
  // a bolt tearing past you without hitting (enemies/bolts.js)
  whiz: WARN.nearMiss,
  // ── hits ── (on whatever they hit: audio/hits.js, data/matter.js. e: the foe struck, else whoever stands there)
  // a bolt bursting on the scenery: stuff = what it's made of (world/matter.js)
  boltImpact: (pos, stuff) => { if (!tooSoon('bimp', 0.025)) hit('bolt', stuff || matterOf(null), { pos, pri: 0 }); },
  // a shot landing on a fighter: the pop of a hit that counts, over their armour, tin or robe taking it
  blastHit: (pos, power, e) => {
    if (tooSoon('bhit', 0.02)) return;
    const p = pw01(power);
    hit('bolt', e ? bodyOf(e) : bodyAt(pos), { pos, k: 0.9 * p, rate: heft(p), pri: 2 });
    T({ pos, type: 'sine', f: 900, f2: 200, g: 0.045, d: 0.08 });
    T({ pos, type: 'triangle', f: 180, f2: 60, g: 0.08 * p, d: 0.08 });
  },
  punch: (pos, power, e) => {
    if (tooSoon('punch', 0.02)) return;
    const p = pw01(power);
    hit('blunt', e ? bodyOf(e) : bodyAt(pos), { pos, k: p, rate: heft(p) });
    N({ pos, color: 'brown', g: 0.12 * p, d: 0.08, filt: { type: 'lowpass', f: 700 } });
    T({ pos, type: 'sine', f: 130, f2: 50, g: 0.14 * p, d: 0.1 });
  },
  // a thing (a thrown stone, a body) knocked against something else, k = how hard
  knock: (pos, stuff, k, rate) => { if (!tooSoon('knock' + stuff, 0.05)) hit('blunt', stuff, { pos, k: clamp(k, 0.1, 1.2), rate: rate || 1, pri: 0 }); },
  // a connect voiced by what landed it: a saber burns, a Mando bolt pops, a fist / kick / spear thumps
  impact: (pos, power, e) => {
    if (player.atkT > 0 || player.darkT > 0 || shared.saberProj) S.saberCut(pos, power, null, e);
    else if (isGunner() && !(player.meleeT > 0)) S.blastHit(pos, power, e);
    else S.punch(pos, power, e);
  },
  hit: (pos) => S.impact(pos, 0.8),
  // a foe's weapon cutting the air (you: at you, so it comes through; otherwise it's part of the fight)
  whoosh: (pos, heavy, you) => {
    if (tooSoon(you ? 'ewhoosh' : 'ewhooshX', 0.04)) return;
    const k = you ? 8 : 2.6;
    N({ pos, color: 'pink', g: (heavy ? 0.1 : 0.07) * k, a: 0.03, d: heavy ? 0.22 : 0.14, filt: { type: 'bandpass', f: heavy ? 300 : 600, f2: heavy ? 1100 : 2000, q: 1 }, pri: you ? 2 : 1 });
  },
  // a foe goes down: what they wear knocks about, and the body hits whatever is under it a beat later
  kill: (pos, heavy, e) => {
    if (tooSoon('kill', 0.03)) return;
    const big = heavy ? 1.35 : 1, rate = heavy ? 0.82 : 1, at = e && e.group ? e.group.position : { x: pos.x, y: Math.max(0, pos.y - 1.4), z: pos.z };
    hit('clatter', e ? bodyOf(e) : bodyAt(pos), { pos, at: 0.05, k: big, rate, verb: heavy ? 0.12 : 0 });
    hit('fall', underfoot(at), { pos, at: 0.32, k: big, rate });
    T({ pos, at: 0.32, type: 'sine', f: heavy ? 90 : 120, f2: 40, g: heavy ? 0.1 : 0.05, d: 0.14 });
  },
  // a lightsaber goes clean through (enemies/scars.js): a hot tear that opens and closes with the blade, and the weight dropping under it
  sever: (pos, big, e) => {
    if (tooSoon('sever', 0.05)) return;
    const k = big ? 1.25 : 1, d = big ? 0.42 : 0.3;
    N({ pos, color: 'pink', g: 0.15 * k, a: 0.012, d, filt: { type: 'bandpass', f: 1100, f2: 5200, q: 0.9, t: d * 0.4 }, drive: 0.7, pri: 2 });
    T({ pos, type: 'sawtooth', f: big ? 86 : 104, f2: 48, ft: d, g: 0.06 * k, a: 0.004, d, filt: { type: 'lowpass', f: 1500, f2: 260, t: d }, drive: 0.6, pri: 2 });
    hit('burn', e ? bodyOf(e) : bodyAt(pos), { pos, at: 0.03, k: 0.9 * k, rate: big ? 0.72 : 0.85, pri: 2 });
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
    if (!solidOn()) T({ type: 'sawtooth', f: 300, f2: 70, g: 0.1, d: 0.2, filt: { type: 'lowpass', f: 1500 }, drive: 0.4 });
    T({ type: 'sine', f: 110, f2: 38, g: 0.22, d: 0.25 });
    duck(0.25, 0.08);
  },
  // weighty connect for Strong-stance / heavy blows
  heavy: (pos) => {
    T({ pos, type: 'sine', f: 95, f2: 30, g: 0.22, d: 0.3 });
    N({ pos, color: 'brown', g: 0.15, d: 0.16, filt: { type: 'lowpass', f: 700 }, drive: 0.3 });
  },
  // a shot dying on a deflector: a foe's shield, the trooper's bubble, a team's dome
  shieldHit: (pos) => { if (!tooSoon('field', 0.03)) hit('bolt', 'field', { pos, verb: 0.12 }); },
  // a field as big as a room going down for good (the throne's: game/throne.js)
  shieldDown: (pos) => {
    T({ pos, type: 'sawtooth', f: 240, f2: 34, g: 0.12, a: 0.01, d: 1.3, filt: { type: 'lowpass', f: 1900, f2: 160 }, verb: 0.5, pri: 2 });
    T({ pos, type: 'sine', f: 88, f2: 26, g: 0.3, a: 0.01, d: 1.1, pri: 2 }); N({ pos, g: 0.1, a: 0.01, d: 0.8, filt: { type: 'bandpass', f: 2600, f2: 380, q: 1.1 }, verb: 0.5 });
  },
  // ── the Force ── (layered: audio/force.js; push and pull: a heavy, bassy gust of wind). pos = a foe's or a partner's
  // power, placed in the world; none = your own
  push: (pos) => FX.push(pos),
  pull: (pos) => FX.pull(pos),
  // the 360° blast: the push all round you, its crash an explosion's roar (audio/force.js)
  repulse: (pos, big) => FX.repulse(pos, big),
  barrier: (pos) => FX.barrier(pos),
  dread: (pos) => FX.dread(pos), drain: (pos) => FX.drain(pos), choke: (pos) => FX.choke(pos),   // a Sith's (player/jedi/sith.js, grasp.js)
  // the barrier's catch: a bolt (or a blow) stopped dead in the air, its fizz while it hangs there, and all of them let go
  boltHold: (pos) => { if (!tooSoon('bhold', 0.04)) FX.boltHold(pos); },
  boltHum: (pos) => { if (!tooSoon('bhum', 0.09)) FX.boltHum(pos); },
  sendBack: (n, pos) => FX.sendBack(n, pos),
  // one strike of chained lightning landing (Force Judgement's ticks; self = yours)
  arc: (pos, self) => { if (!tooSoon(self ? 'arc' : 'farc', 0.07)) FX.arc(pos, self); },
  slam: (pos) => {
    T({ pos, type: 'sine', f: 72, f2: 22, g: 0.36, d: 0.7, pri: 2 });
    N({ pos, color: 'brown', g: 0.38, d: 0.7, filt: { type: 'lowpass', f: 1300, f2: 80 }, drive: 0.4, verb: 0.4 });
    const at = pos || player.group.position; hit('rubble', underfoot(at), { pos, at: 0.03, k: 0.8, rate: 0.9 });   // the ground, broken
    duck(0.4, 0.15);
  },
  // Force lightning / electric zaps: the ignition spark, the fry and the tear, stuttering through the tremolo
  zap: (pos) => FX.zap(pos),
  // Force Mend: the channel turning inward, and the bloom when it lands
  mend: () => FX.mend(),
  mendDone: () => FX.mendDone(),
  leap: (pos) => { if (!tooSoon('leap', 0.1)) FX.leap(pos); }, leapTop: () => FX.leapTop(), leapCatch: k => { if (!tooSoon('leapCatch', 0.2)) FX.leapCatch(k); },   // the held Force jump: the ground let go, the hush at the top (the air rushing past him: director.js)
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
    const p = clamp(power, 0, 1), on = underfoot(player.group.position);
    hit('step', on, { k: 1.1 + p * 1.7, rate: 0.95 - p * 0.15, pri: 1 });
    if (isWet()) hit('step', 'water', { k: 1 + p, pri: 0 });
    N({ color: 'brown', g: 0.06 + p * 0.12, d: 0.1 + p * 0.08, filt: { type: 'lowpass', f: 380 + p * 300 } });
    T({ type: 'sine', f: 95, f2: 40, g: 0.07 + p * 0.15, d: 0.1 + p * 0.1 });
  },
  // ── taking damage ──
  // (shot: a bolt did it. Beskar rings, a trooper's plate cracks, a robe takes it with a thud)
  hurt: (shot) => {
    hit(shot ? 'bolt' : 'blunt', heroBody(G.hero), { k: 0.9, pri: 2 });
    N({ color: 'brown', g: 0.22, d: 0.12, filt: { type: 'lowpass', f: 1600 }, pri: 2 });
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
  boom: (pos, size) => { if ((size || 1) >= 1) hush(0); caption('boom', pos); boom(pos, size); },
  // ── enemies ──
  // the warnings (audio/warnings.js: on their own bus, with the mix stepping back under them)
  windup: WARN.windup,       // (pos, heavy, { you, kind }): a melee foe commits to a swing
  aimLock: WARN.aimLock, pin: WARN.pin, fuse: WARN.fuse, lineLock: WARN.lineLock, order: WARN.order, rankUp: WARN.rankUp, count: WARN.count, gunOn: WARN.gunOn,
  incoming: WARN.incoming, mine: WARN.mine, drawNow: WARN.drawNow,   // (pos, secs, you): a shell on its way down, a mine under a boot
  // a boss's roar, in its own voice (audio/voices.js). warn: he's coming at you with it (enemies/damage.js bossTelegraph), so
  // it plays as a warning does. who: which boss (else whoever is standing there) · last: his last
  roar: (pos, warn, who, last) => { hush(0); caption('roar', pos); if (!tooSoon('roar', 0.4)) VOICE.roar(pos, warn, who, last); },
  lastBreath: VOICE.lastBreath, cry: VOICE.cry,   // (who): a final boss struck down on his knees · a foe gone wild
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
  // (a soft round note, eased in, a breath after the pointer lands: a one-millisecond tick with hiss on it, started on a busy
  // frame, lost its front and came out as a crackle, one for every item the pointer crossed)
  uiHover: () => { if (tooSoon('uih', 0.06)) return; ui({ type: 'sine', f: 1180, f2: 1320, g: 0.022, a: 0.012, d: 0.07, at: 0.02 }); },
  uiClick: () => { ui({ type: 'triangle', f: 880, f2: 1320, ft: 0.04, g: 0.05, d: 0.08 }); ui({ type: 'sine', f: 1760, at: 0.045, g: 0.025, d: 0.12 }); },
  uiDeny: () => { ui({ type: 'square', f: 180, f2: 120, g: 0.035, d: 0.1, filt: { type: 'lowpass', f: 900 } }); ui({ type: 'square', f: 150, f2: 100, at: 0.08, g: 0.035, d: 0.12, filt: { type: 'lowpass', f: 900 } }); },
  // launching a run: an air swell into an open fifth
  uiStart: () => {
    ui({ src: 'noise', color: 'pink', g: 0.08, a: 0.18, d: 0.25, filt: { type: 'bandpass', f: 300, f2: 3000, q: 1, t: 0.2 } });
    for (const [f, at] of [[220, 0.12], [330, 0.15], [440, 0.18]]) ui({ type: 'triangle', f, at, g: 0.05, a: 0.01, d: 0.7, verb: 0.4 });
  },
  // a choice or a deed that counted for light (an open chord, rising) or dark (a low one that sinks): ui/side-mark.js
  side: (side, small) => {
    const k = small ? 0.55 : 1, d = small ? 0.5 : 1.3;
    if (side === 'light') for (const [f, at, g] of [[392, 0, 0.05], [587.3, 0.07, 0.045], [880, 0.15, 0.035], [1174.7, 0.24, 0.02]]) ui({ type: 'sine', f, at, g: g * k, a: 0.03, d, jit: 0, verb: 0.6 });
    else {
      for (const [f, f2, g] of [[110, 98, 0.1], [130.8, 116.5, 0.07], [55, 49, 0.12]]) ui({ type: f > 60 ? 'sawtooth' : 'sine', f, f2, g: g * k, a: 0.03, d: d * 1.1, jit: 0, verb: 0.45, filt: { type: 'lowpass', f: 700, f2: 160, q: 1 } });
      if (!small) ui({ src: 'noise', color: 'pink', g: 0.05, a: 0.25, d: 0.8, filt: { type: 'bandpass', f: 500, f2: 120, q: 0.8 } });
    }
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

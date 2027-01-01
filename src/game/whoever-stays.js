// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHOEVER STAYS, played (data/whoever-stays.js has the mission, the words and the lenses; the rooms are world/arenas/recuts/seven.js).
//   staytrials  'staymeet', then what One asks of three of them, and what you can do about it from where you stand:
//               the stone (lift some of it while One's back is turned), the blade (stay where Sefa can see you), the third swing (nod in the breath
//               before it). Then 'staylist'. None of it fails: a stone that falls is picked up again
//   (duel)      its twist is game/twists/whostays.js, over the four that One would leave (shared.stays). Beaten, One is handed to 'staytold' (`yields`)
//   staylamp    that night: Rua's chalk, the lamp, and 'staynight'

import * as THREE from 'three';
import { G, shared, player } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { atEase } from '../player/holster.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { floater } from '../fx/floaters.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { animateCivilian } from '../enemies/civilian.js';
import { keepDark, fadeTo } from '../world/doorway.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall, workHeld, workAny } from './handwork.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure, drawBlade } from './cast.js';
import { nineChild, nineEyes, nineHands } from './the-nine.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { NINE } from '../data/the-nine.js';
import { shareChapter, following, close } from './chapter-wire.js';
import { heroes } from './twists/kit.js';
import * as OWN from '../data/whoever-stays.js';
import * as KNIGHTS from '../data/knight-stays.js';
import { told, SIX } from '../data/knight-road.js';

const { STAYS_ID, HUD, TRIAL } = OWN; let { WORDS, MEET, LIST, TOLD, NIGHT } = OWN;
// (the Knight's, when it is the Knight who came here: data/knight-stays.js)
const tell = (def) => { ({ WORDS, MEET, LIST, TOLD, NIGHT } = told(OWN, KNIGHTS, def.id === KNIGHTS.KNIGHT_STAYS)); };
let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindStays(api){ API = { ...API, ...api }; }
const TAG = 'stays', P = CUT_SPOTS.stays, VEXIS = 'DARTH VEXIS', ONE = 'THE FIRST BLADE', VAEL = 'MASTER VAEL', TOVE = 'TOVE', CLERK = 'THE CLERK';
const SCENES = ['staymeet', 'staylist', 'staytold', 'staynight'], KINDS = ['staytrials', 'staylamp'], FOUR = ['toma', 'sefa', 'rua', 'dov'], STILL = 0.0009, _p = new THREE.Vector3();
const TALL = { [VEXIS]: 2.55, [ONE]: 2.05 }, LAMP = [0, 31.2], CHALK = [-2.6, 30.7], RED = 0xff5a3a, GOLD = 0xffd890;
const FRESH = () => ({ on: false, st: '', t: 0, i: -1, said: {}, kids: [], who: {}, mark: null, markAt: null, light: null, lit: true, ring: null, wedge: null, stone: null, stick: null, one: { a: 2.4, mode: 'walk', t: 0, len: 3, yaw: 0 }, h: 1, up: 0, hands: 0, caught: false, yaw: 0, dir: 1, dirT: 0, calm: 0, lostT: 0, lost: 0, swing: null, good: 0, tries: 0, duck: 0, can: false, up3: false });
let N = FRESH();
export const staysState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), turn = (a, b, k) => a + wrap(b - a) * Math.min(1, k), rand = ([a, b]) => a + Math.random() * (b - a);
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], 0, API.color(), 1.1)) : null; }
const pulse = (dt) => { if (N.mark) pulseMarker(N.mark, dt, G.gt); }, home = () => answer('tove') === 'back', clerk = () => answer('clerk') === 'dragged';

/* ---------- the nine ---------- */
const of = (id) => N.kids.find(q => q.K.id === id);
const show = (q, x, z, yaw) => { q.m.visible = true; q.to = null; q.m.position.set(x, 0, z); q.yaw = yaw; q.m.rotation.set(0, yaw, 0); };
const go = (q, x, z, yaw) => { q.to = [x, z]; q.yaw = yaw; };
function brood(){
  for (const q of N.kids) scene.remove(q.m); const way = answer('bex') || 'carried';
  N.kids = NINE.map((K) => { const q = { K, m: nineChild(K), anim: {}, to: null, yaw: 0, cower: STILL }; scene.add(q.m); if (K.id === 'bex' && way === 'taught') nineEyes(q.m); if (K.id === 'dov' && way === 'carried') nineHands(q.m); return q; });
}
function stepKid(q, dt){
  const p = q.m.position; let face = q.yaw, walk = false;
  if (q.to){ const dx = q.to[0] - p.x, dz = q.to[1] - p.z, d = Math.hypot(dx, dz), m = Math.min(d, 2.4 * dt); walk = d > 0.04; if (walk){ p.x += dx / d * m; p.z += dz / d * m; if (d > 0.3) face = Math.atan2(dx, dz); } else q.to = null; }
  q.m.rotation.y = turn(q.m.rotation.y, face, dt * 7); animateCivilian(q.m, q.anim, dt, false, q.cower); q.m.userData.talk = commsSpeaker() === q.K.name;
}
const row = (D, jump) => N.kids.forEach((q, k) => { const [x, z] = D.kids[k], a = inFrame(D.at, x, 0, z, _p); q.cower = STILL; (jump ? show : go)(q, a.x, a.z, D.at.yaw); });
const lookAll = (at) => { for (const q of N.kids) if (!q.to) q.yaw = Math.atan2(at.x - q.m.position.x, at.z - q.m.position.z); };

/* ---------- everybody else ---------- */
function fig(id, name, x, z, yaw, o){ let F = N.who[id]; if (!F){ F = makeFigure(name, x, z, yaw, { scene: true, empty: name !== ONE, ...o }); if (!F) return null; F.id = id; N.who[id] = F; if (F.target && F.target.saberHand) F.target.saberHand.visible = false; /* (a hilt on the belt comes through a folded arm; drawn, One's is back: drawBlade) */ } F.g.position.set(x, 0, z); F.g.rotation.y = yaw; F.walking = false; F.away = null; F.look = null; return F; }
const drop = (id) => { if (N.who[id]) dropFigure(N.who[id]); delete N.who[id]; }, dropAll = () => { for (const id of Object.keys(N.who)) drop(id); };
const inD = (D, [x, z, yaw = 0]) => { const a = inFrame(D.at, x, 0, z, _p); return [a.x, a.z, D.at.yaw + yaw]; };
const six = (D) => D.six ? fig('six', SIX, ...inD(D, D.six)) : drop('six');
const walkTo = (F, D, at, v = 2.0) => { if (!F) return; const [x, z] = inD(D, at); F.away = [x, z]; F.pace = v; };
function stepFolk(dt){
  const sp = commsSpeaker(); for (const F of Object.values(N.who)){ F.talk = sp === F.name;
    if (F.away){ const g = F.g.position, dx = F.away[0] - g.x, dz = F.away[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, F.pace * dt); F.walking = d > 0.06; if (F.walking){ g.x += dx / d * v; g.z += dz / d * v; F.g.rotation.y = turn(F.g.rotation.y, Math.atan2(dx, dz), dt * 6); } else { F.away = null; } }
    else if (F.face != null) F.g.rotation.y = turn(F.g.rotation.y, F.face, dt * 6);
    stepFigure(F, dt); if (F.after) F.after(dt); }
}
/* the four, for the twist: which of them has been told to stay */
const four = { names: FOUR.map(id => id.toUpperCase()), sit(k, on){ const q = of(FOUR[k]); if (q) q.cower = on ? 0.95 : STILL; } };

/* ---------- what lies about for the trials ---------- */
const flat = (geo, color, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = 3; m.userData.noBake = true; m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
function props(){
  if (N.ring) return; N.ring = flat(new THREE.RingGeometry(0.93, 1, 56).rotateX(-Math.PI / 2), RED, 0.85); N.ring.position.set(P.ring[0], 0.09, P.ring[1]);
  const W = TRIAL.see; N.wedge = flat(new THREE.RingGeometry(W.near * 0.5, W.far, 40, 1, -W.half, W.half * 2).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), GOLD, 0.16); N.wedge.position.set(P.ring[0], 0.08, P.ring[1]);   // (opens along +z)
  const g = N.stone = new THREE.Group(), iron = new THREE.MeshStandardMaterial({ color: 0x4a4650, roughness: 0.55, metalness: 0.5 }), rock = new THREE.MeshStandardMaterial({ color: 0x8a7c86, roughness: 0.95 }); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), rock)); for (const r of [0, Math.PI / 2]){ const b = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.022, 6, 24), iron); b.rotation.y = r; g.add(b); } g.traverse(o => { o.userData.noBake = true; o.castShadow = true; }); g.visible = false; scene.add(g);
}
function dropProps(){ for (const m of [N.ring, N.wedge, N.stone]) if (m){ scene.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } N.ring = N.wedge = N.stone = null; if (N.stick) N.stick.removeFromParent(); N.stick = null; }
const hideProps = () => { for (const m of [N.ring, N.wedge, N.stone, N.stick]) if (m) m.visible = false; };
function cane(F){   // a stick, in the hand the blade is held in
  const hilt = F.target.saberHand, h = hilt && hilt.userData.held; if (!h || N.stick) { if (N.stick) N.stick.visible = true; return; }
  const m = N.stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 1.05, 8).translate(0, 0.42, 0), new THREE.MeshStandardMaterial({ color: 0x7a5a3c, roughness: 0.8 })); m.userData.noBake = true; m.position.copy(h.p); m.quaternion.copy(h.q); h.by.add(m);
}

/* ---------- every frame of the mission ---------- */
function flame(on){ N.lit = on; const L = shared.seven && shared.seven.lamp; if (L && L.flame) L.flame.visible = on; }
function place(i){
  if (!N.kids.length) brood(); props(); hideProps(); dropAll(); shared.stays = i === 1 ? four : null; flame(i < 2);
  if (i === 0) row(MEET, true); if (MEET.six && i < 2) fig('six', SIX, ...inD(MEET, i ? [-2.4, 5.6, Math.PI] : MEET.six));
  if (i === 1) N.kids.forEach((q, k) => { const f = FOUR.indexOf(q.K.id); q.cower = STILL; if (f >= 0){ const [x, z] = P.four[f]; show(q, x, z, Math.atan2(P.ring[0] - x, P.ring[1] - z)); } else show(q, -2.4 + 1.2 * [0, 1, 2, 3, 0, 0, 4][k], 8.4, Math.PI); });
  if (i === 2){ for (const [k, q] of N.kids.entries()){ const [x, z] = P.night[k]; show(q, x, z, Math.atan2(-x, LAMP[1] - z)); } const r = of('rua'); show(r, CHALK[0], CHALK[1] - 0.55, 0.1); if (home()) fig('tove', TOVE, 6.4, 14.2, Math.PI); if (NIGHT.six) fig('six', SIX, ...inD(NIGHT, NIGHT.six)); }
}
// a guest's screen: the host's trials, drawn; and its own hero's hands at the lamp
const share = shareChapter('stays', { N: () => N, keys: ['st', 'yaw', 'can', 'up3', 'lit'], fig: (id, name, x, z, yaw) => fig(id, name, x, z, yaw), drop: (id) => drop(id),
  out: () => [N.one.mode, N.h, N.swing && [N.swing.id, N.swing.t, N.swing.w, N.swing.n, N.swing.end]],
  into([mode, h, sw], _, first){ N.one.mode = mode; N.hTo = h; if (first) N.h = h; flame(!!N.lit); const S = N.swing; if (!sw) N.swing = null; else if (!S || S.id !== sw[0]) N.swing = { id: sw[0], t: sw[1], w: sw[2], n: sw[3], end: sw[4] }; else { S.t = close(S.t, sw[1], 0.25); S.end = sw[4]; }
    const dark = N.st === 'dark'; if (dark !== !!N.dark){ N.dark = dark; keepDark(dark); if (!dark) fadeTo(0, 1.4); } } });
function guestStays(dt){
  hideProps(); if (N.stick) N.stick.visible = N.st === 'nod'; if (N.hTo != null) N.h += (N.hTo - N.h) * Math.min(1, dt * 9); if (!['stone', 'see', 'nod'].includes(N.st)) return;
  if (N.st === 'stone' && N.up3) LOOKS.stone(dt); if (N.st === 'see' && N.who.one && N.who.one.lit) LOOKS.see(); if (N.st === 'nod' && N.swing && N.who.one){ cane(N.who.one); LOOKS.nod(dt); }
}
const atLamp = (on) => { player.touch = on ? { at: V3(0, 1.75, 31.9), look: V3(0, 1.7, 31.9), lean: 0.1, elbow: 0.4 } : null; };
export function updateStays(dt, def, i){
  const L = shared.seven && shared.seven.lamp; if (!def || (def.tells || def.id) !== STAYS_ID || !L) return; if (!N.on){ N.on = true; tell(def); } if (N.i !== i){ N.i = i; if (!inHand()) place(i); }
  if (!N.light && (N.light = holdPoolLight(0xffc070, 0, 17))) N.light.position.set(L.at[0], L.at[1] + 0.55, L.at[2] - 0.9); if (N.light) N.light.intensity = N.lit ? (i === 2 ? 12 : 7) * (0.94 + 0.06 * Math.sin(G.gt * 8.7) * Math.sin(G.gt * 4.3)) : 0;
  if (!(dt > 0)) return; share(dt, def, i); if (following() && !inHand()){ guestStays(dt); if (i === 2) atLamp(workHeld('light')); } for (const q of N.kids) stepKid(q, dt); stepFolk(dt);
}
const kind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0.15, danger: false, focus: true }), ...o });
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); hideProps(); N.st = 'scene'; N.t = 0; atEase(); if (!playInHand(id)) N.t = 1; }

/* ---------- what One asks of them ---------- */
const CENTRE = { x: P.ring[0], z: P.ring[1] };
function called(id){ const q = of(id); go(q, CENTRE.x, CENTRE.z, 0); return q; }
const backInRow = (id) => { const q = of(id), [x, z] = MEET.kids[N.kids.indexOf(q)]; go(q, CENTRE.x + x, CENTRE.z + z, 0); };
function oneAt(r, a){ return [CENTRE.x + Math.sin(a) * r, CENTRE.z + Math.cos(a) * r]; }
function begin(st, words){ N.st = st; N.t = 0; N.up = 0; hideProps(); dropComms(TAG); say(words); const F = N.who.one || fig('one', ONE, ...oneAt(3.6, 2.6), 0); if (F){ F.away = null; F.face = null; } return F; }
// round the circle at r, m/s: → true while the feet are going
function stroll(F, r, v, dt){ const O = N.one; O.a += v / r * dt; const [x, z] = oneAt(r, O.a), g = F.g.position, dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz), m = Math.min(d, Math.max(v * 1.3, 2.6) * dt); if (d > 0.01){ g.x += dx / d * m; g.z += dz / d * m; } F.walking = true; F.face = O.a + Math.PI / 2; }
/* what each of them looks like: on the host's screen as it is worked, on a guest's by what it has been told (N.one.mode, N.h, N.can, N.swing) */
const LOOKS = {
  stone(dt){ const seen = N.one.mode === 'look', s = N.stone; s.visible = true; s.position.set(CENTRE.x, 0.35 + N.h * 1.35 + Math.sin(G.gt * 9) * 0.012 * (1.4 - N.h), CENTRE.z + 0.62); s.rotation.y += dt * 0.5; N.ring.visible = true; N.ring.scale.setScalar(1.5 + (seen ? 0.06 * Math.sin(G.gt * 12) : 0)); N.ring.material.color.setHex(seen || N.one.mode === 'turn' ? RED : GOLD); },
  see(){ N.wedge.visible = true; N.wedge.rotation.y = N.yaw; N.wedge.material.color.setHex(N.can ? GOLD : RED); N.wedge.material.opacity = N.can ? 0.17 : 0.13; },
  nod(dt){
    const T = TRIAL.nod, F = N.who.one, S = N.swing, two = T.beat * 2, three = two + S.w + T.open; if (!F) return; S.t += dt; const over = (w, c) => floater(V3(F.g.position.x, 2.6, F.g.position.z), w, c, 'key'), left = three - S.t;
    if (S.n === 0 && S.t > T.beat){ S.n = 1; over('ONE', '#ffd0b8'); sfx(300, 0.12, 'triangle', 0.05, 200); } if (S.n === 1 && S.t > two){ S.n = 2; over('TWO', '#ffd0b8'); sfx(300, 0.12, 'triangle', 0.05, 200); } if (S.n === 2 && left < T.open){ S.n = 3; sfx(660, 0.18, 'sine', 0.05, 660); }
    // the arm: up between swings, and down on each of them
    const near = Math.min(Math.abs(S.t - T.beat), Math.abs(S.t - two), Math.abs(S.t - three)), R = F.target.rig; F.busy = false; F.after = () => { if (N.st !== 'nod') { F.after = null; return; } const k = 1 - Math.max(0, 1 - near / 0.22); R.armR.sh.rotation.set(-0.9 - 1.5 * k, 0, -0.15); R.armR.el.rotation.x = -0.35 - 0.5 * k; };
    N.ring.visible = S.n >= 2 && !S.end; N.ring.scale.setScalar(S.n === 3 ? 0.95 : 0.95 + 1.5 * Math.min(1, Math.max(0, left - T.open) / S.w)); N.ring.material.color.setHex(S.n === 3 ? GOLD : RED);
  },
};
const TRIALS = {
  // THE STONE. It sinks; you can lift some of it, but not while One is looking at you
  stone(dt){
    const T = TRIAL.stone, F = N.who.one, O = N.one, q = of('toma'), h = playerPos(); if (!F) return true; if (N.t < 1.2 || q.to){ N.h = 1; O.mode = 'walk'; O.t = 0; O.len = 2.2; stroll(F, 3.7, 1.3, dt); return false; }
    O.t += dt; if (O.t > O.len){ O.t = 0; if (O.mode === 'walk'){ O.mode = 'turn'; O.len = T.tell; sfx(220, 0.18, 'triangle', 0.04, 320); } else if (O.mode === 'turn'){ O.mode = 'look'; O.len = rand(T.look); N.caught = false; } else { O.mode = 'walk'; O.len = rand(T.walk); } }
    if (O.mode === 'walk') stroll(F, 3.7, 1.3, dt); else { F.walking = false; F.face = Math.atan2(h.x - F.g.position.x, h.z - F.g.position.z); F.look = V3(h.x, 1.9, h.z); } if (O.mode === 'walk') F.look = null;
    offerWork({ id: 'stone', x: q.m.position.x, z: q.m.position.z, r: T.r, kind: 'hold', what: 'stonehelp', time: 999 }); const held = workAny('stone'), seen = O.mode === 'look';
    N.h = Math.min(1, N.h - T.sink * dt + (held && !seen ? T.lift * dt : 0)); if (held && seen && !N.caught){ N.caught = true; N.h -= 0.16; say(WORDS.hands[Math.min(N.hands++, 2)]); sfx(90, 0.4, 'sawtooth', 0.04, 60); }
    if (N.h <= 0){ N.h = 0.75; N.up = Math.max(0, N.up - 2.5); SFX.heavy(V3(q.m.position.x, 0.2, q.m.position.z)); G.shake = Math.max(G.shake, 0.12); say(WORDS.dropped); } N.up += dt;
    N.up3 = true; LOOKS.stone(dt);
    setObjectiveHud({ title: HUD.stone, status: seen ? HUD.let : HUD.up, frac: Math.min(1, N.up / T.secs), warn: seen }); return N.up >= T.secs;
  },
  // THE BLADE, going round and round. Sefa turns, and you go with it
  see(dt){
    const T = TRIAL.see, F = N.who.one, q = of('sefa'); if (!F) return true; if (N.t < 1.4 || q.to){ N.yaw = 0; N.calm = 0; return false; }
    if (!F.lit){ F.lit = true; drawBlade(F.target, true); SFX.knock(F.g.position, 'metal', 0.2); } stroll(F, 1.95, 1.9, dt); F.busy = false;
    N.dirT -= dt; if (N.dirT <= 0){ N.dir = -N.dir || 1; N.dirT = 2.6 + Math.random() * 2.4; } N.yaw += T.turn * N.dir * dt; q.yaw = N.yaw; q.cower = 0.25 * (1 - N.calm);
    const can = N.can = heroes().some(({ pos: h }) => { const dx = h.x - CENTRE.x, dz = h.z - CENTRE.z, d = Math.hypot(dx, dz); return d < T.far && d > 0.8 && Math.abs(wrap(Math.atan2(dx, dz) - N.yaw)) < T.half; }); N.calm = Math.max(0, Math.min(1, N.calm + (can ? T.gain : -1.2) * dt));
    N.up = Math.max(0, N.up + (can ? dt : -dt * T.lose)); N.lostT = can ? 0 : N.lostT + dt; if (N.lostT > 1.8 && !commsBusy()){ N.lostT = -4; say(WORDS.lost[Math.min(N.lost++, 1)]); }
    LOOKS.see(); setObjectiveHud({ title: HUD.see, status: can ? HUD.seen : HUD.lost, frac: Math.min(1, N.up / T.secs), warn: !can }); return N.up >= T.secs;
  },
  // THE THIRD SWING. One, two, and a breath in it that is never the same length
  nod(dt){
    const T = TRIAL.nod, F = N.who.one, q = of('dov'); if (!F) return true; const at = [CENTRE.x, CENTRE.z - 1.55]; if (F.lit){ F.lit = false; drawBlade(F.target, false); }
    if (N.t < 1.6 || q.to && !N.duck){ if (!F.away && Math.hypot(F.g.position.x - at[0], F.g.position.z - at[1]) > 0.1){ F.away = at; F.pace = 2.4; } return false; } F.face = 0; F.walking = false; cane(F); if (!N.duck) q.yaw = Math.PI;
    if (!N.swing){ if (commsBusy()) return false; if (N.good >= T.waits.length || N.tries >= T.tries) return true; N.tries++; N.swing = { t: 0, w: T.waits[N.good], id: 'nod' + N.tries, n: 0, end: '' }; N.duck = 0; go(q, CENTRE.x, CENTRE.z, Math.PI); }
    LOOKS.nod(dt); const S = N.swing, left = T.beat * 2 + S.w + T.open - S.t, over = (w, c) => floater(V3(F.g.position.x, 2.6, F.g.position.z), w, c, 'key');
    if (!S.end){ offerWork({ id: S.id, x: CENTRE.x, z: CENTRE.z, r: 60, kind: 'call', what: 'nodnow' }); if (takeCall(S.id) && S.n >= 2){ S.end = S.n === 3 ? 'good' : 'soon'; if (S.end === 'good'){ N.duck = 1; go(q, CENTRE.x + (N.good % 2 ? -0.95 : 0.95), CENTRE.z + 0.35, Math.PI); } } else if (left <= 0) S.end = 'late'; }
    setObjectiveHud({ title: HUD.nod, status: S.n === 3 ? HUD.now : HUD.wait, frac: N.good / T.waits.length, warn: S.n === 3 });
    if (left < -0.5){ const e = S.end || 'late'; if (e === 'good'){ N.good++; over('THREE', '#ffe27a'); } else { const L = WORDS[e]; say(L[Math.min(N.said[e] || 0, L.length - 1)]); N.said[e] = (N.said[e] || 0) + 1; q.cower = 0.5; setTimeout(() => { if (N.on) q.cower = STILL; }, 900); } N.swing = null; N.duck = 0; }
    return false;
  },
};
const next = () => ({ stone: ['toma', WORDS.stoned, 'see', 'sefa', WORDS.see], see: ['sefa', WORDS.stood, 'nod', 'dov', WORDS.nod], nod: ['dov', WORDS.nodded] });
export const TRIALS_KIND = kind({
  begin(o, s){ s.on = true; N.st = 'in'; N.t = 0; atEase(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; pulse(dt);
    if (N.st === 'in'){ if (!N.said.start && N.t > 0.6) once('start', WORDS.start); setMark([P.ring[0] + 1.2, P.ring[1] + 4]); setObjectiveHud({ title: o.title, status: '', frac: null }); if (far([P.ring[0], P.ring[1]]) < 7.5 && N.t > 1.5) staged('staymeet'); return false; }
    if (N.st === 'scene'){ if (N.t > 0.4){ if (N.said.met) N.st = 'over'; else { N.said.met = true; setMark(null); row(MEET, false); called('toma'); begin('stone', WORDS.stone); } } return false; }
    if (N.st === 'pass'){ if (N.t < 0.8 || commsBusy()) return false; const [id, , st, then, words] = next()[N.was]; if (!st){ staged('staylist'); return false; } backInRow(id); called(then); begin(st, words); return false; }
    if (!TRIALS[N.st](dt)) return false; const F = N.who.one; if (F){ F.walking = false; F.look = null; F.after = null; } hideProps(); setObjectiveHud(null); N.was = N.st; N.st = 'pass'; N.t = 0; of(next()[N.was][0]).cower = STILL; say(next()[N.was][1]); return false;
  },
});

/* ---------- that night ---------- */
export const STAY_KIND = kind({
  begin(o, s){ s.on = true; N.st = 'dark'; N.t = 0; atEase(); keepDark(true); setMark(null); setObjectiveHud(null); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; pulse(dt); const r = of('rua');
    if (N.st === 'dark'){ if (N.t < 1) return false; keepDark(false); fadeTo(0, 1.4); N.st = 'chalk'; N.t = 0; return false; }
    if (N.st === 'scene'){ if (N.t > 0.4) N.st = 'over'; return false; }
    if (N.st === 'chalk'){ if (N.t > 1) once('home', WORDS.home); setMark(CHALK); setObjectiveHud({ title: far(CHALK) < 9 ? HUD.rua : HUD.home, status: '', frac: null }); offerWork({ id: 'chalk', x: CHALK[0], z: CHALK[1] - 0.8, r: 2.3, kind: 'call', what: 'nomarks' }); if (takeCall('chalk')){ say(WORDS.chalk); r.yaw = Math.PI; N.st = 'lamp'; N.t = 0; setMark(null); } return false; }
    if (N.st === 'lamp'){ const h = playerPos(); r.yaw = Math.atan2(h.x - r.m.position.x, h.z - r.m.position.z); if (commsBusy() || N.t < 0.6){ setObjectiveHud(null); return false; } setMark(LAMP); setObjectiveHud({ title: HUD.lamp, status: '', frac: null }); offerWork({ id: 'light', x: 0, z: 30.6, r: 1.9, kind: 'hold', what: 'lightlamp', time: 1.8 }); atLamp(workHeld('light'));
      if (takeCall('light')){ player.touch = null; flame(true); sfx(900, 0.09, 'triangle', 0.03, 1400); sfx(140, 0.5, 'sine', 0.03, 180); say(WORDS.lit); N.st = 'sit'; N.t = 0; setMark(null); } return false; }
    if (commsBusy() || N.t < 0.8) return false; setMark(LAMP); setObjectiveHud({ title: HUD.sit, status: '', frac: null }); offerWork({ id: 'sit', x: 0, z: 30.6, r: 2.2, kind: 'call', what: 'sitby' }); if (takeCall('sit')) staged('staynight'); return false;
  },
});

/* ---------- the scenes ---------- */
const eyes = (F, h = 1.95) => F && _p.set(F.g.position.x, F.g.position.y + h, F.g.position.z).clone();
function gaze(S, F){ if (!S.mine) return; const c = N.kids.find(q => q.K.name === S.speaker), f = Object.values(N.who).find(q => q.name === S.speaker) || F; player.touch = { look: c ? V3(c.m.position.x, 1.15, c.m.position.z) : f ? eyes(f, TALL[f.name]) : null }; }
const watch = (F, at) => { if (F && !F.away) F.look = V3(at.x, 1.95, at.z); };
sceneBook('staymeet', (_, S) => {
  const way = answer('bex') || 'carried', D = { ...MEET, beats: [...MEET.open, ...MEET.bex[way], ...MEET.close] }; row(D, true); const o = fig('one', ONE, ...inD(D, D.one)), v = fig('vexis', VEXIS, ...inD(D, D.vexis)); six(D); N.one.a = 2.4;
  return { D, A: D.at, act(what){ if (what === 'walk') walkTo(o, D, D.walk, 1.5); if (what === 'leave'){ walkTo(v, D, D.leave, 2.2); walkTo(N.who.six, D, [4.9, 4.4], 1.7); } },
    step(dt){ const h = playerPos(); if (o && !o.away) o.face = Math.atan2(h.x - o.g.position.x, h.z - o.g.position.z); watch(o, h); watch(v, h); if (o) lookAll(o.g.position); gaze(S, o); }, end(){ player.touch = null; drop('vexis'); if (o){ o.away = null; o.look = null; } } };
});
sceneBook('staylist', (_, S) => {
  const D = { ...LIST, beats: [...LIST.open, ...(clerk() ? LIST.clerk : []), ...(home() ? LIST.tove : []), ...LIST.close] }; row(D, true); for (const q of N.kids) q.cower = STILL; drop('one'); const o = fig('one', ONE, ...inD(D, D.one)); six(D); if (clerk()) fig('clerk', CLERK, ...inD(D, D.clerkAt)); if (home()) fig('tove', TOVE, ...inD(D, D.toveAt));
  return { D, A: D.at, act(what){ if (what === 'draw' && o){ drawBlade(o.target, true); SFX.knock(o.g.position, 'metal', 0.25); } },
    step(dt){ const h = playerPos(); for (const F of Object.values(N.who)) watch(F, F === o ? h : o.g.position); if (o) lookAll(o.g.position); gaze(S, o); }, end(){ player.touch = null; dropAll(); } };
});
sceneBook('staytold', (_, S) => {
  const D = { ...TOLD, beats: [...TOLD.open, ...(home() ? TOLD.tovesays : []), ...TOLD.close] }; shared.stays = null; dropAll(); row(D, true); const o = fig('one', ONE, ...inD(D, D.one)); six(D); if (home()) fig('tove', TOVE, ...inD(D, D.toveAt)); let v = null, m = null;
  return { D, A: D.at,
    act(what){ if (what === 'come' && !v){ v = fig('vexis', VEXIS, ...inD(D, [...D.vexis.from, Math.PI / 2])); walkTo(v, D, D.vexis.to, 3.1); } if (what === 'vael' && !m){ const at = D.vael.by; m = fig('vael', VAEL, ...inD(D, [at[0] + 2.6, at[1] - 0.2, -Math.PI / 2])); walkTo(m, D, at, 1.5); }
      if (what === 'go') [v, m, o].forEach((F, n) => { if (F){ F.look = null; walkTo(F, D, [D.go[0], D.go[1] + (n - 1) * 1.1], [2.4, 2.1, 2.3][n]); } }); },
    step(dt){ const h = playerPos(); for (const F of Object.values(N.who)) if (S.shot !== 'off') watch(F, h); if (o && !o.away) o.face = Math.atan2(h.x - o.g.position.x, h.z - o.g.position.z); lookAll(S.speaker === VAEL && m ? m.g.position : S.shot === 'one' && o ? o.g.position : v ? v.g.position : o ? o.g.position : h); gaze(S, S.shot === 'off' ? m : S.shot === 'vexis' ? v : o); }, end(){ player.touch = null; dropAll(); } };
});
sceneBook('staynight', (_, S) => {
  const way = answer('bex') || 'carried', D = { ...NIGHT, beats: [...NIGHT.open, ...NIGHT.bex[way], ...(home() ? NIGHT.tovesays : []), ...NIGHT.close] }, size = player.group.scale.x || 1; dropAll(); row(D, true); six(D); if (home()) fig('tove', TOVE, ...inD(D, D.toveAt)); flame(true);
  return { D, A: D.at, act(){}, step(dt){ const h = playerPos(); for (const F of Object.values(N.who)) watch(F, h); lookAll(S.shot === 'lamp' ? { x: LAMP[0], z: LAMP[1] + 1.4 } : h); if (!S.mine) return; player.sit = { high: D.seat, now: true, lean: 0.06, size }; if (S.shot === 'lamp') player.touch = { look: V3(0, 1.7, 32), lean: 0 }; else gaze(S, null); if (player.touch && !player.touch.look) player.touch = { look: V3(0, 1.1, 27) }; },
    end(){ player.touch = player.sit = null; player._sit = 0; } };
});

export function clearStays(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); dropProps(); dropAll(); if (N.light) releasePoolLight(N.light); for (const q of N.kids) scene.remove(q.m); if (N.st === 'dark' || N.dark){ keepDark(false); fadeTo(0, 0.3); } shared.stays = null; flame(true); N = FRESH(); player.touch = player.sit = null;
}
export function skipStays(k){ if (!KINDS.includes(k)) return false; if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG); hideProps(); keepDark(false); fadeTo(0, 0.3); player.touch = player.sit = null; N.st = 'over'; return true; }
export const staysSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const staysApi = { words: () => ({ WORDS, MEET, LIST, TOLD, NIGHT }), state: staysState, spot: staysSpot, P, home, clerk, place };   // tests (window.GAME.stays)

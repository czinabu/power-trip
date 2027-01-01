// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE EMPIRE'S COUNT, played (data/empires-count.js has the mission, the words and the lenses; the rooms are world/arenas/recuts/seven.js, and
// hand over what is lying about as shared.count). Three objectives of its own round a duel (its twist: game/twists/hercount.js):
//   counthide   three times three children, walked to a place each. Every place hides one thing, and every three have one thing to hide
//   countround  the party walks its round through both rooms with a red light in front of it. Stay out of that, and be wherever something is
//               giving somebody away before they are. Then her mask, off its peg, and the circle: 'countcalled', a scene in your hands
//   (duel)      beaten, he is handed to 'counttold' (`yields`)
//   countcall   nine names, and one who doesn't come. Then 'countafter', by the lamp
// Nothing here fails: seen, or late, and Vexis covers for you. The second time it costs one of the guards.

import * as THREE from 'three';
import { G, shared, player } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { atEase } from '../player/holster.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { animateCivilian } from '../enemies/civilian.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { kneel } from './kneeling.js';
import { nineChild, nineEyes, nineHands } from './the-nine.js';
import { herMask } from '../world/arenas/recuts/seven.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { NINE } from '../data/the-nine.js';
import { COUNT_ID, THREES, HIDES, HUD, WORDS, ROUND, TROUBLE, PARTY, COVERS, CALLED, TOLD, CALLS, AFTER } from '../data/empires-count.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, sight: () => false };
export function bindCount(api){ API = { ...API, ...api }; }
const TAG = 'count', P = CUT_SPOTS.count, VEXIS = 'DARTH VEXIS', AUDITOR = 'THE AUDITOR', GUARD = 'A GUARD OF THE COUNT', EXAMINER = 'THE EXAMINER', SCENES = ['countcalled', 'counttold', 'countafter'], STILL = 0.0009, _p = new THREE.Vector3();
const PLACES = Object.keys(P.hides), LAMP = [0, 31.2], AT = Object.fromEntries(ROUND.map((n, k) => [n.id, k]));
// where whoever is hidden there comes out, and which way they look
const OUT = { irons: [12.7, 4.4, -Math.PI / 2], cloth: [-14.4, 8.6, Math.PI / 2], beds: [5.6, 16.9, -Math.PI / 2] };
const FRESH = () => ({ on: false, st: '', t: 0, i: -1, said: {}, kids: [], hid: {}, trail: [], taken: -1, who: {}, eye: null, s: 0, k: 0, waitT: 0, seen: 0, blind: 0, covers: 0, dead: false, gone: {}, slip: {}, turned: false, mask: null, masked: false, called: [], mark: null, markAt: null, light: null, glow: null });
let N = FRESH();
export const countState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); };
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k), smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], 0, API.color(), 1.3)) : null; }

/* ---------- the nine ---------- */
const of = (id) => N.kids.find(q => q.K.id === id), three = (g) => N.kids.filter(q => q.K.block === g);
const show = (q, x, z, yaw) => { q.st = 'stand'; q.m.visible = true; q.to = null; q.m.position.set(x, 0, z); q.m.rotation.set(0, yaw, 0); };
const hide = (q) => { q.st = 'hid'; q.to = null; q.m.visible = false; };
function brood(){
  for (const q of N.kids) scene.remove(q.m); const way = answer('bex') || 'carried';
  N.kids = NINE.map((K) => { const q = { K, m: nineChild(K), anim: {}, st: 'stand', to: null, cower: STILL }; scene.add(q.m); if (K.id === 'bex' && way === 'taught') nineEyes(q.m); if (K.id === 'dov' && way === 'carried') nineHands(q.m); return q; });
}
function stepKid(q, dt, h){
  if (q.st === 'hid') return; const p = q.m.position; let x = p.x, z = p.z, face = Math.atan2(h.x - p.x, h.z - p.z), v = 2.4;
  if (q.st === 'follow'){ const n = N.trail.length - 1 - (2 + three(q.K.block).indexOf(q) * 3), at = N.trail[Math.max(0, n)]; if (at){ x = at[0]; z = at[1]; } v = 4.6; }
  if (q.to){ x = q.to[0]; z = q.to[1]; }
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), m = Math.min(d, v * dt), go = d > (q.to ? 0.05 : 0.25); if (go){ p.x += dx / d * m; p.z += dz / d * m; face = Math.atan2(dx, dz); } else if (q.to){ const f = q.then; q.to = null; q.then = null; if (f) f(); if (q.st === 'hid') return; }
  if (q.yaw != null && !go) face = q.yaw; q.m.rotation.y = turn(q.m.rotation.y, face, dt * 7); animateCivilian(q.m, q.anim, dt, go, q.cower); q.m.userData.talk = commsSpeaker() === q.K.name;
}
// into it, one after another
function putIn(g, place){ N.hid[place] = g; three(g).forEach((q, k) => { q.st = 'go'; const [x, z] = OUT[place]; q.to = [x, z + (k - 1) * 0.6]; q.then = () => { hide(q); sfx(180, 0.12, 'sine', 0.02, 120); }; }); }
const bestIn = () => { for (const [g, T] of THREES.entries()) if (!Object.values(N.hid).includes(g)) N.hid[T.best] = g; };
const openHide = (k, on) => { const O = shared.count; if (k === 'irons') O.lid.position.set(14.8 + (on ? 1.3 : 0), on ? 0.32 : 0.12, P.hides.irons[1]); if (k === 'cloth') O.cloth.scale.z = on ? 0.5 : 1; };

/* ---------- those who came to count ---------- */
const fig = (id, name, x, z, yaw, o) => { let F = N.who[id]; if (!F){ F = makeFigure(name, x, z, yaw, { scene: true, empty: name !== EXAMINER, ...o }); if (!F) return null; F.id = id; N.who[id] = F; } F.g.position.set(x, 0, z); F.g.rotation.y = yaw; F.walking = false; F.g.visible = true; F.after = null; return F; };
const drop = (id) => { if (N.who[id]) dropFigure(N.who[id]); delete N.who[id]; };
const dropAll = () => { for (const id of Object.keys(N.who)) drop(id); if (N.eye){ scene.remove(N.eye.g, N.eye.cone); N.eye.cone.geometry.dispose(); N.eye = null; } };
function stepFolk(dt){ const sp = commsSpeaker(); for (const F of Object.values(N.who)){ F.talk = sp === F.name && F.name !== GUARD; if (F.away) { const g = F.g.position, dx = F.away[0] - g.x, dz = F.away[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, 2.1 * dt); F.walking = d > 0.1; if (F.walking){ g.x += dx / d * v; g.z += dz / d * v; F.g.rotation.y = turn(F.g.rotation.y, Math.atan2(dx, dz), dt * 6); } } if (F.down) lieDown(F, dt); else stepFigure(F, dt); if (F.after) F.after(dt); } }
// the round as one line, and how far along it each stop is
const FROM = [P.gate[0] - 3.2, P.gate[1]], LINE = [FROM, ...ROUND.map(n => n.at)], LEN = LINE.map(() => 0); for (let k = 1; k < LINE.length; k++) LEN[k] = LEN[k - 1] + Math.hypot(LINE[k][0] - LINE[k - 1][0], LINE[k][1] - LINE[k - 1][1]);
function along(s, side){ let k = 1; while (k < LINE.length - 1 && LEN[k] < s) k++; const [ax, az] = LINE[k - 1], [bx, bz] = LINE[k], l = LEN[k] - LEN[k - 1] || 1, u = Math.min(1, (s - LEN[k - 1]) / l), ux = (bx - ax) / l, uz = (bz - az) / l; return { x: ax + (bx - ax) * u - uz * side, z: az + (bz - az) * u + ux * side, yaw: Math.atan2(ux, uz) }; }
const CREW = [['auditor', AUDITOR, 0, 0.55], ['vexis', VEXIS, 1.0, -1.35], ['g0', GUARD, 2.7, 1.0], ['g1', GUARD, 3.1, -0.9]];
const RAYS = 12;
function theEye(){
  const g = new THREE.Group(), m = (geo, mat, x = 0, y = 0, z = 0, rx = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.rotation.x = rx; q.userData.noBake = true; g.add(q); return q; };
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c1e24, roughness: 0.4, metalness: 0.6 }), steel = new THREE.MeshStandardMaterial({ color: 0x5a5e68, roughness: 0.5, metalness: 0.6 }), red = new THREE.MeshBasicMaterial({ color: 0xff3020, toneMapped: false });
  m(new THREE.SphereGeometry(0.34, 20, 14), dark).scale.y = 0.86; m(new THREE.TorusGeometry(0.35, 0.05, 8, 28), steel, 0, 0, 0, Math.PI / 2); m(new THREE.CylinderGeometry(0.13, 0.16, 0.12, 14), steel, 0, 0, 0.3, Math.PI / 2); m(new THREE.SphereGeometry(0.095, 12, 10), red, 0, 0, 0.36); for (const s of [-1, 1]) m(new THREE.CylinderGeometry(0.012, 0.02, 0.5, 6), steel, s * 0.16, 0.42, -0.08);
  const geo = new THREE.BufferGeometry(), idx = []; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RAYS + 2) * 3), 3)); for (let k = 1; k <= RAYS; k++) idx.push(0, k, k + 1); geo.setIndex(idx);
  const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); cone.position.y = 0.11; cone.renderOrder = 3; cone.frustumCulled = false; cone.userData.noBake = true;
  scene.add(g, cone); return N.eye = { g, cone, t: 0, yaw: 0, n: 0 };
}
const EYE_H = 2.2, clear = (x, z, a, r) => !API.sight(x, EYE_H, z, x + Math.sin(a) * r, 0.9, z + Math.cos(a) * r);
function stepEye(dt, standing){
  const E = N.eye || theEye(), Y = PARTY.eye, a = along(N.s + 2.3, 0); E.t += dt; const want = a.yaw + (N.blind > 0 ? Math.PI : Math.sin(E.t * (standing ? 1.25 : 1.9)) * Y.sweep * (standing ? 1.5 : 1)); E.yaw = turn(E.yaw, want, dt * 5);
  E.g.position.set(a.x, EYE_H + Math.sin(E.t * 2.1) * 0.07, a.z); E.g.rotation.y = E.yaw; E.cone.visible = !N.masked && !G.cutscene; E.cone.material.opacity = 0.22 + 0.3 * N.seen;
  if (E.cone.visible && E.n++ % 2 === 0){ const q = E.cone.geometry.attributes.position, A = q.array; A[0] = a.x; A[2] = a.z;
    for (let k = 0; k <= RAYS; k++){ const w = E.yaw - Y.fov + 2 * Y.fov * k / RAYS; let r = Y.range; if (!clear(a.x, a.z, w, r)){ let lo = 0, hi = r; for (let i = 0; i < 5; i++){ const m = (lo + hi) / 2; if (clear(a.x, a.z, w, m)) lo = m; else hi = m; } r = lo; } const j = (k + 1) * 3; A[j] = a.x + Math.sin(w) * r; A[j + 2] = a.z + Math.cos(w) * r; } q.needsUpdate = true; }
}
// does anything of theirs have you: 0, or how much
function watched(){
  const h = playerPos(), Y = PARTY.eye, E = N.eye, g = E.g.position, dx = h.x - g.x, dz = h.z - g.z, d = Math.hypot(dx, dz), off = Math.atan2(dx, dz) - E.yaw; let k = 0;
  if (d < Y.range && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < Y.fov && !API.sight(g.x, EYE_H, g.z, h.x, h.y + 1.1, h.z)) k = 1.2 - 0.6 * d / Y.range;
  for (const id of ['auditor', 'g0', 'g1']){ const F = N.who[id]; if (!F || F.down) continue; const q = F.g.position; if (Math.hypot(h.x - q.x, h.z - q.z) < Y.near && !API.sight(q.x, 1.6, q.z, h.x, h.y + 1.1, h.z)) k = Math.max(k, 0.9); }
  return k;
}
/* he covers for you. The second time he does it, it is a guard */
function cover(lines){
  const n = N.covers++; N.seen = 0; N.blind = PARTY.blind; say(lines && !(n === 1 && !N.dead) ? lines : COVERS[Math.min(n, COVERS.length - 1)]);
  if (n === 1 && N.who.g1){ N.dead = true; N.who.g1.down = 0.001; sfx(70, 1.2, 'sawtooth', 0.05, 48); } else { sfx(52, 0.9, 'sine', 0.09, 34); G.shake = Math.max(G.shake, 0.3); }
}
function lieDown(F, dt){   // up off the floor by the throat, and let go of
  const t = F.down += dt, up = smooth(t / 0.7) * 0.9; if (t < 2.4){ stepFigure(F, dt); F.g.position.y = up + Math.sin(t * 9) * 0.02; return; }
  const k = Math.min(1, (t - 2.4) / 0.45); F.g.position.y = 0.9 * (1 - k * k) + 0.16 * k; F.g.rotation.order = 'YXZ'; F.g.rotation.x = -Math.PI / 2 * smooth(k); if (k >= 1 && !F.thud){ F.thud = true; SFX.heavy(F.g.position); }
}
function party(dt){
  const node = ROUND[N.k], end = LEN[N.k + 1]; let standing = N.s >= end - 0.01;
  if (!standing) N.s = Math.min(end, N.s + PARTY.speed * (N.masked ? 1.5 : 1) * dt);
  else { if (!N.waitT) arrive(node); N.waitT += dt; if (N.waitT > node.wait && !(commsBusy() && node.wait && N.waitT < node.wait + 5) && N.k < ROUND.length - 1){ N.k++; N.waitT = 0; if (N.masked && node.id === 'lamp' && playerPos().z < 9){ N.k = AT.out; N.s = LEN[AT.back + 1]; } } }   // (waited for in the circle: they are as good as back already)
  standing = N.s >= end - 0.01 && node.wait > 0;
  for (const [id, name, lag, side] of CREW){ const a = along(N.s - lag, side), F = N.who[id] || fig(id, name, a.x, a.z, a.yaw); if (!F || F.down) continue; const g = F.g.position; F.walking = !standing && dt > 0; g.x = a.x; g.z = a.z; F.g.rotation.y = turn(F.g.rotation.y, a.yaw, dt * 6); if (id === 'vexis' || id === 'auditor'){ const o = N.who[id === 'vexis' ? 'auditor' : 'vexis']; F.look = standing && o ? V3(o.g.position.x, 2, o.g.position.z) : null; } }
  stepEye(dt, standing); N.blind = Math.max(0, N.blind - dt);
}
function arrive(node){
  const d = node.due, bad = d && N.slip[d] === 'on'; if (bad){ N.slip[d] = 'late'; if (d === 'cups' || d === 'shoes') shared.count[d].visible = false; else { hide(of(THREES[N.hid[d]].lead)); openHide(d, false); } cover(node.found); return; }
  if (node.lines) say(node.lines);
}
/* what is giving somebody away just now: [what, where] */
function troubles(){
  for (const [k, from] of Object.entries(TROUBLE)){ if (N.slip[k] || N.k < AT[from]) continue; if (k === 'cups' || k === 'shoes'){ N.slip[k] = 'on'; continue; }
    const g = N.hid[k], T = THREES[g]; if (!T || T.best === k){ N.slip[k] = 'none'; continue; } N.slip[k] = 'on'; const q = of(T.lead); show(q, ...OUT[k]); q.yaw = OUT[k][2]; q.cower = 0.5; openHide(k, true); say(T.slip, { now: false }); }
  return Object.keys(N.slip).filter(k => N.slip[k] === 'on').map(k => [k, k === 'cups' ? TABLE : k === 'shoes' ? P.shoes : P.hides[k]]).sort((a, b) => ROUND.findIndex(n => n.due === a[0]) - ROUND.findIndex(n => n.due === b[0]));
}
const TABLE = [P.table[0] - 0.2, P.table[1] + 1.5];

/* ---------- her mask, on you ---------- */
function wear(on){ N.masked = on; if (shared.count) shared.count.mask.visible = !on; if (!on && N.mask){ N.mask.removeFromParent(); N.mask = null; } }
function keepMask(){ if (!N.masked) return; const hd = player.rig && player.rig.head; if (!hd) return; if (!N.mask) N.mask = herMask(); if (N.mask.parent !== hd){ hd.add(N.mask); N.mask.position.set(0, 0.0, 0.01); } }

/* ---------- every frame of the mission ---------- */
const bystanders = (D) => { const A = D.at; fig('auditor', AUDITOR, A.x + D.auditor[0], A.z + D.auditor[1], D.auditor[2]); fig('vexis', VEXIS, A.x + D.vexis[0], A.z + D.vexis[1], D.vexis[2]); D.guards.forEach(([x, z, w], k) => { if (k && N.dead) drop('g1'); else fig('g' + k, GUARD, A.x + x, A.z + z, w); }); };
function place(i){
  if (!N.kids.length) brood(); const O = shared.count; O.cups.visible = O.shoes.visible = i < 1;
  if (i === 0) for (const [g, T] of THREES.entries()) three(g).forEach((q, k) => { q.cower = STILL; show(q, T.at[0] + [0, 0.95, -0.75][k], T.at[1] + [0, 0.35, 0.6][k], Math.PI * 0.5); }); else { bestIn(); for (const q of N.kids) hide(q); }
  if (i === 1){ O.cups.visible = O.shoes.visible = true; N.s = LEN[1]; N.k = 0; N.waitT = 0; for (const [id, name, lag, side] of CREW){ const a = along(N.s - lag, side); fig(id, name, a.x, a.z, a.yaw); } } else if (i !== 1) dropAll();
  if (i === 2){ wear(true); bystanders(CALLED); } if (i === 3) wear(false); for (const k of PLACES) openHide(k, false);
}
export function updateCount(dt, def, i){
  const O = shared.count, L = shared.seven && shared.seven.lamp; if (!def || def.id !== COUNT_ID || !O) return; N.on = true; if (N.i !== i){ N.i = i; if (!inHand()) place(i); }
  if (!N.light && (N.light = holdPoolLight(0xffc070, 0, 15))) N.light.position.set(L.at[0], L.at[1] + 0.55, L.at[2] - 0.9); if (N.light) N.light.intensity = 7 * (0.94 + 0.06 * Math.sin(G.gt * 8.7) * Math.sin(G.gt * 4.3));
  keepMask(); if (!(dt > 0)) return; const h = playerPos(), t = N.trail[N.trail.length - 1]; if (!t || Math.hypot(h.x - t[0], h.z - t[1]) > 0.42){ N.trail.push([h.x, h.z]); if (N.trail.length > 24) N.trail.shift(); }
  for (const q of N.kids) stepKid(q, dt, h); stepFolk(dt);
}

const spotKind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0, danger: false, focus: true }), ...o });
const pulse = (dt) => { if (N.mark) pulseMarker(N.mark, dt, G.gt); };
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand(id)) N.t = 1; }
const sceneOver = () => { if (N.st !== 'scene') return false; if (!inHand() && N.t > 0.4) N.st = 'over'; return true; };
const nearest = (list, at) => list.reduce((a, b) => far(at(b)) < far(at(a)) ? b : a);

/* ---------- the house put away ---------- */
export const HIDE_KIND = spotKind({
  begin(o, s){ s.on = true; N.st = 'hide'; N.t = 0; },
  update(o, s, dt){
    N.t += dt; pulse(dt); if (N.st === 'over') return true; const done = Object.values(N.hid), left = THREES.map((_, g) => g).filter(g => !done.includes(g));
    if (N.t > 1 && once('start', WORDS.start)){ const T = []; if (answer('tove') === 'back') T.push(WORDS.home.tove); if (answer('clerk') === 'dragged') T.push(WORDS.home.clerk); if (T.length) say(T, { now: false }); }
    if (N.st === 'hide' && N.taken < 0){
      if (!left.length){ setMark(null); if (N.kids.some(q => q.st !== 'hid') || commsBusy()) return false; if (once('away', WORDS.away)){ N.t = 0; return false; } return N.t > 0.6; }
      const g = nearest(left, (k) => THREES[k].at); setMark(THREES[g].at); setObjectiveHud({ title: HUD.hide, status: HUD.take + ' · ' + done.length * 3 + ' OF 9', frac: done.length / 3 });
      for (const k of left){ const [x, z] = THREES[k].at; offerWork({ id: 'three' + k, x, z, r: 2.1, kind: 'call', what: 'takethree' }); if (takeCall('three' + k)){ N.taken = k; N.trail = []; for (const q of three(k)) q.st = 'follow'; say(THREES[k].tell); setMark(null); } }
      return false;
    }
    const free = PLACES.filter(k => N.hid[k] == null), k = nearest(free, (q) => P.hides[q]), at = P.hides[k], close = far(at) < 4.5; setMark(at);
    setObjectiveHud({ title: close ? HIDES[k].name : HUD.put, status: close ? HIDES[k].what : free.map(q => HIDES[q].name).join(' · '), frac: done.length / 3 });
    for (const q of free) openHide(q, far(P.hides[q]) < 4.5);
    offerWork({ id: 'hide' + k, x: at[0], z: at[1], r: 2.0, kind: 'hold', what: 'hidethree', time: 0.8 });
    if (takeCall('hide' + k)){ const g = N.taken; N.taken = -1; putIn(g, k); say(THREES[g].best === k ? THREES[g].good : THREES[g].bad); setTimeout(() => { if (N.on && shared.count) openHide(k, false); }, 2600); setMark(null); }
    return false;
  },
});

/* ---------- the round ---------- */
export const ROUND_KIND = {
  cue: 'infiltrate', music: () => ({ urgency: 0.25 + 0.5 * N.seen, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'round'; N.t = 0; atEase(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (sceneOver()) return N.st === 'over'; if (inHand()) return false; pulse(dt); party(dt);
    if (!N.masked){ const w = N.blind > 0 ? 0 : watched(); N.seen = Math.max(0, Math.min(1, N.seen + (w ? w * PARTY.fill : -PARTY.fade) * dt)); if (N.seen >= 1) cover(); } else N.seen = 0;
    const T = troubles(), O = shared.count; for (const [k, at] of T){
      const what = k === 'cups' ? 'takecups' : k === 'shoes' ? 'takeshoes' : 'hushthem'; offerWork({ id: 'fix' + k, x: at[0], z: at[1], r: 2.0, kind: 'hold', what, time: 0.6 });
      if (!takeCall('fix' + k)) continue; N.slip[k] = 'done'; sfx(300, 0.2, 'triangle', 0.02, 170); if (O[k] && WORDS[k]){ O[k].visible = false; say(WORDS[k], { now: false }); } else { const g = N.hid[k]; hide(of(THREES[g].lead)); openHide(k, false); say(THREES[g].hush, { now: false }); }
    }
    const row = (title, status, at) => { setMark(at); setObjectiveHud({ kicker: 'THE COUNT', title, status, frac: N.masked ? null : N.seen, warn: N.seen > 0.5 }); };
    if (N.masked){ row(HUD.ring, 'YOU ARE SEVEN', P.ring); if (N.k === ROUND.length - 1 && N.waitT > 0.6 && far(P.ring) < 6.5 && !commsBusy()) staged('countcalled'); return false; }
    if (N.k >= AT.cloth && !T.length){ row(HUD.mask, HUD.walk, P.mask); offerWork({ id: 'mask', x: P.mask[0], z: P.mask[1], r: 1.9, kind: 'hold', what: 'hermask', time: 1.0 }); if (takeCall('mask')){ wear(true); SFX.uiHover(); say(WORDS.mask, { now: false }); } return false; }
    if (T.length) row(T[0][0] === 'cups' ? HUD.cups : T[0][0] === 'shoes' ? HUD.shoes : HUD.slip, HUD.ahead, T[0][1]); else row(HUD.walk, HUD.ahead, null);
    return false;
  },
};

/* ---------- nine names ---------- */
export const CALL_KIND = spotKind({
  begin(o, s){ s.on = true; N.st = 'call'; N.t = 0; N.called = []; bestIn(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (sceneOver()) return N.st === 'over'; pulse(dt); const left = PLACES.filter(k => !N.called.includes(k));
    if (left.length){
      setMark(P.hides[nearest(left, (k) => P.hides[k])]); setObjectiveHud({ title: HUD.call, status: N.kids.filter(q => q.st !== 'hid').length + ' OF 9', frac: N.called.length / 4 });
      for (const k of left){ const [x, z] = P.hides[k], g = N.hid[k]; offerWork({ id: 'call' + k, x, z, r: 2.4, kind: 'call', what: 'bynames' }); if (!takeCall('call' + k)) continue; N.called.push(k); openHide(k, true); setMark(null); say([CALLS.names[g], ...(g === 1 ? CALLS.gone : [CALLS.back[g]])]);
        three(g).filter(q => q.K.id !== 'rua').forEach((q, n) => { const [ox, oz] = OUT[k]; show(q, ox, oz + (n - 0.5) * 0.7, OUT[k][2]); q.yaw = null; q.cower = STILL; const s = Math.sign(ox); q.to = [ox - s * (1.5 + 0.8 * n), oz + (n - 1) * 1.1]; }); }
      return false;
    }
    if (!N.called.includes('rua')){ setMark(P.under); setObjectiveHud({ title: HUD.rua, status: '8 OF 9', frac: 0.85 }); offerWork({ id: 'callrua', x: P.under[0], z: P.under[1], r: 3.0, kind: 'call', what: 'bynames' });
      if (takeCall('callrua')){ N.called.push('rua'); setMark(null); N.t = 0; say(CALLS.rua); const q = of('rua'); show(q, 1.1, 30.95, Math.PI); q.cower = 0.7; q.yaw = null; } return false; }
    const q = of('rua'); if (N.t > 8) q.cower += (STILL - q.cower) * Math.min(1, dt * 2); setObjectiveHud({ title: HUD.call, status: '9 OF 9', frac: 1 }); if (N.t > 1 && !commsBusy() && player.grounded) staged('countafter'); return false;
  },
});

/* ---------- the scenes ---------- */
const eyesOn = (F, h = 1.95) => F && _p.set(F.g.position.x, F.g.position.y + h, F.g.position.z).clone(), TALL = { [VEXIS]: 2.55, [EXAMINER]: 2.0 };
sceneBook('countcalled', (_, S) => {
  const D = CALLED; bystanders(D); const e = fig('examiner', EXAMINER, D.at.x + D.examiner[0], D.at.z + D.examiner[1], D.examiner[2]); if (N.eye) N.eye.g.visible = N.eye.cone.visible = false; wear(true);
  return { D, A: D.at, act(){}, step(dt){ stepFolk(dt); keepMask(); if (!S.mine) return; const F = Object.values(N.who).find(f => f.name === S.speaker) || e; player.touch = { look: eyesOn(F, TALL[F.name]) }; }, end(){ player.touch = null; drop('examiner'); if (N.eye) N.eye.g.visible = false; } };
});
sceneBook('counttold', (_, S) => {
  const D = TOLD; bystanders(D); const e = fig('examiner', EXAMINER, D.at.x, D.at.z, 0); if (e){ if (e.target && e.target.saberHand) e.target.saberHand.visible = false; e.busy = true; e.after = () => { if (e.busy) kneel(e); }; }
  return { D, A: D.at, act(what){ if (what !== 'go') return; for (const [n, id] of ['auditor', 'examiner', 'g0', 'g1'].entries()){ const F = N.who[id]; if (!F) continue; F.busy = false; F.look = null; if (F.target) F.target.vis.position.y = 0; F.away = [D.go[0] + n * 0.7, D.go[1] + (n % 2 ? 0.8 : -0.8)]; } },
    step(dt){ stepFolk(dt); keepMask(); if (!S.mine) return; const F = Object.values(N.who).find(f => f.name === S.speaker) || N.who.auditor; if (F) player.touch = { look: eyesOn(F, F === e && e.busy ? 1.3 : TALL[F.name]) }; }, end(){ player.touch = null; dropAll(); wear(false); } };
});
sceneBook('countafter', (_, S) => {
  const D = { ...AFTER, beats: [...AFTER.open, ...(N.dead ? AFTER.paid : []), ...AFTER.close] }, A = D.at, at = (x, z) => inFrame(A, x, 0, z, new THREE.Vector3()); atEase();
  N.kids.forEach((q, k) => { const p = at(...D.kids[k]), v = at(...D.vexis.to); show(q, p.x, p.z, Math.atan2(v.x - p.x, v.z - p.z)); q.yaw = q.m.rotation.y; q.cower = STILL; }); const a = at(...D.vexis.from), b = at(...D.vexis.to), v = fig('vexis', VEXIS, a.x, a.z, A.yaw + Math.PI); if (v) v.away = [b.x, b.z];
  return { D, A, act(){}, step(dt){
      const h = playerPos(); stepFolk(dt); if (v && !v.walking){ v.away = null; v.g.rotation.y = turn(v.g.rotation.y, Math.atan2(h.x - v.g.position.x, h.z - v.g.position.z), dt * 5); v.look = V3(h.x, 1.9, h.z); }
      for (const q of N.kids){ const w = S.speaker === q.K.name ? h : v && v.g.position; if (w && S.shot !== 'lamp') q.yaw = Math.atan2(w.x - q.m.position.x, w.z - q.m.position.z); stepKid(q, dt, h); }
      if (!S.mine) return; const c = N.kids.find(q => q.K.name === S.speaker); player.touch = { look: S.shot === 'lamp' ? V3(LAMP[0], 1.6, LAMP[1] + 0.8) : c ? V3(c.m.position.x, 1.2, c.m.position.z) : eyesOn(v, 2.55) };
    }, end(){ player.touch = null; } };
});

export function clearCount(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand();
  dropComms(TAG); setMark(null); wear(false); dropAll(); for (const l of [N.light, N.glow]) if (l) releasePoolLight(l); for (const q of N.kids) scene.remove(q.m); N = FRESH(); player.touch = null;
}
export function skipCount(kind){
  if (!['counthide', 'countround', 'countcall'].includes(kind)) return false; if (SCENES.includes(inHand())) clearInHand();
  setMark(null); dropComms(TAG); if (kind === 'counthide'){ bestIn(); for (const q of N.kids) hide(q); } N.st = 'over'; return true;
}
export const countSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const countApi = { state: countState, spot: () => countSpot(), P, place, cover, line: LEN, putIn: (g, k) => { putIn(g, k); for (const q of three(g)) hide(q); } };   // tests (window.GAME.count)

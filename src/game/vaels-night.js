// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NIGHT VAEL CAME, played (data/vaels-night.js has the mission, the words and the lenses). The ground is the forge floor of the Jedi's
// Ember Academy, hangar and all (world/arenas/foundry.js, world/last-door.js). Three objectives of its own, and then a duel:
//   nightcells   three cells: whoever guards one, the child at the bars, and its lock
//   nightcrane   the crane across the lane, held up from the smoke while they lift it themselves. The thirty go under, then the Jedi
//   nightdoor    the hangar: 'vaelfell', a scene in your hands
//   (duel)       Vael wants the door (game/twists/thedoor.js); beaten, he is handed to 'vaelknees' (`yields`)

import * as THREE from 'three';
import { G, shared, player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { scene, camera } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { atEase } from '../player/holster.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { sparks } from '../fx/ink.js';
import { makeHaze } from '../fx/haze.js';
import { animateCivilian } from '../enemies/civilian.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { doorAt, lastDoor } from '../world/last-door.js';
import { solids } from '../state.js';
import { solidsChanged } from '../world/collision.js';
import { makeBeacon, pulseMarker, setObjectiveHud, hostilesAlive } from './objectives.js';
import { offerWork, takeCall, workHeld } from './handwork.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { kneel } from './kneeling.js';
import { craneMesh } from './twists/lift.js';
import { VNIGHT_ID, CELLS, HUD, WORDS, CRANE, GO, SLIT, FELL, KNEES } from '../data/vaels-night.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, send(){} };
export function bindVaelsNight(api){ API = { ...API, ...api }; }
const TAG = 'vnight', VEXIS = 'DARTH VEXIS', VAEL = 'MASTER VAEL', KNIGHT = 'A JEDI', SCENES = ['vaelfell', 'vaelknees'], KINDS = ['nightcells', 'nightcrane', 'nightdoor'];
const FRESH = () => ({ on: false, i: -1, st: '', t: 0, said: {}, cells: [], sent: {}, talked: {}, cut: {}, who: {}, crane: null, w: 0, y: CRANE.low, vy: 0, waves: 0, up: false, go: 0, kids: [], stopped: 0, mark: null, markAt: null, haze: null });
let N = FRESH();
export const vaelsNightState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); };
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], 0, API.color(), 1.3)) : null; }

/* ---------- the cells ---------- */
const FRONT = 1.15;   // (from the middle of a cell to its bars)
const doorOf = (C, out) => [C.at[0] + Math.sin(C.yaw) * out, C.at[1] + Math.cos(C.yaw) * out];
function buildCell(C){
  const g = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: 0x565c6a, roughness: 0.85, metalness: 0.15, emissive: 0x141822 }), steel = new THREE.MeshStandardMaterial({ color: 0x9aa2b0, roughness: 0.6, metalness: 0.25, emissive: 0x181c24 }), warn = new THREE.MeshStandardMaterial({ color: 0xc9a23a, roughness: 0.7 }), pale = new THREE.MeshBasicMaterial({ color: 0xcfe0f0 }), light = new THREE.MeshBasicMaterial({ color: 0xff4a30, toneMapped: false });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.userData.noBake = true; g.add(o); return o; };
  box(4.4, 0.2, 2.6, dark, 0, 0.1, 0); box(4.4, 0.24, 2.6, dark, 0, 2.72, 0); box(4.4, 2.6, 0.2, dark, 0, 1.4, -1.2); for (const s of [-1, 1]) box(0.24, 2.6, 2.6, dark, s * 2.08, 1.4, 0);
  for (let k = 0; k < 9; k++) if (k !== 4) box(0.09, 2.5, 0.09, steel, -1.72 + k * 0.43, 1.42, FRONT); box(4.0, 0.12, 0.14, steel, 0, 1.36, FRONT); box(0.62, 0.46, 0.24, dark, 0, 1.36, FRONT + 0.02); const lamp = box(0.2, 0.2, 0.1, light, 0, 1.36, FRONT + 0.16);
  box(4.44, 0.16, 0.1, warn, 0, 2.72, 1.3); box(4.44, 0.1, 0.1, warn, 0, 0.1, 1.3); box(3.2, 0.06, 0.2, pale, 0, 2.55, -0.9).castShadow = false; box(3.6, 0.36, 0.7, dark, 0, 0.38, -0.75);   // (a stripe, a strip of light and a bench)
  const kids = C.seeds.map((seed, k) => { const m = makeEvacuee('youngling', seed); m.userData.noBake = true; m.rotation.order = 'YXZ'; m.position.set([0.5, -0.8, 1.35][k], 0.2, [0.62, -0.1, -0.35][k]); g.add(m); return { m, anim: {}, cower: [0.12, 0.7, 0.9][k] }; });
  g.position.set(C.at[0], 0, C.at[1]); g.rotation.y = C.yaw; scene.add(g);
  const s = Math.abs(Math.sin(C.yaw)), c = Math.abs(Math.cos(C.yaw)), solid = { x: C.at[0], z: C.at[1], hx: 2.0 * c + 1.0 * s, hz: 2.0 * s + 1.0 * c, h: 2.8, box: true }; solids.push(solid); solidsChanged();
  return { C, g, lamp, light, kids, solid };
}
function dropCells(){ for (const q of N.cells){ scene.remove(q.g); const k = solids.indexOf(q.solid); if (k >= 0) solids.splice(k, 1); } if (N.cells.length) solidsChanged(); N.cells = []; }
function stepCells(dt){ const h = playerPos(), sp = commsSpeaker(); for (const q of N.cells) q.kids.forEach((c, k) => { if (k === 0){ const [x, z] = [h.x - q.C.at[0], h.z - q.C.at[1]]; if (Math.hypot(x, z) < 9) c.m.rotation.y = turn(c.m.rotation.y, Math.atan2(x, z) - q.C.yaw, dt * 5); c.m.userData.talk = sp === 'A VOICE IN THE CELL' && far(q.C.at) < 7; } animateCivilian(c.m, c.anim, dt, false, c.cower); }); }

/* ---------- whoever is about ---------- */
function fig(id, name, x, z, yaw, o){ let F = N.who[id]; if (!F){ F = makeFigure(name, x, z, yaw, { scene: true, ...o }); if (!F) return null; F.id = id; N.who[id] = F; } F.g.position.set(x, 0, z); F.g.rotation.y = yaw; F.walking = false; F.to = null; F.after = null; F.busy = false; F.g.visible = true; if (F.target) F.target.vis.position.y = 0; return F; }
const drop = (id) => { if (N.who[id]) dropFigure(N.who[id]); delete N.who[id]; };
const dropAll = () => { for (const id of Object.keys(N.who)) drop(id); };
function stepFolk(dt){
  const sp = commsSpeaker(); for (const F of Object.values(N.who)){ const g = F.g.position; F.talk = sp === F.name;
    if (F.to){ const dx = F.to[0] - g.x, dz = F.to[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, F.to[2] * dt); F.walking = d > 0.08; if (F.walking){ g.x += dx / d * v; g.z += dz / d * v; F.g.rotation.y = turn(F.g.rotation.y, Math.atan2(dx, dz), dt * 7); } else F.to = null; }
    stepFigure(F, dt); if (F.after) F.after(dt); }
}
const unlit = (F) => { const T = F && F.target; if (T && T.saberHand) T.saberHand.visible = false; };

/* ---------- where everything is, part by part ---------- */
function place(i){
  if (i === 0){ if (!N.cells.length) N.cells = CELLS.map(buildCell); } else dropCells();
  if (i === 1) buildCrane(); else dropCrane(); if (i !== 1) dropAll();
  doorAt(i < 2 ? lastDoor() ? 4.4 : 0 : i === 2 ? SLIT : 0);
}
export function updateVaelsNight(dt, def, i){
  if (!def || def.id !== VNIGHT_ID) return; N.on = true; if (N.i !== i){ N.i = i; if (!inHand()) place(i); }
  if (!(dt > 0)) return; stepCells(dt); stepFolk(dt); if (N.haze) N.haze.step(dt, camera); if (N.crane) stepCrane(dt);
}
const kind = (o) => ({ music: () => ({ urgency: 0.3 + 0.1 * Math.min(4, hostilesAlive()), danger: hostilesAlive() > 0, focus: true }), ...o });
const pulse = (dt) => { if (N.mark) pulseMarker(N.mark, dt, G.gt); };
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; atEase(); if (!playInHand(id)) N.t = 1; }
const sceneOver = () => { if (N.st !== 'scene') return false; if (!inHand() && N.t > 0.4) N.st = 'over'; return true; };

/* ---------- see to the locks ---------- */
export const CELLS_KIND = kind({
  cue: 'infiltrate',
  begin(o, s){ s.on = true; N.st = 'cells'; N.t = 0; },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; pulse(dt); if (N.t > 1) once('start', WORDS.start);
    const left = CELLS.filter(C => !N.cut[C.id]), n = CELLS.length - left.length;
    if (!left.length){ setMark(null); setObjectiveHud({ title: o.title, status: 'THREE LOCKS', frac: 1 }); if (once('come', WORDS.come, { now: false })) N.t = 0; return N.t > 1 && !commsBusy() && player.grounded; }
    const C = N.near = left.reduce((a, b) => far(b.at) < far(a.at) ? b : a), at = C.door || (C.door = doorOf(C, 2.3)); setMark(at);
    for (const q of left) if (!N.sent[q.id] && far(q.at) < 13){ N.sent[q.id] = true; const p = doorOf(q, 4.2); let k = 0; API.send(q.guards, () => ({ x: p[0] + (k++ - 1) * 2.0, z: p[1] + (k % 2) * 1.2 })); N.wait = G.gt; }
    const up = N.sent[C.id] && (hostilesAlive() + G.spawnQueue.length > 0 || G.gt - (N.wait || 0) < 0.6);
    setObjectiveHud({ title: up ? HUD.clear : N.talked[C.id] ? HUD.lock : HUD.talk, status: n + ' OF ' + CELLS.length, frac: n / CELLS.length }); if (up || !N.sent[C.id]) return false;
    if (!N.talked[C.id]){ offerWork({ id: 'bars' + C.id, x: at[0], z: at[1], r: 2.2, kind: 'call', what: 'throughbars' }); if (takeCall('bars' + C.id)){ N.talked[C.id] = true; say(C.talk); } return false; }
    offerWork({ id: 'lock' + C.id, x: at[0], z: at[1], r: 2.2, kind: 'hold', what: 'weakenlock', time: 1.6 });
    if (workHeld('lock' + C.id) && (N.spark = (N.spark || 0) - dt) <= 0){ N.spark = 0.09; const p = doorOf(C, FRONT + 0.2); sparks(V3(p[0], 1.36, p[1]), 0xff7a50, 3, 4, { life: 0.3, size: 0.2 }); sfx(300 + Math.random() * 90, 0.09, 'sawtooth', 0.02, 240); }
    if (takeCall('lock' + C.id)){ N.cut[C.id] = true; setMark(null); const q = N.cells.find(c => c.C === C); if (q) q.light.color.setHex(0xffb040); sfx(150, 0.3, 'square', 0.04, 90); if (n === 0) once('one', WORDS.one, { now: false }); }
    return false;
  },
});

/* ---------- the crane ---------- */
function buildCrane(){
  dropCrane(); const m = craneMesh(CRANE.long); m.position.set(CRANE.at[0], CRANE.low, CRANE.at[1]); m.traverse(o => { o.userData.noBake = true; }); scene.add(m); N.crane = m; N.w = 0; N.y = CRANE.low; N.up = false; N.go = 0; N.waves = 0; N.stopped = 0;
  N.solid = { x: CRANE.at[0], z: CRANE.at[1], hx: CRANE.long / 2, hz: 0.6, h: 1.6, box: true }; solids.push(N.solid); solidsChanged();
  N.kids = CRANE.kids.map(([x, z], k) => { const c = makeEvacuee('youngling', 11 + k * 3); c.userData.noBake = true; c.rotation.order = 'YXZ'; c.position.set(x, 0, z); scene.add(c); return { m: c, anim: {}, x, z }; });
  N.haze = makeHaze({ x: CRANE.spot[0] + 0.5, z: CRANE.spot[1] - 0.5, w: 8, h: 4, d: 6, n: 16, color: 0x2e2226, tint: 0x6a3020, op: 0.45 });
}
function dropCrane(){ if (N.crane) scene.remove(N.crane); N.crane = null; for (const q of N.kids) scene.remove(q.m); N.kids = []; if (N.haze) N.haze.dispose(); N.haze = null; freeLane(); }
function freeLane(){ const k = N.solid ? solids.indexOf(N.solid) : -1; if (k >= 0){ solids.splice(k, 1); solidsChanged(); } N.solid = null; }
function handsUp(m){ const u = m.userData; for (const a of [u.armL, u.armR]) if (a && a.rotation) a.rotation.x = -2.5; }
function stepCrane(dt){
  const C = CRANE, want = N.dropped ? C.low : N.up ? C.up : C.low + (C.up - C.low) * N.w; N.y += (want - N.y) * Math.min(1, dt * (N.dropped ? 9 : 4)); N.crane.position.y = N.y + (N.w > 0 && !N.up ? Math.sin(G.gt * 23) * 0.012 : 0); N.crane.rotation.z = Math.sin(G.gt * 1.7) * 0.012 * N.w;
  if (N.up) N.go += dt;
  N.kids.forEach((q, k) => { const p = q.m.position, on = N.up && N.go > 0.8 + k * 0.35, go = on && p.z < C.to; if (go){ p.z += C.walk * dt; p.x += (q.x * 0.8 - p.x) * dt; } q.m.visible = p.z < C.to; q.m.rotation.y = turn(q.m.rotation.y, 0, dt * 6); q.m.userData.talk = commsSpeaker() === 'ONE OF THE THIRTY' && k === 1; animateCivilian(q.m, q.anim, dt, go, on ? 0.05 : 0.0009); if (!on) handsUp(q.m); });
}
export const CRANE_KIND = kind({
  cue: 'battle',
  begin(o, s){ s.on = true; N.st = 'crane'; N.t = 0; N.dropped = false; N.thud = false; atEase(); },
  update(o, s, dt){
    const C = CRANE; N.t += dt; if (N.st === 'over') return true; pulse(dt); if (N.t > 0.8) once('crane', WORDS.crane); const near = far(C.spot) < C.r, up = hostilesAlive() + G.spawnQueue.length;
    if (!N.up){
      setMark(near ? null : C.spot); if (near) offerWork({ id: 'crane', x: C.spot[0], z: C.spot[1], r: C.r, kind: 'hold', what: 'holdcrane', time: 99, show: N.w, own: true }); const on = near && workHeld('crane');
      N.w = clamp(N.w + (on ? 1 / C.lift : -C.sink * (N.w > 0.02 ? 1 : 0)) * dt, 0, 1); player.touch = on ? { look: V3(C.at[0], 2.2, C.at[1]), at: V3(playerPos().x + 0.75, 2.2, playerPos().z + 0.42) } : null;
      if (on && (N.spark = (N.spark || 0) - dt) <= 0){ N.spark = 0.2; sfx(46 + Math.random() * 10, 0.25, 'sawtooth', 0.03, 38); G.shake = Math.max(G.shake, 0.04); }
      if (N.w > 0.08) once('hands', WORDS.hands, { now: false });
      if (N.waves < C.waves.length && N.w >= C.waves[N.waves].w){ let k = 0; API.send(C.waves[N.waves++].group, () => { const [x, z] = C.from[k++ % C.from.length]; return { x, z }; }); }
      setObjectiveHud({ title: near ? HUD.crane : HUD.hide, status: up ? HUD.cover : o.title, frac: N.w, warn: up > 0 });
      if (N.w >= 1){ N.up = true; N.go = 0; player.touch = null; freeLane(); setMark(null); atEase(); SFX.reward(1); say(WORDS.through); fig('knight', KNIGHT, C.after[0] * 0.7, C.at[1] - 7, 0, { empty: true }); fig('vael', VAEL, -0.5, C.at[1] - 9, 0); }
      return false;
    }
    setObjectiveHud({ title: HUD.under, status: o.title, frac: 1 }); const K = N.who.knight, V = N.who.vael;
    if (K && !K.to && N.go > C.after[0] && K.g.position.z < C.to - 1) K.to = [0.6, C.to, 3.4]; if (V && !N.stopped && !V.to && N.go > C.after[1]) V.to = [...C.stop, 2.4];
    if (V && !N.stopped && V.g.position.z > C.stop[1] - 0.2){ N.stopped = N.go; N.dropped = true; const [x, z] = C.spot; V.after = (d) => { if (!V.to) V.g.rotation.y = turn(V.g.rotation.y, Math.atan2(x - V.g.position.x, z - V.g.position.z), d * 4); }; }
    if (N.stopped && N.go > N.stopped + 0.35 && !N.thud){ N.thud = true; SFX.slam(V3(...[C.at[0], 0, C.at[1]])); G.shake = Math.max(G.shake, 0.5); }
    if (N.stopped && N.go > N.stopped + 1.3) once('vael', WORDS.vael, { now: false }); if (N.stopped && N.go > N.stopped + 4.6 && V && !V.to && V.g.position.z < C.to - 1){ V.after = null; V.to = [0.8, C.to, 3.0]; }
    for (const F of [K, V]) if (F && F.g.position.z > C.to - 0.3) F.g.visible = false;
    return !!(N.stopped && N.go > N.stopped + 6.4 && !up && !commsBusy());
  },
});

/* ---------- the hangar ---------- */
export const DOOR_KIND = kind({
  cue: 'calm', music: () => ({ urgency: 0.2, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'door'; N.t = 0; },
  update(o, s, dt){ N.t += dt; if (N.st === 'over') return true; if (sceneOver()) return N.st === 'over'; pulse(dt); if (N.t > 0.8) once('door', WORDS.door); setMark(GO.at); setObjectiveHud({ title: HUD.door, status: '', frac: null }); if (N.t > 1.2 && far(GO.at) < GO.r && player.grounded) staged('vaelfell'); return false; },
});

/* ---------- the scenes ---------- */
const eyesOn = (F, h) => F && V3(F.g.position.x, F.g.position.y + h, F.g.position.z);
const both = (D) => { const v = fig('vael', VAEL, D.at.x + D.vael[0], D.at.z + D.vael[1], D.vael[2]); return v; };
sceneBook('vaelfell', (_, S) => {
  const D = FELL, v = both(D), x = fig('vexis', VEXIS, D.at.x + D.vexis[0], D.at.z + D.vexis[1], D.vexis[2]); if (!v || !x) return null; unlit(v); let shut = false, y = SLIT, down = true; doorAt(SLIT); v.after = () => { if (down){ v.busy = true; kneel(v); v.target.rig.head.rotation.x = S.speaker === VAEL ? -0.2 : 0.1; } };
  return { D, A: D.at,
    act(what){ if (what === 'knock'){ SFX.heavy(V3(D.at.x, 1, D.at.z)); G.shake = Math.max(G.shake, 0.2); } if (what === 'shut') shut = true; if (what === 'go') x.to = [D.at.x + D.away[0], D.at.z + D.away[1], 2.2]; if (what === 'rise'){ down = false; v.busy = false; v.target.vis.position.y = 0; if (v.target.saberHand) v.target.saberHand.visible = true; } },
    step(dt){ stepFolk(dt); if (shut && y > 0){ y = Math.max(0, y - 1.4 * dt); doorAt(y); if (y === 0){ SFX.slam(V3(D.at.x, 0, D.at.z)); G.shake = Math.max(G.shake, 0.6); } } const h = playerPos(); x.look = S.speaker === VEXIS && S.shot === 'vexis' ? eyesOn(v, 1.3) : V3(h.x, 1.9, h.z); if (!down){ v.g.rotation.y = turn(v.g.rotation.y, Math.atan2(h.x - v.g.position.x, h.z - v.g.position.z), dt * 5); v.look = V3(h.x, 1.9, h.z); }
      if (S.mine) player.touch = { look: S.speaker === VEXIS ? eyesOn(x, 2.55) : eyesOn(v, down ? 1.35 : 2.05) }; },
    end(){ player.touch = null; doorAt(0); dropAll(); } };
});
sceneBook('vaelknees', (_, S) => {
  const D = { ...KNEES, beats: [...KNEES.open, ...(answer('daybook') === 'burned' ? KNEES.burned : KNEES.took), ...KNEES.close] }, v = both(D); if (!v) return null; unlit(v); doorAt(0); atEase(); let x = null; const h0 = { x: D.at.x + D.you[0], z: D.at.z + D.you[2] };
  v.after = () => { v.busy = true; kneel(v); v.target.rig.head.rotation.x = S.shot === 'feet' ? 0.35 : -0.22; };
  return { D, A: D.at, act(what){ if (what === 'come'){ x = fig('vexis', VEXIS, D.at.x + D.vexis.from[0], D.at.z + D.vexis.from[1], 0); if (x) x.to = [D.at.x + D.vexis.to[0], D.at.z + D.vexis.to[1], 2.6]; } },
    step(dt){ stepFolk(dt); if (x && !x.to){ x.g.rotation.y = turn(x.g.rotation.y, Math.atan2(h0.x - x.g.position.x, h0.z - x.g.position.z), dt * 4); x.look = S.shot === 'vexis' ? V3(h0.x, 1.9, h0.z) : eyesOn(v, 1.3); } if (S.mine) player.touch = { look: x && S.speaker === VEXIS ? eyesOn(x, 2.55) : eyesOn(v, 1.3) }; },
    end(){ player.touch = null; dropAll(); } };
});

export function clearVaelsNight(){ if (!N.on) return; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); dropCells(); dropCrane(); dropAll(); N = FRESH(); player.touch = null; }
export function skipVaelsNight(k){ if (!KINDS.includes(k)) return false; if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG); player.touch = null; N.st = 'over'; return true; }
export const vaelsNightSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const vaelsNightApi = { state: vaelsNightState, spot: vaelsNightSpot, place, doorOf };   // tests (window.GAME.vaelsNight)

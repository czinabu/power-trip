// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BLACK SHIPS, played (data/black-ships.js has the mission, the words and the lenses; the ground is world/arenas/recuts/ash-road.js by night).
//   shipsroad   'shipsmeet' at the river, then the three stones sunk (they were raised in chapter 3), and Sefa at the window about the lamp
//   shipsgate   the gate held: whoever gets to it cuts at it, the nine hold it from inside, and one of them calls where the next lot come from
//   shipsfall   the ship over the river. Pull while its light is off you; three more of them come out at each third; then 'shipsafter'

import * as THREE from 'three';
import { G, shared, player, enemies, solids } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { groundAt, solidsChanged } from '../world/collision.js';
import { craftMesh } from '../world/craft/index.js';
import { flame } from '../world/shapes.js';
import { holdPoolLight, releasePoolLight, flashLight } from '../fx/lights.js';
import { sparks } from '../fx/ink.js';
import { floater } from '../fx/floaters.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { animateCivilian } from '../enemies/civilian.js';
import { makeBeacon, pulseMarker, setObjectiveHud, hostilesAlive } from './objectives.js';
import { offerWork, takeCall, workHeld, workAny } from './handwork.js';
import { shareChapter, following } from './chapter-wire.js';
import { tell as tellAll, onTold } from './story-wire.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { nineChild, nineEyes, nineHands } from './the-nine.js';
import { hurtMe, foesIn, shoveMe, heroes } from './twists/kit.js';
import { ready, takeFoe, ours, giveFoe, faceTo, closeOn } from './twists/foehand.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { NINE } from '../data/the-nine.js';
import * as OWN from '../data/black-ships.js';
import * as KNIGHTS from '../data/knight-ships.js';
import { told, SIX } from '../data/knight-road.js';
import { hideSix } from './knight-road.js';

const { SHIPS_ID, HUD, HOLD, FALL } = OWN; let { WORDS, MEET, AFTER } = OWN;
// (the Knight's, when it is the Knight who holds it: data/knight-ships.js)
const tell = (def) => { ({ WORDS, MEET, AFTER } = told(OWN, KNIGHTS, def.id === KNIGHTS.KNIGHT_SHIPS)); };
let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, send(){} };
export function bindShips(api){ API = { ...API, ...api }; }
const TAG = 'ships', P = CUT_SPOTS.ash, VEXIS = 'DARTH VEXIS', TOVE = 'TOVE', CLERK = 'THE CLERK', SCENES = ['shipsmeet', 'shipsafter'], KINDS = ['shipsroad', 'shipsgate', 'shipsfall'], STILL = 0.0009, _p = new THREE.Vector3(), WHITE = 0xfff2d8, RED = 0xff4a2a;
const FRESH = () => ({ on: false, st: '', t: 0, i: -1, said: {}, kids: [], who: {}, mark: null, markAt: null, glow: null, door: null, shut: 1, gate: 1, cutters: [], wave: 0, called: false, gapT: 0, burst: 0, aid: '', ship: null, far: [], beam: null, disc: null, lamp: null, spot: { x: 0, z: -36, mode: 'seek', t: 0, len: 3, tx: 0, tz: -36, n: 0, shotT: 0, all: 0, log: [] }, pull: 0, stage: 0, allT: 0, held: false, down: 0, fires: [] });
let N = FRESH();
export const shipsState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const far = (at) => { const h = playerPos(); return Math.hypot(h.x - at[0], h.z - at[1]); }, turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const way = () => answer('bex') || 'carried', home = () => answer('tove') === 'back', clerk = () => answer('clerk') === 'dragged', floor = (x, z) => groundAt(x, z, 3);
function setMark(at){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], floor(at[0], at[1]), API.color(), 1.3)) : null; }

/* ---------- the nine ---------- */
const of = (id) => N.kids.find(q => q.K.id === id), INSIDE = [P.gate[0], P.gate[1] - 2.2];
const show = (q, x, z, yaw) => { q.m.visible = true; q.to = null; q.in = false; q.yaw = yaw; q.m.position.set(x, floor(x, z), z); q.m.rotation.set(0, yaw, 0); };
const go = (q, x, z, yaw) => { q.m.visible = true; q.to = [x, z]; q.yaw = yaw; q.in = false; };
const inside = (q, now) => { if (now){ q.m.visible = false; q.to = null; q.in = true; } else { go(q, INSIDE[0] + (q.n % 3 - 1) * 0.9, INSIDE[1] + 0.4, Math.PI); q.in = true; } };
function brood(){
  for (const q of N.kids) scene.remove(q.m);
  N.kids = NINE.map((K, n) => { const q = { K, n, m: nineChild(K), anim: {}, to: null, yaw: 0, cower: STILL, up: 0 }; scene.add(q.m); if (K.id === 'bex' && way() === 'taught') nineEyes(q.m); if (K.id === 'dov' && way() === 'carried') nineHands(q.m); return q; });
}
function stepKid(q, dt){
  const p = q.m.position; if (!q.m.visible) return; let face = q.yaw;
  if (q.to){ const dx = q.to[0] - p.x, dz = q.to[1] - p.z, d = Math.hypot(dx, dz), m = Math.min(d, 3.4 * dt); if (d > 0.05){ p.x += dx / d * m; p.z += dz / d * m; if (d > 0.3) face = Math.atan2(dx, dz); } else { q.to = null; if (q.in) q.m.visible = false; } }
  p.y += (floor(p.x, p.z) - p.y) * Math.min(1, dt * 14); q.m.rotation.y = turn(q.m.rotation.y, face, dt * 7); animateCivilian(q.m, q.anim, dt, false, q.cower); q.m.userData.talk = commsSpeaker() === q.K.name;
  if (q.up > 0){ const u = q.m.userData, k = q.up; for (const [a, s] of [[u.armL, -1], [u.armR, 1]]) if (a) a.rotation.set(-2.25 * k + Math.sin(G.gt * 11 + q.n) * 0.03 * k, 0, 0.18 * s * k); }   // (hands up, at the ship)
}
const EXTRA = { ona: [2.4, -13.2], ivo: [-3.3, -12.4], toma: [3.1, -12.5], wen: [0.6, -14] };
const atGate = (now) => { for (const q of N.kids){ const [x, z] = MEET.kids[q.K.id] || EXTRA[q.K.id]; (now ? show : go)(q, MEET.at.x + x, MEET.at.z + z, 0); } };

/* ---------- everybody else ---------- */
function fig(id, name, x, z, yaw){ const F = makeFigure(name, x, z, yaw, { scene: true, empty: true }); if (!F) return null; if (F.target && F.target.saberHand) F.target.saberHand.visible = false; F.g.position.y = floor(x, z); return N.who[id] = F; }
const dropAll = () => { for (const F of Object.values(N.who)) dropFigure(F); N.who = {}; }, dropWho = (id) => { if (N.who[id]) dropFigure(N.who[id]); delete N.who[id]; };
function stepFolk(dt){
  const sp = commsSpeaker(); for (const F of Object.values(N.who)){ const g = F.g.position; F.talk = sp === F.name;
    if (F.away){ const dx = F.away[0] - g.x, dz = F.away[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, 2.3 * dt); F.walking = d > 0.06; if (F.walking){ g.x += dx / d * v; g.z += dz / d * v; g.y = floor(g.x, g.z); F.g.rotation.y = turn(F.g.rotation.y, Math.atan2(dx, dz), dt * 6); } else F.away = null; }
    else if (F.face != null) F.g.rotation.y = turn(F.g.rotation.y, F.face, dt * 6); stepFigure(F, dt); }
}

/* ---------- the gate, the stones, and what is in the sky ---------- */
const keep = (m) => { m.traverse(o => { o.userData.noBake = o.userData.passThrough = true; }); return m; };
function sets(){
  if (N.door) return; const top = shared.ash.top, g = N.door = new THREE.Group(), slab = new THREE.MeshStandardMaterial({ color: 0x5a5470, roughness: 0.7, metalness: 0.35 }), rib = new THREE.MeshStandardMaterial({ color: 0x3e3a50, roughness: 0.6, metalness: 0.5 });
  N.leaves = [-1, 1].map(s => { const l = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 5.6, 0.24), slab); b.position.y = 2.8; l.add(b); for (const y of [0.9, 2.8, 4.7]){ const r = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.26, 0.34), rib); r.position.y = y; l.add(r); } l.userData.s = s; g.add(l); return l; });
  N.seam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.4, 0.36), new THREE.MeshBasicMaterial({ color: 0xffc070, toneMapped: false })); N.seam.position.y = 2.75; g.add(N.seam); g.position.set(P.gate[0], top, P.gate[1] - 2.2); scene.add(keep(g));
  // three of them, out over the rock; and the one that comes in
  for (const [x, y, z, s] of [[-34, 40, 24, 0.8], [30, 46, 40, 0.9], [-6, 34, 6, 0.66]]){ const m = keep(craftMesh('dropship', { color: 0x6a6478, color2: 0x34303e, glow: 0xff5a3a }, true)); m.position.set(x, y, z); m.rotation.y = Math.PI; m.scale.setScalar(s); m.visible = false; m.userData.home = [x, y, z]; scene.add(m); N.far.push(m); }
  const beam = N.beam = keep(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1, 1, 28, 1, true), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }))); beam.visible = false; beam.frustumCulled = false; scene.add(beam);
  const disc = N.disc = keep(new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: WHITE, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }))); disc.renderOrder = 3; disc.visible = false; scene.add(disc);
}
function dropSets(){ for (const m of [N.door, N.beam, N.disc]) if (m){ scene.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } for (const m of N.fires) scene.remove(m); N.fires = []; for (const m of N.far) scene.remove(m); N.far = []; N.door = N.beam = N.disc = null; }
function stones(up, only){ shared.ash.stones.forEach((s, k) => { if (only != null && k !== only) return; if (up && !s.up){ s.up = true; s.k = 1; s.g.position.y = 0; solids.push(...s.solids); solidsChanged(); } else if (!up && s.up){ s.up = false; for (const q of s.solids){ const i = solids.indexOf(q); if (i >= 0) solids.splice(i, 1); } solidsChanged(); } }); }
function lamp(){ const L = shared.ash.lamp; L.pane.visible = true; if (!N.glow && (N.glow = holdPoolLight(0xffc878, 0, 15))) N.glow.position.set(...L.at); }
function sky(dt){ const come = N.sky || 0; N.far.forEach((m, k) => { m.visible = come > 0; if (!m.visible || m === N.ship) return; const [x, y, z] = m.userData.home, q = Math.max(0, 1 - come * 0.5 + k * 0.12); const off = N.gone || 0; m.position.set(x + Math.sin(G.gt * 0.3 + k) * 1.2, y + q * 16 + off * off * 2.2 + Math.sin(G.gt * 0.5 + k * 2) * 0.6, z + q * q * 70 + off * off * 5); if (off > 9) m.visible = false; }); if (come) N.sky = Math.min(4, come + dt); if (N.crash) N.gone = (N.gone || 0) + dt; }   // (and the others think better of it)

/* ---------- every frame of the mission ---------- */
function place(i){
  brood(); sets(); dropAll(); lamp(); N.sky = i ? 4 : 0; N.shut = i ? 1 : 0; stones(i === 0); if (i === 0) atGate(true); else for (const q of N.kids) inside(q, true); if (i === 2) hail();
}
const share = shareChapter('ships', { N: () => N, keys: ['st', 'shut', 'gate', 'pull', 'stage', 'held', 'sawing'], fig: (id, name, x, z, yaw) => fig(id, name, x, z, yaw), drop: dropWho,
  out: () => [N.sky || 0, shared.ash.stones.map(q => q.up ? 1 : 0), N.down ? 1 : 0, N.spot.x, N.spot.z, N.spot.mode, N.spot.log, N.disc && N.disc.visible ? 1 : 0],
  into([sky, up, down, x, z, mode, log, on], _, first){
    const S = N.spot; if (sky > (N.sky || 0)) N.sky = Math.max(0.01, sky); up.forEach((u, k) => { if (!!u !== shared.ash.stones[k].up) stones(!!u, k); }); if (down && !N.down) N.down = 0.01;
    if (first || !S.seen && S.seen !== 0){ S.x = x; S.z = z; } S.tx = x; S.tz = z; S.mode = mode; S.on = !!on; for (const [n, sx, sz] of log) if (n > (S.seen || 0)){ if (!first && N.ship) shot(sx, sz); S.seen = n; } if (S.seen == null) S.seen = 0; } });
// a guest's screen: the ship, its light and the pull on it, as the host has them
function guestShips(dt){
  if (N.i !== 2) return; if (!N.ship) hail(); hover(dt); const S = N.spot, k = Math.min(1, dt * 8); S.x += (S.tx - S.x) * k; S.z += (S.tz - S.z) * k;
  if (N.down){ dark(); player.touch = null; handsDown(dt); return; } if (S.on) lightAt(S.mode === 'see' || S.mode === 'fire', N.stage >= 3); else dark(); handsUp(dt); strain(dt);
}
export function updateShips(dt, def, i){
  if (!def || (def.tells || def.id) !== SHIPS_ID || !shared.ash) return; if (!N.on){ N.on = true; tell(def); } if (N.i !== i){ const was = N.i; N.i = i; if (was < 0 || i !== was + 1) place(i); }
  if (N.glow) N.glow.intensity = 9 * (0.94 + 0.06 * Math.sin(G.gt * 8.7) * Math.sin(G.gt * 4.3));
  for (const s of shared.ash.stones) if (!s.up && s.g.position.y > -1.6) s.g.position.y = Math.max(-1.6, s.g.position.y - dt * 1.5);
  if (!(dt > 0)) return; share(dt, def, i); if (following() && inHand() !== 'shipsmeet') guestShips(inHand() ? 0 : dt); for (const q of N.kids) stepKid(q, dt); stepFolk(dt); sky(dt);
  const open = N.st === 'scene' && N.i === 2 || N.kids.some(q => q.m.visible) ? 1 : 0; N.shut += ((open ? 0 : 1) - N.shut) * Math.min(1, dt * 3); for (const l of N.leaves){ l.position.x = l.userData.s * (1.12 + 2.2 * (1 - N.shut)); l.position.z = Math.sin(G.gt * 47) * 0.02 * (N.sawing = following() ? N.sawing || 0 : N.cutters.filter(c => c.at).length); }
  const bad = N.i === 1 && N.gate < 1; N.seam.visible = N.shut > 0.96; N.seam.scale.x = 1 + (1 - N.gate) * 4; N.seam.material.color.setHex(N.gate < 0.4 ? RED : bad ? 0xff9a4a : 0xffc070);
}
const kind = (o) => ({ music: () => ({ urgency: 0.2, danger: false, focus: true }), ...o });
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand(id)) N.t = 1; }

/* ---------- the road ---------- */
const BANK = [0, -34.2], WINDOW = [-4.3, -48.4];
export const ROADSIDE_KIND = kind({
  cue: 'infiltrate',
  begin(o, s){ s.on = true; N.st = 'out'; N.t = 0; },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; if (N.mark) pulseMarker(N.mark, dt, G.gt);
    if (N.st === 'out'){ if (N.t > 0.6) once('start', WORDS.start); setMark(BANK); setObjectiveHud({ title: HUD.out, status: '', frac: null }); if (far(BANK) < 2.6 && N.t > 1.2 && player.grounded) staged('shipsmeet'); return false; }
    if (N.st === 'scene'){ if (N.t > 0.4){ N.st = 'sink'; N.k = 0; N.t = 0; } return false; }
    if (N.st === 'sink'){
      const k = N.k, at = [0, -33.6]; setMark(at); setObjectiveHud({ title: HUD.stones, status: k + ' OF 3', frac: k / 3 }); offerWork({ id: 'sink' + k, x: at[0], z: at[1], r: 3, kind: 'hold', what: 'sinkstone', time: 1.0 });
      if (takeCall('sink' + k)){ const j = 2 - k, q = shared.ash.stones[j], w = WORDS.sink[k]; stones(false, j); G.shake = Math.max(G.shake, 0.3); SFX.heavy(V3(q.x, 0, q.z)); sfx(60, 1.0, 'sine', 0.08, 30); for (let n = 0; n < 4; n++) sparks(V3(q.x + (Math.random() - 0.5) * 4, 0.4, q.z + (Math.random() - 0.5) * 3), 0xff8a30, 5, 5, { life: 0.8, size: 0.2 }); say(w[way()] || w); if (++N.k === 3){ N.st = 'lamp'; N.t = 0; } }
      return false;
    }
    if (commsBusy() && !N.said.lamp) return false; setMark(WINDOW); setObjectiveHud({ title: N.said.lamp ? HUD.back : HUD.lamp, status: '', frac: null });
    if (!N.said.lamp){ const q = of('sefa'); if (!q.to) go(q, WINDOW[0] + 0.6, WINDOW[1] - 1.2, 0.2); if (far(WINDOW) < 3.4 && once('lamp', WORDS.lamp)) N.t = 0; return false; }
    if (N.t < 0.6 || commsBusy()) return false; if (once('hold', WORDS.hold)){ N.t = 0; for (const c of N.kids) inside(c); return false; }
    if (N.t > 1.2 && !N.kids.some(c => c.m.visible)){ setMark(null); return true; } return false;
  },
});

/* ---------- the gate ---------- */
const tended = () => { if (player.hp > 0 && !player.downed) player.hp = Math.min(100, player.hp + 45); };   // (whoever is at the gate has their hands seen to)
onTold('ships:aid', () => { if (N.on) tended(); });
const GATE = HOLD.gate, near = (e) => Math.hypot(e.group.position.x - GATE[0], e.group.position.z - GATE[1]);
// two at a time leave you and go for it. A blow takes one off it, and then it wants you
function cutters(dt){
  N.cutters = N.cutters.filter(c => { if (c.e.dead) return false; if (ours(c.e)) return true; giveFoe(c.e, 0.1); return false; });
  if (N.cutters.length < 2 && N.t > 4){ const e = enemies.find(q => ready(q) && !q.t.ranged && !q.t.fly && !q.leftGate && !N.cutters.some(c => c.e === q)); if (e && Math.random() < dt * 0.9){ takeFoe(e); e.leftGate = true; N.cutters.push({ e, at: false, hp: e.hp, side: N.cutters.some(c => c.side > 0) ? -1 : 1 }); } }
  let on = 0; for (const c of N.cutters){ const e = c.e, p = e.group.position, x = GATE[0] + c.side * 1.1, z = P.gate[1] + 0.2; if (e.hp < c.hp - 0.5){ giveFoe(e, 0.2); continue; }
    c.at = Math.hypot(p.x - x, p.z - z) < 0.7; if (!c.at){ faceTo(e, x, z, dt); closeOn(e, x, z, 0.3, 4.4, dt); p.y = floor(p.x, p.z); } else { on++; faceTo(e, x, z - 3, dt); const a = e.group.userData.weaponArm; if (a) a.rotation.x = -1.1 + Math.sin(G.gt * 9 + c.side) * 0.5; if (Math.random() < dt * 9) sparks(V3(x * 0.6, p.y + 1.3 + Math.random() * 0.6, P.gate[1] - 1.9), 0xffb060, 4, 5, { life: 0.4, size: 0.16 }); } }
  return on;
}
function burst(){
  N.gate = HOLD.burst.back; N.burst++; const b = V3(GATE[0], shared.ash.top + 1.4, P.gate[1] - 1.4); flashLight(0xb8c8ff, 16, 20, b, 0.5); G.shake = Math.max(G.shake, 0.55); SFX.heavy(b); sfx(90, 0.9, 'sine', 0.1, 40); for (const c of N.cutters) giveFoe(c.e, 0.1); N.cutters = [];
  foesIn(GATE[0], P.gate[1], HOLD.burst.r, (e) => { const p = e.group.position; e.vel.set((p.x - GATE[0]) * 1.2, 5, 11); if (!e.t.fly){ e.state = 'knockdown'; e.st = 1.8; } }); if (N.burst === 1) say(WORDS.burst);
}
export const GATEHOLD_KIND = kind({
  cue: 'battle', music: () => ({ urgency: 0.4 + 0.1 * N.wave, danger: true, focus: false }),
  begin(o, s){ s.on = true; N.st = 'hold'; N.t = 0; N.wave = 0; N.gate = 1; N.gapT = HOLD.first; N.called = false; N.aid = ''; setMark(null); for (const q of N.kids) if (!q.in) inside(q); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; const W = HOLD.waves, up = hostilesAlive() + G.spawnQueue.length, on = cutters(dt);
    N.gate = Math.max(0, Math.min(1, N.gate + (on ? -HOLD.cut * on : HOLD.mend) * dt)); if (on && N.gate < 0.7) once('cut', WORDS.cut); if (N.gate <= 0) burst(); if (home() && N.wave === 2 && up && !commsBusy()) once('tove', WORDS.tove);
    if (N.aid === 'ask' && !up){ const at = [GATE[0], GATE[1] + 0.6], q = of('dov'); if (!q.m.visible) show(q, INSIDE[0], INSIDE[1] + 0.6, 0), go(q, at[0] + 0.5, at[1] - 1.1, 0); setMark(at); pulseMarker(N.mark, dt, G.gt); setObjectiveHud({ title: HUD.hands, status: '', frac: null }); offerWork({ id: 'dovaid', x: at[0], z: at[1], r: 2.4, kind: 'call', what: 'holdstill' }); N.aidT = (N.aidT || 0) + dt;
      if (takeCall('dovaid')){ tended(); tellAll('ships:aid', 1); say(WORDS.aid[way()]); sfx(520, 0.3, 'sine', 0.04, 780); N.aidT = 99; } if (N.aidT > 14){ N.aid = 'done'; setMark(null); inside(q); N.gapT = 3; } return false; }
    N.gapT -= dt; setObjectiveHud({ title: HUD.gate, status: on ? HUD.cut : up ? HUD.held : HUD.next, frac: N.gate, warn: on > 0 });
    if (N.wave >= W.length){ if (up || N.gapT > -1) return false; if (once('over', WORDS.over)){ N.t = 0; return false; } return N.t > 1 && !commsBusy() && player.grounded; }
    if (up > HOLD.left || N.gapT > 0) return false; const w = W[N.wave]; if (!N.called){ N.called = true; N.gapT = HOLD.lead; say([w.call, ...(w.more || [])]); return false; }
    for (const from of ['rocks', 'river', 'rope']) if (w[from]){ let n = 0; const at = HOLD.from[from]; API.send(w[from], () => { const [x, z] = at[n++ % at.length]; return { x: x + (Math.random() - 0.5), z: z + (Math.random() - 0.5) }; }); }
    if (w.aid) N.aid = 'ask'; N.wave++; N.called = false; N.gapT = HOLD.gap; return false;
  },
});

/* ---------- the ship ---------- */
function hail(){ N.ship = N.far[2]; N.ship.userData.from = N.ship.position.clone(); N.ship.rotation.y = Math.PI / 2; N.come = 0; }
const WRECK = { z: -22.6 };
// what burns along her: tongues of every size close together, never a row of the same one
let burn = null;   // (made once, and put away between goes)
function fires(){
  const M = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
  if (!burn){ const out = M(0xff7a24), inn = M(0xffc46a); burn = Array.from({ length: 15 }, (_, k) => {
    const a = k * 2.399, h = 1 + 2.1 * Math.abs(Math.sin(k * 1.9)) * (1 - Math.abs(k - 6) / 12), x = -9.5 + k * 1.42 + Math.sin(a) * 0.7, q = new THREE.Group();
    q.add(new THREE.Mesh(flame(h * 0.3, h, k + 1).translate(0, h / 2, 0), out), new THREE.Mesh(flame(h * 0.17, h * 0.6, k + 30).translate(0, h * 0.3, 0), inn)); q.position.set(x, 0.5 + 0.7 * Math.exp(-((x - 1) ** 2) / 30), WRECK.z - 3.6 + Math.cos(a) * 1.1); return keep(q); }); }
  for (const q of burn){ scene.add(q); N.fires.push(q); }
}
const heightNow = () => FALL.at[1] - (FALL.at[1] - FALL.low) * N.pull;
function hover(dt){
  N.fires.forEach((q, k) => { const t = G.gt * 7 + k * 1.7; q.scale.set(1 + 0.12 * Math.sin(t * 1.3), 0.85 + 0.22 * Math.sin(t) * Math.sin(t * 0.37 + k), 1); q.rotation.set(0.07 * Math.sin(t * 0.6), t * 0.1, 0.09 * Math.sin(t * 0.8)); });
  const m = N.ship; if (!m) return; N.come = Math.min(1, N.come + dt * 0.4); const k = N.come * N.come * (3 - 2 * N.come), [x, , z] = FALL.at, sway = Math.sin(G.gt * 0.45) * FALL.sway * (1 - N.pull * 0.7);
  if (N.down){ N.down += dt; const f = N.down; m.position.y = Math.max(0.2, m.position.y - f * 11 * dt); m.position.z += (WRECK.z - m.position.z) * dt * 1.6; m.rotation.z += (0.22 - m.rotation.z) * dt * 1.6; m.rotation.x += (0.16 - m.rotation.x) * dt; if (m.position.y < 1.4 && !N.crash){ N.crash = 0.01; G.shake = 1; flashLight(0xff8a40, 40, 60, V3(x, 6, z), 1.4); SFX.heavy(V3(x, 1, z)); sfx(44, 2.4, 'sawtooth', 0.12, 22); for (let n = 0; n < 16; n++) sparks(V3(x + (n - 8) * 2.4, 1, WRECK.z + (Math.random() - 0.5) * 8), 0xff8a30, 12, 14, { life: 1.6, size: 0.35 }); if (N.blaze = holdPoolLight(0xff8038, 0, 30)) N.blaze.position.set(x - 2, 5, WRECK.z - 7); fires(); } if (N.blaze) N.blaze.intensity = 26 * (0.85 + 0.15 * Math.sin(G.gt * 13) * Math.sin(G.gt * 5.1)); if (N.crash && Math.random() < dt * 14) sparks(V3(x + (Math.random() - 0.5) * 22, 1 + Math.random() * 5, WRECK.z - 2), Math.random() < 0.5 ? 0xff8a30 : 0x584a5e, 3, 4, { life: 1.4, size: 0.3 }); return; }
  const F = m.userData.from; m.position.set(F.x + (x + sway - F.x) * k, F.y + (heightNow() - F.y) * k, F.z + (z - F.z) * k); const shake = N.held ? 0.03 + 0.05 * N.pull : 0.01; m.rotation.z = Math.sin(G.gt * 1.1) * 0.03 + Math.sin(G.gt * 23) * shake * 0.4 + N.pull * 0.12; m.rotation.x = -N.pull * 0.1 + Math.sin(G.gt * 19) * shake * 0.3;
}
// one shot of its guns. Each screen judges its own hero by it
function shot(x, z){
  const L = FALL.light, h = playerPos(), y = floor(x, z), from = N.ship.position; for (let k = 0; k < 7; k++) sparks(V3(from.x + (x - from.x) * k / 7, from.y + (y - from.y) * k / 7, from.z + (z - from.z) * k / 7), RED, 1, 1, { life: 0.12, size: 0.5 }); sparks(V3(x, y + 0.2, z), 0xffa050, 9, 8, { life: 0.5, size: 0.22 }); SFX.heavy(V3(x, y, z)); flashLight(RED, 9, 9, V3(x, y + 1, z), 0.12); G.shake = Math.max(G.shake, 0.18); if (Math.hypot(h.x - x, h.z - z) < L.hurtR && h.y < y + 1.6){ hurtMe(L.dmg, x, z); shoveMe(3, x, z, 1.5); }
}
// its light: it wanders the yard, finds you, looks at you for a breath, and fires where you were. Then it has to find you again
function search(dt){
  const S = N.spot, L = FALL.light, H = heroes().map(q => q.pos), h = H.length ? H.reduce((a, b) => Math.hypot(b.x - S.x, b.z - S.z) < Math.hypot(a.x - S.x, a.z - S.z) ? b : a) : playerPos(), hot = S.mode === 'see' || S.mode === 'fire'; S.t += dt;
  const all = N.stage >= 3; if (all){ S.tx = FALL.spot[0]; S.tz = FALL.spot[1] - 1.6; } else if (S.mode === 'seek'){ if (S.t > S.len){ S.tx = h.x; S.tz = h.z; } if (S.t > S.len && Math.hypot(S.x - h.x, S.z - h.z) < L.r * 0.7){ S.mode = 'see'; S.t = 0; once('seen', WORDS.seen); sfx(740, 0.3, 'square', 0.03, 740); } }
  if (S.mode === 'see'){ if (Math.hypot(S.x - h.x, S.z - h.z) > L.r + 1.2) { S.mode = 'blind'; S.t = 0; } else if (S.t > L.see){ S.mode = 'fire'; S.t = 0; S.n = 0; S.shotT = 0; S.at = [S.x, S.z]; } }
  if (S.mode === 'fire'){ S.shotT -= dt; if (S.shotT <= 0 && S.n < L.burst){ S.n++; S.shotT = L.every; const x = S.at[0] + (Math.random() - 0.5) * 2.4, z = S.at[1] + (Math.random() - 0.5) * 2.4; S.log = [...S.log.slice(-5), [++S.all, x, z]]; shot(x, z); } if (S.n >= L.burst && S.shotT <= -0.2){ S.mode = 'blind'; S.t = 0; } }
  if (S.mode === 'blind' && S.t > 0.1){ if (!S.away){ const a = Math.random() * Math.PI * 2; S.away = true; S.tx = FALL.spot[0] + Math.sin(a) * 11; S.tz = Math.min(-35, FALL.spot[1] + Math.cos(a) * 5); } if (S.t > L.blind){ S.away = false; S.mode = 'seek'; S.t = 0; S.len = L.seek[0] + Math.random() * (L.seek[1] - L.seek[0]); S.tx = h.x + (Math.random() - 0.5) * 9; S.tz = h.z + (Math.random() - 0.5) * 5; } }
  const v = (S.mode === 'fire' ? 0 : S.mode === 'see' ? 0.55 : S.mode === 'blind' ? 2 : 1) * L.speed * dt, dx = S.tx - S.x, dz = S.tz - S.z, d = Math.hypot(dx, dz); if (S.mode === 'see'){ S.tx = h.x; S.tz = h.z; } if (d > 0.01){ const m = Math.min(d, v); S.x += dx / d * m; S.z += dz / d * m; }
  lightAt(hot, all);
}
function lightAt(hot, all){
  const S = N.spot, L = FALL.light;
  const from = N.ship.position, y = floor(S.x, S.z) + 0.08, up = _p.set(from.x - S.x, from.y - y, from.z - S.z), len = up.length(), r = all ? L.r * 2 : L.r; N.disc.visible = N.beam.visible = true; N.disc.position.set(S.x, y, S.z); N.disc.scale.setScalar(r); N.beam.position.set(S.x + up.x / 2, y + up.y / 2, S.z + up.z / 2); N.beam.scale.set(r, len, r); N.beam.quaternion.setFromUnitVectors(UP, up.normalize());
  const c = hot || all ? 0xff6a4a : WHITE; N.disc.material.color.setHex(c); N.beam.material.color.setHex(c); if (!N.lamp) N.lamp = holdPoolLight(WHITE, 0, 14); if (N.lamp){ N.lamp.position.set(S.x, y + 4, S.z); N.lamp.intensity = 14; N.lamp.color.setHex(c); }
}
const UP = new THREE.Vector3(0, 1, 0);
const dark = () => { if (N.disc) N.disc.visible = N.beam.visible = false; if (N.lamp) releasePoolLight(N.lamp); N.lamp = null; };
function come(k){ const ids = FALL.out[k]; if (!ids) return; ids.forEach((id, n) => { const q = of(id), at = FALL.stand[k * 3 + n]; show(q, INSIDE[0] + (n - 1) * 0.9, INSIDE[1] + 0.8, 0); go(q, at[0], at[1], 0); q.hands = true; }); say(WORDS.out[k]); }
const handsUp = (dt) => { for (const q of N.kids) if (q.hands && !q.to){ q.up = Math.max(0, Math.min(1, q.up + dt * 2)); q.yaw = Math.atan2(N.ship.position.x - q.m.position.x, N.ship.position.z - q.m.position.z); } }, handsDown = (dt) => { for (const q of N.kids) if (q.up) q.up = Math.max(0, q.up - dt * 0.7); };
function strain(dt){
  player.touch = workHeld('pullship') ? { at: V3(0, playerPos().y + 2.5, playerPos().z + 0.6), look: N.ship.position, lean: -0.1, elbow: 0.5 } : null;
  if (N.held){ G.shake = Math.max(G.shake, 0.05 + 0.08 * N.pull); if (Math.random() < dt * 8) sparks(V3(N.ship.position.x + (Math.random() - 0.5) * 22, N.ship.position.y - 2, N.ship.position.z + (Math.random() - 0.5) * 6), 0xff9a50, 3, 4, { life: 0.9, size: 0.25 }); if ((N.hum = (N.hum || 0) - dt) <= 0){ N.hum = 0.5; sfx(50 + N.pull * 30, 0.6, 'sine', 0.05, 44); } }
}
export const FALL_KIND = kind({
  cue: 'battle', music: () => ({ urgency: 0.55 + 0.4 * N.pull, danger: true, focus: false }),
  begin(o, s){ s.on = true; N.st = 'ship'; N.t = 0; N.pull = 0; N.stage = 0; N.allT = 0; if (!N.ship) hail(); say(WORDS.ship); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; hover(dt); if (inHand()) return false; if (N.st === 'scene'){ if (N.t > 0.4) N.st = 'over'; return false; }
    if (N.down){ dark(); setObjectiveHud(null); player.touch = null; handsDown(dt); if (N.down > 4.6 && player.grounded) staged('shipsafter'); return false; }
    if (N.come < 0.95 || N.t < 3){ setObjectiveHud({ title: o.title, status: '', frac: 0 }); setMark(FALL.spot); return false; } search(dt); if (N.mark) pulseMarker(N.mark, dt, G.gt);
    const all = N.stage >= 3, hot = N.spot.mode === 'see' || N.spot.mode === 'fire'; setMark(FALL.spot); offerWork({ id: 'pullship', x: FALL.spot[0], z: FALL.spot[1], r: FALL.r, kind: 'hold', what: 'pullship', time: 999 }); const held = N.held = workAny('pullship');
    handsUp(dt);
    strain(dt);
    if (all){ N.allT = Math.max(0, Math.min(FALL.all, N.allT + (held ? dt : -dt * 0.5))); setObjectiveHud({ title: HUD.pull, status: HUD.all, frac: 0.75 + 0.25 * N.allT / FALL.all, warn: !held }); N.pull = 0.75 + 0.25 * N.allT / FALL.all; if (N.allT >= FALL.all){ N.down = 0.01; setMark(null); } return false; }
    N.pull = Math.max(N.stage * 0.25, Math.min(1, N.pull + (held ? FALL.pull * (1 + 0.35 * N.stage) : -FALL.sag) * dt)); setObjectiveHud({ title: HUD.pull, status: hot ? HUD.light : HUD.dark, frac: N.pull, warn: hot });
    if (N.pull >= (N.stage + 1) * 0.25){ come(N.stage); N.stage++; }
    return false;
  },
});

/* ---------- the scenes ---------- */
const inD = (D, [x, z, yaw = 0]) => { const a = inFrame(D.at, x, 0, z, _p); return [a.x, a.z, D.at.yaw + yaw]; }, SHIP_AT = V3(0, 34, 6);
const lookAll = (at) => { for (const q of N.kids) if (!q.to) q.yaw = Math.atan2(at.x - q.m.position.x, at.z - q.m.position.z); };
// (Six is beside the Knight all night, and has a place of their own in each scene)
const six = (D) => { if (!D.six) return; hideSix(true); fig('six', SIX, ...inD(D, D.six)); }, sixOut = () => { if (N.who.six){ dropFigure(N.who.six); delete N.who.six; } hideSix(false); };
sceneBook('shipsmeet', (_, S) => (six(MEET), { D: MEET, A: MEET.at, act(what){ if (what === 'come'){ N.sky = N.sky || 0.01; sfx(48, 3, 'sawtooth', 0.05, 60); } }, step(){ lookAll(SHIP_AT); if (N.who.six) N.who.six.look = SHIP_AT; if (S.mine) player.touch = { look: SHIP_AT }; }, end(){ player.touch = null; sixOut(); N.sky = Math.max(N.sky || 0, 3); } }));
sceneBook('shipsafter', (_, S) => {
  const D = { ...AFTER, beats: [...AFTER.open, ...AFTER.bex[way()], ...(clerk() ? AFTER.clerk : []), ...AFTER.close] }; let v = null; dark();
  FALL.out.flat().forEach((id, n) => { const q = of(id), [x, z] = inD(D, D.kids[n]); q.hands = false; q.up = 0; q.cower = STILL; show(q, x, z, 0); }); six(D); if (home()) fig('tove', TOVE, ...inD(D, D.toveAt)); if (clerk()) fig('clerk', CLERK, ...inD(D, D.clerkAt));
  const river = V3(P.stones[1][0], 2, P.stones[1][1]);
  return { D, A: D.at, act(what){ if (what === 'come' && !v){ v = fig('vexis', VEXIS, ...inD(D, [...D.vexis.from, -Math.PI / 2])); if (v){ const [x, z] = inD(D, D.vexis.to); v.away = [x, z]; } } },
    step(){ const h = playerPos(), sp = N.kids.find(q => q.K.name === S.speaker), at = v ? v.g.position : S.shot === 'you' ? h : river; lookAll(S.shot === 'wide' ? river : at); for (const F of Object.values(N.who)) if (!F.away) F.look = F === v ? V3(h.x, 1.6, h.z) : V3(at.x, 1.9, at.z); if (v && !v.away) v.face = Math.atan2(h.x - v.g.position.x, h.z - v.g.position.z);
      if (S.mine) player.touch = { look: sp ? V3(sp.m.position.x, 1.15, sp.m.position.z) : S.shot === 'lamp' ? V3(...shared.ash.lamp.at) : v && S.shot !== 'river' ? V3(v.g.position.x, 2.5, v.g.position.z) : river }; },
    end(){ player.touch = null; dropAll(); hideSix(false); } };
});

export function clearShips(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); dropAll(); dark(); dropSets(); if (N.glow) releasePoolLight(N.glow); if (N.blaze) releasePoolLight(N.blaze); for (const q of N.kids) scene.remove(q.m); N = FRESH(); player.touch = null;
}
export function skipShips(k){ if (!KINDS.includes(k)) return false; if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG); dark(); for (const c of N.cutters) giveFoe(c.e, 0.1); N.cutters = []; if (k === 'shipsroad'){ stones(false); N.sky = 4; for (const q of N.kids) inside(q, true); } player.touch = null; N.st = 'over'; return true; }
export const shipsSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const shipsApi = { words: () => ({ WORDS, MEET, AFTER }), state: shipsState, spot: shipsSpot, home, clerk, place };   // tests (window.GAME.ships)

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ASH ROAD, played (data/ash-road.js has the mission, the numbers and the words; the place is world/arenas/recuts/ash-road.js, and
// hands over its stones and its window as shared.ash). Three objectives of its own:
//   ashroad   the nine behind you, in pairs, along the road. Where the ash comes down they can only follow a lit blade
//   ashriver  three stones to raise, eight of them over, and one who has stopped: a scene in your hands (game/in-hand.js), 'ashbex',
//             with the chapter's choice in it (ui/two-ways.js)
//   ashgate   whoever is standing at the gate: 'ashgate'
// One line holds all of it: N.d is how far along the road the first pair has got, and everybody else is a place in the line behind.

import * as THREE from 'three';
import { G, shared, player, enemies, solids, keys } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from '../player/helpers.js';
import { groundAt, solidsChanged } from '../world/collision.js';
import { MOOD, setMood } from '../world/atmosphere.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { sparks } from '../fx/ink.js';
import { gust } from '../audio/director.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { makeEvacuee } from '../world/arenas/refuge.js';
import { animateCivilian, reachArms } from '../enemies/civilian.js';
import { facePoint } from '../enemies/outfit.js';
import { EYE_AT } from '../enemies/detail.js';
import { showBanner } from '../ui/banners.js';
import { askTwo, dropTwo, twoWays } from '../ui/two-ways.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, commsBusy, dropComms } from './story.js';
import { inFrame } from './beats.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { sceneChoice, settleChoice } from './campaign.js';
import { answer } from './choices.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { CUT_SPOTS } from '../data/recuts.js';
import { NINE } from '../data/the-nine.js';
import { ASH_ID, ROAD as W, HUD, WORDS, BEX, GATE } from '../data/ash-road.js';

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff, send(){} };
export function bindAshRoad(api){ API = { ...API, ...api }; }
const TAG = 'ash', P = CUT_SPOTS.ash, STILL = 0.0009;
const FRESH = () => ({ on: false, st: '', t: 0, d: 0, kids: [], up: 0, ash: 0, inAsh: -1, lostT: 0, lost: false, foes: false, lit: false, said: {}, sent: 0, gust: 0, spark: 0, free: false, mark: null, markAt: null, light: null, lamp: false });
let N = FRESH();
export const ashState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const bladeOut = () => !player.unlit && !player.holstered;
const alive = (e) => !e.dead && !e.converted;

/* ---------- the road: a line, and how far along it ---------- */
let len = 0; const at_ = P.road.map((p, i) => len += i ? Math.hypot(p[0] - P.road[i - 1][0], p[1] - P.road[i - 1][1]) : 0);
export function alongRoad(d, side = 0, out = {}){
  d = Math.max(0, Math.min(len, d)); let i = 0; while (i < at_.length - 2 && at_[i + 1] < d) i++;
  const [ax, az] = P.road[i], [bx, bz] = P.road[i + 1], l = at_[i + 1] - at_[i] || 1, k = (d - at_[i]) / l, dx = (bx - ax) / l, dz = (bz - az) / l;
  out.x = ax + (bx - ax) * k - dz * side; out.z = az + (bz - az) * k + dx * side; out.yaw = Math.atan2(dx, dz); return out;
}
function nearestOnRoad(x, z){
  let best = 1e9, d = 0;
  for (let i = 0; i < at_.length - 1; i++){ const [ax, az] = P.road[i], [bx, bz] = P.road[i + 1], l = at_[i + 1] - at_[i], k = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l))), q = Math.hypot(x - ax - (bx - ax) * k, z - az - (bz - az) * k); if (q < best){ best = q; d = at_[i] + k * l; } }
  return d;
}
const roadZ = (z) => len - (z - P.road[P.road.length - 1][1]);   // (the last of it runs straight north)
const BANK = roadZ(-13.4), SHORE = roadZ(-33), STONE = roadZ(P.stones[1][1]);
const _q = { x: 0, z: 0, yaw: 0 }, _p = new THREE.Vector3();

/* ---------- the nine. Bex walks last ---------- */
const ORDER = [...NINE.filter(k => k.id !== 'bex'), NINE.find(k => k.id === 'bex')];
function child(K, n){
  const q = { K, n, m: null, anim: {}, cower: 0, row: n >> 1, side: n === ORDER.length - 1 ? 0 : n % 2 ? W.side : -W.side, to: null, gone: false };
  body(q); return q;
}
// (made afresh for a scene, with their arms down)
function body(q){
  const was = q.m; q.m = makeEvacuee('youngling', q.K.seed); q.anim = {}; q.m.userData.noBake = true; q.m.rotation.order = 'YXZ'; q.m.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (was){ q.m.position.copy(was.position); q.m.rotation.y = was.rotation.y; q.m.visible = was.visible; scene.remove(was); } scene.add(q.m);
  if (q.eyes) burningEyes(q);
}
const kid = (id) => N.kids.find(q => q.K.id === id);
let eyeMat = null;
function burningEyes(q){
  q.eyes = true; const hd = q.m.userData.head; if (!hd || q.m.userData.sith) return; q.m.userData.sith = true;
  const m = eyeMat = eyeMat || new THREE.MeshBasicMaterial({ color: 0xffb818, toneMapped: false });
  for (const s of [-1, 1]){ const [x, y, z] = facePoint([EYE_AT[0] * s, EYE_AT[1], EYE_AT[2]]), e = new THREE.Mesh(new THREE.SphereGeometry(0.013, 12, 8).scale(1, 0.8, 0.4), m); e.position.set(x * 1.42, y * 1.42 - 0.055, z * 1.42);   // (a child's head: enemies/civilian.js)
    e.userData.noBake = true; hd.add(e); }
}
function place(i){
  for (const q of N.kids) scene.remove(q.m); N.kids = ORDER.map(child); N.d = 7;
  if (i >= 1) N.d = BANK;
  for (const q of N.kids){ alongRoad(N.d - q.row * W.gap, q.side, _q); q.m.position.set(_q.x, 0, _q.z); q.m.rotation.y = _q.yaw; }
  if (i >= 2){ for (let k = 0; k < 3; k++) raise(k, true); overAll(true); if (answer('bex') === 'taught') burningEyes(kid('bex')); }
  if (i >= 3) for (const q of N.kids) toGate(q, true);
}
const overAll = (now) => { for (const q of N.kids) huddle(q, now); N.free = true; };
function huddle(q, now){ q.to = W.huddle[q.n]; if (now) q.m.position.set(q.to[0], 0, q.to[1]); }
const gateSpot = (q) => { const k = GATE.kids[q.K.id]; return k ? [P.gate[0] + k[0], P.gate[1] + k[1]] : [P.gate[0] + [3.4, -3.5, 4.0][q.n % 3], P.gate[1] + [2.5, 4.4, 4.3][q.n % 3]]; };
function toGate(q, now){ q.to = gateSpot(q); if (now) q.m.position.set(q.to[0], groundAt(q.to[0], q.to[1], 3), q.to[1]); }

/* ---------- a stone, up out of the fire ---------- */
function raise(k, now){
  const s = shared.ash.stones[k]; if (!s || s.up) return; s.up = true; s.k = now ? 1 : 0; solids.push(...s.solids); solidsChanged(); N.up = k + 1;
  if (now){ s.g.position.y = 0; return; }
  G.shake = Math.max(G.shake, 0.35); sfx(52, 1.1, 'sine', 0.09, 34); SFX.heavy(V3(s.x, 0, s.z));
  for (let i = 0; i < 5; i++) sparks(V3(s.x + (Math.random() - 0.5) * 4.4, 0.4, s.z + (Math.random() - 0.5) * 3.6), 0xff8a30, 5, 5, { life: 0.8, size: 0.2 });
}

/* ---------- every frame of the mission ---------- */
export function updateAshRoad(dt, def, i){
  if (!def || def.id !== ASH_ID || !shared.ash) return;
  if (!N.on){ N.on = true; place(i); }
  for (const s of shared.ash.stones) if (s.up && s.k < 1){ s.k = Math.min(1, s.k + dt * 2.2); s.g.position.y = -1.6 * (1 - s.k) * (1 - s.k); }
  if (N.light) N.light.intensity = 7 * (0.94 + 0.06 * Math.sin(G.gt * 8.7) * Math.sin(G.gt * 4.3));
  if (!(dt > 0)) return;
  const h = playerPos(); weather(dt, h, i);
  if (inHand() === 'ashbex' || inHand() === 'ashgate') return;   // (the scene has them)
  N.foes = enemies.some(e => alive(e) && N.kids.some(q => Math.hypot(e.group.position.x - q.m.position.x, e.group.position.z - q.m.position.z) < W.foe));
  if (i === 0) lead(dt, h);
  if (i === 2 && !N.sentUp){ N.sentUp = true; for (const q of N.kids) toGate(q); }   // (up out of the way of it)
  for (const q of N.kids) stepChild(q, dt, h, i);
}
// THE ASH: it comes down over three stretches of the road, and only as far as the river
function weather(dt, h, i){
  const d = nearestOnRoad(h.x, h.z), n = i === 0 && !G.cutscene ? W.ash.findIndex(([a, b]) => d > a && d < b) : -1;
  if (n >= 0 && N.inAsh !== n && !N.said['in' + n]){ N.said['in' + n] = true; gust('dust'); if (!bladeOut()) say(WORDS.ash[n]); else if (!n) once('seen', WORDS.seen); }
  N.inAsh = n; const was = N.ash; N.ash = Math.max(0, Math.min(1, N.ash + (n >= 0 ? dt / 2.2 : -dt / 2.6)));
  if (N.ash > 0){ if (!was) setMood(W.mood); MOOD.k = N.ash * N.ash * (3 - 2 * N.ash); } else if (was) setMood(null);
  if (N.ash < 0.05 || G.cutscene) return;
  if ((N.gust -= dt) <= 0){ N.gust = 1 + Math.random(); gust('dust'); }
  const fx = Math.sin(G.yaw), fz = Math.cos(G.yaw), dir = V3(-fz, -0.06, fx); N.spark += dt * 80 * N.ash;
  while (N.spark >= 1){ N.spark--; const a = 2 + Math.random() * 13, o = (Math.random() - 0.5) * 18; sparks(V3(h.x + fx * a - dir.x * 9 + fz * o * 0.2, 0.2 + Math.random() * 4.4, h.z + fz * a - dir.z * 9 - fx * o * 0.2), Math.random() < 0.12 ? 0xff7a30 : Math.random() < 0.5 ? 0x8a7078 : 0x5e4c56, 2, 9 + Math.random() * 9, { dir, cone: 0.16, life: 1.2, grav: 0, stretch: 4, size: 0.26 }); }
}
// the first pair, and whether they can see where you are
function lead(dt, h){
  const p = alongRoad(N.d, 0, _q), away = Math.hypot(h.x - p.x, h.z - p.z), lit = N.lit = bladeOut(), hd = nearestOnRoad(h.x, h.z);
  const dark = N.ash > 0.45 && W.ash.some(([a, b]) => N.d > a - 6 && N.d < b - 1);
  N.lost = dark && !(lit && away < W.see) && N.lostT < W.nag; N.lostT = dark && !(lit && away < W.see) && !N.foes ? N.lostT + dt : 0;
  N.away = away;
  if (N.lost || N.foes || away > W.leash) return;
  const to = hd > BANK + 0.6 ? BANK : Math.min(BANK, hd - W.ahead); if (N.d < to) N.d += Math.min(to - N.d, W.speed * (away > 9 ? 1.3 : 1) * dt);
}
function stepChild(q, dt, h, i){
  if (q.gone) return; const p = q.m.position; let x, z, gap = 0.06;
  if (q.to){ x = q.to[0]; z = q.to[1]; } else {
    alongRoad((q.d ?? N.d) - (q.d == null ? q.row * W.gap : 0), q.side, _q); x = _q.x; z = _q.z; }
  // round you, never through you
  const hx = p.x - h.x, hz = p.z - h.z, hh = Math.hypot(hx, hz) || 1; if (hh < 0.95){ const k = (0.95 - hh) / hh; x += hx * k * 2; z += hz * k * 2; gap = 0.3; }
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), go = d > gap && !(N.foes && i === 0), v = Math.min(d, W.speed * (i === 0 ? 1.45 : 1.15) * dt);
  if (go){ p.x += dx / d * v; p.z += dz / d * v; }
  q.move = (q.move || 0) + ((go && v > dt * 0.6 ? 1 : 0) - (q.move || 0)) * Math.min(1, dt * 9);
  const want = N.foes ? 1 : i === 0 && N.lost ? 0.5 : 0; q.cower += Math.max(-dt * 1.6, Math.min(dt * 3, want - q.cower));
  q.m.rotation.y = turn(q.m.rotation.y, q.move > 0.4 ? Math.atan2(dx, dz) : Math.atan2(h.x - p.x, h.z - p.z), dt * 7);
  const y = groundAt(p.x, p.z, p.y + 0.7); p.y += (y - p.y) * Math.min(1, dt * 14);
  animateCivilian(q.m, q.anim, dt, false, q.cower);
}
function setMark(at){
  if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = null;
  if (at) N.mark = API.mark(makeBeacon(at[0], at[1], groundAt(at[0], at[1], 0.6), API.color(), 1.5));
}

/* ---------- to the river ---------- */
export const ROAD_KIND = {
  cue: 'infiltrate', music: () => ({ urgency: 0.6 * N.d / BANK, danger: N.foes, focus: N.lost }),
  begin(o, s){ s.on = true; N.st = 'road'; N.t = 0; },
  update(o, s, dt){
    N.t += dt; const h = playerPos(), hd = nearestOnRoad(h.x, h.z), foes = enemies.some(alive);
    if (N.t > 1) once('start', WORDS.start);
    if (N.lost && N.lostT > 1.2 && once('tell')) showBanner(HUD.tell[0], HUD.tell[1], 3.6, { kicker: 'THE ASH', key: 'Z' });
    if (N.ash > 0.5 && N.lit && !N.lost && N.said.in0) once('seen', WORDS.seen);
    if (N.foes) once('down', WORDS.down);
    if (N.d > 58 && N.d < 78 && !foes && !commsBusy()) once('walked', WORDS.walked);
    if (N.d > BANK - 9 && !foes) once('bank', WORDS.bank, { now: false });
    const A = W.ambush[N.sent]; if (A && N.d > A.d){ N.sent++; const at = N.d + 19; API.send(A.group, () => { const q = alongRoad(at + (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7, {}); return { x: q.x, z: q.z }; }); }
    // the next turn of the road, a little way on
    const next = P.road.findIndex((p, k) => k > 0 && at_[k] > hd + 5 && at_[k] < BANK), at = next > 0 ? P.road[next] : BANKAT; setMark(at); if (N.mark) pulseMarker(N.mark, dt, G.gt);
    setObjectiveHud({ kicker: 'NINE BEHIND YOU', title: HUD.road, status: foes ? HUD.foes : N.lost ? HUD.lost : N.away > W.leash ? HUD.far : N.ash > 0.5 ? HUD.lit : Math.max(0, Math.round(BANK - N.d)) + ' M', frac: N.d / BANK });
    return N.d > BANK - 0.2 && !foes;
  },
};
const BANKAT = [0, -14.6], EDGE = [0, -18.2];   // (the end of the road, and where the fire starts)

/* ---------- over it ---------- */
export const RIVER_KIND = {
  cue: 'calm', music: () => ({ urgency: 0, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'stones'; N.t = 0; setMark(null); },
  update(o, s, dt){
    N.t += dt; const h = playerPos();
    if (N.st === 'over') return true;
    if (N.st === 'stones'){
      const k = N.up, [x, z] = k ? P.stones[k - 1] : EDGE, id = 'ashstone' + k; setMark(k ? P.stones[k - 1] : EDGE); if (N.mark) pulseMarker(N.mark, dt, G.gt);
      offerWork({ id, x, z, r: 2.6, kind: 'hold', what: 'raise', time: 1.1 }); setObjectiveHud({ title: HUD.stones, status: k + ' OF 3', frac: k / 3 });
      if (takeCall(id)){ raise(k); if (k === 2){ N.st = 'cross'; N.t = 0; setMark(null); say(WORDS.over); for (const q of N.kids) q.d = BANK - q.row * W.gap; } }
      return false;
    }
    if (N.st === 'cross'){
      // pair by pair, a stone apart; and the last of them comes as far as the middle one
      let over = 0; for (const q of N.kids){ if (q.to){ if (q.m.position.z < P.river[1] + 0.3) over++; continue; } const front = N.kids.find(o2 => o2.row === q.row - 1 && !o2.to); if (N.t < 0.7 + q.row * 0.5 || front && front.d - q.d < W.gap * 1.3) continue;
        const last = q.K.id === 'bex'; q.d = Math.min(last ? STONE : SHORE, q.d + W.speed * 0.72 * dt); if (!last && q.d >= SHORE) huddle(q); }
      setObjectiveHud({ title: HUD.cross, status: over + ' OF 9', frac: over / 9 });
      if (over >= 8 && kid('bex').d >= STONE - 0.01){ N.st = 'bex'; N.t = 0; say(WORDS.frozen); setMark([P.stones[1][0], P.stones[1][1]]); }
      return false;
    }
    if (N.st === 'bex'){
      if (N.mark) pulseMarker(N.mark, dt, G.gt); setObjectiveHud({ title: HUD.bex, status: '8 OF 9', frac: 8 / 9 });
      if (N.t < 3 || Math.hypot(h.x - P.stones[1][0], h.z - P.stones[1][1]) > 3.6 || !player.grounded) return false;
      setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; if (!playInHand('ashbex')) settled('carried'); return false;
    }
    if (N.st === 'scene' && inHand() !== 'ashbex' && N.t > 0.4) N.st = 'over';
    return false;
  },
};
function settled(key){ const ch = sceneChoice('bex'); if (ch) settleChoice(ch, key); N.st = 'over'; overAll(); }

/* ---------- on the middle stone ---------- */
const frameOf = (at, y) => ({ x: at.x, y, z: at.z, yaw: at.yaw });
// a child in a scene: still, listening to whoever speaks, looking where it is told
function still(q, S, dt, up = 0.12){ animateCivilian(q.m, q.anim, dt, false, STILL); const hd = q.m.userData.head; if (q.anim.upper){ q.anim.upper.look = 0; q.anim.upper.lookT = 9; } q.m.userData.talk = S.speaker === q.K.name; if (hd) hd.rotation.x -= up; }
sceneBook('ashbex', (_, S) => {
  const D = BEX, A = frameOf(D.at, 0.45), ch = sceneChoice(D.choice), T = ch && twoWays(ch, D.ways), bex = kid('bex'), dov = kid('dov'); if (!bex) return null;
  let st = '', said = null, held = false, walk = 0, arms = false, spit = 0; const back = V3(), left = V3(), look = V3();
  for (const q of N.kids){ body(q); if (q !== bex){ q.m.position.set(W.huddle[q.n][0], 0, W.huddle[q.n][1]); q.m.rotation.y = 0.06 * (q.n - 4) - q.m.position.x * 0.12; } }
  bex.m.position.set(A.x + D.bex[0], A.y, A.z + D.bex[1]); bex.m.rotation.y = D.bex[2];
  return {
    D, A, get noSkip(){ return st === 'ask' || held; },
    skipTo: (Q) => said ? null : Q.beats[D.beats.length - 1].t0 + 0.01,
    act(what, late){
      if (what === 'ask') st = 'ask';
      if (what === 'eyes'){ burningEyes(bex); if (late < 0.5) sfx(70, 1.4, 'sawtooth', 0.03, 46); }
      if (what === 'walk') walk = 0.001;
      if (what === 'lift') arms = true;
      if (what === 'spit'){ spit = 1; const [x, z, yaw] = D.over; inFrame(A, x, 0, z, _p); const p = playerPos(); p.set(_p.x, groundAt(_p.x, _p.z, 1), _p.z); player.faceYaw = player.group.rotation.y = yaw; if (late < 0.5){ SFX.heavy(p); sfx(900, 0.5, 'sawtooth', 0.02, 200); for (let i = 0; i < 4; i++) sparks(V3(dov.m.position.x + (Math.random() - 0.5), 0.5, dov.m.position.z + 0.9), 0xff8a30, 8, 5, { life: 0.8, size: 0.22 }); } }
    },
    wait(){
      if (said) return false; if (!ch){ give(answer(D.choice) || 'carried'); return false; }
      const k = askTwo(T, 1 / 60); if (k){ settleChoice(ch, D.ways[k]); give(D.ways[k]); } return !said;
    },
    step(dt){
      held = held && keys.f; shared.sceneAsk = st === 'ask' && !said ? D.choice : null;
      for (const q of N.kids){ if (q === bex) continue; if (spit && q === dov){ q.cower = Math.min(0.8, q.cower + dt * 3); animateCivilian(q.m, q.anim, dt, false, q.cower); } else still(q, S, dt, 0.05); }
      if (spit){ if (Math.random() < dt * 5) sparks(V3(dov.m.position.x, 0.5, dov.m.position.z + 1.1), 0xff8a30, 1, 1.6, { life: 0.8, size: 0.12 }); }
      const p = playerPos(), b = bex.m.position, fx = Math.sin(player.group.rotation.y), fz = Math.cos(player.group.rotation.y);
      if (arms){ const k = Math.min(1, (bex.up = (bex.up || 0) + dt * 1.6)); b.set(p.x + fx * (0.75 - 0.33 * k), p.y + 0.85 * k * (2 - k), p.z + fz * (0.75 - 0.33 * k)); bex.m.rotation.y = player.group.rotation.y + Math.PI; animateCivilian(bex.m, bex.anim, dt, false, STILL); reachArms(bex.m, k); }   // (arms round your neck)
      else if (walk){ walk += dt; b.z -= W.speed * 0.42 * dt; b.x += (A.x - 0.95 - b.x) * Math.min(1, dt * 3); bex.m.rotation.y = Math.PI; b.y = groundAt(b.x, b.z, b.y + 0.6); animateCivilian(bex.m, bex.anim, dt, false, STILL); }
      else still(bex, S, dt, 0.2);
      if (S.mine) player.touch = arms ? { at: back.set(b.x + fx * 0.1 - fz * 0.1, b.y + 0.78, b.z + fz * 0.1 + fx * 0.1), left: left.set(b.x + fx * 0.06 + fz * 0.14, b.y + 0.5, b.z + fz * 0.06 - fx * 0.14), elbow: 0.9, lean: 0 } : { look: look.set(b.x, b.y + 1.15, b.z) };
    },
    end(){ dropTwo(); shared.sceneAsk = null; player.touch = null; if (!said && ch){ settleChoice(ch, 'carried'); said = 'carried'; } if ((said || answer(D.choice)) === 'taught') burningEyes(bex);
      bex.up = 0; const [x, z] = W.huddle[8]; for (const q of N.kids){ body(q); q.d = null; q.cower = 0; } bex.m.position.set(x + 1.2, 0, z + 0.2); overAll(); N.st = 'over'; },
  };
  function give(key){ said = key; st = 'said'; held = keys.f; S.branch(key); }
});

/* ---------- at the gate ---------- */
export const GATE_KIND = {
  cue: 'calm', music: () => ({ urgency: 0, danger: false, focus: true }),
  begin(o, s){ s.on = true; N.st = 'walk'; N.t = 0; setMark([P.gate[0], P.gate[1] + 4]); for (const q of N.kids) toGate(q); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'done') return true;
    if (N.st === 'scene'){ if (inHand() !== 'ashgate' && N.t > 0.4) N.st = 'done'; return false; }
    if (N.mark) pulseMarker(N.mark, dt, G.gt); const h = playerPos(), d = Math.hypot(h.x - P.gate[0], h.z - P.gate[1]);
    setObjectiveHud({ title: o.title, status: Math.round(d) + ' M', frac: null });
    if (d > GATE.near || N.t < 0.8) return false;
    setMark(null); setObjectiveHud(null); N.st = 'scene'; N.t = 0; if (!playInHand('ashgate')) N.st = 'done'; return false;
  },
};
sceneBook('ashgate', (_, S) => {
  const way = answer('bex') || 'carried', D = { ...GATE, beats: [...GATE.open, ...GATE.mid[way], ...GATE.beds[answer('daybook') || 'took'], ...GATE.close] }, A = frameOf(D.at, shared.ash.top);
  inFrame(A, D.vexis[0], 0, D.vexis[2], _p); const her = makeFigure('DARTH VEXIS', _p.x, _p.z, A.yaw, { scene: true, empty: true }), look = V3(); let going = 0;
  for (const q of N.kids){ body(q); q.m.visible = true; const [x, z] = gateSpot(q); q.m.position.set(x, groundAt(x, z, 3), z); q.m.rotation.y = Math.atan2(_p.x - x, _p.z - z); }
  return {
    D, A,
    act(what, late){
      if (what === 'lamp'){ lightLamp(); if (late < 0.5){ sfx(900, 0.09, 'triangle', 0.03, 1400); sfx(140, 0.6, 'sine', 0.03, 180); } }
      if (what === 'in') going = 0.001;
    },
    step(dt){
      if (going) going += dt; const [gx, gz] = P.gate;
      if (her){ her.talk = S.speaker === 'DARTH VEXIS'; her.look = playerPos(); stepFigure(her, dt); }
      for (const q of N.kids){ if (!q.m.visible) continue; const p = q.m.position;
        if (going > 0.25 * q.n + 0.1){ const tx = gx + (q.side < 0 ? -1.35 : 1.35), dx = tx - p.x, dz = Math.abs(dx) > 0.5 ? gz + 1.9 - p.z : gz - 2.4 - p.z, l = Math.hypot(dx, dz) || 1, v = W.speed * dt; p.x += dx / l * v; p.z += dz / l * v; q.m.rotation.y = turn(q.m.rotation.y, Math.atan2(dx, dz), dt * 8); if (p.z < gz - 2.1) q.m.visible = false; animateCivilian(q.m, q.anim, dt, false, STILL); }
        else still(q, S, dt); }
      if (S.mine) player.touch = { look: look.set(_p2(A, D.vexis).x, A.y + 2.75, _p2(A, D.vexis).z) };
    },
    end(){ lightLamp(); dropFigure(her); player.touch = null; for (const q of N.kids){ q.m.visible = false; q.gone = true; } },
  };
});
const _v = new THREE.Vector3(), _p2 = (A, [x, , z]) => inFrame(A, x, 0, z, _v);
function lightLamp(){ if (N.lamp) return; N.lamp = true; const L = shared.ash.lamp; L.pane.visible = true; if (N.light = holdPoolLight(0xffc878, 0, 14)) N.light.position.set(...L.at); }

const SCENES = ['ashbex', 'ashgate'];
export function clearAshRoad(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand();
  dropComms(TAG); setMark(null); if (N.ash > 0) setMood(null); if (N.light) releasePoolLight(N.light); for (const q of N.kids) scene.remove(q.m); N = FRESH(); player.touch = null;
}
export function skipAshRoad(kind){
  if (!['ashroad', 'ashriver', 'ashgate'].includes(kind)) return false;
  if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG);
  if (kind === 'ashroad') N.d = BANK; else if (kind === 'ashriver'){ for (let k = 0; k < 3; k++) raise(k, true); for (const q of N.kids) q.d = null; overAll(true); } else { lightLamp(); for (const q of N.kids){ q.gone = true; q.m.visible = false; } }
  return true;
}
export const ashFrac = (o) => o.kind === 'ashroad' ? N.d / BANK : 0;
export const ashSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const ashRoadApi = { state: ashState, along: alongRoad, nearest: nearestOnRoad, bank: BANK, place, raise };   // tests (window.GAME.ashRoad)

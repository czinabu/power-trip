// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// KHEL DAR, OUT FOR THE NIGHT (data/zone-kheldar.js CROWD, FOLK, SIGHTS): a city that is busy wherever you are in it. People walk every street
// under umbrellas, stop to talk, and step round you; let a fight start and they run from it. Six of them have something to say, and there
// are places worth finding, which each hero keeps in their own profile (game/profile.js noteZone 'looks').
//
// Some two thousand people live along the streets, each a place on a lane and nothing more; the hundred or so nearest you are drawn, in a few
// draws however many they are (fx/crowd.js). Nothing here fights, so in a party every screen simply has its own.
// The soldiers are game/kheldar-watch.js.

import * as THREE from 'three';
import { G, shared } from '../state.js';
import { groundAt } from '../world/collision.js';
import { navClearance } from '../enemies/nav.js';
import { stepKheldar } from '../world/zones/kheldar-sets.js';
import { rng } from '../world/shapes.js';
import { playerPos } from '../player/helpers.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { qualityLevel } from '../engine/quality.js';
import { S as SFX } from '../audio/sfx.js';
import { V3 } from '../utils.js';
import { motes } from '../fx/ink.js';
import { showBanner } from '../ui/banners.js';
import { CROWD, FOLK, LINE, MARKET, ROADS, SIGHTS } from '../data/zone-kheldar.js';
import { castFigure, stepFigure } from './cast.js';
import { EXTRAS, BODY } from './zone-quests.js';
import { startWatch, troubleAt, watchNow } from './kheldar-watch.js';
import { startCon, updateCon, conNow, hushed, sheIsGone } from './kheldar-con.js';
import { DRESS } from '../data/kheldar-dress.js';
import { KHELDAR_QUESTS, AFTER } from '../data/kheldar-quests.js';
import { noteZone, zoneMemo } from './profile.js';
import { comms, commsSpeaker } from './story.js';

const KEY = 'kheldar', LOOKS = 4, FINE = [0.034, 0.028], COARSE = [0.12, 0.08], CLOSE = 5, NEAR = 46, REACH = 2.8, TURN = 7;
const K = { on: false, root: null, level: null, t: 0, rows: [], men: [], act: [], sortT: 0 };
export const kheldarNow = () => ({ on: K.on, men: K.men.map(m => ({ id: m.id, x: m.at[0], z: m.at[1], up: !!(m.F && m.F.g.visible) })), lanes: (lanes || []).length, ready: (lanes || []).filter(l => l.who).length, people: K.act.length, fleeing: K.act.filter(p => p.pan > 0).length, at: K.act.map(p => [p.x, p.z]), found: Object.keys(zoneMemo(KEY).looks || {}), watch: watchNow(), con: conNow() });   // (tests)

/* ---------------- everybody ---------------- */
// a paper umbrella, up: a shaft and a shallow cone, in the vertex colours a body's own parts carry (fx/crowd.js take)
function umbrella(g, hex){
  let like = null; g.traverse(o => { if (!like && o.isMesh && o.geometry.attributes.inkCol) like = o; }); if (!like) return;
  const surf = like.geometry.attributes.inkSurf, top = new THREE.ConeGeometry(0.74, 0.26, 10, 1, true), under = top.clone(); under.scale(0.97, 0.94, 0.97); under.setIndex([...under.index.array].reverse());
  const parts = [[top, hex, 1], [under, hex, 0.5], [new THREE.CylinderGeometry(0.022, 0.022, 1.02, 5).translate(0, -0.52, 0), 0x2a2220, 1]], c = new THREE.Color(), P = [], C = [];
  for (const [q, h, k] of parts){ const f = q.toNonIndexed().attributes.position; c.setHex(h).multiplyScalar(k); for (let i = 0; i < f.count; i++){ P.push(f.getX(i), f.getY(i), f.getZ(i)); C.push(c.r, c.g, c.b); } }
  const n = P.length / 3, geo = new THREE.BufferGeometry(), sf = new Float32Array(n * surf.itemSize); for (let i = 0; i < n; i++){ sf[i * surf.itemSize + 1] = 1; sf[i * surf.itemSize + 2] = 0.25; }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals(); geo.setAttribute('inkCol', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('inkSel', new THREE.BufferAttribute(new Float32Array(n), 1)); geo.setAttribute('inkSurf', new THREE.BufferAttribute(sf, surf.itemSize));
  const m = new THREE.Mesh(geo, like.material); m.position.set(0.24, 2.42, 0.12); m.rotation.z = -0.07; g.add(m);
}
const COATS = [0x8a94a0, 0x6c7884, 0x9a8878, 0x7c6c74, 0x64787c, 0xa49a90];   // (night, and wet through: every coat is a shade down from its own colour)
const SHADE = [0xa8382c, 0xd8973a, null, 0x2c8088];
const body = (i) => () => { const g = buildCivilian('townsfolk', i); if (SHADE[i]) umbrella(g, SHADE[i]); return g; };

/* THE LANES: every street, both ways, and the aisles of the market. A lane is cut into the stretches with room to walk the first time
   somebody comes near it, and its people are put out along them */
let lanes = null;
function lay(){
  if (lanes) return lanes; lanes = [];
  const add = (ax, az, bx, bz, busy = 1) => { const l = Math.hypot(bx - ax, bz - az); if (l > 14) lanes.push({ ax, az, ux: (bx - ax) / l, uz: (bz - az) / l, l, busy, who: null, n: lanes.length }); };
  for (const [[a, b], w] of ROADS){ const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
    for (const o of w > 8 ? [w - 2.6, w * 0.42, -w * 0.42, 2.6 - w] : w > 4.4 ? [w - 2.2, 2.2 - w] : [0.9]) add(a[0] + nx * o, a[1] + nz * o, b[0] + nx * o, b[1] + nz * o, w > 8 ? 1.5 : Math.abs(a[0] * 0.5 + b[0] * 0.5) < 125 && Math.abs(a[1] + b[1]) < 230 ? 1.1 : 0.7); }
  for (const s of [-1, 1]){ for (const o of [-3.4, 3.4]){ add(s * LINE.x + o, LINE.z0, s * LINE.x + o, LINE.z1, 0.8); const z = s < 0 ? LINE.z0 : LINE.z1; add(-LINE.x, z + o, LINE.x, z + o, 0.8); } }
  for (let z = -MARKET.b + 5; z < MARKET.b - 3; z += 6) add(MARKET.x - MARKET.a + 6, MARKET.z + z, MARKET.x + MARKET.a - 6, MARKET.z + z, 2.2);
  return lanes;
}
function people(L){
  const R = rng(900 + L.n), spans = []; let a = null; L.who = [];
  for (let s = 1; s <= L.l; s += 1.5){ const free = navClearance(L.ax + L.ux * s, L.az + L.uz * s) > 0.55; if (free && a == null) a = s; if ((!free || s + 1.5 > L.l) && a != null){ if (s - a > 9) spans.push([a + 0.8, s - 2]); a = null; } }
  for (const [s0, s1] of spans){ const every = CROWD.every / L.busy;
    for (let s = s0 + R() * every; s < s1; s += every * (0.5 + R())){
      if (R() < 0.2 && s + 1.3 < s1){ const look = R() * LOOKS | 0; L.who.push(who(L, s0, s1, s, R, { v: 0, look, yaw: Math.atan2(L.ux, L.uz) }), who(L, s0, s1, s + 1.2, R, { v: 0, look: (look + 1) % LOOKS, yaw: Math.atan2(-L.ux, -L.uz) })); s += 1.2; }   // (two who have stopped to talk)
      else L.who.push(who(L, s0, s1, s, R, { v: 0.95 + R() * 0.55, look: R() * LOOKS | 0 })); } }
}
const who = (L, s0, s1, s, R, o) => ({ L, s0, s1, s, dir: R() < 0.5 ? -1 : 1, o: 0, side: (R() - 0.5) * 1.1, k: R() * 10, size: 0.93 + R() * 0.12, tone: COATS[R() * COATS.length | 0], pan: 0, i: -1, j: -1, x: 0, z: 0, ...o });
const limit = () => CROWD[qualityLevel()] || CROWD.medium, sight = () => CROWD.show[qualityLevel()] || CROWD.show.medium;
// who is near enough to be drawn, a few times a second; a street's people are put out one street a look
function muster(me){
  let laid = 0; const R = sight(), near = [];
  for (const L of lay()){
    const t = Math.max(0, Math.min(L.l, (me.x - L.ax) * L.ux + (me.z - L.az) * L.uz)); if (Math.hypot(L.ax + L.ux * t - me.x, L.az + L.uz * t - me.z) > R) continue;
    if (!L.who){ if (laid >= 6) continue; laid++; people(L); }
    for (const p of L.who){ if (p.s < t - R || p.s > t + R) continue; const d = Math.hypot(L.ax + L.ux * p.s - me.x, L.az + L.uz * p.s - me.z); if (d < R) near.push([d, p]); }
  }
  near.sort((a, b) => a[0] - b[0]); const keep = new Set(near.slice(0, limit()).map(q => q[1]));
  for (const p of K.act) if (!keep.has(p)) let_(p);
  K.act = [...keep]; for (const p of K.act) if (p.i < 0){ const r = K.rows[p.look], i = r.at.indexOf(null); if (i >= 0){ r.at[i] = p; p.i = i; if (r.C) r.C.tone(i, p.tone); } }
}
function let_(p){ const r = K.rows[p.look]; if (p.i >= 0){ r.at[p.i] = null; if (r.C) r.C.hide(p.i); p.i = -1; } if (p.j >= 0){ r.near[p.j] = null; if (r.N) r.N.hide(p.j); p.j = -1; } }
function walk(p, me, dt, T, H){
  const L = p.L; let clip = 'walk', pace = p.v;
  const td = T ? Math.hypot(p.x - T.x, p.z - T.z) : 1e9; if (td < 40) p.pan = Math.max(p.pan, 3 + p.k * 0.4); else p.pan = Math.max(0, p.pan - dt);
  p.hush = false;
  if (p.pan > 0){
    if (td < 40){ const away = (p.x - T.x) * L.ux + (p.z - T.z) * L.uz; if (Math.abs(away) > 1) p.dir = away > 0 ? 1 : -1; }
    const end = p.dir > 0 ? p.s1 - p.s : p.s - p.s0; if (end < 0.5){ pace = 0; clip = 'cower'; } else { pace = 3.4 + p.k * 0.12; clip = 'hurry'; }
  } else if (p.hush = !!H && Math.hypot(p.x - H.x, p.z - H.z) < H.r && Math.hypot(p.x - H.lx, p.z - H.lz) > 7){ pace = 0; clip = 'look'; }   // (stood still, and listening: game/kheldar-con.js)
  else if (!p.v){ clip = (K.t * 0.12 + p.k) % 1 < 0.45 ? 'talk' : 'stand'; }
  p.s += p.dir * pace * dt; if (p.s > p.s1){ p.s = p.s1; if (!p.pan) p.dir = -1; } else if (p.s < p.s0){ p.s = p.s0; if (!p.pan) p.dir = 1; }
  // round you, if you are in the way
  const bx = L.ax + L.ux * p.s, bz = L.az + L.uz * p.s, nx = L.uz, nz = -L.ux, across = (me.x - bx) * nx + (me.z - bz) * nz, along = Math.abs((me.x - bx) * L.ux + (me.z - bz) * L.uz);
  let want = p.v ? p.side * 0.8 : 0; if (along < 2.4 && Math.abs(across - p.o) < 1.15) want = across + (p.o >= across ? 1.25 : -1.25); want = Math.max(-1.35, Math.min(1.35, want));
  p.o += Math.max(-2 * dt, Math.min(2 * dt, want - p.o)); p.x = bx + nx * p.o; p.z = bz + nz * p.o; p.gone = (p.gone || 0) + pace * dt;
  const yaw = p.hush ? Math.atan2(H.x - p.x, H.z - p.z) : pace || p.v ? Math.atan2(L.ux * p.dir, L.uz * p.dir) : p.yaw; p.y ??= yaw; p.y += Math.atan2(Math.sin(yaw - p.y), Math.cos(yaw - p.y)) * Math.min(1, dt * 6);
  return clip;
}
function crowd(me, dt){
  if ((K.sortT -= dt) <= 0){ K.sortT = 0.3; muster(me); }
  const T = troubleAt(), H = hushed();
  for (const r of K.rows){ if (r.C) r.C.step(dt); if (r.N) r.N.step(dt); }
  for (const p of K.act){
    const r = K.rows[p.look], clip = walk(p, me, dt, T, H), d = Math.hypot(p.x - me.x, p.z - me.z); if (!r.C || !r.N || p.i < 0 || p.i >= r.C.n) continue;
    if (p.j >= 0 && d > 17){ r.near[p.j] = null; r.N.hide(p.j); p.j = -1; } else if (p.j < 0 && d < 13){ const j = r.near.indexOf(null); if (j >= 0){ r.near[j] = p; p.j = j; r.N.tone(j, p.tone); } }
    const C = p.j >= 0 ? r.N : r.C, st = C.look.strides, y = Math.abs(p.z - 146) < 34 && Math.abs(p.x) < 20 ? groundAt(p.x, p.z, 12) : 0; if (p.j >= 0) r.C.hide(p.i);
    C.set(p.j >= 0 ? p.j : p.i, p.x, y, p.z, p.y, clip, clip === 'walk' ? p.gone / st.walk + p.k : clip === 'hurry' ? p.gone / st.hurry + p.k : K.t * 0.7 + p.k, p.size);
  }
  for (const r of K.rows){ if (r.C) r.C.flush(); if (r.N) r.N.flush(); }
}

/* ---------------- the ones with something to say ---------------- */
BODY.folk = (g) => castFigure(g.name, DRESS[g.body], { scene: true, empty: true });   // (…and the ones who ask for something: game/zone-quests.js)
const ASK = new Set(KHELDAR_QUESTS.map(q => q.giver.body));
function man(m){ const F = castFigure(m.who, DRESS[m.id], { scene: true, empty: true }); F.g.position.set(m.at[0], groundAt(m.at[0], m.at[1], 3), m.at[1]); F.g.rotation.y = m.face; K.root.add(F.g); return F; }
const nextLine = (m) => { const own = m[G.hero], now = sheIsGone() && AFTER.say[m.id], L = now ? [...now, ...m.say.slice(1)] : own ? [own, ...m.say] : m.say, i = m.n++; return L[i % L.length]; };
EXTRAS.push({
  pick(){
    if (!K.on || G.zone !== KEY) return null; const me = playerPos(); let out = null, bd = REACH;
    for (const m of K.men){ const d = Math.hypot(m.at[0] - me.x, m.at[1] - me.z); if (d < bd){ bd = d; out = { words: 'TALK · ' + m.who, tap(){ const say = nextLine(m); m.talkT = 2 + say.length * 0.05; comms({ who: m.who, say }, { now: true, talk: true, remote: true }); } }; } }
    for (const s of SIGHTS){ const d = Math.hypot(s.at[0] - me.x, s.at[1] - me.z); if (d < bd + 0.6){ bd = d; out = { words: s.label, tap: () => look(s) }; } }
    return out;
  },
  marks: () => K.on && G.zone === KEY ? SIGHTS.filter(s => (zoneMemo(KEY).looks || {})[s.id]).map(s => ({ x: s.at[0], z: s.at[1], kind: 'spot', label: s.title })) : [],
});
function look(s){
  const first = noteZone(KEY, 'looks', s.id), own = s.byHero && s.byHero[G.hero];
  if (first){ SFX.reward && SFX.reward(1); motes(V3(s.at[0], 1, s.at[1]), 0xffb060, 18, 1.2); }
  const now = sheIsGone() && AFTER.sights[s.id]; showBanner(s.title, now || s.line + (own ? ' ' + own : ''), 7.5, { kicker: first ? 'FOUND · ' + Object.keys(zoneMemo(KEY).looks).length + ' OF ' + SIGHTS.length : 'KHEL DAR' });
}

export function startKheldar(key){
  K.on = false; K.root = null; K.men = []; if (lanes) for (const L of lanes) if (L.who) for (const p of L.who) p.i = p.j = -1; K.act = []; K.rows = []; startWatch(key === KEY);   // (…and Thane's, after it: game/thane.js)
  startCon(key === KEY); if (key !== KEY) return;
  const n = limit(); Object.assign(K, { on: true, t: 0, sortT: 0, level: shared.arenaLevel }); K.root = new THREE.Group(); K.root.name = 'kheldar-people'; K.root.userData.noBake = true; shared.arenaGroup.add(K.root);
  K.rows = Array.from({ length: LOOKS }, () => ({ C: null, N: null, at: new Array(Math.ceil(n * 0.36)).fill(null), near: new Array(CLOSE).fill(null) }));
  // (the bodies are taken here, behind the loading screen: each is a freeze of its own the first time)
  for (const [i, r] of K.rows.entries()) for (const [key, m, cell] of [['C', Math.ceil(n * 0.36), COARSE], ['N', CLOSE, FINE]]){ r[key] = crowdOf(null, m, { body: body(i), id: 'kheldar' + i, clips: FOLK_CLIPS, cell }); K.root.add(r[key].group); }
  K.men = FOLK.filter(m => !ASK.has(m.id)).map(m => ({ ...m, F: null, n: 0, talkT: 0 }));
}
/* once a frame (game/zone.js) */
export function updateKheldar(dt){
  if (!K.on || shared.arenaLevel !== K.level || !(dt > 0)) return;
  const me = playerPos(); K.t += dt; stepKheldar(K.t); updateCon(dt); crowd(me, dt); let built = false;
  for (const m of K.men){
    const d = Math.hypot(m.at[0] - me.x, m.at[1] - me.z);
    if (!m.F){ if (d > NEAR || built) continue; built = true; m.F = man(m); }
    m.F.g.visible = d < NEAR + 8; if (!m.F.g.visible) continue;
    m.talkT = Math.max(0, m.talkT - dt); m.F.talk = m.talkT > 0 || commsSpeaker() === m.who;
    m.F.look = d < TURN || m.talkT > 0 ? { x: me.x, z: me.z } : { x: m.at[0] + Math.sin(m.face) * 4, z: m.at[1] + Math.cos(m.face) * 4 }; if (d < 30) stepFigure(m.F, dt);
  }
}

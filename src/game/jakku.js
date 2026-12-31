// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// JAKKU, THE GRAVEYARD OF SHIPS (data/zone-jakku.js): the breath of R'iia and what it does to the sand and to you, the ropes, the people, the places
// worth finding, and the crews inside the wrecks.
//
//   · THE BREATH hangs on the clock alone (breathAt). While it is on you the dunes go from one lie to the other, under everybody, and what was
//     buried is open. Inside a wreck, or with a wall between you and the west, it does nothing. Out in it, it hurts, and it never kills.
//   · A ROPE is a way up once somebody has let it down from the top. It stays down.
//   · A POST of the crew keeps to its own floor (game/posts.js).
//
// In a party the host owns the crews and the clock (game/kheldar-watch.js carries it); every screen has its own people, and its own ropes.

import * as THREE from 'three';
import { G, asSix, enemies, player, shared } from '../state.js';
import { V3, clamp } from '../utils.js';
import { maxHp, playerPos } from '../player/helpers.js';
import { startRide } from '../player/ride.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { unaware } from '../enemies/patrol.js';
import { groundAt, segBlockedTall, solidsChanged } from '../world/collision.js';
import { MOOD, setMood } from '../world/atmosphere.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { motes, puff } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { event, going } from '../audio/events.js';
import { showBanner } from '../ui/banners.js';
import { rng } from '../world/shapes.js';
import { BREATH, BRIDGE, CLOCK, CORE, FLOOR, FOLK, HER, HOLD, POST, POSTS, RED, ROPES, SHIFT, SIGHTS, TOWN, TOWNSFOLK, WALKER, breathAt, deep, inRoom, landY, midX, onFloor, wide } from '../data/zone-jakku.js';
import { DRESS } from '../data/jakku-dress.js';
import { hangRope, stepSand, stepStorm } from '../world/zones/jakku-sets.js';
import { castFigure, stepFigure } from './cast.js';
import { BODY, EXTRAS } from './zone-quests.js';
import { startWatch } from './kheldar-watch.js';
import { makePosts } from './posts.js';
import { makeStrays } from './strays.js';
import { noteZone, zoneMemo } from './profile.js';
import { AFTER, HOMES, JAKKU_QUESTS } from '../data/jakku-quests.js';
import { areAwake, coreShut, glare, isLit, startTorch, torchNow, updateTorch } from './jakku-torch.js';
import { comms, commsSpeaker } from './story.js';

const KEY = 'jakku', NEAR = 46, REACH = 2.8, TURN = 7, LOOKS = 4, FINE = [0.034, 0.028];
const K = { on: false, root: null, level: null, t: 0, men: [], rows: [], open: 1, dark: 0, beat: 0, was: 0, blown: 0, B: {} };
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const jakkuNow = () => ({ on: K.on, t: CLOCK.t, u: K.B.u, storm: K.B.k, wall: K.B.wall, lie: SHIFT.k, open: K.open, dark: K.dark, blown: K.blown, men: K.men.map(m => ({ id: m.id, x: m.at[0], y: m.y, z: m.at[1], up: !!(m.F && m.F.g.visible) })), folk: K.rows.reduce((n, r) => n + r.at.length, 0),
  posts: CREWS.now(), ride: player.ride ? player.ride.kind : null, torch: torchNow(), sights: sights().map(s => ({ id: s.id, line: s.line })), ropes: ROPES.map(r => ({ id: r.id, down: down(r) })), found: Object.keys(zoneMemo(KEY).looks || {}) });   // (tests)

const SANDS = { BEATS: [], WATCH: { rest: 60, cap: {}, cool: 1, word: 0, drain: 1, reach: 0, range: 0, clear: 0, drop: 0 }, kicker: 'JAKKU', beam: () => CLOCK.t, setBeam: (v) => { if (Math.abs(v - CLOCK.t) > 0.12) CLOCK.t = v; }, teach: {
  jedi: () => ['GO INSIDE', 'Every wreck here is open somewhere. The big one is standing on her nose: walk on her walls, and climb.'],
  mando: () => ['GO INSIDE', 'Every wreck here is open somewhere. The big one is standing on her nose. She is taller than your fuel.'],
  trooper: () => ['GO INSIDE', 'Every wreck here is open somewhere. The big one is standing on her nose. You know the deck plan. Turn it on its side.'] } };

/* ---------------- under a roof, or not ---------------- */
/* which wreck (x, y, z) is inside of, or null */
export function within(x, y, z){
  if (y < HER.top - 0.6 && Math.abs(x - midX(y)) < wide(y) - 0.4 && Math.abs(z - HER.z) < deep(y) - 0.4) return 'her';
  if (y > BRIDGE.y - 1 && y < BRIDGE.y + BRIDGE.h && Math.abs(x - midX(BRIDGE.y)) < BRIDGE.room[0] && z > HER.z && z < HER.z + BRIDGE.room[2]) return 'her';
  if (y < HOLD.h && Math.abs(x - HOLD.x) < HOLD.hx && Math.abs(z - HOLD.z) < HOLD.hz) return 'hold';
  if (y < CORE.h + 1 && Math.hypot(x - CORE.x, z - CORE.z) < CORE.r - 2) return 'core';
  if (y < RED.h - 0.6 && Math.abs(x - RED.x) < RED.hx && Math.abs(z - RED.z) < RED.hz) return 'red';
  if (y < 4.6 && Math.abs(x - WALKER[0]) < 8 && Math.abs(z - WALKER[1]) < 3.4) return 'walker'; return null;
}
/* how much of the wind gets to somebody there: 0 inside, a little behind anything taller than they are to the west */
const bared = (p) => within(p.x, p.y + 0.4, p.z) ? 0 : segBlockedTall(p.x - BREATH.lee, p.z, p.x, p.z, p.y + 1.7) ? 0.3 : 1;

/* ---------------- the breath ---------------- */
function breath(dt){
  const B = breathAt(CLOCK.t, K.B), me = playerPos(), u = B.u, was = K.was; K.was = u;
  if (Math.abs(B.lie - SHIFT.k) > 1e-5){ const end = B.lie === 0 || B.lie === 1; if (end || Math.abs(B.lie - SHIFT.k) > 0.02){ SHIFT.k = B.lie; SHIFT.v++; stepSand(B.lie); if (end || Math.abs(B.lie - (K.told ?? -1)) > 0.12){ K.told = B.lie; solidsChanged(); } } }
  if (was < BREATH.horn && u >= BREATH.horn && u < BREATH.horn + 3){ K.horns = (K.horns || 0) + 1; event('stormhorn', V3(TOWN[0], 30, TOWN[1])); showBanner('THE BREATH OF R\'IIA', K.horns === 1 ? 'The wind is coming, out of the west, and it is bringing the desert with it. Get inside something.' : 'The wind is coming. Get inside something.', K.horns === 1 ? 6 : 3, { kicker: 'JAKKU' }); }
  if (was < BREATH.end && u >= BREATH.end && u < BREATH.end + 3){ K.blown++; showBanner('THE SAND HAS MOVED', K.blown === 1 ? 'What was buried is open. What was open is buried. That is how it goes here, every time.' : B.lie > 0.5 ? 'Something red is showing, east of the road.' : 'The old doors are open again.', K.blown === 1 ? 6 : 3.4, { kicker: 'JAKKU' }); }
  // what of it gets to you, and what it does
  if ((K.look = (K.look || 0) - dt) <= 0){ K.look = 0.2; K.to = bared(me); K.in = within(me.x, me.y + 0.4, me.z); } K.open += ((K.to ?? 1) - K.open) * Math.min(1, dt * 3); K.dark += ((K.in && K.in !== 'walker' ? 1 : 0) - K.dark) * Math.min(1, dt * 2.4);
  const near = B.wall != null ? clamp(1 - Math.abs(me.x - B.wall) / 420, 0, 1) : 0, loud = Math.max(near * 0.7, B.k) * (0.45 + 0.55 * K.open); if (loud > 0.03) going('gale', V3(me.x - 3, me.y + 1, me.z), loud, 1.3); const bite = B.k * K.open;
  if (bite > 0.1) G.shake = Math.max(G.shake, 0.07 * bite);
  if (bite > 0.6 && player.hp > 0 && !player.downed && !(player.ride && player.ride.safe) && !G.cutscene){ if ((K.beat -= dt) <= 0){ K.beat = BREATH.beat; const least = maxHp() * BREATH.floor; if (player.hp > least){ player.hp = Math.max(least, player.hp - BREATH.hurt); sfx(900, 0.08, 'sawtooth', 0.03, 300); } if (!K.warned){ K.warned = true; showBanner('GET INSIDE', 'Or get a wall between you and the west.', 3, { kicker: 'THE WIND' }); } } } else K.beat = Math.min(K.beat, 0.6);
  // the light: less of it inside, and brown while it blows
  const s = B.k, d = K.dark, f = glare(), m = Math.max(s, d, f); if (m > 0.004){ Object.assign(MOOD, { k: 1, fill: (1 - 0.3 * d - 0.22 * s * (1 - d * 0.5)) * (1 - 0.3 * f), sun: (1 - 0.86 * s) * (1 - 0.72 * f), sky: 1 - 0.74 * f, rim: 1 - 0.6 * m, fog: s > 0.01 ? BROWN(s) : f > 0.01 ? DUSK(f) : null, near: 1 - 0.985 * s, far: 1 - (0.955 - 0.03 * d) * s }); K.mood = true; } else if (K.mood){ K.mood = false; setMood(null); }
  stepStorm(B, K.open, CLOCK.t); if (d > 0.05){ K.lamp ||= holdPoolLight(0xffcf94, 0, 26); if (K.lamp){ K.lamp.position.set(me.x - Math.sin(G.yaw) * 1.2, me.y + 3.2, me.z - Math.cos(G.yaw) * 1.2); K.lamp.intensity = LAMP * d; } } else douse();   // (a lamp of your own, where there are no windows)
}
const _e = new THREE.Color(), DUSK = (k) => _e.setHex(0xe8ccae).lerp(_b.setHex(0x343a5c), k * 0.86).getHex();   // (beside that, the sun is not much)
const LAMP = 26, douse = () => { if (K.lamp){ releasePoolLight(K.lamp); K.lamp = null; } };
const _a = new THREE.Color(), _b = new THREE.Color(); const BROWN = (k) => _a.setHex(0xe8ccae).lerp(_b.setHex(0xb07c4c), k).getHex();

/* ---------------- the ropes ---------------- */
const down = (r) => !r.let || !!(zoneMemo(KEY).ropes || {})[r.id];
function letDown(r){ noteZone(KEY, 'ropes', r.id); hangRope(r.id, true); SFX.dash(); sfx(180, 0.5, 'sawtooth', 0.05, 60); showBanner('THE ROPE IS DOWN', 'All the way to the sand. It will still be here tomorrow: that is the only rule they have.', 4, { kicker: r.to }); }
function climb(r, up){
  const p = playerPos(), [fx, fz] = r.foot, [tx, tz] = r.top, y0 = Math.max(r.y0, landY(fx, fz)), h = r.y1 - y0, time = 0.9 + h / 17, y1 = r.y1 + 0.02;
  startRide({ kind: 'winch', x0: p.x, y0: p.y, z0: p.z, line: V3(fx, r.y1 + 3.6, fz), jump: () => true, off(q, why){ player.moveVel.set(0, 0, 0); if (why === 'done'){ SFX.land(0.25); puff(V3(p.x, p.y + 0.1, p.z), 0xd8b488, 0.7, 0.3); } },
    step(q, dt, pp){
      const k = q.t / time, out = smooth(k / 0.12), inn = smooth((k - 0.88) / 0.12), mid = smooth((k - 0.04) / 0.86), ex = up ? tx : fx, ez = up ? tz : fz;
      pp.x = q.x0 + (fx - q.x0) * out + (ex - fx) * inn; pp.z = q.z0 + (fz - q.z0) * out + (ez - fz) * inn; pp.y = up ? q.y0 + (y1 + 0.4 - q.y0) * mid - 0.4 * inn : q.y0 + (y0 + 0.02 - q.y0) * mid; return k >= 1;
    } });
  sfx(300, 0.06, 'square', 0.05, 180); SFX.dash();
}

/* ---------------- what F would do from here ---------------- */
for (const k in DRESS) BODY.dress['jakku:' + k] = DRESS[k];
const ASK = new Set(JAKKU_QUESTS.map(q => q.giver.body));   // (those who ask for something are game/zone-quests.js's)
const now = (part, id) => !isLit() ? null : areAwake() && AFTER.woke[part][id] || AFTER[part][id];
const sights = () => isLit() ? SIGHTS.map(s => { const n = now('sights', s.id); return n ? { ...s, line: n, byHero: null } : s; }) : SIGHTS;
const nextLine = (m) => { const own = m[asSix() && m.six ? 'six' : G.hero], L = now('say', m.id) || (own ? [own, ...m.say] : m.say); return L[m.n++ % L.length]; };
EXTRAS.push({
  pick(){
    if (!K.on || G.zone !== KEY || player.ride) return null; const me = playerPos(); let out = null, bd = REACH;
    const near = (x, z, y, r, f) => { if (Math.abs(me.y - y) > 2.4) return; const d = Math.hypot(x - me.x, z - me.z) + REACH - r; if (d < bd){ bd = d; out = f(); } };
    for (const r of ROPES){ if (r.up){ near(...r.foot, r.y0, 2.6, () => ({ words: 'CLIMB OUT', tap: () => climb(r, true) })); continue; }
      if (!down(r)){ near(...r.top, r.y1, 2.8, () => ({ words: 'KICK THE ROPE DOWN', tap: () => letDown(r) })); continue; }
      near(...r.foot, landY(...r.foot), 2.8, () => ({ words: 'CLIMB THE ROPE · ' + r.to, tap: () => climb(r, true) })); near(...r.top, r.y1, 2.6, () => ({ words: 'SLIDE DOWN THE ROPE', tap: () => climb(r, false) })); }
    for (const m of K.men) near(m.at[0], m.at[1], m.y, REACH, () => ({ words: 'TALK · ' + m.who, tap(){ const say = nextLine(m); m.talkT = 2 + say.length * 0.05; comms({ who: m.who, say }, { now: true, talk: true, remote: true }); } }));
    for (const s of sights()) near(s.at[0], s.at[1], s.y || 0, REACH + 0.6, () => ({ words: s.label, tap: () => look(s) }));
    return out;
  },
  marks: () => K.on && G.zone === KEY ? [...SIGHTS.filter(s => (zoneMemo(KEY).looks || {})[s.id]).map(s => ({ x: s.at[0], z: s.at[1], kind: 'spot', label: s.title })), ...ROPES.filter(r => r.let && down(r)).map(r => ({ x: r.foot[0], z: r.foot[1], kind: 'spot', label: 'ROPE · ' + r.to }))] : [],
});
function look(s){
  const first = noteZone(KEY, 'looks', s.id), own = s.byHero && s.byHero[asSix() && s.byHero.six ? 'six' : G.hero];
  if (first){ SFX.reward && SFX.reward(1); motes(V3(s.at[0], (s.y || 0) + 1, s.at[1]), 0xffd8a0, 18, 1.2); }
  showBanner(s.title, s.line + (own ? ' ' + own : ''), 7.5, { kicker: first ? 'FOUND' : 'JAKKU' });
}

/* ---------------- the crews (game/posts.js) ---------------- */
const CREWS = makePosts({ list: POSTS, tune: POST, y: (p) => p.floor ? FLOOR[p.floor].y : 0, on: (p, x, z, m) => p.floor ? onFloor(FLOOR[p.floor], x, z, m) : inRoom(p.room, x, z, m), live: () => !isLit(), open: (p) => p.id !== 'core' || !coreShut() });
/* that floor of hers has heard something · nobody of theirs is in her any more (game/jakku-torch.js) */
export const crewsHear = (id) => CREWS.hears(p => p.id === id, true), emptyCrews = () => CREWS.empty();
const strays = makeStrays();

/* ---------------- the town ---------------- */
const COATS = [0xffffff, 0xf0e0c0, 0xe8c8a0, 0xd8c8b0, 0xc8d0d0];
const KNOTS = [[TOWN[0], TOWN[1]], [TOWN[0] - 10, TOWN[1] - 1], [-62, -127], [-68, -134], [-54, -130], [TOWN[0] + 14, TOWN[1] + 12], [TOWN[0] - 24, TOWN[1] + 20], [TOWN[0] - 20, TOWN[1] - 22], [-14, 286], [13.6, 10.4]];
const WALKS = [[[-36, -46], [-88, -112]], [[3, 250], [2.4, 60]], [[-3, 80], [-3.4, 240]], [[-96, -124], [-124, -158]], [[-60, 107], [-6, 107]]];
function townsfolk(){
  const R = rng(9041), out = [], home = isLit() ? HOMES : []; for (let i = 0; i < TOWNSFOLK; i++){ const base = { look: R() * LOOKS | 0, k: R() * 10, size: 0.92 + R() * 0.12, tone: COATS[R() * COATS.length | 0] }; if (i < home.length * 2){ const [x, z, y] = home[i >> 1], a = i * 2.4; out.push({ ...base, x: x + Math.sin(a) * 0.8, z: z + Math.cos(a) * 0.8, y, yaw: a + (i % 2 ? 0 : Math.PI) }); continue; } if (i % 5 === 4){ const w = WALKS[(i / 5 | 0) % WALKS.length]; out.push({ ...base, w, l: Math.hypot(w[1][0] - w[0][0], w[1][1] - w[0][1]), s: R(), x: w[0][0], z: w[0][1], y: 0 }); continue; }
    for (let q = 0; q < 40; q++){ const [cx, cz] = KNOTS[(i + (q >> 2)) % KNOTS.length], a = R() * 6.283, r = 1.7 + R() * 1.8, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (groundAt(x, z, 0.6) > 0.4 || segBlockedTall(cx, cz, x, z, 1) || out.some(p => Math.hypot(p.x - x, p.z - z) < 1.2) || [...FOLK, ...SIGHTS].some(m => !m.y && Math.hypot(m.at[0] - x, m.at[1] - z) < 2.4)) continue; out.push({ ...base, x, y: 0, z, yaw: Math.atan2(cx - x, cz - z) }); break; } }
  return out;
}
/* where everybody is now (game/jakku-torch.js, once she is lit) */
export function moveFolk(){ if (!K.on) return; const all = townsfolk(); for (const r of K.rows) for (const p of r.at){ const q = all.shift(); if (!q) break; Object.assign(p, { w: null, now: undefined }, q, { look: p.look, tone: p.tone }); } }
const man = (m) => { const F = castFigure(m.who, DRESS[m.id], { scene: true, empty: true }); F.g.position.set(m.at[0], m.y, m.at[1]); F.g.rotation.y = m.face; K.root.add(F.g); return F; };

export function startJakku(key){
  if (K.mood){ K.mood = false; setMood(null); } douse(); K.on = false; K.root = null; K.men = []; K.rows = []; CREWS.stop(); startTorch(false); if (key !== KEY) return; startWatch(true, SANDS);
  Object.assign(K, { on: true, t: 0, level: shared.arenaLevel, open: 1, to: 1, dark: 0, in: null, beat: 0, was: BREATH.first, blown: 0, horns: 0, warned: false, look: 0, told: null }); K.root = new THREE.Group(); K.root.name = 'jakku-people'; K.root.userData.noBake = true; shared.arenaGroup.add(K.root);
  CLOCK.t = 0; SHIFT.k = breathAt(0, K.B).lie; SHIFT.v++; stepSand(SHIFT.k); stepStorm(K.B, 1, 0); startTorch(true); solidsChanged(); CREWS.start(); for (const r of ROPES) hangRope(r.id, down(r));
  const all = townsfolk(); for (let i = 0; i < LOOKS; i++){ const at = all.filter(p => p.look === i), C = crowdOf(null, Math.max(1, at.length), { body: () => buildCivilian('prisoner', i), id: 'jakku' + i, clips: FOLK_CLIPS, cell: FINE }); at.forEach((p, j) => C.tone(j, p.tone)); K.root.add(C.group); K.rows.push({ C, at }); }
  K.men = FOLK.filter(m => !ASK.has('jakku:' + m.id)).map(m => ({ ...m, y: m.y || 0, F: null, n: 0, talkT: 0 }));
}

/* once a frame (game/zone.js) */
export function updateJakku(dt){
  if (!K.on || shared.arenaLevel !== K.level || !(dt > 0)) return; K.t += dt; CLOCK.t += dt; breath(dt); strays(dt); if (!G.coopGuest) CREWS.update(dt);
  const me = playerPos(), away = K.B.u > BREATH.horn + 6 && K.B.u < BREATH.end - 1; let built = false; if ((K.fear = (K.fear || 0) - dt) <= 0){ K.fear = 0.5; const loud = enemies.filter(e => !e.dead && !unaware(e)).map(e => e.group.position); for (const r of K.rows) for (const p of r.at) p.scared = loud.some(g => Math.hypot(g.x - p.x, g.z - p.z) < 13 && g.y < 5); }
  if (!K.droids || !K.droids.parent) K.droids = shared.arenaGroup.getObjectByName('jakku-droids'); if (K.droids) K.droids.visible = Math.hypot(me.x - CORE.x, me.z - CORE.z) < 95;   // (four thousand of them, and you only see them from inside)
  updateTorch(dt);
  for (const r of K.rows){ r.C.step(dt); r.at.forEach((p, i) => { if (away && !p.y){ r.C.set(i, p.x, -90, p.z, 0, 'stand', 0, p.size); return; }   // (indoors, till it has gone by)
    if (p.w){ const T = p.l / 1.35, u = ((K.t / T + p.s * 2) % 2 + 2) % 2, back = u > 1, q = back ? 2 - u : u, [a, b] = p.w; p.x = a[0] + (b[0] - a[0]) * q; p.z = a[1] + (b[1] - a[1]) * q; const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]) + (back ? Math.PI : 0); r.C.set(i, p.x, landY(p.x, p.z), p.z, yaw, 'walk', K.t * 1.35 / r.C.look.strides.walk + p.k, p.size); return; }
    const c = (K.t * 0.06 + p.k) % 1, d = Math.hypot(me.x - p.x, me.z - p.z); let yaw = p.yaw; if (d < 4 && Math.abs(me.y - p.y) < 3) yaw = Math.atan2(me.x - p.x, me.z - p.z); p.now ??= yaw; p.now += Math.atan2(Math.sin(yaw - p.now), Math.cos(yaw - p.now)) * Math.min(1, dt * 4);
    r.C.set(i, p.x, p.y || landY(p.x, p.z), p.z, p.now, p.scared ? 'cower' : c < 0.35 ? 'talk' : c < 0.7 ? 'stand' : 'look', K.t * 0.7 + p.k, p.size); }); r.C.flush(); }
  for (const m of K.men){
    const d = Math.hypot(m.at[0] - me.x, m.at[1] - me.z) + Math.max(0, Math.abs(m.y - me.y) - 14);
    if (!m.F){ if (d > NEAR || built) continue; built = true; m.F = man(m); }
    m.F.g.visible = d < NEAR + 8; if (!m.F.g.visible) continue;
    m.talkT = Math.max(0, m.talkT - dt); m.F.talk = m.talkT > 0 || commsSpeaker() === m.who;
    m.F.look = (d < TURN && Math.abs(me.y - m.y) < 4) || m.talkT > 0 ? { x: me.x, z: me.z } : { x: m.at[0] + Math.sin(m.face) * 4, z: m.at[1] + Math.cos(m.face) * 4 }; if (d < 30) stepFigure(m.F, dt);
  }
}

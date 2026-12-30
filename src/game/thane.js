// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THANE, THE HIGH FOREST (data/zone-thane.js): the ways up and along (the hoists and the long ropes, for any hero), the people who live up
// there, the places worth finding, and the trappers underneath, who see anybody on the ground and nobody over their heads (their eyes are
// game/kheldar-watch.js, given Thane's own numbers).
//
// A thing here is on one floor or the other, so everything you can use is measured in height as well. Nothing here fights and nothing is
// shared: in a party every screen has its own people, and a hero's rope goes to the others as the Mandalorian's cable does (net/partner.js `ln`).

import * as THREE from 'three';
import { G, keys, player, shared } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { startRide, endRide } from '../player/ride.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { motes, puff, sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { showBanner } from '../ui/banners.js';
import { rng } from '../world/shapes.js';
import { gapsOf, hoistLay, hutLay, ropeLay } from '../world/zones/thane-kit.js';
import { BEATS, DECK, FOLK, HOIST, ROOTS, ROPE, SIGHTS, VILLAGE, WATCH } from '../data/zone-thane.js';
import { DRESS } from '../data/thane-dress.js';
import { castFigure, stepFigure } from './cast.js';
import { strands } from './routes/highline.js';
import { BODY, EXTRAS } from './zone-quests.js';
import { THANE_QUESTS, AFTER } from '../data/thane-quests.js';
import { dusk, huntNow, startHunt, theyLeft, updateHunt } from './thane-hunt.js';
import { MOOD, setMood } from '../world/atmosphere.js';
import { startWatch, watchNow } from './kheldar-watch.js';
import { noteZone, zoneMemo } from './profile.js';
import { comms, commsSpeaker } from './story.js';

const KEY = 'thane', NEAR = 46, REACH = 2.8, TURN = 7, HANG = 2.9, FINE = [0.034, 0.028], LOOKS = 4;
const K = { on: false, root: null, level: null, t: 0, men: [], rows: [] };
const P = new THREE.Vector3(), Q = new THREE.Vector3(), smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const thaneNow = () => ({ on: K.on, men: K.men.map(m => ({ id: m.id, x: m.at[0], z: m.at[1], y: m.y || 0, up: !!(m.F && m.F.g.visible) })), folk: K.rows.reduce((n, r) => n + r.at.length, 0), ride: player.ride ? player.ride.kind : null, dark: K.dark || 0, found: Object.keys(zoneMemo(KEY).looks || {}), hunt: huntNow(), watch: watchNow() });   // (tests)

const TEACH = (t) => () => ['STAY OFF THE GROUND', t];
const TRAP = { BEATS, WATCH, kicker: 'THANE', cry: 'horn', lost: 'They are looking at your tracks. Nobody has looked up.', found: 'Fight, or get above them.', teach: {
  jedi: TEACH('The trappers see anybody who walks under the trees. They never look up. The first stair is ahead, on the left.'), mando: TEACH('The trappers shoot what they see on the ground. Get up on the ropes and they will not see you at all.'), trooper: TEACH('They track. They do not look up. Get on the high road and you can walk straight over them.') } };

/* ---------------- the hoists ---------------- */
function hoist(h, up){
  const p = playerPos(), { d, foot: [fx, fz], top: [tx, tz] } = h, y1 = d.y + 0.02;
  startRide({ kind: 'winch', x0: p.x, y0: p.y, z0: p.z, line: V3(fx, d.y + 3.4, fz), jump: () => true, off(r, why){ player.moveVel.set(0, 0, 0); if (why === 'done'){ SFX.land(0.25); puff(V3(p.x, p.y + 0.1, p.z), 0xb8a88e, 0.7, 0.3); } },
    step(r, dt, pp){
      const k = r.t / HOIST.time, out = smooth(k / 0.2), inn = smooth((k - 0.8) / 0.2), mid = smooth((k - 0.06) / 0.78), ex = up ? tx : fx, ez = up ? tz : fz;
      pp.x = r.x0 + (fx - r.x0) * out + (ex - fx) * inn; pp.z = r.z0 + (fz - r.z0) * out + (ez - fz) * inn; pp.y = up ? r.y0 + (y1 + 0.35 - r.y0) * mid - 0.35 * inn : r.y0 + (0.02 - r.y0) * mid; return k >= 1;
    } });
  sfx(300, 0.06, 'square', 0.05, 180); SFX.dash();
}

/* ---------------- the long ropes ---------------- */
function take(r, from){   // from: 0 at its first post, 1 at its other
  const p = playerPos(), dir = from ? -1 : 1, k0 = from ? 1 : 0; r.at(k0, P);
  startRide({ kind: 'line', rope: r, dir, s: 0, v: 5, dx: r.ux * dir, dz: r.uz * dir, sway: 0, swayV: 0, ox: p.x - P.x, oy: p.y - (P.y - HANG), oz: p.z - P.z, line: P.clone(), jump: letGo, off: offRope, step: along });
  sfx(900, 0.07, 'square', 0.05, 500); SFX.dash();
}
function along(m, dt, pp){
  const r = m.rope, u = m.s / r.len, k = m.dir > 0 ? u : 1 - u, was = m.v; r.at(clamp(k + m.dir * 0.02, 0, 1), Q); r.at(k, P); const fall = clamp((P.y - Q.y) / (0.02 * r.len), -0.2, 0.2);   // (+: downhill)
  const top = (ROPE.slow + (ROPE.speed - ROPE.slow) * clamp(0.5 + fall * 5, 0, 1)) * (keys['s'] ? 0.4 : 1), left = r.len - m.s;
  m.v = Math.max(3, Math.min(top, 3 + Math.sqrt(40 * Math.max(0, left - 0.6)), m.v + ROPE.accel * dt)); m.s += m.v * dt; const done = m.s >= r.len;
  r.at(m.dir > 0 ? Math.min(1, m.s / r.len) : Math.max(0, 1 - m.s / r.len), P); m.line.copy(P); const e = 1 - smooth(m.t / 0.2);
  if (done){ const d = m.dir > 0 ? r.b : r.a; pp.set(P.x, d.y + 0.02, P.z); return true; }
  pp.set(P.x + m.ox * e, P.y - HANG + m.oy * e, P.z + m.oz * e);
  const want = 0.3 * m.v / ROPE.speed + clamp((m.v - was) / Math.max(dt, 1e-3) / ROPE.accel, -1, 1) * 0.22; m.swayV += ((want - m.sway) * 60 - m.swayV * 7) * dt; m.sway += m.swayV * dt;
  if (Math.random() < dt * m.v * 0.5) sparks(P, 0xd8c090, 1, 3, { dir: V3(-m.dx, -0.2, -m.dz), cone: 0.5, life: 0.2, size: 0.16 });
  return false;
}
function letGo(m){ if (m.t > 0.15) endRide('jump'); return true; }
function offRope(m, why){
  if (why === 'done'){ player.moveVel.set(m.dx * 2, 0, m.dz * 2); SFX.land(0.25); puff(V3(playerPos().x, playerPos().y + 0.1, playerPos().z), 0xb8a88e, 0.7, 0.3); return; }
  if (!player.slamming) player.moveVel.set(m.dx * m.v * 0.7, 0, m.dz * m.v * 0.7); if (why === 'jump'){ player.vy = 3; sfx(700, 0.06, 'square', 0.04, 1200); }
}

/* ---------------- what F would do from here ---------------- */
for (const k in DRESS) BODY.dress['thane:' + k] = DRESS[k];
const ASK = new Set(THANE_QUESTS.map(q => q.giver.body));   // (those are game/zone-quests.js's)
const nextLine = (m) => { const own = m[G.hero], L = theyLeft() && AFTER.say[m.id] ? AFTER.say[m.id] : own ? [own, ...m.say] : m.say, i = m.n++; return L[i % L.length]; };
EXTRAS.push({
  pick(){
    if (!K.on || G.zone !== KEY || player.ride) return null; const me = playerPos(), level = (y) => Math.abs(me.y - (y || 0)) < 2.4; let out = null, bd = REACH;
    const near = (x, z, y, r, f) => { if (!level(y)) return; const d = Math.hypot(x - me.x, z - me.z) + REACH - r; if (d < bd){ bd = d; out = f(); } };
    for (const h of hoistLay){ near(...h.foot, 0, HOIST.reach, () => ({ words: 'TAKE THE HOIST UP', tap: () => hoist(h, true) })); near(...h.top, h.d.y, HOIST.reach, () => ({ words: 'TAKE THE HOIST DOWN', tap: () => hoist(h, false) })); }
    for (const r of ropeLay) for (const [A, d, o, i] of [[r.A, r.a, r.b, 0], [r.B, r.b, r.a, 1]]) near(A[0], A[2], d.y, ROPE.reach, () => ({ words: 'TAKE THE LONG ROPE ' + way(o.x - d.x, o.z - d.z), tap: () => take(r, i) }));
    for (const m of K.men) near(m.at[0], m.at[1], m.y, REACH, () => ({ words: 'TALK · ' + m.who, tap(){ const say = nextLine(m); m.talkT = 2 + say.length * 0.05; comms({ who: m.who, say }, { now: true, talk: true, remote: true }); } }));
    for (const s of SIGHTS) near(s.at[0], s.at[1], s.y, REACH + 0.6, () => ({ words: s.label, tap: () => look(s) }));
    return out;
  },
  marks: () => K.on && G.zone === KEY ? SIGHTS.filter(s => (zoneMemo(KEY).looks || {})[s.id]).map(s => ({ x: s.at[0], z: s.at[1], kind: 'spot', label: s.title })) : [],
});
const way = (x, z) => ['SOUTH', 'SOUTH-EAST', 'EAST', 'NORTH-EAST', 'NORTH', 'NORTH-WEST', 'WEST', 'SOUTH-WEST'][Math.round(Math.atan2(x, z) / (Math.PI / 4) + 8) % 8];
function look(s){
  const first = noteZone(KEY, 'looks', s.id), own = s.byHero && s.byHero[G.hero];
  if (first){ SFX.reward && SFX.reward(1); motes(V3(s.at[0], (s.y || 0) + 1, s.at[1]), 0xffd070, 18, 1.2); }
  const now = theyLeft() && AFTER.sights[s.id]; showBanner(s.title, now || s.line + (own ? ' ' + own : ''), 7.5, { kicker: first ? 'FOUND · ' + Object.keys(zoneMemo(KEY).looks).length + ' OF ' + SIGHTS.length : 'THANE' });
}

/* ---------------- the people up there ---------------- */
const COATS = [0xb8a080, 0x8c9c6c, 0xa87c58, 0x7c9088, 0xc0a868];
/* where the village stands about: by the rails and in twos, off every gap, hut, trunk and person with something to say */
function places(){
  const R = rng(5150), out = []; const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (const [id, n] of VILLAGE){ const d = DECK[id], gaps = gapsOf(d); let k = 0;
    for (let i = 0; i < 900 && k < n; i++){
      const a = R() * Math.PI * 2, rail = R() < 0.6, r = rail ? d.R - 1.1 : d.r + 1.6 + R() * (d.R - d.r - 3.4), x = d.x + Math.sin(a) * r, z = d.z + Math.cos(a) * r;
      if (gaps.some(([g, w]) => near(g, a) < w + 1.4 / d.R) || hutLay.some(h => h.d === d && Math.hypot(h.x - x, h.z - z) < h.r + 1) || out.some(p => p.d === d && Math.hypot(p.x - x, p.z - z) < 1.5) || [...FOLK, ...SIGHTS].some(p => p.y && Math.hypot(p.at[0] - x, p.at[1] - z) < 2.4)) continue;
      const pair = !rail && k + 1 < n && R() < 0.7; out.push({ d, x, y: d.y, z, yaw: rail ? a : R() * 6.28, look: R() * LOOKS | 0, k: R() * 10, talk: pair, size: R() < 0.2 ? 0.72 : 0.94 + R() * 0.1, tone: COATS[R() * COATS.length | 0] }); k++;
      if (pair){ const p = out.at(-1); out.push({ ...p, x: x + Math.sin(p.yaw) * 1.15, z: z + Math.cos(p.yaw) * 1.15, yaw: p.yaw + Math.PI, look: (p.look + 1) % LOOKS, k: p.k + 0.5, size: 0.97, tone: COATS[R() * COATS.length | 0] }); k++; }
    } }
  return out;
}
const man = (m) => { const F = castFigure(m.who, DRESS[m.id], { scene: true, empty: true }); F.g.position.set(m.at[0], m.y || 0, m.at[1]); F.g.rotation.y = m.face; K.root.add(F.g); return F; };

export function startThane(key){
  K.on = false; K.root = null; K.men = []; K.rows = []; startHunt(false); if (key !== KEY) return; startWatch(true, TRAP);
  Object.assign(K, { on: true, t: 0, dark: 0, dim: false, level: shared.arenaLevel }); K.root = new THREE.Group(); K.root.name = 'thane-people'; K.root.userData.noBake = true; shared.arenaGroup.add(K.root);
  const all = places(); K.rows = Array.from({ length: LOOKS }, (_, i) => { const at = all.filter(p => p.look === i), C = crowdOf(null, Math.max(1, at.length), { body: () => buildCivilian('townsfolk', i), id: 'thane' + i, clips: FOLK_CLIPS, cell: FINE }); at.forEach((p, j) => C.tone(j, p.tone)); K.root.add(C.group); return { C, at }; });   // (taken here, behind the loading screen)
  K.men = FOLK.filter(m => !ASK.has('thane:' + m.id)).map(m => ({ ...m, F: null, n: 0, talkT: 0 })); startHunt(true);
}

/* UNDER THE DARK ROOTS the light stops: it goes down with you as you walk in, and it is day again up in the branches */
const DARK = { fill: 0.4, sun: 0.1, sky: 0.3, rim: 0.7, fog: 0x173a38, nearTo: 10, farTo: 190 };
function gloom(me, dt){
  const want = Math.max(dusk(me), smooth((86 - Math.hypot(me.x - ROOTS[0], me.z - ROOTS[1])) / 46) * (1 - smooth((me.y - 7) / 9))); K.dark += (want - K.dark) * Math.min(1, dt * 1.6); if (K.dark < 0.004) K.dark = want ? K.dark : 0;
  if (K.dark > 0 && !K.dim){ K.dim = true; setMood(DARK); } if (K.dim) MOOD.k = K.dark; if (K.dim && !K.dark){ K.dim = false; setMood(null); }
}

/* once a frame (game/zone.js) */
export function updateThane(dt){
  if (!K.on || shared.arenaLevel !== K.level) return; strands(); if (!(dt > 0)) return;
  const me = playerPos(); K.t += dt; let built = false; updateHunt(dt); gloom(me, dt);
  if (Math.hypot(me.x, me.z) < 170) for (const r of K.rows){ r.C.group.visible = true; r.C.step(dt); r.at.forEach((p, i) => { const c = (K.t * 0.07 + p.k) % 1, d = Math.hypot(me.x - p.x, me.z - p.z), up = d < 5 && Math.abs(me.y - p.y) < 3; let yaw = p.yaw; if (up && !p.talk) yaw = Math.atan2(me.x - p.x, me.z - p.z); p.now ??= yaw; p.now += Math.atan2(Math.sin(yaw - p.now), Math.cos(yaw - p.now)) * Math.min(1, dt * 4); r.C.set(i, p.x, p.y, p.z, p.now, p.talk ? (c < 0.5 ? 'talk' : 'stand') : c < 0.6 ? 'stand' : 'look', K.t * 0.7 + p.k, p.size); }); r.C.flush(); }
  else for (const r of K.rows) r.C.group.visible = false;
  for (const m of K.men){
    const d = Math.hypot(m.at[0] - me.x, m.at[1] - me.z);
    if (!m.F){ if (d > NEAR || built) continue; built = true; m.F = man(m); }
    m.F.g.visible = d < NEAR + 8; if (!m.F.g.visible) continue;
    m.talkT = Math.max(0, m.talkT - dt); m.F.talk = m.talkT > 0 || commsSpeaker() === m.who;
    m.F.look = (d < TURN && Math.abs(me.y - (m.y || 0)) < 4) || m.talkT > 0 ? { x: me.x, z: me.z } : { x: m.at[0] + Math.sin(m.face) * 4, z: m.at[1] + Math.cos(m.face) * 4 }; if (d < 30) stepFigure(m.F, dt);
  }
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A STEP, A DASH, A FLIP, A LANDING: what they do to the place (amounts: data/dash-look.js). The boots say when. As one pushes off, the
   floor's dust goes the other way; as one comes down, a little is pressed out ahead of it; as one slides, it draws a line of it and
   scrapes the ground. The Force adds the air: pressed out of the way where he sets off, streaming past, closing behind him.
   Nothing here knows about damage or safety, and nothing is made while it runs but what fx/airflow.js makes of a streak.

     floorFx(dt, D)          this frame's boots (`player._dash`: player/anim/dash-feet.js)
     windFx(dt, fl, pp, v)   the air past him in a keyed move (`player.flip`)
     scuff(at, dx, dz, S)    dust thrown one way off one spot
     dragFx(K, dt, at, vx, vz, S)   something slid along the floor. K: { slid } kept by whoever asks
     springFx, airDashFx, wallFx, throwFx, downFx   the second jump, a dash begun in the air, a kick off a wall, thrown into a dive or a roll, coming down

   In co-op each of these moments is noted as it is drawn (`SAID`), and a partner's browser draws it again where it happened, in that
   hero's colour (`theirFx`: net/partner-moves.js). */

import * as THREE from 'three';
import { V3, rand } from '../utils.js';
import { player, isGunner } from '../state.js';
import { DASH_LOOK as LOOK } from '../data/dash-look.js';
import { qualityLevel } from '../engine/quality.js';
import { bladeColor } from '../player/helpers.js';
import { billow, dustRoll, floorSoil, floorUnder, lightDust } from './billows.js';
import { airRound, trailHands, pressAir, smearPast } from './airflow.js';
import { air, airSoil, rush } from './leap-fx.js';
import { stone } from './force-grand.js';
import { burst } from './particles.js';
import { gust } from './wind.js';
import { track } from './tracks.js';

const UP = V3(0, 1, 0), DOWN = V3(0, -1, 0), BALL = 0.153, TAU = Math.PI * 2;
const mix = (r, k) => r[0] + (r[1] - r[0]) * k;
const _p = V3(), _v = V3(), _q = V3(), _w = V3(), FLOOR = { x: 0, y: 0, z: 0, gx: 0, gz: 0 }, GRIT = { r: 1, g: 1, b: 1 }, WALL = { r: 1, g: 1, b: 1, k: 1 }, _c = new THREE.Color();
const few = n => qualityLevel() === 'low' ? Math.max(1, Math.round(n * 0.6)) : n;
const bare = () => floorSoil().k < 0.4;   // (a metal deck, a polished floor: next to nothing lies on it)
const mine = () => !AS && !player.npc;   // (not a hero the game plays, nor a partner: hand trails and the bent picture are for the one you are)
const gun = () => AS ? AS.gunner : isGunner(), blade = () => AS ? AS.color : isGunner() ? 0xffffff : bladeColor();
const under = () => AS ? AS.y : player.groundY || 0;

/* ---------------- a partner's ---------------- */
let AS = null, said = 0;   // whose it is while a partner's is drawn: { y: the floor under them, color: their blade, gunner }
const STYLES = ['step', 'dash', 'flip'], r2 = n => Math.round(n * 100) / 100;
/* the last few things you did, as [count, what, x, y, z, dx, dz, how]: a push off the floor and a boot down on it (how: which move, and + 0.5 for one that
   skids), a dash in the air, a second jump, a wall, thrown along the floor (how: which move's dust), down from a height (how: how hard) */
export const SAID = { list: [], slid: -1 };
function say(what, at, dx = 0, dz = 0, how = 0){
  if (!mine()) return;
  SAID.list.push({ at: performance.now(), m: [++said, what, r2(at.x), r2(at.y), r2(at.z), r2(dx), r2(dz), r2(how)] }); if (SAID.list.length > 8) SAID.list.shift();
}
/* one of those, drawn as a partner's. v: how they go (m/s) */
export function theirFx(who, m, v){
  const [, what, x, y, z, dx, dz, how] = m, at = _them.set(x, y, z); AS = who; who.y = floorUnder(x, y + 0.3, z, FLOOR).y;
  if (what === 'p') pushFx(STYLES[how] || 'step', at, dx, dz);
  else if (what === 'l') scuff(at, dx, dz, LOOK[STYLES[Math.floor(how)] || 'step'].land, how % 1 ? 0.6 : 1);
  else if (what === 'a') airDashFx(at, dx, dz, v);
  else if (what === 's') springFx(at, v);
  else if (what === 'w') wallFx(at, dx, dz);
  else if (what === 't') throwFx(at, dx, dz, (LOOK[STYLES[how]] || LOOK.flip).push);
  else if (what === 'd') downFx(at, how, v);
  AS = null;
}
/* what goes on meanwhile: the air past them in a dash or a flip (`fl`: { far, evade, t, dur }), and the line a sliding boot draws at `slid` (or null) */
export function theirAir(who, K, dt, fl, at, slid, v){
  AS = who; who.y = floorUnder(at.x, at.y + 0.3, at.z, FLOOR).y;
  if (fl && !who.gunner) windFx(dt, fl, at, v);
  if (slid) dragFx(K, dt, slid, v.x, v.z);
  AS = null;
}
const _them = V3();

// one billow, in words that are used again for the next (fx/billows.js copies what it needs)
const _o = { size: [0, 0], life: 1, op: 1, drag: 4.4, lift: 0.4, floor: null, low: 0.4, soil: null };
function puff(x, y, z, vx, vy, vz, S, w, floor, soil = null, op = 1){
  _o.size[0] = S.size[0] * w; _o.size[1] = S.size[1] * w; _o.life = S.life * rand(0.8, 1.15); _o.op = S.op * op; _o.drag = S.drag ?? 4.4; _o.lift = S.lift ?? 0.4; _o.floor = floor; _o.low = floor ? 0.4 : 0.1; _o.soil = soil;
  billow(_p.set(x, y, z), _v.set(vx, vy, vz), _o);
}
/* dust thrown off one spot on the floor the way (dx, dz), fanned out. carry: [x, z] m/s it keeps of whoever raised it */
export function scuff(at, dx, dz, S, k = 1, carry = null){
  const thin = bare(), n = few(thin ? Math.ceil((S.n || 1) * 0.6) : S.n || 1), op = thin ? 0.4 : 1, F = floorUnder(at.x, at.y, at.z, FLOOR);
  for (let i = 0; i < n; i++){
    const side = n > 1 ? (i + rand(0.2, 0.8)) / n * 2 - 1 : rand(-1, 1), a = side * S.spread, c = Math.cos(a), s = Math.sin(a), x = dx * c + dz * s, z = dz * c - dx * s;
    const sp = rand(S.speed[0], S.speed[1]) * (1 - 0.3 * Math.abs(side)) * k, w = S.vary ? rand(S.vary[0], S.vary[1]) : rand(0.8, 1.25), r = rand(0.04, 0.32);
    puff(at.x + x * r, F.y + F.gx * x * r + F.gz * z * r + 0.07 + 0.1 * w, at.z + z * r, x * sp + (carry ? carry[0] : 0), S.up * rand(0.4, 1.4), z * sp + (carry ? carry[1] : 0), S, w, F, null, op);
  }
}
// a few loose stones off the floor with it, a shade darker than the dust
function flick(at, dx, dz, n){
  const S = floorSoil(); GRIT.r = S.r * 0.55; GRIT.g = S.g * 0.52; GRIT.b = S.b * 0.52;
  for (let i = Math.round(n * (bare() ? 0.4 : 1)); i > 0; i--){
    const a = rand(-0.7, 0.7), c = Math.cos(a), s = Math.sin(a), sp = rand(3, 7);
    stone(at.x + rand(-0.15, 0.15), at.y, at.z + rand(-0.15, 0.15), (dx * c + dz * s) * sp, rand(1.8, 4), (dz * c - dx * s) * sp, rand(0.025, i % 3 ? 0.045 : 0.075), rand(0.35, 0.6), 0, undefined, GRIT);
  }
}
/* something slid along the floor: a puff off its trailing edge for every so many metres, and the ground scraped */
export function dragFx(K, dt, at, vx, vz, S = LOOK.slide){
  const sp = Math.hypot(vx, vz); if (sp < 1.2 || !(dt > 0)) return;
  if (mine()) SAID.slid = performance.now();
  K.slid = (K.slid || 0) + sp * dt; if (K.slid < S.every) return;
  K.slid %= S.every;
  scuff(at, -vx / sp, -vz / sp, S, 0.5 + 0.5 * Math.min(1, sp / 12), [vx * 0.3, vz * 0.3]);
  track(at, Math.atan2(vx, vz), { kind: 'skid', size: 0.5, k: Math.min(0.85, 0.3 + sp * 0.04) });
}

/* ---------------- the boots ---------------- */
const ball = f => _q.set(f.at.x + Math.sin(f.yaw) * BALL, f.at.y, f.at.z + Math.cos(f.yaw) * BALL);
export function floorFx(dt, D){
  if (!(dt > 0)) return;
  const kind = D.flight ? 'flip' : D.far ? 'dash' : 'step', K = LOOK[kind], F = D.F.feet, A = D.a;
  if (!D.fx){   // off: from the boot that has the floor
    D.fx = [{ slid: 0 }, { slid: 0 }];
    const i = A[0].air !== A[1].air ? (A[0].air ? 1 : 0) : D.lead === undefined ? 0 : 1 - D.lead, at = ball(F[i]);
    if (kind === 'flip') at.set(D.x, at.y, D.z);   // (up off both of them)
    say('p', at, D.dx, D.dz, STYLES.indexOf(kind)); pushFx(kind, at, D.dx, D.dz);
  }
  if (D.hit) for (const h of D.hit){
    if (h.kind === 'push') continue;
    const at = ball(F[h.i]); track(F[h.i].at, F[h.i].yaw, { size: 0.44 });
    say('l', at, D.dx, D.dz, STYLES.indexOf(kind) + (h.kind === 'skid' ? 0.5 : 0));
    scuff(at, D.dx, D.dz, K.land, h.kind === 'skid' ? 0.6 : 1);   // (pressed out ahead of it)
  }
  for (let i = 0; i < 2; i++) if (A[i].slide && !A[i].air) dragFx(D.fx[i], dt, ball(F[i]), D.vx, D.vz, K.skid);
}
function pushFx(kind, at, dx, dz){ _set.copy(at); scuff(_set, -dx, -dz, LOOK[kind].push); if (kind === 'dash') setOff(_set, dx, dz); }
const _set = V3();
// the Force behind it: stones with the dust, the air let go of, everything light near him feels it
function setOff(at, dx, dz){
  const S = LOOK.dash; flick(at, -dx, -dz, S.stones);
  if (mine()) pressAir(_p.set(at.x, at.y + 0.6, at.z), S.bend);
  if (S.glow && !gun()) lightDust(_p.set(at.x, at.y + 0.5, at.z), { color: blade(), k: S.glow, r: 2.2, life: 0.35 });
  gust(_p.set(at.x - dx * 0.8, at.y + 0.5, at.z - dz * 0.8), S.gust[0], S.gust[1], 0.35, _w.set(-dx, 0.15, -dz).normalize());
}

/* ---------------- the air ---------------- */
/* past him in a keyed move: streaks and what his hands leave behind; close over a floor, its dust drawn along after him. v: how he goes (m/s) */
const WIND = { wide: [0.55, 1.5], back: 3, lead: 1.1, life: 0.2, w: 0.022, len: 0.55, op: 0.42, keep: 0.5 };
export function windFx(dt, fl, pp, v){
  const K = fl.far ? LOOK.dash : fl.evade ? LOOK.flip : null; if (!K || !(dt > 0)) return;
  const sp = Math.hypot(v.x, v.z), k = 1 - fl.t / fl.dur; if (k < 0.15 || sp < 8) return;
  const c = air(blade());
  rush(dt, pp, v, c, K.lines * Math.min(1, k * 1.6), WIND);
  if (mine() && K.trail) trailHands(K.trail * Math.min(1, k * 2.5), c);
  if (mine() && K.smear) smearPast(K.smear * Math.min(1, k * 2.2, (sp - 8) / 16), v);
  const W = K.wake; if (!W) return;
  fl.wake = (fl.wake ?? 0.4) + sp * dt / (qualityLevel() === 'low' || bare() ? W.every * 1.6 : W.every); if (fl.wake < 1) return;
  fl.wake %= 1; const y = under(); if (pp.y - y > W.within) return;
  const dx = v.x / sp, dz = v.z / sp, side = (fl.wakeSide = -(fl.wakeSide || 1));   // (off one side of his way and then the other)
  scuff(_q.set(pp.x - dx * 0.5 + dz * side * 0.3, y, pp.z - dz * 0.5 - dx * side * 0.3), dz * side, -dx * side, W, 1, [v.x * 0.22, v.z * 0.22]);
}
// a breath of mist off one spot in the air, pressed out of the way (x, y, z) and behind it: a small torn cloud, never a ring
function breath(at, way, S, n, carry){
  _q.set(way.y, -way.z, way.x).cross(way).normalize(); _w.crossVectors(way, _q);
  for (let i = 0, m = few(n); i < m; i++){
    const a = (i + rand(-0.3, 0.3)) / m * TAU, c = Math.cos(a), s = Math.sin(a), x = _q.x * c + _w.x * s, y = _q.y * c + _w.y * s, z = _q.z * c + _w.z * s, sp = mix(S.speed, (i * 0.62 + 0.1) % 1), b = -rand(0.8, 3.2), r = 0.05 + 0.07 * sp;
    puff(at.x + x * r, at.y + y * r, at.z + z * r, x * sp + way.x * b + carry.x, y * sp + way.y * b, z * sp + way.z * b + carry.z, S, rand(0.7, 1.35), null, airSoil());
  }
}
const _at = V3(), _dir = V3(), _carry = V3();
/* THE SECOND JUMP: the air packed under his boots takes his weight, and gives */
export function springFx(pp, v, hex = blade()){
  say('s', pp); const S = LOOK.spring, c = air(hex); _at.set(pp.x, pp.y + 0.1, pp.z); _carry.set(v.x * 0.45, 0, v.z * 0.45);
  airRound(_at, UP, { n: S.lines, wide: [0.45, 1.3], back: 1.5, lead: 1.1, close: 1.5, life: 0.28, w: 0.032, len: 0.6, op: 0.65, color: c, vel: _carry, over: 0.04 });
  _at.y -= 0.2; breath(_at, UP, S, S.mist, _carry);
  if (mine()) pressAir(_at, S.bend);
  const y = under(), h = pp.y - y;
  if (h < S.from) dustRoll(_at.set(pp.x, y, pp.z), { ...S.wash, op: S.wash.op * (1 - 0.7 * h / S.from) * (bare() ? 0.4 : 1), r0: 0.3, delay: 0.05 });
  gust(_at.set(pp.x, pp.y - 0.3, pp.z), 2.6, 11, 0.35, DOWN);
}
/* A DASH BEGUN IN THE AIR: no floor to throw back, so the air behind him goes */
export function airDashFx(pp, dx, dz, v){
  say('a', pp, dx, dz); const S = LOOK.dash.air, c = air(blade()); _dir.set(dx, 0, dz); _at.set(pp.x - dx * 0.4, pp.y + 1, pp.z - dz * 0.4); _carry.set(v.x * 0.15, 0, v.z * 0.15);
  airRound(_at, _dir, { n: S.lines, wide: [0.5, 1.5], back: 2.2, lead: 1, close: 1.3, life: 0.26, w: 0.03, len: 0.6, op: 0.6, color: c, vel: _carry });
  breath(_at, _dir, S, S.n, _carry);
  if (mine()) pressAir(_at, LOOK.dash.bend);
  gust(_at, 3, 12, 0.35, _w.set(-dx, 0, -dz));
}
/* OFF A WALL at `at`, (nx, nz) the way out of it */
export function wallFx(at, nx, nz){
  say('w', at, nx, nz); const S = LOOK.wall, G = floorSoil(), m = few(S.n); WALL.r = G.r * 0.55 + 0.2; WALL.g = G.g * 0.55 + 0.2; WALL.b = G.b * 0.55 + 0.2;   // (stone or plate, not the ground outside)
  for (let i = 0; i < m; i++){
    const a = (i + rand(-0.3, 0.3)) / m * TAU, s = Math.cos(a), u = Math.sin(a), sp = rand(S.speed[0], S.speed[1]), out = rand(0.6, 1.6);
    puff(at.x + nz * s * 0.2 + nx * 0.12, at.y + u * 0.2, at.z - nx * s * 0.2 + nz * 0.12, nz * s * sp + nx * out, u * sp, -nx * s * sp + nz * out, S, rand(0.85, 1.2), null, WALL);
  }
  burst(_p.set(at.x + nx * 0.1, at.y, at.z + nz * 0.1), _c.setRGB(WALL.r * 0.7, WALL.g * 0.7, WALL.b * 0.7).getHex(), S.chips, 2.4, 1.6, 0.5);
  if (mine()) pressAir(_p.set(at.x, at.y, at.z), S.bend);
}
/* THROWN OFF HIS FEET along (dx, dz): a dive, a roll, a slide, a flip over somebody. The floor goes the other way */
export function throwFx(pp, dx, dz, S = LOOK.flip.push){ say('t', pp, dx, dz, S === LOOK.dash.push ? 1 : 2); scuff(_at.set(pp.x, AS ? AS.y : player.groundY ?? pp.y, pp.z), -dx, -dz, S); }
/* DOWN off a jump or a drop. k: how hard (0-1) · v: how he came in */
export function downFx(pp, k, v){
  say('d', pp, 0, 0, k); const S = LOOK.down; _carry.set(v.x * 0.22, 0, v.z * 0.22);
  dustRoll(pp, { n: Math.round(mix(S.n, k)), speed: mix(S.speed, k), size: [S.from, mix(S.to, k)], life: mix(S.life, k), op: mix(S.op, k) * (bare() ? 0.5 : 1), r0: 0.32, up: 0.5 + 0.4 * k, carry: _carry });
}

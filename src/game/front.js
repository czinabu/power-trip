// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MOVING FRONT: a battle on the field, not on the skyline. What it is, every number, and where its lines are: data/front.js.
//
//   A STRETCH (W.sec: left, centre, right) has taken `k` lines. Yours stand on ours[k], theirs on theirs[k] across from them.
//     hold    they shoot it out, and neither row can shift the other
//     break   what held theirs together fell (or nobody is left, or it is outflanked): they run for the next line
//     go      yours get up and take the ground. When most of them are there it is taken: k + 1, and hold again
//     back    a push of theirs went through: yours fall back one line
//   A MAN (W.men) is a record: where he is, what he is doing, the place he was given. How he is drawn is another matter: a figure in a
//   crowd (fx/crowd.js), a body lent to him (yours, near this hero: allies/line.js), or a whole foe (theirs, near any hero:
//   enemies/line.js), and he goes from one to the other as heroes come and go.
//
// TWO PLAYERS: the host decides where the line is, who of theirs is where, and what is left of what holds them, and sends it
// (frontSnap, frontSync). Those who are there in person come across as any foe does; the rest as figures (m.puppet). Your men are each
// screen's own: they go where the line is, and nothing they do decides anything.

import * as THREE from 'three';
import { scene, camera } from '../engine/renderer.js';
import { G, enemies, solids, shared, heroKey, isGunner, isMando, isTrooper } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { qualityLevel } from '../engine/quality.js';
import { players, targetable } from '../player/players.js';
import { playerPos } from '../player/helpers.js';
import { FRONT as F, FRONTS, FRONT_LOOKS, FRONT_WORDS as T } from '../data/front.js';
import { SQUAD } from '../data/allies.js';
import { ENEMY_TYPES } from '../data/enemies.js';
import { foeType } from '../enemies/look.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { damageEnemy } from '../enemies/damage.js';
import { breakLine } from '../enemies/rout.js';
import { letLoose } from '../enemies/line.js';
import { navLineClear, navRoute } from '../enemies/nav.js';
import { groundAt, spotBlocked, sweepSolids, sweepT } from '../world/collision.js';
import { crowdOf, CELL } from '../fx/crowd.js';
import { volley, updateVolleys, clearVolleys } from '../fx/volley.js';
import { makeNest, makeLight, makeFlag, lightAcross, updateFrontProps } from '../fx/front-props.js';
import { boltImpact, explosion, groundRing, puff } from '../fx/ink.js';
import { battleOnField } from '../fx/battle.js';
import { bark } from '../fx/barks.js';
import { inKit, kitFlag } from '../allies/kit.js';
import { storyHero } from '../data/campaign.js';
import { answer as chose } from './choices.js';
import { lineMen, lendBody, readyBodies, takeBody, poseBody, lineFrame, dropBodies } from '../allies/line.js';
import { unseen } from './soon.js';
import { squadIn, squadWanted } from '../allies/squad.js';
import { answer, batNow, batOn, batReward } from '../allies/battalion.js';
import { BATTALION } from '../data/battalion.js';
import { hooks } from '../net/run.js';
import { S } from '../audio/sfx.js';
import { event, eventAll } from '../audio/events.js';
import { warmNoise } from '../audio/engine.js';
import { showBanner } from '../ui/banners.js';
import { makeBeacon, setMarkerColor, pulseMarker, setObjectiveHud } from './objectives.js';

const RED = 0xff4a3a, YOURS = 0, THEIRS = 1, LAST = 99;
const FIRE = [0x4aa8ff, 0xff4a2a];   // the colour of each side's fire (the Mandalorians' is their own: beginLook)
// what the mission lends it (game/mission.js)
let API = { mark: (m) => m, unmark(){}, kick: () => '', color: () => 0xffffff };
export function bindFront(api){ API = { ...API, ...api }; }

const W = { on: false, host: true, D: null, sec: [], men: [], crowd: [null, null], flags: [], stage: 'front', gt: 0, shotT: 0, pushT: 0, fin: null, told: false, soundT: 0, cryT: 0, anchors: [], swapT: 0 };
export const frontOn = () => W.on;
export const frontState = () => W;   // (tests)
const flat = (a, x, z) => Math.hypot(a.x - x, a.z - z);
const few = () => qualityLevel() === 'low' ? F.few : 1;
function nearestHero(x, z){ let d = 1e9; for (const p of players) if (p.here){ const l = Math.hypot(p.pos.x - x, p.pos.z - z); if (l < d) d = l; } return d; }

/* ============================================================
   PLACES — where a row stands: behind what low cover there is near its line, and down in the grass where there is none.
   Worked out by rule from the map as it stands (no dice), so both screens of a shared fight number them alike.
   A place: { i, x, y, z, yaw, stand (he gets up on his feet to shoot), over (m his muzzle is raised to clear what he is behind) }
   ============================================================ */
const TOPS = () => W.D && W.D.hill ? 5.5 : 4;   // m: the highest ground a man of the front stands on
const LOW = [0.8, 1.72];   // m: cover tall enough to be some use, and low enough to shoot over
const tall = (c) => W.D && W.D.hill ? c.h - groundAt(c.x, c.z + c.hz + 1.2, TOPS()) : c.h;   // (hill: a map whose walls stand on a slope says so, and they are measured from there)
const low = (c) => c.box && !c.climbable && !c.y0 && !c.thin && !c.mound && c.hx >= 1 && tall(c) >= LOW[0] && tall(c) <= LOW[1];
const look = (yaw) => Math.cos(yaw) > 0 ? 1 : -1;   // the way along z he faces
function lineOfFire(x, z, up, dz, need = 2){
  let n = 0; const y = groundAt(x, z, TOPS()) + up;
  for (const a of [-0.28, 0, 0.28]){
    const tx = x + Math.sin(a) * 15, tz = z + dz * Math.cos(a) * 15, ty = W.D && W.D.hill ? Math.max(y - 4, groundAt(tx, tz, TOPS()) + 1) : y - 0.15;   // (on a hill you shoot up it, or down)
    if (!sweepSolids(x, y, z, tx, ty, tz)) n++;
  }
  return n >= need;
}
function placesOn(line, x0, x1, n, dz, band = F.band, gap = F.gap){
  const out = [], walls = solids.filter(c => low(c) && Math.abs(c.z - line) < band + 1.5), yaw = dz > 0 ? 0 : Math.PI;
  const room = (x, z) => out.every(p => Math.hypot(p.x - x, p.z - z) >= gap) && !spotBlocked(x, z, 0.42);
  for (let i = 0; i < n; i++){
    const w = (x1 - x0) / n, a = x0 + w * i, b = a + w, mid = (a + b) / 2;
    let best = null, bs = 1e9;
    for (const c of walls){
      const x = clamp(mid, c.x - c.hx + 0.5, c.x + c.hx - 0.5), z = c.z - dz * (c.hz + 0.8), over = Math.max(1.5, c.h + 0.12 - groundAt(x, z, TOPS()));   // (from a trench's firing step he clears more)
      const cost = Math.abs(x - mid) + Math.abs(z - line) * 0.7;
      if (x < a - 1.2 || x > b + 1.2 || Math.abs(z - line) > band || cost >= bs || !room(x, z) || !lineOfFire(x, z, over, dz)) continue;
      bs = cost; best = { x, z, stand: true, over: over - 1.5 };
    }
    // the open: about where the line runs, a step or two up or back from the next man
    for (let t = 0; t < 50 && !best; t++){
      const x = mid + [0, 0.9, -0.9, 1.7, -1.7][t % 5], z = line + [0, 1.6, -1.6, 3.2, -3.2][Math.floor(t / 5) % 5] + (i % 2 ? 0.8 : -0.6);
      if (room(x, z) && lineOfFire(x, z, 1.1, dz, t < 25 ? 2 : 1)) best = { x, z, stand: false, over: 0 };
    }
    if (best) out.push({ i: out.length, ...best, y: groundAt(best.x, best.z, TOPS()), yaw });
  }
  return out;
}
const placesFor = (side, k, s) => { const P = W.places[side][s]; return P[Math.min(k, P.length - 1)]; };

/* ============================================================
   MEN
   ============================================================ */
let count = 0;
function newMan(side, s, k, place, at, st = 'run'){
  const cr = side === YOURS && W.looks[s] !== W.look ? 2 : side, C = W.crowd[cr];   // (a stretch of somebody else's men: W.looks)
  if (!C.free.length){   // (every figure is out: whoever is running off the field, furthest from anybody, is the one to go. Lines taken fast would leave none for a push)
    let far = null, fd = 24; for (const m of W.men) if (m.cr === cr && m.leave && !m.e){ const d = nearestHero(m.x, m.z); if (d > fd){ fd = d; far = m; } }
    if (far) dropMan(far);
  }
  const ci = C.free.length ? C.free.pop() : -1;
  if (ci < 0) return null;
  const m = { n: ++count, side, cr, sec: s, line: k, slot: place, x: at.x, y: at.y || 0, z: at.z, yaw: at.yaw ?? place.yaw, st, t: rand(0.2, 2.4), k: Math.random(), path: null, wait: 0, run: F.run * rand(0.92, 1.1), shotT: rand(0.3, 2), hp: side ? 1 : F.hp, ci, e: null, body: null, flash: 0,
    type: 'blaster', group: { position: null }, inLine: side === YOURS, tint: rand(-0.05, 0.05) };
  m.group.position = m;   // (what the rest of the game asks a squadmate for: enemies/ai.js, enemies/bolts.js)
  W.men.push(m);
  if (side === YOURS) lineMen.push(m);
  return m;
}
function dropMan(m){
  const C = W.crowd[m.cr];
  if (m.body) takeBody(m);
  C.crowd.hide(m.ci); C.free.push(m.ci); C.free.sort((a, b) => b - a);
  const i = W.men.indexOf(m); if (i >= 0) W.men.splice(i, 1);
  if (m.side === YOURS){ const j = lineMen.indexOf(m); if (j >= 0) lineMen.splice(j, 1); }
}
const up = (m) => m.st !== 'fall' && !m.leave;
const rowOf = (side, s, k) => W.men.filter(m => m.side === side && m.sec === s && m.line === k && up(m) && !m.push);
const freePlace = (side, s, k) => { const P = placesFor(side, k, s), used = new Set(rowOf(side, s, k).map(m => m.slot)); const f = P.filter(p => !used.has(p)); return f.length ? f[Math.floor(f.length * Math.random())] : null; };
// off to a place. He goes round what is in the way, once there is a moment to work out how (two of them a frame)
function sendMan(m, place, wait = 0, pace = 0){
  m.slot = place; m.st = 'run'; m.path = null; m.asked = false; m.wait = wait; if (pace) m.run = pace * rand(0.94, 1.08);
  if (m.e && m.e.line){ m.e.line.place = place; m.e.line.go = false; m.e.line.off = 0; m.e.line.free = false; m.e.line.tgt = null; }
}
function fall(m, from){
  if (m.st === 'fall') return;
  m.st = 'fall'; m.k = 0; m.lie = rand(1.6, 2.6); m.sink = 0; m.hp = 0;
  if (from) m.yaw = Math.atan2(from.x - m.x, from.z - m.z);
}
let routes = 0;
function stepMan(m, dt){
  if (m.st === 'fall'){
    m.k += dt * 1.9;
    if (m.k > 1 && (m.lie -= dt) <= 0){ m.sink += dt * 0.5; m.y -= dt * 0.5; if (m.sink > 0.45) dropMan(m); }
    return;
  }
  if (m.st === 'run'){
    if (m.wait > 0){ m.wait -= dt; return; }
    const P = m.slot, dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz);
    if (d < 0.35 || (m.leave && m.side === YOURS && W.stage !== 'front' && nearestHero(m.x, m.z) > 32)){
      m.x = P.x; m.z = P.z; m.y = P.y ?? 0; m.path = null;
      if (m.leave){ dropMan(m); return; }
      m.st = 'down'; m.t = rand(0.1, 1.2); return;
    }
    if (!m.asked && routes > 0){
      m.asked = true;
      if (!navLineClear(m.x, m.z, P.x, P.z, 0)){ routes--; m.path = navRoute(m.x, m.z, P.x, P.z, 0, 2600); }
    }
    let tx = P.x, tz = P.z;
    if (m.path && m.path.length){
      while (m.path.length > 1 && Math.hypot(m.path[0][0] - m.x, m.path[0][1] - m.z) < 0.7) m.path.shift();
      tx = m.path[0][0]; tz = m.path[0][1];
    }
    const lx = tx - m.x, lz = tz - m.z, l = Math.hypot(lx, lz) || 1, v = Math.min(m.run * dt, d);
    m.x += lx / l * v; m.z += lz / l * v; m.k += v / W.crowd[m.cr].crowd.stride;
    const want = Math.atan2(lx, lz), off = Math.atan2(Math.sin(want - m.yaw), Math.cos(want - m.yaw));
    m.yaw += off * Math.min(1, dt * 10);
    m.y += (groundAt(m.x, m.z, m.y + 1.2) - m.y) * Math.min(1, dt * 12);
    return;
  }
  // in his place: up to shoot, down again
  const off = Math.atan2(Math.sin(m.slot.yaw - m.yaw), Math.cos(m.slot.yaw - m.yaw));
  if (m.st === 'cheer'){ m.k += dt * 1.5; if ((m.t -= dt) <= 0){ m.st = 'down'; m.t = rand(0.2, 1); } return; }
  if (Math.abs(off) > 1.2 || m.st === 'down') m.yaw += off * Math.min(1, dt * 7);
  if ((m.t -= dt) <= 0){
    m.st = m.st === 'up' ? 'down' : 'up'; m.t = m.st === 'up' ? rand(F.up[0], F.up[1]) : rand(F.down[0], F.down[1]) * (m.side === YOURS && batOn('hold') ? BATTALION.hold.down : 1);
    if (m.st === 'up') m.shotT = rand(0.2, 0.8);
  }
}

/* ---------- the fire they trade ---------- */
const FROM = V3(), TO = V3(), HIT = V3(), DIR = V3();
const muzzleY = (m) => m.y + (m.slot && m.slot.stand && m.st !== 'down' ? 1.5 + (m.slot.over || 0) : 1.12);
function targetFor(m){
  let best = null, bs = 1e9;
  for (const o of W.men){
    if (o.side === m.side || !up(o) || (o.st === 'run' && o.wait > 0)) continue;
    const dx = Math.abs(o.x - m.x), d = Math.hypot(dx, o.z - m.z);
    if (d > 37 || d < 3) continue;
    const s = d + dx * 0.9 + rand(0, 10) - (o.push ? 9 : 0);
    if (s < bs){ bs = s; best = o; }
  }
  if (!best && m.side === YOURS) for (const e of enemies){   // (nobody of a row left to shoot at: whoever else of theirs is about, but a duel is the hero's)
    if (e.dead || e.converted || e.line || e.champion || e.boss || e.named) continue;
    const p = e.group.position, d = Math.hypot(p.x - m.x, p.z - m.z);
    if (d < 30 && d < bs){ bs = d; best = { x: p.x, y: p.y, z: p.z, e, st: 'up' }; }
  }
  return best;
}
function figureFire(m, dt){
  if (m.st !== 'up' || m.colours || (m.shotT -= dt) > 0) return;
  m.shotT = rand(F.fire[0], F.fire[1]);
  const o = targetFor(m);
  if (!o) return;
  const yaw = Math.atan2(o.x - m.x, o.z - m.z); m.yaw += clamp(Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw)), -0.8, 0.8);
  FROM.set(m.x + Math.sin(m.yaw) * 0.75, muzzleY(m), m.z + Math.cos(m.yaw) * 0.75);
  TO.set(o.x + rand(-0.8, 0.8), (o.y || 0) + rand(0.5, 1.7), o.z + rand(-0.8, 0.8));
  // a figure's fire is only light: never through a hero, who would be hit by it (a whole foe's bolts are real ones)
  if (m.side === THEIRS) for (const p of players){
    const dx = TO.x - FROM.x, dz = TO.z - FROM.z, k = clamp(((p.pos.x - FROM.x) * dx + (p.pos.z - FROM.z) * dz) / (dx * dx + dz * dz), 0, 1);
    if (Math.hypot(FROM.x + dx * k - p.pos.x, FROM.z + dz * k - p.pos.z) < 2) return;
  }
  let stop = sweepSolids(FROM.x, FROM.y, FROM.z, TO.x, TO.y, TO.z) ? sweepT : 1, on = stop < 1 ? null : o;
  const L = m.side === YOURS ? lightAcross(FROM, TO) : null;
  if (L && L.t < stop){ stop = L.t; on = L; }
  if (stop < 1) TO.lerpVectors(FROM, TO, stop); else if (Math.random() < 0.6){ DIR.subVectors(TO, FROM).normalize(); TO.addScaledVector(DIR, rand(2, 7)); if (TO.y < 0.05) TO.y = 0.05; on = null; }   // (over their heads, or into the ground past them)
  const color = FIRE[m.side], far = FROM.distanceTo(camera.position) > 70;
  m.shot = true;
  volley(FROM, TO, color, rand(40, 50), (x, y, z) => {
    if (on && on.L){ on.L.hit(on.ang, on.h); return; }
    if (on && on.e && m.side === YOURS && W.host && Math.random() < (W.stage === 'front' ? F.tells : F.after)) nick(on.e);
    if (!far) boltImpact(HIT.set(x, y, z), color, null);
  });
  if (W.soundT <= 0 && FROM.distanceTo(camera.position) < 55){ W.soundT = rand(0.05, 0.13); if (m.side === YOURS) S.squadShot(FROM, 'rifle'); else S.foeShot(FROM, 'rifle', false); }
}
// your row's fire telling on one of theirs who is there in person: not much, and he can go down to it
function nick(e){
  if (e.dead || !enemies.includes(e) || e.converted || (e.line && e.line.post !== 'row' && e.line.post !== 'push')) return;
  if (e.hp > F.theirHp + 1){ e.hp -= F.theirHp; if (e.line) e.line.hp = Math.min(e.line.hp ?? 1e9, e.hp); return; }
  if (e.line && e.line.m) e.line.m.byLine = true;
  damageEnemy(e, e.hp + 1, DIR.set(0, 0, W.D.ahead), 5, false, false, { ally: true });
}
// who goes down to the other row's fire, now and then: the ones nobody is looking at closely (theirs), or anyone (yours)
function lineLosses(s, dt){
  for (const side of [YOURS, THEIRS]){
    if (side === THEIRS && !W.host) continue;
    if ((s.loss[side] -= dt) > 0) continue;
    if (s.out && side === YOURS) continue;   // (out of the trench with a Jedi: that has its own price, charge below)
    s.loss[side] = rand(F.loss[0], F.loss[1]) * (side === YOURS && batOn('hold') ? BATTALION.hold.losses : 1);
    const L = rowOf(side, s.i, s.k).filter(m => !m.e && !m.colours && (m.st === 'up' || m.st === 'down'));
    if (L.length < 5) continue;
    const m = L[Math.floor(Math.random() * L.length)];
    fall(m, { x: m.x, z: m.z + look(m.slot.yaw) }); if (side === THEIRS) s.owed++;
  }
}

/* ---------- a figure, or a whole one of theirs ---------- */
function whole(m){
  spawnEnemy(m.type, V3(m.x, m.y, m.z), { plain: true });
  const e = enemies[enemies.length - 1];
  e.state = 'chase'; e.st = 0; e.group.position.set(m.x, m.y, m.z); e.group.rotation.y = m.yaw;
  e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * F.tough * (m.share ?? 1))); e.t = { ...e.t, dmg: e.t.dmg * F.bite };
  e.line = { post: m.push ? 'push' : 'row', place: m.slot, m, go: false, free: false, up: m.st === 'up', knee: m.st !== 'run', t: m.t, shotT: rand(0.4, 1.6), hp: e.hp, off: 0, tgt: null, aim: null };
  e.kneelOne = m.st === 'run' || (m.st === 'up' && m.slot.stand) ? 0 : 1;
  m.e = e; W.crowd[THEIRS].crowd.hide(m.ci);
  return e;
}
function figure(m){
  const e = m.e, p = e.group.position;
  m.x = p.x; m.y = p.y; m.z = p.z; m.yaw = e.group.rotation.y; m.share = clamp(e.hp / e.maxHp, 0.3, 1);
  const moving = flat(m.slot, m.x, m.z) > 1; m.st = moving ? 'run' : e.line.up ? 'up' : 'down'; m.asked = false; m.path = null; m.t = rand(0.3, 1.5);
  m.e = null;
  const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1);
  removeEnemy(e);
}
const calm = (e) => (e.state === 'chase' || e.state === 'recover') && !e.line.free && !(e.line.off > G.gt) && !(e.stunT > 0) && !(e.routT > G.gt) && !e.converted && !e.yielding;
// one a frame, the nearest first: a body is a few milliseconds' work
function swapOne(){
  let n = 0, best = null, bd = 1e9, out = null, od = 0;
  const kept = (m) => m === W.aimed || (m === W.asked && G.gt < W.askedT);
  for (const m of W.men){
    if (m.side !== THEIRS) continue;
    let d = nearestHero(m.x, m.z);
    if (m.e){ n++; if (d > od && !m.push && !kept(m) && calm(m.e)){ od = d; out = m; } continue; }
    if (!up(m) || m.st === 'run' && m.leave) continue;
    if (kept(m)) d = 0;
    if (d >= F.near) continue;
    if (m.push) d -= F.first;   // (whoever is pushing comes first: he is the one to beat)
    if (d < bd){ bd = d; best = m; }
  }
  const room = Math.round(F.foes * (few() < 1 ? 0.75 : 1)) + (best && best === W.aimed ? 1 : 0);
  if (out && (od > F.far || (best && n >= room && od > F.swap && od > bd + 8))) figure(out);   // (full up: the furthest makes way for a nearer one)
  else if (best && n < room) whole(best);
}
// the one of them this hero's sights are on, a long way off: he is made whole, so the shot has somebody to hit
function sighted(){
  W.aimed = null;
  if (!isGunner()) return;
  camera.getWorldDirection(DIR); const c = camera.position; let bs = 1;
  for (const m of W.men){
    if (m.side !== THEIRS || !up(m) || (m.e && nearestHero(m.x, m.z) < F.near)) continue;
    const x = m.x - c.x, y = m.y + 1.1 - c.y, z = m.z - c.z, d = x * DIR.x + y * DIR.y + z * DIR.z;
    if (d < F.near - 6 || d > F.aimed) continue;
    const off = Math.hypot(x - DIR.x * d, y - DIR.y * d, z - DIR.z * d) / (0.9 + d * 0.016);
    if (off < bs && !sweepSolids(c.x, c.y, c.z, m.x, m.y + 1.5, m.z)){ bs = off; W.aimed = m; }
  }
  if (!W.host && W.aimed && G.gt > (W.askT || 0)){ W.askT = G.gt + 0.4; hooks.front && hooks.front(W.aimed.n); }
}
// the host: a guest's sights are on this one
export function frontAsked(n){ const m = W.on && W.host && W.men.find(o => o.n === n); if (m && m.side === THEIRS && up(m)){ W.asked = m; W.askedT = G.gt + 1; } }

/* ============================================================
   WHAT HOLDS A ROW TOGETHER
   ============================================================ */
function plate(e, dmg, tick, opts, dir){   // the gunner behind his plate: bolts from in front mostly spend themselves on it
  if (!e.line || e.line.post !== 'gun' || !opts || opts.deflected || !(opts.shot || opts.ally) || !dir) return dmg;
  const g = e.line.gun, into = dir.x * Math.sin(g.yaw) + dir.z * Math.cos(g.yaw);
  if (into > -0.45) return dmg;
  const p = e.group.position; boltImpact(HIT.set(p.x + Math.sin(g.yaw) * 1.1, p.y + 1.45, p.z + Math.cos(g.yaw) * 1.1), 0xffd9a0, null);
  return dmg * F.gun.plate;
}
function wakeBack(b){   // he is there in person from now on, and whoever guards him
  const K = F.kinds[b.kind];
  spawnEnemy(K.type, V3(b.x, 0, b.z), { plain: true });
  const e = enemies[enemies.length - 1], y = groundAt(b.x, b.z, TOPS());
  e.state = 'chase'; e.st = 0; e.group.position.set(b.x, y, b.z); e.group.rotation.y = b.yaw;
  e.hp = e.maxHp = Math.round(e.maxHp * K.hp);
  e.line = { post: b.kind, place: { x: b.x, z: b.z, y, yaw: b.yaw, stand: true, over: 0 }, b, go: false, free: false, up: true, knee: false, t: 1, shotT: 1, hp: e.hp, off: 0, tgt: null, aim: null };
  if (b.kind === 'gun'){ e.line.gun = { yaw: b.yaw, base: b.yaw, burst: 0, next: 0, rest: 1, on: null, t: 0 }; e.dmgRule = plate; e.rooted = true; }
  b.e = e; b.st = 'up';
  if (b.kind === 'shield' && !b.light) b.light = makeLight(b.x, b.z, b.yaw, F.shield, y);
  let n = 0;
  const guard = b.guard || K.guard;
  for (const type in guard) for (let i = 0; i < guard[type]; i++, n++){
    const side = n % 2 ? -1 : 1, x = b.x + side * (2.6 + n * 0.4), z = b.z - look(b.yaw) * 0.6;
    if (spotBlocked(x, z, 0.5)) continue;
    const m = newMan(THEIRS, b.sec, b.line, { x, z, y: groundAt(x, z, TOPS()), yaw: b.yaw, stand: type !== 'blaster', over: 0 }, { x, z }, 'down');
    if (m){ m.type = type; m.guard = true; whole(m); }
  }
}
function mark(b, on){
  if (on && !b.m){ b.m = API.mark(makeBeacon(b.x, b.z, 0, RED, 1.5)); b.m.userData.front = true; }
  else if (!on && b.m){ API.unmark(b.m); b.m = null; }
}
function stepBack(s, b, dt){
  const front = b.line === s.k && s.ph === 'hold';
  if (b.nest) b.nest.step(dt);
  if (b.st === 'wait'){ if (b.rest > 0){ b.rest -= dt; return; } if (W.host && W.stage === 'front' && b.line <= s.k + 1 && (b.line === s.k || nearestHero(b.x, b.z) < F.wake)) wakeBack(b); return; }
  if (b.st !== 'up') return;
  if (W.host){
    if (!b.e || b.e.dead || b.e.converted || !enemies.includes(b.e)){ downBack(b); if (front && !(HOLD() && HOLD().relief && nextOne(s, b))) breakRow(s, 'back'); return; }
    const p = b.e.group.position;
    if (b.m) b.m.position.set(p.x, p.y, p.z);
    if (b.nest && b.e.line){ b.nest.turn(b.e.line.gun.yaw); if (b.e.line.gun.kick){ b.e.line.gun.kick = 0; b.nest.kick(); } b.nest.settle(!!b.e.line.gun.on); }
    if (b.light && !b.e.line.free) b.light.at(p.x, p.z);
  }
}
// a line held against many (data/front.js `relief`): with him down there is one attack fewer to come, and a wait until somebody takes his place
function nextOne(s, b){
  if (s.left > 0) s.left--;
  if (s.left <= 0 && !s.push) return false;
  b.st = 'wait'; b.rest = s.left > 0 ? HOLD().relief : 1e9; b.e = null; S.reward(1); showBanner('', T.hold.sent(s.name, s.left), 2.2); return true;
}
function downBack(b){
  if (b.st === 'down') return;
  b.st = 'down'; mark(b, false);
  if (b.nest) b.nest.drop();
  if (b.light) b.light.drop();
}

/* ============================================================
   THE LINE MOVES
   ============================================================ */
const TOP = () => W.D.theirs.length - 1;
const HOLD = () => W.D.hold;   // (a line yours defend: data/front.js)
const tries = (i) => Array.isArray(HOLD().pushes) ? HOLD().pushes[i] : HOLD().pushes;
const T_ = (k) => (W.D.words && W.D.words[k]) || (HOLD() && T.hold[k]) || T[k];
const N_ = () => W.D.men || F;   // how many: a small map's own (men: [yours, theirs], behind, charge)
const most = () => N_().men;
const wants = (s) => W.fin && W.fin.go ? W.D.ours.length - 1 : s.ph === 'go' || s.ph === 'break' ? s.k + (s.ph === 'go' ? 1 : 0) : s.k;   // the line yours should be on
const centre = (s, side) => ({ x: s.xc, z: (side ? W.D.theirs : W.D.ours)[Math.min(s.k, (side ? W.D.theirs : W.D.ours).length - 1)] });
function cry(s, list, color){
  let m = null, bd = 34; const p = playerPos();
  for (const o of W.men) if (o.side === YOURS && o.sec === s.i && up(o)){ const d = flat(o, p.x, p.z); if (d < bd){ bd = d; m = o; } }
  if (!m) return;
  const a = W.anchors[W.anchorN = ((W.anchorN || 0) + 1) % W.anchors.length]; a.position.set(m.x, m.y, m.z); a.userData.m = m;
  bark(a, list[Math.floor(Math.random() * list.length)], { color: color || '#bfe8ff' });
}
const goWords = () => isMando() ? T.cries.mando : T.cries.go;

// their row lets go of the line. why: 'back' (what held it fell) · 'men' (nobody left) · 'flank' · 'chase' (their push broke)
function breakRow(s, why){
  if (s.ph !== 'hold' || s.k >= TOP()) return;
  if (s.push && s.push.m) API.unmark(s.push.m);
  s.ph = 'break'; s.t = F.whistle; s.push = null; s.flankT = 0;
  if (why === 'back' && s.backs[s.k] && F.kinds[s.backs[s.k].kind].type !== 'officer') batReward();   // (an officer's own fall says so itself: enemies/tactics.js)
  const b = s.backs[s.k];
  let near = null;
  if (b){
    near = b.e && !b.e.dead ? b.e : null;
    const from = { x: b.e ? b.e.group.position.x : b.x, z: b.e ? b.e.group.position.z : b.z };
    if (b.e && !b.e.dead && b.e.line){   // (he goes with them: no gun, no light, a trooper like the rest)
      const e = b.e; e.rooted = false; e.dmgRule = null; e.line.post = 'row'; e.line.gun = null; e.legMode = null;
      const m = newMan(THEIRS, s.i, s.k, e.line.place, from, 'up'); if (m){ m.e = e; e.line.m = m; m.type = b.e.type; }
    }
    downBack(b);
    if (why === 'back' && F.kinds[b.kind].type !== 'officer') breakLine(V3(from.x, 0, from.z), b.e, 12);   // (an officer's own fall does it: enemies/tactics.js)
  }
  for (const m of W.men) if (m.side === THEIRS && m.sec === s.i && up(m) && (m.line === s.k || m.push)) retreat(m, s.i, s.k + 1);
  const at = centre(s, THEIRS); eventAll('horn', V3(at.x, 1.6, at.z), { down: 1 });
  S.reward(1);
  if (!W.fin) showBanner('', why === 'flank' ? T.flanked(s.name) : T_(HOLD() && s.k < HOLD().from ? 'back' : 'up')(s.name), 2.2);
}
function retreat(m, s, k){
  m.push = false; m.guard = false; if (m.e && m.e.line) m.e.line.post = 'row';
  const P = freePlace(THEIRS, s, k);
  m.line = k;
  if (P) sendMan(m, P, m.e ? 0 : rand(0, 0.7), F.flee);
  else leave(m);
}
// off the field: to the rear, and gone once he is there
function leave(m){
  const x = m.x + rand(-6, 6), z = m.side === THEIRS ? W.D.rear : W.D.ours[0] - W.D.ahead * 16;
  m.leave = true; sendMan(m, { x, z, y: 0, yaw: m.yaw, stand: false }, rand(0, 0.6), F.flee);
}
function fallBack(s){
  s.push = null;
  const b = s.backs[s.k - 1];
  s.k--; s.ph = 'hold'; s.t = 0; s.loss = [rand(3, 6), rand(3, 6)]; s.pool = Math.max(3, Math.round(F.pool * 0.6)); s.refT = 1;
  if (b){ b.st = 'wait'; if (b.kind !== 'battery') b.kind = 'officer'; b.e = null; b.nest = b.nest || null; }   // (somebody has to hold it now: an officer comes up with them)
  for (const m of W.men) if (m.side === THEIRS && m.sec === s.i && up(m) && (m.line === s.k + 1 || m.push)){
    const P = freePlace(THEIRS, s.i, s.k);
    if (!P) continue;
    m.push = false; m.line = s.k; if (m.e && m.e.line) m.e.line.post = 'row';
    sendMan(m, P, rand(0, 0.8));
  }
  while (rowOf(THEIRS, s.i, s.k + 1).length < N_().behind && reinforce(THEIRS, s, s.k + 1)) ;
  showBanner('', T_('lost')(s.name), 2.2); cry(s, T.cries.back, '#ffb3a6'); S.uiDeny();
}
// one more, up from behind
function reinforce(side, s, k){
  const P = freePlace(side, s.i, k);
  if (!P) return null;
  const L = side ? W.D.theirs : W.D.ours, dz = side ? -W.D.ahead : W.D.ahead;   // (the way they face)
  let z = P.z - dz * 19;
  z = side ? (dz > 0 ? Math.max(z, W.D.rear) : Math.min(z, W.D.rear)) : (dz < 0 ? Math.min(z, L[0] + 13) : Math.max(z, L[0] - 13));
  const x = clamp(P.x + rand(-5, 5), s.x[0], s.x[1]);
  return newMan(side, s.i, k, P, { x, z, yaw: P.yaw }, 'run');
}

// everybody of a stretch to the line they are on
function fallIn(s, fwd){
  const P = placesFor(YOURS, s.at, s.i), L = W.men.filter(m => m.side === YOURS && m.sec === s.i && up(m)).sort((a, b) => a.x - b.x), step = L.length > 1 ? (P.length - 1) / (L.length - 1) : 0;
  L.forEach((m, i) => { m.line = s.at; sendMan(m, m.colours ? standard(s, s.at) : P[Math.min(P.length - 1, Math.round(i * step))], m.colours ? 0 : rand(0.05, fwd ? 0.95 : 0.3), fwd ? F.run : F.flee); });
}
/* WITH ME, from a Jedi (allies/battalion.js): every stretch that is holding gets up and goes out at the row across from it, as far as a hero
   has gone there and a few metres where none has. It keeps heads down and thins them, and costs men; then they run back to their own line.
   s.out: m past it that they have gone (0: they are on it). Each screen moves its own men, and the host sees to theirs */
answer({ here: () => W.on && W.stage === 'front' && !W.fin && W.men.length > 0, cry(list){ const s = [...W.sec].sort((a, b) => nearRow(a) - nearRow(b))[0]; if (!s) return false; cry(s, list, '#ffe27a'); return true; } });
function charge(s, dt){
  const K = BATTALION.with, on = batNow() === 'with' && s.ph === 'hold' && s.k < TOP() && !s.push && !W.fin;
  if (!on){ if (s.out){ s.out = 0; if (s.at === wants(s)) fallIn(s, false); } return; }
  const own = W.D.ours[s.at], gap = Math.abs(W.D.theirs[s.k] - own) - K.stop;
  if (!s.out){ s.lookT = 0; s.costT = rand(K.costs[0], K.costs[1]); s.killT = rand(K.kills[0], K.kills[1]); }
  if ((s.lookT -= dt) <= 0){
    s.lookT = K.look;
    let far = K.out; for (const p of players) if (targetable(p) && p.pos.x > s.x[0] - 4 && p.pos.x < s.x[1] + 4) far = Math.max(far, (p.pos.z - own) * W.D.ahead + 1.5);
    far = clamp(far, 1, Math.max(1, gap));
    if (!s.out || far > s.out + K.step){
      s.out = far;
      for (const m of rowOf(YOURS, s.i, s.at)) if (!m.colours){
        const z = own + W.D.ahead * (far + (m.n % 3 - 1) * 0.9), x = [0, 1.4, -1.4, 2.8, -2.8].map(o => clamp(m.x + o, s.x[0], s.x[1])).find(o => !spotBlocked(o, z, 0.5));
        if (x != null) sendMan(m, { x, z, y: groundAt(x, z, TOPS()), yaw: W.D.ahead > 0 ? 0 : Math.PI, stand: true, over: 0 }, rand(0, 0.35), F.charge.run);
      }
    }
  }
  if ((s.costT -= dt) <= 0){ s.costT = rand(K.costs[0], K.costs[1]); const L = rowOf(YOURS, s.i, s.at).filter(m => !m.colours); if (L.length > 4){ const m = L[Math.floor(Math.random() * L.length)]; fall(m, { x: m.x, z: W.D.theirs[s.k] }); } }
  if (!W.host) return;
  const row = rowOf(THEIRS, s.i, s.k);
  for (const m of row) if (m.e && m.e.line && !m.guard && m.k0 !== 0 && (m.k0 ??= Math.random() < K.nerve ? 0 : 1)) m.e.line.pin = G.gt + 0.2;
  if ((s.killT -= dt) <= 0){ s.killT = rand(K.kills[0], K.kills[1]); const L = row.filter(m => !m.e && !m.guard); if (row.length > K.leaves && L.length){ const m = L[Math.floor(Math.random() * L.length)]; fall(m, { x: m.x, z: own }); } }
}

function stepSec(s, dt){
  s.t -= dt;
  const n = Math.round((most()[0] + s.more) * few());
  // yours: wherever the line is, they go; and whoever fell is made up from behind
  if (s.at !== wants(s)){
    const fwd = wants(s) > s.at; s.at = wants(s);
    s.out = 0; fallIn(s, fwd);
    if (fwd){ cry(s, goWords()); s.cheer = 0.35; }
  } else if ((s.refO -= dt) <= 0 && s.ph !== 'break'){ s.refO = rand(1.2, 2.2); if (rowOf(YOURS, s.i, s.at).filter(m => !m.colours).length < n && !W.fin) reinforce(YOURS, s, s.at); }
  charge(s, dt);
  if (s.cheer > 0 && (s.cheer -= dt) <= 0) event('cheer', V3(s.xc, 1.5, W.D.ours[Math.max(0, s.at - 1)]));
  if (!W.host){
    if (s.ph === 'hold') lineLosses(s, dt);
    if (s.push && s.push.ph === 'fight' && !s.push.there && (s.push.killT = (s.push.killT ?? 1) - dt) <= 0) pushKill(s);
    return;
  }
  if (W.fin) return;
  if (s.ph === 'break'){ if (s.t <= 0){ s.ph = 'go'; s.t = 14; } return; }
  if (s.ph === 'go'){
    const mine = rowOf(YOURS, s.i, s.at), there = mine.filter(m => m.st !== 'run').length;
    if (there > mine.length * F.taken || s.t <= 0) take(s);
    return;
  }
  // HOLD
  lineLosses(s, dt);
  if (s.k >= TOP()) return;
  const b = s.backs[s.k], row = rowOf(THEIRS, s.i, s.k), full = Math.round((most()[1] + W.more) * few());
  if (b && b.st === 'down'){ if (s.t <= -1.2) breakRow(s, 'back'); return; }   // (it fell before the line got here)
  mark(b, b.st === 'up' && !W.fin);
  if (row.length < full && (s.refT -= dt) <= 0 && (s.owed > 0 || s.pool > 0)){ s.refT = rand(F.refill[0], F.refill[1]); if (reinforce(THEIRS, s, s.k)){ if (s.owed > 0) s.owed--; else s.pool--; } }
  if (row.filter(m => !m.guard).length <= F.left && s.pool <= 0 && !s.owed) return breakRow(s, 'men');
  if (HOLD() && s.k === HOLD().from && s.left <= 0 && !s.push && s.t < -1) return breakRow(s, 'chase');   // (they have nothing left to send at it)
  if (!HOLD() && W.sec.some(o => Math.abs(o.i - s.i) === 1 && o.k >= s.k + 2)){ if ((s.flankT += dt) > F.flank && !s.push) breakRow(s, 'flank'); } else s.flankT = 0;
  if (s.push) stepPush(s, dt);
}
function take(s){
  s.k++; s.ph = 'hold'; s.t = 0; s.pool = F.pool; s.owed = 0; s.refT = rand(1, 2); s.loss = [rand(4, 8), rand(3, 6)]; s.flankT = 0;
  for (const m of rowOf(YOURS, s.i, s.k)) if (m.st !== 'run' && Math.random() < 0.4){ m.st = 'cheer'; m.t = rand(0.7, 1.4); m.k = Math.random(); }
  // the next line back is being dug while this one is fought over
  if (W.host && s.k < TOP()) while (rowOf(THEIRS, s.i, s.k + 1).length < N_().behind && reinforce(THEIRS, s, s.k + 1)) ;
}

/* ---------- they push ---------- */
function pushTime(dt){
  const N = HOLD(), on = W.sec.filter(s => s.push).length;
  if (W.fin || on >= (N && W.pushes >= N.both ? 2 : 1) || (W.pushT -= dt) > 0) return;
  if (N){   // they come at the line you hold: the first where you are, and after that wherever you are not
    const can = W.sec.filter(s => s.ph === 'hold' && s.k === N.from && s.left > 0 && !s.push && s.backs[s.k].st === 'up').sort((a, b) => W.pushes ? nearRow(b) - nearRow(a) || b.left - a.left : nearRow(a) - nearRow(b));
    if (!can.length){ W.pushT = 1; return; }
    W.pushT = rand(N.every[0], N.every[1]); can[0].left--;
    return startPush(can[0], N.groups[Math.min(W.pushes, N.groups.length - 1)]);
  }
  const P = F.push, all = W.sec.reduce((n, s) => n + s.k, 0), away = W.D.away ?? P.away;
  const can = W.sec.filter(s => s.ph === 'hold' && s.k >= 1 && s.k < TOP() && s.backs[s.k] && s.backs[s.k].st === 'up' && nearRow(s) > away);
  if (all < P.from || !can.length){ W.pushT = 3; return; }
  const s = can.sort((a, b) => nearRow(b) - nearRow(a))[0];
  W.pushT = rand(P.every[0], P.every[1]);
  startPush(s, P.group);
}
function startPush(s, group){
  const P = F.push; W.pushes++;
  s.push = { ph: 'gather', t: P.gather, hold: HOLD() ? HOLD().stand : P.hold, killT: 2, n: 0, seen: false, there: false };
  const dz = -W.D.ahead, row = placesFor(YOURS, s.k, s.i); let i = 0;
  const kinds = []; for (const t in group) for (let j = 0; j < group[t] + (t === 'grunt' ? W.more : 0); j++) kinds.push(t);
  for (const type of kinds.slice(0, Math.max(3, Math.round(kinds.length * few())))){
    const x = s.x[0] + (s.x[1] - s.x[0]) * (0.2 + 0.6 * (i + 0.5) / kinds.length), z = W.D.theirs[s.k] - dz * 5, to = row.reduce((a, p) => Math.abs(p.x - x) < Math.abs(a.x - x) ? p : a, row[0]);
    const m = newMan(THEIRS, s.i, s.k, { x, z, y: 0, yaw: dz > 0 ? 0 : Math.PI, stand: true, over: 0 }, { x: x + rand(-2, 2), z: z - dz * 9 }, 'run');
    i++;
    if (!m) break;
    m.type = type; m.push = true; m.to = { x: to.x + rand(-0.8, 0.8), z: to.z + dz * -1.7, y: to.y, yaw: dz > 0 ? 0 : Math.PI, stand: true, over: 0 };
  }
  eventAll('horn', V3(s.xc, 2, W.D.theirs[s.k]));
  const w = T_('push')(s.name); showBanner(w[0], w[1], 2.8, { kicker: 'THE HORN' });
}
/* for a twist that plays on the line (game/twists/crossing.js): a stretch as it stands, a push sent at it now, somebody left to hold it */
export const frontSec = (i) => { const s = W.on && W.stage === 'front' && W.sec[i]; if (!s) return null; const p = standard(s, Math.max(0, s.at)); return { name: s.name, k: s.k, ph: s.ph, push: !!s.push, stand: [p.x, p.z] }; };
export function frontPush(i){ const s = W.on && !W.fin && W.sec[i]; if (!s || s.ph !== 'hold' || s.push || !s.backs[s.k] || s.backs[s.k].st !== 'up') return false; startPush(s, F.push.group); W.pushT = Math.max(W.pushT, F.push.every[0]); return true; }
export function frontGuard(i, on){ const s = W.on && W.sec[i]; if (s) s.guard = !!on; }
// n more men for a stretch, up from behind it (every screen says so for itself: game/open-door.js)
export function frontMore(i, n){ const s = W.on && W.sec[i]; if (s) s.more = Math.min(W.D.more || 0, s.more + n); }
export function frontWait(fn){ W.wait = fn; }
// the nearest of yours, put where a scene wants them (every screen's own, like the men): spots [[x, z]…], and they stand there till they are sent
export function frontRally(spots){
  const free = W.men.filter(m => m.side === YOURS && !m.colours && (m.st === 'up' || m.st === 'down' || m.st === 'run'));
  for (const [x, z] of spots){ free.sort((a, b) => flat(b, x, z) - flat(a, x, z)); const m = free.pop(); if (!m) return; m.x = x; m.z = z; m.y = groundAt(x, z, TOPS()); m.path = null; }
}
// they all go, now, and not after the horn has had its say (game/rise.js: they have just seen why). ready: whether they could
export const frontReady = () => W.on && W.host && !W.fin && W.stage === 'front' && W.sec.every(s => s.k >= W.D.need && s.ph === 'hold' && !s.push);
export function frontGo(){ if (frontReady() && !HOLD()){ W.fin = { t: 0, go: false, blast: 2.5 }; for (const s of W.sec) for (const b of s.backs) mark(b, false); eventAll('horn', V3(playerPos().x, 2, W.D.ours[0])); } }
const nearRow = (s) => { const z = W.D.ours[Math.min(s.k, W.D.ours.length - 1)]; let d = 1e9; for (const p of players) if (targetable(p)) d = Math.min(d, Math.hypot(p.pos.x - clamp(p.pos.x, s.x[0] + 4, s.x[1] - 4), p.pos.z - z)); return d; };
function pushKill(s){
  s.push.killT = rand(F.push.kills[0], F.push.kills[1]) * (batOn('hold') ? BATTALION.hold.losses : 1);
  const mine = rowOf(YOURS, s.i, s.k).filter(m => !m.colours);
  if (mine.length > 2) fall(mine[Math.floor(Math.random() * mine.length)], { x: s.xc, z: W.D.theirs[Math.min(s.k, TOP())] });
}
function stepPush(s, dt){
  const P = F.push, Q = s.push, L = W.men.filter(m => m.side === THEIRS && m.sec === s.i && m.push && up(m));
  Q.n = L.length; Q.t -= dt;
  if (!Q.m){ const z = W.D.ours[s.k]; Q.m = API.mark(makeBeacon(s.xc, z, 0, RED, 3.2)); }
  if (Q.ph === 'gather'){
    if (Q.t > 0) return;
    Q.ph = 'run'; for (const m of L) sendMan(m, m.to, rand(0, 0.5), P.run);
    cry(s, T.cries.hold, '#ffe27a');
    return;
  }
  const near = nearRow(s) < ((HOLD() && HOLD().near) || P.near), kept = !!s.guard, mates = kept ? P.squad : squadIn(s.xc, W.D.ours[s.k], (s.x[1] - s.x[0]) / 2 + 4);
  if (!near && Q.ph !== 'gather') squadWanted(s.xc, W.D.ours[s.k], 4);
  Q.there = near || mates >= P.squad;
  if (L.length <= P.beat){
    for (const m of L) retreat(m, s.i, s.k);
    API.unmark(Q.m); s.push = null;
    showBanner('', T.held(s.name), 2.2); S.reward(2);
    s.t = 0; if (!HOLD() || s.left <= 0) breakRow(s, 'chase');
    return;
  }
  const there = L.some(m => m.st !== 'run' && !m.e) || L.some(m => m.e && flat(m.to, m.x, m.z) < 5);
  if (there && Q.ph === 'run') Q.ph = 'fight';
  if (Q.ph !== 'fight') return;
  if ((Q.killT -= dt) <= 0){
    if (!near) pushKill(s);
    else s.push.killT = rand(P.kills[0], P.kills[1]);
    if (!near && mates >= P.squad){ const m = L.find(o => !o.e); if (m){ fall(m, { x: m.x, z: W.D.ours[s.k] }); } }
  }
  if (!Q.there && (Q.hold -= dt / (batOn('hold') ? BATTALION.hold.stands : 1)) <= 0){ API.unmark(Q.m); fallBack(s); }
}

/* ---------- the whole line goes ---------- */
function finale(dt){
  const C = F.charge;
  if (!W.fin && W.wait && W.wait()) return;   // (something has to be over first: game/twists/crossing.js)
  if (!W.fin){
    if (W.sec.some(s => s.k < W.D.need || s.ph !== 'hold' || s.push)) return;
    if (W.pushes < (W.D.tries || 0) && W.sec.some(s => s.k < TOP() && s.backs[s.k] && s.backs[s.k].st !== 'down')){ W.pushT = Math.min(W.pushT, 2.5); return; }   // (they have to have tried for it first)
    if (HOLD()){ W.fin = { t: HOLD().after, go: false, held: true }; eventAll('horn', V3(playerPos().x, 2, W.D.theirs[1]), { down: 1 }); return; }
    W.fin = { t: C.wait, go: false, blast: 1 };
    showBanner(T_('charge')[0], T_('charge')[1], 3, { kicker: 'ALL ALONG THE LINE' });
    for (const s of W.sec) for (const b of s.backs) mark(b, false);
    eventAll('horn', V3(playerPos().x, 2, W.D.ours[0]));
    return;
  }
  W.fin.t -= dt;
  if (!W.fin.go){
    if (W.fin.t > 0 || W.fin.held) return;
    W.fin.go = true; W.fin.t = C.time;
    for (const s of W.sec){
      s.ph = 'go';
      for (const b of s.backs) if (b.st === 'up'){ if (nearestHero(b.x, b.z) > 16 && b.e){ quietly(b.e); } downBack(b); }
      for (const m of [...W.men]) if (m.side === THEIRS && m.sec === s.i && up(m)){ if (m.e && nearestHero(m.x, m.z) < 11) continue; leave(m); }
      for (let i = 0; i < Math.round(((W.D.men ? W.D.men.charge : C.men) - most()[0]) * few()); i++) reinforce(YOURS, s, s.k);
    }
  }
}
function quietly(e){ const i = enemies.indexOf(e); if (i >= 0) enemies.splice(i, 1); removeEnemy(e); }
// shells coming down among them as they run (every screen's own: it is only to be seen)
function shells(dt){
  if (!W.fin || !W.fin.go || (W.fin.blast -= dt) > 0) return;
  W.fin.blast = rand(F.charge.blast[0], F.charge.blast[1]);
  const L = W.men.filter(m => m.side === YOURS && m.st === 'run' && !m.colours && !(m.wait > 0));
  if (!L.length) return;
  const m = L[Math.floor(Math.random() * L.length)], x = m.x + rand(-3, 3), z = m.z + W.D.ahead * rand(1, 5);
  if (nearestHero(x, z) < 5) return;
  const at = V3(x, groundAt(x, z, TOPS()) + 0.3, z);
  explosion(at, 2.6); groundRing(at, 0x8a7f72, 4, 0.5, 0.7); S.boom(at, 0.55);
  for (const o of L) if (flat(o, x, z) < 1.7){ fall(o, { x, z }); break; }
}

/* ============================================================
   EVERY FRAME, on every screen
   ============================================================ */
/* ---------- two players ---------- */
const PH = ['hold', 'break', 'go'], QP = ['', 'gather', 'run', 'fight'], BS = ['wait', 'up', 'down'], ST = ['run', 'up', 'down', 'fall'];
const n1 = (v) => Math.round(v * 10) / 10;
export function frontSnap(){
  if (!W.on || !W.host) return undefined;
  const f = [];   // theirs, the ones who are only figures: number, place, which way, doing what
  for (const m of W.men) if (m.side === THEIRS && !m.e) f.push(m.n, m.sec, n1(m.x), n1(m.z), n1(m.yaw), m.st === 'run' && m.wait > 0 ? 1 : Math.max(0, ST.indexOf(m.st)) + (m.slot && m.slot.stand ? 10 : 0));
  return { m: W.map, a: W.stage === 'front' ? 0 : 1, p: W.post, c: W.fin ? (W.fin.go ? 2 : 1) : 0, f,
    s: W.sec.map(s => { const g = s.backs.find(b => b.nest && b.st === 'up' && b.e && b.e.line && b.e.line.gun); return [s.k, PH.indexOf(s.ph), s.push ? QP.indexOf(s.push.ph) : 0, s.push && s.push.there ? 1 : 0, s.backs.map(b => BS.indexOf(b.st)).join(''), g ? n1(g.e.line.gun.yaw) : 0, g && g.e.line.gun.on ? 1 : 0]; }) };
}
export function frontSync(w, map, more = 0){
  if (!w){ if (W.on && !W.host) clearFront(); return; }
  if (W.on && !W.host && w.m && w.m !== W.map) clearFront();   // (the next front of a mission that has two)
  if (!W.on) setupFront(w.m || map, w.a ? 'after' : 'front', false, w.p, more);
  if (W.host) return;
  if (w.a && W.stage === 'front') won();
  W.post = w.p;
  if (w.c && !W.fin) W.fin = { t: 1, go: false, blast: 1 };
  if (w.c === 2 && !W.fin.go) W.fin.go = true;
  w.s.forEach(([k, ph, q, there, b, yaw, on], i) => {
    const s = W.sec[i]; if (!s) return;
    if (k > s.k) take(s);
    s.k = k; s.ph = PH[ph];
    if (!q) s.push = null; else { s.push = s.push || {}; s.push.ph = QP[q]; s.push.there = !!there; }
    s.backs.forEach((o, j) => {
      const st = BS[+b[j]];
      if (st === 'up' && o.st !== 'up'){ if (o.kind === 'shield' && !o.light) o.light = makeLight(o.x, o.z, o.yaw, F.shield, groundAt(o.x, o.z, TOPS())); o.st = 'up'; }
      else if (st === 'down') downBack(o); else if (st === 'wait') o.st = 'wait';
      if (o.nest && o.st === 'up'){ o.nest.turn(yaw); o.nest.settle(!!on); }
    });
  });
  if (W.stage !== 'front' && !w.f.length){ for (const m of [...W.men]) if (m.puppet && m.st !== 'fall') dropMan(m); return; }
  const seen = new Set();
  for (let i = 0; i < w.f.length; i += 6){
    const [n, sec, x, z, yaw, c] = w.f.slice(i, i + 6), st = ST[c % 10], stand = c >= 10; seen.add(n);
    let m = W.men.find(o => o.n === n && o.puppet);
    if (!m){
      if (st === 'fall') continue;
      m = newMan(THEIRS, sec, 0, { x, z, y: 0, yaw, stand, over: 0 }, { x, z, yaw, y: groundAt(x, z, TOPS()) }, st); if (!m) continue;
      m.n = n; m.puppet = true;
    }
    if (st === 'fall'){ if (m.st !== 'fall') fall(m, null); continue; }
    m.want = { x, z, yaw }; m.slot.stand = stand; if (m.st !== st){ m.st = st; m.shotT = rand(0.2, 0.8); }
  }
  for (const m of [...W.men]) if (m.puppet && !seen.has(m.n) && m.st !== 'fall') dropMan(m);   // (gone, or there in person now)
}
function stepPuppet(m, dt){
  if (m.st === 'fall' || !m.want) return;
  const w = m.want, k = 1 - Math.exp(-10 * dt), dx = (w.x - m.x) * k, dz = (w.z - m.z) * k;
  m.x += dx; m.z += dz; m.k += Math.hypot(dx, dz) / W.crowd[m.cr].crowd.stride;
  if (m.st !== 'up') m.yaw += Math.atan2(Math.sin(w.yaw - m.yaw), Math.cos(w.yaw - m.yaw)) * k;
  m.y += (groundAt(m.x, m.z, m.y + 1.2) - m.y) * Math.min(1, dt * 12);
}
const standard = (s, k) => { const z = W.D.ours[Math.min(k, W.D.ours.length - 1)], P = placesFor(YOURS, k, s.i), mid = P[Math.floor(P.length / 2)] || { x: s.xc }; const x = clamp(s.xc, s.x[0], s.x[1]), back = z - W.D.ahead * 2.6;
  for (const dx of [0, 1.5, -1.5, 3, -3, 4.5, -4.5]) if (!spotBlocked(x + dx, back, 0.5)) return { x: x + dx, z: back, y: groundAt(x + dx, back, TOPS()), yaw: mid.yaw ?? (W.D.ahead > 0 ? 0 : Math.PI), stand: true, over: 0 };
  return { x, z: back, y: 0, yaw: W.D.ahead > 0 ? 0 : Math.PI, stand: true, over: 0 }; };
export function updateFront(dt){
  if (!W.on || !(dt > 0)) return;
  W.gt += dt; W.soundT -= dt; routes = 2;
  for (const s of W.sec) for (const b of s.backs) stepBack(s, b, dt);
  if (W.host && W.stage === 'front'){
    if (W.running){ pushTime(dt); finale(dt); }
  }
  if (W.stage === 'front') for (const s of W.sec) stepSec(s, dt);
  else garrison(dt);
  if (W.host){
    // those who were there in person, and are not any more
    for (const m of [...W.men]) if (m.e){
      const e = m.e, p = e.group.position;
      if (e.dead || e.converted || !enemies.includes(e)){
        const s = W.sec[m.sec]; if (s && m.byLine) s.owed++;
        if (e.converted) letLoose(e);
        m.e = null; dropMan(m); continue;
      }
      m.x = p.x; m.y = p.y; m.z = p.z; m.yaw = e.group.rotation.y;
      m.st = m.leave ? 'run' : e.line && e.line.go ? 'run' : e.line && e.line.up ? 'up' : 'down';
      if (m.leave && (flat(m.slot, p.x, p.z) < 2.5 || nearestHero(p.x, p.z) > 40)){ m.e = null; quietly(e); dropMan(m); }
    }
    sighted(); swapOne();
  } else { sighted(); for (const m of W.men) if (m.puppet) stepPuppet(m, dt); }
  shells(dt);
  for (const m of [...W.men]) if (!m.e){ if (!m.puppet || m.st === 'fall') stepMan(m, dt); if (m.st === 'up') figureFire(m, dt); }
  for (const m of [...lineMen]) if (m.hp <= 0 && m.st !== 'fall') fall(m, null);
  draw(dt);
  updateVolleys(dt); updateFrontProps(dt);
  for (const a of W.anchors) if (a.userData.m){ const m = a.userData.m; a.position.set(m.x, m.y, m.z); }
}
/* whoever is nearest gets a body; the rest are figures */
function draw(dt){
  const p = playerPos();
  lineFrame();
  for (const m of lineMen) m.d = flat(m, p.x, p.z);
  const L = [...lineMen].sort((a, b) => a.d - b.d), most = Math.round(F.mates * (few() < 1 ? 0.5 : 1));
  L.forEach((m, i) => { if (m.body && (m.d > F.oursFar || i >= most + 3)) takeBody(m); });
  let n = L.filter(m => m.body).length;
  for (const m of L){ if (n >= most || m.d > F.ours) break; if (!m.body && m.st !== 'fall' && lendBody(m, W.looks[m.sec], F.mates + (W.looks.length && W.crowd[2] ? 7 : 2))) n++; }
  for (const C of W.crowd) if (C) C.crowd.step(dt);
  for (const m of W.men){
    const C = W.crowd[m.cr].crowd;
    if (m.body){
      const o = m.st === 'up' ? targetNear(m) : null;
      poseBody(m, dt, o); C.hide(m.ci); continue;
    }
    if (m.e){ C.hide(m.ci); continue; }
    const run = m.st === 'run' && !(m.wait > 0);
    C.set(m.ci, m.x, m.y, m.z, m.yaw, run ? 'run' : m.st === 'run' ? 'stand' : m.st === 'up' ? (m.slot.stand ? 'stand' : 'aim') : m.st === 'down' ? 'duck' : m.st, m.k, 1 + m.tint);
  }
  for (const C of W.crowd) if (C) C.crowd.flush();
  for (const s of W.sec) if (s.flag){
    const m = s.bearer;
    if (!m || !W.men.includes(m) || !up(m)){ s.bearer = newBearer(s, m); continue; }
    const run = m.st === 'run' && !(m.wait > 0), g = s.flag.group;
    g.position.set(m.x + Math.cos(m.yaw) * -0.34 + Math.sin(m.yaw) * 0.3, m.y + (run ? 0.35 + Math.abs(Math.sin(m.k * 6.28)) * 0.08 : 0), m.z + Math.sin(m.yaw) * 0.34 + Math.cos(m.yaw) * 0.3);
    const tilt = run ? 0.34 : 0.05; s.tilt = (s.tilt || 0) + (tilt - (s.tilt || 0)) * Math.min(1, dt * 6);
    g.rotation.set(Math.cos(m.yaw) * s.tilt, 0.5, -Math.sin(m.yaw) * s.tilt);
  }
}
function targetNear(m){ if (!m.tgt || !up(m.tgt) || !W.men.includes(m.tgt) || (m.tgtT = (m.tgtT || 0) - 1) <= 0){ m.tgt = targetFor(m); m.tgtT = 90; if (m.tgt && !W.men.includes(m.tgt)) return m.tgt; } return m.tgt; }
function newBearer(s, was){
  const P = s.G && s.G.length ? beside(s.G[0]) : standard(s, s.at), at = was ? { x: was.x, z: was.z } : { x: P.x, z: P.z };
  const m = newMan(YOURS, s.i, s.at, P, at, was ? 'run' : 'down');
  if (m) m.colours = true;
  return m;
}

/* AFTER IT IS WON: yours hold the ground they took while the rest of the mission is fought (D.garrison) */
const placed = (at) => shared.spreadAt ? shared.spreadAt(at[0], at[1]) : at;   // (a map built wider than it was laid out: world/spread.js)
const xz = (x, z) => { const p = placed([x, z]); return { x: p[0], z: p[1] }; };
const posted = (s) => { const A = W.D.garrison; return A ? (A[Math.min(W.post, A.length - 1)][s.i] || []).map(([x, z, yaw, up], i) => ({ i, ...xz(x, z), y: groundAt(...placed([x, z]), TOPS()), yaw, stand: !!up, over: 0.05 })) : []; };
const beside = (p) => ({ ...p, x: p.x + 1.4, z: p.z - W.D.ahead * 1.2, stand: true });   // (where the colours stand)
function garrison(dt){
  for (const s of W.sec){
    const L = W.men.filter(m => m.side === YOURS && m.sec === s.i && up(m) && !m.colours);
    if (s.post !== W.post){
      s.post = W.post; s.G = posted(s);
      L.forEach((m, i) => { if (s.G[i]) sendMan(m, s.G[i], rand(0, 1)); else leave(m); });
      if (s.bearer && s.G.length) sendMan(s.bearer, beside(s.G[0]));
    } else if (L.length < s.G.length && (s.refO -= dt) <= 0){
      s.refO = rand(3, 6);
      const used = new Set(L.map(m => m.slot)), f = s.G.find(p => !used.has(p));
      if (f) newMan(YOURS, s.i, 0, f, { x: f.x + rand(-3, 3), z: f.z - W.D.ahead * 22 }, 'run');
    }
  }
}

/* ============================================================
   SETTING IT UP, AND TAKING IT DOWN
   ============================================================ */
const lookFor = (id) => {
  const r = heroKey(SQUAD.roster)[0], L = isMando() ? {} : !id && isTrooper() ? {} : FRONT_LOOKS[id || 'legion'], door = !!L.door, own = door && isTrooper() ? SQUAD.roster.jedi[0] : r;
  const t = inKit({ model: own.model, color: own.color, eye: own.eye, cloth: L.cloth ?? own.cloth, scale: own.scale || 1, ranged: true, weapon: own.weapon, door });
  return { t, flag: isMando() ? [0xb8682a, 0xf1e2c0, 'mando'] : door ? kitFlag() : L.flag || [0x2f6fd0, 0xf2f4f8, 'legion'], key: [t.model, t.color, t.cloth, Number(t.door)].join() };
};
// W.look: most of them · W.looks: a stretch each (two different ones at the most)
function beginLook(){
  const st = W.D.story, told = !st || Array.isArray(st) ? st : st[storyHero()], own = told && !isMando() && G.chapter >= 0 && storyHero() !== 'gate' ? told : null, one = lookFor(own ? null : W.D.look), two = own && lookFor('door');
  W.look = one; W.looks = W.D.stretches.map((s, i) => own && own[i] === 'door' ? two : one);
  FIRE[YOURS] = isMando() ? 0xffa040 : 0x4aa8ff;
}
// map: a key of FRONTS · stage: 'front', or 'after' (it is already won: a retry from further along, `post` objectives past it)
// more: that many more of them to a row, and to a push (an arcade contract's SWARM)
export function setupFront(map, stage = 'front', host = true, post = 0, more = 0){
  clearFront();
  let D = FRONTS[map];
  if (!D) return false;
  if (D.short && G.chapter >= 0 && chose('chips') === 'keep') D = { ...D, ...D.short };   // (fewer of yours: the Jedi's own choice the night before, data/open-door.js)
  Object.assign(W, { on: true, host, D, map, stage, wait: null, running: false, gt: 0, pushT: D.hold ? D.hold.first : F.push.first, fin: null, told: false, post, more, pushes: 0, aimed: null, sec: [], men: [], anchors: [] });
  beginLook(); battleOnField(true);
  if (unseen()){ const two = W.looks.find(l => l !== W.look); readyBodies(W.look, Math.round(F.mates * (few() < 1 ? 0.5 : 1))); if (two) readyBodies(two, 5); }   // (the ones he stands beside)
  const f = few(), dz = D.ahead, men = most(), behind = N_().behind, cap = [Math.round((men[0] + (D.more || 0) + 5) * 3 * f) + 12, Math.round((men[1] + behind + 4 + more * 2) * 3 * f) + 12];
  W.places = [YOURS, THEIRS].map(side => D.stretches.map(s => (side ? D.theirs : D.ours).map((z, k) => placesOn(z, s.x[0], s.x[1], k === D.ours.length - 1 && !side ? (D.men ? D.men.charge : F.charge.men) : men[side] + (side ? more : D.more || 0), side ? -dz : dz))));
  W.crowd = [[W.look.t, cap[0], { variant: 0, cell: CELL.near }], [foeType('blaster'), cap[1], { variant: 1, cell: CELL.far }], ...(W.looks.some(l => l !== W.look) ? [[W.looks.find(l => l !== W.look).t, Math.ceil(cap[0] / 2) + 6, { variant: 0, cell: CELL.near }]] : [])].map(([t, n, o]) => { const crowd = crowdOf(t, n, o); scene.add(crowd.group); return { crowd, free: Array.from({ length: n }, (_, i) => n - 1 - i) }; });
  if (D.hold) W.places[YOURS][D.need] = W.places[YOURS][D.hold.from];   // (held is held: they stay where they are)
  const from = D.hold ? D.hold.from : 0;   // (the line it begins on)
  for (let i = 0; i < 4; i++){ const a = new THREE.Object3D(); scene.add(a); W.anchors.push(a); }
  D.stretches.forEach((d, i) => {
    const s = { i, name: d.name, x: d.x, xc: (d.x[0] + d.x[1]) / 2, k: 0, ph: 'hold', t: 0, at: 0, left: D.hold ? tries(i) : 0, more: 0, pool: F.pool, owed: 0, refT: 2, refO: 2, loss: [rand(4, 8), rand(3, 7)], flankT: 0, push: null, cheer: 0, post: -1 };
    s.backs = D.back.map((L, k) => { const q = L[i], [x, z] = placed(q.at); return { kind: q.kind, guard: q.guard, x, z, yaw: dz > 0 ? Math.PI : 0, sec: i, line: k, st: stage === 'front' && k >= from ? 'wait' : 'down', e: null, nest: null, light: null, m: null }; });
    if (stage === 'front') for (const b of s.backs) if (b.kind === 'gun') b.nest = makeNest(b.x, b.z, b.yaw, groundAt(b.x, b.z, TOPS()));
    W.sec.push(s);
    const k0 = stage === 'front' ? from : D.ours.length - 1; s.at = k0; s.k = stage === 'front' ? from : TOP();
    if (stage !== 'front'){ s.post = post; s.G = posted(s); }
    const P0 = placesFor(YOURS, k0, i), n0 = Math.min(P0.length, Math.max(3, Math.round(men[0] * f)));
    (s.G || P0.filter((_, j) => Math.floor(j * n0 / P0.length) !== Math.floor((j - 1) * n0 / P0.length))).forEach(p => { newMan(YOURS, i, k0, p, p, Math.random() < 0.5 ? 'up' : 'down'); });
    if (host && stage === 'front') for (const [k, n] of [[from, men[1] + more], [from + 1, behind]]){
      const P = placesFor(THEIRS, k, i), m = Math.round(n * f), step = P.length / Math.min(m, P.length);
      for (let j = 0; j < Math.min(m, P.length); j++) newMan(THEIRS, i, k, P[Math.floor(j * step)], P[Math.floor(j * step)], Math.random() < 0.5 ? 'up' : 'down');
    }
    s.flag = makeFlag(...W.looks[i].flag); s.bearer = newBearer(s, null);
  });
  warmNoise(['crowd']);   // (their shout, written before it is wanted: audio/events.js cheer)
  return true;
}
export function clearFront(){
  if (!W.on) return;
  W.on = false; battleOnField(false);
  for (const s of W.sec){ if (s.flag) s.flag.remove(); for (const b of s.backs){ if (b.nest) b.nest.remove(); if (b.light) b.light.remove(); } }
  for (const c of W.crowd) if (c){ scene.remove(c.crowd.group); c.crowd.dispose(); }
  for (const a of W.anchors) scene.remove(a);
  dropBodies(); clearVolleys();
  lineMen.length = 0; W.men.length = 0; W.sec.length = 0; W.crowd = [null, null]; W.D = null;
}
// the men take up the rest of the mission's posts: n, one of D.garrison
export function postFront(n){ if (W.on && W.stage !== 'front') W.post = Math.max(0, n); }
function won(){
  W.stage = 'after'; W.post = 0; W.running = false;
  for (const s of W.sec){ s.post = -1; for (const b of s.backs) downBack(b); if (s.push && s.push.m) API.unmark(s.push.m); s.push = null; }
}

/* ============================================================
   THE OBJECTIVE (data/missions.js kind 'front')
   ============================================================ */
const held = (s) => s.k >= W.D.need ? 1 : 0.85 * (tries(s.i) - s.left - (s.push ? 0.6 : 0)) / tries(s.i) - (s.k < HOLD().from ? 0.2 : 0);   // (how much of what they have to throw at a stretch is spent)
const done = () => HOLD() ? clamp(W.sec.reduce((n, s) => n + held(s), 0) / W.sec.length, 0, 1) : W.sec.reduce((n, s) => n + Math.min(s.k, W.D.need) + (s.ph === 'go' && s.k < W.D.need ? 0.5 : 0), 0) / (W.D.need * W.sec.length);
export const frontFrac = () => W.on ? (W.fin ? 0.94 + (W.fin.go ? 0.05 : 0) : done() * 0.94) : 0;
// what is worth a glance as it begins: whatever holds the nearest row of theirs
export function frontSpot(){ const p = playerPos(), L = W.on && W.stage === 'front' ? W.sec.map(s => s.backs[s.k]).filter(Boolean) : []; const b = L.sort((a, c) => flat(a, p.x, p.z) - flat(c, p.x, p.z))[0]; return b ? [b.x, b.z] : null; }
function end(o){
  showBanner(o.doneLine || 'THEIR LINE BREAKS', o.doneSub || '', 2.6); G.shake = Math.max(G.shake, 0.4);
  for (const m of [...W.men]) if (m.side === THEIRS && up(m) && !m.leave) leave(m);
  for (const s of W.sec) for (const b of s.backs) if (b.st === 'up' && b.e && !b.e.dead) quietly(b.e);
  won();
  return true;
}
// the guns of a battery (data/front.js kind 'battery'): where each is, and whose it is just now (game/twists/guns.js fires them)
export const frontGuns = () => W.on ? W.sec.filter(s => s.backs[0].kind === 'battery').map(s => ({ at: [s.backs[0].x, s.backs[0].z], ours: s.k > 0, dead: s.k === 0 && s.backs[0].st === 'down' })) : [];
// a shell coming down among them: the figures it falls on go down (whoever is there in person is the shell's own business)
export function frontBlast(x, z, r){
  if (!W.on) return;
  for (const m of [...W.men]) if (!m.e && !m.colours && !m.puppet && (m.side === YOURS || W.host) && up(m) && flat(m, x, z) < r){ fall(m, { x, z }); const s = W.sec[m.sec]; if (m.side === THEIRS && s && m.line === s.k) s.owed++; }
}
export const FRONT_KIND = {
  cue: 'battle',
  music: () => { const p = W.sec.find(s => s.push); return { urgency: W.fin ? 1 : frontFrac() * 0.7, danger: !!p && !p.push.there, focus: !!W.fin }; },
  begin(o, s){ if (!W.on || W.stage !== 'front') setupFront(o.map); W.running = true; s.saidAt = 1.2; },
  update(o, s, dt){
    if (!W.on) return true;
    if (s.saidAt > 0 && (s.saidAt -= dt) <= 0 && !W.told){ W.told = true; const w = heroKey(T_('first')) || heroKey(T.first); showBanner(w[0], w[1], 4.2, { kicker: 'THE FRONT' }); }
    const P = W.sec.find(q => q.push && !q.push.there) || W.sec.find(q => q.push), H = { ...T.hud, ...(HOLD() ? T.hold.hud : null), ...(W.D.words ? W.D.words.hud : null) }; let status, warn = false;
    if (W.fin) status = H.charge;
    else if (HOLD() && !P){ const lost = W.sec.find(q => q.k < HOLD().from); status = lost ? lost.ph === 'hold' ? H.lost(lost.name) : H.wait : H.next(W.sec.reduce((n, q) => n + (q.k < W.D.need ? q.left : 0), 0)); warn = !!lost; }
    else if (P){ status = P.push.there ? H.there(P.name, P.push.n) : H.push(P.name); warn = !P.push.there; }
    else {
      const p = playerPos(), near = W.sec.filter(q => q.k < TOP()).sort((a, b) => Math.abs(a.xc - p.x) - Math.abs(b.xc - p.x))[0], b = near && near.backs[near.k];
      status = !near ? H.ahead : near.ph === 'break' ? H.wait : near.ph === 'go' ? H.ahead : b && b.st !== 'down' ? F.kinds[b.kind].task : H.wait;
    }
    if (o.note && !W.fin) status = P || warn ? status + ' · ' + o.note[1] : o.note[0];   // (something else going on behind the line that is the point of holding it: game/last-ferry.js)
    setObjectiveHud({ kicker: o.kicker || API.kick(), title: o.title, frac: frontFrac(), status, warn });
    for (const q of W.sec) for (const b of q.backs) if (b.m) pulseMarker(b.m, dt, G.gt);
    for (const q of W.sec) if (q.push && q.push.m) pulseMarker(q.push.m, dt, G.gt);
    if (W.fin && W.fin.held && W.fin.t <= 0) return end(o);
    if (W.fin && W.fin.go && W.sec.every(q => q.at === W.D.ours.length - 1)){
      const L = W.men.filter(m => m.side === YOURS && up(m)), in_ = L.filter(m => m.st !== 'run').length;
      if (in_ > L.length * F.taken || W.fin.t <= 0){
        return end(o);
      }
    }
    return false;
  },
};
// what a skipped one leaves (dev console, tests)
export function frontSkip(){ if (!W.on) return; for (const m of [...W.men]) if (m.side === THEIRS){ if (m.e) quietly(m.e); m.e = null; dropMan(m); } for (const s of W.sec){ s.at = W.D.ours.length - 1; for (const b of s.backs) if (b.e && !b.e.dead && enemies.includes(b.e)) quietly(b.e); } won(); }

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HIS LIGHTNING BREAKS WHAT IT HITS (Darth Vexis, from phase II) — the great pillars where he is fought come down one by one, and
// the fallen stone stays: low enough to vault, and cover from his lightning.
//   THE HALL'S   the Sith amphitheatre's own five, in the chapter he is fought in (world/arenas/sith.js, L.breaks);
//   HIS OWN      anywhere else (the training floor, a battle map) he raises four out of the floor as phase II opens, and they
//                sink away when he falls.
// The numbers are data/vexis-room.js PILLARS; how one is built and what is left of it, world/arenas/great-pillar.js.
//
// Any stone in the way stops his lightning. A standing great pillar burns under it, cracks, and comes down toward the hero he was
// after, along an amber band on the floor. A pour that has broken nothing swings to a pillar near them at its end, so every pour
// brings one down. One is always left standing.
//
// Co-op: the host decides ('pr' he raised his, 'pf' one is falling and which way) and deals the blow; every screen has the same
// pillars and drops them itself. A partner who comes in mid-fight gets them as they stand (roomState, roomRestore).

import * as THREE from 'three';
import { G, shared, enemies, solids, pillars as kicks, barrels } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { scene, camera } from '../engine/renderer.js';
import { KC, killCamOn } from '../engine/killcam.js';
import { VEXIS } from '../data/bosses.js';
import { PILLARS as R } from '../data/vexis-room.js';
import { themeFor } from '../data/worlds.js';
import { greatPillar, GREAT } from '../world/arenas/great-pillar.js';
import { setSurfaces } from '../world/surface.js';
import { MOOD } from '../world/atmosphere.js';
import { lampLevel } from '../world/lamps.js';
import { sweepSolids, sweepT, segBlockedTall, spotBlocked, spotInHazard, groundAt } from '../world/collision.js';
import { chunk, throwLoose } from '../world/loose.js';
import { toonUnique, inkHull } from '../world/ink.js';
import { patchNav } from '../enemies/nav.js';
import { damageEnemy } from '../enemies/damage.js';
import { players } from '../player/players.js';
import { playerPos, dashSafe } from '../player/helpers.js';
import { throwBack } from './finale.js';
import { flash } from './vexis.js';
import { tellFx, TELLS } from '../fx/tells.js';
import { puff } from '../fx/ink.js';
import { burst } from '../fx/particles.js';
import { floater } from '../fx/floaters.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { scorchOff } from '../fx/scorch.js';
import { gust } from '../fx/wind.js';
import { STONE } from '../audio/stone.js';
import { S } from '../audio/sfx.js';
import { hooks } from '../net/run.js';

const PI = Math.PI;
const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const r2 = n => Math.round(n * 100) / 100;
const net = (k, e, extra) => { if (hooks.fin) hooks.fin({ k, n: e.nid, ...extra }); };

/* the pillars of this fight. One: where it stands (x, z, r, h), what a body meets (solid, and its two fallen lengths in
   `drums`) and what a wall-run kicks off (kick), its look (view), how hot his lightning has it (heat), and how it is:
     at: 'up' | 'crack' | 'tip' | 'down' | 'rise' | 'sink' | 'off', t s into that · way { dx, dz }: the way it goes · rest: how
     far off its middle its two lengths lie (null: there was no floor for that one) */
let list = [], raised = false, sinking = false;
let mine = null;   // his own four, built when he steps in and kept for as long as that arena stands: { group, list }

/* ---------------- standing, and coming down ---------------- */
function clearDrums(p){
  for (const c of p.drums || []){ const i = solids.indexOf(c); if (i >= 0) solids.splice(i, 1); patchNav(c.x, c.z); }
  p.drums = [];
}
function stand(p){
  clearDrums(p); hideBand(p);
  Object.assign(p, { at: 'up', t: 0, heat: 0, way: null, rest: null, mild: false });
  p.solid.h = p.kick.h = p.h;
  p.view.sink(0); p.view.state('up'); p.view.light(1);
}
// how far its fallen head reaches from its middle, and how far over it goes before the capital meets the floor
const lenOf = p => p.h - GREAT.brk;
const reachOf = p => p.r * 0.8 + Math.sqrt(Math.max(1, lenOf(p) ** 2 - GREAT.brk ** 2));
const overOf = p => PI / 2 + Math.asin(clamp((GREAT.brk - p.r * 1.25) / lenOf(p), 0, 0.9));
const standing = () => list.reduce((n, p) => n + (p.at === 'up' ? 1 : 0), 0);

/* THE WAY IT GOES: toward (x, z) if the floor there can take its two lengths, else the nearest way that can. Never across other
   tall stone, nor over the boss himself. Returns { a (rad), rest } or null: it stays up */
const _to = V3();
function wayDown(p, x, z, e, only){
  const want = Math.atan2(x - p.x, z - p.z), reach = reachOf(p), half = shared.arenaHalf - 2, halfZ = (shared.arenaHalfZ || shared.arenaHalf) - 2;
  const ok = (a, d) => {
    const qx = p.x + Math.sin(a) * d, qz = p.z + Math.cos(a) * d;
    return Math.abs(qx) < half && Math.abs(qz) < halfZ && !spotBlocked(qx, qz, GREAT.drum.solid + R.room) && groundAt(qx, qz, 99) < 0.05;
  };
  const near = clamp(reach * 0.44, p.r + GREAT.drum.len * 0.5 + 0.75, R.rest[0]), far = clamp(reach + R.past, near + GREAT.drum.len + 1.6, R.rest[1]);
  let second = null;
  for (let i = 0; i <= 48; i++){
    const off = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (PI / 24);
    if (only && Math.abs(off) > only) break;
    if (Math.abs(off) > R.aim && second) break;
    const a = want + off, dx = Math.sin(a), dz = Math.cos(a);
    const one = ok(a, near), two = ok(a, far);
    if (!one && !two) continue;
    const end = two ? reach : near + 1.5;
    if ([-0.9, 0, 0.9].some(s => segBlockedTall(p.x + dx * (p.r + 0.8) + dz * s, p.z + dz * (p.r + 0.8) - dx * s, p.x + dx * end + dz * s, p.z + dz * end - dx * s, 2))) continue;
    if (e){ const ex = e.group.position.x - p.x, ez = e.group.position.z - p.z, along = ex * dx + ez * dz; if (along > -1 && along < reach + 1.5 && Math.abs(ex * dz - ez * dx) < R.band + 0.9) continue; }
    const got = { a, rest: [one ? near : null, two ? far : null] };
    if (one && two) return got;
    second = second || got;
  }
  return second;
}
/* bring one down toward (x, z) (the host, or a solo fight). True when it goes */
export function fell(p, x, z, e, only = 0){
  if (!p || p.at !== 'up' || standing() <= R.keep) return false;
  const w = wayDown(p, x, z, e, only);
  if (!w) return false;
  drop(p, w.a, w.rest);
  const mid = clamp(Math.hypot(x - p.x, z - p.z), 3, reachOf(p));
  tellFx('area', V3(p.x + Math.sin(w.a) * mid, 0, p.z + Math.cos(w.a) * mid), R.band * 1.3, R.crack + R.tip);
  tellPartners(p, w, e);
  return true;
}
const tellPartners = (p, w, e) => net('pf', e, { i: list.indexOf(p), a: r2(w.a), s: w.rest.map(d => r2(d || 0)) });
/* FOR SHOW (the turn into phase II: boss/vexis-turns.js): every standing pillar that has a way to go that is clear of everyone, square to
   the line between him and it, so it comes down across the picture: [{ p, a, rest, s: how good a one it is }]. showFall brings one down */
export function showPicks(e){
  const N = R.show, g = e.group.position, he = players.filter(q => q.here), out = [];
  if (standing() > R.keep) for (const p of list){
    const ex = p.x - g.x, ez = p.z - g.z, d = Math.hypot(ex, ez), reach = reachOf(p), m = Math.hypot(p.x, p.z) || 1;
    if (p.at !== 'up' || d < N.near || d > N.far) continue;
    let best = null;
    for (let i = 0; i < 24; i++){
      const a = i * PI / 12, dx = Math.sin(a), dz = Math.cos(a), across = Math.abs(ex * dz - ez * dx) / d;
      if (across < 0.5 || he.some(q => { const ox = q.pos.x - p.x, oz = q.pos.z - p.z, l = ox * dx + oz * dz; return l > -1 && l < reach + N.clear && Math.abs(ox * dz - oz * dx) < R.band + N.clear; })) continue;
      const w = wayDown(p, p.x + dx, p.z + dz, e, 0.01);
      if (!w || w.rest.includes(null)) continue;
      const s = across * 2 - (p.x * dx + p.z * dz) / m * 0.6 - Math.abs(d - N.like) * 0.1;   // (into the middle of the floor rather than out at its edge; a near one first)
      if (!best || s > best.s) best = { p, ...w, s };
    }
    if (best) out.push(best);
  }
  return out;
}
export function showFall(w, e){
  if (!w || w.p.at !== 'up' || standing() <= R.keep) return;
  drop(w.p, w.a, w.rest); tellPartners(w.p, w, e);
}
function drop(p, a, rest){
  Object.assign(p, { at: 'crack', t: 0, way: { dx: Math.sin(a), dz: Math.cos(a) }, rest });
  p.view.state('falling', p.way); p.view.light(1.6);
  const at = V3(p.x, GREAT.brk, p.z);
  STONE.crack(at); S.zap(at);
  dust(at, 5, 1.3, 2.4); chips(at, 8, 5, 0.6);
  G.shake = Math.max(G.shake, 0.35 * nearness(p.x, p.z));
}
// its two lengths, as solid as they look
function lay(p){
  p.drums = [];
  p.rest.forEach(d => {
    if (d == null) return;
    const c = { x: p.x + p.way.dx * d, z: p.z + p.way.dz * d, r: GREAT.drum.solid, h: GREAT.drum.top, fallen: true, matter: 'stone' };
    p.drums.push(c); solids.push(c); patchNav(c.x, c.z);
  });
}
/* it is down: the stump and the two lengths are what stands there now. quiet: as a partner who came in late finds it */
function land(p, e, quiet){
  p.at = 'down'; p.t = 0;
  p.view.state('down', p.way, p.rest); p.view.light(0);
  p.solid.h = p.kick.h = GREAT.brk + 0.1;
  lay(p);
  scorchOff(p.x, p.z, p.r + 0.6, GREAT.brk); hideBand(p);
  if (quiet) return;
  const reach = reachOf(p), near = nearness(p.x + p.way.dx * reach * 0.6, p.z + p.way.dz * reach * 0.6);
  STONE.fall(V3(p.x + p.way.dx * reach * 0.6, 0.5, p.z + p.way.dz * reach * 0.6));
  G.shake = Math.max(G.shake, 0.4 + 0.9 * near); if (near > 0.6) G.hitstop = Math.max(G.hitstop, 0.05);
  for (let d = 1.6; d < reach + 1; d += 1.25){
    const at = V3(p.x + p.way.dx * d, 0.4, p.z + p.way.dz * d);
    dust(at, 3, rand(2.2, 3.1), 4.2, 0.8); if (d > 2.4) chips(at, d > reach - 1.4 ? 7 : 2, 6, 0.5);
  }
  for (const d of [reach * 0.4, reach]){
    const at = V3(p.x + p.way.dx * d, 0.1, p.z + p.way.dz * d);
    spawnGroundShock(at, 0xcfc8bc, 3.4, 0.4, 0.55); gust(V3(at.x, 1, at.z), 7, 16, 0.45); throwLoose(at, null, 6, -1, 9, false);
  }
  if (e && !p.mild) strike(p, e, reach);
}
/* THE FLOOR CLEARED from (x0, z0) to (x1, z1), `w` m to either side, for his last storm (boss/vexis-storm.js): a fallen length that lies on
   it breaks up, and one still on its way down leaves none there and hurts nobody */
export function sweepLane(x0, z0, x1, z1, w){
  const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1;
  for (const p of list){
    if (!p.rest) continue;
    const on = d => { const x = p.x + p.way.dx * d - x0, z = p.z + p.way.dz * d - z0, k = clamp((x * dx + z * dz) / (l * l), 0, 1); return Math.hypot(x - dx * k, z - dz * k) < w + GREAT.drum.solid; };
    const rest = p.rest.map(d => d != null && on(d) ? null : d);
    if (p.at === 'crack' || p.at === 'tip'){ p.rest = rest; p.mild = true; continue; }
    if (p.at !== 'down' || rest.every((d, i) => d === p.rest[i])) continue;
    p.rest.forEach((d, i) => { if (d !== rest[i]){ const at = V3(p.x + p.way.dx * d, 0.7, p.z + p.way.dz * d); dust(at, 6, 1.8, 2.6); chips(at, 7, 5, 0.5); } });
    clearDrums(p); p.rest = rest; p.view.state('down', p.way, rest); lay(p);
  }
}
/* who is under it (the host's word, as with every blow of his): a dash takes a hero through it, else it hurts and throws them
   out from under it. Other foes are hurt too, and a fuel drum it lands on goes up */
function strike(p, e, reach){
  const { dx, dz } = p.way, under = (q, pad) => {
    const ox = q.x - p.x, oz = q.z - p.z, along = ox * dx + oz * dz, side = ox * dz - oz * dx;
    return along > 0.3 && along < reach + 0.9 + pad && Math.abs(side) < R.band + pad ? side || 0.01 : 0;
  };
  for (const q of players){
    const side = q.here && !q.down && q.pos.y < 2.4 ? under(q.pos, 0.1) : 0;
    if (!side) continue;
    if (q.local && dashSafe()){ floater(playerPos(), 'EVADED', '#bfe8ff'); continue; }
    const s = Math.sign(side);
    throwBack(e, q, R.dmg, { x: dz * s, z: -dx * s }, R.throw + R.band - Math.abs(side));
  }
  for (const o of enemies.slice()){ if (o === e || o.dead || o.net) continue; const side = under(o.group.position, 0.2); if (side) damageEnemy(o, R.foe, V3(dz * Math.sign(side), 0, -dx * Math.sign(side)), 8); }
  for (const b of barrels) if (b.fuse < 0 && under(b.mesh.position, 0.4)) b.fuse = 0.05;
}

/* ---------------- his lightning meets stone (boss/vexis.js, the move) ---------------- */
const _end = V3(), _hit = V3();
let crawl = 0;
// the arc from his hand at `from` would end at `to`: where stone stops it, or null. `pour` burns what it stops on
export function stopAt(from, to){
  const l = from.distanceTo(to); if (l < 0.8) return null;
  _to.copy(to).sub(from).multiplyScalar(0.35 / l).add(from);   // (from just past his fingers: he may stand against stone)
  const c = sweepSolids(_to.x, _to.y, _to.z, to.x, to.y, to.z, 0.16);
  stopAt.on = c;
  return c ? _hit.copy(to).sub(_to).multiplyScalar(sweepT).add(_to) : null;
}
export function pour(e, C, M, from, to, dt){
  const c = VEXIS.moves.lightning, p = whipTo(e, C, M, from, c);
  if (p){
    // the end of a pour that has broken nothing: the arc swings off the hero and into a pillar near them
    if (!M.end) M.end = to.clone();
    const a = Math.atan2(from.x - p.x, from.z - p.z), y = 2.3 + 0.5 * Math.sin(M.t * 9);
    _end.set(p.x + Math.sin(a) * p.r, y, p.z + Math.cos(a) * p.r);
    M.end.lerp(_end, 1 - Math.exp(-13 * dt));
    if (M.end.distanceTo(_end) < 1.2) burn(p, e, C, M, dt * R.burn / Math.max(0.1, R.whip.t - 0.25), M.end);
    return M.end;
  }
  const at = stopAt(from, to);
  if (!at) return null;
  const hit = list.find(q => q.solid === stopAt.on);
  if (hit && hit.at === 'up') burn(hit, e, C, M, dt, at);
  else if (Math.random() < dt * 14) burst(at, VEXIS.lightningColor, 2, 5, 2, 0.5);
  return at;
}
// the pillar the end of this pour goes into: standing, near the hero, with nothing in between, and floor for it to fall on
function whipTo(e, C, M, from, c){
  if (M.felled || M.t < c.windup + M.dur - R.whip.t || (M.told && !M.surged)) return null;   // (never out of a surge it has already shown)
  if (M.whip === undefined){
    M.whip = null;
    if (standing() > R.keep){
      const near = list.filter(p => p.at === 'up').map(p => ({ p, d: Math.hypot(p.x - C.pp.x, p.z - C.pp.z) })).filter(o => o.d < R.whip.range).sort((a, b) => a.d - b.d);
      for (const { p } of near){
        if (stopAt(from, _end.set(p.x, 2.4, p.z)) && stopAt.on === p.solid && wayDown(p, C.pp.x, C.pp.z, e)){ M.whip = p; break; }
      }
    }
  }
  return M.whip && M.whip.at === 'up' ? M.whip : null;
}
// his lightning on a standing one: it glows and spits, little arcs run over it, and after PILLARS.burn s it goes
function burn(p, e, C, M, dt, at){
  p.heat += dt; p.lit = G.gt;
  if ((crawl -= dt) <= 0){
    crawl = 0.07;
    const a = Math.random() * PI * 2, b = a + rand(-1.4, 1.4), y = rand(1, 4.5), on = (k, h) => V3(p.x + Math.sin(k) * (p.r + 0.12), h, p.z + Math.cos(k) * (p.r + 0.12));
    flash(on(a, y), on(b, y + rand(-1.6, 1.6)), VEXIS.lightningColor, 0.12, 0.35, 0.55);
    burst(at, 0xe8d8ff, 3, 6, 3, 0.5); if (Math.random() < 0.4) chips(at, 1, 3, 0.3);
  }
  if (p.heat >= R.burn && !M.felled){ if (fell(p, C.pp.x, C.pp.z, e)) M.felled = true; else p.heat = R.burn * 0.6; }
}
// a spot he comes out of smoke on (his blink, his charge): out of any stone, still beside the hero
export function clearSpot(at, pp){
  if (!spotBlocked(at.x, at.z, 0.9)) return at;
  const d = Math.hypot(at.x - pp.x, at.z - pp.z), a = Math.atan2(at.x - pp.x, at.z - pp.z), h = shared.arenaHalf - 1.5, hz = (shared.arenaHalfZ || shared.arenaHalf) - 1.5;
  for (let i = 1; i <= 16; i++){
    const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (PI / 8), x = pp.x + Math.sin(b) * d, z = pp.z + Math.cos(b) * d;
    if (Math.abs(x) < h && Math.abs(z) < hz && !spotBlocked(x, z, 0.9)){ at.x = x; at.z = z; break; }
  }
  return at;
}

/* ---------------- HIS OWN: raised out of the floor where the place has none ---------------- */
// built, out of sight, as he steps in (so the turn into phase II costs nothing), and kept while that arena stands
function build(){
  if (mine && mine.group === shared.arenaGroup) return mine.list;
  const T = themeFor({ layout: 'sith' }), here = themeFor(shared.arenaLevel || {}), N = R.raise;
  if (!T) return [];
  setSurfaces(T);   // (the Citadel's own stone, whatever this place is made of)
  mine = { group: shared.arenaGroup, list: Array.from({ length: N.n }, (_, i) => {
    const h = N.h[0] + (N.h[1] - N.h[0]) * ((i * 0.618) % 1), p = { own: true, x: 0, z: 0, r: N.r, h, at: 'off', t: 0, heat: 0, drums: [] };
    p.solid = { x: 0, z: 0, r: N.r, h, matter: 'stone' }; p.kick = { x: 0, z: 0, r: N.r, h };
    p.view = greatPillar({ r: N.r, h, side: 0, seam: PI / 2, foot: true }, T.pal, T.ink); p.view.sink(99);
    return p;
  }) };
  setSurfaces(here);
  return mine.list;
}
const has = p => solids.includes(p.solid);
function putDown(p){   // out of the way again: nothing of it stands
  clearDrums(p); hideBand(p);
  for (const [l, c] of [[solids, p.solid], [kicks, p.kick]]){ const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); }
  if (p.at !== 'off') patchNav(p.x, p.z);
  p.at = 'off'; p.view.sink(99);
}
// four clear spots in a ring round him and the hero (fewer, where the floor is full)
function spots(e){
  const N = R.raise, he = players.filter(p => p.here), g = e.group.position, me = he[0] ? he[0].pos : g, out = [];
  const h = shared.arenaHalf - N.edge, hz = (shared.arenaHalfZ || shared.arenaHalf) - N.edge;
  const cx = clamp((g.x + me.x) / 2, -Math.max(0, h - N.ring), Math.max(0, h - N.ring)), cz = clamp((g.z + me.z) / 2, -Math.max(0, hz - N.ring), Math.max(0, hz - N.ring));
  const free = (x, z) => Math.abs(x) < h && Math.abs(z) < hz && !spotBlocked(x, z, N.r + N.clear) && !spotInHazard(x, z, N.r + 1) && [0, 1, 2, 3].every(k => groundAt(x + Math.sin(k * PI / 2) * 1.6, z + Math.cos(k * PI / 2) * 1.6, 99) < 0.05)
    && he.every(p => Math.hypot(p.pos.x - x, p.pos.z - z) > N.hero) && Math.hypot(g.x - x, g.z - z) > N.hero * 0.8 && !barrels.some(b => Math.hypot(b.mesh.position.x - x, b.mesh.position.z - z) < 3.5)
    && out.every(o => Math.hypot(o[0] - x, o[1] - z) > 7);
  const a0 = Math.atan2(me.x - g.x, me.z - g.z) + PI / N.n;   // (to either side of the line between them, never on it)
  for (let i = 0; i < N.n; i++){
    find: for (const dr of [0, 1.5, -1.5, 3, 5]) for (const da of [0, 0.2, -0.2, 0.4, -0.4, 0.62, -0.62]){
      const a = a0 + i * PI * 2 / N.n + da, x = cx + Math.sin(a) * (N.ring + dr), z = cz + Math.cos(a) * (N.ring + dr);
      if (free(x, z)){ out.push([r2(x), r2(z), r2(Math.atan2(cx - x, cz - z))]); break find; }
    }
  }
  return out;
}
// at: [[x, z, side]…] · now: already standing (a retry's, a late partner's)
function raise(at, now){
  raised = true; list = [];
  const own = build();
  at.forEach(([x, z, side], i) => {
    const p = own[i]; if (!p) return;
    p.x = p.solid.x = p.kick.x = x; p.z = p.solid.z = p.kick.z = z; p.side = side;
    p.view.place(x, z, side);
    if (!has(p)){ solids.push(p.solid); kicks.push(p.kick); }
    stand(p); list.push(p);
    if (now){ patchNav(x, z); return; }
    p.at = 'rise'; p.t = -i * R.raise.gap; p.view.sink(99); p.solid.h = p.kick.h = 0.1;
    spawnGroundShock(V3(x, 0.1, z), TELLS.area.color, p.r * 2.4, 0.7, 0.8);
  });
}

// (the host, or a solo fight) his four, up out of the floor now. The pillars, or null: he had them up already, or stands among great ones
export function raiseHis(e){
  if (raised) return null;
  const at = spots(e);
  raise(at, false); net('pr', e, { s: at });
  return list;
}

/* ---------------- every frame ---------------- */
export function roomFrame(e, dt, host){
  if (host && e.fin.phase >= 2 && !e.fin.over) raiseHis(e);   // (as he gets up into phase II: boss/vexis-turns.js. A retry, or a test: here)
  for (const p of list) step(p, e, dt, host);
  tickChips(dt);
  if (KC.w) clearLens();
}
function step(p, e, dt, host){
  p.t += dt;
  if (p.at === 'up'){
    if (p.heat > 0 && !(G.gt - (p.lit || -9) < 0.1)) p.heat = Math.max(0, p.heat - R.cool * dt);
    p.view.light(lampLevel() + 2.4 * Math.min(1, p.heat / R.burn));   // (its seam goes out with the other lamps: boss/vexis-dark.js)
  } else if (p.at === 'crack'){
    p.view.tip(0.02 * ss(0, R.crack, p.t), p.way, 1); showBand(p, 0.2 + 0.2 * ss(0, R.crack, p.t));
    if (p.t >= R.crack){ p.at = 'tip'; p.t = 0; STONE.groan(V3(p.x, 4, p.z), R.tip); }
  } else if (p.at === 'tip'){
    const k = Math.min(1, p.t / R.tip);
    p.view.tip(0.02 + (overOf(p) - 0.02) * Math.pow(k, 2.5), p.way); p.view.light(1.6 * (1 - k)); showBand(p, 0.4 + 0.25 * k + 0.12 * Math.sin(p.t * 26));
    if (Math.random() < dt * 22) dust(V3(p.x + p.way.dx * p.r, GREAT.brk, p.z + p.way.dz * p.r), 1, 0.9, 1.6);
    if (k >= 1) land(p, host ? e : null);
  } else if (p.at === 'rise'){
    if (p.t < 0) return;
    if (!p.told){ p.told = true; STONE.grind(V3(p.x, 1, p.z), R.raise.time); }
    const up = p.h * ss(0, R.raise.time, p.t);
    p.solid.h = p.kick.h = Math.max(0.1, up); p.view.sink(p.h - up);
    G.shake = Math.max(G.shake, 0.22 * nearness(p.x, p.z));
    if (Math.random() < dt * 26){ const a = Math.random() * PI * 2; dust(V3(p.x + Math.sin(a) * p.r * 1.5, 0.3, p.z + Math.cos(a) * p.r * 1.5), 1, rand(0.8, 1.3), 1.6); if (Math.random() < 0.4) chips(V3(p.x + Math.sin(a) * p.r * 1.4, 0.3, p.z + Math.cos(a) * p.r * 1.4), 1, 3.4, 0.35); }
    if (p.t >= R.raise.time){ p.told = false; stand(p); patchNav(p.x, p.z); }
  } else if (p.at === 'sink'){
    if (killCamOn() && !p.told) p.t -= dt;   // (once the shots of his fall are over: the dust of it would lie all over them)
    if (p.t < 0) return;
    if (!p.told){ p.told = true; STONE.grind(V3(p.x, 1, p.z), R.raise.sink * 0.7); }
    const k = ss(0, R.raise.sink, p.t);
    p.view.sink(k * (p.way ? GREAT.brk + 0.6 : p.h + 0.4), true); if (!p.way) p.solid.h = p.kick.h = Math.max(0.1, p.h * (1 - k));
    if (Math.random() < dt * 14){ const a = Math.random() * PI * 2; dust(V3(p.x + Math.sin(a) * p.r * 1.5, 0.3, p.z + Math.cos(a) * p.r * 1.5), 1, 0.9, 1.4); }
    if (p.t >= R.raise.sink) putDown(p);
  }
}

/* ---------------- a fight begins, ends, or is joined ---------------- */
// he steps in: every pillar whole again
export function roomFresh(){
  roomDrop();
  list = shared.greatPillars || []; raised = list.length > 0; sinking = false;
  for (const p of list) stand(p);
  if (!raised && shared.arenaGroup && !shared.auditBuild) build();
}
// he is beaten: what he raised sinks away. The hall's stay as the fight left them
export function roomBeaten(){
  if (sinking) return;
  sinking = true; raised = true;
  for (const p of list){
    if (p.at === 'crack' || p.at === 'tip') land(p, null, true);
    if (!p.own || p.at === 'off') continue;
    clearDrums(p); p.at = 'sink'; p.t = -rand(0, 0.5); p.heat = 0; p.told = false;
  }
}
// the fight is off the floor (over, cleared, or the arena went from under it)
export function roomDrop(){
  for (const p of list){ if (p.own) putDown(p); else if (p.at === 'crack' || p.at === 'tip') land(p, null, true); }
  list = []; raised = false; sinking = false;
  for (const c of flying) c.life = 0; tickChips(0);
}
// co-op: the host's messages (held until his boss stands on this screen too: his puppet can come a moment after them), and how
// things stand for a partner who comes in mid-fight
let held = [];
export function roomNet(m){
  if (m.k !== 'pr' && m.k !== 'pf') return;
  if (!shared.finale || shared.finale.nid !== m.n){ held = [...held.slice(-11), m]; return; }
  if (m.k === 'pr'){ if (!raised) raise(m.s, false); }
  else { const p = list[m.i]; if (p){ if (p.at === 'rise') stand(p); if (p.at === 'up') drop(p, m.a, m.s.map(d => d || null)); } }
}
export function roomState(){
  if (sinking && list.some(p => p.own)) return undefined;
  const down = list.map((p, i) => p.way ? [i, r2(Math.atan2(p.way.dx, p.way.dz)), ...p.rest.map(d => r2(d || 0))] : null).filter(Boolean);
  return { r: raised && list.some(p => p.own) ? list.map(p => [p.x, p.z, p.side]) : undefined, f: down.length ? down : undefined };
}
export function roomRestore(st, e){
  roomFresh();
  if (st && st.r) raise(st.r, true);
  for (const [i, a, s0, s1] of (st && st.f) || []){ const p = list[i]; if (p){ p.way = { dx: Math.sin(a), dz: Math.cos(a) }; p.rest = [s0 || null, s1 || null]; land(p, null, true); } }
  const late = held.filter(m => e && m.n === e.nid); held = [];
  late.forEach(roomNet);
}
// for the moves and the staged shots, the tests and the sims
export const roomPillars = () => list;

/* ---------------- how it looks: the band, the dust, the stones ---------------- */
// how near the local hero is to where it happens: 1 on top of it, 0 out of earshot
const nearness = (x, z) => { const q = playerPos(); return clamp(1.25 - Math.hypot(q.x - x, q.z - z) / 22, 0, 1); };
// the amber band it will come down on (fx/tells.js area)
function showBand(p, k){
  if (!p.band){
    p.band = new THREE.Mesh(new THREE.PlaneGeometry(R.band * 2, 1).rotateX(-PI / 2).translate(0, 0, 0.5),
      new THREE.MeshBasicMaterial({ color: TELLS.area.color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    p.band.renderOrder = 4; scene.add(p.band);
  }
  p.band.position.set(p.x + p.way.dx * p.r * 1.2, 0.07, p.z + p.way.dz * p.r * 1.2); p.band.rotation.y = Math.atan2(p.way.dx, p.way.dz);
  p.band.scale.set(1, 1, reachOf(p) - p.r * 0.2); p.band.material.opacity = k; p.band.visible = true;
}
function hideBand(p){ if (p.band){ scene.remove(p.band); p.band.geometry.dispose(); p.band.material.dispose(); p.band = null; } }
// dust off the stone (darker once he has put the lights out: it has no light of its own)
const _dc = new THREE.Color();
function dust(at, n, size, speed, full = 0.4){   // full: how big it is already as it appears (what lands hides behind it)
  if (camera.position.distanceTo(at) < R.lens[KC.w ? 1 : 0]) return;   // (a cloud of it right before the lens is all you'd see)
  const c = _dc.setHex(0x8a909a).multiplyScalar(1 - 0.72 * MOOD.k).getHex();
  for (let i = 0; i < n; i++){
    const a = Math.random() * PI * 2;
    const m = puff(V3(at.x + Math.sin(a) * 0.4, at.y, at.z + Math.cos(a) * 0.4), c, size * rand(0.8, 1.25), rand(0.7, 1.25), V3(Math.sin(a) * speed, rand(0.4, 1.6), Math.cos(a) * speed), { drag: 2.6, grow0: full, shade: 0.3, op: 0.72, inkW: 0.03 });
    clouds.push([m, m.userData.o]); if (clouds.length > 48) clouds.shift();
  }
}
// a shot cuts in, and what was in the air by its lens already goes (fx/ink.js: a puff is one of a pool, this one for as long as it holds the same options)
const clouds = [];
function clearLens(){ for (const [m, o] of clouds) if (m.userData.active && m.userData.o === o && m.position.distanceTo(KC.lens) < R.lens[1]) m.visible = m.userData.active = false; }
// broken stone thrown off it: one pool, two draw calls, only while some of it is moving
const N = 36, flying = Array.from({ length: N }, () => ({ p: V3(), v: V3(), rot: V3(), spin: V3(), s: 0, life: 0 }));
let rock = null, hull = null, next = 0, any = false;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), OFF = new THREE.Matrix4().makeScale(0, 0, 0);
function chips(at, n, speed, size){
  if (!rock){
    const geo = chunk();
    rock = new THREE.InstancedMesh(geo, toonUnique(0x6b7583), N); hull = new THREE.InstancedMesh(geo, inkHull(0.075), N); hull.instanceMatrix = rock.instanceMatrix;
    for (const m of [rock, hull]){ m.frustumCulled = false; m.userData.noAO = true; m.visible = false; scene.add(m); }
    for (let i = 0; i < N; i++) rock.setMatrixAt(i, OFF);
    rock.receiveShadow = true;
  }
  any = true; rock.visible = hull.visible = true;
  for (let i = 0; i < n; i++){
    const c = flying[next = (next + 1) % N], a = Math.random() * PI * 2, v = speed * rand(0.5, 1.2);
    c.p.set(at.x + Math.sin(a) * 0.5, at.y, at.z + Math.cos(a) * 0.5); c.v.set(Math.sin(a) * v, rand(0.5, 1.2) * speed, Math.cos(a) * v);
    c.spin.set(rand(-9, 9), rand(-6, 6), rand(-9, 9)); c.s = size * rand(0.45, 1.1); c.life = rand(1.1, 2.4);
  }
}
function tickChips(dt){
  if (!any) return;
  any = false;
  flying.forEach((c, i) => {
    if (!(c.life > 0)){ rock.setMatrixAt(i, OFF); return; }
    any = true; c.life -= dt; c.v.y -= 20 * dt; c.p.addScaledVector(c.v, dt); c.rot.addScaledVector(c.spin, dt);
    if (c.p.y < c.s * 0.4 && c.v.y < 0){ c.p.y = c.s * 0.4; c.v.y *= c.v.y < -3 ? -0.32 : 0; c.v.x *= 0.55; c.v.z *= 0.55; c.spin.multiplyScalar(0.4); }
    const k = c.s * Math.min(1, c.life / 0.35);
    rock.setMatrixAt(i, _m.compose(c.p, _q.setFromEuler(_e.set(c.rot.x, c.rot.y, c.rot.z)), _s.set(k, k, k)));
  });
  rock.instanceMatrix.needsUpdate = true; rock.visible = hull.visible = any;
}

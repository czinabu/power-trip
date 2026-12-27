// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHEN THE BEASTS TURN UP (data/wilds.js says which live where; docs/level-design.md, "Creatures as a third side"). One lives on
   the map from the start, off by itself: something to steer clear of, or to bring the enemy to. A pack hears a fight that has
   gone on a while and comes to it: a howl off past the edge, and then they're over it. They go home when the fight is done, and
   everything wild clears off the field before a duel or a boss. Nothing here is ever needed to finish anything.

   CO-OP: the host's, like every foe (net/foes.js); a guest is shown them. */

import { V3, rand } from '../utils.js';
import { G, enemies, shared, bossUp } from '../state.js';
import { WILDS, WILD_MISSIONS, WILD_ZONES, WILD_WHEN as W } from '../data/wilds.js';
import { BEAST_TYPES, BEAST_KIT, isBeast } from '../data/beasts.js';
import { districtAt, zoneOf, isZoneId, ZONE_PREFIX } from '../data/zones.js';
import { routePlan } from '../world/routes.js';
import { spawnEnemy, foeTip } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { navClearance, navRoute, navNearestOpen } from '../enemies/nav.js';
import { mind, quitField } from '../beasts/brain.js';
import { players, heroesHere } from '../player/players.js';
import { missionState } from './mission.js';
import { qualityLevel } from '../engine/quality.js';
import { caption } from '../audio/captions.js';
import { S } from '../audio/sfx.js';

const L = { map: null, D: null, plan: null, t: 0, next: 0, packs: 0, calm: 0, look: 0, pack: 0, wave: 0, due: null, told: {}, rest: {}, denT: {} };
const NO_PACK = { infiltrate: 1, pursuit: 1, snatch: 1, brothers: 1, ramp: 1, loose: 1, corps: 1, word: 1, liftdoor: 1, knock: 1, stroll: 1, duel: 1, flee: 1 };
const flat = (x, z, a, b) => Math.hypot(x - a, z - b);
const beasts = () => enemies.filter(e => isBeast(e) && !e.dead);
const off = () => !BEAST_KIT.in || G.training || G.sandbox || G.hub || G.duel || G.tutorial;

/* what lives on this map, in this mode: a row of WILDS as the mission has it, or null */
function rowFor(){
  if (off()) return null;
  if (G.zone){ const id = isZoneId(G.zone) ? G.zone.slice(ZONE_PREFIX.length) : G.zone, Z = zoneOf(id); return Z && WILD_ZONES[id] ? { zone: Z, ...WILD_ZONES[id] } : null; }
  const R = WILDS[shared.placeLayout]; if (!R || (R.waves && !G.endless)) return null;
  if (!G.mission) return R;
  const def = missionState().def, own = def && WILD_MISSIONS[def.source || def.id];
  if (!def || own === false || (def.objectives || []).every(o => o.kind === 'duel')) return null;
  return own ? { ...R, ...own } : R;
}
// everything wild clears off now: a duel, a boss, or the end of it all is no place for them
function clearOff(now){
  L.due = null;
  for (let i = enemies.length - 1; i >= 0; i--){ const e = enemies[i]; if (!isBeast(e) || e.dead || e.called) continue; if (now) removeEnemy(e), enemies.splice(i, 1); else quitField(e); }
}
/* the main event has the floor: a boss is up or on his way, a duel, the calm after the last fight */
function mainEvent(){
  if (bossUp() || shared.levelPhase === 'bossfight') return true;
  if (!G.mission) return shared.levelPhase !== 'fighting' && shared.levelPhase !== 'between';
  const M = missionState(), o = M.o || (M.def && M.def.objectives[M.i]);
  return !!M.won || !o || o.kind === 'duel';
}
/* the enemy on their feet near a hero, and the middle of them */
function theFight(){
  let n = 0, x = 0, z = 0;
  for (const e of enemies){
    if (e.dead || isBeast(e) || e.converted || e.state === 'spawn' || e.yielding) continue;
    const p = e.group.position; if (!players.some(h => h.here && flat(h.pos.x, h.pos.z, p.x, p.z) < W.near)) continue;
    n++; x += p.x; z += p.z;
  }
  return n >= W.live ? { n, x: x / n, z: z / n } : null;
}

/* ---------- the one that stays ---------- */
const lane = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return flat(x, z, ax + dx * k, az + dz * k); };
/* open ground of its own: off the mission's places and the ways its people walk, but near enough to be of use */
function homeFor(type){
  const hx = shared.arenaHalf - 5, hz = (shared.arenaHalfZ || shared.arenaHalf) - 5, P = L.plan, r = BEAST_TYPES[type].k.r + 1.3, stops = P && P.stops.length ? P.stops : [[0, 0]];
  const start = P && P.start || [players[0].pos.x, players[0].pos.z], [lo, hi] = W.stays;
  let best = null, bs = -1e9, routes = 5;
  const all = [];
  for (let i = 0; i < 140; i++){
    const x = rand(-hx, hx), z = rand(-hz, hz); if (navClearance(x, z) < r) continue;
    let near = 1e9; for (const s of stops) if (s[0] !== undefined) near = Math.min(near, flat(x, z, s[0], s[1]));
    let sc = -Math.max(0, lo - near) * 3 - Math.max(0, near - hi) + Math.min(4, navClearance(x, z)) + rand(0, 5);
    for (const h of players) if (h.here) sc -= Math.max(0, W.clear - flat(x, z, h.pos.x, h.pos.z)) * 4;
    sc -= Math.max(0, W.clear - flat(x, z, start[0], start[1])) * 3;
    if (P){ for (const l of P.lanes) sc -= Math.max(0, 7 - lane(x, z, l)) * 4; for (const [kx, kz, kr] of P.keep) sc -= Math.max(0, (kr || 0) + 6 - flat(x, z, kx, kz)) * 3; }
    all.push([sc, x, z]);
  }
  for (const [sc, x, z] of all.sort((a, b) => b[0] - a[0])){ if (routes-- <= 0) break; if (sc > bs && navRoute(start[0], start[1], x, z, 0, 6000)){ best = { x, z }; bs = sc; break; } }
  return best;
}
function settle(type, at){
  const e = spawnEnemy(type, V3(at.x, 0, at.z), { coat: L.D.coat, quiet: true }); if (!e) return null;
  e.group.rotation.y = rand(0, 6.28); e.st = 0; e.stays = true; mind(e).home = { x: at.x, z: at.z };
  return e;
}

/* ---------- the pack that comes ---------- */
/* where they come over the edge: near the fight, never on top of a hero, and where he'll see it if there's a choice */
function edgeFor(F){
  const h = shared.arenaHalf, hz = shared.arenaHalfZ || h, q = { x: 0, z: 0 }, sees = Math.sin(G.yaw), seesZ = Math.cos(G.yaw), me = players[0].pos;
  let best = null, bs = 1e9;
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = -0.85; k <= 0.86; k += 0.1){
    const x = nx ? nx * h : k * h, z = nz ? nz * hz : k * hz;
    if (players.some(p => p.here && flat(p.pos.x, p.pos.z, x, z) < W.far)) continue;
    if (!navNearestOpen(x - nx * 2.5, z - nz * 2.5, 0, 2.5, q)) continue;
    const d = flat(x, z, F.x, F.z), m = flat(x, z, me.x, me.z) || 1, see = ((x - me.x) * sees + (z - me.z) * seesZ) / m;
    const s = d + (d < 14 ? 20 : 0) - Math.max(-0.4, see) * 16 + rand(0, 8);
    if (s < bs){ bs = s; best = { x, z, nx, nz, in: { x: q.x, z: q.z } }; }
  }
  return best;
}
/* the one of them nearest to (x, z): where a pack makes for (two lines of men have nobody in the middle) */
function nearestMan(x, z, F){
  let q = F, bd = 1e9;
  for (const e of enemies){ if (e.dead || isBeast(e) || e.converted || e.ward != null) continue; const p = e.group.position, d = flat(p.x, p.z, x, z); if (d < bd && players.some(h => h.here && flat(h.pos.x, h.pos.z, p.x, p.z) < W.near)){ bd = d; q = { x: p.x, z: p.z }; } }
  return q;
}
const packOf = (R) => Math.max(2, R.n + Math.min(W.party, heroesHere() - 1) - (qualityLevel() === 'low' ? 1 : 0));
function howl(x, z){ const p = V3(x, 1, z); S.beast({ t: { body: 'hound' }, group: { position: p } }, 'howl'); caption('howl', p); }
function sendPack(R, F){
  const at = edgeFor(F); if (!at) return false;
  howl(at.x, at.z); L.due = { t: W.warn, R, at, F }; return true;
}
function comeIn({ R, at, F }){
  const n = packOf(R), pack = ++L.pack; F = nearestMan(at.x, at.z, F);
  for (let i = 0; i < n; i++){
    const side = (i - (n - 1) / 2) * 1.9, out = R.rim ? 0.6 : 8 + (i % 2) * 2.5;
    const x = at.x + at.nx * out - at.nz * side, z = at.z + at.nz * out + at.nx * side;
    const e = spawnEnemy(R.comes, V3(x, 0, z), { coat: R.coat, pack, packN: n, quiet: i > 0 }); if (!e) continue;
    e.group.position.set(x, 0, z); e.group.rotation.y = Math.atan2(-at.nx, -at.nz); e.st = 0; e.state = 'beast'; e.came = true;
    const M = mind(e); M.do = 'come'; M.out = true; M.wait = i * 0.22 + rand(0, 0.12); M.in = { x: at.in.x - at.nz * side * 0.5, z: at.in.z + at.nx * side * 0.5 }; M.to = { x: F.x, z: F.z }; M.home = { x: F.x, z: F.z };
    if (R.rim){ M.rim = R.rim; e.group.visible = false; }
  }
}

/* ---------- the open zones ---------- */
// somewhere a pack can run in from, or a den can be: in this district, out of every hero's reach, on ground that walks to him
function zoneSpot(Z, id, h, from, to, room){
  for (let k = 0, routes = 4; k < 22 && routes > 0; k++){
    const a = rand(0, Math.PI * 2), r = rand(from, to), x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r, d = districtAt(Z, x, z);
    if (!d || d.id !== id || navClearance(x, z) < room) continue;
    if (players.some(p => p.here && flat(p.pos.x, p.pos.z, x, z) < from * 0.8)) continue;
    routes--; if (navRoute(x, z, h.x, h.z, 0, 3200)) return { x, z };
  }
  return null;
}
function zoneBeat(D, F, dt){
  const T = W.zone, Z = D.zone;
  for (let i = enemies.length - 1; i >= 0; i--){ const e = enemies[i]; if (!isBeast(e) || e.dead) continue; const p = e.group.position; if (players.every(h => !h.here || flat(h.pos.x, h.pos.z, p.x, p.z) > T.letGo)) removeEnemy(e), enemies.splice(i, 1); }
  for (const k in L.rest) L.rest[k] -= dt;
  for (const h of players){
    if (!h.here) continue;
    const d = districtAt(Z, h.pos.x, h.pos.z), R = d && D[d.id]; if (!R) continue;
    if (R.den && !(L.rest['den' + d.id] > 0) && !beasts().some(e => e.stays)){
      const at = zoneSpot(Z, d.id, h.pos, T.den[0], T.den[1], BEAST_TYPES[R.den].k.r + 1.2);
      L.rest['den' + d.id] = at ? T.denRest : 6; if (at) settle(R.den, at);
    }
    if (R.comes && F && L.t > L.next && !(L.rest[d.id] > 0) && !beasts().some(e => e.came)){
      const at = zoneSpot(Z, d.id, h.pos, T.from, T.to, 1.1); if (!at) continue;
      L.rest[d.id] = T.rest; howl(at.x, at.z);
      const n = packOf(R), pack = ++L.pack;
      for (let i = 0; i < n; i++){
        const q = { x: at.x, z: at.z }; navNearestOpen(at.x + Math.sin(i * 2.4) * 1.8, at.z + Math.cos(i * 2.4) * 1.8, 0, 2, q);
        const e = spawnEnemy(R.comes, V3(q.x, 0, q.z), { coat: D.coat, pack, packN: n, quiet: i > 0 }); if (!e) continue;
        e.st = 0; e.state = 'beast'; e.came = true; const M = mind(e); M.do = 'go'; M.t = 12; M.spot = { x: F.x, z: F.z }; M.home = { x: F.x, z: F.z };
      }
      return;
    }
  }
}

/* once a frame (main.js): the host's, or a hero's alone */
export function updateWilds(dt){
  if (G.coopGuest || dt <= 0) return;
  if (L.map !== shared.arenaGroup){   // a new map (or the same one over again)
    Object.assign(L, { map: shared.arenaGroup, D: rowFor(), plan: null, t: 0, next: rand(...W.first), packs: 0, calm: 0, look: 0.6, wave: 0, due: null, told: {}, rest: {} });
    L.fresh = !!L.D; shared.wildRim = L.D && L.D.rim || 0;
  }
  const D = L.D; if (!D) return;
  if (L.due && (L.due.t -= dt) <= 0){ const d = L.due; L.due = null; comeIn(d); }
  if ((L.look -= dt) > 0) return;
  const step = 0.3; L.look = step;
  if (off()){ L.D = null; return; }
  const B = beasts();
  for (const e of B) if (e.stays && !L.told[e.type] && players[0].here && (e.riled || flat(players[0].pos.x, players[0].pos.z, e.group.position.x, e.group.position.z) < 24)){ L.told[e.type] = 1; foeTip(e.type); }
  if (!D.zone && mainEvent()){ clearOff(G.cutscene); return; }
  const F = theFight();
  if (F){ L.t += step; L.calm = 0; } else if ((L.calm += step) > W.quiet) for (const e of B) if (e.came && !e.quits){ e.quits = true; quitField(e); }
  // one that came and has nobody in front of it goes where the noise is
  if (F) for (const e of B) if (e.came && !e.quits && e.b && e.b.do === 'graze'){ const p = e.group.position, q = nearestMan(p.x, p.z, F); e.b.do = 'go'; e.b.t = 8; e.b.spot = { x: q.x, z: q.z }; }
  if (D.zone) return zoneBeat(D, F, step);
  if (L.fresh){
    L.fresh = false; const def = G.mission && missionState().def; L.plan = def ? routePlan(def) : null;
    L.wave = G.endlessWave || 0; L.stayed = L.wave; L.last = -9;
    if (D.stays){ const at = homeFor(D.stays); if (at) settle(D.stays, at); }
  }
  // survival: a new one now and then, once the last is gone
  if (G.endless && G.endlessWave !== L.wave){
    L.wave = G.endlessWave;
    if (D.stays && !B.some(e => e.stays) && G.endlessWave - (L.stayed || 0) >= W.waves + 1){ L.stayed = G.endlessWave; const at = homeFor(D.stays); if (at) settle(D.stays, at); }
  }
  if (!D.comes || !F || L.due || L.t < L.next || B.some(e => e.came)) return;
  if (G.endless ? (D.waves && G.endlessWave < D.waves) || G.endlessWave - L.last < W.waves : L.packs >= W.most) return;
  if (G.mission){ const M = missionState(), o = M.o; if (!o || NO_PACK[o.kind] || M.failT > 0) return; }
  if (F.n > W.crowd) return;
  if (sendPack(D, F)){ L.packs++; L.last = G.endlessWave; L.next = L.t + rand(...W.next); } else L.next = L.t + 5;
}
/* tests and the console: what the map has, and hurrying it along */
export const wildsInfo = () => ({ row: L.D, t: L.t, next: L.next, packs: L.packs, due: !!L.due, up: beasts().map(e => ({ type: e.type, do: e.b && e.b.do, stays: !!e.stays, came: !!e.came, x: e.group.position.x, z: e.group.position.z })) });
export const hurryWilds = () => { L.next = 0; L.last = -9; L.packs = 0; };

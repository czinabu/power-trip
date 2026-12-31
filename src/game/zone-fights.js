// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OPEN ZONE'S PATROLS (data/zone-jedha.js THREAT has them, by district): while a hero walks a district that has any,
// a patrol comes round a corner some way off, on open ground that walks to them, and hunts them. Beat it and the district
// rests a while before the next. The further from the gate, the tougher the patrol (its tier is a wave's worth: the foes'
// health and tricks follow it, enemies/elites.js). A patrol nobody is near any more (every hero well off) is let go.
// A district can send RIDERS instead (`ride` in its threat: bands of data/raiders.js roles, in turn): they come in from a long way off, on
// speeders, and once its `lookout` quest is done somebody up high calls out which way.
// A quest's foes (game/zone-quests.js) come on top of these, and are never let go.
//
// CO-OP: the host owns every foe, as in every mode (net/foes.js), so only the host (or a solo hero) sends patrols, and it
// sends them to wherever any hero in the party is walking, not only its own. A guest is shown them. A party of two to four
// draws a little more: the cap rises with each hero, and a district walked by several sends a bigger patrol.

import { G, enemies } from '../state.js';
import { districtAt } from '../data/zones.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { leanList } from './lineups.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { navClearance, navRoute } from '../enemies/nav.js';
import { findClearSpawn } from '../world/collision.js';
import { qualityLevel } from '../engine/quality.js';
import { playerPos } from '../player/helpers.js';
import { partnerStand } from '../net/partner.js';
import { net, connected } from '../net/session.js';
import { V3 } from '../utils.js';
import { zoneMemo } from './profile.js';
import { RAIDER as LAND } from '../data/raiders.js';
import { SEA_RAIDER } from '../data/sea-ride.js';
import { TOLL, tollZ } from '../data/zone-vell.js';
import { clearSea } from '../speeder/water.js';
import { sendRaid, sendRaider } from '../speeder/raiders.js';
import { segBlockedBySolids } from '../world/collision.js';
import { showBanner } from '../ui/banners.js';
import { ordersFor, underRiders, warPassed } from './war.js';

export const FIGHT_TUNE = {
  near: 22, far: 34,   // m from the hero a patrol comes in
  clearOf: 18,         // ...and never closer than this to any hero
  first: 6,            // s in a district before its first patrol
  letGo: 72,           // m: a roaming foe this far from every hero is let go
  every: 0.5,          // s between looks
  capPer: 2,           // co-op: foes the cap rises by for each hero past the first
  partyMax: 2,         // ...and at most this many more in a patrol, one for each more hero walking its district
};
/* a district that is `calm` sends nobody until somebody in the party has given themselves away (game/kheldar-watch.js says when) */
export const ALARM = { on: false };
let RAIDER = LAND;   // (boats, where the zone is `sea`)
const F = { key: null, Z: null, life: null, rest: {}, inT: {}, sent: {}, t: 0 };

export function startZoneFights(Z, key = null){ F.key = key; F.Z = Z; F.life = Z.life || null; RAIDER = F.life && F.life.sea ? SEA_RAIDER : LAND; F.rest = {}; F.inT = {}; F.sent = {}; F.t = 0; ALARM.on = false; }
export function stopZoneFights(){ F.Z = null; F.life = null; }

// every hero in the party, where they stand (the host's own and every guest's)
function heroes(){
  const p = playerPos(), out = [{ x: p.x, y: p.y, z: p.z }];
  if (net.role === 'host' && connected()) for (const P of partnerStand()) out.push({ x: P.pos.x, y: P.pos.y || 0, z: P.pos.z });
  return out;
}
const roaming = () => enemies.filter(e => e.zr && !e.dead);
export const zonePatrols = () => roaming().length;   // (tests)
export function patrolNow(id, x, z){ const th = threats()[id], was = enemies.length; sendPatrol(id, th, { x, z }, menIn(th, ordersFor(), 1)); return enemies.slice(was); }   // (tests: a district's own, here and now)
const menIn = (th, O, hs) => Math.max(1, th.n + (O.more || 0)) + Math.min(FIGHT_TUNE.partyMax, hs - 1);
// how tough a foe sent now is: the district's tier (its health is set as it spawns, enemies/elites.js enemyHpScale)
// a zone's patrols can end for good, once one of its quests is done (data/zone-tython.js `quiet`; in a party, by the host)
const quiet = () => !!(F.key && F.life.quiet && (zoneMemo(F.key).quests || {})[F.life.quiet]);
const doneHere = (id) => !!(id && F.key && (zoneMemo(F.key).quests || {})[id]);
// who is out there: other lists once a quest has changed the place for good (`after`: data/zone-orvane.js)
const threats = () => F.life.after && doneHere(F.life.after.quest) ? F.life.after.threat : F.life.threat;
export function zoneTier(x, z){
  const d = F.Z && districtAt(F.Z, x, z), th = d && F.life && threats()[d.id];
  return th && th.tier ? th.tier : 1;
}

/* once a frame (game/zone.js updateZone): the host's or a solo hero's */
export function updateZoneFights(dt){
  if (!F.Z || !F.life || G.coopGuest) return;
  F.t -= dt;
  if (F.t > 0) return;
  F.t = FIGHT_TUNE.every;
  const H = heroes();
  // a roaming foe every hero has left far behind goes
  for (let i = enemies.length - 1; i >= 0; i--){
    const e = enemies[i];
    if (!e.zr || e.dead) continue;
    const p = e.group.position;
    if (H.every(h => Math.hypot(h.x - p.x, h.z - p.z) > (e.raid ? e.raid.away ? RAIDER.gone : RAIDER.letGo : FIGHT_TUNE.letGo))){ if (!(e.raid && e.raid.away)) warPassed(); removeEnemy(e); enemies.splice(i, 1); }
  }
  // which districts a hero is in now, and for how long
  const here = {};
  for (const h of H){ const d = F.life.high && h.y > F.life.high ? null : districtAt(F.Z, h.x, h.z); if (d) (here[d.id] ||= []).push(h); }
  for (const id in F.inT) if (!here[id]) delete F.inT[id];
  const O = ordersFor();   // (what Auditor Marrow has changed here: game/war.js)
  // a party draws more: each hero past the first lifts the cap, and each one walking a district swells its patrol
  const live = roaming(), cap = (F.life.cap[qualityLevel()] || F.life.cap.medium) + FIGHT_TUNE.capPer * (H.length - 1);
  for (const id in here){
    F.inT[id] = (F.inT[id] || 0) + FIGHT_TUNE.every;
    F.rest[id] = Math.max(0, (F.rest[id] || 0) - FIGHT_TUNE.every);
    const th = threats()[id];
    if (!th || !th.tier || quiet() || (th.calm && !ALARM.on) || F.inT[id] < (th.first || FIGHT_TUNE.first) * (O.first || 1) || F.rest[id] > 0) continue;
    const mine = live.filter(e => e.zr === id);
    if (mine.length) continue;   // its patrol is still out
    if (F.sent[id]){ F.sent[id] = 0; F.rest[id] = th.rest * (O.rest || 1); continue; }   // its last one was beaten (or let go): it rests
    if (th.ride){ const at = pickFar(here[id], H); if (at && live.length + 2 <= cap){ sendRiders(id, th, at, here[id]); F.sent[id] = 1; return; } continue; }
    const n = menIn(th, O, here[id].length);
    if (live.length + n > cap) continue;
    const at = pickSpot(id, here[id], H);
    if (!at) continue;
    sendPatrol(id, th, at, n);
    F.sent[id] = 1;
    return;   // (one a look at most)
  }
}
// open ground the patrol can walk to its hero from, in the same district, out of sight of every hero
function pickSpot(id, hs, H){
  let routes = 4;   // (a route is a search: a few a look at most)
  for (let k = 0; k < 18 && routes > 0; k++){
    const h = hs[k % hs.length], a = Math.random() * Math.PI * 2, r = FIGHT_TUNE.near + Math.random() * (FIGHT_TUNE.far - FIGHT_TUNE.near);
    const x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r, d = districtAt(F.Z, x, z);
    if (!d || d.id !== id || navClearance(x, z) < 1.4) continue;
    if (H.some(o => Math.hypot(o.x - x, o.z - z) < FIGHT_TUNE.clearOf)) continue;
    routes--;
    if (!navRoute(x, z, h.x, h.z, 0, 2600)) continue;   // (walks to them: not a yard behind a shut gate)
    return { x, z };
  }
  return null;
}
// out on the salt, a long way off, with nothing between
function pickFar(hs, H){
  const sea = RAIDER.sea, zt = sea ? tollZ() : 0; if (sea && zt > -640 && zt < TOLL.to - 200) return null;   // (the glass tells them when the great wave is coming, and nobody puts out)
  for (let k = 0; k < (sea ? 30 : 14); k++){
    const h = hs[k % hs.length], a = Math.random() * Math.PI * 2, r = RAIDER.come[0] + Math.random() * (RAIDER.come[1] - RAIDER.come[0]), x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r;
    if (Math.max(Math.abs(x), Math.abs(z)) > F.Z.size / 2 - 20 || (sea ? !clearSea(x, z, 6) : Math.max(Math.abs(x), Math.abs(z)) < RAIDER.town + 20) || segBlockedBySolids(x, z, h.x, h.z) || H.some(o => Math.hypot(o.x - x, o.z - z) < RAIDER.come[0] - 25)) continue;
    return { x, z, h };
  }
  return null;
}
const COMPASS = ['SOUTH', 'SOUTH-EAST', 'EAST', 'NORTH-EAST', 'NORTH', 'NORTH-WEST', 'WEST', 'SOUTH-WEST'];
let bands = 0;
function sendRiders(id, th, at, hs){
  const was = G.waveTotal, L = F.life.lookout; G.waveTotal = th.tier;
  const band = [...underRiders(th.ride[bands++ % th.ride.length].map(r => r === 'skiff' && doneHere(F.life.noSkiffs) ? 'gun' : r)), ...Array(Math.min(FIGHT_TUNE.partyMax, hs.length - 1)).fill('gun')];
  for (const e of sendRaid(band, at.x, at.z, at.h.x, at.h.z)) e.zr = id;
  G.waveTotal = was;
  if (L && (zoneMemo(F.key).quests || {})[L.quest]) showBanner(L.title, 'Riders from the ' + COMPASS[Math.round(Math.atan2(at.x - at.h.x, at.z - at.h.z) / (Math.PI / 4) + 8) % 8].toLowerCase() + '.', 2.6, { kicker: L.kicker });
}
// a few riders sent after somebody by a quest: they hunt like any others and are let go like them
export function sendHunters(roles, at){ const h = { x: at.x, z: at.z }, p = pickFar([h], heroes()); if (!p) return; const was = G.waveTotal; G.waveTotal = zoneTier(p.x, p.z); for (const e of sendRaid(roles, p.x, p.z, h.x, h.z)) e.zr = 'flats'; G.waveTotal = was; }
let packs = 0;
function sendPatrol(id, th, at, n = th.n){
  const pack = 'z' + ++packs;   // (beasts run as one pack: beasts/brain.js)
  const was = G.waveTotal;
  G.waveTotal = th.tier;
  const O = ordersFor(), lean = leanList(Array.from({ length: n }, (_, i) => th.foes[i % th.foes.length]), { duels: th.tier >= 2 });   // (data/lineups.js LEAN)
  const foes = O.list ? O.list(lean) : lean, apart = O.apart || 1.8; n = foes.length;
  for (let i = 0; i < n; i++){
    const a = i / n * Math.PI * 2, s = findClearSpawn(at.x + Math.sin(a) * apart, at.z + Math.cos(a) * apart, 1.0);
    spawnEnemy(foes[i], V3(s.x, 0, s.z), { pack, packN: n, quiet: i > 0 });
    enemies[enemies.length - 1].zr = id;
  }
  G.waveTotal = was;
}
// a quest's foes (game/zone-quests.js), at the tier of where they stand: tagged with the quest, never let go
// (written: these are particular people, four of the cook's own, so nobody is traded for somebody who suits the hero better)
export function sendQuestFoes(qid, list, at, written = false){
  const was = G.waveTotal, out = [];
  G.waveTotal = zoneTier(at[0], at[1]);
  if (!written) list = leanList(list, { duels: G.waveTotal >= 2 });
  list.forEach((type, i) => {
    const a = i / list.length * Math.PI * 2, s = findClearSpawn(at[0] + Math.sin(a) * 2.2, at[1] + Math.cos(a) * 2.2, 1.0);
    const r = /^ride:(\w+)/.exec(type);   // ('ride:gun': one on a speeder, already going round: data/raiders.js)
    if (r){ const e = sendRaider(r[1], at[0] + Math.sin(a) * 14, at[1] + Math.cos(a) * 14, a + Math.PI / 2); e.zq = qid; out.push(e); return; }
    spawnEnemy(type, V3(s.x, 0, s.z), { pack: 'q' + qid, packN: list.length });
    const e = enemies[enemies.length - 1]; e.zq = qid; out.push(e);
  });
  G.waveTotal = was;
  return out;
}

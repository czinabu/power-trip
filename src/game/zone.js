// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AN OPEN ZONE, in play (data/zones.js has the zones, world/zone-stream.js builds them in chunks): roam it as any hero,
// with the kit your story has earned, for as long as you like. Reached from a station in every hero's hub, left by the shuttle at
// its gate (or the pause screen's RETURN TO …), and in co-op the whole party roams it together.
//
//   · THE GATE: a zone opens once this hero has closed the chapter it names (data/zones.js `opensAfter`: game/zone-gate.js).
//   · THE KIT: a zone plays like a mission from the Missions page (G.mission is set alongside G.zone, so it is all handed
//     out up front, with no fanfare), but what you carry is what your own story has handed out so far: the forms, powers,
//     guns and gear of every chapter this hero has closed (game/zone-gate.js), not a fixed kit.
//   · WAYSTONES: walking up to one touches it (your profile keeps it: game/profile.js noteZone); tap F at any one to travel
//     to another you've touched. The gate's also takes you home.
//   · DISTRICTS: walking into one names it in a banner; the first time, it counts as seen on your profile.
//   · MAPS: a minimap in the HUD's corner and the full map on M, with fast travel to a touched waystone (ui/zone-map.js).
//   · ITS LIFE: patrols in every district but the gate's (game/zone-fights.js), people who need a hand and moments that
//     test which way you lean (game/zone-quests.js), and secrets set by hand in its corners (game/secrets.js).
//   · BOUNTY HUNTS, off the board by the gate: somebody hidden in the streets to track down and bring in (game/bounty.js).
//   · A FALL is never the end: the hero wakes at the nearest waystone they have touched, whole (player/damage.js onHeroFall).
//   · CO-OP: the host owns the foes, as in every mode (net/foes.js). Everyone lands at the gate, each in their own seat;
//     every screen streams the streets round its own camera, and the host's also round every guest (so a guest's fight
//     stands in streets the host has built). Waystones, falls and districts are each player's own.

import { G, shared, player } from '../state.js';
import { CFG } from '../data/config.js';
import { ZONES, ZONE_PREFIX, ZONE_TUNE as T, districtAt } from '../data/zones.js';
import { startLevel, checkUnlocks, missionFormRanks } from './flow.js';
import { playerPos, maxHp, maxStam } from '../player/helpers.js';
import { findClearSpawn, standY } from '../world/collision.js';
import { updateZoneStream, zoneStreamExtra, zonePlan } from '../world/zone-stream.js';
import { showBanner } from '../ui/banners.js';
import { onInteract, INTERACT_KEY } from './interact.js';
import { pad, inputKeys } from '../engine/gamepad.js';
import { noteZone, zoneMemo, visitZone } from './profile.js';
import { coopRun } from '../net/run.js';
import { ordersOn } from './war.js';
import { HABITS, WORDS } from '../data/marrow.js';
import { zoneDepth, zoneFork } from './zone-gate.js';
import { net, connected } from '../net/session.js';
import { partnerStand } from '../net/partner.js';
import { coopLive } from '../net/foes.js';
import { onHeroFall } from '../player/damage.js';
import { clearDowned } from './revive.js';
import { regroupSquad, refill } from '../allies/squad.js';
import { S, sfx } from '../audio/sfx.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { V3 } from '../utils.js';
import { MUSIC } from '../audio/music.js';
import { startZoneFights, updateZoneFights, zoneTier } from './zone-fights.js';
import { startZoneQuests, updateZoneQuests, zoneQuestMarks } from './zone-quests.js';
import { startHunts, updateHunts } from './bounty.js';
import { startCrust, updateCrust } from './salt-crust.js';
import { endMission } from './mission.js';
import { armDropIn } from './drop-in.js';
import { roomToLook } from './blocking.js';
import { startValley, updateValley } from './valley.js';
import { startKheldar, updateKheldar, kheldarNow } from './kheldar.js';
import { updateWatch } from './kheldar-watch.js';
import { startThane, updateThane, thaneNow } from './thane.js';
import { startTessaril, updateTessaril, tessarilNow } from './tessaril.js';
import { startVell, updateVell, vellNow } from './vell.js';
import { startRemainder, updateRemainder, remainderNow, wakeAboard } from './remainder.js';
import { startVorran, updateVorran, vorranNow } from './vorran.js';
import { startJakku, updateJakku, jakkuNow } from './jakku.js';
import { startKesh, updateKesh, keshNow } from './kesh.js';
import { hubIdFor } from './hub.js';
import { payoffBegin } from './payoff.js';
import { layFree, bringFree, freeMark } from '../speeder/free.js';

// what a zone hands out up front: what this hero's own story has handed out so far (game/zone-gate.js), no more
function storyKit(){
  const kept = zoneFork();   // (Form VII: the one this Jedi kept, once they're past the chapter that offers it)
  if (kept){ G.formFork = kept; (G.stanceUnlocked = G.stanceUnlocked || {})[kept] = true; }
  G.waveTotal = zoneDepth(); checkUnlocks();   // (the depth sets which guns a Mando carries)
  if (G.hero === 'jedi') missionFormRanks();   // (each form at the rank it has earned by fighting in it, as every mode)
}
const ZN = { key: null, Z: null, district: null, named: null, distT: 0, near: null, shownKey: '', arrived: 0, pin: null };
let el = null;
const prompt = () => el || (el = document.getElementById('zonep'));

export const zoneDef = () => ZN.Z;
export const inZone = () => !!G.zone && G.mode === 'play';
export const zoneDistrict = () => ZN.district;

// the F key at a waystone, and a fall: hooked on the first visit (not as this module loads, which may be before
// game/interact.js and player/damage.js have: they import each other round a circle)
let hooked = false;
function hookUp(){
  if (hooked) return; hooked = true;
  onInteract(() => {
    if (!inZone() || !ZN.near || G.zoneFallT > 0) return false;
    S.uiHover && S.uiHover();
    if (openPanel) openPanel(ZN.near);
    return true;
  }, () => inZone() && !!ZN.near && !(G.zoneFallT > 0));
  onHeroFall(() => {
    if (!G.zone || G.mode !== 'play') return false;
    if (G.zoneFallT > 0) return true;
    G.zoneFallT = T.respawn;
    player.hp = 1; clearDowned();
    G.slowmo = 0.35; G.slowmoT = 0.9;
    showBanner(G.hero === 'jedi' ? 'THE FORCE CARRIES YOU' : 'YOU WAKE UP LATER', wakeAboard() ? 'You will not be far from here.' : 'Back at the nearest waystone you have touched.', T.respawn, { kicker: 'FALLEN' });
    return true;
  });
}

/* into a zone: `key` (data/zones.js ZONES). opts.guest: following the host's (co-op), opts.at: a waystone id to land at */
export function startZone(key = 'jedha', opts = {}){
  const Z = ZONES[key]; if (!Z) return false;
  hookUp();
  endMission();   // (left for a zone from the menu, a mission would go on giving its orders and its music out here)
  visitZone(opts.guest ? key : null, coopRun.zw);   // (a guest walks the host's war, not their own: game/profile.js)
  payoffBegin('z:' + key);   // what this visit pays (game/payoff.js)
  shared.atStone = false; ZN.key = key; ZN.Z = Z; ZN.district = null; ZN.named = null; ZN.distT = 0; ZN.near = null; ZN.shownKey = ''; ZN.pin = null; ZN.told = false;
  MUSIC.setHunt(null); MUSIC.setDistrict(null);   // (a bounty taken in the last zone: a zone without a board never said it was over, and its music played on)
  G.missionKit = null;   // (not the guns last picked on the Missions page: the zone's kit is your story's)
  startLevel(0, { level: Z.level, mission: true, zone: key, foeLook: Z.foeLook });   // (a zone may dress its foes: the gate ruins' Hollow Choir)
  storyKit();
  G.waveTotal = 2;   // ...and foes as tough as an early wave (each district sets its own when its fights begin)
  noteZone(key, 'stones', Z.waystones.find(w => w.gate).id);   // the gate's stone is yours from the first visit
  const at = opts.at && Z.waystones.find(w => w.id === opts.at);
  layFree(Z.speeder);   // (a speeder of your own, where the country is wide enough for one)
  land(at ? [at.x, at.z + 3, Math.PI] : Z.spawn, !at && Z.door ? Z.door.y : 0);
  ZN.arrived = performance.now(); doorOff = true;
  if (opts.guest){
    const fresh = G.coopJoin;   // (joining from the menu, not back in after a dropped link)
    G.coopGuest = true; G.coopWasGuest = true; G.coopJoin = false;
    // the host is out in the streets already: land at the waystone by them, or beside them (game/drop-in.js)
    if (!at && fresh) armDropIn('zone', { stones: () => ZN.Z ? ZN.Z.waystones : [], land: (w) => { noteZone(ZN.key, 'stones', w.id); land([w.x, w.z + 3, Math.PI]); } });
  }
  startZoneFights(Z, key); startZoneQuests(key, Z);   // its patrols and its people (game/zone-fights.js, game/zone-quests.js)
  startCrust(key, !!(zoneMemo(key).quests || {}).crust);   // the thin salt on the flats of Orvane (game/salt-crust.js)
  startValley(key, Z);   // the valley outside the temple: the grove, the herd, the children, the old ship (game/valley.js)
  startKesh(key, zonePlan(Z).pieces);   // the garrison at its fires (game/kesh.js)
  startKheldar(key);   // the city out for the night, and the soldiers on their beats (game/kheldar.js)
  startThane(key);   // the high forest: its people, the ropes, and the trappers under them (game/thane.js)
  startTessaril(key);   // the prison moon: its people, the lifts, the lamp and the guards under it (game/tessaril.js)
  startJakku(key);   // the graveyard of ships: the storm that moves the sand, the ropes, its people, and the crews inside (game/jakku.js)
  startVorran(key);   // the shipyard: its people, the lifts, and the wardens on her decks (game/vorran.js)
  startVell(key);   // the storm sea: its people, the moorings, and the great wave (game/vell.js)
  startRemainder(key);   // Auditor Marrow's own ship: the last mission of the war (game/remainder.js)
  startHunts(key, Z);   // ...and the board of people somebody is looking for (game/bounty.js)
  MUSIC.setCue && MUSIC.setCue(null);
  return true;
}
// put the hero down at [x, z, yaw], spread out from the rest of the party in co-op
// y: the height of the ground landed on, for a zone you walk into at the top of a stair (data/zones.js `door`)
function land([x, z, yaw], y = 0){
  const seat = net.status === 'connected' ? net.slot : 0;
  if (seat){ const rx = -Math.cos(yaw), rz = Math.sin(yaw), o = (seat % 2 ? 1 : -1) * Math.ceil(seat / 2) * 2.6; x += rx * o; z += rz * o; }
  const s = y ? { x, z } : findClearSpawn(x, z, CFG.player.radius + 0.8);
  updateZoneStream(true, s.x, s.z);   // the streets round the new spot, before the next frame
  const [px, pz] = y ? [x, z] : roomToLook([s.x, s.z, yaw]);   // (and room for the camera behind them: the shuttle is parked right at their back, game/blocking.js)
  playerPos().set(px, y || standY(px, pz), pz); G.yaw = player.faceYaw = yaw; G.pitch = 0.08;
  player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0;
  if (ZN.arrived && y === 0 && ZN.landed === ZN.Z) bringFree(px, pz, yaw); ZN.landed = ZN.Z;   // (landed again: it is beside you)
  regroupSquad();   // (the trooper's clones come along: allies/squad.js)
}

/* ---------------- your own waypoint (set on the full map: ui/zone-map.js) ---------------- */
// one per player: a mark on the compass and the minimap until you reach it (or clear it, or set another)
const PIN_REACH = 6;   // m: close enough to the waypoint that it has done its job
export const zonePin = () => ZN.pin;
export function setZonePin(x, z){ ZN.pin = ZN.Z ? { x, z } : null; return ZN.pin; }
export function clearZonePin(){ ZN.pin = null; }

/* ---------------- waystones ---------------- */
export const stonesTouched = () => ZN.Z ? ZN.Z.waystones.filter(w => zoneMemo(ZN.key).stones[w.id]) : [];
// travel to a waystone you've touched (ui/zone-ui.js): behind a short fade, the streets there built before it lifts
let fade = null;
export function setZoneFade(fn){ fade = fn; }
export function travelTo(id){
  const w = ZN.Z && ZN.Z.waystones.find(s => s.id === id);
  if (!w || !zoneMemo(ZN.key).stones[id]) return false;
  const go = () => { land([w.x, w.z + 3, Math.PI]); showBanner(w.name, ZN.Z.name, 1.8, { kicker: 'WAYSTONE' }); };
  if (fade) fade(go); else go();
  return true;
}
function nearestStone(p){
  let best = null, bd = Infinity;
  for (const w of stonesTouched()){ const d = Math.hypot(w.x - p.x, w.z - p.z); if (d < bd){ bd = d; best = w; } }
  return best || ZN.Z.waystones.find(w => w.gate);
}
let goHome = null, doorT = 0, doorOff = true;
export function setZoneHome(fn){ goHome = fn; }   // ui/zone-ui.js
export const zoneHomeward = () => { if (goHome) goHome(null); };   // (home from here, now: game/remainder-film.js)
/* a zone you walked into (data/zones.js `door`): back through its door and you are home. Alone, out of the hub it belongs
   to, you simply walk in; a party, or a hero whose home is elsewhere, is asked at the way home's panel instead */
function atDoor(p, dt){
  const D = ZN.Z.door; if (!D) return;
  const inIt = p.x > D.x0 && p.x < D.x1 && p.z > D.z0 && p.z < D.z1 && p.y > D.y - 1.5;
  if (!inIt){ doorOff = false; doorT = 0; return; }
  if (doorOff || (doorT += dt) < 0.15 || G.zoneFallT > 0) return;
  doorOff = true;   // (once a visit)
  if (net.status !== 'connected' && hubIdFor() === D.hub && goHome) goHome(D.wing); else if (openPanel) openPanel(ZN.Z.waystones.find(w => w.gate));
}
let openPanel = null;
export function setZonePanel(fn){ openPanel = fn; }   // ui/zone-ui.js
/* ---------------- a fall ---------------- */
function wake(){
  const w = nearestStone(playerPos()), here = wakeAboard();   // (aboard Marrow's ship: game/remainder.js)
  const go = () => {
    land(here || [w.x, w.z + 3, Math.PI]);
    player.hp = maxHp(); player.force = CFG.player.maxForce; player.stam = maxStam();
    player.reviveGuardT = G.gt + 2.5;
    refill();   // (the second chances a squad or a partner gives: game/revive.js)
    if (here) showBanner('YOU COME ROUND', 'Not far from where you fell.', 2.0); else showBanner(w.name, 'You come round by the waystone.', 2.0, { kicker: 'WAYSTONE' });
  };
  if (fade) fade(go); else go();
}

/* once a frame (main.js) */
/* what a district says of itself, the first time: another thing once the planet's ending is done (`life.after.lines`, data/zones.js) */
const lineOf = (d) => { const A = ZONES[G.zone] && ZONES[G.zone].life && ZONES[G.zone].life.after; return A && A.lines && A.lines[d.id] && (zoneMemo(G.zone).quests || {})[A.quest] ? A.lines[d.id] : d.line; };
export function updateZone(dt){
  const e = prompt();
  if (!G.zone || G.mode !== 'play' || !ZN.Z){ if (e && ZN.shownKey){ e.classList.remove('on'); ZN.shownKey = ''; } return; }
  // the streets: round this camera, and on the host round every guest too
  zoneStreamExtra(net.role === 'host' && connected() ? partnerStand().map(P => ({ x: P.pos.x, z: P.pos.z })) : null);
  updateZoneStream(false);
  if (G.zoneFallT > 0 && (G.zoneFallT -= dt) <= 0){ G.zoneFallT = 0; wake(); }
  const held = G.paused || G.skillSelect || G.cutscene;
  updateValley(held ? 0 : dt); updateKesh(held ? 0 : dt); updateKheldar(held ? 0 : dt); updateThane(held ? 0 : dt); updateTessaril(held ? 0 : dt); updateVell(held ? 0 : dt); updateVorran(held ? 0 : dt); updateJakku(held ? 0 : dt); updateRemainder(held ? 0 : dt);
  updateHunts(held ? 0 : dt); updateCrust(held ? 0 : dt);
  updateZoneQuests(held ? 0 : dt);
  if (held && coopLive() && !G.cutscene){ updateZoneFights(dt); updateWatch(dt); }   // (a shared zone runs on behind this screen's card or pause: the party is still out there)
  if (held) return;
  const p = playerPos();
  if (!G.coopGuest) G.waveTotal = zoneTier(p.x, p.z);   // the foes' tricks follow where the fight is (a guest is sent the host's)
  updateZoneFights(dt); updateWatch(dt);
  // a district walked into names itself in a banner (held a moment, so a border walked along doesn't flicker); the HUD
  // names the one you're in at once
  const d = districtAt(ZN.Z, p.x, p.z);
  ZN.distT = Math.max(0, ZN.distT - dt);
  if (d){ ZN.district = d; MUSIC.setDistrict(d.id); }
  // what Auditor Marrow has done about you here (game/war.js), once a landing
  if (!ZN.told && performance.now() - ZN.arrived > 7500 && !G.cutscene){ ZN.told = true; const h = HABITS[ordersOn(ZN.key)]; if (h) showBanner(WORDS.arrive, h.shut + ' ' + h.open, 6, { kicker: h.name }); }
  if (d && !(player.ride && player.ride.still) && d.id !== ZN.named && ZN.distT <= 0 && performance.now() - ZN.arrived > 2600){
    ZN.named = d.id; ZN.distT = T.districtHold;
    const first = noteZone(ZN.key, 'seen', d.id);
    showBanner(d.name, first ? lineOf(d) : '', first ? 3.4 : 1.8, { kicker: d.kicker });
  }
  if (ZN.pin && Math.hypot(ZN.pin.x - p.x, ZN.pin.z - p.z) < PIN_REACH){ ZN.pin = null; floater(V3(p.x, 2.6, p.z), 'WAYPOINT REACHED', '#f3e7c4'); }
  atDoor(p, dt);
  if (!G.zone || G.mode !== 'play' || G.skillSelect) return;
  // waystones: walk up to touch one, F at it to travel
  ZN.near = null;
  for (const w of ZN.Z.waystones){
    const dd = Math.hypot(w.x - p.x, w.z - p.z);
    if (dd < 5 && noteZone(ZN.key, 'stones', w.id)){
      S.reward && S.reward(1);
      burst(V3(w.x, 2.3, w.z), 0x8ad8ff, 24, 4, 4, 0.8);
      floater(V3(w.x, 3, w.z), 'WAYSTONE', '#8ad8ff');
      showBanner(w.name, 'Waystone touched. Travel here from any other.', 2.2, { kicker: 'WAYSTONE' });
    }
    if (dd < T.reach && !(G.zoneFallT > 0)) ZN.near = w;
  }
  shared.atStone = !!ZN.near;
  const key = ZN.near ? ZN.near.id + (pad.active ? ':pad' : '') : '';
  if (e && key !== ZN.shownKey){
    ZN.shownKey = key;
    if (ZN.near) e.innerHTML = '<kbd>' + inputKeys(INTERACT_KEY) + '</kbd><span>' + (ZN.near.gate ? 'WAYSTONE · THE WAY HOME' : 'WAYSTONE') + '</span>';
    e.classList.toggle('on', !!ZN.near);
  }
}

/* the compass's marks (ui/compass.js): every waystone, the touched ones bright, the side quests, and your own waypoint */
export function zoneMarks(){
  if (!G.zone || !ZN.Z) return [];
  const memo = zoneMemo(ZN.key);
  return [...ZN.Z.waystones.map(w => ({ x: w.x, z: w.z, kind: memo.stones[w.id] ? 'spot' : 'part', label: w.name })), ...zoneQuestMarks(),
    ...[freeMark()].filter(Boolean), ...(ZN.pin ? [{ x: ZN.pin.x, z: ZN.pin.z, kind: 'pin' }] : [])];
}
export const zoneLabel = (key) => (ZONES[key] || ZONES.jedha).name;
export { ZONE_PREFIX, keshNow, kheldarNow, thaneNow, tessarilNow, vellNow, vorranNow, jakkuNow, remainderNow };

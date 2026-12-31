// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SANDBOX: the training room (the Jedi's temple dojo, joined to the hub's training wing by a door, the Mandalorian's throne room). No waves and no clock: call in any foe (data/sandbox.js), switch any
// ability on or off, clear the floor and go again. ui/sandbox-ui.js is the panel that drives it. It opens after Act I with
// what the story has shown so far, and opens up entirely once the campaign is beaten (game/sandbox-unlocks.js).

import { scene } from '../engine/renderer.js';
import { V3 } from '../utils.js';
import { burst } from '../fx/particles.js';
import { floater } from '../fx/floaters.js';
import { shared, G, enemies, player, bolts, isGunner, heroKey, bossUp, recordOf } from '../state.js';
import { CFG } from '../data/config.js';
import { playerPos, maxHp, maxStam } from '../player/helpers.js';
import { spawnEnemy } from '../enemies/spawn.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { clearFallen } from '../enemies/fallen.js';
import { findClearSpawn } from '../world/collision.js';
import { spawnBoss } from '../boss/boss.js';
import { dropFinale, spawnFinale } from '../boss/finale.js';
import { spawnChampion } from './survival.js';
import { spawnDuellist, updateDuellists } from './sandbox-duel.js';
import { isDuellist } from '../data/sandbox-duellists.js';
import { startLevel, syncJediChips, syncMandoChips } from './flow.js';
import { showBanner } from '../ui/banners.js';
import { rowType, rowArm } from '../data/enemies.js';
import { HUBS } from '../data/hub.js';
import { hubIdFor } from './hub.js';
import { PAIRS } from '../data/force-sides.js';
import { SANDBOX_LEVELS, SANDBOX_KIT, SANDBOX_MAPS } from '../data/sandbox.js';
import { SANDBOX_GROUNDS } from '../data/battlemaps.js';
import { buildArena } from '../world/arena.js';
import { clearGrenades } from '../enemies/grenades.js';
import { regroupSquad } from '../allies/squad.js';
import { FORMS, LOADOUT_SLOTS, DEFAULT_LOADOUT, migrateForm } from '../data/forms.js';
import { setLoadout, carryForms } from '../player/jedi/stance.js';
import { carriedThree, pickList, rememberThree } from './equipped.js';
import { chosenSide } from './progression.js';
import { refreshSandboxScope, foeOffered, mapOffered, kitOffered, formOffered, sideOffered } from './sandbox-unlocks.js';
import { battleMapChanged, battleAfterRestart, updateBattle } from './battlesim.js';
import { SF, frontBegin, frontEnd, updateSandboxFront } from './sandbox-front.js';
import { playBossIntro } from './cutscene.js';
import { factionOf } from '../data/factions.js';
import { setFoeLook, lookHooks } from '../enemies/look.js';
export { sandboxUnlocked } from './sandbox-unlocks.js';

// the panel's settings: how many foes a pick calls in, whether they come elite or stand still as dummies
// (god mode is G.sandboxGod, so player/damage.js can read it)
// map: 'room' (the hero's own room) or a battle map's id, remembered across visits
// dojo: walked in from the temple's training wing, so the room is the temple's dojo whoever you play (a guest's Mando too)
// side: whose troops they are (a key of data/factions.js FACTIONS), remembered too
export const SB = { count: 1, elite: false, dummy: false, map: savedMap(), side: savedSide(), dojo: false };
function savedMap(){ try { const m = localStorage.getItem('sw_sandbox_map'); if (m && SANDBOX_GROUNDS[m]) return m; } catch(e){} return 'room'; }
function savedSide(){ try { return factionOf(localStorage.getItem('sw_sandbox_side')).key; } catch(e){} return 'empire'; }

// opts.door: through the training wing's door (data/hub.js `annex`): the dojo itself, not the map picked last, just inside its door
// opts.replay: the fallen screen's retry, which goes back into the battle that was set up (game/battlesim.js)
export function startSandbox(opts){
  const again = !!(opts && opts.replay) && SF.live; frontEnd();
  refreshSandboxScope();
  if (opts && opts.door){ SB.dojo = true; SB.map = 'room'; } else if (!(opts && opts.replay)) SB.dojo = false;
  outDoor = false;
  // the FORCE picks from the panel (ui/sandbox-ui.js): a Force Level and a form mastery rank, or the story's (null)
  { let f = null; try { f = JSON.parse(localStorage.getItem('sw_sandbox_force')); } catch(e){}
    G.sbForceLevel = (f && f.lv) || null; G.sbFormRank = f && f.rank != null ? f.rank : null; }
  if (!mapOffered(SB.map)) SB.map = 'room';   // a world the story hasn't reached yet
  if (!sideOffered(SB.side)) SB.side = 'empire';
  startLevel(0, { level: sandboxLevel(), sandbox: true, foeLook: factionOf(SB.side).look });   // fresh hero and starting kit, in the hero's room (or the picked battle map)
  G.waveTotal = 0;   // foes at their base toughness (HP and elite odds climb with waveTotal)
  placeHero(opts && opts.door);
  const kit = savedKit();
  if (kit) applyKit(kit); else sandboxKitAll(true);   // the first visit: everything (the first of each key-sharing pair)
  chosenPowers();
  if (!isGunner()){ knowForms(); carryForms(carriedThree(pickList('sw_sandbox_forms') || DEFAULT_LOADOUT, sandboxForms()).loadout); }   // (the three carried in every mode: game/equipped.js)
  battleAfterRestart(!!(opts && opts.replay));
  if (again) frontBegin();
}
// THE MOVING FRONT from the panel (game/sandbox-front.js): on its own map, the hero back where the army stands
export function sandboxFront(map = 'grassland'){
  if (!G.sandbox || !mapOffered(map)) return;
  frontEnd(); SF.map = map;
  if (SB.map !== SF.map) setSandboxMap(SF.map); else { sandboxClear(); placeHero(); regroupSquad(); }
  battleMapChanged(); frontBegin();
}

/* ---------- the forms loadout ---------- */
// the room is for trying things: every form the story has shown is known and can go in any slot (G swaps Djem So ⇄
// Shien in place)
export const sandboxForms = () => Object.keys(FORMS).filter(formOffered);
function knowForms(){
  G.stanceUnlocked = G.stanceUnlocked || {};
  for (const id of sandboxForms()) G.stanceUnlocked[id] = true;
}
// a click on a slot steps it to the next ready form not already slotted (then empty, then round again); the last form
// left can't be emptied (an emptied slot that held the form in hand hands the blade to the next form along)
export function cycleSandboxSlot(i){
  if (i < 0 || i >= LOADOUT_SLOTS) return;
  const cur = G.loadout.slice(), opts = [...sandboxForms(), null];
  let at = opts.indexOf(cur[i]);
  for (let n = 0; n < opts.length; n++){
    at = (at + 1) % opts.length;
    const id = opts[at];
    if (id && cur.some((c, j) => j !== i && c && (c === id || (FORMS[id].variant && FORMS[c].variant === FORMS[id].variant)))) continue;   // (one Form V at a time: G swaps it)
    if (!id && cur.filter(Boolean).length <= 1) continue;
    cur[i] = id; break;
  }
  knowForms(); setLoadout(cur); rememberThree();
}

/* ---------- the arena ---------- */
function sandboxLevel(){ const m = SANDBOX_GROUNDS[SB.map]; if (m) return m.level;
  const L = (!SB.dojo && heroKey(SANDBOX_LEVELS)) || SANDBOX_LEVELS.jedi;
  // the dojo is a room of the temple: its door stands open on the training wing, for anyone whose hub the temple is
  return L === SANDBOX_LEVELS.jedi && hubIdFor() === 'temple' ? { ...L, way: { short: HUBS.temple.wings.training.short } } : L;
}
// a map's name on the panels (the room's by hero, or the dojo you walked into)
export const mapLabel = (id) => { const m = SANDBOX_MAPS.find(o => o.id === id); return !m ? '' : typeof m.nm !== 'object' ? m.nm : SB.dojo ? m.nm.jedi : heroKey(m.nm); };
// the room: south of centre, facing the north wall (the crest, or the throne) · a battle map: where the allies start
export function placeHero(atDoor){
  const m = SANDBOX_GROUNDS[SB.map], D = atDoor && shared.roomDoor, [x, z, yaw] = m ? m.spots.allyStart : D ? [D.x, D.z - 6, Math.PI] : [0, -10, 0];
  const s = findClearSpawn(x, z, CFG.player.radius + 1.0);
  playerPos().set(s.x, 0, s.z); G.yaw = player.faceYaw = yaw;
  player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0;
}
// switch arenas from the panel: the floor is cleared and the new one is built in place (the kit stays as it is)
export function setSandboxMap(id){
  if ((id !== 'room' && !SANDBOX_GROUNDS[id]) || !mapOffered(id)) return;
  SB.map = id;
  battleMapChanged();   // a battle set up on the old map doesn't carry over
  try { localStorage.setItem('sw_sandbox_map', id); } catch(e){}
  if (!G.sandbox) return;
  sandboxClear();
  for (const b of bolts) scene.remove(b.mesh); bolts.length = 0;
  clearGrenades();
  const L = sandboxLevel();
  buildArena(L);
  placeHero();
  regroupSquad();   // the squad comes along
  showBanner((L.name.split('—')[1] || L.name).trim(), L.sub, 2.2);
}

/* ---------- the kit ---------- */
// only the rows the story has reached (game/sandbox-unlocks.js)
const kitRows = () => (heroKey(SANDBOX_KIT) || []).filter(kitOffered);
// the last kit this hero used here, or null the first time
function savedKit(){
  try { const v = JSON.parse(localStorage.getItem('sw_sandbox_kit_' + recordOf())); if (Array.isArray(v)) return v.map(migrateForm); } catch(e){}   // older kits named the forms fast / strong
  return null;
}
function saveKit(){
  try { localStorage.setItem('sw_sandbox_kit_' + recordOf(), JSON.stringify(kitRows().filter(r => r.has()).map(r => r.id))); } catch(e){}
}
function syncChips(){ if (isGunner()) syncMandoChips(); else syncJediChips(); }
function applyKit(ids){
  const on = new Set(ids);
  for (const r of kitRows()) if (r.has() !== on.has(r.id)) r.set(on.has(r.id));
  syncChips();
}
// each visit opens with the side of each pair of powers this hero has chosen (game/progression.js); the other can be
// switched on to try, and that lasts for the visit: the choice itself is the story's
function chosenPowers(){
  for (const r of kitRows()){ if (r.sith || kitRows().some(o => o.sith && o.slot && o.slot === r.slot && o.has())) continue;   // (a Sith's power left on last time stays, and its Jedi half off)
    const side = chosenSide(r.from || r.id); if (side != null && r.has() !== side && (!side || kitAvailable(r))) r.set(side); }
  for (const r of kitRows()) if (r.needs && r.has() && !kitAvailable(r)) r.set(false);
  syncChips();
}
export function kitAvailable(r){ return !r.needs || !!kitRows().find(o => o.id === r.needs)?.has(); }
// switch one ability on or off: its key-sharing partner goes off, and an upgrade goes with what it upgrades
export function setSandboxKit(id, on){
  const r = kitRows().find(o => o.id === id); if (!r || !kitAvailable(r)) return;
  if (on && r.slot) for (const o of kitRows()) if (o !== r && o.slot === r.slot && o.has()) o.set(false);
  r.set(on);
  for (const o of kitRows()) if (o.needs && o.has() && !kitAvailable(o)) o.set(false);
  syncChips(); saveKit();
}
// WHOSE POWERS (data/force-sides.js): every pair handed over to one side at once. Back with the Jedi, his halves come on
export const kitSide = () => kitRows().some(r => r.sith && r.has()) ? 'sith' : 'jedi';
export function setKitSide(side){
  const rows = kitRows(), sith = rows.filter(r => r.sith);
  if (side === 'sith') for (const r of sith) setSandboxKit(r.id, true);
  else {
    for (const r of sith) if (r.has()) setSandboxKit(r.id, false);
    for (const [j] of PAIRS) if (rows.some(r => r.id === j) && !rows.some(o => o.has() && o.slot === rows.find(r => r.id === j).slot)) setSandboxKit(j, true);
    if (rows.some(r => r.id === 'judgeUp')) setSandboxKit('judgeUp', true);
  }
}
export function sandboxKitAll(on){
  const taken = new Set();
  for (const r of kitRows()){
    const want = on && (!r.slot || !taken.has(r.slot)) && (!r.needs || taken.has('#' + r.needs));
    if (want){ if (r.slot) taken.add(r.slot); taken.add('#' + r.id); }
    if (r.has() !== want) r.set(want);
  }
  syncChips(); saveKit();
}

/* ---------- foes ---------- */
// WHOSE TROOPS the panel calls in from now on: their uniform, and how they fight (data/factions.js, data/ways.js). The ones
// already on the floor stay as they came
export function setSandboxSide(key){
  if (!sideOffered(key)) return;
  SB.side = factionOf(key).key;
  try { localStorage.setItem('sw_sandbox_side', SB.side); } catch(e){}
  if (G.sandbox){ setFoeLook(factionOf(SB.side).look); if (lookHooks.warm) lookHooks.warm(); }
}
// call in a foe (or a few, fanned out) a short way in front of the hero
let packs = 100;
export function sandboxSpawn(id){
  if (!G.sandbox) return;
  const p = playerPos(), fx = Math.sin(G.yaw), fz = Math.cos(G.yaw), lim = shared.arenaHalf - 3;
  const spot = (i, n) => {
    const side = (i - (n - 1) / 2) * 2.4, d = 9 + (i % 2) * 1.5;
    const x = Math.max(-lim, Math.min(lim, p.x + fx*d + fz*side)), z = Math.max(-lim, Math.min(lim, p.z + fz*d - fx*side));
    return findClearSpawn(x, z, 0.9);
  };
  if (!foeOffered(id)) return;
  if (id === 'boss' || id === 'raid'){
    if (bossUp()){ showBanner('', 'ONE BOSS AT A TIME', 1.2); return; }
    const b = id === 'raid' ? spawnFinale('kharel', { x: p.x + fx * 10, z: p.z + fz * 10 }) : spawnBoss();   // (the raid boss: Darth Kharel, his sunder bar and all)
    const s = spot(0, 1);
    if (b){ b.group.position.set(s.x, 0, s.z); playBossIntro(); }   // (his entrance, once a visit for each boss)
    return;
  }
  G.forceElite = SB.elite; const pack = ++packs;   // (hounds called in together run together: beasts/brain.js)
  for (let i = 0; i < SB.count; i++){
    if (id === 'warbringer'){ spawnChampion(); continue; }
    const s = spot(i, SB.count);
    if (isDuellist(id)) spawnDuellist(id, s.x, s.z, i > 0);
    else spawnEnemy(rowType(id), V3(s.x, 0, s.z), { arm: rowArm(id), pack, packN: SB.count });
    const e = enemies[enemies.length - 1];
    e.home = { x: s.x, z: s.z }; e.dummy = SB.dummy;
  }
  G.forceElite = false;
}
// DUMMIES: every foe on the floor (and every new one) stands still and takes it, or fights back again
export function setSandboxDummy(on){
  SB.dummy = on;
  for (const e of enemies){ e.dummy = on; if (on) e.home = { x: e.group.position.x, z: e.group.position.z }; }
}
// sweep the floor: every foe and the boss go in a puff, without counting as kills
export function sandboxClear(){
  frontEnd();
  for (const e of enemies){
    if (!e.dead) burst(V3(e.group.position.x, 1.2, e.group.position.z), 0xffd28a, 10, 4, 3, 0.8);
    removeEnemy(e);
  }
  enemies.length = 0; clearFallen();
  G.spawnQueue.length = 0;
  dropFinale();
  if (shared.boss){
    scene.remove(shared.boss.group); shared.boss = null;
    if (shared.bossLight) shared.bossLight.visible = false;
    document.getElementById('bosswrap').style.display = 'none';
  }
}
export function sandboxHeal(){
  player.hp = maxHp(); player.force = CFG.player.maxForce; player.stam = maxStam();
  if (isGunner()) player.jet = player.jetMax;
  floater(V3(playerPos().x, 1.2, playerPos().z), 'RESTORED', '#7bffae');
}

/* THE DOOR BACK: through it and you're in the training wing (ui/menus.js). Not in the middle of a fight, where a dodge could
   take you out by accident: it says so, once a visit to the door */
let outDoor = false, goBack = null;
export function setRoomDoor(fn){ goBack = fn; }
function roomDoor(){
  const D = shared.roomDoor; if (!D || !goBack || G.mode !== 'play' || G.paused || G.skillSelect || G.cutscene) return;
  const p = playerPos(), inIt = p.z > D.z - 1.4 && Math.abs(p.x - D.x) < D.half && p.y < 2;
  if (inIt && !outDoor){
    outDoor = true;
    if (G.duel || bossUp() || enemies.some(e => !e.dead && !e.dummy)) showBanner(D.label, 'Finish the fight, or clear the floor, before you leave.', 2);
    else goBack();
  } else if (p.z < D.z - 5) outDoor = false;
}

/* called every frame in play: god mode keeps the hero topped up, and the room's remotes drift */
export function updateSandbox(dt){
  if (!G.sandbox){ if (G.mission) SF.up = SF.live = false; else frontEnd(); return; }   // (a mission has cleared it already, and may have one of its own up)
  updateSandboxFront(dt);
  updateBattle();
  updateDuellists();
  if (G.sandboxGod){ player.hp = maxHp(); player.force = CFG.player.maxForce; }
  roomDoor();
  for (const r of shared.dojoRemotes || []){
    const b = r.userData.base, t = G.gt + r.userData.ph;
    r.position.set(b.x + Math.sin(t*0.4)*0.8, b.y + Math.sin(t*1.3)*0.25, b.z + Math.cos(t*0.33)*0.8);
    r.rotation.y += dt * 0.6;
  }
}

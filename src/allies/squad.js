// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SQUAD: friendly troopers who fight beside the hero (clone troopers for the Jedi, Mandalorian warriors for the
// Mando). They take orders (tap H for the smart one, hold H for the command wheel: allies/wheel.js), shoot the rank and
// file, take fire, go down and get up.
// The tuning and the balance rules are data/allies.js; who calls them in is the mode (a mission's `squad`, the sandbox
// panel, survival's REINFORCEMENTS power).
//
// Squadmates live in their own list, not in `enemies`, so nothing the hero throws can hurt them and nothing that
// counts foes counts them. The foes' side of it is in enemies/ai.js (foeAllyTarget) and enemies/bolts.js (allySweep).

import { allyRoom } from './room.js';
import { MARKS } from '../fx/marks-palette.js';
import * as THREE from 'three';
import { scene, camera, MARKS as TAGS } from '../engine/renderer.js';
import { sfx, S } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { V3, rand, clamp, dampAngle } from '../utils.js';
import { burst } from '../fx/particles.js';
import { groundRing } from '../fx/ink.js';
import { floater } from '../fx/floaters.js';
import { bark } from '../fx/barks.js';
import { shared, G, enemies, bolts, solids, player, isGunner, isMando, heroKey, isTrooper, bossUp } from '../state.js';
import { playerPos, maxHp } from '../player/helpers.js';
import { SCALE } from '../data/coop.js';
import { heroesHere, players, huntable } from '../player/players.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { sweepHit, bodyRadius } from '../enemies/bodyshape.js';
import { damageEnemy } from '../enemies/damage.js';
import { fireBolt } from '../enemies/bolts.js';
import { segBlockedBySolids, segBlockedTall, clampToArena, collideSolids, findClearSpawn, standY, blastCovered, groundAt, spotInHazard } from '../world/collision.js';
import { navSteer, navClearance, navLineClear, navRoute, navNearestOpen, navOpenAt } from '../enemies/nav.js';
import { diffDmgMul } from '../data/difficulty.js';
import { SQUAD, INTERCEPT, FODDER, REVIVE, COMMAND, ORDERS, SUPPRESS_ORDER, DUEL_RING, ENGAGE } from '../data/allies.js';
import { BUBBLE } from '../data/duel-bubble.js';
import { anyDuelFoe } from '../enemies/bubble.js';
import { TROOPER } from '../data/trooper.js';
import { squadSpecialist } from '../game/saber-bench.js';
import { noteSquadRevive } from '../game/profile.js';
import { guardedMul } from '../game/jedi-path.js';
import { SPECIALISTS } from '../data/trooper-locker.js';
import { orderCost, canPay, spendCP, commandPoints } from '../player/trooper/command.js';
const ORDERS_BY_ID = Object.fromEntries([...ORDERS, SUPPRESS_ORDER].map(o => [o.id, o]));
import { throwGrenade } from '../enemies/grenades.js';
import { crosshairPoint, lastAim } from '../player/aim.js';
import { showBanner } from '../ui/banners.js';
import { makeBeacon, removeMarker, pulseMarker } from '../game/objectives.js';
import { goDown, getUp, downed, addHeroReviver, updateRevive, heroDownState } from '../game/revive.js';
import { MISSION_COLOR } from '../data/missions.js';
import { ALLY_COLOR, ALLY_DOWN, addFriendRing, updateFriendRing, makeFriendTag } from '../fx/friend.js';
import { meetAlly } from '../game/codex.js';
import { recruits, RECRUIT_DEFS } from '../game/hoth-home.js';
import { buildHeroAlly, attachHeroAlly, dropHeroAlly, stepHeroAlly, stepHeroPuppet, heroCut, heroDeflect, heroHurt, heroShot, heroMuzzle } from './hero-ally.js';
import { heroAllyWire } from './hero-ally-visual.js';
import { TAVI_JUMP, planPadawanJump, nearbyLanding, jumpPoint, jumpVy, arcClear, levelWalk, landingAt, supportedStep } from './padawan-jump.js';
import { heroAllyDef } from '../data/hero-allies.js';
import { unaware } from '../enemies/patrol.js';
import { squadPin } from '../enemies/coverfight.js';
import { reactBefore, reactAfter, tickSquadReact } from './squad-react.js';
import { POST } from '../data/routes.js';
import { tutEvent } from '../game/tutor-bus.js';
import { aimed, bestFor, station, unstation, stationSpot, stationStep, stationLegs, stationDone, updateStations, postOf, onPost, postName, reachOf, sees, riseTo, fallOff, wire, unwire, puppetLine } from './stations.js';
import { inputKeys, pad } from '../engine/gamepad.js';
import { lineMen, lineSweep, hurtLine, blastLine } from './line.js';
import { MINDS } from '../data/ally-minds.js';
import { updatePadawanDuel, flanking as inFlank, flankFoe, flankSpot, flankReady, flankHit, flankWord, callPadawan, callLeft, padawanNow } from './padawan-duel.js';
import { sharedTargetSpot } from './padawan-flank.js';
import { waySpot, wayStep } from './padawan-way.js';
import { PADAWAN_DUEL } from '../data/padawan-duel.js';
import { isPadawanFighter, livePadawanOpponent, playerOpponent, chooseOtherOpponent, ordinaryPadawanDuel } from './padawan-target.js';
import { committedJediAttack, ordinaryJediThreat, divideJediThreats } from './jedi-engagement.js';
import { paceOf, weigh, helpable, troopsLeft, drawBig, updateMinds, resetMinds, leadOn, dodgeSpot, fallBack, pickUp, tooClose, giveGround, tossAt, boltHome, shieldSpot, mayJump, jumpStep, flameStep, mayMove, playMove } from './minds.js';
import { BATTALION, BATTALION_WORDS } from '../data/battalion.js';
import { answer, batOn, batNow, batHere, callBattalion, resetBattalion } from './battalion.js';
import { inKit, kitKey } from './kit.js';

export const allies = [];
/* CO-OP (net/squad.js fills this in; null in solo): the host's browser runs the squad and the guest's draws it as puppets
   (a.net). partner(): where the other hero stands { pos, yaw, down } or null · order(): a guest's order goes to the host ·
   shot(), lob(): the squad's bolts and grenades, shown on the guest's screen · add(): the guest calls in a squadmate */
export const squadLink = { partner: null, order: null, shot: null, lob: null, add: null };
const guest = () => !!G.coopGuest && !!squadLink.order;
// each squadmate carries its own order (a.ord: follow · hold · move · cover · revive · post) and may have a mark (a.mark: the foe
// ATTACK TARGET put on it). The squad shares the formation (wide or tight), the grenade cooldown and fYaw, the
// formation's facing, eased after yours
const SQ = { formation: 'wide', moves: new Set(), grenadeAt: -99, fYaw: 0, fYawT: 0, fighting: false, saidYours: -99, saidRush: -99, rushT: 0, tipped: false,
             lv: { x: 0, z: 0 }, lp: null, pv: { x: 0, z: 0 }, pp: null, slotT: 0,   // lv/pv: the hero's and the partner's own pace, measured
             engage: savedStance(), hot: false, calmT: 0, engaged: false, netEngage: null };   // FREE ENGAGE (the stance, kept between runs) · hot: a fight on
// THE STANCE: 'free' (FREE ENGAGE, the default: in a fight they take their own cover and angles, then regroup) or 'follow'
// (FOLLOW ME: they keep the formation). A per-player preference, remembered on this browser
function savedStance(){ try { return localStorage.getItem('sw_squad_stance') === 'follow' ? 'follow' : 'free'; } catch(e){ return 'free'; } }
export const squadStance = () => guest() && SQ.netEngage ? SQ.netEngage : SQ.engage;
export function setSquadStance(v){ SQ.engage = v === 'follow' ? 'follow' : 'free'; if (isTrooper()) try { localStorage.setItem('sw_squad_stance', SQ.engage); } catch(e){} }
// THE DUEL RING (data/allies.js DUEL_RING): the boss duel going on, if any. foe: the boss (or champion) · hx,hz: the hero
// fighting it · fx,fz: where it stands · cx,cz, r: the ring's middle and radius · yaw: the duel's line, eased (hero → boss)
const DUEL = { on: false, foe: null, hx: 0, hz: 0, fx: 0, fz: 0, cx: 0, cz: 0, r: 0, yaw: 0, said: null };
export const duelRingOn = () => DUEL.on;
const FOLLOW = { kind: 'follow' }, FOLLOW_PARTNER = { kind: 'follow', partner: true };
const steer = { x: 0, z: 0 };
const diffKey = () => (G.diff in SQUAD.dmg ? G.diff : 'knight');
const standing = a => a.state !== 'down';
export const isFodder = e => !!FODDER[e.type] && !e.champion && !e.warbringer && !unaware(e);   // (a guard on his beat who hasn't seen anyone is left be: enemies/patrol.js)
export const squadSize = () => allies.length;
export const squadStanding = () => allies.filter(standing).length;
// squadmates standing inside a zone (a mission's hold or capture post counts them)
// the mark by a squadmate's name in the squad panel: its specialist's (the ARMORY LOCKER), else the roster's
const allyTag = (a) => a.badge || (a.spec && a.spec.tag) || a.def.tag || '';   // (badge: the apprentice's, allies/apprentice.js)
// every squadmate on its feet (and at least one of them): a survival wave cleared so counts for the armory locker
export const squadAllStanding = () => allies.length > 0 && allies.every(standing);
export const squadAides = () => allies.filter(a => a.def.aide && standing(a)).length;   // a story's guest in a mission built for you alone (data/campaign-jedi.js guests `aide`)
export const squadIn = (x, z, r) => allies.filter(a => standing(a) && !a.def.aide && !(a.dazeT > G.gt) && !(a.turnT > G.gt) && Math.hypot(a.group.position.x - x, a.group.position.z - z) < r).length;

/* ============================================================
   CALLING THEM IN
   ============================================================ */
// add the next squadmate on the hero's roster (up to SQUAD.max), at `at` or just behind the hero.
// opts (the sandbox's battle setup, game/battlesim.js): `role` asks for one of that role (any specialist, earned or not),
// `cap` lets the squad grow past SQUAD.max; `def` is a story's guest fighter instead of the next from the hero's roster
// (a chapter's `guests`: game/mission.js)
// a kit handed over whole as a mode starts (game/progression.js carryPowers): its clones are called in with the squad
// (trooperSquad, which counts them), never one at a time into a hub or past a mission's own cap
// a squadmate this run's story has lost (the Jedi's Wick: data/open-door.js) isn't called in again in it
const lostNow = (name) => G.chapter >= 0 && !!G.story && G.story[name.toLowerCase()] === 'lost';
let held = false;
export function carrying(fn){ const was = held; held = true; try { fn(); } finally { held = was; } }
export function addSquadmate(at, opts){
  if (held) return null;
  if (shared.arenaLevel && shared.arenaLevel.ride && !(opts && opts.ride)) return null;   // (nobody walks beside a speeder; an apprentice has one: `ride`, speeder/mates.js)
  if (allies.length >= ((opts && opts.cap) || SQUAD.max)) return null;
  if (guest()){ squadLink.add(); return null; }   // co-op guest: the host's browser runs the squad
  const full = (heroKey(SQUAD.roster) || SQUAD.roster.jedi).filter(d => !lostNow(d.name)), askRole = opts && opts.role;
  const team = full[0]; if (!askRole) for (const r of recruits()) full.splice(r.at, 0, r.def);   // (somebody you brought home: game/hoth-home.js)
  const roster = askRole && full.some(d => d.role === askRole) ? full.filter(d => d.role === askRole)
    : full.filter(d => !d.need || d.need === 'threl' || G.unlocked[d.need]);   // (a specialist the run hasn't earned yet waits)
  const def = (opts && opts.def) || (!askRole && firstPick && roster.find(d => d.name === firstPick && !allies.some(a => a.def === d))) || roster.find(d => !allies.some(a => a.def === d)) || roster[allies.length % roster.length];   // (firstPick: the trooper's second comes first)
  // the ARMORY LOCKER's SQUAD SPECIALIST (data/trooper-locker.js): the trooper's first squadmate (SGT. VANT) fights in
  // the specialist's role. Only the hero's own roster, never a battle setup's asked-for role or a story's guest
  const spec = isTrooper() && !askRole && !(opts && opts.def) && def === team ? squadSpecialist() : null;
  const wear = firstWear && def.name === firstPick && !(opts && opts.def) ? { ...def, ...firstWear } : def;
  const role = (opts && opts.roleObj) || SQUAD.roles[spec ? spec.role : def.role];   // (roleObj: an apprentice's own numbers, allies/apprentice.js)
  const t = inKit({ model: def.model, color: def.color, eye: def.eye, cloth: wear.cloth, scale: def.scale || 1, ranged: !role.melee, weapon: def.weapon, look: def.look, door: def.door });   // (look: a named saber look, enemies/saberist.js)
  // a HERO-CLASS squadmate (data/hero-allies.js: a Jedi, a Mandalorian, an ARC trooper) is the hero's own model, posed by
  // the hero's own animation (allies/hero-ally.js); everyone else is a trooper-model figure
  const hs = def.hero ? buildHeroAlly(def) : null;
  const g = hs ? hs.group : buildEnemyMesh(t, wear.variant != null ? { variant: wear.variant } : undefined);
  const pp = playerPos(), fx = Math.sin(G.yaw), fz = Math.cos(G.yaw);
  const want = at || { x: pp.x - fx * 3 + rand(-2, 2), z: pp.z - fz * 3 + rand(-2, 2) };
  const s = findClearSpawn(want.x, want.z, 0.9);
  g.position.set(s.x, standY(s.x, s.z), s.z); g.rotation.y = G.yaw;
  scene.add(g);
  // a small diamond over the head marks a friend at a glance (and turns red while it's down)
  const tag = makeFriendTag(1); scene.add(tag);
  addFriendRing(g);
  const a = { def, spec, name: def.name, role, t, group: g, tag, hp: role.hp, maxHp: role.hp, state: 'move', slot: allies.length, ord: FOLLOW, mark: null, markT: 0, way: 'line',
              mv: { x: 0, z: 0 }, fireT: rand(0.5, 1.5), burstLeft: 0, burstT: 0, target: null, seekT: 0, hitAt: -99,
              flash: 0, body: null, stuckT: 0, sideT: 0, side: 1, lastX: s.x, lastZ: s.z };
  if (hs) attachHeroAlly(a, hs, () => allyCut(a));
  allies.push(a);
  meetAlly(def.name);   // its codex entry (game/codex.js)
  if (G.reviveLeft == null) refill();
  return a;
}
// THE APPRENTICE'S SLOT (allies/apprentice.js): an apprentice coming along takes one of the squad's places, so the next
// squad a mode calls in brings one fewer (a mission's squad of three: two and the apprentice)
const slotHold = { n: 0 };
// THE SECOND (the trooper's apprentice): the squadmate called in first, so whoever you promoted is always along
let firstPick = null, firstWear = null;   // (wear: { cloth, variant } over that one's build: the second's looks, allies/apprentice-wear.js)
export function setFirstPick(name, wear = null){ firstPick = name || null; firstWear = wear; }
export function holdSquadSlot(on){ slotHold.n = on ? 1 : 0; }
// THE SECOND'S RALLY (the trooper's apprentice): while the hero is down, the squad hits this much harder
let rally = 1;
export function setSquadRally(m){ rally = m > 0 ? m : 1; }
// names: which of the hero's roster, when a mission says (data/missions.js squadMen)
export function spawnSquad(n, at, names = null){
  if (n > 0 && slotHold.n > 0){ n--; slotHold.n--; }
  const who = names ? names.map(q => (heroKey(SQUAD.roster) || []).find(d => d.name === q)).filter(d => d && !allies.some(a => a.def === d)) : [];
  for (let i = 0; i < n; i++) addSquadmate(at && { x: at[0] + (i % 2 ? 1.6 : -1.6) * (1 + (i >> 1)), z: at[1] - 1.2 * (i >> 1) }, who[i] && { def: who[i] });
  SQ.fYaw = SQ.fYawT = G.yaw;
}
// the ARC trooper never fights alone: top its squad up to TROOPER.squadMin in every mode but the training grounds
export function trooperSquad(){
  if (!isTrooper() || G.training || G.coopGuest) return;
  const want = Math.min(G.squadCap || SQUAD.max, TROOPER.squadMin + (player.up.squadExtra || 0) + (G.unlocked.medic ? 1 : 0));   // the run adds to it (data/trooper-progression.js)
  if (allies.length < want) spawnSquad(want - allies.length);
}
// put the squad back around the hero (a new arena built in place, a jump ahead): clear spots just behind
export function regroupSquad(){
  const pp = playerPos(), fx = Math.sin(G.yaw), fz = Math.cos(G.yaw);
  allies.forEach((a, i) => {
    if (a.net) return;
    unstation(a);
    const s = findClearSpawn(pp.x - fx * 3 + (i % 2 ? 1.8 : -1.8) * (1 + (i >> 1)), pp.z - fz * 3, 0.9);
    a.group.position.set(s.x, standY(s.x, s.z), s.z); a.mv.x = a.mv.z = 0; a.legs = null; a.rt = null; a.fSlot = null; a.jet = null; a.jetY = 0; a.fall = a.dodge = null; clearTaviJump(a);
  });
  SQ.fYaw = SQ.fYawT = G.yaw; SQ.lp = null;
  allies.forEach(a => { a.ord = FOLLOW; a.mark = null; a.flank = 0; a.eng = null; });
}
// ...or already standing in its places round them, looking where they look: a place that opens on a picture of the hero has the squad in it,
// not jogging out past the lens from the knot it was set down in (game/first-picture.js). The near places first, and not one off the
// deck or behind a wall: with none left, that one makes its own way there
export function squadInPlace(yaw = G.yaw){
  if (DUEL.on) return;
  SQ.fYaw = SQ.fYawT = yaw; SQ.lp = null;
  const pp = playerPos(), q = { x: 0, z: 0 }, free = SQUAD.slots.map((_, i) => i), taken = [];
  for (const a of allies){
    const p = a.group.position; let y = 0;
    if (a.net || !standing(a) || a.ord.kind !== 'follow' || a.ord.partner || Math.hypot(p.x - pp.x, p.z - pp.z) > 14) continue;
    const at = free.findIndex(i => {
      slotAt(leader(a), i, q); y = groundAt(q.x, q.z, pp.y + 1.2);
      return Math.abs(y - pp.y) < 1.2 && !segBlockedTall(pp.x, pp.z, q.x, q.z, 1.2) && taken.every(t => Math.hypot(t.x - q.x, t.z - q.z) > 1.2);
    });
    if (at < 0) continue;
    a.fSlot = free.splice(at, 1)[0]; taken.push(p); p.set(q.x, y, q.z); a.group.rotation.y = yaw;
    a.mv.x = a.mv.z = 0; a.legs = null; a.rt = null; a.moving = false; a.jet = null; a.jetY = 0; if (a.hb) a.hb.applied = 0; clearTaviJump(a);
  }
}
// one particular squadmate goes (the battle setup taking back what it placed)
export function removeSquadmate(a){
  const i = allies.indexOf(a); if (i < 0) return;
  allies.splice(i, 1); removeAlly(a);
}
export function dismissSquadmate(){
  const a = allies.pop();
  if (a) removeAlly(a);
}
function removeAlly(a){
  if (a.body){ const i = downed.indexOf(a.body); if (i >= 0) downed.splice(i, 1); if (a.body.mark) scene.remove(a.body.mark); a.body = null; }
  scene.remove(a.group, a.tag);
  unstation(a); dropHeroAlly(a);
  a.tag.material.dispose();
  if (a.bar){ scene.remove(a.bar); a.bar = null; }
}
// a fresh level (startLevel in game/flow.js): nobody carries over
export function clearSquad(){
  for (const a of allies) removeAlly(a);
  allies.length = 0;
  dropMoves(true);
  if (markTag) markTag.visible = false;
  SQ.formation = 'wide'; SQ.grenadeAt = -99; G.suppress = null;
  resetBattalion();
  G.reviveLeft = null;
  SQ.fighting = false; SQ.saidYours = -99;
  SQ.hot = false; SQ.engaged = false; SQ.calmT = 0;
  DUEL.on = false; DUEL.foe = null;
  resetMinds();
}

/* ============================================================
   ORDERS — data/allies.js ORDERS · tap H: squadOrder (the smart one) · hold H: the wheel (allies/wheel.js) → giveOrder
   ============================================================ */
// a MOVE THERE order is one object shared by everyone sent, with its beacon; once nobody holds it, the beacon goes
function dropMoves(all){
  for (const o of SQ.moves){
    if (all || !allies.some(a => a.ord === o || a.prevOrd === o)){ removeMarker(o.beacon); SQ.moves.delete(o); }
  }
}
// where the crosshair meets the ground, no further than SQUAD.holdReach from the hero
function groundAim(){
  const o = camera.position, d = new THREE.Vector3(); camera.getWorldDirection(d);
  const pp = playerPos();
  let x, z;
  if (d.y < -0.03){ const k = (o.y - pp.y) / -d.y; x = o.x + d.x * k; z = o.z + d.z * k; }
  else { x = pp.x + Math.sin(G.yaw) * 12; z = pp.z + Math.cos(G.yaw) * 12; }
  const dx = x - pp.x, dz = z - pp.z, l = Math.hypot(dx, dz);
  if (l > SQUAD.holdReach){ x = pp.x + dx / l * SQUAD.holdReach; z = pp.z + dz / l * SQUAD.holdReach; }
  const p = V3(x, 0, z); clampToArena(p, null, null);
  return p;
}
// the foe under the crosshair, or the one nearest where it meets the ground (a few metres' grace)
function aimedFoe(){
  const c = crosshairPoint(isGunner() ? player.aimOff.x : 0, isGunner() ? player.aimOff.y : 0);
  if (lastAim.target) return lastAim.target;
  const p = groundAim(), prop = isTrooper() && lastAim.floor;   // (the trooper's: or by the cover it rests on, for a foe tucked in behind)
  let best = null, bd = 4.5;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn' || e.dummy === 'off') continue;
    const q = e.group.position, d = Math.min(Math.hypot(q.x - p.x, q.z - p.z), prop ? Math.hypot(q.x - c.x, q.z - c.z) : 1e9);
    if (d < bd){ bd = d; best = e; }
  }
  return best;
}
// a squadmate's line: a bark over their head that follows them (fx/barks.js), with their name
const say = (a, jedi, mando) => { if (a && a.group && !a.story && !a.def.mum) bark(a.group, isMando() ? mando : jedi, { who: a.name, color: '#bfe8ff' }); };   // (the trooper's clones talk like the Jedi's) (story: somebody the story has in its hands, allies/company.js, who says only what is written for them)
const who = (i) => i == null ? allies : allies[i] ? [allies[i]] : [];
const lead = (list) => list.find(standing) || null;
const LABEL = { follow: 'ON ME', hold: 'HOLD', move: 'MOVING', cover: 'COVER', revive: 'REVIVING', attack: 'ATTACK' };
const codeOf = (a) => a.net ? a.netKind : orderCode(a);
export const orderCode = (a) => !standing(a) ? 'down' : a.mark && !a.mark.dead ? 'attack' : a.ord.kind;
// FREE ENGAGE: a squadmate on ON ME off at its own fighting spot (1: out in the open on its angle · 2: in cover there)
// (3: hurt, and dropping back: allies/minds.js)
export const engageCode = (a) => a.net ? (standing(a) ? a.netEng || 0 : 0) : a.fall && standing(a) && a.ord.kind === 'follow' ? 3 : a.eng && standing(a) && a.ord.kind === 'follow' && !(a.mark && !a.mark.dead) ? (a.inCover ? 2 : 1) : 0;
const ENG_LABEL = ['', 'FLANKING', 'IN COVER', 'FALLING BACK'];
export const orderLabel = (a) => a.bat && batOn(a.bat) && standing(a) ? BATTALION_WORDS[a.bat].on : inFlank(a) && standing(a) ? flankWord() : engageCode(a) ? ENG_LABEL[engageCode(a)] : codeOf(a) === 'post' ? postName(a) : a.net ? (a.netKind === 'down' ? 'DOWN' : a.netKind === 'follow' && DUEL.on ? 'CLEARING' : a.netKind === 'follow' && a.netPartner !== !!G.coopGuest ? 'ON PARTNER' : LABEL[a.netKind] || '') :
  orderCode(a) === 'down' ? 'DOWN' : orderCode(a) === 'follow' && DUEL.on ? 'CLEARING' : a.ord.partner ? 'ON PARTNER' : LABEL[orderCode(a)] || '';
// a boss is the hero's alone: the level's boss always, and (for a hero whose squad leaves the duel to them: DUEL_RING) a champion too
// (never for the ARC trooper: his squad leans on whatever he marks, and leaves the last of it to him: data/trooper.js flank)
const heroesFoe = (e) => !troopers() && (e === shared.boss || e === shared.finale || (!!e.champion && !!DUEL_RING.heroes[G.hero]));
const troopers = () => isTrooper() || !!(C && C.tr);   // an ARC trooper's order: this hero's, or a co-op partner's who is one
// the hero a mark was called by (the co-op partner, for theirs): the one its flankers leave the front to
function markLead(a){
  const pt = a.markBy && squadLink.partner && squadLink.partner();
  return pt && pt.pos ? pt.pos : playerPos();
}

/* give an order: `id` from data/allies.js ORDERS, to squadmate `idx` (0-3) or the whole squad (null).
   Returns false when there was nothing to do (no target, no one down, the grenade still cooling).
   In co-op the guest's order is checked here, then run on the host's browser (net/squad.js), which hands in `from`:
   where the guest pointed { at, target } and who gave it ({ partner: true }: ON ME means on the guest). post: the
   position 'post' sends one man to (allies/stations.js) */
let C = null;   // the order being given: from the hero here (null), or from the co-op partner
const banner = (t) => { if (!C) showBanner('', t, 0.9); };
export function giveOrder(id, idx = null, from = null, post = null){
  if (!from && (G.mode !== 'play' || player.downed || !isTrooper())) return false;   // THE ORDERS ARE THE TROOPER'S (a co-op partner's, on another hero's screen, come in as `from`)
  if (!allies.length){ banner('NO SQUAD WITH YOU'); return false; }
  const list = who(idx), one = idx != null, l = lead(list);
  if (!l){ banner(one ? (allies[idx] ? allies[idx].name + ' IS DOWN' : 'NO SUCH SQUADMATE') : 'YOUR SQUAD IS DOWN'); return false; }
  const tag = one ? l.name : 'SQUAD';
  // the ARC trooper pays COMMAND POINTS for the orders that matter (player/trooper/command.js; the partner's own orders
  // were paid for on their side)
  const cost = from ? 0 : orderCost(id), oname = (ORDERS_BY_ID[id] || {}).name;
  if (!canPay(cost, oname)){ sfx(200, 0.06, 'triangle', 0.03, 160); return false; }
  if (!from && guest()){ const sent = guestOrder(id, idx, list, l, tag, post); if (sent) spendCP(cost); return sent; }
  C = from;
  let ok = false;
  try { ok = ORDER_FN[id] ? ORDER_FN[id](list, l, tag, post) !== false : false; } finally { C = null; }
  if (ok) spendCP(cost);
  if (!from){ if (ok){ sfx(620, 0.06, 'triangle', 0.04, 820); tutEvent('order', { type: id }); } else sfx(200, 0.06, 'triangle', 0.03, 160); }
  dropMoves(false);
  return ok;
}
// co-op guest: what can be checked here is (a target under the crosshair, the grenade's cooldown, someone down), then the
// order goes to the host with where this hero is pointing
function guestOrder(id, idx, list, l, tag, post){
  let target = null;
  if (id === 'attack'){
    const e = aimedFoe();
    if (!e){ showBanner('', 'NO TARGET UNDER THE CROSSHAIR', 0.9); return false; }
    if (heroesFoe(e) || (!isFodder(e) && !COMMAND.markElites)){ say(l, "THAT ONE'S YOURS, GENERAL!", 'THAT ONE IS YOURS.'); return false; }
    target = e === shared.boss ? 'B' : e.nid;
  }
  if (id === 'grenade' && grenadeLeft() > 0){ showBanner('', 'GRENADE READY IN ' + Math.ceil(grenadeLeft()) + 'S', 0.9); return false; }
  if (id === 'revive' && !allies.some(a => !standing(a))){ showBanner('', 'NO ONE IS DOWN', 0.9); return false; }
  const at = groundAim();
  squadLink.order({ id, idx, at: [+at.x.toFixed(2), +at.z.toFixed(2)], target, tr: isTrooper() ? 1 : 0, post: post ? post.i : undefined });
  const name = post ? POST.kinds[post.kind].name : (ORDERS_BY_ID[id] || {}).name || id;
  showBanner('', id === 'formation' ? 'SQUAD · ' + (SQ.formation === 'wide' ? 'STACK UP' : 'SPREAD OUT') : id === 'stance' ? 'SQUAD · ' + (squadStance() === 'free' ? 'FOLLOW ME' : 'FREE ENGAGE') : tag + ' · ' + name, 0.9);
  sfx(620, 0.06, 'triangle', 0.04, 820);
  return true;
}
const setOrd = (list, mk) => list.forEach(a => { a.ord = mk(a); a.prevOrd = null; a.fire = null; });
const SENT = { high: ['TAKING THE HIGH GROUND!', 'GOING UP.'], lane: ['SETTING UP THE GUN LINE!', 'I HAVE THE LANE.'], flank: ['GOING ROUND THE SIDE!', 'ROUND THE SIDE.'] };
const ORDER_FN = {
  follow(list, l, tag){
    const lead = C && C.partner ? 'partner' : 'me';   // ON ME from the co-op partner: they follow the partner
    list.forEach(a => { a.ord = lead === 'me' ? FOLLOW : FOLLOW_PARTNER; a.prevOrd = null; a.mark = null; a.flank = 0; });
    banner(tag + ' · ON ME'); say(l, 'MOVING UP!', 'ON YOU.');
  },
  hold(list, l, tag){
    setOrd(list, a => ({ kind: 'hold', at: V3(a.group.position.x, 0, a.group.position.z) }));
    banner(tag + ' · HOLD HERE'); say(l, 'HOLDING HERE!', 'HOLDING.');
  },
  move(list, l, tag){
    const at = C ? V3(C.at[0], 0, C.at[1]) : groundAim();
    const o = { kind: 'move', at, n: list.length, beacon: makeBeacon(at.x, at.z, 0, heroKey(MISSION_COLOR), list.length > 1 ? 1.4 : 0.8) };
    SQ.moves.add(o);
    list.forEach((a, i) => { a.ord = o; a.prevOrd = null; a.moveI = i; });
    banner(tag + ' · MOVE THERE'); say(l, 'COPY THAT, MOVING!', 'MOVING.');
  },
  attack(list, l, tag){
    const e = C ? (C.target === 'B' ? shared.boss : enemies.find(o => o.nid === C.target && !o.dead)) : aimedFoe();
    if (!e){ banner('NO TARGET UNDER THE CROSSHAIR'); return false; }
    if (heroesFoe(e) || (!isFodder(e) && !COMMAND.markElites)){ say(l, "THAT ONE'S YOURS, GENERAL!", 'THAT ONE IS YOURS.'); return false; }
    // the ARC trooper's squad FLANKS it: the first two standing swing round to its sides (wantSpot) and hit it harder there
    // ...and once one is there it turns to face them, its back to the hero (updateFocus)
    let fl = 0;
    const F = TROOPER.command.flank;
    if (troopers()) e.focusLeft = F.focus * (e.champion ? F.champ : 1);
    list.forEach(a => { a.mark = e; a.markT = G.gt; a.markBy = !!(C && C.partner); a.markTr = troopers(); a.seekT = 0; a.flank = troopers() && !a.role.melee && standing(a) && fl < 2 && !a.net && a.ord.kind !== 'post' ? (fl++ % 2 ? 1 : -1) : 0; });   // (a man on a position shoots at it from there)
    banner(tag + (fl ? ' · FLANK MY TARGET' : ' · ATTACK MY TARGET')); say(l, isFodder(e) ? 'ENGAGING!' : 'COVERING FIRE!', isFodder(e) ? 'ON IT.' : 'SUPPRESSING.');
  },
  cover(list, l, tag){
    setOrd(list, () => ({ kind: 'cover', at: null, reT: 0, found: false }));
    banner(tag + ' · TAKE COVER'); say(l, 'TAKING COVER!', 'INTO COVER.');
  },
  grenade(list, l){
    const left = COMMAND.grenadeCd - (G.gt - SQ.grenadeAt);
    if (left > 0){ banner('GRENADE READY IN ' + Math.ceil(left) + 'S'); return false; }
    // the nearest of the chosen to the spot throws, out to their reach
    const at = C ? V3(C.at[0], 0, C.at[1]) : groundAim();
    let t = l, bd = 1e9;
    for (const a of list){ if (!standing(a)) continue; const d = Math.hypot(a.group.position.x - at.x, a.group.position.z - at.z); if (d < bd){ bd = d; t = a; } }
    const p = t.group.position, dx = at.x - p.x, dz = at.z - p.z, d = Math.hypot(dx, dz);
    if (d > COMMAND.grenadeReach){ at.x = p.x + dx / d * COMMAND.grenadeReach; at.z = p.z + dz / d * COMMAND.grenadeReach; }
    t.throwAt = at; t.throwKit = null; t.throwT = 0.35; t.kick = 1;
    SQ.grenadeAt = G.gt;
    say(t, 'FIRE IN THE HOLE!', 'DETONATOR OUT.');
  },
  revive(list, l, tag){
    const down = allies.filter(a => !standing(a) && a.body);
    if (!down.length){ banner('NO ONE IS DOWN'); return false; }
    // each downed squadmate gets the nearest of the chosen who's standing (one each, while they last)
    const free = list.filter(a => standing(a) && a.ord.kind !== 'revive');
    if (!free.length){ banner('ALREADY ON IT'); return false; }
    let sent = 0;
    for (const v of down){
      if (allies.some(a => a.ord.kind === 'revive' && a.ord.who === v)) continue;
      let best = null, bd = 1e9;
      for (const a of free){ if (a.ord.kind === 'revive') continue; const d = a.group.position.distanceTo(v.group.position); if (d < bd){ bd = d; best = a; } }
      if (!best) break;
      best.prevOrd = best.ord; best.ord = { kind: 'revive', who: v }; sent++;
      say(best, 'GOT YOU, ' + v.name + '!', 'ON MY WAY, ' + v.name + '.');
      if (one(list)) break;
    }
    if (!sent){ banner('ALREADY ON IT'); return false; }
    banner(tag + ' · GET THEM UP');
  },
  // ONE MAN TO A POSITION (allies/stations.js): the tap of H on a blue figure (squadOrder)
  post(list, l, tag, p){
    if (!p) return false;
    for (const a of allies) if (a !== l && a.ord.kind === 'post' && a.ord.p === p) a.ord = a.ord.partner ? FOLLOW_PARTNER : FOLLOW;
    station(l, p, !!(C && C.partner)); l.mark = null;
    banner(tag + ' · ' + POST.kinds[p.kind].name); say(l, ...SENT[p.kind]);
  },
  // SUPPRESS (the ARC trooper's wheel): the squad lays fire on the foes round the crosshair; whoever its bolts hit is
  // PINNED (enemies/damage.js, enemies/ai.js), and the first volley pins the zone at once
  suppress(list, l, tag){
    const S = TROOPER.command.suppress, at = C ? V3(C.at[0], 0, C.at[1]) : groundAim();
    G.suppress = { x: at.x, z: at.z, r: S.radius, until: G.gt + S.time };
    let n = 0;
    for (const e of enemies){
      if (e.dead || e.converted || unaware(e) || e.state === 'spawn' || Math.hypot(e.group.position.x - at.x, e.group.position.z - at.z) > S.radius) continue;
      squadPin(e); if (e.suppT > G.gt) n++;   // (a brute is slowed, a saber held behind its guard: enemies/coverfight.js)
    }
    list.forEach(a => { a.seekT = 0; a.fireT = Math.min(a.fireT || 0, 0.15); });
    groundRing(V3(at.x, 0.1, at.z), 0xffd35a, S.radius, 0.6, 0.6);   // the zone, on the ground
    banner(tag + ' · SUPPRESS' + (n ? ' · ' + n + ' PINNED' : '')); say(l, 'SUPPRESSING FIRE!', 'SUPPRESSING.');
  },
  // ENGAGE / FOLLOW (the stance, the whole squad's): FREE ENGAGE lets them off the formation in a fight, FOLLOW ME
  // keeps them on it. Either way everyone comes back onto ON ME (whoever gave it, unless already on someone), so it takes at once
  stance(){
    setSquadStance(SQ.engage === 'free' ? 'follow' : 'free');
    const free = SQ.engage === 'free', lead0 = C && C.partner ? FOLLOW_PARTNER : FOLLOW;
    allies.forEach(a => { if (a.net || !standing(a)) return; if (a.ord.kind !== 'revive' && a.ord.kind !== 'follow'){ a.ord = lead0; a.prevOrd = null; } a.mark = null; a.flank = 0; a.eng = null; a.fire = null; });
    SQ.engaged = false;
    banner(free ? 'SQUAD · FREE ENGAGE' : 'SQUAD · FOLLOW ME');
    say(lead(allies), free ? 'WEAPONS FREE! WE PICK OUR SPOTS!' : 'STICKING WITH YOU!', free ? 'WE HUNT OUR OWN ANGLES.' : 'ON YOUR SHOULDER.');
  },
  formation(){
    SQ.formation = SQ.formation === 'wide' ? 'tight' : 'wide';
    banner(SQ.formation === 'wide' ? 'SQUAD · SPREAD OUT' : 'SQUAD · STACK UP');
    say(lead(allies), SQ.formation === 'wide' ? 'SPREADING OUT!' : 'STACKING UP!', SQ.formation === 'wide' ? 'SPREAD OUT.' : 'TIGHT ON YOU.');
  },
};
const one = (list) => list.length === 1;

/* TAP H — the smart order: on a foe, attack it · the squad off on an order, on me · otherwise, move there.
   The ARC trooper's first: a position under the crosshair (a blue figure, game/routes/posts.js) sends the best man for it.
   The ARC trooper's reads more of what is under the crosshair: a squadmate down, GET THEM UP · a gunner in cover,
   SUPPRESS it (again, or anyone else: ATTACK, the flank) */
const foeInCover = (e) => {
  const g = e.group.position, pp = playerPos(), dx = pp.x - g.x, dz = pp.z - g.z, d = Math.hypot(dx, dz) || 1, k = Math.min(3.5, d * 0.5) / d;
  return !!e.t.ranged && !e.t.fly && isFodder(e) && !!segBlockedTall(g.x, g.z, g.x + dx * k, g.z + dz * k, pp.y + 1.45);   // (what stands close in front of it, not the hero's own cover)
};
function aimedDown(){
  const d = new THREE.Vector3(), q = new THREE.Vector3(); camera.getWorldDirection(d);
  return allies.find(a => !standing(a) && a.group && q.copy(a.group.position).setY(a.group.position.y + 0.6).sub(camera.position).normalize().dot(d) > 0.995) || null;
}
const affords = (id) => commandPoints() >= orderCost(id);
function trooperTap(e){
  if (aimedDown() && !(lastAim.target && !lastAim.target.dead)){ giveOrder('revive'); return true; }
  if (!e || e.dead) return false;
  const p = e.group.position, z = SQ.tapSup;
  if (foeInCover(e) && affords('suppress') && !(z && z.until > G.gt && Math.hypot(z.x - p.x, z.z - p.z) < TROOPER.command.suppress.radius)){
    if (giveOrder('suppress')) SQ.tapSup = { x: p.x, z: p.z, until: G.gt + TROOPER.command.suppress.time };
    return true;
  }
  if (guest() ? SQ.netMark === e : allies.some(a => standing(a) && a.mark === e && G.gt - a.markT < TROOPER.command.flank.focus)){ showBanner('', 'ALREADY ON IT', 0.7); return true; }
  giveOrder('attack');
  return true;
}
// THE JEDI'S CALLS: T, the Padawan's (allies/padawan-duel.js) · H, the clones', all of them at once (allies/battalion.js)
export function padawanOrder(){
  if (G.mode !== 'play' || player.downed || G.hero !== 'jedi' || guest()) return;
  const pa = padawanNow().a, ok = callPadawan(aimedFoe(), namedDuel(), !!pa && standing(pa), isFodder); sfx(ok ? 620 : 200, 0.06, 'triangle', ok ? 0.04 : 0.03, ok ? 820 : 160);
}
// a controller has the one button for both: in a named duel it is the Padawan's
export const padawansMoment = () => pad.active && !guest() && !!padawanNow().a && !!namedDuel();
// the key with nobody to answer it: why, if there is a squad there to see
export function noBattalion(){
  const why = !allies.some(clone) ? '' : theirs() ? BATTALION_WORDS.trooper : !allies.some(a => clone(a) && standing(a)) ? BATTALION_WORDS.down : '';
  if (!why || G.mode !== 'play' || player.downed) return false;
  showBanner('', why, 0.9); sfx(200, 0.06, 'triangle', 0.03, 160); return true;
}
export const battalionOrder = (kind) => callBattalion(kind, kind === 'with' ? aimedFoe() : null);
// who of the squad answers it: the clones (not the Padawan, nor a story's guest, nor a hero at your side), and nobody at all with
// a trooper in the party, who has them one by one
const clone = (a) => !a.apprentice && !a.def.aide && !a.role.melee && !a.role.noFire && !a.hb && !a.def.hero && !a.story;
const theirs = () => players.some(p => p.trooper);
const free = (a) => a.net || (!a.held && !a.hand && !a.ord.partner && (a.ord.kind === 'follow' || a.ord.bat));
const answering = () => theirs() ? [] : allies.filter(a => clone(a) && standing(a) && free(a));
const CHARGE = { foe: null, from: null };
answer({
  here: () => answering().length > 0,
  begin(kind, from){
    CHARGE.from = from.partner || null; CHARGE.foe = from.aim && !from.aim.dead && !heroesFoe(from.aim) ? from.aim : null;
    for (const a of answering()){
      a.bat = kind; a.prevOrd = null; a.eng = null; a.fall = null; a.sent = false;
      if (kind === 'hold'){ a.ord = { kind: 'cover', at: null, reT: 0, found: false, bat: true }; a.mark = null; continue; }
      a.ord = FOLLOW; a.seekT = 0; a.fireT = Math.min(a.fireT, rand(0.1, 0.5));
      if (CHARGE.foe){ a.mark = CHARGE.foe; a.markT = G.gt; a.markBy = !!from.partner; a.markTr = false; a.flank = 0; }
    }
  },
  cry(list){ const a = answering()[0]; if (!a || !a.group) return false; const w = list[Math.floor(Math.random() * list.length)]; say(a, w, w); return true; },
});
// over: back to you
function endCall(){ for (const a of allies) if (a.bat && a.bat !== batNow()){ a.bat = ''; if (a.ord.bat) a.ord = FOLLOW; } }
// WITH ME: a place beside you, between you and whoever you are going for
function chargeSpot(a){
  if (a.bat !== 'with' || !batOn('with') || DUEL.on || a.ord.partner) return null;
  const pt = CHARGE.from && squadLink.partner && squadLink.partner(CHARGE.from === true ? 0 : CHARGE.from), lp = pt ? pt.pos : playerPos(), yaw = pt ? pt.yaw : SQ.fYaw, K = BATTALION.with;
  let foe = CHARGE.foe && !CHARGE.foe.dead && enemies.includes(CHARGE.foe) ? CHARGE.foe : null, bd = K.reach;
  if (!foe) for (const e of enemies){ if (e.dead || e.converted || e.state === 'spawn' || e.dummy || !isFodder(e)) continue; const d = Math.hypot(e.group.position.x - lp.x, e.group.position.z - lp.z); if (d < bd){ bd = d; foe = e; } }
  if (!foe) return null;   // (nobody to go in on: they keep up with you as they always do)
  const q = foe.group.position, l = Math.hypot(q.x - lp.x, q.z - lp.z) || 1, dx = l > 1.5 ? (q.x - lp.x) / l : Math.sin(yaw), dz = l > 1.5 ? (q.z - lp.z) / l : Math.cos(yaw);
  const n = allies.filter(o => o.bat === 'with' && o.slot < a.slot).length, s = (n % 2 ? 1 : -1) * (K.side + (n >> 1) * K.row), on = clamp(l - K.short, 0, K.ahead) - (n >> 1) * 0.8;
  const x = lp.x + dx * on - dz * s, z = lp.z + dz * on + dx * s;
  if (!navNearestOpen(x, z, 0, 3, _open)) return null;
  return { x: _open.x, z: _open.z, r: 0.8, chase: true, run: K.run, flank: true };
}
export function squadOrder(){
  if (G.mode !== 'play' || player.downed) return;
  if (!isTrooper()){ padawanOrder(); return; }   // (a Jedi's: the call for the Padawan; the Mando's clan needs none)
  if (!allies.length){ showBanner('', 'NO SQUAD WITH YOU', 0.8); return; }
  const e = aimedFoe(), post = isTrooper() && !(lastAim.target && !lastAim.target.dead) ? aimed.post : null, man = post && (allies.includes(aimed.man) && standing(aimed.man) ? aimed.man : bestFor(post, allies));
  if (man){ giveOrder('post', allies.indexOf(man), null, post); return; }
  if (isTrooper() && trooperTap(e)) return;
  if (e && !heroesFoe(e) && (isFodder(e) || COMMAND.markElites) && !e.dead){ giveOrder('attack'); return; }
  const away = allies.some(a => standing(a) && (a.net ? a.netKind !== 'follow' : a.ord.kind !== 'follow'));
  giveOrder(away ? 'follow' : 'move');
}
// the squad's order for the HUD and tests: 'follow' · 'hold' · 'move' · 'cover' · 'mixed'
export function squadOrderName(){
  const k = [...new Set(allies.filter(standing).map(a => a.net ? a.netKind : a.ord.kind))];
  return k.length === 1 ? k[0] : k.length ? 'mixed' : 'follow';
}
export const squadFormation = () => SQ.formation;
export const grenadeLeft = () => SQ.netGren != null && guest() ? SQ.netGren : Math.max(0, COMMAND.grenadeCd - (G.gt - SQ.grenadeAt));

/* ============================================================
   TAKING FIRE
   ============================================================ */
export function hurtAlly(a, dmg, from, bolt){   // (bolt: what hit it, if it was one: enemies/bolts.js)
  if (a && a.inLine){ hurtLine(a, dmg); return; }   // (one of the men holding a row of the front: allies/line.js)
  if (!a || a.net || a.held || a.hand || !standing(a) || !(dmg > 0)) return;   // (a co-op guest's puppet: the host's browser does the harm · a.held: the Marshal's last order has him, and nobody but you is getting to him)
  if (a.role.deflect && Math.random() < a.role.deflect){   // a Jedi turns it on the blade
    if (a.hb) heroDeflect(a, from);   // (a hero-class Jedi catches it as you would: allies/hero-ally.js)
    const p = a.group.position, at = V3(p.x + Math.sin(a.group.rotation.y) * 0.5, p.y + 1.4 * a.t.scale, p.z + Math.cos(a.group.rotation.y) * 0.5);
    burst(at, a.t.eye, 5, 6, 3, 0.6); S.deflect(at);
    if (bolt) boltHome(a, bolt.src, at);   // ...and as often as not it goes home
    return;
  }
  a.hp -= dmg * SQUAD.takeDmg * diffDmgMul() * (onPost(a) ? POST.take : a.inCover ? (a.eng && !a.fall ? ENGAGE.coverTake : COMMAND.coverTake) : 1) * (a.bat && batOn(a.bat) ? BATTALION[a.bat].take : 1) * (player.up.squadDr || 1) * guardedMul(a.group.position);   // (the trooper's LEAD FROM THE FRONT; a Guardian standing near: game/jedi-path.js)
  a.hitAt = G.gt; a.flash = 0.14;
  if (a.hb && a.hp > 0) heroHurt(a, from, !a.seat);
  if (a.hp <= 0) downAlly(a);
}
// a blast (a detonator, a saboteur) catches any squadmate inside it. walls: a wall between shields them (a detonator's
// blast, enemies/grenades.js)
export function blastAllies(pos, r, dmg, walls){
  if (lineMen.length) blastLine(pos, r, dmg);
  for (const a of allies){
    if (!standing(a) || a.net) continue;
    const ap = a.group.position, d = Math.hypot(ap.x - pos.x, ap.z - pos.z);
    if (a.up && Math.abs(ap.y - (pos.y || 0)) > r) continue;   // (up a mast: only what goes off up there with him)
    if (d < r && !(walls && blastCovered(pos, ap.x, ap.y, ap.z))) hurtAlly(a, dmg * (1 - d / r * 0.4), pos);
  }
}
const aloft = (a) => !!a.up && a.group.position.y > 1.6;   // up a mast, or on a line to it: out of reach of anything on the floor
// a shockwave ring (r ± half-width) catches each squadmate once (`hit` is the ring's own Set)
export function ringAllies(center, r, half, dmg, hit){
  for (const a of allies){
    if (!standing(a) || a.net || hit.has(a) || aloft(a)) continue;
    const d = Math.hypot(a.group.position.x - center.x, a.group.position.z - center.z);
    if (Math.abs(d - r) < half){ hit.add(a); hurtAlly(a, dmg, center); }
  }
}
// a lancer's lunge path (ox,oz → x,z) catches any squadmate it sweeps through; `hit` is the lunge's own Set
export function sweepAllies(ox, oz, x, z, rad, dmg, hit, from){
  const sx = x - ox, sz = z - oz, sl = sx*sx + sz*sz || 1;
  for (const a of allies){
    if (!standing(a) || a.net || hit.has(a) || aloft(a)) continue;
    const p = a.group.position;
    const k = clamp(((p.x - ox) * sx + (p.z - oz) * sz) / sl, 0, 1);
    if (Math.hypot(p.x - (ox + sx*k), p.z - (oz + sz*k)) < rad){ hit.add(a); hurtAlly(a, dmg, from); }
  }
}
// the first standing squadmate a bolt's step a→b passes through: { ally, t } or null (enemies/bolts.js)
export function allySweep(a, b, pad){
  let best = null;
  for (const al of allies){
    if (!standing(al) || al.net) continue;
    const g = al.group.position;
    if (Math.abs(g.x - b.x) > 4 && Math.abs(g.x - a.x) > 4) continue;   // cheap reject: nowhere near this step
    if (Math.abs(g.z - b.z) > 4 && Math.abs(g.z - a.z) > 4) continue;
    const h = sweepHit(al, a, b, pad);
    if (h && (!best || h.t < best.t)) best = { ally: al, t: h.t };
  }
  if (lineMen.length){ const m = lineSweep(a, b, pad); if (m && (!best || m.t < best.t)) best = m; }
  return best;
}
function downAlly(a){
  a.state = 'down'; a.hp = 0; a.target = null; a.mv.x = a.mv.z = 0; a.fall = a.dodge = null; a.flameT = 0;
  floater(V3(a.group.position.x, a.group.position.y + 2.2, a.group.position.z), a.name + ' DOWN', '#ff8a7a');
  burst(V3(a.group.position.x, a.group.position.y + 1.2, a.group.position.z), 0xff6a4a, 10, 5, 4);
  if (!SQ.tipped){ SQ.tipped = true; showBanner('SQUADMATE DOWN', 'Stand beside them to get them up, or they rise on their own.', 2.6); }
  a.body = goDown({
    kind: 'ally', pos: () => a.group.position, need: REVIVE.ally.time * (player.up.reviveMul || 1) * (G.unlocked.medic ? TROOPER.medic.revive : 1),   // (the trooper's FIELD MEDIC and BAND OF BROTHERS)
    bleed: Infinity, selfUp: SQUAD.downTime[diffKey()],
    onUp(how){ a.body = null; standUp(a, how === 'self' ? SQUAD.getUpHp : Math.max(SQUAD.getUpHp, 0.65)); if (how === 'hero' && isTrooper()) noteSquadRevive(); },   // (the armory locker counts the trooper's revives)
  });
}
function standUp(a, share){
  a.state = 'move'; a.hp = Math.max(a.hp, Math.round(a.maxHp * share)); a.hitAt = G.gt;
  floater(V3(a.group.position.x, 2.2, a.group.position.z), a.name + ' IS UP', '#7bffae');
}
// a wave (or objective) cleared: everyone up and patched, and the hero's second chance back
let extraRevives = 0;
export function setExtraRevives(n){ extraRevives = n > 0 ? n : 0; }   // (the trooper's second, made lieutenant: allies/apprentice.js)
export function refill(){
  G.reviveLeft = (REVIVE.hero.revives[diffKey()] ?? 1) + SCALE.revives * (heroesHere() - 1) + extraRevives;   // a partner in the fight earns more second chances
  for (const a of allies){ if (a.body) getUp(a.body, 'clear'); a.hp = a.maxHp; }
}
// the trooper's REINFORCE call (allies/calls.js): everyone down is up now, patched. Returns how many got up
export function reinforceSquad(){
  let n = 0;
  for (const a of allies){ if (a.net || standing(a) || !a.body) continue; getUp(a.body, 'clear'); a.hp = Math.max(a.hp, Math.round(a.maxHp * 0.75)); n++; }
  return n;
}
export const squadDown = () => allies.filter(a => !standing(a)).length;

/* ============================================================
   THE FOES' SIDE — may this foe turn on a squadmate? (enemies/ai.js, every frame for each foe)
   Only the rank and file, only when a squadmate is clearly nearer than the hero, and never more than
   SQUAD.aggroShare of the living troopers at once. With the hero down, every trooper looks for a squadmate.
   ============================================================ */
// Ordinary ground fighters can each take a Jedi, rather than every blade
// following the master. Existing aggro rules stay responsible for bosses,
// mission targets, non-Jedi teams, single foes, scripted draws and intercepts.
let jediPlan = new Map(), jediPlanAt = -99;
const jediFoe = e => ordinaryJediThreat(e, isFodder(e), shared.boss, shared.finale) && !unaware(e);
const jediAlly = a => !!a && allies.includes(a) && !a.net && a.def?.hero === 'jedi' && a.role?.melee
  && standing(a) && a.hp > 0 && !a.hand && !a.held && !aloft(a);
const jediPlayer = p => huntable(p) && (p.local ? G.hero === 'jedi' : p.hero === 'jedi');
const fighterPos = f => f.group ? f.group.position : f.pos;
const validJedi = f => f?.group ? jediAlly(f) : !!f && players.includes(f) && jediPlayer(f);
const groupReach = (e, f) => {
  if (!validJedi(f)) return false;
  const p=e.group.position, q=fighterPos(f);
  return Math.abs(p.y-q.y)<=1.8 && Math.hypot(p.x-q.x,p.z-q.z)<=Math.min(15, Math.max(10, e.t.range+8))
    && !segBlockedBySolids(p.x,p.z,q.x,q.z);
};
const currentJedi = e => e.allyTgt || e.hero || players[0];
const explicitEnemyTarget = e => e.drawT > G.gt && e.drawBy && standing(e.drawBy) && allies.includes(e.drawBy) ? e.drawBy
  : e.icBy && G.gt < e.icT && standing(e.icBy) && allies.includes(e.icBy) ? e.icBy
  : e.avenge && G.gt < (e.avengeT||0) && standing(e.avenge) && allies.includes(e.avenge) ? e.avenge : null;
export function updateJediEngagements(){
  // Host owns the actual enemies; guests display authoritative state. Leave
  // mixed human teams to the established hero distribution rather than
  // silently excluding a Mando or trooper from its own fight.
  const active=players.filter(huntable);
  const fighters=active.every(jediPlayer) ? [...active,...allies.filter(jediAlly)] : [];
  if (guest() || fighters.length<2){jediPlan.clear();jediPlanAt=-99;return;}
  if (G.gt>=jediPlanAt && G.gt-jediPlanAt<0.25) return;
  jediPlanAt=G.gt;
  const foes=enemies.filter(jediFoe), primary=G.hero==='jedi' ? padawanPrimary():null;
  if(foes.length<2){jediPlan.clear();return;}
  const fixed=e=>explicitEnemyTarget(e) || (committedJediAttack(e.state) ? currentJedi(e) : null)
    || (e.allyTgt && !jediAlly(e.allyTgt) && standing(e.allyTgt) && allies.includes(e.allyTgt) ? e.allyTgt : null);
  jediPlan=divideJediThreats({foes,fighters,eligible:groupReach,
    distance:(e,f)=>Math.hypot(e.group.position.x-fighterPos(f).x,e.group.position.z-fighterPos(f).z),
    current:e=>e.jediEngagement||currentJedi(e), fixed,
    preference:(e,f)=> f.local && e===primary ? 12 : f.group && f.target===e ? 8 : 0});
}
// Only a real, automatically shared Padawan engagement is a second pressure
// source; an explicit order, separate 2v2 opponent, or named fight is not.
export function sharedDuelFlanker(e, hero){
  const a=padawanNow().a;
  if (!hero?.local || guest() || G.hero!=='jedi' || !a || !standing(a) || !allies.includes(a) || a.net
      || !padawan(a) || a.target!==e || a.padawanShared!==e || !a.padawanFlankActive
      || !a.padawanFlank?.ready || a.ord.kind!=='follow' || a.hand || a.rush || markLive(a)
      || !ordinaryPadawanDuel(e, shared.boss, shared.finale) || !jediFoe(e)) return null;
  // The ordinary mind's drawBig may already have the duellist facing Tavi.
  // Keep that target; the step merely makes room against the master as well.
  const explicit=explicitEnemyTarget(e);
  if(explicit && (explicit!==a || !(e.drawBy===a && e.mindT>G.gt))) return null;
  const p=e.group.position,q=a.group.position,dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
  if (d<.1 || Math.abs(p.y-q.y)>1.4 || Math.hypot(dx,dz)-bodyRadius(e)>a.role.reach+.35
      || (dx*Math.sin(a.group.rotation.y)+dz*Math.cos(a.group.rotation.y))/d<.45
      || segBlockedBySolids(p.x,p.z,q.x,q.z)) return null;
  return a;
}
export function jediEngagementFor(e){
  if (!jediFoe(e) || guest()){ e.jediEngagement=null; return null; }
  // A blow is committed to the opponent it was aimed at. Losing that
  // opponent in mid-swing ends its engagement, never redirects the blow.
  const old=e.jediEngagement;
  if (old && committedJediAttack(e.state)){
    if (validJedi(old)) return old;
    e.state='recover';e.st=Math.min(Math.max(e.st,0),0.2);e.plan=null;e.troop=null;e.token=null;
    e.jediEngagement=null;e.allyCheck=0;
    if (e.allyTgt===old){e.allyTgt=null;e.onAlly=false;}
    return null;
  }
  // The explicit draw/interception/avenge paths keep priority.
  if (explicitEnemyTarget(e)){e.jediEngagement=null;return null;}
  const f=jediPlan.get(e);
  if (f && groupReach(e,f)){
    e.jediEngagement=f;
    return f;
  }
  if(old){e.jediEngagement=null;e.allyCheck=0;if(e.allyTgt===old){e.allyTgt=null;e.onAlly=false;}}
  return null;
}
export function applyJediEngagement(e, f){
  e.allyTgt=f.group?f:null;
  e.onAlly=!!e.allyTgt;
  return e.allyTgt;
}
// duel: the hero it would go after is in a 1v1 (enemies/bubble.js), so the squad is the fight it looks for first
export function foeAllyTarget(e, pp, duel){
  const dr = e.drawT > G.gt && e.drawBy && standing(e.drawBy) && allies.includes(e.drawBy) && !e.dead && !e.converted ? e.drawBy : null;   // THE FOCUS (updateFocus): it turns on its flanker
  const out = (a) => !standing(a) || (aloft(a) && !e.t.ranged);   // (nobody with a blade goes after a man up a mast)
  if (dr || (e.wasDrawn && !isFodder(e))){
    // (a big foe only changes its mind between blows: one already coming at someone lands where it was sent)
    if (isFodder(e) || e.state === 'chase' || e.state === 'recover'){ e.allyTgt = dr; e.wasDrawn = !!dr; }
    if (e.allyTgt && !standing(e.allyTgt)) e.allyTgt = null;
    e.onAlly = !!e.allyTgt;
    if (dr || e.wasDrawn) return e.allyTgt;
  }
  if (!allies.length || e.converted || e.dummy || e.dead || !isFodder(e) || e.t.bomber || unaware(e)){ e.allyTgt = null; e.onAlly = false; return null; }
  if (e.icBy){   // INTERCEPTED (updateIntercept): it's on the squadmate who stepped into its path, for as long as that holds
    if (standing(e.icBy) && allies.includes(e.icBy) && G.gt < e.icT){ e.allyTgt = e.icBy; e.onAlly = true; return e.icBy; }
    e.icBy = null; e.allyCheck = 0;
  }
  if (G.gt >= (e.allyCheck || 0)){
    e.allyCheck = G.gt + rand(0.6, 1.0);
    const g = e.group.position;
    let best = null, bd = 1e9;
    for (const a of allies){
      if (out(a)) continue;
      const d = Math.hypot(a.group.position.x - g.x, a.group.position.z - g.z);
      if (d < bd){ bd = d; best = a; }
    }
    const dp = Math.hypot(pp.x - g.x, pp.z - g.z);
    // payback: a trooper a squadmate just shot turns on the shooter, even if you are closer
    const av = e.avenge && G.gt < (e.avengeT || 0) && !out(e.avenge) ? e.avenge : null;
    if (av) best = av;
    let ok = !!best && (player.downed || !!av || (duel ? bd < e.t.range + SQUAD.aggroReach + BUBBLE.allyReach
                                                        : bd + SQUAD.aggroBy < dp && bd < e.t.range + SQUAD.aggroReach));
    if (ok && !player.downed && e.allyTgt !== best){
      let fodder = 0, on = 0;
      for (const o of enemies){ if (o.dead || !isFodder(o)) continue; fodder++; if (o !== e && o.allyTgt) on++; }
      ok = on < Math.floor(fodder * (duel ? BUBBLE.aggroShare : SQUAD.aggroShare) * (player.up.taunt ?? 1));   // (the trooper's COMMANDO draws the fire onto himself: data/trooper-progression.js)
    }
    e.allyTgt = ok ? best : null;
  }
  if (e.allyTgt && out(e.allyTgt)){ e.allyTgt = null; e.allyCheck = 0; }
  e.onAlly = !!e.allyTgt;
  return e.allyTgt;
}

/* ============================================================
   EVERY FRAME
   ============================================================ */
function markLive(a){
  const m = a.mark;
  if (m && (m.dead || m.converted || !(m === shared.boss ? m.hp > 0 : enemies.includes(m)) || G.gt - a.markT > COMMAND.markFor)){ a.mark = null; a.flank = 0; }
  return a.mark;
}
/* BOUNDING (player/trooper/bound.js): a trooper hero running from cover to cover, and the clones near them shoot at
   whoever has them in their sights. The hero this squadmate is covering, or null */
function boundHero(a){
  const p = a.group.position;
  for (const h of players) if (h.bounding && huntable(h) && Math.hypot(h.pos.x - p.x, h.pos.z - p.z) < TROOPER.bound.near) return h;
  return null;
}
// is foe e after hero h? (not on a squadmate, and h is the nearest hero to it)
function aimsAt(e, h){
  if (e.allyTgt || !e.t.ranged) return false;
  const d2 = (o) => (o.pos.x - e.group.position.x) ** 2 + (o.pos.z - e.group.position.z) ** 2, d = d2(h);
  return players.every(o => o === h || !huntable(o) || d2(o) >= d);
}
// the run starts: they look up from what they're doing and fire at once, and one of them calls it
let coverCallT = -99;
function coverTheRun(a){
  const h = boundHero(a);
  if (h && !a.boundFor){
    a.seekT = 0; a.fireT = Math.min(a.fireT, rand(0.05, 0.35));
    if (h.local && G.gt - coverCallT > 12 && enemies.some(e => !e.dead && aimsAt(e, h))){ coverCallT = G.gt; say(a, 'COVERING YOU!', 'GO.'); }
  }
  a.boundFor = h;
}
// how far from you a melee squadmate goes after e: further for a gunman, who won't come to it (unless you told them FOLLOW ME)
const leashOf = (a, e) => a.role.leash + (e.t.ranged && SQ.engage === 'free' ? MINDS.guard.leash + (a.farOn === e || idleGuard(a) ? MINDS.guard.far : 0) : 0);
// a Jedi with troopers left on the field and none of them near enough to fight, for a while now
const idleGuard = (a) => a.role.melee && G.gt - (a.busyT || 0) > MINDS.guard.idle;
// is something tall enough in the way to stop a rifleman's shot? He fires over what is low: a crate, the wall he is behind
const noShot = (ax, az, bx, bz, y = 0) => !!segBlockedTall(ax, az, bx, bz, y + MINDS.over);
// The Padawan's independent engagement. Other squadmates retain their
// existing focused-fire behavior. Big opponents still use the established
// support damage multiplier/health floor; only ordinary duellists are newly
// eligible here, and never a named or story-protected opponent.
const padawan = a => isPadawanFighter(a, G.hero) && a.ord.kind === 'follow' && !a.ord.partner;
const padawanBig = e => (helpable(e, DUEL.on ? DUEL.foe : null) || ordinaryPadawanDuel(e, shared.boss, shared.finale))
  && !(DUEL.on && DUEL.foe === e && (e.champion || e.fin || e === shared.boss))
  && !unaware(e) && !e.wanted && !e.sparring && !e.hpFloor && !e.rails && !e.dmgRule && e.ward == null
  && e.hp > (e.maxHp || e.hp) * MINDS.big.keep + 0.5;
const targetRange = a => a.role.melee ? a.role.range + MINDS.guard.reach
  + (SQ.engage === 'free' && (idleGuard(a) || (a.farOn && !a.farOn.dead)) ? MINDS.guard.far : 0) : reachOf(a);
function padawanPrimary(){
  return playerOpponent({ foes: enemies, boss: shared.boss, finale: shared.finale,
    lock: !player.lockLoose ? player.lockTarget : null, swing: player.atkT > 0 ? player.swing?.assist : null,
    focus: G.squadFocus, focusAge: G.gt - (G.squadFocusT ?? -99), focusFor: SQUAD.focusFor,
    duel: namedDuel(), aim: lastAim.target, pos: playerPos(), yaw: G.yaw });
}
// the foe whose ground with you the Padawan keeps off (allies/padawan-way.js): the one you're on, else the nearest to you
function wayFoe(a){
  if (guest() || a.net || !isPadawanFighter(a, G.hero) || a.ord.partner || player.downed) return null;
  const e = flankFoe() || padawanPrimary();
  if (e) return e;
  const pp = playerPos(); let best = null, bd = PADAWAN_DUEL.way.reach;
  for (const o of enemies){ if (!livePadawanOpponent(o)) continue; const d = Math.hypot(o.group.position.x - pp.x, o.group.position.z - pp.z); if (d < bd){ bd = d; best = o; } }
  return best;
}
function padawanEligible(a, e, R, shut){
  if (!enemies.includes(e) || !livePadawanOpponent(e) || e.wanted || e.sparring || e.hpFloor || e.rails || e.dmgRule || e.ward != null || !(isFodder(e) || padawanBig(e))) return false;
  const p = a.group.position, q = e.group.position, pp = playerPos();
  // Avoid reserving an unreachable flyer, opposite floor or walled-off foe.
  return Math.abs(p.y - q.y) <= 1.8 && Math.hypot(q.x - p.x, q.z - p.z) <= R
    && Math.hypot(q.x - pp.x, q.z - pp.z) < leashOf(a, e) && !shut(q);
}
function padawanOther(a, primary, R, shut){
  const p = a.group.position;
  return chooseOtherOpponent({ foes: enemies, primary, current: a.target,
    eligible: e => padawanEligible(a, e, R, shut),
    claimed: e => (e.allyTgt && e.allyTgt !== a && standing(e.allyTgt))
      || allies.some(o => o !== a && standing(o) && !o.net && o.target === e),
    score: e => Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z)
      + weigh(a, e) - (e.allyTgt === a ? 4 : 0) + (isFodder(e) ? 0 : 4) });
}
// The named-duel coordinator and the ordinary target selector use the same
// alternate predicate. Cache the expensive visibility sweep briefly.
function padawanDuelAlternative(a, named){
  if (!a || !named || !padawan(a) || markLive(a) || a.rush) return null;
  const primary = padawanPrimary() || named, p = a.group.position, R = targetRange(a), cached = a.padawanPlan;
  if (cached && cached.primary === primary && cached.named === named && G.gt >= cached.at && G.gt - cached.at < 0.25
      && (!cached.other || (livePadawanOpponent(cached.other) && Math.hypot(cached.other.group.position.x - p.x, cached.other.group.position.z - p.z) <= R))) return cached.other;
  const other = padawanOther(a, primary, R, q => segBlockedBySolids(p.x, p.z, q.x, q.z));
  a.padawanPlan = { primary, named, other, at: G.gt };
  return other;
}
function padawanReturn(a, e, primary = null, split = false, together = false){
  if (padawan(a) || a.padawanSeparate || a.padawanBig){ a.padawanPlayerFoe = split ? primary : null; a.padawanSeparate = split ? e : null;
    const old = a.padawanShared; a.padawanShared = together ? e : null;
    if (old !== a.padawanShared) a.padawanFlank = null;
    a.padawanBig = e && !isFodder(e) && padawan(a) && padawanBig(e) ? e : null; }
  return e;
}
function pickTarget(a){
  if (inFlank(a)) return padawanReturn(a, flankFoe());
  const g = a.group.position, pp = playerPos(), at = onPost(a) ? a.ord.p.kind : '', R = targetRange(a);   // (at: the kind of position he's on, allies/stations.js)
  const shut = (q) => at ? !sees(a, q) : a.role.melee ? segBlockedBySolids(g.x, g.z, q.x, q.z) : noShot(g.x, g.z, q.x, q.z, g.y);
  // ATTACK TARGET: the mark first, whenever it's in reach and sight
  const m = markLive(a);
  if (m && Math.hypot(m.group.position.x - g.x, m.group.position.z - g.z) < R * 1.3 && !shut(m.group.position)) return padawanReturn(a, m);
  const rs = a.rush && !a.rush.dead && enemies.includes(a.rush) ? a.rush : null;   // the rusher it stepped out to take
  if (rs && Math.hypot(rs.group.position.x - g.x, rs.group.position.z - g.z) < a.role.range * 1.3 &&
      !noShot(g.x, g.z, rs.group.position.x, rs.group.position.z, g.y)) return padawanReturn(a, rs);
  // Explicit orders above win. Complete a swing already committed to a valid
  // target; a fresh lock/retarget will split the next engagement.
  const split = padawan(a) && !m && !rs, primary = split ? padawanPrimary() : null;
  if (split && a.hb?.S.state.atkT > 0 && padawanEligible(a, a.target, R, shut)) return a.target;
  if (primary){
    const other = padawanOther(a, primary, R, shut);
    if (other){ a.busyT = G.gt; return padawanReturn(a, other, primary, true); }
    // All other foes are gone or unreachable; help the master's live ordinary
    // foe instead of chasing a distant flyer or an opponent behind a wall.
    if (padawanEligible(a, primary, R, shut)){ a.busyT = G.gt; return padawanReturn(a, primary, null, false, !primary.aiHold && primary !== shared.boss && !primary.fin); }
  }
  const focus = G.squadFocus && G.gt - (G.squadFocusT || -99) < SQUAD.focusFor ? G.squadFocus : null;
  const sup = G.suppress && G.suppress.until > G.gt ? G.suppress : null;   // SUPPRESS: the foes in the zone first
  let best = null, bs = 1e9;
  for (const e of enemies){
    if (e.dead || e.state === 'spawn' || (split && !livePadawanOpponent(e))) continue;
    const inSup = !!sup && Math.hypot(e.group.position.x - sup.x, e.group.position.z - sup.z) < sup.r;
    if (e.t.beast ? e.riled !== 2 && !inSup : !isFodder(e) && !((inSup || at === 'flank') && !e.champion && !e.fin && !unaware(e) && !e.converted)) continue;   // (a wild animal only once it's after one of ours: beasts/brain.js) (SUPPRESS is the one order that takes in the big foes standing in it, and a man on a FLANK is there for them)
    if (e.wm === 'd' || e.wm === 'l') continue;   // (down on a knee, or hanging in the Choir's light: no threat, and the hero's to see to. enemies/ways/)
    const d = Math.hypot(e.group.position.x - g.x, e.group.position.z - g.z);
    if (d > R) continue;
    if (a.role.melee && a.ord.kind === 'follow' && Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) >= leashOf(a, e)) continue;   // (it won't go that far from you: no use standing looking at it)
    // nearest first (the trooper's SCOUT: furthest first, the far line); the trooper you're fighting, one shooting at this squadmate, or one close to you jump the queue
    const s = (a.role.far ? -d : d) + weigh(a, e) - (e === focus ? 10 : 0) - (e.allyTgt === a ? 4 : 0) - (Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z) < 6 ? 3 : 0)
      - (inSup ? TROOPER.command.suppress.prefer + (e.suppT > G.gt + 0.8 ? 0 : TROOPER.command.suppress.fresh) : 0)   // (whoever isn't pinned yet, or is about to come out of it)
      - (a.boundFor && aimsAt(e, a.boundFor) ? TROOPER.bound.prefer : 0)
      - (at === 'high' ? (players.some(h => huntable(h) && aimsAt(e, h)) ? 9 : 0) : at === 'lane' ? (e.suppT > G.gt + 0.5 ? 0 : 7) : at === 'flank' && !isFodder(e) ? 14 : 0)   // OVERWATCH: whoever has a hero in his sights · the GUN LINE: whoever isn't pinned · the FLANK: the big ones
      - (DUEL.on && Math.hypot(e.group.position.x - DUEL.cx, e.group.position.z - DUEL.cz) < DUEL.r ? DUEL_RING.near : 0);   // a trooper come in on the duel: first
    if (s >= bs) continue;
    if (shut(e.group.position)) continue;
    bs = s; best = e;
  }
  if (a.role.melee){ if (best && idleGuard(a)) a.farOn = best; if (best || !troopsLeft(a)) a.busyT = G.gt; }
  return padawanReturn(a, best || bigTarget(a, g, pp, R, shut));
}
// nobody of the rank and file left: covering fire on a big one, or a Jedi in on it (data/ally-minds.js big)
function bigTarget(a, g, pp, R, shut){
  if (a.role.noFire || troopsLeft(a)) return null;
  let best = null, bd = R;
  for (const e of enemies){
    if (!helpable(e, DUEL.on ? DUEL.foe : null)) continue;
    const q = e.group.position, d = Math.hypot(q.x - g.x, q.z - g.z);
    if (d >= bd || (a.role.melee && Math.hypot(q.x - pp.x, q.z - pp.z) >= leashOf(a, e)) || shut(q)) continue;
    bd = d; best = e;
  }
  return best;
}
// a man on a FLANK (allies/stations.js) and the big foe he's shooting at
const sideShot = (a) => onPost(a) && a.ord.p.kind === 'flank' && a.target && !a.target.dead && a.target !== shared.boss && !isFodder(a.target) ? a.target : null;
// is this squadmate round its mark's side, well off the hero's line to it?
function flanking(a, e){
  const posted = sideShot(a) === e;
  if (!posted && (!a.flank || e !== a.mark)) return false;
  const pp = posted ? leader(a).pos : markLead(a), mp = e.group.position, p = a.group.position;
  const ax = p.x - mp.x, az = p.z - mp.z, hx = pp.x - mp.x, hz = pp.z - mp.z;
  return (ax * hx + az * hz) / ((Math.hypot(ax, az) * Math.hypot(hx, hz)) || 1) <= 0.35;
}
/* THE FOCUS (data/trooper.js flank.focus) — the trooper's ATTACK order, once a flanker is round the mark's side: the mark
   turns to face it (foeAllyTarget), and its back opens to the hero. Not a final boss: he keeps his eyes on you */
let focusT = 0;
function updateFocus(dt){
  if ((focusT -= dt) > 0) return;
  const every = focusT = 0.25;
  const seen = new Set();
  for (const a of allies){
    const side = !a.net && sideShot(a), e = side || (standing(a) && !a.net && a.flank ? markLive(a) : null);
    if (side && !(e.focusLeft > 0) && G.gt > (e.focusRest || 0)){ e.focusLeft = POST.draw; e.focusRest = G.gt + POST.draw + POST.again; }
    if (!e || seen.has(e) || e === shared.boss || e.fin || e.t.bomber || !(e.focusLeft > 0) || !flanking(a, e)) continue;
    const p = a.group.position, q = e.group.position;
    if (Math.hypot(p.x - q.x, p.z - q.z) > reachOf(a) || (side ? !sees(a, q) : segBlockedBySolids(p.x, p.z, q.x, q.z))) continue;
    seen.add(e);
    if (e.drawBy !== a || !(e.drawT > G.gt)) say(a, e.t.heavy ? 'OVER HERE, BIG GUY!' : "I'VE GOT ITS EYES! HIT IT!", 'EYES ON ME.');
    e.drawBy = a; e.drawT = G.gt + every + 0.3; e.focusLeft -= every;
  }
}
// a flanker on its mark, out to the mark's side (well off the hero's line): its bolts hit harder (data/trooper.js flank)
function flankMul(a, e){
  if (!flanking(a, e)) return 1;
  const mp = e.group.position;
  if (!e.flankSaid || G.gt - e.flankSaid > 6){ e.flankSaid = G.gt; floater(V3(mp.x, mp.y + 2.4, mp.z), 'FLANKED', '#ffd35a'); }
  return TROOPER.command.flank.dmg;
}
const LEAD = V3(0, 0, 0);
function shoot(a, e){
  const g = a.group, sc = a.t.scale;
  const fy = g.rotation.y;
  if (a.hb) heroShot(a);   // (a hero-class gunner: the kick, the guns held up)
  const muzzle = (a.hb && heroMuzzle(a, V3(0, 0, 0))) || V3(g.position.x + Math.sin(fy) * 0.55, g.position.y + 1.42 * sc - 0.4 * (a.kneelOne || 0), g.position.z + Math.cos(fy) * 0.55);
  const mx = muzzle.x, mz = muzzle.z;
  const tp = e.group.position, es = e.group.scale.x || 1;
  leadOn(a, e, muzzle, LEAD);   // (at where it will be: allies/minds.js)
  const dir = V3(LEAD.x - mx, tp.y + 1.3 * es - muzzle.y, LEAD.z - mz).normalize();
  const sp = a.role.spread;
  dir.x += rand(-sp, sp); dir.y += rand(-sp, sp) * 0.5; dir.z += rand(-sp, sp); dir.normalize();
  a.kick = 1;
  const F = TROOPER.command.flank, fod = isFodder(e), help = !fod && e !== a.mark && !onPost(a) && !(G.suppress && G.suppress.until > G.gt) && !a.turn, at = onPost(a) ? a.ord.p.kind : '', tr = isTrooper() || !!at || (a.markTr && e === a.mark), fl = flankMul(a, e) * (at === 'high' ? POST.high : 1);
  fireBolt(muzzle, dir, a.role.boltSpeed, a.role.dmg * (SQUAD.dmg[diffKey()] || 1) * (fod ? 1 : help ? MINDS.big.dmg : tr ? (e.fin || e === shared.boss ? F.boss : F.share) : COMMAND.markEliteDmg) * (player.up.squadDmg || 1) * fl * (a.dmgMul || 1) * rally, true, true, a);
  bolts[bolts.length - 1].ally = a; bolts[bolts.length - 1].pin = at === 'lane' && Math.random() < POST.pins;
  if (help){ const b = bolts[bolts.length - 1]; b.keep = MINDS.big.keep; b.help = true; }   // (nobody asked them to: a hand, no more. data/ally-minds.js big)
  else if (!fod && tr){ const b = bolts[bolts.length - 1]; b.keep = F.keep; b.guard = fl > 1 ? F.guard : 0; b.hold = e !== a.mark; b.marked = e === a.mark; }   // (the trooper's: the last of it is his; hold: SUPPRESS on it, enemies/bolts.js squadBoltTurned)
  bolts[bolts.length - 1].mark = fod ? null : e;   // an elite only takes the bolts meant for it (enemies/bolts.js)
  bolts[bolts.length - 1].mesh.material.color.setHex(isMando() ? 0xffa040 : 0x4aa8ff);
  burst(muzzle, a.t.eye, 2, 3, 1, 0.5);
  const kind = (a.spec || a.def || {}).role;
  S.squadShot(muzzle, kind);
  if (squadLink.shot) squadLink.shot(muzzle, dir, a.role.boltSpeed, kind);   // co-op: the guest sees it fly, and hears it
}
// THE JEDI's CUT (a melee squadmate: data/allies.js SQUAD.roles.jedi): close to its foe and facing it, a short wind-up
// (the sword arm coils overhead, as an enemy's does: enemies/ai.js), then the blade comes down on it and anyone else of
// the rank and file in front. It lands as a squadmate's blow (half XP, no streak: enemies/damage.js opts.ally)
function meleeAlly(a, e, dt, dy){
  const R = a.role, g = a.group, arm = g.userData.weaponArm;
  a.fireT -= dt;
  if (inFlank(a)){ if (a.hb && a.hb.S.state.atkT <= 0 && !a.hb.S.state.flip && flankReady(a, dy)){ a.fireT = 0.6; heroCut(a); } return; }   // (the Padawan in your duel picks their moment)
  if (a.hb){   // a hero-class Jedi: the cut is its form's swing, and it lands as the blade strikes (allies/hero-ally.js)
    if (!e || a.fireT > 0 || Math.abs(dy) > 0.5 || a.hb.S.state.atkT > 0 || a.hb.S.state.flip) return;
    if (a.padawanShared === e && a.padawanFlankActive && a.padawanFlank && !a.padawanFlank.ready && !markLive(a) && !a.rush) return;
    const p = g.position, tp = e.group.position;
    if (Math.hypot(tp.x - p.x, tp.z - p.z) - bodyRadius(e) > R.reach) return;
    a.fireT = rand(R.every[0], R.every[1]) * paceOf(a) * (a.fireMul || 1);
    heroCut(a);
    return;
  }
  if (a.cutT > 0){
    a.cutT -= dt;
    const k = clamp(1 - a.cutT / R.windup, 0, 1);
    if (arm){ arm.rotation.x = -0.35 - k * 2.1; arm.rotation.z = k * 0.6; }
    if (a.cutT <= 0) allyCut(a);
    return;
  }
  if (arm){ arm.rotation.x += (-0.35 - arm.rotation.x) * Math.min(1, dt * 6); arm.rotation.z += (0 - arm.rotation.z) * Math.min(1, dt * 6); }
  if (!e || a.fireT > 0 || Math.abs(dy) > 0.5) return;
  const p = g.position, tp = e.group.position;
  if (Math.hypot(tp.x - p.x, tp.z - p.z) - bodyRadius(e) > R.reach) return;
  a.cutT = R.windup; a.fireT = rand(R.every[0], R.every[1]) * paceOf(a) * (a.fireMul || 1);
  event('whirl', V3(p.x, p.y + 1.3, p.z), { k: 0.8 });   // the blade's hum rises into the cut
}
function allyCut(a){
  const R = a.role, g = a.group, p = g.position, fy = g.rotation.y, fx = Math.sin(fy), fz = Math.cos(fy);
  const arm = g.userData.weaponArm; if (arm){ arm.rotation.x = 0.5; arm.rotation.z = 0; }
  let hit = inFlank(a) ? flankHit(a, (SQUAD.dmg[diffKey()] || 1) * (player.up.squadDmg || 1) * (a.dmgMul || 1) * rally) : null;
  for (const e of enemies){
    const big = !isFodder(e);
    const assignedBig = padawan(a) && e === a.padawanBig && padawanBig(e);
    if (e === hit || e.dead || e.converted || e.state === 'spawn' || (big && (inFlank(a) || e !== a.target || !(assignedBig || helpable(e, DUEL.on ? DUEL.foe : null))))) continue;
    // While dividing the fight, don't incidentally sweep the master's separate
    // target merely because it stands nearby in the arc.
    if (a.padawanSeparate === a.target && a.padawanSeparate && e === a.padawanPlayerFoe && e !== a.target) continue;
    const dx = e.group.position.x - p.x, dz = e.group.position.z - p.z, d = Math.hypot(dx, dz);
    if (d - bodyRadius(e) > R.reach || (d > 0.3 && (dx * fx + dz * fz) / d < 0.2)) continue;
    damageEnemy(e, R.dmg * (big ? MINDS.big.cut : 1) * (SQUAD.dmg[diffKey()] || 1) * (player.up.squadDmg || 1) * (a.dmgMul || 1) * rally, V3(dx / (d || 1), 0, dz / (d || 1)), 4, false, false, { ally: true, by: a, keep: big ? MINDS.big.keep : 0 });
    hit = e;
  }
  const at = V3(p.x + fx * 1.2, p.y + 1.2 * a.t.scale, p.z + fz * 1.2);
  burst(at, a.t.eye, hit ? 8 : 3, hit ? 7 : 4, 3, 0.6);
  if (hit) S.saberCut(at, 0.8, null, hit); else S.whoosh(at);
}
// the fight, as seen from p: the middle of the nearest few foes (or where the hero's looking, if there are none)
function fightAt(p){
  let tx = 0, tz = 0, n = 0;
  const near = enemies.filter(e => !e.dead && !e.converted && e.state !== 'spawn')
    .map(e => [e, Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z)]).filter(x => x[1] < 34).sort((x, y) => x[1] - y[1]).slice(0, 3);
  for (const [e] of near){ tx += e.group.position.x; tz += e.group.position.z; n++; }
  if (!n){ const pp = playerPos(); return { x: pp.x + Math.sin(G.yaw) * 20, z: pp.z + Math.cos(G.yaw) * 20, none: true }; }
  return { x: tx / n, z: tz / n, none: false };
}
// is a cover spot still worth holding? a wall between it and the fight, which hasn't come round it or onto it
function stillCovers(at){
  const f = fightAt(at);
  if (f.none) return true;
  return !!segBlockedBySolids(at.x, at.z, f.x, f.z) && Math.hypot(f.x - at.x, f.z - at.z) >= 5;
}
// a foe of the rank and file in range of (x, z) with a clear line to it (a cover spot with a shot from it)
function shotFrom(x, z, range){
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn' || !isFodder(e)) continue;
    const q = e.group.position;
    if (Math.hypot(q.x - x, q.z - z) < range && !noShot(x, z, q.x, q.z)) return e;
  }
  return null;
}
// TAKE COVER: a spot near this squadmate, hard by a wall, with the wall between it and the fight
function findCover(a){
  const p = a.group.position, pp = playerPos();
  const f = fightAt(p), tx = f.x, tz = f.z;
  let best = null, bs = 1e9;
  for (let r = 1.5; r <= COMMAND.coverSearch; r += 1.5){
    for (let k = 0; k < 16; k++){
      const an = k / 16 * Math.PI * 2, x = p.x + Math.sin(an) * r, z = p.z + Math.cos(an) * r;
      const c = navClearance(x, z);
      if (c < 0.75 || c > 2.2) continue;                         // room to stand, but a wall at hand
      if (!segBlockedBySolids(x, z, tx, tz)) continue;          // ...and that wall between it and the fight
      if (Math.hypot(tx - x, tz - z) < 5) continue;              // not in among them
      let s = r + (Math.hypot(tx - x, tz - z) > 28 ? 6 : 0);      // close by, and still in the fight
      const fromHero = Math.hypot(x - pp.x, z - pp.z);
      if (fromHero > COMMAND.coverNear) s += (fromHero - COMMAND.coverNear) * 1.5;   // ...and not off across the map from you
      if (shotFrom(x, z, a.role.range)) s -= COMMAND.coverShot;   // a spot it can still shoot from (round the wall's end)
      for (const o of allies) if (o !== a && o.ord.kind === 'cover' && o.ord.at && Math.hypot(o.ord.at.x - x, o.ord.at.z - z) < 1.6) s += 8;   // one to a spot
      if (s < bs){ bs = s; best = V3(x, 0, z); }
    }
    if (best) break;
  }
  return best;
}
// who a following squadmate forms up on: the hero here, or (told ON ME by them) the co-op partner while they're about
function leader(a){
  const pt = a.ord.partner && squadLink.partner ? squadLink.partner(a.ord.partner === true ? 0 : a.ord.partner) : null;
  return pt ? { pos: pt.pos, yaw: pt.yaw, vel: SQ.pv } : { pos: playerPos(), yaw: SQ.fYaw, vel: SQ.lv };
}
/* FORMATION SPOT i round a leader, on open ground: a spot that falls in a wall, a crate or off the arena's edge moves
   to the nearest ground a squadmate can stand on (so nobody jogs into a wall beside you) */
const _open = { x: 0, z: 0 };
function slotAt(ld, i, out){
  const sl = (SQ.formation === 'tight' ? SQUAD.tightSlots : SQUAD.slots)[i % SQUAD.slots.length], fx = Math.sin(ld.yaw), fz = Math.cos(ld.yaw);
  const x = ld.pos.x - fz * sl[0] + fx * sl[1], z = ld.pos.z + fx * sl[0] + fz * sl[1];
  if (navNearestOpen(x, z, 0, 4, _open)){ out.x = _open.x; out.z = _open.z; } else { out.x = x; out.z = z; }
  return out;
}
/* who takes which spot: the arrangement that walks the squad the least, kept until another is clearly shorter. So a
   turn on the spot mirrors the formation instead of sending everyone on a lap round you */
const PERMS = (() => { const out = [], go = (pre, left) => { if (!left.length) out.push(pre); left.forEach((v, i) => go([...pre, v], left.filter((_, j) => j !== i))); }; go([], [0, 1, 2, 3]); return out; })();
const _sp = [{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }];
function assignSlots(){
  if (DUEL.on){ assignRing(); return; }
  for (const partner of [false, true]){
    const list = allies.filter(a => !a.net && standing(a) && a.ord.kind === 'follow' && !!a.ord.partner === partner);
    if (!list.length) continue;
    if (list.length > SQUAD.slots.length){ list.forEach((a, i) => { a.fSlot = i; }); continue; }   // a battle setup's big squad: in order
    const ld = leader(list[0]);
    for (let i = 0; i < SQUAD.slots.length; i++) slotAt(ld, i, _sp[i]);
    const cost = perm => list.reduce((c, a, i) => { const q = _sp[perm[i]], p = a.group.position; return c + (q.x - p.x) ** 2 + (q.z - p.z) ** 2; }, 0);
    let best = null, bc = 1e18;
    for (const pm of PERMS){ const c = cost(pm); if (c < bc){ bc = c; best = pm; } }
    const now = list.map(a => a.fSlot);
    const valid = now.every(v => v != null && v < SQUAD.slots.length) && new Set(now).size === now.length;
    if (!valid || cost(now) - bc > SQUAD.reslot) list.forEach((a, i) => { a.fSlot = best[i]; });
  }
}
// the spot this squadmate is making for, and whether it's on revive duty
function wantSpot(a, medic, dt){
  a.padawanFlankActive = false;
  const pp = playerPos(), o = a.ord, p1 = a.group.position;
  if (medic) return { x: medic.x, z: medic.z, r: 1.3 };
  const dg = dodgeSpot(a);   // that ground is about to go up: off it, whatever the order (allies/minds.js)
  if (dg) return dg;
  const i = a.slot % SQUAD.slots.length;
  if (o.kind === 'revive'){ const v = o.who.group.position; return { x: v.x, z: v.z, r: 1.2 }; }
  if (o.kind === 'post') return stationSpot(a);
  if (o.kind === 'follow'){
    const fb = fallBack(a, findCover);   // hurt: back into cover for a while
    if (fb) return fb;
    const cs = a.bat ? chargeSpot(a) : null;   // WITH ME, from the Jedi
    if (cs) return cs;
    if (inFlank(a)) return flankSpot(a);   // THE PADAWAN, in on your duel (allies/padawan-duel.js)
    const sp = sentTo(a);   // a place that wants somebody, with you away from it
    if (sp) return sp;
    const near = tooClose(a), gg = near && giveGround(a, near);   // a blade in a rifleman's face
    if (gg) return gg;
    const sh = a.role.melee && !a.ord.partner && !padawan(a) && shieldSpot();   // you are badly hurt: a Jedi stands in front of you (never the Padawan: allies/padawan-way.js)
    if (sh && Math.hypot(p1.x - pp.x, p1.z - pp.z) > MINDS.guard.near) return sh;
  } else a.fall = null;
  if (a.rush && o.kind === 'follow'){   // INTERCEPT: out along the rusher's line to the hero, in its path
    const q = a.rush.group.position, hx = q.x - pp.x, hz = q.z - pp.z, hl = Math.hypot(hx, hz) || 1, out = clamp(hl - 1.8, 1.5, INTERCEPT.guard);
    return { x: pp.x + hx / hl * out, z: pp.z + hz / hl * out, r: 0.6, chase: true };
  }
  // a MELEE fighter (the Jedi) on a follow order goes in to its foe, blade's length short of it, on a leash to the hero
  if (a.role.melee && o.kind === 'follow' && a.target && !a.target.dead){
    const tp = a.target.group.position, p0 = a.group.position, d = Math.hypot(tp.x - p0.x, tp.z - p0.z) || 1, k = Math.min(1, a.role.reach * 0.75 / d);
    if (padawan(a) && a.padawanShared === a.target && !markLive(a) && !a.rush && !o.partner && Math.hypot(tp.x - pp.x, tp.z - pp.z) < leashOf(a, a.target)){
      const plan = sharedTargetSpot({p:p0, q:tp, hero:pp, body:bodyRadius(a.target), reach:a.role.reach,
        side:a.padawanFlank?.side, previous:a.padawanFlank, cutting:a.hb?.S.state.atkT > 0,
        open:v=>navOpenAt(v.x,v.z,0), clear:(x,y,short)=>navLineClear(x.x,x.z,y.x,y.z,0,short)});
      a.padawanFlank = plan; a.padawanFlankActive = true; return plan;
    }
    a.padawanFlank = null;
    if (Math.hypot(tp.x - pp.x, tp.z - pp.z) < leashOf(a, a.target)) return { x: tp.x + (p0.x - tp.x) * k, z: tp.z + (p0.z - tp.z) * k, r: 0.4, chase: true };
  }
  // KEEPING A POST (a story's guest: game/run-in.js): the same, round the spot they keep
  if (a.role.melee && o.keep && a.target && !a.target.dead){
    const tp = a.target.group.position, d = Math.hypot(tp.x - p1.x, tp.z - p1.z) || 1, k = Math.min(1, a.role.reach * 0.75 / d);
    if (Math.hypot(tp.x - o.at.x, tp.z - o.at.z) < o.keep) return { x: tp.x + (p1.x - tp.x) * k, z: tp.z + (p1.z - tp.z) * k, r: 0.4, chase: true };
  }
  // ATTACK TARGET: a mark out of reach or out of sight draws them in, then they go back to their order
  const m = markLive(a), p = a.group.position;
  // FLANK (the ARC trooper's ATTACK TARGET): the first two swing wide to the mark's sides while the hero holds its front
  if (m && a.flank && o.kind !== 'cover'){
    const lp = markLead(a), mp = m.group.position, hx = mp.x - lp.x, hz = mp.z - lp.z, hl = Math.hypot(hx, hz) || 1, F = TROOPER.command.flank;
    return { x: mp.x + (-hz / hl) * a.flank * F.wide - hx / hl * F.back, z: mp.z + (hx / hl) * a.flank * F.wide - hz / hl * F.back, r: 1.4, chase: true };
  }
  if (m && o.kind !== 'cover'){
    const mp = m.group.position, d = Math.hypot(mp.x - p.x, mp.z - p.z);
    if (d > a.role.range || segBlockedBySolids(p.x, p.z, mp.x, mp.z)){
      const k = Math.min(1, (a.role.range * COMMAND.markChase) / (d || 1));
      return { x: mp.x + (p.x - mp.x) * k, z: mp.z + (p.z - mp.z) * k, r: 1.5, chase: true };
    }
    if (o.kind === 'follow' && d < a.role.range * 0.9) return { x: p.x, z: p.z, r: 99 };   // on its mark: stand and shoot
  }
  if (o.kind === 'hold') return { x: o.at.x, z: o.at.z, r: 0.8 };
  if (o.kind === 'cover'){
    // a spot found is kept while it still has a wall between it and the fight; only then (or with none yet) look again
    if ((o.reT -= dt) <= 0 || !o.at){
      o.reT = COMMAND.coverEvery;
      if (!o.at || !o.found || !stillCovers(o.at)){
        const c = findCover(a);
        if (c){ o.at = c; o.found = true; }
        else if (!o.at){ o.at = V3(p.x, 0, p.z); o.found = false; if (!o.bat) say(a, 'NO COVER HERE!', 'NO COVER.'); }
      }
    }
    return { x: o.at.x, z: o.at.z, r: 0.7 };
  }
  if (o.kind === 'move'){
    const s = SQUAD.holdSlots[(a.moveI || 0) % SQUAD.holdSlots.length], k = o.n > 1 ? SQUAD.moveSpread[SQ.formation] : 0;
    return { x: o.at.x + s[0] * k, z: o.at.z + s[1] * k, r: 1.0 };
  }
  if (DUEL.on && o.kind === 'follow') return ringWant(a);   // a boss duel: the ring round it, not the formation
  const ld = leader(a);
  // FREE ENGAGE: in a fight, its own fighting spot (cover, an angle on them) instead of the formation
  const es = o.kind === 'follow' ? engageSpot(a, ld, dt) : (a.eng = null);
  if (es) return { x: es.x, z: es.z, r: 0.8 };
  const q = slotAt(ld, a.fSlot != null ? a.fSlot : i, { x: 0, z: 0 });
  // A FIRING POSITION: in a fight with no clear shot from its spot, it steps to one near you that has one
  const fp = firingSpot(a, ld, q, dt);
  if (fp) return { x: fp.x, z: fp.z, r: 0.8 };
  return { x: q.x, z: q.z, r: SQ.formation === 'tight' ? SQUAD.leash * 0.6 : SQUAD.leash, form: ld.vel };
}
/* ============================================================
   THE DUEL RING — a boss fight is the hero's alone (data/allies.js DUEL_RING). The squad on ON ME leaves the formation
   for a ring round the duel, out on its flanks, and keeps the troops off it; nobody stands between hero and boss
   ============================================================ */
// the boss in a fight with a hero whose squad does this: the level's boss, else the nearest champion (a story's named
// duellist, survival's warbringer). Once on, it stays on until the boss falls or the hero walks well off from it
function duelFoe(){
  if (!DUEL_RING.heroes[G.hero]) return anyDuelFoe();   // (the others ring a duel only while it's close: enemies/bubble.js)
  const b = bossUp();
  if (b && b.hp > 0 && b.group) return b;
  const pp = playerPos();
  let best = null, bd = 1e9;
  for (const e of enemies){
    if (!e.champion || e.dead || e.converted || e.state === 'spawn' || !e.group) continue;
    const d = Math.hypot(e.group.position.x - pp.x, e.group.position.z - pp.z);
    if (d < bd){ bd = d; best = e; }
  }
  return best || anyDuelFoe();   // (or the duellist taking its turn on you: enemies/bubble.js)
}
function updateDuel(dt){
  const foe = duelFoe();
  if (!foe){ DUEL.on = false; DUEL.foe = null; return; }
  const fp = foe.group.position;
  // the hero squared up with it: the nearest on their feet (this one, or the co-op partner)
  let h = null, hd = 1e9;
  for (const pl of players){
    if (!pl.here || pl.down || !pl.pos) continue;
    const d = Math.hypot(pl.pos.x - fp.x, pl.pos.z - fp.z);
    if (d < hd){ hd = d; h = pl.pos; }
  }
  if (!h){ h = playerPos(); hd = Math.hypot(h.x - fp.x, h.z - fp.z); }
  const was = DUEL.on && DUEL.foe === foe;
  if (hd > DUEL_RING.start + (was ? DUEL_RING.stop : 0)){ DUEL.on = false; return; }   // not in it yet (or walked off)
  const line = Math.atan2(fp.x - h.x, fp.z - h.z);
  DUEL.yaw = was ? dampAngle(DUEL.yaw, line, DUEL_RING.turn, dt) : line;
  DUEL.on = true; DUEL.foe = foe;
  DUEL.hx = h.x; DUEL.hz = h.z; DUEL.fx = fp.x; DUEL.fz = fp.z;
  DUEL.cx = (h.x + fp.x) / 2; DUEL.cz = (h.z + fp.z) / 2;
  DUEL.r = Math.max(DUEL_RING.radius, hd / 2 + DUEL_RING.margin);
  if (!was){
    // the duel begins: the squad lets the boss go (an old mark on it is dropped), spreads out, and says so once a fight
    for (const a of allies){ if (a.mark === foe){ a.mark = null; a.flank = 0; } a.dSlot = null; a.fire = null; }
    SQ.slotT = 0;
    if (DUEL.said !== foe && !guest() && (foe.champion || foe === bossUp())){   // (a named duel: not every acolyte's turn)
      DUEL.said = foe;
      const l = allies.find(o => standing(o) && !o.net && !o.story);
      if (l) say(l, G.hero === 'trooper' ? "HE'S YOURS, SIR! WE'LL HOLD THEM BACK!" : "WE'LL KEEP THEM OFF YOU, GENERAL!", 'THE FIGHT IS YOURS. WE HOLD THE EDGE.');
    }
  }
}
// spot k of n on the ring: alternate flanks (left, right), each side's spots spread across DUEL_RING.arc from the duel's
// line, on open ground (a spot in a wall moves to the nearest a squadmate can stand on)
function ringSpot(k, n, out){
  const side = k % 2 ? -1 : 1, perSide = Math.ceil(n / 2), j = k >> 1, [a0, a1] = DUEL_RING.arc;
  const t = perSide > 1 ? j / (perSide - 1) : 0.5;
  const an = DUEL.yaw + side * (a0 + (a1 - a0) * t);
  const x = DUEL.cx + Math.sin(an) * DUEL.r, z = DUEL.cz + Math.cos(an) * DUEL.r;
  if (navNearestOpen(x, z, 0, 5, _open)){ out.x = _open.x; out.z = _open.z; } else { out.x = x; out.z = z; }
  const p = V3(out.x, 0, out.z); clampToArena(p, null, null); out.x = p.x; out.z = p.z;
  return out;
}
// who takes which ring spot: the arrangement that walks the squad the least (as the formation's: assignSlots)
const _rs = [];
function assignRing(){
  const list = allies.filter(a => !a.net && standing(a) && a.ord.kind === 'follow' && !inFlank(a));   // (the Padawan in on it has no place on the ring)
  const n = list.length;
  if (!n) return;
  if (n > 4){ list.forEach((a, i) => { a.dSlot = i; }); return; }   // a battle setup's big squad: in order
  for (let i = 0; i < n; i++) ringSpot(i, n, _rs[i] || (_rs[i] = { x: 0, z: 0 }));
  const cost = pm => list.reduce((c, a, i) => { const q = _rs[pm[i]], p = a.group.position; return c + (q.x - p.x) ** 2 + (q.z - p.z) ** 2; }, 0);
  let best = null, bc = 1e18;
  for (const pm of PERMS){ if (pm.slice(0, n).some(v => v >= n)) continue; const c = cost(pm); if (c < bc){ bc = c; best = pm; } }
  const now = list.map(a => a.dSlot);
  const valid = now.every(v => v != null && v < n) && new Set(now).size === n;
  if (!valid || cost(now) - bc > SQUAD.reslot) list.forEach((a, i) => { a.dSlot = best[i]; });
}
// where a squadmate on ON ME makes for in a boss duel: its ring spot; or, with no shot from there and a trooper come in
// on the duel, out toward it (on a leash to the spot) until it has one
function ringWant(a){
  const n = Math.max(1, allies.filter(o => !o.net && standing(o) && o.ord.kind === 'follow' && !inFlank(o)).length);
  const q = ringSpot(a.dSlot != null && a.dSlot < n ? a.dSlot : a.slot % n, n, { x: 0, z: 0 });
  if (!a.role.melee && !a.target){
    let foe = null, bd = DUEL_RING.engage;
    for (const e of enemies){
      if (e.dead || e.converted || e.state === 'spawn' || !isFodder(e)) continue;
      const d = Math.hypot(e.group.position.x - DUEL.cx, e.group.position.z - DUEL.cz);
      if (d < bd){ bd = d; foe = e; }
    }
    if (foe){
      const fp = foe.group.position, R = a.role.range * 0.75, d = Math.hypot(fp.x - q.x, fp.z - q.z) || 1;
      if (d > R || segBlockedBySolids(q.x, q.z, fp.x, fp.z)){
        const k = Math.min(DUEL_RING.leash, Math.max(0, d - R) || DUEL_RING.leash * 0.5) / d;
        return { x: q.x + (fp.x - q.x) * k, z: q.z + (fp.z - q.z) * k, r: 1.2 };
      }
    }
  }
  return { x: q.x, z: q.z, r: 1.6 };
}
// the duel, when it's with somebody who has a name (a boss, a champion): the one the Padawan goes in on
const namedDuel = () => DUEL.on && DUEL.foe && (DUEL.foe.champion || DUEL.foe.fin) ? DUEL.foe : null;
/* SENT, UNASKED — only the trooper gives orders, so with a Jedi or a Mandalorian leading, the squad sees for itself what
   wants holding: a mission says so each frame (squadWanted: a post, a line lock, a pushed row, a man down), and the two
   nearest rifles step onto it while no hero is on it, as an order used to send them */
const WANT = { x: 0, z: 0, r: 0, t: -99 };
export function squadWanted(x, z, r){
  if (isTrooper() || guest()) return;
  if (G.gt - WANT.t < 0.4 && Math.hypot(WANT.x - x, WANT.z - z) > 1){ const pp = playerPos(); if (Math.hypot(WANT.x - pp.x, WANT.z - pp.z) <= Math.hypot(x - pp.x, z - pp.z)) return; }   // (two at once: the nearer to you)
  WANT.x = x; WANT.z = z; WANT.r = r; WANT.t = G.gt;
}
function sentTo(a){
  if (G.gt - WANT.t > 0.4 || a.role.melee || a.def.aide || a.apprentice || a.role.noFire || (a.mark && !a.mark.dead)) return null;
  const pp = playerPos(), W = WANT;
  if (Math.hypot(W.x - pp.x, W.z - pp.z) > SQUAD.sent.reach || players.some(h => huntable(h) && Math.hypot(h.pos.x - W.x, h.pos.z - W.z) < W.r)) return null;
  const d = (o) => Math.hypot(o.group.position.x - W.x, o.group.position.z - W.z) - (o.sent ? 3 : 0), mine = d(a);
  let ahead = 0;
  for (const o of allies) if (o !== a && standing(o) && !o.net && !o.role.melee && !o.def.aide && !o.apprentice && !o.role.noFire && o.ord.kind === 'follow' && (d(o) < mine || (d(o) === mine && o.slot < a.slot))) ahead++;
  if (ahead >= SQUAD.sent.men){ a.sent = false; return null; }
  if (!a.sent){ a.sent = true; if (!ahead) say(a, 'WE\'LL TAKE THAT ONE, GENERAL!', 'I HAVE IT.'); }
  a.eng = null;
  const s = ahead ? -1 : 1, k = Math.min(1.2, W.r * 0.4), l = Math.hypot(W.x - pp.x, W.z - pp.z) || 1;
  return { x: W.x - (W.z - pp.z) / l * s * k, z: W.z + (W.x - pp.x) / l * s * k, r: 0.7, chase: true, flank: true };
}
// a unit push out of the duel's ground (the lane between hero and boss, `pad` m wider, and the room round the boss) for
// a body at x,z, or null when it's clear of it
function duelPush(x, z, pad){
  const sx = DUEL.fx - DUEL.hx, sz = DUEL.fz - DUEL.hz, sl = sx * sx + sz * sz || 1;
  const k = clamp(((x - DUEL.hx) * sx + (z - DUEL.hz) * sz) / sl, 0, 1);
  const lx = x - (DUEL.hx + sx * k), lz = z - (DUEL.hz + sz * k), ld = Math.hypot(lx, lz);
  const bx = x - DUEL.fx, bz = z - DUEL.fz, bd = Math.hypot(bx, bz);
  if (bd < DUEL_RING.foeClear + pad) return bd > 1e-3 ? { x: bx / bd, z: bz / bd, d: DUEL_RING.foeClear + pad - bd } : { x: 1, z: 0, d: DUEL_RING.foeClear };
  if (k > 0 && k < 1 && ld < DUEL_RING.clear + pad){
    if (ld > 1e-3) return { x: lx / ld, z: lz / ld, d: DUEL_RING.clear + pad - ld };
    const l = Math.sqrt(sl); return { x: -sz / l, z: sx / l, d: DUEL_RING.clear + pad };
  }
  return null;
}
// a spot on the duel's ground moves off it, to the side it's already on (or stays, with nowhere open to go)
function outOfDuel(w){
  const q = duelPush(w.x, w.z, 0.6);
  if (!q) return w;
  const x = w.x + q.x * (q.d + 0.4), z = w.z + q.z * (q.d + 0.4);
  if (!navOpenAt(x, z, 0)) return w;
  return { ...w, x, z };
}

/* ============================================================
   FREE ENGAGE — data/allies.js ENGAGE. With the stance on and the rank and file on the attack, a rifle on ON ME
   leaves the formation for a fighting spot of its own: out on its flank of the hero's line to the fight (the left
   slots to the left, the right to the right, the wide ones wider), hard by cover facing the foes where there is some,
   with a shot. It keeps the spot while it's still good and the fight hasn't moved off, and regroups once it's calm
   ============================================================ */
// a foe of the rank and file that's in the fight: on its feet, not a training dummy, near the hero (or on the squad)
const aggroFoe = (e, lp) => !e.dead && !e.converted && e.state !== 'spawn' && !e.dummy && !unaware(e) && isFodder(e) &&
  (e.onAlly || Math.hypot(e.group.position.x - lp.x, e.group.position.z - lp.z) < ENGAGE.aggro);
// the fight as the hero sees it: the middle of the nearest few foes in it, or null with none
const _near = [];
function engageFight(lp){
  _near.length = 0;
  for (const e of enemies) if (aggroFoe(e, lp)) _near.push([e, Math.hypot(e.group.position.x - lp.x, e.group.position.z - lp.z)]);
  if (!_near.length) return null;
  _near.sort((x, y) => x[1] - y[1]);
  let tx = 0, tz = 0, n = 0;
  for (const [e] of _near.slice(0, 3)){ tx += e.group.position.x; tz += e.group.position.z; n++; }
  return { x: tx / n, z: tz / n };
}
// the squad's side of it: is there a fight on? Calm for ENGAGE.calm s and they regroup (and say so)
function updateEngage(dt){
  const free = SQ.engage === 'free' && !guest();
  const hot = free && (!!engageFight(playerPos()) || !!(squadLink.partner && squadLink.partner() && engageFight(squadLink.partner().pos)));
  if (hot){ SQ.hot = true; SQ.calmT = 0; return; }
  if (SQ.hot && (SQ.calmT += dt) < ENGAGE.calm) return;
  SQ.hot = false;
  if (SQ.engaged){
    SQ.engaged = false;
    const l = allies.find(o => standing(o) && !o.net && o.eng);
    for (const a of allies) a.eng = null;
    if (l && free) say(l, 'CLEAR! REGROUPING ON YOU!', 'CLEAR. FORMING UP.');
  }
}
// is (x, z) cover from the fight at (fx, fz)? hard by something solid on the side facing it
function coverAt(x, z, fx, fz){
  if (navClearance(x, z) > 1.7) return false;
  const dx = fx - x, dz = fz - z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
  for (const k of [0.9, 1.4]) if (!navOpenAt(x + ux * k, z + uz * k, 0)) return true;
  return !!segBlockedTall(x, z, fx, fz, 1.0) && navClearance(x, z) < 1.2;
}
// how long it has had nobody to shoot at, with a fight on; true when that's long enough to go and look for an angle
function dryFor(a, dt){
  a.dry = a.target ? 0 : (a.dry || 0) + dt;
  if (a.dry < MINDS.dry || G.gt < (a.dryAt || 0)) return false;
  a.dryAt = G.gt + 1.5;
  return true;
}
function nearestFoe(a, lp){
  const p = a.group.position;
  let best = null, bd = 1e9;
  for (const e of enemies){ if (!aggroFoe(e, lp)) continue; const q = e.group.position, d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd){ bd = d; best = q; } }
  return best && { x: best.x, z: best.z };
}
function engageSpot(a, ld, dt){
  if (SQ.engage !== 'free' || !SQ.hot || a.role.melee || guest() || DUEL.on){ a.eng = null; return null; }   // (the Jedi already goes in with the blade)
  const E = ENGAGE, p = a.group.position, lp = ld.pos;
  // the hero ran on: off the spot and after them
  if (Math.hypot(p.x - lp.x, p.z - lp.z) > E.snap){ a.eng = null; return null; }
  const s = a.eng;
  if (s){
    s.t -= dt; s.chk -= dt;
    let redo = Math.hypot(s.x - lp.x, s.z - lp.z) > E.leash + 2;   // the hero has moved off from it
    if (!redo && s.chk <= 0){
      s.chk = E.every;
      const f = engageFight(lp);
      if (!f) return s;   // (the fight just went quiet: hold it till the calm says regroup)
      if (Math.hypot(f.x - s.fx, f.z - s.fz) > E.moved || (s.t <= 0 && !shotFrom(s.x, s.z, a.role.range))) redo = true;
    }
    if (dryFor(a, dt)) redo = true;
    if (!redo || !mayMove(a)) return s;   // (clones go by turns: allies/minds.js)
  } else if ((a.engLook = (a.engLook || 0) - dt) > 0) return null;
  a.engLook = 0.4;
  const f = (a.dry > MINDS.dry && nearestFoe(a, lp)) || engageFight(lp);
  if (!f){ a.eng = null; return null; }
  const best = pickEngageSpot(a, lp, f);
  if (!best){ a.eng = null; return null; }
  if (!SQ.engaged){ SQ.engaged = true; say(a, best.cover ? 'TAKING COVER! FLANKING!' : 'SPREADING OUT! FLANK THEM!', best.cover ? 'INTO COVER. FLANKING.' : 'TAKING AN ANGLE.'); }
  a.fire = null;
  a.eng = { x: best.x, z: best.z, cover: best.cover, fx: f.x, fz: f.z, t: E.hold, chk: E.every };
  return a.eng;
}
// the spot itself: round the point on its flank, the best mix of near that point, cover, a shot and room to itself
const _cands = [];
function pickEngageSpot(a, lp, f){
  const E = ENGAGE, R = a.role.range;
  const hx = lp.x - f.x, hz = lp.z - f.z, hl = Math.hypot(hx, hz) || 1;
  // which flank: its formation slot's side (left slots left), the outer two wider
  const si = (a.fSlot != null ? a.fSlot : a.slot) % SQUAD.slots.length, sl = SQUAD.slots[si];
  const side = sl[0] < 0 ? 1 : -1, ang = E.angles[si % E.angles.length] * side;
  const d = clamp(Math.min(hl, R * 0.7), E.dist[0], E.dist[1]);
  const ca = Math.cos(ang), sa = Math.sin(ang), ux = hx / hl, uz = hz / hl;
  const wx = f.x + (ux * ca - uz * sa) * d, wz = f.z + (ux * sa + uz * ca) * d;   // the flank point, `d` off the fight
  _cands.length = 0;
  const q = V3(0, 0, 0);
  for (let r = 0; r <= E.search; r += 1.5){
    const n = r ? 12 : 1;
    for (let k = 0; k < n; k++){
      const an = k / n * Math.PI * 2, x = wx + Math.sin(an) * r, z = wz + Math.cos(an) * r;
      if (!navOpenAt(x, z, 0) || navClearance(x, z) < 0.6) continue;
      const fh = Math.hypot(x - lp.x, z - lp.z), ff = Math.hypot(x - f.x, z - f.z);
      if (ff < 6 || fh < 2 || inAimLine(x, z)) continue;
      q.set(x, 0, z); clampToArena(q, null, null); if (Math.abs(q.x - x) + Math.abs(q.z - z) > 0.01) continue;
      const cover = coverAt(x, z, f.x, f.z);
      let sc = r - (cover ? E.coverBonus : 0) + Math.max(0, fh - E.leash) * 2;
      for (const o of allies) if (o !== a && o.eng && Math.hypot(o.eng.x - x, o.eng.z - z) < 2.2) sc += 8;   // one to a spot
      _cands.push({ x, z, cover, sc });
    }
  }
  if (!_cands.length) return null;
  _cands.sort((x, y) => x.sc - y.sc);
  // a shot from it (the dearest check: only the front runners)
  let best = null;
  const dry = a.dry > MINDS.dry;   // (it has just stood somewhere with nobody to shoot: this time only a spot with a shot will do)
  for (const c of _cands.slice(0, dry ? 60 : 10)){
    const shot = shotFrom(c.x, c.z, R), sc = c.sc + (shot ? 0 : dry ? 99 : E.noShot);
    if (!best || sc < best.sc) best = { ...c, sc };
    if (dry && shot) break;
  }
  return best;
}

/* FIRING POSITION — a following squadmate whose own spot has no shot at the rank and file in range (a crate, a pillar
   in the way) looks round it for a nearby spot that does, close to the leader, and holds it while it's still good */
function firingSpot(a, ld, slot, dt){
  const F = SQUAD.firing, R = a.role.range, f = a.fire;
  if (a.role.melee) return null;
  if (f){
    const e = f.e, lead = Math.hypot(ld.pos.x - f.lx, ld.pos.z - f.lz);
    if ((f.t -= dt) <= 0 || !e || e.dead || !enemies.includes(e) || lead > F.leaderMoved) a.fire = null;
    else if ((f.chk -= dt) <= 0){
      f.chk = 0.5;
      const q = e.group.position;
      if (noShot(f.x, f.z, q.x, q.z) || Math.hypot(q.x - f.x, q.z - f.z) > R) a.fire = null;
    }
    if (a.fire) return a.fire;
  }
  if ((a.fireLook = (a.fireLook || 0) - dt) > 0) return null;
  a.fireLook = F.every;
  if (a.target || shotFrom(slot.x, slot.z, R)) return null;   // a shot already (or one from its spot): stay in formation
  // is there a fight in reach at all? the nearest of the rank and file within range of the leader
  let foe = null, bd = R;
  for (const e of enemies){
    if (e.dead || e.converted || e.state === 'spawn' || !isFodder(e)) continue;
    const d = Math.hypot(e.group.position.x - ld.pos.x, e.group.position.z - ld.pos.z);
    if (d < bd){ bd = d; foe = e; }
  }
  if (!foe) return null;
  let best = null, bs = 1e9;
  for (let r = 1.5; r <= F.search; r += 1.5){
    for (let k = 0; k < 12; k++){
      const an = k / 12 * Math.PI * 2, x = slot.x + Math.sin(an) * r, z = slot.z + Math.cos(an) * r;
      if (Math.hypot(x - ld.pos.x, z - ld.pos.z) > F.leash || Math.hypot(x - ld.pos.x, z - ld.pos.z) < 1.8) continue;
      if (!navOpenAt(x, z, 0) || inAimLine(x, z)) continue;
      const e = shotFrom(x, z, R);
      if (!e) continue;
      let s = r;
      for (const o of allies) if (o !== a && o.fire && Math.hypot(o.fire.x - x, o.fire.z - z) < 1.6) s += 6;   // one to a spot
      if (s < bs){ bs = s; best = { x, z, e }; }
    }
    if (best) break;
  }
  if (!best) return null;
  a.fire = { x: best.x, z: best.z, e: best.e, t: F.hold, chk: 0.5, lx: ld.pos.x, lz: ld.pos.z };
  return a.fire;
}
/* the hero's AIM LINE: the strip of ground ahead of them, along the view, out to SQUAD.aimLine.len. A squadmate's spot
   in it moves sideways out of it (to the side it's already on), so nobody stands in front of your crosshair */
function inAimLine(x, z){
  const pp = playerPos(), fx = Math.sin(G.yaw), fz = Math.cos(G.yaw), rx = x - pp.x, rz = z - pp.z;
  const along = rx * fx + rz * fz;
  return along > 0.5 && along < SQUAD.aimLine.len && Math.abs(-rx * fz + rz * fx) < SQUAD.aimLine.half;
}
function outOfAimLine(w){
  if (!inAimLine(w.x, w.z)) return w;
  const pp = playerPos(), fx = Math.sin(G.yaw), fz = Math.cos(G.yaw), rx = w.x - pp.x, rz = w.z - pp.z;
  const side = -rx * fz + rz * fx, sg = side >= 0 ? 1 : -1, push = SQUAD.aimLine.half + 0.5 - Math.abs(side);
  const x = w.x - fz * sg * push, z = w.z + fx * sg * push;
  if (!navOpenAt(x, z, 0)) return w;   // nowhere to step aside to: stay
  return { ...w, x, z };
}
/* CAMERA LANE — the strip of ground from the lens to the hero. Returns a unit push out of it (sideways, toward the
   nearer edge) for a body standing in it, else null */
const SQUAD_LANE = { half: 1.2, spare: 0.9, push: 4.5 };
function laneOffset(p, pp){
  const cx = camera.position.x, cz = camera.position.z, lx = pp.x - cx, lz = pp.z - cz, len = Math.hypot(lx, lz);
  if (len < 1) return null;
  const ux = lx / len, uz = lz / len, along = (p.x - cx) * ux + (p.z - cz) * uz;
  if (along <= 0 || along > len - SQUAD_LANE.spare) return null;
  const side = (p.x - cx) * -uz + (p.z - cz) * ux;   // + left of the line, - right
  if (Math.abs(side) > SQUAD_LANE.half) return null;
  const sg = side >= 0 ? 1 : -1;
  return { x: -uz * sg, z: ux * sg };
}
// a leader's walking pace (m/s, smoothed) from where they were last frame; a jump (a teleport, a respawn) doesn't count
function pace(v, o, key, at, dt){
  const last = o[key];
  o[key] = { x: at.x, z: at.z };
  if (!last || !(dt > 0)) return;
  const vx = (at.x - last.x) / dt, vz = (at.z - last.z) / dt;
  if (vx * vx + vz * vz > 400){ v.x = v.z = 0; return; }
  const k = 1 - Math.exp(-8 * dt);
  v.x += (vx - v.x) * k; v.z += (vz - v.z) * k;
}
export function updateSquad(dt){
  if (!allies.length){ if (markTag) markTag.visible = false; if (downed.length || G.coopRevive) updateRevive(dt, []); return; }
  const pp = playerPos();
  // the pace of whoever they follow (the hero, the co-op partner), measured: a squadmate in its spot keeps it
  pace(SQ.lv, SQ, 'lp', pp, dt);
  const ptNow = squadLink.partner && squadLink.partner();
  if (ptNow && ptNow.pos) pace(SQ.pv, SQ, 'pp', ptNow.pos, dt); else SQ.pp = null;
  // the formation faces where you look, but not every flick of the aim: only a clear turn (sooner on the move) swings it
  const look = Math.atan2(Math.sin(G.yaw - SQ.fYawT), Math.cos(G.yaw - SQ.fYawT));
  if (Math.abs(look) > (Math.hypot(SQ.lv.x, SQ.lv.z) > 1.5 ? SQUAD.turnMove : SQUAD.turnStill)) SQ.fYawT = G.yaw;
  SQ.fYaw = dampAngle(SQ.fYaw, SQ.fYawT, 2.4, dt);
  allies.forEach((a, i) => { a.slot = i; });
  if (SQ.hero !== G.hero){ SQ.hero = G.hero; SQ.engage = isTrooper() ? savedStance() : 'free'; }   // (the stance is the trooper's: anyone else's squad fights its own way)
  endCall();
  updateDuel(dt);
  if (!guest()){ const pa = padawanNow().a, named = namedDuel(), up = !!pa && allies.includes(pa) && standing(pa);
    updatePadawanDuel(dt, named, up, up ? padawanDuelAlternative(pa, named) : null); }
  updateEngage(dt);
  if ((SQ.slotT -= dt) <= 0){ SQ.slotT = 0.25; assignSlots(); }
  // a wave or objective cleared: everyone up, patched, and the hero's second chance back
  const hostiles = enemies.some(e => !e.dead && !e.t.beast && !e.converted) || G.spawnQueue.length > 0 || !!bossUp();
  if (hostiles) SQ.fighting = true;
  else if (SQ.fighting){ SQ.fighting = false; if (!guest()) refill(); }
  // a hero is down (this one, or the co-op partner): the nearest squadmate standing drops everything and runs to them
  let medic = null, medicTo = null;
  const pt = squadLink.partner && squadLink.partner();
  const downAt = player.downed ? pp : pt && pt.down ? pt.pos : null;
  if (downAt){
    let bd = 1e9;
    for (const a of allies){ if (!standing(a) || a.net || a.held) continue; const d = Math.hypot(a.group.position.x - downAt.x, a.group.position.z - downAt.z); if (d < bd){ bd = d; medic = a; } }
    medicTo = downAt;
  }
  // the hero picked a fight that's theirs: the squad says so, once in a while
  if (G.squadFocus && !G.squadFocus.dead && !isFodder(G.squadFocus) && G.gt - G.squadFocusT < 0.2 && G.gt - SQ.saidYours > 25){
    const lead = allies.find(standing);
    if (lead){ SQ.saidYours = G.gt; say(lead, isTrooper() ? "THAT ONE'S YOURS, SIR!" : "THAT ONE'S YOURS, GENERAL!", 'THAT ONE IS YOURS.'); }
  }
  for (const o of SQ.moves) pulseMarker(o.beacon, dt, G.gt);
  updateMarkTag(dt);
  if (!guest()){
    updateMinds(dt); updateIntercept(dt, pp); updateFocus(dt); updateStations(allies);
    const up = pickUp(dt, a => a.ord.kind === 'follow' && !a.held && !(a.turnT > G.gt) && !(a.dazeT > G.gt) && !(a.mark && !a.mark.dead));   // one of them down: the nearest goes, unasked
    if (up){ up.by.prevOrd = up.by.ord; up.by.ord = { kind: 'revive', who: up.who }; }
  }
  const revivers = [];
  tickSquadReact(dt);
  allies.forEach((a, i) => { if (!a.hb && standing(a)) reactBefore(a, dt); if (a.net) updatePuppet(a, dt); else updateAlly(a, dt, a === medic ? medicTo : null, pp); if (!a.hb && standing(a)) reactAfter(a, i, allies.length); });   // (heads down under artillery, a cheer for the gunship: squad-react.js)
  for (const a of allies) if (standing(a)) revivers.push({ kind: a.ord.kind === 'revive' ? 'medic' : 'ally', pos: a.group.position, hitAt: a.hitAt });
  updateRevive(dt, revivers);
}
/* INTERCEPT (data/allies.js INTERCEPT): a plain melee trooper or a saboteur running at the hero is called out, and the
   nearest free squadmate steps into its path. The rusher turns on it (foeAllyTarget), the squadmate shoots it first and
   shoves it back with a rifle butt when it arrives */
function updateIntercept(dt, pp){
  const I = INTERCEPT;
  for (const a of allies){
    const r = a.rush;
    if (r && (r.dead || r.converted || !enemies.includes(r) || !standing(a) || G.gt > a.rushT || r.icBy !== a)) a.rush = null;
  }
  if (!I.heroes[G.hero] || DUEL.on || player.downed) return;
  for (const a of allies) if (a.rush) rushShove(a);
  if ((SQ.rushT -= dt) > 0) return;
  SQ.rushT = I.every;
  for (const e of enemies){
    if (e.dead || e.converted || e.state !== 'chase' || !I.types[e.type] || !isFodder(e) || (e.icBy && G.gt < e.icT)) continue;
    const q = e.group.position, d = Math.hypot(q.x - pp.x, q.z - pp.z);
    if (d > I.watch || d < I.min || (e.onAlly && !e.icBy)) continue;
    const hx = (q.x - pp.x) / d, hz = (q.z - pp.z) / d, sx = pp.x + hx * Math.min(d - 1.8, I.guard), sz = pp.z + hz * Math.min(d - 1.8, I.guard);
    let best = null, bd = I.reach;
    for (const a of allies){
      if (a.net || a.rush || !standing(a) || a.role.heal || a.ord.kind !== 'follow' || a.turnT > G.gt || a.dazeT > G.gt) continue;
      const ad = Math.hypot(a.group.position.x - sx, a.group.position.z - sz);
      if (ad < bd){ bd = ad; best = a; }
    }
    if (!best) continue;
    best.rush = e; best.rushT = G.gt + I.hold; best.shoveT = Math.max(best.shoveT || 0, G.gt + 0.2);
    e.icBy = best; e.icT = G.gt + I.hold; e.allyCheck = 0;
    if (G.gt - SQ.saidRush > I.sayEvery){ SQ.saidRush = G.gt; say(best, isTrooper() ? 'RUSHER! I\'VE GOT HIM, SIR!' : 'RUSHER! I\'VE GOT HIM!', 'RUSHER. MINE.'); }
  }
}
// the rifle butt: a squadmate close on its rusher knocks it back, a short stagger. Only one still running in or winding
// up a blow (a saboteur with its fuse lit is past shoving: it's shot). A squadmate's shove, not the hero's parry: no
// hitstop, no camera shake
function rushShove(a, e = a.rush){
  if (G.gt < (a.shoveT || 0) || e.hyper || (e.state !== 'chase' && e.state !== 'windup')) return;
  const p = a.group.position, q = e.group.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
  if (d - bodyRadius(e) > INTERCEPT.shove) return;
  a.shoveT = G.gt + INTERCEPT.shoveCd; a.kick = 1;
  e.state = 'stagger'; e.st = INTERCEPT.stagger; e.stumble = 0.28; e.flash = 0.1;   // (it stumbles back off its target: enemies/ai.js stagger)
  const at = V3(q.x - dx / d * 0.4, 1.3 * (e.t.scale || 1), q.z - dz / d * 0.4);
  burst(at, 0xcfd6e0, 8, 5, 3, 0.5);
  S.impact(at, 0.7, e);
  floater(e.group.position, 'SHOVED', '#bfe8ff');
}
// ATTACK TARGET: a gold diamond spins over the foe the squad was ordered onto, while anyone still has it marked
let markTag = null;
function updateMarkTag(dt){
  const m = guest() ? SQ.netMark : allies.map(a => standing(a) && !a.net && markLive(a)).find(Boolean);
  if (!m || m.dead){ if (markTag) markTag.visible = false; return; }
  if (!markTag){ markTag = makeFriendTag(1.5); markTag.material.color.setHex(0xffc46a); scene.add(markTag); }
  const p = m.group.position, sc = m.group.scale.x || 1;
  markTag.visible = true;
  markTag.position.set(p.x, p.y + 2.9 * sc, p.z);
  markTag.rotation.y += dt * 4;
}
// a small health bar over a hurt squadmate's head (only while they're below full health and still standing)
const _barBg = new THREE.PlaneGeometry(1, 0.13), _barFill = new THREE.PlaneGeometry(1, 0.09);
function updateAllyBar(a){
  const frac = clamp(a.hp / a.maxHp, 0, 1), show = standing(a) && frac < 0.999;
  if (!a.bar){
    if (!show) return;
    const bar = new THREE.Group();
    const bg = new THREE.Mesh(_barBg, new THREE.MeshBasicMaterial({ color: 0x0b1018, toneMapped: false, depthTest: false, transparent: true, opacity: 0.85 }));
    const fill = new THREE.Mesh(_barFill, new THREE.MeshBasicMaterial({ color: 0x7bffae, toneMapped: false, depthTest: false, transparent: true }));
    bg.scale.x = 1.0; bg.renderOrder = 996; fill.renderOrder = 997; fill.position.z = 0.001;
    bg.layers.set(TAGS); fill.layers.set(TAGS);   // (no bars over their heads in a scene: game/cutscene.js)
    bar.add(bg, fill); bar.userData.fill = fill; scene.add(bar); a.bar = bar;
  }
  const bar = a.bar; bar.visible = show;
  if (!show) return;
  const p = a.group.position;
  bar.position.set(p.x, p.y + 2.45 * a.t.scale, p.z);
  bar.quaternion.copy(camera.quaternion);
  const f = bar.userData.fill; f.scale.x = Math.max(0.01, frac * 0.96); f.position.x = -(1 - frac * 0.96) * 0.5;
  f.material.color.setHex(frac > 0.5 ? MARKS.ally.hi : frac > 0.25 ? MARKS.ally.mid : MARKS.ally.low);
}
/* the MEDIC specialist (PATCH): out of a hit for a moment, it patches the hero and the squad around it; and a squadmate
   down with no one on the way gets the medic, on its own */
function medicTend(a, dt, pp){
  const R = a.role, p = a.group.position;
  if (G.gt - a.hitAt < R.healDelay) return;
  if (player.hp > 0 && !player.downed && player.hp < maxHp() && Math.hypot(pp.x - p.x, pp.z - p.z) < R.healR){
    player.hp = Math.min(maxHp(), player.hp + R.heal * dt);
    if ((a.healFx = (a.healFx || 0) - dt) <= 0){ a.healFx = 0.6; burst(V3(pp.x, 1.3, pp.z), 0x7bffae, 3, 2, 1.5, 0.5); }
  }
  for (const o of allies) if (o !== a && standing(o) && !o.net && o.hp < o.maxHp && o.group.position.distanceTo(p) < R.healR) o.hp = Math.min(o.maxHp, o.hp + R.heal * dt);
  if (a.ord.kind !== 'revive' && !player.downed){
    const v = allies.find(o => !standing(o) && o.body && !allies.some(r => r.ord.kind === 'revive' && r.ord.who === o));
    if (v){ a.prevOrd = a.ord; a.ord = { kind: 'revive', who: v }; say(a, 'MEDIC ON THE WAY, ' + v.name + '!', 'MEDIC ON THE WAY.'); }
  }
}
/* the next leg of a squadmate's route to its spot w, as a unit direction (or null: no route there). The route is drawn
   again when the spot has moved off its end, every so often as the fight moves, or when it got stuck */
const _dir = { x: 0, z: 0 };
function route(a, w, dt){
  const p = a.group.position;
  let rt = a.rt;
  if (!rt || Math.hypot(rt.gx - w.x, rt.gz - w.z) > 1.5 || (rt.t -= dt) <= 0){
    const pts = navRoute(p.x, p.z, w.x, w.z, 0);
    rt = a.rt = pts ? { pts, i: 0, gx: w.x, gz: w.z, t: 1.2 } : { pts: null, gx: w.x, gz: w.z, t: 0.6 };
  }
  if (!rt.pts) return null;
  // on to the next corner once this one is reached, or once the one after it is in a straight line
  while (rt.i < rt.pts.length - 1){
    const c = rt.pts[rt.i], nx = rt.pts[rt.i + 1];
    if (Math.hypot(c[0] - p.x, c[1] - p.z) < 0.7 || navLineClear(p.x, p.z, nx[0], nx[1], 0)) rt.i++;
    else break;
  }
  const c = rt.pts[rt.i], dx = c[0] - p.x, dz = c[1] - p.z, l = Math.hypot(dx, dz);
  if (l < 0.05) return null;
  _dir.x = dx / l; _dir.z = dz / l;
  return _dir;
}
// the body, this frame: a trooper-model figure's legs and upper body (enemies/gait.js, enemies/upper.js), or a hero-class
// squadmate's whole hero pose (allies/hero-ally.js: c says what it is doing)
function bodyStep(a, g, dt, legs, aim, up, c){
  if (a.hb){ stepHeroAlly(a, dt, c); return; }
  if (a.jet && (a.jetY = jumpStep(a, dt)) > 0){ g.position.y += a.jetY; legs = 'air'; }   // (a Mandalorian's jump: allies/minds.js)
  a.atEase = !aim;   // (nobody to fight: enemies/idle.js)
  updateLegs(a, g, dt, legs); updateUpper(a, g, dt, aim, up);
}
// a scene holds the fight still (game/cutscene.js), with the squad in its shots: whoever is up stands easy through it,
// breathing and glancing about, out of whatever stride or flip the scene stopped them in
export function restSquad(dt){
  if (!(dt > 0)) return;
  for (const a of allies){
    const g = a.group;
    if (!standing(a) || !g.visible) continue;
    a.mv.x = a.mv.z = 0;
    if (a.hb && a.hb.applied){ g.position.y -= a.hb.applied; a.hb.applied = 0; }
    if (a.jetY){ g.position.y -= a.jetY; a.jetY = 0; }
    bodyStep(a, g, dt, a.line ? 'air' : stationLegs(a, dt) || 'ground', null, undefined, { e: null, face: g.rotation.y, still: true });
  }
}
// a hero-class Jedi's FORCE PUSH: the rank and file it throws back (the squad's hit: half XP, no streak)
function heroPushHit(a){
  return (list, Pu) => {
    const p = a.group.position;
    for (const e of list){
      const dx = e.group.position.x - p.x, dz = e.group.position.z - p.z, d = Math.hypot(dx, dz) || 1;
      damageEnemy(e, Pu.dmg * (SQUAD.dmg[diffKey()] || 1) * (a.dmgMul || 1) * rally, V3(dx / d, 0.25, dz / d), Pu.knock, false, false, { ally: true, by: a });
    }
  };
}
// the order walks him to where it wants him, stiffly, eyes front. True while he is on his way
function marchTo(a, to, dt){
  const g = a.group, p = g.position, dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz);
  if (a.up) fallOff(a, dt);   // (off the high position he was on)
  if (d < 0.5 || a.turnStuck > 1.5){ a.mv.x = a.mv.z = 0; a.moving = false; return false; }
  let hx = dx / d, hz = dz / d;
  if (!navLineClear(p.x, p.z, to.x, to.z, 0, 0.6)){ const r = route(a, to, dt); if (r){ hx = r.x; hz = r.z; } }
  const sp = a.role.speed, x = p.x, z = p.z;
  a.moving = true; a.mv.x = hx * sp; a.mv.z = hz * sp;
  g.rotation.z = 0; g.rotation.y = dampAngle(g.rotation.y, Math.atan2(hx, hz), 10, dt);
  p.x += a.mv.x * dt; p.z += a.mv.z * dt; allyRoom(a, x, z, dt);
  p.y = collideSolids(p, 0.7 * a.t.scale, true, SQUAD.stepUp); clampToArena(p, null, null);
  a.turnStuck = Math.hypot(p.x - x, p.z - z) < sp * dt * 0.3 ? (a.turnStuck || 0) + dt : 0;
  bodyStep(a, g, dt, 'ground', null, undefined, { e: null, face: g.rotation.y });
  return true;
}
// for a squadmate in hand: on toward (x, z) at `speed`, round whatever is in the way (`straight`: right through it, out of the
// field). → how far it still has to go
export function handWalk(a, x, z, speed, dt, straight){
  const p = a.group.position, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
  if (d < 0.08) return d;
  const r = !straight && !navLineClear(p.x, p.z, x, z, 0) && route(a, { x, z }, dt) || { x: dx / d, z: dz / d }, v = Math.min(speed, d / Math.max(dt, 1e-3));
  a.mv.x = r.x * v; a.mv.z = r.z * v; p.x += a.mv.x * dt; p.z += a.mv.z * dt; if (!straight) p.y = groundAt(p.x, p.z, p.y + 0.6);
  a.group.rotation.y = dampAngle(a.group.rotation.y, Math.atan2(r.x, r.z), 9, dt);
  return d;
}
// ON THE LONG ROAD they ride, and speeder/mates.js has their feet: what it borrows of the squad's
export const squadRide = { step: null };
const RIDE_HANDS = { shoot: (a, e) => shoot(a, e), cut: (a, e, dt) => meleeAlly(a, e, dt, 0), body: (...w) => bodyStep(...w) };
// Tavi's real terrain traversal is only for its normal following order.
// Body dimensions match its scaled collision footprint, with head clearance.
function taviJumpWorld(a){
  const p=a.group.position, radius=.7*a.t.scale+.07,height=Math.max(1.85,2.35*(a.group.scale.y||1));
  const actors=[...players.filter(h=>h.here&&!h.down).map(h=>({p:h.pos,r:.7,h:2.4})),
    ...allies.filter(o=>o!==a&&standing(o)).map(o=>({p:o.group.position,r:.7*o.t.scale,h:2.35*(o.group.scale.y||1)})),
    ...enemies.filter(e=>!e.dead&&!e.t.beast&&e.group).map(e=>({p:e.group.position,r:.7*(e.t.scale||1),h:2.35*(e.t.scale||1)}))]
    .filter(o=>Math.hypot(p.x-o.p.x,p.z-o.p.z)<TAVI_JUMP.span+5);
  return {solids,pit:shared.pit,closed:new Set((shared.doors||[]).filter(d=>!d.open).map(d=>d.solid)),radius,height,
    halfX:shared.arenaHalf-1,halfZ:shared.arenaHalfZ-1,ground:groundAt,
    landingBlocked:q=>spotInHazard(q.x,q.z,radius)||actors.some(o=>Math.abs(q.y-o.p.y)<1.6&&Math.hypot(q.x-o.p.x,q.z-o.p.z)<radius+o.r+.25),
    bodyBlocked:q=>actors.some(o=>q.y<o.p.y+o.h-.08&&q.y+height>o.p.y+.08&&Math.hypot(q.x-o.p.x,q.z-o.p.z)<radius+o.r)};
}
function clearTaviJump(a){
  a.catchJump=null;a.catchTry=0;a.catchLevel=null;
  if(a.hb?.traverse){a.hb.traverse=null;a.hb.air=a.hb.vy=a.hb.applied=0;a.hb.S.state.grounded=true;}
}
function taviFollow(a,medic){
  return !guest()&&!a.net&&padawan(a)&&a.hb?.hero==='jedi'&&!medic&&!a.held&&!a.hand&&!a.up&&!a.line&&!a.rush&&!markLive(a)&&!a.fall&&!a.dodge
    &&!a.throwAt&&!inFlank(a)&&!DUEL.on&&!a.padawanFlankActive&&!(a.turnT>G.gt)&&!(a.dazeT>G.gt)&&!player.downed&&!player.dead&&!shared.handsFull&&G.mode==='play';
}
function taviLocalFight(a){const e=a.target,p=a.group.position;return !!(e&&!e.dead&&Math.abs(e.group.position.y-p.y)<1.3&&Math.hypot(e.group.position.x-p.x,e.group.position.z-p.z)<a.role.reach+3);}
function taviTryJump(a,w,pp,medic){
  if(!taviFollow(a,medic)||!player.grounded||a.hb.air>0||a.hb.S.state.atkT>0||a.hb.S.state.flip||G.gt<(a.catchTry||0))return false;
  const p=a.group.position;if(Math.abs(pp.y-p.y)<TAVI_JUMP.minRise&&!shared.pit)return false;
  // An opponent actually being fought on Tavi's own floor stays its job.
  if(taviLocalFight(a))return false;
  a.catchTry=G.gt+TAVI_JUMP.retry;
  const plan=planPadawanJump(p,pp,w,taviJumpWorld(a));if(!plan)return false;
  a.catchJump=plan;a.catchLevel=null;a.rt=null;a.mv.x=a.mv.z=0;a.moving=true;
  // The existing hero air animation reads grounded and actual arc velocity;
  // no combat flip is added on top of the world-space jump.
  a.hb.air=a.hb.vy=a.hb.applied=0;a.hb.S.state.flip=null;
  S.leap(p);burst(V3(p.x,p.y+.08,p.z),0xbfe8ff,5,1.2,1.6,.28);
  return true;
}
function taviJumpStep(a,dt){
  const j=a.catchJump,p=a.group.position,g=a.group,H=a.hb;if(!j||!H)return false;
  const was=jumpPoint(j,j.t);if(Math.hypot(p.x-was.x,p.y-was.y,p.z-was.z)>.65){clearTaviJump(a);return false;} // a scripted placement superseded the jump
  const world=taviJumpWorld(a),next=clamp(j.t+(j.reverse?-1:1)*dt/j.duration,0,1);
  let t=next;
  if(!arcClear(j,world,j.t,t)){
    // A moving actor or newly closed door may invalidate an already chosen
    // arc. Return along the safe path rather than pushing through the new wall.
    j.reverse=true;t=Math.max(0,j.t-dt/j.duration);
    if(!arcClear(j,world,j.t,t)){
      t=j.t;
      const to=landingAt(p.x,p.z,p.y-.1,world);
      if(to&&p.y-to.y>.16&&p.y-to.y<=TAVI_JUMP.drop){
        const down={from:{x:p.x,y:p.y,z:p.z},to,lift:0,duration:Math.max(.25,Math.sqrt(2*(p.y-to.y)/27)),t:0};
        if(arcClear(down,world)){a.catchJump=down;return true;}
      }
    }
  }
  const landed=t===1||j.reverse&&t===0,q=jumpPoint(j,t),vx=(q.x-p.x)/Math.max(dt,.001),vz=(q.z-p.z)/Math.max(dt,.001);
  p.set(q.x,q.y,q.z);j.t=t;a.mv.x=vx;a.mv.z=vz;
  const face=Math.atan2(j.to.x-j.from.x,j.to.z-j.from.z)+(j.reverse?Math.PI:0);
  g.rotation.y=dampAngle(g.rotation.y,face,12,dt);
  H.traverse={air:!landed,vy:jumpVy(j,t)*(j.reverse?-1:1)};
  bodyStep(a,g,dt,landed?'ground':'air',null,undefined,{e:null,face:g.rotation.y,still:true,down:!standing(a),traverse:H.traverse});
  if(landed){a.catchJump=null;H.traverse=null;a.mv.x=a.mv.z=0;a.rt=null;a.catchTry=G.gt+(j.reverse?TAVI_JUMP.retry:TAVI_JUMP.cooldown);a.stuckT=0;
    burst(V3(p.x,p.y+.05,p.z),0xb6a590,5,1.2,1.8,.24);S.land(.25);}
  return true;
}
// On a tall surface ignore the old ground-only slot and keep Tavi on a
// safe, same-level formation spot. No effect on flat combat or commands.
function taviLevelSpot(a,w,pp,medic){
  const p=a.group.position;if(!taviFollow(a,medic)||w.chase||!player.grounded||pp.y<.85||Math.abs(pp.y-p.y)>.32)return w;
  const world=taviJumpWorld(a);
  if(!a.catchLevel||G.gt>a.catchLevel.at||Math.hypot(pp.x-a.catchLevel.x,pp.z-a.catchLevel.z)>.45){
    const q=nearbyLanding(pp,w,p,world).find(q=>levelWalk(p,q,world));a.catchLevel={at:G.gt+.25,x:pp.x,z:pp.z,q};
  }
  const q=a.catchLevel.q||p;return {x:q.x,z:q.z,r:.55,padawanPlatform:true};
}
// no marker on them: in a scene played in your hands (game/held.js), inside a ship that is leaving (game/all-aboard.js), or coming over to talk to you (game/run-in.js)
const plain = (a) => !!shared.handsFull || !!a.aboard || a.def.name === shared.meeting;
function updateAlly(a, dt, medic, pp){
  const g = a.group, u = g.userData, p = g.position;
  if (a.hb && a.hb.applied){ p.y -= a.hb.applied; a.hb.applied = 0; }   // (a flip's or hop's height last frame: off again before the squad moves it)
  if (a.jetY){ p.y -= a.jetY; a.jetY = 0; }
  // the hit flash
  if (a.flash > 0){ a.flash -= dt; u.bodyMat.emissive.setHex(0xff4a3a); u.bodyMat.emissiveIntensity = 1.4; }
  else u.bodyMat.emissiveIntensity = 0;
  a.tag.position.set(p.x, p.y + 2.75 * a.t.scale + (standing(a) ? 0 : -1.6), p.z);
  a.tag.rotation.y += dt * 2; a.tag.visible = !plain(a); if (g.userData.friendRing) g.userData.friendRing.visible = !plain(a);   // (nobody wears a marker in a scene: game/held.js)
  a.tag.material.color.setHex(standing(a) ? ALLY_COLOR : ALLY_DOWN);
  updateAllyBar(a);
  updateFriendRing(g, !standing(a));
  if (a.catchJump && taviJumpStep(a,dt)) return;
  if (squadRide.step && squadRide.step(a, dt, RIDE_HANDS)){ if (standing(a) && G.gt - a.hitAt > SQUAD.regenDelay) a.hp = Math.min(a.maxHp, a.hp + SQUAD.regen * dt); return; }
  if (!standing(a)){
    g.rotation.x += (-1.2 - g.rotation.x) * Math.min(1, dt * 7);
    if (a.up) fallOff(a, dt);
    bodyStep(a, g, dt, 'off', null, 'off', { down: true, face: g.rotation.y });
    return;
  }
  if (g.rotation.x !== 0) g.rotation.x += (0 - g.rotation.x) * Math.min(1, dt * 8);
  // TURNED (the Marshal's signal, boss/marshal.js): the order has them. They stand and fire on you, slowly and weakly,
  // till it passes or you get to them (a.turn: { dmg, every }; and in his last order, boss/marshal-order.js: `to` { x, z } the
  // spot it walks them to · `on` whoever they fire on, if not you · `with` true: they are yours again, and the shots are for him)
  if (a.turnT > G.gt && a.turn){
    const T = a.turn, on = T.on || pp;
    if (T.to && marchTo(a, T.to, dt)) return;
    g.rotation.z = T.with ? 0 : Math.sin(G.gt * 3.4 + a.slot) * 0.08;
    bodyStep(a, g, dt, 'off', null, 'off', { still: true, face: Math.atan2(on.x - p.x, on.z - p.z) });
    const dx = on.x - p.x, dz = on.z - p.z;
    g.rotation.y = dampAngle(g.rotation.y, Math.atan2(dx, dz), 6, dt);
    if ((a.turnFire = (a.turnFire ?? 0.6) - dt) <= 0 && !player.dead){
      a.turnFire = T.every * rand(0.85, 1.2);
      if (T.with){ if (!a.role.melee) shoot(a, T.src); return; }
      const from = V3(p.x + Math.sin(g.rotation.y) * 0.5, p.y + 1.4 * a.t.scale, p.z + Math.cos(g.rotation.y) * 0.5);
      a.kick = 1;
      fireBolt(from, V3(on.x - from.x + rand(-0.6, 0.6), on.y + 1.1 - from.y, on.z - from.z + rand(-0.6, 0.6)), 40, T.dmg, false, false, T.src);
    }
    return;
  }
  // dazed (a mission twist's signal got into their heads): they stand where they are and sway till it passes
  if (a.dazeT > G.gt){
    g.rotation.z = Math.sin(G.gt * 2.6 + a.slot) * 0.12;
    bodyStep(a, g, dt, 'off', null, 'off', { still: true, face: g.rotation.y });
    return;
  }
  if (g.rotation.z) g.rotation.z = 0;
  // IN HAND: a piece of the story has them for a moment (game/steps.js, game/last-ship.js): it moves the body (handWalk below) and says how it
  // stands, and the squad only draws it. Nothing hurts them meanwhile
  if (a.hand){ a.mv.x = a.mv.z = 0; a.eng = a.target = null; const c = a.hand(a, dt) || {}; bodyStep(a, g, dt, 'ground', c.aim || null, undefined, { e: null, face: g.rotation.y, still: true, ...c }); return; }
  // recover out of the fight
  if (G.gt - a.hitAt > SQUAD.regenDelay) a.hp = Math.min(a.maxHp, a.hp + SQUAD.regen * dt);
  if (a.role.heal) medicTend(a, dt, pp);   // the ARC trooper's MEDIC patches whoever is near

  // MOVE — toward its spot (or the downed hero), straight when the way is open, round cover when it isn't
  // GET THEM UP: done when they're up (or gone), then back to what it was doing
  if (a.ord.kind === 'revive' && (standing(a.ord.who) || !allies.includes(a.ord.who))){ a.ord = a.prevOrd && a.prevOrd.kind !== 'revive' ? a.prevOrd : FOLLOW; a.prevOrd = null; }
  if (a.ord.kind !== 'follow' || medic) a.eng = null;   // (FREE ENGAGE is ON ME's: any other order, or a hero down, ends it)
  // ON A POSITION, or on a line up to one or down off it (allies/stations.js): his feet are its
  if (a.ord.kind === 'post' && stationDone(a, dt, leader(a).pos)) a.ord = a.ord.partner ? FOLLOW_PARTNER : FOLLOW;
  const st = a.ord.kind === 'post' || a.up ? stationStep(a, dt, !!medic, medic || (a.ord.kind === 'revive' ? a.ord.who.group.position : pp)) : null;
  if (st){
    a.mv.x = a.mv.z = 0; a.moving = a.runFace = false; a.rt = null;
    if (st === 'line'){ bodyStep(a, g, dt, 'air', null, undefined, { e: null, face: g.rotation.y, still: true }); return; }
    fightOn(a, dt, medic, 0); return;
  }
  let w = wantSpot(a, medic, dt);
  if (!medic && !w.chase && a.ord.kind !== 'revive' && w.r < 99) w = outOfAimLine(w);   // never stand in front of your crosshair
  if (DUEL.on && !medic && a.ord.kind !== 'revive' && !w.run && !w.flank) w = outOfDuel(w);           // ...nor between you and the boss
  const wf = !medic && a.ord.kind !== 'revive' ? wayFoe(a) : null, wq = wf && wf.group.position;   // ...nor, the Padawan, between you and whoever you're fighting
  if (wq && w.r < 99) w = waySpot(PADAWAN_DUEL.way, w, p, pp, wq, v => navOpenAt(v.x, v.z, 0));
  if (taviTryJump(a,w,pp,medic)){taviJumpStep(a,dt);return;}
  w=taviLevelSpot(a,w,pp,medic);
  let dx = w.x - p.x, dz = w.z - p.z;
  const dist = Math.hypot(dx, dz);
  if (a.moving && !medic) mayJump(a, dist);
  const far = Math.hypot(pp.x - p.x, pp.z - p.z);
  if (far > 60 && a.ord.kind === 'follow' && !a.ord.partner){   // left far behind (a long climb, a jetpack flight): catch up out of sight
    const s = findClearSpawn(pp.x - Math.sin(G.yaw) * 4, pp.z - Math.cos(G.yaw) * 4, 0.9);
    p.set(s.x, 0, s.z); a.mv.x = a.mv.z = 0;
  }
  let wantX = 0, wantZ = 0;
  const lv = w.form, lsp = lv ? Math.hypot(lv.x, lv.z) : 0;
  // IN FORMATION: keep the leader's own pace and close on the spot as you go, easing in as it nears (no stop-start
  // accordion while you walk; standing, a loose spot is close enough). Off on anything else: out to the spot and stop
  const settle = lv ? (lsp > 0.8 ? 0.25 : w.r * 0.5) : a.moving ? w.r * 0.5 : w.r;
  if (dist > settle){
    a.moving = true;
    let hx = dx / dist, hz = dz / dist, routed = false;
    if (!w.padawanPlatform && !navLineClear(p.x, p.z, w.x, w.z, 0, 0.6)){
      // the way is blocked: a route round whatever is in it (enemies/nav.js navRoute), kept a moment and redrawn as the
      // spot moves; the foes' flow field to the hero if there's none (it already leads to you)
      const r = route(a, w, dt);
      if (r){ hx = r.x; hz = r.z; routed = true; }
      else if ((a.ord.kind === 'follow' && !w.chase) || medic){ navSteer(p.x, p.z, w.x, w.z, 0, steer); hx = steer.x; hz = steer.z; routed = true; }
      else {
        if ((a.sideT -= dt) <= 0){ a.sideT = 1.2; a.side = navClearance(p.x - hz * 1.6, p.z + hx * 1.6) >= navClearance(p.x + hz * 1.6, p.z - hx * 1.6) ? 1 : -1; }
        const ox = hx, oz = hz; hx = ox * 0.4 - oz * a.side; hz = oz * 0.4 + ox * a.side; const l = Math.hypot(hx, hz); hx /= l; hz /= l;
      }
    } else a.rt = null;
    const base = a.role.speed;
    if (lv && !medic){
      // as fast as the leader goes (and a little over, to close up), faster still the further back it has fallen
      const top = Math.min(base * SQUAD.paceMax, Math.max(base, lsp * SQUAD.pace) * (1 + clamp((dist - 3) / 10, 0, SQUAD.catchUp)));
      if (routed || dist > 6){ wantX = hx * top; wantZ = hz * top; }
      else {
        const close = Math.min(top, dist * 2.2);
        wantX = lv.x + hx * close; wantZ = lv.z + hz * close;
        const l = Math.hypot(wantX, wantZ); if (l > top){ wantX *= top / l; wantZ *= top / l; }
      }
    } else {
      const sp = base * (w.run ? (dist < 0.8 ? 0.6 : w.run) : dist > 14 || medic ? 1.3 : dist < 3 ? 0.6 : 1) * (a.kneelOne > 0.3 ? 0 : 1);   // (off his knee first)
      wantX = hx * sp; wantZ = hz * sp;
    }
  } else { a.moving = false; a.rt = null; if (lv && lsp > 0.8){ wantX = lv.x; wantZ = lv.z; } }
  // eyes on a foe while it moves: a sidestep or a backpedal is slower than a run (no skating backwards at full tilt).
  // A long way to go turns it round to run there instead (a.runFace), and it shoots again once it's back on its feet
  a.runFace = false;
  const wl = Math.hypot(wantX, wantZ);
  if (a.target && !a.role.melee && wl > 1 && !medic){
    const tq = a.target.group.position, tl = Math.hypot(tq.x - p.x, tq.z - p.z) || 1;
    const cos = (wantX * (tq.x - p.x) + wantZ * (tq.z - p.z)) / (wl * tl);   // the way it's going, against the way to its foe
    if ((dist > SQUAD.backpedal.runAfter && cos < 0.2) || (w.run && cos < 0.5)) a.runFace = true;
    else { const k = cos >= 0.5 ? 1 : cos >= -0.2 ? SQUAD.backpedal.side : SQUAD.backpedal.back; wantX *= k; wantZ *= k; }
  }
  // keep out of each other's and the hero's way
  for (const o of allies){
    if (o === a) continue;
    const ox = p.x - o.group.position.x, oz = p.z - o.group.position.z, d2 = ox*ox + oz*oz;
    if (d2 < 2.2 && d2 > 1e-4){ const k = 2.4 / Math.sqrt(d2); wantX += ox * k; wantZ += oz * k; }
  }
  if (!medic){ const ox = p.x - pp.x, oz = p.z - pp.z, d2 = ox*ox + oz*oz; if (d2 < 2.6 && d2 > 1e-4){ const k = 3 / Math.sqrt(d2); wantX += ox * k; wantZ += oz * k; } }
  // ...and out of the camera's line to the hero: a squadmate standing in it steps to the side it is already nearer
  // (it still fades while it does: world/charfade.js)
  if (!medic && a.ord.kind !== 'revive'){
    const lane = laneOffset(p, pp);
    // The ordinary shared flank planner may have to go across the *back* of
    // the master to the only open side. The old camera shove insists on the
    // nearest side and can exactly cancel that escape. Respect the validated
    // moving route; physical separation and the idle camera shove still apply.
    const escaping = lane && a.padawanFlankActive && a.moving && wantX * lane.x + wantZ * lane.z < 0;
    if (lane && !escaping){ wantX += lane.x * SQUAD_LANE.push; wantZ += lane.z * SQUAD_LANE.push; }
  }
  // ...and out of a boss duel's lane (the way between you and it, and the room round it): it walks off the duel's ground
  if (DUEL.on && !medic && a.ord.kind !== 'revive' && !w.flank){ const q = duelPush(p.x, p.z, 0); if (q){ wantX += q.x * DUEL_RING.push; wantZ += q.z * DUEL_RING.push; } }
  let ac = 16 * dt;
  if (wq){ const v = { x: wantX, z: wantZ }; if (wayStep(PADAWAN_DUEL.way, v, p, pp, wq, a.mv)){ wantX = v.x; wantZ = v.z; ac = PADAWAN_DUEL.way.brake * dt; } }
  a.mv.x += clamp(wantX - a.mv.x, -ac, ac); a.mv.z += clamp(wantZ - a.mv.z, -ac, ac);
  const wasX = p.x, wasZ = p.z;
  p.x += a.mv.x * dt; p.z += a.mv.z * dt; allyRoom(a, wasX, wasZ, dt);   // (never through anybody: allies/room.js)
  const ledgeGuard=taviFollow(a,medic)&&!taviLocalFight(a)&&player.grounded&&(p.y>pp.y+TAVI_JUMP.minRise||!!shared.pit);
  if((w.padawanPlatform&&!levelWalk({x:wasX,z:wasZ,y:p.y},p,taviJumpWorld(a)))||(ledgeGuard&&!supportedStep({x:wasX,z:wasZ,y:p.y},p,taviJumpWorld(a)))){p.x=wasX;p.z=wasZ;a.mv.x=a.mv.z=0;a.catchLevel=null;}
  p.y = collideSolids(p, 0.7 * a.t.scale, true, SQUAD.stepUp);   // (a crate the nav grid walks over is one they can step onto)
  clampToArena(p, null, null);
  // pinned (a corner, a crowd): sidestep for a moment
  if (a.moving){
    a.stuckT += dt;
    if (a.stuckT > 0.6){
      if (Math.hypot(p.x - a.lastX, p.z - a.lastZ) < 0.5){ a.rt = null; a.side = -a.side; a.sideT = 1.2; a.mv.x += -dz / (dist || 1) * a.side * 4; a.mv.z += dx / (dist || 1) * a.side * 4; }
      a.stuckT = 0; a.lastX = p.x; a.lastZ = p.z;
    }
  }

  fightOn(a, dt, medic, dist);
}
// the rest of his frame, wherever his feet are: his grenade, who he shoots at, which way he faces, and the pose. dist: how far he still has to go
function fightOn(a, dt, medic, dist){
  const g = a.group, p = g.position;
  a.inCover = (a.ord.kind === 'cover' && a.ord.found && dist < 1.3) || (!!a.eng && a.eng.cover && dist < 1.3) || (!!a.fall && a.fall.cover && dist < 1.3);
  // GRENADE: the wind-up, then the lob (enemies/grenades.js, friendly: it hurts foes only)
  if (a.throwAt && (a.throwT -= dt) <= 0){
    const sc = a.t.scale, from = V3(p.x + Math.sin(g.rotation.y) * 0.4, p.y + 1.7 * sc, p.z + Math.cos(g.rotation.y) * 0.4);
    throwGrenade({ t: a.throwKit || COMMAND.grenade }, from, a.throwAt, true).byAlly = a;   // (his, not the hero's: it never kills a man on his knees, nor is that a dark deed of yours)
    if (squadLink.lob) squadLink.lob(from, a.throwAt);
    a.throwAt = a.throwKit = null;
  } else if (!a.throwAt && !medic && a.target && a.ord.kind !== 'revive'){
    const at = tossAt(a);   // a pack of them standing together: one of the squad's own (allies/minds.js)
    if (at){ a.throwAt = at; a.throwKit = MINDS.toss.kit; a.throwT = 0.35; a.kick = 1; }
  }
  // SHOOT — the rank and file only (data/allies.js FODDER); never while getting the hero up
  coverTheRun(a);
  if (padawan(a) && !inFlank(a) && a.target && (!livePadawanOpponent(a.target) || (!enemies.includes(a.target) && a.target !== shared.boss))) a.seekT = 0;
  if ((a.seekT -= dt) <= 0){ a.seekT = rand(0.3, 0.5); a.target = medic ? null : pickTarget(a); }
  const e = a.target && !a.target.dead && (a.target === shared.boss ? shared.boss.hp > 0 : enemies.includes(a.target)) ? a.target : (a.target = null);
  const sp2 = Math.hypot(a.mv.x, a.mv.z), on = onPost(a), legs = stationLegs(a, dt) || (sp2 < 3.2 ? 'walk' : 'ground');
  riseTo(a, e, dt);
  const face = a.throwAt ? Math.atan2(a.throwAt.x - p.x, a.throwAt.z - p.z) : a.runFace && sp2 > 0.6 ? Math.atan2(a.mv.x, a.mv.z) : e ? Math.atan2(e.group.position.x - p.x, e.group.position.z - p.z)
             : sp2 > 0.6 ? Math.atan2(a.mv.x, a.mv.z) : a.eng ? Math.atan2(a.eng.fx - p.x, a.eng.fz - p.z) : on ? a.ord.p.face : a.ord.kind !== 'follow' ? g.rotation.y
             : DUEL.on ? Math.atan2(p.x - DUEL.cx, p.z - DUEL.cz) : SQ.fYaw;   // (on the duel's ring: eyes out, watching for troops)
  const dy = Math.atan2(Math.sin(face - g.rotation.y), Math.cos(face - g.rotation.y));
  g.rotation.y += clamp(dy, -9 * dt, 9 * dt);
  const hc = a.hb ? { e, face, fodder: isFodder, push: heroPushHit(a) } : null;
  if (e && !isFodder(e) && e !== a.mark && a.role.melee && !inFlank(a)) drawBig(a, e);
  if (a.role.melee){ meleeAlly(a, e, dt, dy); bodyStep(a, g, dt, sp2 < 3.2 ? 'walk' : 'ground', e ? e.group.position : null, undefined, hc); return; }
  if (a.role.noFire){ bodyStep(a, g, dt, sp2 < 3.2 ? 'walk' : 'ground', e ? e.group.position : null, undefined, hc); return; }   // (the foundling as a SPOTTER: eyes on, no shots: allies/apprentice.js)
  // a blade within arm's reach of a rifle: the butt of it (the ARC trooper's rushers have their own: updateIntercept)
  if (!a.rush && !a.up && G.gt >= (a.shoveT || 0)){ const n = tooClose(a); if (n && isFodder(n) && !n.t.bomber) rushShove(a, n); }
  if (flameStep(a, dt, (SQUAD.dmg[diffKey()] || 1) * (player.up.squadDmg || 1) * (a.dmgMul || 1) * rally)){ bodyStep(a, g, dt, legs, e ? e.group.position : null, undefined, hc); return; }
  if (a.burstLeft > 0 && e && (a.burstT -= dt) <= 0){ a.burstLeft--; a.burstT = a.role.burstGap; shoot(a, e); }
  if ((a.fireT -= dt) <= 0 && e && Math.abs(dy) < 0.3){
    a.fireT = rand(a.role.every[0], a.role.every[1]) * paceOf(a) * (a.fireMul || 1) * (a.inCover && !a.eng ? COMMAND.coverFire : 1) * (G.suppress && G.suppress.until > G.gt ? TROOPER.command.suppress.fire : a.boundFor ? TROOPER.bound.fire : 1) * (a.bat === 'with' && batOn('with') ? BATTALION.with.fire : 1);
    shoot(a, e);
    a.burstLeft = a.role.burst - 1; a.burstT = a.role.burstGap;
  }
  bodyStep(a, g, dt, legs, e ? e.group.position : null, undefined, hc);   // rifle and eyes on its mark (enemies/upper.js)
}

/* ============================================================
   CO-OP — the host sends the squad (squadSnap, about 10 times a second: net/squad.js); the guest's browser keeps a puppet
   for each squadmate (a.net) that follows it, with the order, the formation, the grenade's cooldown, the mark and the
   MOVE THERE beacons, so its HUD, its wheel and its tap of H read just as the host's do
   ============================================================ */
const r2 = (n) => Math.round(n * 100) / 100;
// a story's guest fighters (a chapter's `guests`: not on any roster) go over the wire by name, and each screen knows the
// chapter's guests by name (game/flow.js, game/mission.js note them as the chapter starts, on the host and the guest alike)
const GUESTS = new Map();
const guestDef = (n) => GUESTS.get(n) || RECRUIT_DEFS.find(d => d.name === n);
export function noteGuests(defs){ for (const d of defs || []) if (d && d.name) GUESTS.set(d.name, d); }
const rosterIdx = (a) => { const i = heroKey(SQUAD.roster).indexOf(a.def); return i >= 0 ? i : a.def.bsId ? 'hero:' + a.def.bsId : guestDef(a.def.name) ? a.def.name : i; };   // (bsId: a battle setup's hero-class ally, data/hero-allies.js)
export function squadSnap(nidOf){
  const mk = allies.map(a => standing(a) && markLive(a)).find(Boolean);
  return { h: G.hero, f: SQ.formation, e: SQ.engage, g: Math.round(grenadeLeft() * 10) / 10, mk: mk ? nidOf(mk) : null,
    b: [...SQ.moves].map(o => [r2(o.at.x), r2(o.at.z), o.n]),
    l: allies.map(a => {
      const g = a.group;
      return [rosterIdx(a), r2(g.position.x), r2(g.position.y), r2(g.position.z), r2(g.rotation.y),
        r2(standing(a) ? a.hp / a.maxHp : a.body ? Math.min(1, a.body.prog / a.body.need) : 0), orderCode(a), a.ord.partner ? 1 : 0,
        a.target ? nidOf(a.target) : null, (a.hb ? a.hb.fireT > 0 : a.kick) ? 1 : 0, a.spec ? SPECIALISTS.indexOf(a.spec) : 0, engageCode(a), heroAllyWire(a), wire(a), a.did || 0];   // (heroAllyWire: a hero-class squadmate's move and presentation, allies/hero-ally.js · wire: the position he's on, allies/stations.js)
    }) };
}
const netBeacons = [];
export function syncNetSquad(m, foeOf){
  const rows = m.l || [];
  while (allies.length > rows.length){ const a = allies.pop(); removeAlly(a); }
  rows.forEach((r, i) => {
    let a = allies[i];
    const roster = SQUAD.roster[m.h] || SQUAD.roster.jedi, def = (typeof r[0] === 'string' && (r[0].startsWith('hero:') ? heroAllyDef(r[0].slice(5)) : guestDef(r[0]))) || roster[r[0]] || roster[i % roster.length];   // (the host's hero's squad, or a story's guest by name)
    if (a && (a.def !== def || !a.net || def.door && a.kit !== kitKey())){ removeAlly(a); allies.splice(i, 1); a = null; }   // (one this screen called in itself before it knew it was a guest: the host's puppet takes its place)
    if (!a){
      a = addSquadmateNet(def, r);
      allies.splice(i, 0, a); allies.length = Math.min(allies.length, rows.length);
    }
    a.want.set(r[1], r[2], r[3]); a.wantYaw = r[4];
    a.netHp = r[5]; a.netKind = r[6]; a.netPartner = !!r[7];
    a.state = r[6] === 'down' ? 'down' : 'move';
    a.target = r[8] != null ? foeOf(r[8]) : null;
    if (r[9]) a.kick = 1;
    a.spec = r[10] > 0 && SPECIALISTS[r[10]] || null;
    a.netAct = r[12] || null;
    unwire(a, r[13]);
    a.did = r[14] || null;   // (its flame, its jump: allies/minds.js)
    a.netEng = r[11] || 0;   // (FREE ENGAGE: off on its own spot, in cover or not)   // (the host's squad specialist: its tag in the squad panel)
  });
  SQ.formation = m.f || 'wide'; SQ.netGren = m.g || 0; SQ.netEngage = m.e || null;
  SQ.netMark = m.mk != null ? foeOf(m.mk) : null;
  // the MOVE THERE beacons
  const b = m.b || [];
  while (netBeacons.length > b.length) removeMarker(netBeacons.pop().mk);
  b.forEach((p, i) => {
    const nb = netBeacons[i];
    if (nb && nb.x === p[0] && nb.z === p[1]) return;
    if (nb) removeMarker(nb.mk);
    netBeacons[i] = { x: p[0], z: p[1], mk: makeBeacon(p[0], p[1], 0, heroKey(MISSION_COLOR), p[2] > 1 ? 1.4 : 0.8) };
  });
}
function addSquadmateNet(def, r){
  meetAlly(def.name);   // the guest's codex too (game/codex.js)
  const role = SQUAD.roles[def.role];
  const t = inKit({ model: def.model, color: def.color, eye: def.eye, cloth: def.cloth, scale: def.scale || 1, ranged: !role.melee, weapon: def.weapon, look: def.look, door: def.door });   // (look: a named saber look, enemies/saberist.js)
  const hs = def.hero ? buildHeroAlly(def) : null;   // (a hero-class squadmate: allies/hero-ally.js)
  const g = hs ? hs.group : buildEnemyMesh(t, def.variant != null ? { variant: def.variant } : undefined);
  g.position.set(r[1], r[2], r[3]); g.rotation.y = r[4];
  scene.add(g);
  const tag = makeFriendTag(1); scene.add(tag);
  addFriendRing(g);
  const a = { net: true, def, name: def.name, role, t, kit: kitKey(), group: g, tag, hp: role.hp, maxHp: role.hp, state: 'move', slot: 0, ord: FOLLOW, mark: null, way: 'line',
    want: V3(r[1], r[2], r[3]), wantYaw: r[4], netHp: 1, netKind: 'follow', mv: { x: 0, z: 0 }, target: null, flash: 0, body: null };
  if (hs) attachHeroAlly(a, hs, null);   // (the host lands its cuts)
  return a;
}
// the host stopped sending (the fight ended, or they left): the puppets go
export function dropNetSquad(){
  for (let i = allies.length - 1; i >= 0; i--) if (allies[i].net){ removeAlly(allies[i]); allies.splice(i, 1); }
  while (netBeacons.length) removeMarker(netBeacons.pop().mk);
  SQ.netGren = null; SQ.netMark = null; SQ.netEngage = null;
}
function updatePuppet(a, dt){
  const g = a.group, p = g.position, k = 1 - Math.exp(-12 * dt);
  p.x += (a.want.x - p.x) * k; p.y += (a.want.y - p.y) * k; p.z += (a.want.z - p.z) * k;
  g.rotation.y += Math.atan2(Math.sin(a.wantYaw - g.rotation.y), Math.cos(a.wantYaw - g.rotation.y)) * k;
  a.hp = a.netHp * a.maxHp;
  a.tag.position.set(p.x, p.y + 2.75 * a.t.scale + (standing(a) ? 0 : -1.6), p.z);
  a.tag.rotation.y += dt * 2; a.tag.visible = !plain(a); if (g.userData.friendRing) g.userData.friendRing.visible = !plain(a);
  a.tag.material.color.setHex(standing(a) ? ALLY_COLOR : ALLY_DOWN);
  updateAllyBar(a);
  updateFriendRing(g, !standing(a));
  puppetLine(a);
  if (!standing(a)){
    g.rotation.x += (-1.2 - g.rotation.x) * Math.min(1, dt * 7);
    if (a.hb) stepHeroPuppet(a, dt, a.netAct, true);
    else { updateLegs(a, g, dt, 'off'); updateUpper(a, g, dt, null, 'off'); }
    return;
  }
  if (g.rotation.x !== 0) g.rotation.x += (0 - g.rotation.x) * Math.min(1, dt * 8);
  if (a.hb){ stepHeroPuppet(a, dt, a.netAct, false); return; }   // (a hero-class squadmate: the host's moves, played on its own stand-in)
  const jet = playMove(a, a.did, dt);
  updateLegs(a, g, dt, a.netLine || jet ? 'air' : stationLegs(a, dt) || 'ground');
  const e = a.target && !a.target.dead ? a.target : null;
  a.atEase = !e;
  updateUpper(a, g, dt, e ? e.group.position : null);
}

/* ============================================================
   THE HUD — the squad strip (bottom left) and the hero's revive prompt
   ============================================================ */
let hud = null, downEl = null;
function buildHud(){
  hud = document.createElement('div'); hud.id = 'squadhud';
  downEl = document.createElement('div'); downEl.id = 'downed';
  downEl.innerHTML = '<div class="dn-t">YOU ARE DOWN</div><div class="dn-s"></div><div class="dn-bar"><i></i></div>';
  const root = document.getElementById('hud') || document.body;
  root.appendChild(hud); root.appendChild(downEl);
}
let lastKey = '';
export function updateSquadHud(){
  if (!hud) buildHud();
  const bat = G.mode === 'play' && batHere(), show = G.mode === 'play' && (allies.length > 0 || bat);
  hud.style.display = show ? '' : 'none';
  const d = heroDownState();
  downEl.style.display = d && G.mode === 'play' ? '' : 'none';
  if (d){
    downEl.querySelector('.dn-s').textContent = d.by ? 'GETTING YOU UP…' : d.out ? 'A TEAMMATE CAN GET YOU UP · OR YOU RISE WHEN THIS FIGHT IS OVER' : (G.coopRevive ? 'A TEAMMATE CAN GET YOU UP · ' : squadStanding() ? 'YOUR SQUAD IS COMING · ' : 'NO ONE IS COMING · ') + d.left.toFixed(1) + 'S';
    downEl.querySelector('.dn-t').textContent = d.out ? 'YOU ARE OUT' : 'YOU ARE DOWN';
    downEl.querySelector('i').style.width = (d.prog * 100).toFixed(1) + '%';
  }
  if (!show) return;
  const gl = grenadeLeft();
  const cp = isTrooper() ? Math.floor(commandPoints()) : -1, pcall = G.hero === 'jedi' && padawanNow().a && !guest() ? Math.ceil(callLeft()) : null;   // (pcall: the Jedi's one call, or null with no Padawan)
  const key = allies.map(a => a.name + orderLabel(a)).join() + SQ.formation + squadStance() + G.reviveLeft + Math.ceil(gl) + cp + pcall + (bat ? 1 : 0) + batNow() + inputKeys('MMB T H');
  if (key !== lastKey){
    lastKey = key;
    hud.innerHTML = '<div class="sq-head"><span>' + (allies.length ? 'SQUAD' : 'YOUR MEN') + (bat && batNow() ? ' · ' + BATTALION_WORDS[batNow()].on : '') + (!isTrooper() ? '' : squadStance() === 'free' ? ' · FREE ENGAGE' : ' · FOLLOW ME') + (SQ.formation === 'wide' ? '' : ' · STACKED') + '</span>' + (isTrooper() ? '<span class="sq-ord">ORDERS <kbd>' + inputKeys('MMB') + '</kbd></span>' : pcall == null ? '' : '<span class="sq-ord">' + (pcall > 0 ? 'FLANK ' + pcall + 'S' : 'FLANK <kbd>' + inputKeys(pad.active ? 'H' : 'T') + '</kbd>') + '</span>') + '</div>' +
      (cp >= 0 ? '<div class="sq-cp"><span>CP ' + cp + '</span><span class="sq-cpbar"><i style="width:' + cp + '%"></i></span><span class="sq-ord">CALL <kbd>' + inputKeys('T') + '</kbd></span></div>' : '') +
      (bat ? '<div class="sq-ord sq-bat"><span><kbd>' + inputKeys('H') + '</kbd>WITH ME</span><span><kbd>HOLD ' + inputKeys('H') + '</kbd>HOLD THE LINE</span></div>' : '') +
      allies.map(a => '<div class="sq-row"><span class="sq-n">' + (allyTag(a) ? '<b class="sq-tag">' + allyTag(a) + '</b>' : '') + a.name + '</span><span class="sq-o">' + orderLabel(a) + '</span><span class="sq-bar"><i></i></span></div>').join('') +
      (!isTrooper() ? '' : '<div class="sq-gr' + (gl > 0 ? '' : ' ready') + '">GRENADE ' + (gl > 0 ? Math.ceil(gl) + 'S' : 'READY') + '</div>') +
      (!allies.length ? '' : '<div class="sq-rev">' + (G.reviveLeft > 0 ? 'THEY CAN GET YOU UP ×' + G.reviveLeft : 'NO SECOND CHANCE LEFT THIS WAVE') + '</div>');
  }
  const rows = hud.querySelectorAll('.sq-row');
  allies.forEach((a, i) => {
    const r = rows[i]; if (!r) return;
    r.classList.toggle('down', !standing(a));
    r.querySelector('i').style.width = (a.net ? a.netHp * 100 : standing(a) ? clamp(a.hp / a.maxHp, 0, 1) * 100 : (a.body ? Math.min(1, a.body.prog / a.body.need) * 100 : 0)).toFixed(1) + '%';
  });
}

// the hero can only go down (rather than fall) with someone standing to come for them (game/revive.js)
// (an `aide`, a story's guest in a mission built for you alone, fights beside you, but neither gives you that second chance
// nor holds a zone in your place: squadIn above)
addHeroReviver(() => allies.some(a => standing(a) && !a.def.aide));
// THE SQUAD HOLDS BACK while the hero goes in quietly (the infiltrate objective: game/infiltrate.js), and follows again
// after. No order is given (no points spent, no banner): they just wait where they stand
export function squadHoldBack(on){
  for (const a of allies){
    if (a.net) continue;
    if (on){ a.ord = { kind: 'hold', at: V3(a.group.position.x, 0, a.group.position.z), back: true }; a.prevOrd = null; a.mark = null; }
    else if (a.ord && a.ord.back){ a.ord = FOLLOW; a.prevOrd = null; }
  }
}

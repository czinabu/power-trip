// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUB: walk its wings (data/hub.js), tap F at a station to open it (ui/hub-ui.js), walk through a great door and the
// wing beyond loads in its place. No foes, no waves, no run: it is where every run starts and where it comes back to.
// Each hero has a hub of their own (data/hub.js HERO_HUB): the Jedi the hidden temple on Tython, the ARC trooper the
// clone citadel on Kamino. G.hubId is the one you're in, G.hubWing the wing of it.
//
// CO-OP: the hub is the party's lobby, and it is the HOST's hero's hub for everyone (hubIdFor). Everyone in the room can be in it, each in whichever wing they like (you see
// the others in the wing you share: player/players.js worldKey). When the HOST launches a mode, every guest standing in
// the temple follows them into it (net/foes.js tells the guests the host's run is on); when the host comes back to the
// temple, the guests who came along come back with them ('hubcall').

import { shared, G, player } from '../state.js';
import { CFG } from '../data/config.js';
import { ZONES, ZONE_PREFIX } from '../data/zones.js';
import { BY_SHIP, landing } from './go-home.js';
import { HUB, HUBS, hubOf, homeOf, doorSide, SIDE_OUT } from '../data/hub.js';
import { LINK_ARENA, FULL_LINK_ARENA, linkedWing, linkedHub, hubPoint, hubLocal, hubHalf, linkedRoomAt } from '../data/temple-link.js';
import { setLinkedRoom, updateLinkedRooms, linkedStreamReady, requestLinkedStream, cancelLinkedStream } from '../world/arenas/temple-link.js';
import { normalizeHubSpot } from './hub-save.js';
import { startLevel } from './flow.js';
import { carryStoryKit } from './carry.js';
import { playerPos, fwd } from '../player/helpers.js';
import { players } from '../player/players.js';
import { findClearSpawn, groundAt, spotBlocked } from '../world/collision.js';
import { loadInto } from '../ui/loading.js';
import { showBanner } from '../ui/banners.js';
import { pad, inputKeys } from '../engine/gamepad.js';
import { net, on, send, connected } from '../net/session.js';
import { coopRun } from '../net/run.js';
import { onRunChange } from '../net/foes.js';
import { missionTitle } from './mission.js';
import { S } from '../audio/sfx.js';
import { hostHero, partnerSix } from '../net/partner.js';
import { setHubInteract, INTERACT_KEY } from './interact.js';
import { stepTempleFolk } from '../world/arenas/tython-folk.js';
import { inHand } from './in-hand.js';
import { welcomeArrive, updateWelcome } from './hub-welcome.js';
import { SHIP_WING, shipOf } from '../data/hero-ships.js';
import { partnerWorlds, partnerPuppet } from '../net/partner.js';
import { worldFor } from '../data/temple-network.js';
import { camera } from '../engine/renderer.js';
import { growthStale } from './hub-growth.js';
import { stepGrowthStream } from '../world/arenas/growth-kit.js';

let arrivedAt = 0, near = null, shownKey = '', moving = false, followT = 0, staleT = 2, pendingTravel=null;
const prompt = () => document.getElementById('hubp');
// the hub to be in: your own hero's, or in a party the host's (a guest who hasn't heard the host's hero yet uses their own)
// (the host's by name, homeOf: which side a guest is on says nothing about the host's)
export const hubIdFor = () => { const h = net.role === 'guest' && connected() ? hostHero() : null; return h ? homeOf(partnerSix(0) ? 'six' : h) : hubOf(G.hero); };
export const curHub = () => HUBS[G.hubId] || HUBS.temple;
export const hubWing = () => { const H = curHub(); return H.wings[G.hubWing] || H.wings[H.start]; };

// THE SPOT YOU LEFT: a station page that goes by way of the title screen (the forge's benches, the customizer, the mission
// list, EVERY MODE, MAIN MENU) lets the hub go while it's up. Coming back from it with no run played in between puts you
// back exactly where you stood, facing the way you faced, not at the wing's door: only a place you pick (a wing on the
// map, a door, the ship, a run) moves you. ui/menus.js keeps the spot as the hub is left and forgets it when a run begins.
let kept = null;
export function keepHubSpot(){
  if (!G.hub || G.mode !== 'play') return;
  const p = playerPos(), loc = hubLocal(G,p.x,p.z);
  // Even in the short corridor, keep the in-session spot exactly as it was
  // in the active room's own datum (the persisted anchor is stricter).
  kept = { hubId: G.hubId, wing: G.hubWing, x: loc.x, y: p.y, z: loc.z, yaw: G.yaw, face: player.faceYaw, pitch: G.pitch };
}
export function forgetHubSpot(){ kept = null; }
export function restoreHubSpot(raw){
  const q=normalizeHubSpot(raw);
  if(!q||q.hubId!==hubIdFor())return false;
  kept={...q,safe:true}; G.hubWing=q.wing; G.hubArrive=null; return true;
}
// Connected Temple is the normal Jedi hub; explicit pair/legacy modes remain diagnostic fallbacks.
const streamChoice=()=>{if(typeof location==='undefined')return 'full';const mode=new URLSearchParams(location.search).get('templeStream');return mode==='pair'?'pair':'full';};
const linkEnabled = () => typeof location === 'undefined' || !new URLSearchParams(location.search).has('legacyTemple');
const context = (wing) => {
  G.hubWing=wing;
  setLinkedRoom(wing);
  outside=atAnnex=false;
  near=null; shownKey=''; prompt()?.classList.remove('on');
  welcomeArrive();   // clear the old room's marker, keep the quest itself
};
function putAtRoom(wing,x,z,yaw){
  const p=hubPoint(G,wing,x,z), s=findClearSpawn(p.x,p.z,CFG.player.radius+.8);
  playerPos().set(s.x,linkedHub(G)?groundAt(s.x,s.z,2.5):0,s.z);
  G.yaw=player.faceYaw=yaw; G.pitch=.08;
}

/* into the hub: `wing` (its start by default), arriving through the door from `from` when walking between wings */
export function startHub(wing, from){
  const was = G.hub;
  G.partyRun = false;   // (a guest back in the temple: the next run it follows sets it again)
  const hubId = hubIdFor();
  if (hubId !== G.hubId){ from = null; if (net.role === 'guest' && connected() && hostAboard()) wing = SHIP_WING; }   // (a different hub from the last: no door back to arrive through; a guest joining a host aboard their ship boards it too)
  G.hubId = hubId;
  const Hb = curHub();
  G.hubWing = Hb.wings[wing] ? wing : Hb.start;
  const W = hubWing();
  const back = !from && kept && kept.hubId === hubId && kept.wing === G.hubWing ? kept : null;   // (back from a menu: the spot you left)
  kept = null;
  G.templeStream=hubId==='temple'&&linkEnabled()?streamChoice():null;
  G.templeLinked = hubId === 'temple' && linkedWing(G.hubWing,G) && linkEnabled();
  pendingTravel=null;
  // Build the connected section once. Entering its second room is an ordinary
  // movement event; this full reset is reserved for a genuinely new arena.
  const level = G.templeLinked
    ? { ...Hb.wings.hall.level, ...(G.templeStream==='full'?FULL_LINK_ARENA:LINK_ARENA), templeLinked:true,templeStream:G.templeStream, entryWing:G.hubWing, name:'THE HIDDEN TEMPLE' }
    : W.level;
  startLevel(0, { level, hub: true });
  if (G.templeLinked) setLinkedRoom(G.hubWing);
  if (was || back) shared.opening.stop();   // (through a door, or back at a spot they left: no first picture, game/first-picture.js)
  carryStoryKit();   // the forms, powers and guns this hero's story has earned, in hand here too (game/carry.js)
  G.waveTotal = 0;
  let [x, z, yaw] = W.spawn;
  const side = from && doorSide(Hb.wings, G.hubWing, from);
  const outAt = from === SHIP_WING && !side && shipOf(hubId).exit === G.hubWing && shipOf(hubId).outAt;   // (down the ship's ramp: at the foot of it)
  const onFoot = !side && W.out && from === W.out.zone;   // (back up the stair from the valley: in under the arch they left by)
  const inAnnex = !side && W.annex && from === W.annex.id;   // (back out of the dojo: at its door)
  const flown = from === BY_SHIP && landing(hubId);   // (in from a mission: on the landing platform, the temple ahead. game/go-home.js)
  if (outAt) [x, z, yaw] = outAt;
  else if (flown && flown.wing === G.hubWing) [x, z, yaw] = flown.at;
  else if (onFoot || inAnnex){ const [ox, oz] = SIDE_OUT[(onFoot ? W.out : W.annex).side], H = hubHalf(G,shared.arenaHalf); x = ox * (H - 7); z = oz * (H - 7); yaw = Math.atan2(-ox, -oz); }
  else if (side){
    const [ox, oz] = SIDE_OUT[side], H = hubHalf(G,shared.arenaHalf);
    x = ox * (H - HUB.arrive); z = oz * (H - HUB.arrive); yaw = Math.atan2(-ox, -oz);
  }
  if (back){
    const p=hubPoint(G,G.hubWing,back.x,back.z);
    if(back.safe){
      const margin=CFG.player.radius+.3, s=findClearSpawn(p.x,p.z,margin), local=hubLocal(G,s.x,s.z), h=hubHalf(G,shared.arenaHalf);
      if(spotBlocked(s.x,s.z,margin)||Math.abs(local.x)>h-margin||Math.abs(local.z)>h-margin){
        // The room may have grown since this anchor was saved.
        const [sx,sz,syaw]=W.spawn; putAtRoom(G.hubWing,sx,sz,syaw);
      } else playerPos().set(s.x,groundAt(s.x,s.z,Math.max(2.5,back.y+.5)),s.z);
    } else playerPos().set(p.x,back.y,p.z);
    G.yaw=back.yaw; player.faceYaw=back.face; G.pitch=back.pitch;
  }
  else {
    // a co-op party spreads out side by side, each in their seat
    const seat = net.status === 'connected' ? net.slot : 0;
    if (seat){ const rx = -Math.cos(yaw), rz = Math.sin(yaw), o = (seat % 2 ? 1 : -1) * Math.ceil(seat / 2) * 2.6; x += rx * o; z += rz * o; }
    putAtRoom(G.hubWing,x,z,yaw);
  }
  player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0;
  outside = atAnnex = false; arrivedAt = performance.now(); moving = false; near = null; shownKey = '';
  // the host coming back into the temple from a run calls the party back with them
  if (!was && net.role === 'host' && connected()) send({ t: 'hubcall' });
  welcomeArrive();   // a first visit to this hub: its welcome card is on its way; a tour under way picks up here (game/hub-welcome.js)
}

/* Legacy wings still load behind the screen; a map trip in the connected section only relocates the hero. */
export async function goWing(to, viaDoor, stay){
  if (!G.hub || moving || !HUBS[hubIdFor()].wings[to]) return;
  if(linkedHub(G) && linkedWing(to,G) && hubIdFor()===G.hubId && !stay){
    // A physical door never calls this; explicit map travel remains legal
    // but only moves the hero in the already built common arena.
    if(viaDoor || to===G.hubWing)return;
    kept=null;
    if(G.templeStream&&!linkedStreamReady(to)){
      if(requestLinkedStream(to)){pendingTravel={wing:to,session:shared.templeRooms?.session};showBanner('PREPARING WING',curHub().wings[to].short,1.8);}
      return;
    }
    pendingTravel=null;cancelLinkedStream();
    const W=curHub().wings[to], [x,z,yaw]=W.spawn;
    context(to); putAtRoom(to,x,z,yaw);
    player.vel.set(0,0,0); player.moveVel.set(0,0,0); player.vy=0;
    arrivedAt=performance.now(); return;
  }
  moving = true; kept = null;   // (a place picked: its own arrival, never a spot left before)
  if (stay) keepHubSpot();   // (the same wing built again: back where you stood)
  const from = viaDoor ? G.hubWing : null;
  G.paused = true;
  let built = false;
  try { await loadInto(() => { built = true; startHub(to, from); G.paused = false; }, () => G.hub && G.mode === 'play', true); }   // (left meanwhile: not built · awake behind the screen, so whoever stands there is up when it lifts)
  finally {
    if (G.hub) G.paused = false;
    // (the loading screen was still lifting off the last wing, so it didn't build: go again in a moment)
    if (!built){ moving = false; setTimeout(() => goWing(to, viaDoor), 250); }
  }
}

/* the station you're standing at, if any (nearest, within its reach, roughly in front of you) */
const BEHIND = 1;   // m further off it still works while a partner stands at it: they are solid, and could keep you from the helm of your own ship
function pickNear(){
  if (!G.hub || G.mode !== 'play' || G.paused || G.skillSelect || G.cutscene || G.duel || shared.lesson || shared.handsFull) return null;   // (a duel in the ring: no station prompts under the fighters)
  const pp = playerPos(), p = hubLocal(G,pp.x,pp.z), f = fwd();
  let best = null, bd = Infinity;
  for (const s of hubWing().stations){
    if (s.when && !s.when()) continue;   // (a station that waits for something: the apprentice's post, allies/apprentice.js)
    const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz), reach = s.r || 3.2;
    if (d > reach && (d > reach + BEHIND || !players.some(o => { if (o.local || !o.here) return false; const q = hubLocal(G, o.pos.x, o.pos.z); return Math.hypot(s.x - q.x, s.z - q.z) < reach; }))) continue;
    const face = d < 1.2 ? 1 : (dx * f.x + dz * f.z) / d;
    if (face < -0.2) continue;
    if (d < bd){ bd = d; best = s; }
  }
  return best;
}

let outside = false, goOutside = null, goAnnex = null, atAnnex = false;
export function setAnnexDoor(fn){ goAnnex = fn; }   // ui/menus.js: false when it's still shut
export function setWayOut(fn){ goOutside = fn; }   // ui/hub-ui.js
let openStation = null;
export function setStationOpener(fn){ openStation = fn; }   // ui/hub-ui.js
// F was tapped (game/interact.js): open the station you're at. True when it did
export function hubTap(){
  if (!G.hub || !near || !openStation) return false;
  S.uiHover(); openStation(near); return true;
}
export const hubStationNear = () => near;
setHubInteract(hubTap, () => near);

/* once a frame (main.js) */
export function updateHub(dt){
  const el = prompt();
  if(linkedHub(G) && G.mode==='play'){
    const p=playerPos(),canMove=!moving&&!G.paused&&!G.skillSelect&&!G.cutscene;
    if(G.templeStream){
      const peers=partnerWorlds().filter(q=>q.world===worldFor(G)).map(q=>{const pos=partnerPuppet(q.slot)?.group.position;return {room:q.room?.split(':').at(-1),x:pos?.x,z:pos?.z};});
      const forward=camera.getWorldDirection(camera.position.clone());
      const info=updateLinkedRooms(dt,p,{allowTransition:canMove,peers,view:{x:camera.position.x,z:camera.position.z,dx:forward.x,dz:forward.z}});
      if(canMove&&info?.active!==G.hubWing&&info?.active){context(info.active);pendingTravel=null;cancelLinkedStream();}
      if(pendingTravel&&pendingTravel.session!==shared.templeRooms?.session)pendingTravel=null;
      if(canMove&&pendingTravel&&linkedStreamReady(pendingTravel.wing)){
        const to=pendingTravel.wing;pendingTravel=null;goWing(to);
      }
    }else{
      if(canMove&&p.y<6.5){const wing=linkedRoomAt(p.x,p.z,G.hubWing);if(wing!==G.hubWing)context(wing);}
      updateLinkedRooms(dt,p);
    }
  }
  updateWelcome(dt);   // (game/hub-welcome.js: it tidies itself away out of the hub, so it runs first)
  if (!G.hub || G.mode !== 'play'){ if (el && shownKey){ el.classList.remove('on'); shownKey = ''; } return; }
  for (const a of shared.hubAnim || []) a.fn(a.obj, G.gt, a.base);
  stepTempleFolk(dt, !!shared.lesson || inHand() === 'tavi');   // the temple's people going about their day (world/arenas/tython-folk.js)
  stepGrowthStream();   // the trophy hall's pieces, a few a frame (world/arenas/growth-kit.js)
  near = pickNear();
  const key = near ? near.id + (pad.active ? ':pad' : '') : '';
  if (el && key !== shownKey){
    shownKey = key;
    if (near) el.innerHTML = '<kbd>' + inputKeys(INTERACT_KEY) + '</kbd><span>' + near.name + '</span>';
    el.classList.toggle('on', !!near);
  }
  if (moving || G.paused || G.skillSelect || performance.now() - arrivedAt < 800) return;
  // the DOORS: walk into one, through it to the wing beyond
  const pp=playerPos(), loc=hubLocal(G,pp.x,pp.z), p={...loc,y:pp.y}, H=hubHalf(G,shared.arenaHalf), W=hubWing();
  for (const side in W.doors){
    if(linkedHub(G) && linkedWing(W.doors[side],G))continue;   // real corridor, no scene swap
    const [ox, oz] = SIDE_OUT[side], out = p.x * ox + p.z * oz, along = ox ? p.z : p.x;
    if (out > H - 1 - HUB.doorReach && Math.abs(along) < HUB.doorHalf && p.y < 3){ goWing(W.doors[side], true); return; }
  }
  // a way OUT on foot (data/hub.js `out`): under its arch and into the open zone beyond. A guest is told whose call it is
  if (W.out){
    const [ox, oz] = SIDE_OUT[W.out.side], out = p.x * ox + p.z * oz, along = ox ? p.z : p.x, inIt = out > H - 1 - HUB.doorReach && Math.abs(along) < HUB.doorHalf && p.y < 3;
    if (inIt && !outside && goOutside){ outside = true; goOutside(W.out.zone); return; }
    if (!inIt && out < H - 6) outside = false;   // (said once a visit to the arch, not every frame)
  }
  // a door into a mode's own room (data/hub.js `annex`: the dojo): straight in, or told once a visit why it's shut
  if (W.annex && goAnnex){
    const [ox, oz] = SIDE_OUT[W.annex.side], out = p.x * ox + p.z * oz, along = ox ? p.z : p.x, inIt = out > H - 1 - HUB.doorReach && Math.abs(along) < HUB.doorHalf && p.y < 3;
    if (inIt && !atAnnex){ atAnnex = true; if (goAnnex(W.annex)) return; showBanner(W.annex.short, W.annex.lock, 2.4); }
    if (!inIt && out < H - 6) atAnnex = false;
  }
  // co-op: the host's hero calls a different hub home (they swapped hero, or this guest arrived before hearing who they
  // play): over to the host's hub, at its start
  if (net.role === 'guest' && connected() && hubIdFor() !== G.hubId){ goWing(hostAboard() ? SHIP_WING : HUBS[hubIdFor()].start); return; }
  // co-op: the host's hub has grown (a wing restored, a trophy, a name on the wall) since this wing was built: build it again
  // as the host sees it (game/hub-growth.js; checked now and then, not every frame)
  if ((staleT -= dt) <= 0){ staleT = 2; if (growthStale()){ goWing(G.hubWing, false, true); return; } }
  // co-op: the host has set off on a run, and this guest is in the hub: follow them in
  if (followT > 0 && (followT -= dt) <= 0){ followT = 0; if (followHost && coopRun.on && net.role === 'guest') followHost(); }
}

/* ---------------- the party ---------------- */
// THE SHIP AS THE LOBBY (data/hero-ships.js): the host aboard their ship (a guest arriving then lands aboard too), and the
// host calling the party aboard from the galaxy map: every guest walking the hub is taken to the ship
const hostAboard = () => { const h = partnerWorlds().find(p => p.slot === 0); return !!h && h.world === 'hub:' + hubIdFor() + ':' + SHIP_WING; };
export const shipAboard = () => partnerWorlds().filter(p => p.world === 'hub:' + G.hubId + ':' + SHIP_WING);
export function callAboard(){
  if (net.role !== 'host' || !connected()) return false;
  send({ t: 'shipcall' });
  return true;
}
on('shipcall', () => {
  if (net.role !== 'guest' || !G.hub || G.mode !== 'play' || G.hubWing === SHIP_WING) return;
  showBanner('ALL ABOARD', 'The host is calling the party aboard ' + shipOf(hubIdFor()).name.replace(/^THE /, 'the '), 1.8);
  setTimeout(() => { if (G.hub && G.hubWing !== SHIP_WING && net.status === 'connected') goWing(SHIP_WING); }, 1200);
});
let followHost = null, backToTemple = null;
export function setPartyHooks(follow, back){ followHost = follow; backToTemple = back; }   // ui/menus.js
export const runLabel = () => !coopRun.on ? '' : coopRun.k === 'z' ? (ZONES[coopRun.mid.slice(ZONE_PREFIX.length)] || ZONES.jedha).name : coopRun.k === 'm' ? (coopRun.mid.startsWith('arcade:') ? 'A CHALLENGE' : coopRun.mid.startsWith('raid:') ? 'THE RAID · ' + missionTitle(coopRun.mid) : missionTitle(coopRun.mid)) : coopRun.k === 'c' ? 'THE CAMPAIGN' : 'SURVIVAL';
onRunChange((c) => {
  if (!(net.role === 'guest' && G.hub && G.mode === 'play' && c.on) || followT > 0) return;
  showBanner('THE PARTY IS LEAVING', 'The host is taking everyone to ' + runLabel(), 2.2);
  followT = 2.0;
});
// (the guests who went along with the host, and whoever was in the run they left for it, however they joined: the host's hub is
// where the next one starts, and the field they'd be left on is nobody's)
const LEFT = 30000;   // ms: the hub has to build on the host's machine between the two
const leftIn = () => G.mode === 'play' && (G.coopGuest || performance.now() - (shared.hostWent || -LEFT) < LEFT);
on('hubcall', () => {
  if (net.role !== 'guest' || G.hub || !(G.partyRun || leftIn()) || !backToTemple) return;
  if (!G.partyRun) G.partyRun = true;
  if (G.mode === 'play') showBanner('', 'THE HOST IS HEADING BACK TO ' + HUBS[hubIdFor()].home, 1.8);
  setTimeout(() => { if (!G.hub && G.partyRun && net.status === 'connected') backToTemple(true); }, G.mode === 'play' ? 1800 : 300);
});

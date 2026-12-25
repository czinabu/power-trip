// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAY HOME: the end of the Mandalorian's story, which you walk through (data/homecoming.js has the words, the lenses and
// the numbers; game/homecoming-throne.js and game/homecoming-forge.js are what the two of them do in each half of it). It stands
// where the other stories have their last look at the hero (game/campaign.js campaignWon), in front of the same card.
//
//   WALK    the Magistrate is down and the shield is open. You are still you: nothing takes the view off you until you have gone
//           up to the boy yourself and knelt
//   THRONE  on one knee in front of him. The helmet comes off him as fast as you lift it
//   CUT     it rolls to a stop at the lens, the picture stops with it, and a hammer is heard. The forge is built under the
//           picture, and then it is one season later, all at once, with another helmet where that one was (world/doorway.js)
//   FORGE   his own. You put that one on him, and then you knock
//   DONE    the story's last card comes up over the forge as it is, and the results after it. They all stay until you go
//
// HOLD F goes on to the next of them, whenever F has nothing of its own to do. Nothing here waits for ever: what you don't do
// is done in the end (C.walk.by, C.ask), so nobody is stuck in it, and a co-op party least of all.
//
// Co-op: every screen plays the whole of it for itself, the host's Mandalorian with the boy and everybody else stood round
// them. The host has the clock and the hands: his word goes out twice a second and at every change ('hc'), and a guest who is off
// it comes to it. Anybody can go up to the boy and kneel; it is the host's hero who does. If the host goes, a guest finishes
// the story alone. Only the host speaks the lines (game/story.js sends them on).

import * as THREE from 'three';
import { G, shared, player, enemies, keys } from '../state.js';
import { clamp, V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { net, on, send, connected } from '../net/session.js';
import { partnerPuppet } from '../net/partner.js';
import { buildArena } from '../world/arena.js';
import { groundAt } from '../world/collision.js';
import { freezePicture, cutTo } from '../world/doorway.js';
import { clearSquad } from '../allies/squad.js';
import { dropFinale, dropFinalePuppet } from '../boss/finale.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { burst } from '../fx/particles.js';
import { MUSIC } from '../audio/music.js';
import { S as SFX } from '../audio/sfx.js';
import { anvil } from '../audio/knock.js';
import { spendF } from '../engine/input.js';
import { moveOnHint, moveOnWords } from '../ui/moveon.js';
import { helmView } from '../ui/helm-view.js';
import { interactReady } from './interact.js';
import { storyHero, lastWords } from '../data/campaign.js';
import { COVERT_WINGS } from '../data/hub-covert.js';
import { makeBeacon, pulseMarker, removeMarker, nearHero } from './objectives.js';
import { offerWork, takeCall, workFill } from './handwork.js';
import { comms, dropComms } from './story.js';
import { layBeats, stepBeats, inFrame, lensTo } from './beats.js';
import { holdHero, freeHero } from './held.js';
import { getUp } from './revive.js';
import { throneState, openThrone, clearThrone } from './throne.js';
import { rook, rookAt, rookLook, rookRap, clearRook } from './rook.js';
import { keepsakeGiven } from './keepsake.js';
import { throneStage } from './homecoming-throne.js';
import { forgeStage } from './homecoming-forge.js';
import { THRONE } from '../data/throne.js';
import { HOME as C } from '../data/homecoming.js';

export const WALK = 1, AT_THRONE = 2, CUT = 3, AT_FORGE = 4, DONE = 5;
const TAG = 'home', ID = 'home', SKIP = 1.0;   // SKIP: s of F to go on
// D: the place's data · P: its beats, laid out · A: its frame · K: what happens there (its stage) · room: the arena it is in ·
// fill: how far your hands have got with what they are doing (0..1) · me: this screen's hero is in it · led: somebody else's
// hands are the ones doing it · alone: they were, until he went, and it is ours for good now
const FRESH = () => ({ st: 0, t: 0, i: -1, shot: '', shotT: 0, shotD: 1, D: null, P: null, A: null, K: null, room: null, then: null, me: false, led: false, alone: false, born: 0, fill: 0, quiet: false, mk: null, rapT: 0, skipT: 0, tell: 0, cut: null, heard: 0 });
const H = FRESH();
let W = null;   // a guest: the host's last word on it, { s, c, f, at }. It can come before this screen has got here
export const homeState = () => H;
const r2 = (n) => Math.round(n * 100) / 100, _p = new THREE.Vector3(), _q = new THREE.Vector3();

// a guest, for as long as there is somebody to follow
const follows = () => !H.alone && G.coopGuest && net.role === 'guest' && connected();
const slot = () => follows() ? clamp(net.slot || 1, 1, 3) : 0;
const party = () => connected() ? 1 : 0;
const at = (x, y, z, out) => inFrame(H.A, x, y, z, out);
// what a stage is handed: its frame, the hands' progress, and whether this screen's own hero is the one doing it (a partner's
// puppet carries the whole of his pose by itself: net/partner.js)
const S = {
  at, stand, get A(){ return H.A; }, get fill(){ return H.fill; }, get mine(){ return H.me && slot() === 0; },
  get doer(){ return follows() ? partnerPuppet(0) : player; },
};

/* ---------- it begins (game/campaign.js campaignWon) ----------
   then: the story's last card. False when there is nobody here to bring home */
export function homecoming(then){
  const T = throneState();
  if (H.st || G.mode !== 'play' || storyHero() !== C.story || !T.wall || !rook()) return false;
  const [fx, fz, yaw, top] = THRONE.front;
  Object.assign(H, FRESH(), { st: WALK, then, led: follows(), born: performance.now(), room: T.room, D: C.throne, A: { x: T.x + fx, y: 0, z: T.z + fz, yaw }, rapT: C.walk.knock[0] });
  // nobody is left to fight, and whoever went down in it gets up
  for (const e of [...enemies]) if (e !== shared.finale){ if (!e.dead && e.group) burst(V3(e.group.position.x, 1.2, e.group.position.z), 0xffd28a, 10, 4, 3, 0.8); removeEnemy(e); enemies.splice(enemies.indexOf(e), 1); }
  G.spawnQueue.length = 0; if (player.downed) getUp(player.downed, 'home');
  G.calm = true; if (openThrone()) SFX.shieldDown(V3(H.A.x, 1.6, H.A.z));
  rookAt(H.A.x, H.A.z, yaw, { y: top, pose: 'still' });
  if (!follows()) comms(lastWords().map(([who, say]) => ({ who, say })), { now: true, brisk: true, tag: TAG });
  return true;
}
// it is over: the menu, another run, a hub. Whatever of it is still up goes
const over = () => G.mode === 'menu' || G.hub || H.st !== CUT && shared.arenaGroup !== H.room;
export function clearHome(){
  W = null; if (!H.st) return;
  const st = H.st; if (H.K) H.K.end(); if (H.mk) removeMarker(H.mk);
  letGo(); freeHero(); helmView(null); cutTo(); moveOnHint(null); dropComms(TAG); if (st >= CUT) clearRook();
  G.calm = false; keepsakeGiven(false); Object.assign(H, FRESH());
}
function letGo(){ player.kneel = player.touch = player.grip = null; }
// the host goes in the middle of it (or his page does, without a word): what is left of it is yours to do, from there to the end
const gone = () => !follows() || performance.now() - (W ? W.at : H.born) > C.lost * 1000;
function handOver(){
  if (!H.led || !gone()) return;
  H.led = false; H.alone = true; if (!H.K || H.st === CUT) return;
  letGo(); player._kneel = 0; take(); if (H.me) H.K.yours();
  const b = asking(); if (b) H.t = b.t0;   // (and all the time there is to do it in)
}

/* ---------- from one part to the next ---------- */
function go(st){
  if (H.mk){ removeMarker(H.mk); H.mk = null; }
  Object.assign(H, { st, skipT: 0, tell: 0 }); dropComms(TAG);
  if (st === AT_THRONE){ enter(C.throne, throneStage); aside(); }
  if (st === CUT) beginCut();
  if (st === DONE) finish();
}
function enter(D, stage){
  const n = party();
  Object.assign(H, { t: 0, i: -1, shot: '', shotT: 0, fill: 0, D, P: layBeats(D.beats.map(b => b.ask ? { ...b, for: C.ask[b.hold ? 'hold' : 'call'][n] } : b), C.gap) });
  if (H.K) H.K.end(); letGo(); take(); H.K = stage(S);
}
// (he never did look at who was inside)
function aside(){
  const e = shared.finale, [x, z] = C.throne.aside; if (!e || e.net || !(e.st > 10)) return;
  at(x, 0, z, _p); e.group.position.set(_p.x, groundAt(_p.x, _p.z, 1), _p.z); e.group.rotation.y = H.A.yaw + Math.atan2(x, z);
}
// this screen's hero, where he belongs in it, and the lens on its first shot
const lens = (camera) => { const s = H.D.shots[H.shot] || H.D.shots[H.P.beats[0].shot]; if (s) lensTo(camera, H.A, s, H); };
function take(){
  H.me = player.hp > 0 && !player.downed; holdHero(lens, { ride: true, ease: true }); if (!H.me) return;
  const k = slot(), [x, y, z] = k ? H.D.party[k - 1] : H.D.you; stand(x, y, z, k ? Math.atan2(-x, -z) : H.D.turn ?? Math.PI);
}
// stood in the frame, facing yaw in it (between one lens and the next, so nobody sees him moved)
function stand(x, y, z, yaw){
  at(x, y, z, _p); const p = playerPos(); p.set(_p.x, y == null ? groundAt(_p.x, _p.z, H.A.y + 1) : _p.y, _p.z);
  player.vy = 0; player.grounded = true; player.faceYaw = player.group.rotation.y = G.yaw = H.A.yaw + yaw; G.pitch = -0.04;
}

/* ---------- the walk ---------- */
function walk(dt){
  const [kx, kz] = C.walk.kneel, y = C.throne.you[1]; at(kx, y, kz, _p); const x = _p.x, z = _p.z;
  if (!H.mk) H.mk = makeBeacon(x, z, H.A.y + y, C.color, 1.2);
  const me = playerPos(), h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z);
  H.mk.userData.beam.visible = Math.hypot(me.x - x, me.z - z) > C.walk.looks; pulseMarker(H.mk, dt, G.gt);
  rookLook(d < C.walk.looks ? null : at(0, 0.5, 3.4, _q));   // (his eyes are on the floor until somebody is there)
  const e = shared.finale; if (e && !e.net && e.st > 10) e.st = 60;   // (a Magistrate who was let live stays on his knees for as long as this takes)
  if (H.t > H.rapT){ H.rapT = H.t + C.walk.knock[1]; if (d > C.walk.looks) rookRap(0.8, 0.7); }
  offerWork({ id: ID, x, z, r: C.walk.reach, kind: 'call', what: 'kneel', own: !follows() });
  if (!follows() && (takeCall(ID) || H.t > C.walk.by[party()])) go(AT_THRONE);
}

/* ---------- its beats ---------- */
const beat = (b) => {
  if (b.ask) H.fill = 0;
  if (b.act) H.K.act(b.act, H.t - b.t0);   // (how late it is: the clock can have jumped past it)
  if (b.say && !H.quiet && !follows()) comms([{ who: b.who, say: b.say }], { now: true, brisk: true, tag: TAG });
};
// it is waiting for your hand
const asking = () => { const b = H.P && H.st !== DONE && H.P.beats[H.i]; return b && b.ask && H.t < b.t1 ? b : null; };
function ask(b, dt){
  const id = ID + H.i, p = playerPos(), left = b.t1 - H.t;
  if (follows()){ H.fill += (clamp(W ? W.f : 0, 0, 1) - H.fill) * Math.min(1, dt * 12); return; }
  if (H.me) offerWork({ id, x: p.x, z: p.z, r: 2, kind: b.hold ? 'hold' : 'call', what: b.ask, own: true });
  if (takeCall(id)){ H.fill = 1; H.t = b.t1; H.tell = 0; return; }
  if (b.hold) H.fill += (Math.max(workFill(id), 1 - left / C.ask.self) - H.fill) * Math.min(1, dt * 16);   // (and nobody's hand came: it does itself, at the end)
  H.fill = clamp(H.fill, 0, 1);
}
function play(dt){
  const b = asking(); if (b) ask(b, dt);
  if (!follows() && H.t >= H.P.end) return go(H.st === AT_THRONE ? CUT : DONE);
  stepBeats(H.P, H, beat); H.K.step(dt);
}
// past whatever is left of it: how it all stands at the end, and then the card (nobody speaks the lines nobody waited for)
function finish(){
  H.quiet = true; H.t = H.P.end; stepBeats(H.P, H, beat); H.quiet = false; H.fill = 1;
  moveOnHint(null); const f = H.then; H.then = null; if (f) f();
}

/* ---------- the cut ---------- */
function beginCut(){
  H.cut = { kept: freezePicture(), t: 0, at: performance.now(), n: 0, built: 0 };
  for (const s of C.cut.blows) anvil(null, 0.8, s);
}
function cut(dt){
  const c = H.cut; c.n++; c.t = Math.max(c.t + dt, (performance.now() - c.at) / 1000);   // (it takes a second to build a forge, and the clock runs on)
  if (!c.built){ if (c.n > 2){ toForge(); c.built = c.n; } return; }
  H.t = 0; H.K.step(dt);   // (drawn a few times under the picture first, so it is up to speed when it is seen)
  if (c.n - c.built >= C.cut.frames && (c.t >= C.cut.secs || !c.kept)){ cutTo(); go(AT_FORGE); }
}
function toForge(){
  if (H.K){ H.K.end(); H.K = null; } letGo();
  for (const e of enemies) removeEnemy(e); enemies.length = 0; if (G.coopGuest) dropFinalePuppet(); else dropFinale();
  clearSquad(); clearThrone(); buildArena({ ...COVERT_WINGS.forge.level, story: true }); shared.opening.stop();   // (it has pictures of its own: no first one of the place, game/first-picture.js)
  const F = C.forge; H.room = shared.arenaGroup; H.A = { x: F.at[0], y: F.y, z: F.at[1], yaw: F.yaw }; enter(F, forgeStage);
}

/* ---------- every frame, every screen (main.js) ---------- */
export function updateHomecoming(raw){
  if (!H.st) return;
  if (over()) return clearHome();
  const dt = H.st < DONE && (G.paused || G.skillSelect) ? 0 : raw; if (!(dt > 0)) return;
  H.t += dt;
  if (H.st < DONE) shared.unlockHold = Math.max(shared.unlockHold || 0, performance.now() + 900);   // (whatever the last fight earned waits: ui/force-toast.js, ui/ability-card.js)
  if (H.st < AT_FORGE) MUSIC.quiet(1);   // (nothing under it but the wind. The forge has a tune of its own)
  handOver();
  if (follows()) hear(); else if (H.st < DONE && H.st !== CUT && skipHeld(dt)) return go(H.st === AT_FORGE ? DONE : CUT);
  if (H.st === WALK) walk(dt); else if (H.st === CUT) cut(dt); else if (H.st === DONE) H.K.step(dt); else play(dt);
  if (H.st) sendOn(dt);
}
function skipHeld(dt){
  if (keys.f && !interactReady()) H.skipT += dt; else H.skipT = 0;
  if (H.skipT < SKIP) return false;
  spendF(); return true;
}

/* ---------- for the HUD, by way of the calm (game/aftermath.js) ---------- */
export const homeHud = () => H.st === WALK ? { title: C.hud.title, status: C.hud.to + (follows() ? '' : ' · ' + moveOnWords(H.skipT / SKIP)) } : null;
export function homeTarget(){ if (H.st !== WALK) return null; const [x, z] = C.walk.kneel; return at(x, C.throne.you[1], z, _q); }
export const homeHold = () => (H.st === AT_THRONE || H.st === AT_FORGE) && !follows() && !asking() ? H.skipT / SKIP : null;

/* ---------- co-op ---------- */
on('hc', (m) => { if (net.role === 'guest') W = { s: m.s, c: m.c, f: m.f || 0, at: performance.now() }; });
function sendOn(dt){
  if (net.role !== 'host' || !connected() || (H.tell -= dt) > 0) return;
  H.tell = asking() ? 0.1 : 0.5; send({ t: 'hc', s: H.st, c: r2(H.t), f: r2(H.fill) });
}
function hear(){
  const w = W; if (!w) return;
  if (H.st === WALK && w.s === AT_THRONE) go(AT_THRONE);
  if (H.st < CUT && w.s >= CUT) return go(CUT);
  if (H.st === AT_FORGE && w.s === DONE) return go(DONE);
  if (H.st !== AT_THRONE && H.st !== AT_FORGE) return;
  const c = w.s === H.st ? w.c + (performance.now() - w.at) / 1000 : 0, b = asking();
  // (a long way off it he goes straight to it, and a little way off he comes to it, a third of the way at every word)
  if (w.s === H.st && Math.abs(H.t - c) > 0.4) H.t = c; else if (w.s === H.st && w.at !== H.heard) H.t += (c - H.t) / 3; H.heard = w.at;
  if (b && (w.s !== H.st || w.c < b.t1)) H.t = Math.min(H.t, b.t1 - 0.02);   // (his hands aren't done yet)
  H.t = Math.min(H.t, H.P.end - 0.01);
}
// tests and pictures (window.GAME.home)
export const homeApi = { state: () => H, words: () => lastWords().map(([who, say]) => who + ': ' + say), start: homecoming, go, clear: clearHome, heard: () => W, WALK, AT_THRONE, CUT, AT_FORGE, DONE, data: C };

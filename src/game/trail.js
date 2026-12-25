// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HIS TRAIL: what Rook left behind him in each place they have had him (data/trail.js has all of it: the places, the words
// and the lenses; game/trail-marks.js builds the things themselves). Only in the Mandalorian's story, only in the chapters
// named there.
//
// A FIND comes in the quiet after a chapter's last fight, before the way on (game/aftermath.js asks for it):
//   GO     a marker over it, and the words that send you
//   HERE   you're close: what is said there, and then its prompt
//   TELL   F was pressed. The hero is where the find wants him, the lens is the find's, and its beats play one after another
//   DONE   he is yours again, and whoever was with you walks off
// It never ends a chapter by itself, and it never holds one up: nobody goes near it, and the chapter goes on without it.
//
// The thing itself is there from the moment the mission starts, so anybody who wanders up to it early sees it; one that a foe
// had on him is there from the moment the chapter is won, where he fell. Two of the six aren't found in the quiet at all (`in`:
// they belong to how a mission ends, game/endings.js), so nobody is sent to them: 'lift' is told in the hatch of the ship that
// has come for you, once the chapter's closing words are over, and 'take' in the middle of the last objective, with what you
// came for in your hands. And a chapter's fight can have a word in it that only means something once you've been to what was
// found after it (`hint`).
//
// Co-op: the host runs it, and its part and clock are in the mission's snapshot (trailSnap); each screen builds the thing,
// plays its beats out of that clock, and has its own hero and its own lens in it if he is near enough. Only the host speaks.

import * as THREE from 'three';
import { G, shared, player, enemies } from '../state.js';
import { clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { net } from '../net/session.js';
import { navRoute } from '../enemies/nav.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { bark } from '../fx/barks.js';
import { MUSIC } from '../audio/music.js';
import { groundAt, findClearSpawn } from '../world/collision.js';
import { sightClear } from '../world/camblock.js';
import { chapterOrder, storyHero } from '../data/campaign.js';
import { makeBeacon, pulseMarker, removeMarker, nearHero } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, commsSpeaker, commsBusy, dropComms, lineToCome } from './story.js';
import { layBeats, stepBeats, inFrame, lensTo } from './beats.js';
import { stageHolds } from '../ui/hud-stage.js';
import { PICKUP } from '../data/endings.js';
import { endingState, rideAgain } from './endings.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { solveArm } from '../player/anim/ik.js';
import { holdHero, freeHero } from './held.js';
import { hear } from './hear.js';
import { missionState } from './mission.js';
import { stepKnocks, clearKnocks } from './rook.js';
import { MARKS } from './trail-marks.js';
import { TRAIL, TRAIL_CFG as C } from '../data/trail.js';

export const GO = 1, HERE = 2, TELL = 3, DONE = 4;
const TAG = 'trail', ID = 'trail', COLOR = 0xffc070;   // (the colour his knocks are drawn in: data/rook.js KNOCK)
const FRESH = () => ({ D: null, K: null, st: 0, was: 0, t: 0, wait: 0, at: null, mk: null, plan: null, i: -1, shot: '', shotT: 0, me: false, held: 0, folk: [], fell: null, hinted: false, gone: [] });
const T = FRESH();
const r2 = (n) => Math.round(n * 100) / 100;

// this chapter's find, or null
function entry(){
  if (!(G.chapter >= 0) || storyHero() !== 'mando') return null;
  const c = chapterOrder(G.actTwo)[G.chapter]; return c && TRAIL[c.id] || null;
}
// a point in the find's own frame, in the world: +z out of it toward whoever is looking at it, +x to their right
export const spot = (x, y, z, out) => inFrame(T.at, x, y, z, out);
const stands = () => T.D.stand || [[0, 1.4], [-1.2, 1.9], [1.2, 1.9], [0, 2.8]];
const mySlot = () => net.role === 'guest' ? clamp(net.slot || 1, 1, 3) : 0;
const _p = new THREE.Vector3(), _q = new THREE.Vector3();

/* ---------- where it is ---------- */
function place([x, z, yaw]){
  T.at = { x, z, yaw, y: groundAt(x, z, 3) };
  T.K = MARKS[T.D.mark]({ at: T.at, spot, D: T.D, fell: T.fell });
}
const here = () => place(Array.isArray(T.D.at) ? T.D.at : clearing(...(T.fell || [playerPos().x, playerPos().z])));
// where the last one fell, if there is room round it for a hero and every lens; turned whichever way they all see it from
function clearing(x, z){
  const D = T.D, best = { n: -1 }, me = nearHero(x, z).pos, to = Math.atan2(me.x - x, me.z - z);
  for (const [dx, dz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [3, 3], [-3, 3], [3, -3], [-3, -3]]){
    const c = findClearSpawn(x + dx, z + dz, 1.3);
    for (let k = 0; k < 8; k++){
      const yaw = to + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4; T.at = { x: c.x, z: c.z, yaw, y: groundAt(c.x, c.z, 3) };
      const [sx, sz] = stands()[0]; spot(sx, 1.3, sz, _q); let n = 0;
      for (const s of Object.values(D.shots)){ spot(...s.from, _p); n += sightClear(_q.x, _q.y, _q.z, _p.x, _p.y, _p.z) >= 0.98 ? 1 : 0; }
      if (n > best.n){ best.n = n; best.at = [c.x, c.z, yaw]; }
      if (n === Object.keys(D.shots).length) return best.at;
    }
  }
  return best.at;
}

/* ---------- it runs (host) ---------- */
// is there one to go to yet, in this chapter
export const trailDue = () => { const D = T.st === 0 && entry(); return !!D && !D.in; };
export const trailOn = () => T.st > 0 && T.st < DONE;
export const trailTelling = () => T.st === TELL;
// told in the middle of an escape, with what you came for in your hands (D.in 'take': game/endings.js asks, and waits for it).
// Once a run: whoever falls on the way out has heard it (M.carry is what a retry keeps)
export function trailTake(){
  const D = T.D || entry(), M = missionState(); if (!D || D.in !== 'take' || T.st || M.carry && M.carry.trail) return false;
  T.D = D; if (!T.at) here(); if (M.carry) M.carry.trail = 1; go(TELL); return true;
}
export const trailTaking = () => T.st === TELL && T.D.in === 'take';
// one of the two that aren't found in the quiet is being told · one is still to come in the hatch you are standing in (what a
// chapter's close has to show waits for it: ours in game/flow.js by its clock, a guest's in game/aftermath.js)
export const trailAside = () => T.st === TELL && !!T.D.in;
export const trailAhead = () => { const E = endingState(); return !!T.D && T.D.in === 'lift' && T.st < DONE && E.st === 3 && E.t < 60; };
const said = (lines) => lines.map(l => Array.isArray(l) ? { who: l[0], say: l[1] } : l);
const say = (lines) => { if (lines && lines.length) comms(said(lines), { brisk: true, tag: TAG }); };
function go(st){ T.st = st; T.t = 0; T.i = -1; }
export function trailStart(){
  const D = T.D = T.D || entry(); if (!D || T.st) return false;
  if (!T.at) here();
  T.wait = 0; go(GO); say(D.go.lines); return true;
}
// past it, whatever is left of it
export function trailSkip(){ if (!trailOn()) return; dropComms(TAG); go(DONE); }
function run(dt){
  const D = T.D, [sx, sz] = stands()[0]; spot(sx, 0, sz, _p);
  if (T.st === TELL){
    const P = plan(), b = P.beats[T.i];
    if (b && b.ask && T.t < b.t1){ offerWork({ id: ID + T.i, x: _p.x, z: _p.z, r: D.reach ?? C.reach, kind: 'call', what: b.ask }); if (takeCall(ID + T.i)) T.t = b.t1; }   // (it waits for you, for as long as its `for`)
    if (b && b.wait && T.t > b.t1 - 0.1 && commsBusy() && (T.held += dt) < 5) T.t = b.t1 - 0.1;   // (whoever sent you is still talking)
    if (T.t >= P.end) go(DONE);
    return;
  }
  const h = nearHero(_p.x, _p.z).pos, d = Math.hypot(h.x - _p.x, h.z - _p.z); T.wait += dt;
  if (T.st === GO && d < (D.near ?? C.near)){ go(HERE); say(D.here); }
  // (its words first, then your hands: the prompt is up with the last of them)
  if (T.st === HERE && T.t > 0.4 && (!lineToCome(TAG) || T.t > 12)){
    offerWork({ id: ID, x: _p.x, z: _p.z, r: D.reach ?? C.reach, kind: 'call', what: D.do });
    if (takeCall(ID)){ go(TELL); return; }
  }
  if (T.wait > C.wait) trailSkip();
}

/* ---------- a word in the middle of the fight (host) ----------
   { i, frac, lines, off, cry }: that far through objective i, `off` of the foes furthest from anybody turn round and go, shouting
   why, and somebody says so. What sent them is what you find afterwards */
const BUSY = { spawn: 1, ragdoll: 1, fade: 1, grasped: 1, lock: 1, yield: 1, spared: 1, stasis: 1, knockdown: 1 };
function hint(H, M, dt){
  if (!T.hinted && M.on && M.i === H.i && M.o && M.s && (M.s.prog || 0) / (M.o.time || 1) >= H.frac){
    T.hinted = true; comms(said(H.lines), { brisk: true });
    const far = (e) => { const p = e.group.position; return Math.hypot(nearHero(p.x, p.z).pos.x - p.x, nearHero(p.x, p.z).pos.z - p.z); };
    const off = enemies.filter(e => !e.dead && !e.t.beast && !e.net && !e.converted && !e.named && !BUSY[e.state] && far(e) > 5).sort((a, b) => far(b) - far(a)).slice(0, H.off || 0);
    off.forEach((e, i) => { const p = e.group.position; e.state = 'chase'; e.st = 0; e.routT = G.gt + 9; e.routDir = Math.atan2(p.x < 0 ? -1 : 1, 0.45); e.routTurn = 99; T.gone.push({ e, t: 0 }); if (i < H.cry.length) bark(e.group, H.cry[i], { color: '#ffe27a' }); });
  }
  for (let i = T.gone.length - 1; i >= 0; i--){   // (off into the trees, and that is the last anybody sees of them)
    const q = T.gone[i], e = q.e, p = e.group.position; q.t += dt; if (e.dead){ T.gone.splice(i, 1); continue; }
    if (q.t > 7 || q.t > 2 && Math.hypot(nearHero(p.x, p.z).pos.x - p.x, nearHero(p.x, p.z).pos.z - p.z) > 24){ removeEnemy(e); const k = enemies.indexOf(e); if (k >= 0) enemies.splice(k, 1); T.gone.splice(i, 1); }
  }
}

/* ---------- told from up there (D.in 'lift'): its frame is the ship's own ---------- */
function aloft(guest){
  if (!trailAhead()) return;
  const E = endingState(), g = E.ship.group;
  if (!guest && shared.levelPhase === 'chapterdone') shared.phaseT = Math.max(shared.phaseT, 0.5);
  if (!guest && !T.st && E.t > PICKUP.lift.over + C.aloft && !commsBusy() && !stageHolds()) go(TELL);
  if (T.st === TELL) T.at = { x: g.position.x, y: g.position.y, z: g.position.z, yaw: g.rotation.y };
}

/* ---------- its beats, one after another ---------- */
const plan = () => T.plan || (T.plan = layBeats(T.D.beats, C.gap));
function tell(){
  stepBeats(plan(), T, (b) => {
    if (b.to && T.me && mySlot() === 0) stood(...b.to);
    if (b.act && T.K.act) T.K.act(b.act, T.me && mySlot() === 0);
    if (b.say && net.role !== 'guest') comms([{ who: b.who, say: b.say, rival: !!b.rival }], { now: true, brisk: true, tag: TAG });
  });
}
// this screen's hero, in it
function stood(x, z, ...face){   // (between one lens and the next, so nobody sees him moved)
  const D = T.D, p = playerPos(), F = face.length ? face : D.face; spot(x, 0, z, _p); p.set(_p.x, groundAt(_p.x, _p.z, T.at.y + 1), _p.z); player.vy = 0; player.grounded = true;
  spot(...(F ? [F[0], 0, F[1]] : [0, 0, 0]), _q); player.faceYaw = player.group.rotation.y = G.yaw = Math.atan2(_q.x - _p.x, _q.z - _p.z); G.pitch = -0.04;
}
function take(){
  const D = T.D, [x, z] = stands()[mySlot()], p = playerPos(), up = D.in === 'lift'; spot(x, 0, z, _p);
  if (!(player.hp > 0) || player.downed || !up && Math.hypot(p.x - _p.x, p.z - _p.z) > C.party) return;
  T.me = true; holdHero(lens, { ease: true, ride: D.in === 'take' }); if (up) endingState().edge = true; else stood(x, z);   // (the ship has hold of him already: out to the lip of its ramp)
  if (mySlot() === 0 && D.pose !== 'stand') player.kneel = D.pose === 'palm' ? { reach: 1 } : {};
}
function give(){   // (the view he gets back is straight at it, from the side the lenses had room on)
  if (!T.me) return; T.me = false; player.kneel = player.touch = player.grip = null; freeHero();
  if (T.D.in === 'lift') rideAgain();
  else if (T.D.out){ const [x, z] = stands()[mySlot()]; stood(x, z + T.D.out, x, z + T.D.out + 9); }   // (or straight out of there, with room behind him for the view)
  else { G.yaw = T.at.yaw + Math.PI; G.pitch = -0.04; }
}

/* ---------- the lens ---------- */
const lens = (camera) => { const s = T.D.shots[T.shot] || Object.values(T.D.shots)[0]; if (s && T.at) lensTo(camera, T.at, s, T); };

/* ---------- who is there with you ----------
   They are there when you're sent to it, or on their way: `from` is where in the find's frame they come from, and 'you' is up
   from behind you. Once it has been told they go, by way of `leaves` */
const WALK = 3.4;   // m/s
function company(){
  for (const q of T.D.folk || []){
    spot(q.at[0], 0, q.at[1], _p); const x = _p.x, z = _p.z; let way = null;
    if (q.from === 'you'){ const me = playerPos(), s = Math.sin(G.yaw), c = Math.cos(G.yaw), k = q.at[0] < 0 ? -2 : 2, f = findClearSpawn(me.x - s * 9 - c * k, me.z - c * 9 + s * k, 0.8); way = [[f.x, f.z], ...(navRoute(f.x, f.z, x, z) || []).slice(0, -1), [x, z]]; }
    else if (q.from){ spot(q.from[0], 0, q.from[1], _p); way = [[_p.x, _p.z], [x, z]]; }
    const F = makeFigure(q.who, way ? way[0][0] : x, way ? way[0][1] : z, way ? Math.atan2(way[1][0] - way[0][0], way[1][1] - way[0][1]) : T.at.yaw + (q.yaw || 0)); if (!F) continue;
    F.g.userData.noBake = true; T.folk.push({ q, F, way: way ? way.slice(1) : null, going: false });
  }
}
const seat = (a) => { spot(a.q.at[0], 0, a.q.at[1], _p); a.way = a.F.walk = null; a.F.g.position.set(_p.x, groundAt(_p.x, _p.z, T.at.y + 1), _p.z); a.F.g.rotation.y = T.at.yaw + (a.q.yaw || 0); };
function stepFolk(dt){
  for (let i = T.folk.length - 1; i >= 0; i--){
    const a = T.folk[i], F = a.F; if (F.bound) continue;
    F.talk = commsSpeaker() === F.name; F.look = a.way ? null : playerPos(); if (F.target) hear(F.target, F.name);
    if (a.way && !F.walk){
      const n = a.way.shift();
      if (!n){ if (a.going){ dropFigure(F); T.folk.splice(i, 1); continue; } a.way = null; }
      else { const x0 = F.g.position.x, z0 = F.g.position.z; F.walk = { x0, z0, x1: n[0], z1: n[1], k: 0, t: Math.max(0.05, Math.hypot(n[0] - x0, n[1] - z0) / WALK) }; }
    }
    stepFigure(F, dt); if (!a.way && !F.walk && a.q.arms) arms[a.q.arms](F, F.gest || 0);
  }
}
const _a = new THREE.Vector3(), _pole = new THREE.Vector3(), _was = [new THREE.Quaternion(), new THREE.Quaternion()];
function across(arm, side, x, y, z, k){   // a hand laid over to the other side of the chest (in the chest's own space), k of the way
  _was[0].copy(arm.sh.quaternion); _was[1].copy(arm.el.quaternion); solveArm(arm, _a.set(x, y, z), _pole.set(side * 0.7, -0.75, -0.1));
  arm.sh.quaternion.slerpQuaternions(_was[0], arm.sh.quaternion.clone(), k); arm.el.quaternion.slerpQuaternions(_was[1], arm.el.quaternion.clone(), k);
}
const arms = {   // laid over how the cast stands (game/cast.js), and let go of by whichever hand is talking
  folded(F, g){
    const R = F.target && F.target.rig; if (!R) return;
    across(R.armL, -1, 0.12, 0.0, 0.24, 1); across(R.armR, 1, -0.13, -0.05, 0.29, 1 - clamp(g * 1.3, 0, 1)); R.torso.rotation.z += 0.05;
  },
};

/* ---------- every frame, every screen ---------- */
export function updateTrail(dt, guest){
  if (!(dt > 0)) return;
  if (!T.D){ T.D = entry(); if (!T.D) return; }
  const D = T.D, M = missionState();
  if (!T.at && (Array.isArray(D.at) || !guest && G.calm && !D.in)) here();
  stepKnocks(dt);
  if (!guest && M.o && M.o.kind === 'duel' && M.s && M.s.foe){ const p = M.s.foe.group.position; T.fell = [p.x, p.z, M.s.foe.group.rotation.y]; }
  T.t += dt;
  if (D.in === 'lift') aloft(guest);
  if (G.calm && T.st < DONE || trailOn() || trailAhead()) shared.unlockHold = Math.max(shared.unlockHold || 0, performance.now() + 900);   // (what the chapter hands over waits until it's been found: ui/force-toast.js, ui/ability-card.js)
  if (!guest && trailOn()) run(dt);
  if (!guest && D.hint) hint(D.hint, M, dt);
  if (T.st !== T.was){
    if (T.was === TELL){ give(); }
    if (T.st === GO || T.st === HERE && !T.was) company();
    if (T.st === TELL){ for (const a of T.folk) if (a.way) seat(a); take(); if (D.in === 'lift') MUSIC.setCue('calm'); }   // (the last one's chase is still going)
    if (T.st === DONE) for (const a of T.folk) if (a.q.leaves){ a.going = true; a.way = a.q.leaves.map(q => { spot(q[0], 0, q[1], _p); return [_p.x, _p.z]; }); }
    T.was = T.st;
  }
  // over it while you're on the way there; once you are, only its ring
  if (trailOn() && T.st !== TELL){
    if (!T.mk){ const [x, z] = stands()[0]; spot(x, 0, z, _p); T.mk = makeBeacon(_p.x, _p.z, T.at.y, COLOR, 1.2); }
    T.mk.userData.beam.visible = T.st === GO; pulseMarker(T.mk, dt, G.gt);
  } else if (T.mk){ removeMarker(T.mk); T.mk = null; }
  if (T.st === TELL) tell();
  if (T.K) T.K.step(dt, { st: T.st, t: T.t, me: T.me && mySlot() === 0 });
  stepFolk(dt);
}
export function clearTrail(){
  give(); if (T.mk) removeMarker(T.mk); for (const a of T.folk) dropFigure(a.F); if (T.K && T.K.end) T.K.end(); clearKnocks();
  Object.assign(T, FRESH());
}

/* ---------- for the HUD, by way of the calm (game/aftermath.js) ---------- */
export const trailHud = () => trailOn() ? { title: T.D.go.label, status: T.st === GO ? T.D.go.to : T.st === HERE ? T.D.status : '' } : null;
export function trailTarget(){ if (!trailOn() || T.st === TELL || !T.at) return null; const [x, z] = stands()[0]; return spot(x, 0, z, _q); }

/* ---------- co-op ---------- */
export const trailSnap = () => T.st || T.at && T.D.at === 'foe' ? [T.st, r2(T.t), r2(T.at.x), r2(T.at.z), r2(T.at.yaw)] : undefined;
export function trailSync(w){
  if (!w){ if (T.st) clearTrail(); return; }
  T.D = T.D || entry(); if (!T.D) return;
  if (!T.at){ if (Array.isArray(T.D.at)) here(); else place([w[2], w[3], w[4]]); }
  if (T.st !== w[0]){ T.i = -1; T.t = w[1]; } else if (Math.abs(T.t - w[1]) > 0.4) T.t = w[1];
  T.st = w[0];
}
// tests and pictures (window.GAME.trail)
export const trailApi = { state: () => T, start: trailStart, skip: trailSkip, go, plan, DONE, book: TRAIL };

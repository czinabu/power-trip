// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A SCENE IN YOUR HANDS: a short piece of the story on the field with the hero in it, told in beats (game/beats.js) that wait for
// him where there is something to do. The Jedi's story has four (game/pages.js, game/last-ship.js, game/dock.js, game/dawn.js):
// each says what it is in one place, and this plays it, the same way on every screen of a party.
//
//   sceneBook(id, make)     make(arg, S) → what it is, on this screen:
//        D        { beats, shots, gap, you: [x, y | null, z, yaw], party: [[x, y, z] …], out: [x, z, yaw] }, in its own frame A
//        A        that frame: { x, y, z, yaw }
//        act(what, late)   a beat's `act`: do it (late: how many seconds ago it should have been done)
//        step(dt)          every frame of it · wait(b): true for as long as a beat marked `wait` isn't done
//        armed             what the hero has in his hands stays there · noSkip: F isn't free to go past this · skipTo(P): F goes only as far as this
//        lens(camera, dt)  its own lens, in place of the shots
//        end(played)       it is put away (played: to its end, or past it) · after(): every screen, once the hero is his own again · done(): the host, after that: what comes next
//   playInHand(id, arg)     the host (or alone) starts it; the guests' screens start their own of it
//   D.then { key: beats }: what comes after an answer. S.branch(key) lays one of them on the end of the list, on every screen
//   S        what a stage is handed: at(x, y, z) in the world, stand(…), fill (how far a hold has got), mine (this hero's hands are the ones)
//
// HOLD F goes past what is left of it, whenever F has nothing else to do. A beat nobody answers does itself in the end, so
// nobody is stuck in it. Co-op: the host has the clock and the hands; a guest off his clock comes to it, and if the host
// goes, a guest's own scene runs out by itself.

import * as THREE from 'three';
import { G, shared, player, keys } from '../state.js';
import { clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { net, connected } from '../net/session.js';
import { partnerPuppet } from '../net/partner.js';
import { groundAt } from '../world/collision.js';
import { spendF } from '../engine/input.js';
import { offerWork, takeCall, workFill } from './handwork.js';
import { comms, dropComms, commsSpeaker } from './story.js';
import { roomFor } from './clearing.js';
import { layBeats, stepBeats, inFrame, lensTo } from './beats.js';
import { holdHero, freeHero } from './held.js';
import { castSpots } from './cast.js';
import { allies } from '../allies/squad.js';
import { getUp } from './revive.js';
import { tell, onTold, follows as led } from './story-wire.js';

const TAG = 'inhand', SKIP = 1.0, LOST = 6, CLEAR = 1.15;   // CLEAR: m the squad keeps from everybody in it · SKIP: s of F to go on · LOST: s without a word before a guest finishes it alone
const ASK = { call: [12, 9], hold: [14, 10] }, SELF = 2.5;   // s a beat waits for your hands, alone and in a party · a hold does itself over the last of them
const BOOK = {};
const FRESH = () => ({ id: null, arg: null, K: null, D: null, P: null, A: null, t: 0, i: -1, shot: '', shotT: 0, shotD: 1, fill: 0, me: false, led: false, alone: false, quiet: false, skipT: 0, tellT: 0, calm: false, waited: 0, heard: 0, way: null });
const T = FRESH();
let W = null;   // a guest: the host's last word on it, { t, f, at }
const r2 = (n) => Math.round(n * 100) / 100, _p = new THREE.Vector3();

// (two scenes by one name, and the first is never played: said at once, so any test that loads the game fails on it)
export const sceneBook = (id, make) => { if (BOOK[id]) reportError(new Error('two scenes in your hands are called ' + id)); BOOK[id] = make; };
export const inHand = () => T.id;
export const handState = () => T;
const follows = () => T.led && !T.alone;
const slot = () => net.role === 'guest' ? clamp(net.slot || 1, 1, 3) : 0;
const party = () => connected() ? 1 : 0;
const at = (x, y, z, out) => inFrame(T.A, x, y, z, out);
const S = {
  at, stand, get A(){ return T.A; }, get t(){ return T.t; }, get fill(){ return T.fill; }, set fill(v){ if (!follows()) T.fill = v; }, get follows(){ return follows(); }, get mine(){ return T.me && slot() === 0; }, get me(){ return T.me; }, get slot(){ return slot(); }, get shot(){ return T.shot; }, get speaker(){ return commsSpeaker(); },
  get doer(){ return follows() ? partnerPuppet(0) : player; }, get way(){ return T.way; }, branch: (way) => { if (!follows()) branch(way); },
};

export function playInHand(id, arg = null){
  if (T.id || !BOOK[id] || G.mode !== 'play' || led()) return false;
  if (!begin(id, arg, false)) return false;
  send(true); return true;
}
function begin(id, arg, asGuest){
  Object.assign(T, FRESH(), { id, arg, led: asGuest, calm: G.calm });
  let K = null; try { K = BOOK[id](arg, S); } catch(e){ reportError(e); }   // (one that can't be staged is one that isn't played: every caller goes on without it)
  if (!K){ Object.assign(T, FRESH()); return false; }
  Object.assign(T, { K, D: K.D, A: K.A, }); T.P = lay(K.D.beats);
  if (player.downed) getUp(player.downed, 'home');
  if (!K.armed) G.calm = true; T.me = player.hp > 0 && !player.downed;
  holdHero((camera, dt) => { if (T.K && T.K.lens) return T.K.lens(camera, dt); const s = T.D && (T.D.shots[T.shot] || T.D.shots[T.P.beats[0].shot]); if (s) lensTo(camera, T.A, s, T); }, { ride: true, ease: !K.ready && !K.armed, armed: !!K.armed });
  if (T.me){ const k = slot(), [x, y, z, yaw] = k ? partySpot(k) : T.D.you; stand(x, y, z, yaw ?? (k ? Math.atan2(-x, -z) : Math.PI)); }
  if (K.begin) K.begin();
  for (let i = 0; i < 4; i++) squadClear(0, true);
  return true;
}
// where hero k of a shared run stands while it plays: the scene's own mark for him, or well back from it if it has none
const partySpot = (k) => { const P = T.D.party, [x, , z] = T.D.you; return (P && (P[k - 1] || P[0])) || [x + (k === 2 ? -2.2 : 2.2), null, z - 3 - (k > 2 ? 2 : 0)]; };
// stood in the frame, facing yaw in it (between one lens and the next, so nobody sees him moved)
function stand(x, y, z, yaw){
  at(x, y || 0, z, _p); const p = playerPos(); p.set(_p.x, y == null ? groundAt(_p.x, _p.z, T.A.y + 1) : _p.y, _p.z);
  player.vy = 0; player.grounded = true; player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.faceYaw = player.group.rotation.y = G.yaw = T.A.yaw + yaw; G.pitch = -0.04;
}
// the squad is still about while it plays, and its people were put down where the squad may be standing: whoever is in somebody's
// place gives it up, at once as the picture opens or a beat puts somebody down (jump) and as fast as he comes in between (the squad runs to its places). One who has been
// told where to stand (a.ord: bodies.js squadAt) only gives way to somebody he would be standing in, and faster than he can run: he is on his way there. A guest's squad is the host's
function squadClear(dt, jump){
  const all = allies.filter(a => !a.net && a.group.visible && a.state !== 'down'); if (!all.length) return;
  const cast = castSpots(); if (T.me) cast.push(playerPos());
  for (const a of all){
    const p = a.group.position, need = a.ord ? CLEAR * 0.6 : CLEAR, most = jump ? 9 : (a.ord ? 14 : 6) * dt; let mx = 0, mz = 0;
    for (const q of [...cast, ...all.filter(o => o !== a).map(o => o.group.position)]){
      const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d >= need || Math.abs(p.y - q.y) > 1.5) continue;
      const k = need - d; mx += d > 0.01 ? dx / d * k : k; mz += d > 0.01 ? dz / d * k : 0;
    }
    const m = Math.hypot(mx, mz); if (!m) continue;
    const s = Math.min(1, most / m), x = p.x + mx * s, z = p.z + mz * s;
    if (Math.abs(groundAt(x, z, p.y + 0.6) - p.y) < 0.6){ p.x = x; p.z = z; }
  }
}
// (tests: how near the squad is to anybody in the scene, m)
const squadGap = () => { let d = 99; for (const a of allies) if (a.group.visible && a.state !== 'down') for (const q of castSpots()) if (Math.abs(q.y - a.group.position.y) < 1.5) d = Math.min(d, Math.hypot(q.x - a.group.position.x, q.z - a.group.position.z)); return d; };
// it is over, one way or another: the hero is his own again
const lay = (list) => layBeats(list.map(b => b.ask && !b.for ? { ...b, for: ASK[b.hold ? 'hold' : 'call'][party()] } : b), T.D.gap);
// the answer it was waiting for: what comes of it goes on the end
function branch(way){ if (!T.id || T.way || !T.D.then || !T.D.then[way]) return; T.way = way; T.P = lay([...T.D.beats, ...T.D.then[way]]); T.tellT = 0; }
function putAway(played = false){
  const { K, D, me } = T; dropComms(TAG); if (K.end) K.end(played);
  player.kneel = player.touch = player.grip = player.sit = null; if (me && D.out) stand(D.out[0], null, D.out[1], D.out[2]);
  freeHero(); G.calm = T.calm; Object.assign(T, FRESH());
}
export function clearInHand(){ W = null; if (T.id) putAway(); }
function finish(){
  const { K, led: guest } = T; T.quiet = true; T.t = T.P.end; T.fill = 1; stepBeats(T.P, T, beat); T.quiet = false;
  putAway(true); if (K.after) K.after(); if (!guest){ tell('hand', 0); if (K.done) K.done(); }
}

const beat = (b) => {
  if (b.ask) T.fill = 0; if (b.ask || b.wait) T.waited = 0;
  if (b.act && T.K.act) T.K.act(b.act, T.t - b.t0);
  if (b.say && !T.quiet && !T.led) comms([{ who: b.who, say: b.say, from: b.from, rival: !!b.rival }], { now: true, brisk: true, tag: TAG });
};
// it is waiting for a hand
const asking = () => { const b = T.P && T.P.beats[T.i]; return b && b.ask && T.t < b.t1 ? b : null; };
function ask(b, dt){
  if (follows()){ T.fill += (clamp(W ? W.f : 0, 0, 1) - T.fill) * Math.min(1, dt * 12); return; }
  const id = T.id + T.i, p = playerPos(), left = b.t1 - T.t;
  if (T.me) offerWork({ id, x: p.x, z: p.z, r: 2, kind: b.hold ? 'hold' : 'call', what: b.ask, time: b.hold && b.time, own: true });
  if (takeCall(id)){ T.fill = 1; T.t = b.t1; T.tellT = 0; return; }
  if (b.hold) T.fill += (Math.max(workFill(id), 1 - left / SELF) - T.fill) * Math.min(1, dt * 16);
  T.fill = clamp(T.fill, 0, 1);
}

// every frame, every screen (main.js), on real time
export function updateInHand(raw){
  if (!T.id) return;
  if (G.mode !== 'play' || T.K.over && T.K.over()) return clearInHand();
  const dt = G.paused || G.skillSelect || G.cutscene ? 0 : raw; if (!(dt > 0)) return;
  T.t += dt; shared.unlockHold = Math.max(shared.unlockHold || 0, performance.now() + 900);   // (whatever has been earned waits: ui/force-toast.js, ui/ability-card.js)
  if (T.led && !T.alone && (!connected() || W && performance.now() - W.at > LOST * 1000)) T.alone = true;   // (the host has gone: what is left of it plays out here)
  if (follows()) hear(); else if (!T.K.noSkip && skipHeld(dt)){ const to = T.K.skipTo ? T.K.skipTo(T.P) : null; if (to == null) return finish(); if (to > T.t){ dropComms(TAG); T.t = to; T.quiet = true; stepBeats(T.P, T, beat); T.quiet = false; } T.tellT = 0; }
  let b = asking(); if (b) ask(b, dt);
  b = T.P.beats[T.i]; if (b && b.wait && T.K.wait && !follows() && T.K.wait(b, T.waited += dt)) T.t = Math.min(T.t, b.t1 - 0.02);
  if (T.t >= T.P.end){ if (!follows()) return finish(); T.t = T.P.end - 0.01; }
  const was = T.i; stepBeats(T.P, T, beat); if (T.K && T.K.step) T.K.step(dt);
  if (T.id) for (let i = T.i === was ? 1 : 4; i--;) squadClear(dt, T.i !== was);
  if (T.id && !T.led && (T.tellT -= dt) <= 0) send();
}
function skipHeld(dt){
  if (keys.f && !asking()) T.skipT += dt; else T.skipT = 0;
  if (T.skipT < SKIP) return false;
  spendF(); return true;
}
// how far HOLD F has got, or null when there is nothing to go past (game/aftermath.js puts the hint up)
export const handHold = () => T.id && !follows() && !T.K.noSkip && !asking() ? T.skipT / SKIP : null;

/* ---------- co-op ---------- */
function send(now){ const b = T.P.beats[T.i]; T.tellT = b && (b.ask || b.wait) ? 0.1 : 0.5; tell('hand', { id: T.id, a: T.arg, t: r2(T.t), f: r2(T.fill), w: T.way, n: now ? 1 : 0 }); }
onTold('hand', (w) => {
  if (!w){ if (T.id && T.led) finish(); W = null; return; }
  if (G.mode !== 'play' || G.cutscene && !T.id) return;
  W = { t: w.t, f: w.f, at: performance.now() };
  if (T.id !== w.id){ if (T.id) putAway(); if (!begin(w.id, w.a, true)) W = null; }
  if (w.w && T.id && !T.way) branch(w.w);
});
function hear(){
  if (!W) return;
  const c = W.t + (performance.now() - W.at) / 1000, off = Math.abs(T.t - c), b = T.P.beats[T.i];
  if (off > 0.4) T.t = c; else if (W.at !== T.heard) T.t += (c - T.t) / 3;
  if (b && (b.ask || b.wait) && W.t < b.t1 - 0.01) T.t = Math.min(T.t, b.t1 - 0.02);   // (his hands aren't done yet)
  if (!asking()) T.fill += (clamp(W.f, 0, 1) - T.fill) * 0.25;
  T.heard = W.at;
}
// tests and pictures (window.GAME.hand)
export const handApi = { state: () => T, play: playInHand, clear: clearInHand, finish, book: BOOK, room: roomFor, squadGap };

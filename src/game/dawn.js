// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ONE YEAR LATER: the end of the Jedi's story, which you walk into (data/dawn.js has the words, the lenses and who is there). It
// stands where the other stories have their last look at the hero (game/campaign.js campaignWon), in front of the same card, as
// the Mandalorian's way home does (game/homecoming.js).
//
//   CUT    the last picture of Exegol stops, and Ilsa's run is heard over it on two practice blades: one, two, and wait for it. The
//          temple court is built under it, and the third one is the morning
//   WALK   in through the pilgrim gate, with her blade in your hand. You are still you: up to the class, past whoever is there
//   CLASS  the last scene in your hands (game/in-hand.js): with her, or with the younglings and her blade
//   DONE   the story's last card comes up over it, and the results after. The class goes on behind them until you go
//
// HOLD F goes on to the next of them. Nothing here waits for ever.
//
// Co-op: every screen builds the morning for itself and plays all of it, the host's hero with the class and everybody else stood
// round it. The scene is the host's (game/in-hand.js); how far he is in the rest is told ('dawn', game/story-wire.js). If he
// goes, a guest finishes it alone.

import * as THREE from 'three';
import { G, shared, player, enemies, keys } from '../state.js';
import { scene } from '../engine/renderer.js';
import { clamp, V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { connected } from '../net/session.js';
import { partnerPuppet } from '../net/partner.js';
import { buildArena } from '../world/arena.js';
import { groundAt } from '../world/collision.js';
import { freezePicture, cutTo, templeDoors } from '../world/doorway.js';
import { swingGate, gateSpots } from '../world/pilgrim-gate.js';
import { clearSquad } from '../allies/squad.js';
import { heroDeflect } from '../allies/hero-ally.js';
import { bringMate, mate, sendOff } from '../allies/company.js';
import { dropFinale, dropFinalePuppet } from '../boss/finale.js';
import { removeEnemy } from '../enemies/cleanup.js';
import { settleCloth } from '../player/model/cloth.js';
import { toggleBlade, bladeUnlit, wakeBlade, hiltInHand } from '../player/holster.js';
import { practiceHilt } from '../world/keepsake-props.js';
import { qualityLevel } from '../engine/quality.js';
import { sparks } from '../fx/ink.js';
import { floater } from '../fx/floaters.js';
import { MUSIC } from '../audio/music.js';
import { S as SFX } from '../audio/sfx.js';
import { knockSound } from '../audio/knock.js';
import { spendF } from '../engine/input.js';
import { moveOnHint, moveOnWords } from '../ui/moveon.js';
import { SWING_PATTERNS } from '../data/stances.js';
import { storyHero } from '../data/campaign.js';
import { ILSA_FIGHTS } from '../data/campaign-jedi.js';
import { FOLK_LOOKS, folkFigure } from '../data/temple-folk.js';
import { CHILDREN } from '../data/roll-call.js';
import { COUNT } from '../data/ilsa.js';
import { interactReady } from './interact.js';
import { makeBeacon, pulseMarker, removeMarker, nearHero } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { comms, dropComms, commsBusy } from './story.js';
import { inFrame, lensTo } from './beats.js';
import { holdHero, freeHero } from './held.js';
import { getUp } from './revive.js';
import { answer, storyWords } from './choices.js';
import { makeFigure, heroFigure, stepFigure, dropFigure, drawBlade } from './cast.js';
import { sceneBook, playInHand, inHand } from './in-hand.js';
import { tell, onTold, follows as led } from './story-wire.js';
import { DAWN as D, DAWN_LEVEL } from '../data/dawn.js';

export const CUT = 1, WALK = 2, CLASS = 3, DONE = 4;
const ID = 'dawn', TAG = 'dawn', SKIP = 1.0;
const FRESH = () => ({ st: 0, t: 0, then: null, room: null, A: null, way: 'spared', cut: null, mk: null, skipT: 0, tellT: 0, born: 0, alone: false, C: null, said: null, hilt: null, held: false });
const H = FRESH();
let W = null;   // a guest: the host's last word, { s, at }
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const follows = () => led() && connected() && !H.alone;
const at = (x, y, z, out = _p) => inFrame(H.A, x, y, z, out);
export const dawnState = () => H;

/* ---------- it begins (game/campaign.js campaignWon) ----------
   then: the story's last card. False when it isn't this story's to tell */
export function dawn(then){
  if (H.st || G.mode !== 'play' || storyHero() !== D.story) return false;
  Object.assign(H, FRESH(), { st: CUT, then, way: answer(D.choice) === 'struck' ? 'struck' : 'spared', born: performance.now(), room: shared.arenaGroup });
  if (player.downed) getUp(player.downed, 'home');
  G.spawnQueue.length = 0; G.calm = true; G.slowmo = 1; G.slowmoT = 0;
  H.cut = { kept: freezePicture(), t: 0, at: performance.now(), n: 0, k: 0, built: 0 };
  return true;
}
const over = () => G.mode === 'menu' || G.hub || H.st > CUT && shared.arenaGroup !== H.room;
export function clearDawn(){
  W = null; if (!H.st) return;
  if (H.mk) removeMarker(H.mk); if (H.C) H.C.drop(); dropHilt(); sendOff(ILSA_FIGHTS.name);
  if (H.held){ player.touch = null; freeHero(); } player.pose = null; cutTo(); moveOnHint(null); dropComms(TAG); G.calm = false; caption(false); Object.assign(H, FRESH());
}
function go(st){
  if (H.mk){ removeMarker(H.mk); H.mk = null; }
  Object.assign(H, { st, t: 0, skipT: 0, tellT: 0 });
  if (st === WALK){ caption(true); H.said = new Set(); }
  if (st === CLASS) dropComms(TAG);
  if (st === DONE){ moveOnHint(null); hold(); const f = H.then; H.then = null; if (f) f(); }
}
// the picture it ends on, and it stays up for as long as the last pages do
function hold(){
  if (H.held) return; H.held = true; const D0 = D.scenes[H.way], s = D0.shots.wide, S = { t: 1, shotT: 0, shotD: 1 };
  holdHero((camera) => lensTo(camera, H.A, s, S), { ride: true, ease: true, armed: true });
  const [x, , z, yaw] = H.way === 'spared' ? [0.85, 0, 0.1, 0] : D0.you; stand(x, z, yaw); player.touch = null;
}

/* ---------- the cut ---------- */
function cut(dt){
  const c = H.cut, C = D.cut; c.n++; c.t = Math.max(c.t + dt, (performance.now() - c.at) / 1000);   // (building it takes a second, and her count goes on)
  while (c.k < C.hits.length && c.t >= C.hits[c.k]){ wood(1, c.k); c.k++; }
  if (!c.built){ if (c.n > 2 && c.k >= C.hits.length){ build(); c.built = c.n; } return; }
  if (H.C) H.C.step(dt);   // (drawn a few times under the picture first)
  if (c.n - c.built >= C.frames && (c.t >= C.third || !c.kept)){ cutTo(); wood(1.2, 2); go(WALK); }
}
// two practice blades meeting
function wood(v, k = 0){ knockSound('hull', null, 0.5 * v, k); }
function build(){
  for (const e of enemies) removeEnemy(e); enemies.length = 0; if (G.coopGuest) dropFinalePuppet(); else dropFinale();
  clearSquad(); buildArena(DAWN_LEVEL); shared.opening.stop(); H.room = shared.arenaGroup;
  const g = gateSpots(), [x, z] = D.at; H.A = { x, y: groundAt(x, z, 1), z, yaw: Math.PI };
  swingGate(1, true); for (const h of (templeDoors() || { hinges: [] }).hinges) h.g.rotation.y = h.sx * 1.45;   // (both of them open: it is that sort of morning)
  H.C = company(g); takeHilt();
  if (player.hp > 0){ const p = playerPos(), k = led() ? 1 : 0; p.set(k * 1.6, 0, g.z + D.walk.from - k); p.y = groundAt(p.x, p.z, 1); face(0); if (!led()) hiltInHand(); }
}
function face(yaw){ player.vy = 0; player.grounded = true; player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.faceYaw = player.group.rotation.y = G.yaw = yaw; G.pitch = -0.04; }
function stand(x, z, yaw){ if (!(player.hp > 0)) return; at(x, 0, z, _q); const p = playerPos(); p.set(_q.x, groundAt(_q.x, _q.z, H.A.y + 1), _q.z); face(H.A.yaw + yaw); }

/* ---------- her practice blade, in the hand of whoever has it (the host's hero, on every screen) ---------- */
const doer = () => led() && !H.alone ? partnerPuppet(0) : player;
function takeHilt(){
  const m = doer(), root = m && m.saberBladeRoot; if (!root || H.hilt && H.hilt.root === root) return;
  dropHilt(); const keep = new Set([m.blade && m.blade.blade, m.blade && m.blade.glow, m.blade && m.blade.light, ...(m.blade && m.blade.staff ? [m.blade.staff.hilt] : [])]), off = [];
  for (const o of root.children) if (!keep.has(o) && o.visible){ o.visible = false; off.push(o); }
  const g = practiceHilt(); root.add(g); H.hilt = { root, g, off };
}
function dropHilt(){
  const h = H.hilt; if (!h) return; H.hilt = null; h.root.remove(h.g); for (const o of h.off) o.visible = true;
}

/* ---------- who is there ---------- */
// her run, as a child does it: arms and body at each count (radians: right shoulder x y z, elbow · left shoulder x y z, elbow · turn, lean)
const POSES = {
  guard: [-0.95, -0.15, -0.25, -0.85, -0.85, 0.35, 0.35, -1.05, 0, 0], one: [-0.75, 0.6, -0.25, -0.3, -0.6, 0.65, 0.3, -0.75, 0.45, 0.06],
  two: [-0.8, -0.75, -0.3, -0.3, -0.6, -0.1, 0.4, -0.95, -0.45, 0.06], up: [-2.6, -0.1, -0.25, -0.7, -2.35, 0.25, 0.3, -0.95, 0, -0.07],
  three: [-0.8, 0, -0.2, -0.15, -0.65, 0.35, 0.3, -0.5, 0, 0.2], rest: [-0.3, 0, 0.12, -0.35, 0.02, 0, -0.15, -0.25, 0, 0], cheer: [-2.8, 0.1, 0.3, -0.25, -2.7, 0, -0.35, -0.3, 0, -0.1],
};
const QUICK = 0.15;   // s a cut takes
function runAt(t, R){   // the two poses it is between at t, and how far
  const K = [[R.one, 'one', QUICK], [R.two, 'two', QUICK], [R.up, 'up', 0.35], [R.three, 'three', 0.12], [R.three + 0.8, 'guard', 0.5]];
  let was = 'guard', now = 'guard', k = 1; for (const [t0, p, d] of K) if (t >= t0){ was = now; now = p; k = smooth((t - t0) / d); }
  return [was, now, k];
}
function posed(R, a, b, k, wob = 0){
  const A = POSES[a], B = POSES[b], v = (i) => A[i] + (B[i] - A[i]) * k;
  R.armR.sh.rotation.set(v(0) + wob, v(1), v(2)); R.armR.el.rotation.set(v(3), 0, 0); R.armL.sh.rotation.set(v(4) + wob, v(5), v(6)); R.armL.el.rotation.set(v(7), 0, 0);
  R.torso.rotation.set(v(9), v(8), 0);
}
function company(gate){
  const spared = H.way === 'spared', low = qualityLevel() === 'low', C = D.class, kids = [], folk = [], run = spared ? D.run : D.fast;
  const put = (F, [x, z], yaw) => { at(x, 0, z, _q); F.g.position.set(_q.x, groundAt(_q.x, _q.z, H.A.y + 1), _q.z); if (yaw != null) F.g.rotation.y = H.A.yaw + yaw; };
  C.seeds.forEach((seed, i) => {
    if (low && i >= C.more) return; const look = FOLK_LOOKS.pupil, child = i === C.pell ? CHILDREN.pell : i === C.early ? CHILDREN.joss : null, target = heroFigure(child ? { ...folkFigure('pupil', 0), look: { jedi: child.look } } : folkFigure('pupil', seed));
    const F = { name: child ? child.who : '', g: target.group, target, kind: 'hero', own: true, scale: look.scale, walk: null, talk: false, look: null, t: seed * 1.7 + i, gest: 0, turn: 0, sort: 'pupil', seed, child: true, busy: true };
    F.g.scale.setScalar(F.scale * (child ? child.size : 0.94 + (i * 7 % 5) * 0.035)); F.grip = { L: 1, R: 1 }; drawBlade(target, true);
    put(F, C.rows[i], Math.PI); scene.add(F.g); F.g.userData.noBake = true; stepFigure(F, 1 / 60); F.target.vis.updateWorldMatrix(true, true); settleCloth(F.target, 1);
    kids.push({ F, i, lag: i === C.early ? 0 : 0.03 + (i * 37 % 11) * 0.012 });
  });
  const nobody = !!D.gone[H.way] && answer(D.gone[H.way]) === 'struck', teacher = nobody ? null : makeFigure(D.teacher[H.way], H.A.x, H.A.z, H.A.yaw, { scene: true }), caller = nobody ? kids.find(q => q.i === C.pell).F : teacher;
  if (teacher && teacher.target){ teacher.busy = true; teacher.grip = { L: 1, R: 1 }; drawBlade(teacher.target, true); }
  for (const w of D.walk.folk){
    const q = { ...w, who: storyWords(w.who) };
    const say = q.teacher ? nobody ? q.alone : q[H.way] : q[[answer(q.by), q.and && answer(q.and)].filter(Boolean).join('-')]; if (say == null) continue;
    let F = caller; if (!q.teacher){
      if (q.gate) _q.set(gate.x + q.at[0], 0, gate.z + q.at[1]); else at(q.at[0], 0, q.at[1], _q);
      F = makeFigure(q.who, _q.x, _q.z, q.gate ? Math.PI : Math.atan2(H.A.x - _q.x, H.A.z - _q.z), { scene: true });
    }
    if (F) folk.push({ F, q, say, who: q.teacher ? nobody ? caller.name : D.teacher[H.way] : q.who, x: F.g.position.x, z: F.g.position.z });
  }
  let t = 0, mode = 'drill', R = run, lap = -1, swung = 0, face = null, lit = true;
  const count = (k) => { if (!caller || !caller.g.visible) return; const p = caller.g.position, me = playerPos(); if (Math.hypot(me.x - p.x, me.z - p.z) < 24) floater(V3(p.x, p.y + 2.6, p.z), COUNT[k], k === 3 ? '#8fd0ff' : '#ffe27a', 'key'); };
  const self = {
    kids, folk, teacher, put, get t(){ return t; }, get mode(){ return mode; },
    // drill: round and round, as they were when you came in · watch: blades down, eyes on the two of you · run: once through, from now · up/cheer/one…: that, and hold it
    set(m, late = 0){ mode = m; t = late; lap = -1; swung = 0; R = m === 'drill' ? run : D.run; },
    look(p){ face = p; },
    step(dt){
      t += dt; const loop = mode === 'drill' || mode === 'class'; if (loop && t >= R.end){ t -= R.end; swung = 0; }
      const beats = [R.one, R.two, R.up, R.three], going = loop || mode === 'run';
      while (going && swung < 4 && t >= beats[swung]){
        if (mode === 'drill' && H.st === WALK && (H.way === 'spared' || swung !== 2)) count(swung);
        if (swung !== 2) SFX.swing('fast', kids[swung % kids.length].F.g.position.clone().setY(1.2)); swung++;
      }
      for (const { F, i, lag } of kids){
        F.talk = !!F.name && commsSay(F.name); F.look = null; stepFigure(F, dt); const wob = Math.sin(G.gt * 23 + i * 2) * 0.014;
        if (going){ const early = i === C.early && H.way === 'spared' && mode === 'drill' ? { ...R, three: R.up + 0.55 } : R, [a, b, k] = runAt(t - lag, early); posed(F.target.rig, a, b, k, b === 'up' ? wob : 0); }
        else if (mode === 'cheer'){ posed(F.target.rig, 'rest', 'cheer', smooth(t / 0.25)); F.g.position.y = groundAt(F.g.position.x, F.g.position.z, 1) + Math.max(0, Math.sin(t * 9 + i * 1.3)) * 0.13 * (t < 2.4 ? 1 : 0); }
        else if (POSES[mode]) posed(F.target.rig, F.was || 'rest', mode, smooth((t - lag * 1.6) / 0.22), mode === 'up' ? wob : 0);
        if (face && F.target.rig.head){ const p = F.g.position, d = Math.atan2(face.x - p.x, face.z - p.z) - F.g.rotation.y, w = Math.atan2(Math.sin(d), Math.cos(d)); F.target.rig.head.rotation.y = clamp(w, -0.9, 0.9) * -0.8; }
      }
      const me = playerPos();
      for (const q of folk){ const F = q.F; if (F === caller) continue; F.talk = commsSay(q.who); F.look = Math.hypot(me.x - q.x, me.z - q.z) < 9 && H.st === WALK ? me : at(0, 1.5, 1.2, _q).clone(); stepFigure(F, dt); }
      if (teacher && teacher.g.visible){ teacher.talk = commsSay(teacher.name); teacher.look = null; stepFigure(teacher, dt); if (teacher.busy){ if (going){ const [a, b, k] = runAt(t + 0.05, R); posed(teacher.target.rig, a, b, k); } else { const m = mode === 'guard' ? mode : 'rest'; posed(teacher.target.rig, m, m, 1); } } }
    },
    // your own hero, in step with the class: the same moves on the same count
    you(R0){
      const T = teacher && teacher.target && teacher.target.rig; if (!T) return;
      for (const a of ['armR', 'armL']) for (const j of ['sh', 'el', 'wr']) R0[a][j].quaternion.copy(T[a][j].quaternion);
      for (const j of ['torso', 'chest', 'head']) R0[j].quaternion.copy(T[j].quaternion);
      if (player.saberHand && !player.unlit){ const h = teacher.target.saberHand.userData.held; player.saberHand.position.copy(h.p); player.saberHand.quaternion.copy(h.q); }
    },
    // the blades of all of them, out or lit at once
    light(on, late = 0){ if (on === lit) return; lit = on; for (const { F } of kids){ const b = F.target.blade; if (b) b.blade.visible = b.glow.visible = on; } if (on && late < 0.6) SFX.ignite('ataru', kids[0].F.g.position); },
    pose(m, late = 0){ for (const q of kids) q.F.was = POSES[mode] ? mode : 'rest'; self.set(m, late); },
    drop(){ for (const q of kids) dropFigure(q.F); for (const q of folk) if (q.F !== caller) dropFigure(q.F); if (teacher) dropFigure(teacher); },
  };
  return self;
}
let S = null, saying = null;   // S: the scene at the class, while it is on (its speaker)
const commsSay = (who) => S ? S.speaker === who : !!saying && saying.who === who && G.gt < saying.till;

/* ---------- the walk ---------- */
function walk(dt){
  const [x0, z0] = D.walk.to; at(x0, 0, z0, _p); const x = _p.x, z = _p.z;
  if (!H.mk) H.mk = makeBeacon(x, z, H.A.y, D.color, 1.2);
  const me = playerPos(), h = nearHero(x, z).pos, d = Math.hypot(h.x - x, h.z - z); H.mk.userData.beam.visible = Math.hypot(me.x - x, me.z - z) > 7; pulseMarker(H.mk, dt, G.gt);
  if (!led() || H.alone) for (const q of H.C.folk){
    if (!q.say || H.said.has(q) || commsBusy() || Math.hypot(me.x - q.x, me.z - q.z) > q.q.r) continue;
    H.said.add(q); saying = { who: q.who, till: G.gt + 3 }; comms([{ who: q.who, say: q.say }], { brisk: true, tag: TAG });
  }
  offerWork({ id: ID, x, z, r: D.walk.reach, kind: 'call', what: H.way === 'spared' ? 'hers' : 'class', own: !follows() });
  if (!follows() && (takeCall(ID) || H.t > D.walk.by[connected() ? 1 : 0])) begin();
}
function begin(){ go(CLASS); if (!playInHand(ID)) go(DONE); }

/* ---------- with the class ---------- */
sceneBook(ID, (_, s) => {
  const C = H.C, X = D.scenes[H.way]; if (H.st < WALK || H.st === DONE || !C) return null;
  if (H.st !== CLASS) go(CLASS); S = s; const spared = H.way === 'spared', ilsa = () => mate(ILSA_FIGHTS.name), at2 = (x, y, z, out) => s.at(x, y, z, out);
  let st = 'meet', hitAt = -1, hitV = 0, early = false, waitAt = 0;
  // your own cut: a real one, with nobody to land on
  const swing = (step, dir, kind) => { if (s.mine && G.hero === 'jedi'){ player.touch = null; const dur = step === 2 ? 0.55 : 0.44; player.deflectAnim = null; player.atkT = dur; player.swing = { t: 0, at: G.gt, applied: true, step, dur, pat: SWING_PATTERNS[dir], dir: dir === 'forward' ? 'neutral' : dir, h: null, back: false }; } SFX.swing(kind); };
  const meet = (v) => { hitAt = 0.19; hitV = v; };
  const say = (who, line) => { if (line && !s.follows) comms([{ who, say: line }], { now: true, brisk: true, tag: TAG }); };
  // she takes the class again: the one who fought you goes, and the one who was teaching it is back, next to you
  const beside = () => { sendOff(ILSA_FIGHTS.name); if (C.teacher){ C.put(C.teacher, [-0.85, 0.1], 0); C.teacher.g.visible = true; } };
  const rows = () => { for (const q of C.kids) C.put(q.F, D.class.rows[q.i], Math.PI); };
  return {
    D: X, A: H.A, armed: true, get noSkip(){ return st === 'wait' && spared; },
    begin(){
      if (s.mine) hiltInHand(); else if (s.me && !bladeUnlit()) toggleBlade();
      if (spared){   // the class makes a ring; and she is here in the flesh, with a blade that can meet yours
        for (const q of C.kids){ const [x, z] = D.class.ring[q.i]; C.put(q.F, [x, z], Math.atan2(-x, 1.1 - z)); }
        if (C.teacher) C.teacher.g.visible = false; if (!s.follows){ const a = bringMate(ILSA_FIGHTS, H.A.x, H.A.z, H.A.yaw); if (a) herself(a); }
      } else if (C.teacher){ const [x, z, yaw] = D.aside; C.put(C.teacher, [x, z], yaw); C.teacher.busy = false; C.teacher.grip = null; drawBlade(C.teacher.target, false); }
      C.light(false); C.pose('rest', 1); C.look(at2(0, 1.8, spared ? 1.1 : 0, new THREE.Vector3()));
    },
    act(what, late){
      if (what === 'guard'){ st = 'guard'; if (s.me && !s.slot) wakeBlade(); player.touch = null; const a = ilsa(); if (a && a.hb) a.hb.S.state.easy = false; if (!spared) C.light(true, late); C.pose(spared ? 'rest' : 'guard', late); }
      if (what === 'one'){ st = 'one'; swing(0, 'right', 'fast'); if (spared) meet(1); else C.pose('one', late); }
      if (what === 'two'){ st = 'two'; swing(1, 'left', 'fast'); if (spared) meet(1.1); else C.pose('two', late); }
      if (what === 'wait'){ st = 'wait'; waitAt = s.t; C.pose('up', late); }
      if (what === 'three'){ st = 'three'; swing(2, 'forward', 'strong'); if (s.mine) s.stand(0, null, D.near, Math.PI); C.pose('rest', late); }
      if (what === 'cheer'){ st = 'cheer'; C.pose('cheer', late); if (s.mine){ player.touch = null; s.stand(...D.apart); } const a = ilsa(); if (a) herself(a); }
      if (what === 'lower'){ st = 'lower'; C.pose('rest', late); C.light(false); if (s.me && !s.slot && !bladeUnlit()) toggleBlade(); }
      // side by side, and the class in its rows again: hers and yours
      if (what === 'class'){ st = 'class'; rows(); C.look(null); C.light(true, late); C.pose('guard', late); if (s.mine){ player.touch = null; s.stand(0.85, null, 0.1, 0); if (G.hero === 'jedi') player.pose = C.you; } beside(); }
      if (what === 'all'){ st = 'all'; C.look(null); C.set('class', late); }
    },
    step(dt){
      if (st === 'wait' && spared && s.mine && keys.f && !early && s.t - waitAt > 0.3){ early = true; spendF(); say(ILSA_FIGHTS.name, D.early.spared); }
      if (hitAt > 0 && (hitAt -= dt) <= 0){ at2(0, 1.62, 1.0, _q); const c = V3(_q.x, _q.y, _q.z), a = ilsa(); SFX.saberHit(c, 0.8 * hitV); sparks(c, 0xd8ecff, 10, 7, { life: 0.32, size: 0.32 }); G.shake = Math.max(G.shake, 0.14); if (a && !a.net) heroDeflect(a, playerPos()); }
      if (s.mine){
        const eye = at2(0, spared ? 1.95 : 1.25, spared ? 0 : 4.4, _p).clone();
        if (st === 'meet') player.touch = { at: at2(...(spared ? D.hers : [-0.3, 1.3, 0.75])).clone(), look: eye, elbow: 0.35, lean: 0.04 };
        else if (st === 'three' && player.atkT <= 0.12) player.touch = { at: at2(...D.point, _p).clone(), look: eye, elbow: 0.5, lean: 0.12 };
        else if (st === 'wait') player.touch = { at: at2(...D.high[H.way].at, _p).clone(), left: at2(...D.high[H.way].left, _q).clone(), look: eye, elbow: 0.8, lean: -0.04 };   // (over his head, clear of his face)
        else if (st === 'cheer' || st === 'lower') player.touch = { look: eye };
      }
    },
    end(played){ S = null; player.touch = null; if (H.st === CLASS && played){ if (spared && st !== 'all'){ rows(); C.look(null); } if (!['all', 'lower'].includes(st)){ C.light(spared); C.set(spared ? 'class' : 'rest', 1); } } },
    after(){ if (H.st === CLASS) go(DONE); },   // (and it holds on to the picture, for the last card to come up over)
  };
});
// how she stands while you talk: your way, and nothing of the fight's in it
function herself(a){ a.hand = () => ({ face: H.A.yaw, still: true }); if (a.hb) a.hb.S.state.easy = true; }

/* ---------- every frame, every screen (main.js), on real time ---------- */
export function updateDawn(raw){
  if (!H.st) return;
  if (over()) return clearDawn();
  const dt = H.st < DONE && (G.paused || G.skillSelect) ? 0 : raw; if (!(dt > 0)) return;
  H.t += dt; if (H.st < DONE) shared.unlockHold = Math.max(shared.unlockHold || 0, performance.now() + 900);
  if (H.st === CUT){ MUSIC.quiet(1); return cut(dt); }
  if (led() && !H.alone && (!connected() || performance.now() - (W ? W.at : H.born) > D.lost * 1000)) H.alone = true;
  takeHilt(); H.C.step(dt);
  if (H.st === WALK){
    if (follows()){ if (W && W.s === DONE) return go(DONE); } else if (skipHeld(dt)) return begin();
    walk(dt);
  }
  if (H.st === CLASS && !inHand() && !follows()) return go(DONE);   // (however it ended)
  if (H.st === CLASS && follows() && W && W.s === DONE && !inHand()) return go(DONE);
  if (!led() && (H.tellT -= dt) <= 0){ H.tellT = 1; tell('dawn', H.st); }
}
onTold('dawn', (s) => { W = { s, at: performance.now() }; });
function skipHeld(dt){
  if (keys.f && !interactReady()) H.skipT += dt; else H.skipT = 0;
  if (H.skipT < SKIP) return false;
  spendF(); return true;
}

/* ---------- for the HUD, by way of the calm (game/aftermath.js) ---------- */
export const dawnHud = () => H.st === WALK ? { title: D.hud.title, status: D.hud.to[H.way] + (follows() ? '' : ' · ' + moveOnWords(H.skipT / SKIP)) } : null;
export function dawnTarget(){ if (H.st !== WALK) return null; const [x, z] = D.walk.to; return at(x, 0, z, _q); }
// where it is, and when, the way a scene has it (styles/helm-view.css)
let cap = null;
function caption(on){
  if (cap) cap.remove(); cap = null; if (!on) return;
  cap = document.body.appendChild(document.createElement('div')); cap.id = 'homeplace'; for (const s of D.where) cap.appendChild(document.createElement('div')).textContent = s;
}
// tests and pictures (window.GAME.dawn)
export const dawnApi = { state: () => H, start: dawn, go, begin, clear: clearDawn, CUT, WALK, CLASS, DONE, data: D };

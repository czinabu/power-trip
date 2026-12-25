// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A WORD WITH ROOK: a stop of a walk with him (game/finding.js STROLL_KIND), told. You press F, and for as long as the two of
// you talk the hero is where the stop wants him, the lens is the stop's, and its beats play one after another (game/beats.js).
// Then he is yours again. All of it is data: a stop's `told` in data/missions-finding.js.
//
//   told: {
//     at       [x, z, yaw] its frame on the map: +z out of it toward the lens, +x to the right of whoever is looking that way
//     rook     [x, z, turn] where he is in it · you: [[x, z, turn], …] where each hero of a party is, yours first
//     out      [x, z, turn] where you are when it is over, looking the way you go next (left out: where you were)
//     shots    { name: { from, to, fov, push } }
//     beats    what happens, in order. Besides what every beat can have (game/beats.js):
//                rook   { at, turn, pose, point, hands: [left, right], lean, glad }   what he does (hands, point: points in the frame)
//                kneel  down to him (false: up again)
//                act    'cut' your hand goes along the plate over his head · 'tap' three knocks on what he has on it ·
//                       'inside' the picture as he has it, in there · 'out' and out of it again
//   }
// HOLD F and the two of you move on (ui/moveon.js).
//
// Co-op: the host has the clock, and it is in the mission's snapshot (wordSnap); each screen plays the beats out of it, with its
// own hero and its own lens in it if he is near enough. Only the host speaks. It is the host's hero who has his hands in it, or,
// if he is off somewhere else, whoever is there (W.who, a party's slot).

import * as THREE from 'three';
import { G, player, keys } from '../state.js';
import { clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { groundAt } from '../world/collision.js';
import { resetCameraRig } from '../engine/camera.js';
import { spendF } from '../engine/input.js';
import { net } from '../net/session.js';
import { partnerPuppet } from '../net/partner.js';
import { interactReady } from './interact.js';
import { comms, dropComms } from './story.js';
import { layBeats, stepBeats, inFrame, lensTo } from './beats.js';
import { holdHero, freeHero } from './held.js';
import { rook, rookAt, rookPose, rookPoint, rookFace, rookReach, rookLook, rookGlad, rookWear, rookUnseen, knock, knuckles, LAND, TAPS } from './rook.js';
import { helmView } from '../ui/helm-view.js';
import { sfx } from '../audio/sfx.js';
import { HEIGHTS } from '../data/rook.js';

const TAG = 'word', NEAR = 14, HOLD = 1.0, GAP = 0.35;   // m: this near, and you are in it too · s of F to move on · s between two lines
const FRESH = () => ({ k: -1, D: null, P: null, A: null, K: null, t: 0, i: -1, shot: '', shotT: 0, shotD: 1, me: false, who: 0, skipT: 0, want: null, quiet: false });
const W = FRESH();
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
const at = (x, y, z, out) => inFrame(W.A, x, y, z, out), guest = () => net.role === 'guest', slot = () => guest() ? clamp(net.slot || 1, 1, 3) : 0;
export const wordOn = () => W.k >= 0;
export const wordState = () => W;

/* ---------- it begins, and it is over ----------
   k: which stop of the walk · D: its `told` · CUT: { start, at } his line on the plate (game/finding.js) */
let CUT = { start(){}, at: () => -1 };
export const bindWord = (cut) => { CUT = cut; };
// (as high as the ground you stand on)
function frame(D){ const [x, z, yaw] = D.at, A = { x, y: 0, z, yaw }, [a, b] = D.you[0]; inFrame(A, a, 0, b, _p); A.y = groundAt(_p.x, _p.z, 1.2); return A; }
const near = (p) => Math.hypot(p.x - W.A.x, p.z - W.A.z) < NEAR, up = () => player.hp > 0 && !player.downed;
const whose = () => up() && near(playerPos()) ? 0 : [1, 2, 3].find(k => { const Q = partnerPuppet(k); return Q && near(Q.group.position); }) || 0;
const place = () => slot() === W.who ? 0 : slot() || W.who;   // which of D.you is ours
export function wordStart(k, D, t = 0, who = null){
  Object.assign(W, FRESH(), { k, D, t, A: frame(D), P: layBeats(D.beats, GAP) });
  W.who = who ?? whose(); dropComms(TAG); put(D.rook); take(); W.K = hands();
}
function over(){
  const D = W.D, me = W.me, first = place() === 0; if (W.K) W.K.end(); helmView(null); dropComms(TAG);
  rookReach(null); rookLook(null); rookPoint(null); rookGlad(0); rookPose('stand'); rookUnseen(false);
  player.kneel = me ? null : player.kneel; Object.assign(W, FRESH()); if (!me) return;
  player.touch = player.grip = null; player._kneel = 0; freeHero();
  if (D.out && first){ W.A = frame(D); stand(...D.out); W.A = null; }
  resetCameraRig();
}
export function clearWord(){ if (wordOn()) over(); }

/* ---------- the two of them ---------- */
function put([x, z, turn = 0], pose = 'still'){ at(x, 0, z, _p); rookAt(_p.x, _p.z, W.A.yaw + turn, { pose }); }
// this screen's hero, stood in the frame (between one lens and the next, so nobody sees him moved)
function stand(x, z, turn){
  at(x, 0, z, _p); playerPos().set(_p.x, groundAt(_p.x, _p.z, W.A.y + 1), _p.z); player.vy = 0; player.grounded = true;
  player.faceYaw = player.group.rotation.y = G.yaw = W.A.yaw + turn; G.pitch = -0.04;
}
const lens = (camera) => { const s = W.D && (W.D.shots[W.shot] || W.D.shots[W.P.beats[0].shot]); if (s) lensTo(camera, W.A, s, W); };
function take(){
  if (!up() || !near(playerPos())) return;
  W.me = true; holdHero(lens, { ride: true, ease: true }); stand(...W.D.you[place()]);
}

/* ---------- what is done in it ---------- */
const BROW = 0.235;   // m from the middle of his head to the front of a bucket on it
function hands(){
  const his = new THREE.Vector3(), eyes = new THREE.Vector3(), L = new THREE.Vector3(), R = new THREE.Vector3(), way = new THREE.Vector3();
  let down = false, cut = -1, tap = -1, struck = false, inside = false, line = null;
  const mine = () => W.me && slot() === W.who;
  function him(q){
    if (q.at) put(q.at, q.pose); else { if (q.turn != null) rookFace(W.A.yaw + q.turn); if (q.pose) rookPose(q.pose); }
    if ('point' in q) rookPoint(q.point ? at(...q.point) : null);
    if ('hands' in q) rookReach(q.hands ? { L: q.hands[0] && at(...q.hands[0]), R: q.hands[1] && at(...q.hands[1]), lean: q.lean || 0, nod: q.nod || 0, open: 0.2 } : null);
    if (q.glad != null) rookGlad(q.glad); if (q.wear) rookWear(true, true);
  }
  // a thin blue flame off the back of his wrist, on the plate
  function flame(k){
    if (!line){ line = new THREE.Mesh(new THREE.ConeGeometry(0.014, 1, 7).translate(0, -0.5, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); line.userData.noBake = true; rook().F.g.parent.add(line); }
    line.visible = k; if (!k) return; const h = Math.hypot(way.x - R.x, way.y - R.y, way.z - R.z); line.position.copy(way); line.lookAt(R); line.scale.set(1 + Math.random() * 0.5, 1 + Math.random() * 0.5, h);
  }
  return {
    beat(b, late){
      if (b.rook) him(b.rook);
      if (b.kneel != null){ down = b.kneel; if (!down && W.me) player.kneel = null; }
      if (b.act === 'cut'){ cut = late; if (mine()) player.grip = { L: 0.3, R: 0.75 }; if (late > 1) CUT.start(true); }
      if (b.act === 'tap'){ tap = late; struck = late > 1; }
      if (b.act === 'inside') inside = true;
      if (b.act === 'out'){ inside = false; tap = -1; }
    },
    step(dt){
      const Q = rook(), g = slot() === W.who ? player.group : (partnerPuppet(W.who) || {}).group; if (!Q) return; const p = Q.F.g.position;
      his.set(p.x, p.y + 1.45, p.z); if (g) eyes.set(g.position.x, g.position.y + (down ? 1.86 : 2.5), g.position.z); if (!Q.point) rookLook(eyes);
      rookUnseen(inside); helmView(inside ? 1 : null, 'bucket');   // (it is he who is looking)
      let touch = null;
      if (cut >= 0){   // up over his head, along it, and down
        cut += dt; const y = HEIGHTS.at(-1); if (cut > 0.45 && !guest()) CUT.start(); const k = clamp(CUT.at(), 0, 1), on = cut > 0.4 && k < 1; at((k - 0.5) * 0.62, y, 0, way); at((k - 0.5) * 0.5 - 0.05, y + 0.07, 0.2, R); flame(on);
        if (cut > 0.4 && cut - dt <= 0.4) sfx(520, 1.1, 'sawtooth', 0.02, 900);
        if (k < 1 || cut < 1.9) touch = { at: R.clone(), look: way.clone(), lean: 0.1, elbow: 0.8 };
      }
      if (tap >= 0){   // (as they are at the end of it all: game/homecoming-forge.js knocking)
        tap += dt; const far = tap > TAPS + 0.4 ? 1 : knuckles(tap), a = Q.yaw, s = Math.sin(a), c = Math.cos(a), k = BROW + 0.09 + far * 0.13; way.set(p.x + s * BROW, p.y + 1.63, p.z + c * BROW);
        if (tap >= LAND && !struck){ struck = true; knock('tin', way, { size: 0.45 }); }
        if (tap < TAPS + 1.6) touch = { at: L.set(p.x + s * k, p.y + 1.63 + far * 0.05, p.z + c * k).clone(), look: his, lean: 0.03, elbow: 0.4 };
      }
      if (!W.me) return;
      if (down) player.kneel = { look: his };
      player.touch = mine() && touch || { look: his };
    },
    end(){ if (line){ line.removeFromParent(); line.geometry.dispose(); line.material.dispose(); } },
  };
}
const beat = (b) => {
  W.K.beat(b, W.t - b.t0);
  if (b.say && !W.quiet && !guest()) comms([{ who: b.who, say: b.say }], { now: true, brisk: true, tag: TAG });
};

/* ---------- every frame, every screen (game/finding.js) ----------
   stops: the walk's, for a guest who has only been told which one it is */
export function updateWord(dt, stops){
  if (guest()){
    const w = W.want; if (!w || !stops || !stops[w[0]]){ if (wordOn()) over(); return; }
    if (W.k !== w[0]) wordStart(w[0], stops[w[0]].told, w[1], w[2]); else if (Math.abs(W.t - w[1]) > 0.4) W.t = w[1];
    W.want = w;
  }
  if (!wordOn() || !(dt > 0)) return;
  W.t += dt;
  if (!guest()){
    if (keys.f && !interactReady()) W.skipT += dt; else W.skipT = 0;
    if (W.skipT >= HOLD){ spendF(); W.quiet = true; W.t = W.P.end; }
  }
  stepBeats(W.P, W, beat); W.K.step(dt);
}
// (the host: every word of it said, and it is time to go on)
export function wordDone(){ if (!wordOn() || W.t < W.P.end) return false; over(); return true; }
// how far the hold to move on has got, or null (ui/moveon.js, by way of game/aftermath.js)
export const wordHold = () => wordOn() && !guest() && W.me ? W.skipT / HOLD : null;
export const wordSnap = () => wordOn() ? [W.k, Math.round(W.t * 100) / 100, W.who] : 0;
export function wordSync(w){ W.want = w || null; }

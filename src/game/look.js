// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOOK: hold O (a pad: LB + D-pad right) and, with nobody right on you, the view swings round to where you are meant to go, beside
// the card that says what to do there (ui/objective-view.js). Let go and it comes back. You asked for it, so it works in every
// CAMERA style; on COMFORT, or with a system set to move less, it cuts there and back instead of turning.
//
// Only the picture turns (like a place's first picture, game/first-picture.js): the hero keeps their heading, and whatever aims
// does it down the play camera. Two ways to keep the view: turn it yourself while it looks, or set off from standing while it does.

import * as THREE from 'three';
import { G, shared, player, keys, enemies, bossUp } from '../state.js';
import { LOOK_BUTTON as B } from '../data/look.js';
import { camItself } from '../data/camera-style.js';
import { playerPos } from '../player/helpers.js';
import { objectiveViewHeld } from '../ui/objective-view.js';
import { compassMarks } from '../ui/compass.js';
import { cameraClearance } from '../world/camblock.js';
import { resetCameraRig } from '../engine/camera.js';
import { cancelGlance } from './glance.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const flat = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

/* where there is to look, { x, z, y? } or null: your own waypoint, then the objective, then a boss or the lane a wave is coming down,
   then (out in a zone) the nearest place still to find, then whoever is left to fight */
export function lookSpot(){
  const pp = playerPos(), M = compassMarks(), far = (m) => flat(m, pp) > B.near;
  const nearest = (l) => l.filter(far).sort((a, b) => flat(a, pp) - flat(b, pp))[0];
  for (const kind of ['pin', 'obj', 'threat', 'part']){ const m = nearest(M.filter(k => k.kind === kind)); if (m) return m; if (kind === 'obj' && M.some(k => k.kind === 'obj')) return null; }   // (standing on it already)
  if (G.hub || G.zone || G.training || G.sandbox) return null;
  return nearest(enemies.filter(e => !e.dead && !e.converted && e.group).map(e => e.group.position)) || null;
}
// somebody right on you: a boss, a foe within arm's reach or winding up at you, a blow given or taken a moment ago. (Looser than a
// fight, player/mobility.js inCombat: with foes across the yard it is your call to look away, and one key brings you back)
function pressed(){
  if (bossUp() || G.gt - (player.lastHurt ?? -9) < B.calm || G.gt - (player.lastStrikeT ?? -9) < B.calm) return true;
  const pp = playerPos();
  return enemies.some(e => !e.dead && !e.converted && e.group && e.state !== 'spawn' && (flat(e.group.position, pp) < B.reach || (e.state === 'windup' && !e.allyTgt && flat(e.group.position, pp) < B.shot)));
}
// is the view free to look away? Not with somebody on you, a foe locked, down the sights, or with the lens already doing something else
const free = () => G.mode === 'play' && !G.cutscene && !G.paused && !G.cardUp && !G.duel && !player.downed && !player.lockTarget && !player.zoom && !player.blockHeld && !(player.aiming > 0)
  && !player.firing && !player.mantle && !shared.opening.on && !shared.lastBlow && !pressed();

// w: how much of the turn is on, v: how fast that is changing · yaw, pitch: the whole turn, off the hero's heading · done: over until the
// key is pressed again · stood: they were standing as it began · was: the heading last frame, by: how far they have turned it themselves
const L = { w: 0, v: 0, yaw: 0, pitch: 0, on: false, done: false, stood: false, was: 0, wasP: 0, by: 0, room: 1 };
const _o = new THREE.Vector3(), _r = new THREE.Vector3(), _q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const over = () => { L.w = L.v = 0; L.on = false; L.yaw = 0; L.room = 1; set(false); };
function set(on){ if (shared.look.on !== on){ shared.look.on = on; if (!on) shared.look.yaw = 0; document.body.classList.toggle('looking', on); } }
// the view stays where it is turned to: it is the hero's heading now
function keep(){
  G.yaw += L.yaw * L.w; G.pitch += L.pitch * L.w; cancelGlance(); over(); L.done = true; resetCameraRig();
}

shared.look = {
  on: false, yaw: 0,   // (yaw: how far round the view is turned)
  // once a frame of play, after the follow rig has its view (engine/camera.js): the turn, over that. True while there is any
  // busy: a kill cam or a saber lock has the lens
  step(cam, pp, dt, busy){
    const held = objectiveViewHeld(), going = 'wasd'.split('').some(k => keys[k]);
    if (!held) L.done = false;
    const spot = held && !L.done && free() ? lookSpot() : null;
    if (spot && !L.on){ L.on = true; L.stood = !going; L.by = 0; L.was = G.yaw; L.wasP = G.pitch; if (L.w < 0.01) L.yaw = 0; }
    if (!spot) L.on = false;
    if (!L.on && L.w < 0.002){ if (shared.look.on) over(); return false; }
    if (busy || G.mode !== 'play' || G.cutscene || shared.opening.on){ over(); return false; }
    if (L.on){
      L.by += Math.abs(wrap(G.yaw - L.was)) + Math.abs(G.pitch - L.wasP); L.was = G.yaw; L.wasP = G.pitch;
      // (the short way round, and the same way round from then on)
      L.yaw += wrap(Math.atan2(spot.x - pp.x, spot.z - pp.z) - G.yaw - L.yaw);
      L.pitch = clamp(G.pitch, B.pitch[0], B.pitch[1]) - G.pitch;
    }
    if (!camItself('open')){ L.w = L.on ? 1 : 0; L.v = 0; }
    else {   // (a spring with no bounce: it sets off gently and settles gently, from wherever it is)
      const k = 2 / (L.on ? B.turn : B.back), d = L.w - (L.on ? 1 : 0), x = Math.exp(-k * dt), t = (L.v + k * d) * dt;
      L.v = (L.v - k * t) * x; L.w = clamp((L.on ? 1 : 0) + (d + t) * x, 0, 1);
    }
    if (L.on && (L.by > B.own || (L.stood && going && L.w > 0.97))) L.kept = true;
    if (!L.on && L.w < 0.002){ over(); return false; }
    set(true);
    draw(cam, pp, dt);
    if (L.kept){ L.kept = false; keep(); }   // (this frame is drawn as it was: the rig stands there itself from the next)
    return true;
  },
};
// the whole rig swung round the hero, as one piece: they stay where they were in the frame. A wall behind them draws it in
function draw(cam, pp, dt){
  const yaw = shared.look.yaw = L.yaw * L.w, tip = L.pitch * L.w, y = pp.y + B.about;
  _q.setFromAxisAngle(_r.set(-Math.cos(G.yaw), 0, Math.sin(G.yaw)), -tip); _q.premultiply(TURN.setFromAxisAngle(UP, yaw));
  _o.set(cam.position.x - pp.x, cam.position.y - y, cam.position.z - pp.z).applyQuaternion(_q);
  const c = cameraClearance(pp.x, y, pp.z, pp.x + _o.x, y + _o.y, pp.z + _o.z);
  L.room = c < L.room ? c : Math.min(c, L.room + dt * 2);
  cam.position.set(pp.x + _o.x * L.room, Math.max(pp.y + 0.35, y + _o.y * L.room), pp.z + _o.z * L.room);
  cam.quaternion.premultiply(_q);
  cam.updateMatrixWorld();
}
const TURN = new THREE.Quaternion();
export const lookNow = () => ({ ...L, spot: lookSpot() });   // (for tests)

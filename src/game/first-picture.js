// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FIRST PICTURE of a place (numbers: data/first-picture.js). Every mission, map, hub and zone opens on a picture of its
// own instead of the play view: the hero from low behind, a third of the way across, with the place rising over them. It
// holds for a moment, then the lens comes in to the play view. Two ways in:
//   an opening   the picture is the scene's last shot, with the objective over it, and the scene hands back without a cut
//                (game/cutscene.js goalShot, finish)
//   no opening   a mission off the list, survival, the sandbox, training, a first visit to a hub or a zone: it comes up
//                with the place itself, under the banner that names it (armPicture)
// The hero is yours the whole time: a key, a button, the stick or a look round lets go of it at once. It never plays with a
// foe on you, on a retry, between a hub's rooms, in a duel, or with the camera on COMFORT.
//
// The picture is only a picture: the play camera runs on underneath, and whatever aims does it down that (engine/camera.js).

import * as THREE from 'three';
import { G, shared, player, keys, enemies } from '../state.js';
import { camera, MARKS } from '../engine/renderer.js';
import { OPEN, PICTURES, GIANT } from '../data/first-picture.js';
import { CUT } from '../data/cutscenes.js';
import { camItself } from '../data/camera-style.js';
import { playerPos } from '../player/helpers.js';
import { inCombat } from '../player/mobility.js';
import { groundAt } from '../world/collision.js';
import { cameraClearance, updatePropFade } from '../world/camblock.js';
import { veiled } from '../world/doorway.js';
import { giants, giantPoints, lookOf, inSight } from '../world/giants.js';
import { loadingNow } from '../ui/loading.js';
import { rayClear, scenery, onStage, newPlace } from './cutscene.js';
import { glancing } from './glance.js';
import { allies, squadInPlace } from '../allies/squad.js';
import { onSetGroups } from './onset.js';
import { matesAround } from './blocking.js';
import { missionState } from './mission.js';
import { chapterOrder } from '../data/campaign.js';

const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (t) => t * t * (3 - 2 * t);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- finding it ---------- */
// where the lens `o` stands on side s of a hero facing `yaw`, and the way it looks
function stand(o, yaw, s){
  const pp = playerPos(), a = yaw + s * o.off * RAD, across = Math.tan(o.fov * RAD / 2) * camera.aspect;
  const look = yaw + s * (o.off * RAD - Math.atan(OPEN.at * across));   // (turned until the hero stands `at` across the frame)
  return { x: pp.x - Math.sin(a) * o.back, y: pp.y + o.up, z: pp.z - Math.cos(a) * o.back, yaw: look, tilt: o.tilt * RAD, fov: o.fov, across, in: o.back * OPEN.push, side: s, off: o.off, back: o.back, up: o.up, face: yaw };
}
// how much of the line out from the hero to v is clear, 0..1
const room = (v) => { const pp = playerPos(); return cameraClearance(pp.x, pp.y + 1.5, pp.z, v.x, v.y, v.z); };
// the lens at w of the way out from the play view (cam) to the picture's (to): round the hero, never through them
function between(cam, to, w, out){
  const pp = playerPos(), ax = cam.x - pp.x, az = cam.z - pp.z, bx = to.x - pp.x, bz = to.z - pp.z, a0 = Math.atan2(ax, az);
  const at = a0 + wrap(Math.atan2(bx, bz) - a0) * w, d = Math.hypot(ax, az) * (1 - w) + Math.hypot(bx, bz) * w;
  return out.set(pp.x + Math.sin(at) * d, cam.y + (to.y - cam.y) * w, pp.z + Math.cos(at) * d);
}
// how much of the way in from it to the play view (about 4 m behind the hero) is walled off, 0..1
const _in = new THREE.Vector3(), _play = { x: 0, y: 0, z: 0 }, WAY = [0.25, 0.45, 0.65, 0.85];
function bumps(p){
  const pp = playerPos(); _play.x = pp.x - Math.sin(p.face) * 4; _play.y = pp.y + 2.5; _play.z = pp.z - Math.cos(p.face) * 4;
  return WAY.filter(w => room(between(_play, p, w, _in)) < 0.98).length / WAY.length;
}
// how much of the hero it sees, head to knee and either shoulder
const BODY = [[2.35, 0], [1.55, 0], [1.0, 0], [0.45, 0], [1.75, 0.34], [1.75, -0.34]];
function sees(p){
  const pp = playerPos(), d = Math.hypot(p.x - pp.x, p.z - pp.z) || 1, nx = (p.z - pp.z) / d, nz = -(p.x - pp.x) / d;
  let n = 0;
  for (const [h, w] of BODY) if (rayClear(pp.x + nx * w, pp.y + h, pp.z + nz * w, p.x, p.y, p.z) >= 0.98) n++;
  return n / BODY.length;
}
// how much of the frame is filled by something close: a grid of looks over it, down to just under the horizon
const ACROSS = [-0.95, -0.76, -0.57, -0.38, -0.19, 0, 0.19, 0.38, 0.57, 0.76, 0.95], UP = [-0.4, -0.12, 0.16, 0.44, 0.72, 0.95];
function clutter(p){
  const [near, far] = OPEN.clutter, tall = Math.tan(p.fov * RAD / 2), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), st = Math.sin(p.tilt), ct = Math.cos(p.tilt);
  let n = 0, all = 0;
  for (const u of ACROSS) for (const v of UP){
    // forward, right (-cos, sin) and up of a lens turned to p.yaw and tipped up by p.tilt
    const r = u * p.across, t = v * tall, fw = ct - t * st;
    let dx = sy * fw - cy * r, dy = st + t * ct, dz = cy * fw + sy * r; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    const w = 1 - 0.45 * Math.abs(u), d = rayClear(p.x, p.y, p.z, p.x + dx * far, p.y + dy * far, p.z + dz * far) * far;
    n += w * clamp((far - d) / (far - near), 0, 1); all += w;
  }
  return n / all;
}
// how much someone standing at q spoils it: in front of the hero, or right up against the lens
function inWay(p, q){
  const pp = playerPos(), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);
  const at = (q) => { const dx = q.x - p.x, dz = q.z - p.z, d = dx * sy + dz * cy; return [d, d > 0.05 ? (dz * sy - dx * cy) / d / p.across : 9, 0.5 / Math.max(0.3, d) / p.across]; };
  const [hd, hu, hw] = at(pp), [d, u, w] = at(q);
  if (Math.hypot(q.x - p.x, q.z - p.z) < 0.8) return 1;   // (the lens would be inside them)
  if (d < 0.05 || Math.abs(u) - w > 1) return 0;
  const over = clamp((w + hw - Math.abs(u - hu)) / (2 * Math.min(w, hw)), 0, 1);   // (how much of the two of them share the same spot on screen)
  return over * (d < hd - 0.4 ? 0.9 : d < hd + 4 ? 0.25 : 0) + clamp((5 - d) / 4, 0, 1) * 0.5;
}
// everyone who stands in it (your own squad stands aside for it, see clears below: but better a view with them in it)
function crowd(p){
  let n = 0;
  for (const m of allies) if (m.group && m.group.visible && inWay(p, m.group.position) > OPEN.aside) n += OPEN.asideCost;
  for (const q of figures()) n += inWay(p, q);
  return n;
}
function* figures(){
  for (const e of enemies) if (!e.dead && e.group && e.group.visible) yield e.group.position;
  for (const g of onSetGroups()) if (g.visible) yield g.position;
  for (const g of onStage()) if (g && g.visible) yield g.position;
  yield* matesAround();
}
// a terrace behind the hero with the lens up on it, near its edge: the ink along that runs black right across the frame. (A slope has no
// edge, a kerb or a landing pad is no higher than their ankles, and from further off it is a thin line at their feet)
function lip(p){
  const pp = playerPos(), dx = pp.x - p.x, dz = pp.z - p.z, d = Math.hypot(dx, dz), down = Math.tan(p.fov * RAD / 2 - (p.from ?? p.tilt));   // (how steeply the foot of the frame looks down)
  const at = (t) => groundAt(p.x + dx / d * t, p.z + dz / d * t, p.y + 0.6);
  for (let t = 0; t < Math.min(d - 0.9, 4.5); t += 0.3){ const y = at(t); if (y - at(t + 0.9) > 0.35 && p.y - y - 0.1 < down * (t + 0.3)) return true; }
  return false;
}
function rate(p, floor){
  const pp = playerPos();
  if (p.y < groundAt(p.x, p.z, p.y + 0.6) + Math.min(0.45, p.up - 0.1)) return -1;   // (a bank or a step rises under it)
  if (room(p) < 0.999 || lip(p)) return -1;   // (inside a prop, or its box: the way in would start with a bump)
  let k = 1 - (1 - sees(p)) * 1.2 - bumps(p) * 0.2; if (k <= floor) return k;
  k -= crowd(p) * 0.5; if (k <= floor) return k;
  return k - clutter(p) * 1.3;
}
// where this is: the chapter's or the mission's id, and the map's
function place(){
  const c = G.chapter >= 0 && chapterOrder(G.actTwo)[G.chapter], M = missionState();
  return [c && c.id, G.mission && M.def && M.def.id, (shared.arenaLevel || {}).layout].filter(Boolean);
}
/* A GIANT over the hero (world/giants.js), from near the ground behind them: the best such picture from here, facing `yaw`, or null.
   scene: for a scene's shot, under its letterbox */
// the lens `back` behind the hero and `up` off their feet, gone round them until they stand out on side s of the frame and the middle of
// what can be seen of the giant (its points g) on the other. (Further round to the left is further left in the frame)
function under(g, back, up, s, yaw, bars){
  const pp = playerPos(), fov = OPEN.lens.fov, tall = Math.tan(fov * RAD / 2), across = tall * camera.aspect, y = pp.y + up, apart = Math.atan(GIANT.at * across) + Math.atan(GIANT.over * across);
  let a = lookOf(g, pp.x, y, pp.z).yaw + s * apart, x, z, v;
  for (let i = 0; i < 8; i++){ x = pp.x - Math.sin(a) * back; z = pp.z - Math.cos(a) * back; v = lookOf(g, x, y, z); a += wrap(v.yaw - a) + s * apart; }
  const tilt = clamp(v.top - Math.atan(GIANT.top * (1 - 2 * bars) * tall), GIANT.tilt[0] * RAD, GIANT.tilt[1] * RAD);
  return { x, y, z, yaw: a - s * Math.atan(GIANT.at * across), tilt, from: tilt * GIANT.low, hold: GIANT.hold, fov, across, in: back * OPEN.push, side: s, off: Math.abs(wrap(a - yaw)) / RAD, back, up, face: yaw };
}
const past = (v, [a, b]) => v > b ? Infinity : GIANT.cost * Math.max(0, v - a) / (b - a);
export function giantPicture(yaw, scene = false){
  const pp = playerPos(), x = pp.x, y = pp.y + 1.6, z = pp.z, list = [], { aside, round } = scene ? GIANT.scene : GIANT, bars = scene ? CUT.bars : 0;
  for (const g of giants()){
    if (lookOf(giantPoints(g), x, y, z).top < GIANT.tall * RAD) continue;
    const { pts, share } = inSight(g, x, y, z, scenery()); if (share < GIANT.seen) continue;
    const v = lookOf(pts, x, y, z), far = past(Math.abs(wrap(v.yaw - yaw)) / RAD, aside); if (v.top < GIANT.tall * RAD || far === Infinity) continue;
    for (const [back, b] of GIANT.back) for (const [up, c] of GIANT.up) for (const s of [1, -1]){ const p = under(pts, back, up, s, yaw, bars), cost = far + b + c + past(p.off, round); p.giant = g; if (cost < 1) list.push([p, cost]); }
  }
  list.sort((a, b) => a[1] - b[1]);
  let best = null, bestK = GIANT.good;
  for (const [p, cost] of list){
    if (1 - cost <= bestK) break;
    const k = rate(p, bestK + cost) - cost;
    if (k > bestK){ bestK = k; best = p; best.k = k; }
  }
  return best;
}
/* the best picture of the hero from here, facing `yaw` out over the place (null: no view worth it). plain: not one of a giant */
export function aimPicture(yaw, own, plain){
  if (!own && !plain){ const g = giantPicture(yaw); if (g) return g; }
  const L = OPEN.lens, mine = own || place().map(k => PICTURES[k]).find(Boolean), list = [];
  if (mine) for (const s of mine.side ? [mine.side] : [1, -1]) list.push([stand({ ...L, ...mine }, yaw, s), -0.2]);
  for (const [off, a] of OPEN.round) for (const [k, b] of OPEN.closer) for (const [up, tilt, c] of OPEN.higher) for (const s of [1, -1]) list.push([stand({ ...L, off, back: L.back * k, up, tilt }, yaw, s), a + b + c]);
  list.sort((a, b) => a[1] - b[1]);
  let best = null, bestK = -1, tried = 0;
  for (const [p, cost] of list){
    if (1 - cost <= bestK) break;
    tried++;
    const k = rate(p, bestK + cost) - cost;
    if (k > bestK){ bestK = k; best = p; }
  }
  if (best){ best.k = bestK; best.tried = tried; }
  return bestK >= OPEN.good ? best : null;
}
// ...as a place opens on it: with the squad in its places
export function openingPicture(yaw, plain){ squadInPlace(yaw); return aimPicture(yaw, null, plain); }
// the lens at `k` of the way through the hold (0..1): it creeps in the way it looks, and tips up at a giant
export function pictureAt(p, k, pos, look){
  const d = p.in * k, [r0, r1] = GIANT.rise, tilt = p.from == null ? p.tilt : p.from + (p.tilt - p.from) * smooth(clamp((k - r0) / (r1 - r0), 0, 1)), ct = Math.cos(tilt);
  pos.set(p.x + Math.sin(p.yaw) * d, p.y, p.z + Math.cos(p.yaw) * d);
  return look.set(pos.x + Math.sin(p.yaw) * ct * 10, pos.y + Math.sin(tilt) * 10, pos.z + Math.cos(p.yaw) * ct * 10);
}

/* ---------- showing it ---------- */
// stage: '' off · 'due' a new place is up · 'hold' the picture · 'ease' the lens coming in from it to the play view
// p: the picture · k: how far the lens has crept in · w: how much of the view the picture has (1: all, 0: play has it back)
// t: how long the stage has run, of `over` · from: the w it eases from · room: how far out along its line from the hero the lens
// may be (1: all of it), way: and all along the way in
// yaw, pitch, x, y, z, held: how things stood when it began (touched) · back: a scene handed back · shot: the picture a scene is on
const O = { stage: '', p: null, k: 0, w: 0, t: 0, over: 1, from: 1, room: 1, way: null, yaw: 0, pitch: 0, x: 0, y: 0, z: 0, held: new Set(), back: false, shot: null };
const _p = new THREE.Vector3(), _l = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _m = new THREE.Matrix4(), UP_Y = new THREE.Vector3(0, 1, 0);
// not for whoever asked for a still camera: the picture is only an opening's last shot there, and it cuts (data/camera-style.js `open`)
export const gliding = () => camItself('open');

function show(stage){
  if (O.stage === stage) return;
  O.stage = stage; O.t = 0;
  const on = stage === 'hold' || stage === 'ease';
  shared.opening.on = on;
  document.body.classList.toggle('pic-hold', stage === 'hold'); document.body.classList.toggle('pic-on', on);   // (what the HUD puts away meanwhile: styles/hud.css)
  if (stage === 'hold') camera.layers.disable(MARKS); else if (!G.cutscene) camera.layers.enable(MARKS);   // (friends' rings and tags)
  if (!on) O.p = null;
}
// from here on, whatever the player does is them asking for the view
function asItStands(){
  const pp = playerPos();
  O.yaw = G.yaw; O.pitch = G.pitch; O.x = pp.x; O.y = pp.y; O.z = pp.z;
  O.held.clear(); for (const c in keys) if (keys[c]) O.held.add(c);
}
function begin(p, k, back){
  O.p = p; O.k = k; O.w = O.from = O.room = 1; O.way = null; O.back = back; O.over = 0;
  asItStands();
  pictureAt(p, k, _p, _l);
  shared.lensCut = true;   // (a cut: whoever stands in its way is see-through from its first frame, main.js)
  updatePropFade(_p, O.x, O.y, O.z, 1);
}
/* an opening hands back (game/cutscene.js finish): the lens comes in from the picture it ended on, as far in as it had crept,
   or, skipped before it got there, from the one it would have ended on */
export function openFrom(p, k, skipped){
  show('');
  if (!gliding() || inCombat()) return;
  p = p || openingPicture(G.yaw, true);   // (no tipping back down from a giant for someone in a hurry)
  if (!p) return;
  begin(p, k, true); show('ease'); O.over = skipped ? OPEN.skip : OPEN.ease;
}
// an opening's last shot is up on picture p (game/cutscene.js asPicture), or over (null)
export function pictureShot(p){ O.shot = p; shared.opening.shot = !!p; if (p) shared.lensCut = true; }
/* a new place is up (world/arena.js arenaBuilt): its picture is due. Whoever builds one that isn't new to the player (a retry, a
   hub's next room) says so: shared.opening.stop() */
export function armPicture(){ show(''); newPlace(); if (G.mode === 'play') show('due'); }
// a hub, a zone, a practice floor: only the first time in a visit
const been = new Set();
const onceFor = () => G.hub ? 'hub ' + G.hubId + ' ' + G.hubWing : G.zone ? 'zone ' + G.zone : G.sandbox || G.training ? 'floor ' + (shared.arenaLevel || {}).layout : '';
function start(){
  squadInPlace();   // (picture or not)
  const once = onceFor(), going = 'wasd'.split('').some(k => keys[k]);   // (already on the move, by key or stick: survival's next ground comes up under someone running)
  if (!gliding() || G.duel || player.downed || going || inCombat() || been.has(once)) return show('');
  if (once) been.add(once);
  const p = aimPicture(G.yaw);
  if (!p) return show('');
  begin(p, 0, false); show('hold');
}
// is the new place still behind something: the loading screen, a card or a page (hidden); or coming out from under one (wiping)
const boot = document.getElementById('boot');
const hidden = () => loadingNow() || G.cardUp || G.skillSelect;
const wiping = () => veiled() || !!(boot && !boot.hidden);
// anything of the player's: a key or a button that wasn't down when it began, a step, a look round
function touched(){
  let key = false;
  for (const c in keys){ if (!keys[c]) O.held.delete(c); else if (!O.held.has(c) && !(O.back && c === ' ')) key = true; }   // (Space skips a scene, and a held key goes on repeating: the jump itself is a move)
  const pp = playerPos();
  if (glancing()){ O.yaw = G.yaw; O.pitch = G.pitch; }   // (the view turning by itself: game/glance.js)
  return key || player.firing || player.trigHeld || player.blockHeld || player.atkT > 0 || Math.hypot(player.moveVel.x, player.moveVel.z) > 0.4
    || Math.hypot(pp.x - O.x, pp.y - O.y, pp.z - O.z) > 0.35 || Math.abs(wrap(G.yaw - O.yaw)) > OPEN.turn || Math.abs(G.pitch - O.pitch) > OPEN.turn;
}
function letGo(){ const w = O.w; show('ease'); O.from = w; O.t = 0; O.over = OPEN.letGo; }

/* once a frame of play, after the follow rig has the view it wants (engine/camera.js): the picture, or the way in from it, over
   that. True while it has any of the view */
shared.opening = {
  on: false, at: _p,   // (at: where the lens is, for the props that turn see-through before it)
  shot: false,         // (a scene is on its last shot, and that is the picture: pictureShot)
  stop(){ show(''); },
  // one of your squad (their feet at q) in front of the hero or right up against the lens: gone while it holds, and back as the
  // lens closes in on the play view (world/charfade.js)
  clears: (q) => { const p = O.shot || (O.w > 0.4 ? O.p : null); return !!p && inWay(p, q) > OPEN.aside; },
  step(cam, pp, dt){
    if (O.stage === 'due'){ if (G.mode !== 'play') show(''); else if (!G.fovPreview) start(); }
    if (O.stage !== 'hold' && O.stage !== 'ease') return false;
    if (G.mode !== 'play' || G.fovPreview || Math.hypot(pp.x - O.x, pp.z - O.z) > 6){ show(''); return false; }   // (put down somewhere else: a cut)
    if (hidden()) asItStands();
    else {
      if (O.over !== OPEN.letGo && (touched() || inCombat())) letGo();
      const hold = O.p.hold || OPEN.hold;
      if (O.stage === 'ease' || !wiping()){ O.t += dt; if (!O.back) O.k += dt / hold; }
      if (O.stage === 'hold' && O.t >= hold){ show('ease'); O.from = 1; O.over = OPEN.ease; }
    }
    if (O.stage === 'ease') O.w = O.from * (1 - smooth(Math.min(1, O.t / O.over)));
    if (O.w <= 0.002){ show(''); return false; }
    draw(cam, pp, dt);
    return true;
  },
};
// the picture over the play view. A wall or a crate on the way in draws the lens closer to the hero. It looks the whole way over once,
// as it sets off, so it is already closing in by the time it gets to one, and lets out again as gently
const STEPS = 16, GENTLE = 0.3, PULL = 1.2;   // looks along the way · the most the room may change along all of it · and in a second
const HOME = 0.2;   // the last of the way: the play view stands where the follow rig put it, whatever is close behind it there
function clearWay(cam, w, dt){
  if (!O.way) O.way = Array.from({ length: STEPS + 1 }, (_, i) => room(between(cam.position, _p, i / STEPS, _l)));
  let want = 1; O.way.forEach((r, i) => { want = Math.min(want, r + GENTLE * Math.abs(w - i / STEPS)); });
  O.room = Math.min(room(between(cam.position, _p, w, _l)), O.room + clamp(want - O.room, -PULL * dt, PULL * dt));
}
function draw(cam, pp, dt){
  const p = O.p, w = O.w;
  pictureAt(p, O.k, _p, _l);
  _r.setFromRotationMatrix(_m.lookAt(_p, _l, UP_Y));
  _q.copy(cam.quaternion).slerp(_r, w);
  if (w < 1){
    clearWay(cam, w, dt);   // (leaves _l where the lens would be with nothing in the way)
    const k = 1 - (1 - O.room) * Math.min(1, w / HOME);
    _p.set(pp.x + (_l.x - pp.x) * k, pp.y + 1.5 + (_l.y - pp.y - 1.5) * k, pp.z + (_l.z - pp.z) * k);
  }
  cam.position.copy(_p); cam.quaternion.copy(_q);
  cam.fov += (p.fov - cam.fov) * w; cam.updateProjectionMatrix();
}
export const pictureNow = () => ({ stage: O.stage, w: O.w, k: O.k, t: O.t, p: O.p });   // (for tests)

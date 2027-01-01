// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PEOPLE YOU DUEL KEEP THEIR OWN BODY. Someone the story shows (Ilsa, Sera, Tarn, Kast...) talks to you as a hero-model
// figure (game/cast.js) and used to turn into a crowd's lighter body as the blades came out. A body whose look names a
// `figure` (enemies/figured.js) is now drawn as that same figure, in the entrance, the fight, the finisher and on a co-op
// partner's screen.
//
// The body underneath still does everything: the AI, the poses, the hits and the cuts all move and read its joints. It just isn't
// drawn (all but its weapon). Once a frame, after everything has posed it, the figure is laid over it here:
//   · the trunk, the head and the feet turn as its do, the legs solved to its feet
//   · the arms are solved so the fists close on the weapon where that body holds it, so blades meet where they always did
//   · a cut goes through the figure where it went through the body (enemies/scars.js), and the piece that flies is the figure's
//   · the marks on the body's armour, a saber's cuts and a bolt's scorches, show on the figure (enemies/figure-marks.js)
// Looks only: nothing in the game reads a figure.

import * as THREE from 'three';
import { scene, camera, compileFor } from '../engine/renderer.js';
import { through } from '../engine/slowly.js';
import { sendSlowly } from '../engine/send.js';
import { FIGURED } from '../enemies/figured.js';
import { markable, copyMarks, clearMarks } from '../enemies/figure-marks.js';
import { castId, lookById } from '../data/saber-cast.js';
import { namedDress } from '../data/named-looks.js';
import { castOf, heroFigure } from './cast.js';
import { bodied } from './cast-bodies.js';
import { isHere } from '../player/model/newman/files.js';
import { qualityLevel } from '../engine/quality.js';
import { disposeTree } from '../player/mesh.js';
import { DIM } from '../player/model/rig.js';
import { fistAt, hiltTurn, saberFistAt } from '../player/model/weapons.js';
import { blink, express, gripHands } from '../player/model/life.js';
import { stepCloth, settleCloth } from '../player/model/cloth.js';
import { solveArm, solveArmClear, BODY_FIT } from '../player/anim/ik.js';

/* lift: the figure's shoulders over the body's (its own units: a hero's legs are longer) · size: the figure's size on the one
   that puts its shoulders there standing straight, so its knees are a little bent · reach: how far a shoulder goes with
   a hand held out past the arm's length, and give: how much longer the arm then gets · glow: how much of the
   body's hit flash and wind-up glow its whole figure takes (the body shows it on its plates alone) · spare: figures kept built after they leave (the entrance's, for the fight) ·
   most: how many at once; anybody past that keeps the lighter body (a sandbox full of them) · full, few: how many of those on the players' new
   body (data/cast.js `body`), and how many on a small computer: each has cloth worked out on a thread of its own. The next wear the figure from before it */
export const FIGURE = { lift: 0.05, size: 1.0, reach: 0.08, give: 1.14, glow: 0.09, spare: 2, most: 4, full: 2, few: 1 };
const VIS = 1.18;   // (player/model/index.js: the hero model's own size)
const HELD = ['saber', 'offSaber', 'staff', 'gunR', 'gunL', 'wristBlade'];   // what of the body is still drawn: what is in its hands

const worn = new Map();   // the body's group → its figure
const spare = [];         // built, and nobody's now: [{ name, ... }]

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
const ID = Q();

const small = () => qualityLevel() === 'low' || (navigator.hardwareConcurrency || 8) <= 4;
const bodyHere = name => { const def = castOf(name); return !!def && !!def.body && isHere(bodied(def)); };
const roomFor = () => [...worn.values()].filter(F => F && F.target.man).length < (small() ? FIGURE.few : FIGURE.full);
// (full: on the new body, if theirs is one and its files are here. anew: nobody is fighting, so there is time to build it. In a fight the one that
// was built behind the loader does, also if the files came after it)
function build(name, full = true, anew = false){
  full = full && bodyHere(name);
  let i = spare.findIndex(F => F.name === name && !!F.target.man === full);
  if (i < 0 && full && !anew) i = spare.findIndex(F => F.name === name);
  if (i >= 0) return spare.splice(i, 1)[0];
  const def = castOf(name); if (!def || def.kind !== 'hero') return null;
  const target = heroFigure(def, { unmirrored: true }, full), marks = markable(target);
  target.group.userData.ghost = true;   // (the body under it is the solid one: world/persons.js)
  if (target.saberHand) target.saberHand.visible = false;   // (it holds the body's own weapon)
  const mats = new Set();
  target.vis.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.emissive) mats.add(m); });
  if (target.man) compileFor(target.group);   // (programs of his own: without them he would be left out of the picture at first, engine/links.js)
  // (the woman's trunk and arms are shorter than the hero's, and he is drawn in to them: newwoman/frame.js)
  const R = target.rig, trunk = R.waist.scale.y, arm = trunk * R.chest.scale.y;
  return { name, target, trunk, arm, high: DIM.hipY + (DIM.torsoY + DIM.chestY) * trunk + DIM.shY * arm, as: def.as || 'jedi', shR: target.rig.armR.sh.position.clone(), shL: target.rig.armL.sh.position.clone(), root: target.group, mats: [...mats].map(m => ({ m, c: m.emissive.clone(), i: m.emissiveIntensity })), lit: false, marks };
}
const armOf = u => u.weaponArm || u.offArmR;   // (both hands on a pole: that arm is a holding one)
/* a figure takes a good part of a second to build: those a mission's duels will want are built with its map, behind the loader
   (game/mission.js). Whoever's name stands anywhere in its objectives */
export function readyFigures(objectives, mid){
  const names = new Set(), look = o => { if (!o || typeof o !== 'object') return; if (typeof o.name === 'string') names.add(o.name); for (const k in o) look(o[k]); };
  look(objectives);
  const want = new Set([...names].map(n => (lookById(castId(n, mid)) || namedDress(n) || {}).figure).filter(Boolean));
  for (const name of want) if (![...worn.values()].some(F => F && F.name === name) && !spare.some(F => F.name === name && !!F.target.man === bodyHere(name))){ const F = build(name, true, true); if (F){ through(sendSlowly(F.root)); spare.push(F); } }
  while (spare.length > Math.max(FIGURE.spare, want.size)) disposeTree(spare.shift().root);
}
function put(g, name, full = true){
  const F = build(name, full), u = g.userData;
  if (!F) return null;
  F.fresh = true; F.hid = []; u.figure = F.target;   // (tests and tools find it there)
  F.pairs = pairs(u, F.target.rig);
  // for a cut (enemies/scars.js): the figure's own joint for one of the body's
  u.figJoint = R => (F.pairs.find(p => p[0] === R) || [])[1] || null;
  const man = F.target.man, BONES = ['head', 'spine', 'upperarm.R', 'upperarm.L', 'forearm.R', 'forearm.L', 'thigh.L', 'thigh.R', 'shin.L', 'shin.R'];   // (pairs' order)
  u.figBone = man ? R => man.joint(BONES[F.pairs.findIndex(p => p[0] === R)]) : null;   // (and the new body's own)
  g.updateWorldMatrix(true, true);
  // the size its shoulders ask for: the body's, standing (the weapon arm's slot is at 1.74 in every one of them)
  const sh = armOf(u);
  F.size = FIGURE.size * (sh.position.y + (sh.parent === u.chest ? u.chest.position.y : 0)) * u.vis.scale.y / (F.high * VIS);
  F.root.scale.setScalar(F.size); F.root.position.set(0, 0, 0);
  g.add(F.root);
  // the body stops being drawn (by its layers: `visible` still tells a cut which of its meshes to make the piece from)
  const keep = new Set(HELD.map(k => u[k]).filter(Boolean));
  const hide = o => { if (keep.has(o)) return; if (o.isMesh && o.layers.mask){ F.hid.push([o, o.layers.mask]); o.layers.mask = 0; } for (const c of o.children) hide(c); };
  hide(u.vis);
  return F;
}
function drop(g, F){
  worn.delete(g);
  if (!F) return;
  F.root.removeFromParent(); g.userData.figure = g.userData.figJoint = g.userData.figBone = null;
  for (const undo of (F.target.mend || []).reverse()) while (undo.length) undo.pop()();   // (whole again: enemies/slice.js)
  F.target.mend = null;
  const caps = []; F.root.traverse(o => { if (o.userData.cap) caps.push(o); });   // (the wounds of a part it lost)
  for (const o of caps) o.removeFromParent();
  clearMarks(F.marks);
  for (const [o, m] of F.hid) o.layers.mask = m;
  spare.push(F);
  while (spare.length > FIGURE.spare) disposeTree(spare.shift().root);
}

/* everything on the body that is drawn, every frame, last (main.js): after the AI, the entrance's draw, a finisher */
const onField = g => { let o = g; while (o.parent) o = o.parent; return o === scene; };   // (not on the codex's little stage)
export function stepFoeFigures(dt){
  for (const [g, F] of worn) if (!FIGURED.has(g)) drop(g, F);
  for (const [g, name] of FIGURED){
    if (!g.visible || !onField(g)) continue;
    if (!worn.has(g)) worn.set(g, worn.size < FIGURE.most ? put(g, name, roomFor()) : null);
    const F = worn.get(g);
    if (F) step(g, F, dt);
  }
}
// a body that stands on another stage to be looked at (ui/codex-ui.js): dressed for good on the first call, posed on every one
const staged = new WeakMap();
export function dressStaged(g, dt){
  if (!FIGURED.has(g)) return;
  if (!staged.has(g)) staged.set(g, put(g, FIGURED.get(g)));
  const F = staged.get(g); if (F) step(g, F, dt);
}

const _cq = Q(), _tq = Q(), _q = Q(), _q2 = Q(), _a = V(), _b = V(), _M = V(), _cp = V(), _t = V(), _h = V(), _d = V(), _p = V(), _x = V(), _y = V(), _z = V();
// a joint of the body, in the figure's own frame: where it is, and how it is turned
const at = (o, out) => out.setFromMatrixPosition(o.matrixWorld).applyMatrix4(_inv);
const turn = (o, out) => out.setFromRotationMatrix(_r.extractRotation(_m.multiplyMatrices(_inv, o.matrixWorld)));

// each part a cut can take: the body's joint, and the figure's
const pairs = (u, R) => [[u.head, R.head], [u.chest, R.torso], [armOf(u), R.armR.sh], [u.offArm, R.armL.sh],
  [u['fore:weaponArm'] || u.elbowR, R.armR.el], [u.elbowOff || u.elbowL || u['fore:offArm'], R.armL.el],
  [u.thighL, R.legL.hip], [u.thighR, R.legR.hip], [u.shinL, R.legL.knee], [u.shinR, R.legR.knee]];

function step(g, F, dt){
  const T = F.target, R = T.rig, u = g.userData;
  F.root.quaternion.copy(u.vis.quaternion);
  g.updateWorldMatrix(true, false); u.vis.updateWorldMatrix(false, true); T.vis.updateWorldMatrix(true, false);
  _inv.copy(T.vis.matrixWorld).invert();

  // THE TRUNK, hung from the shoulders: the chest turns as the body's, the back between it and the hips half way
  turn(u.chest, _cq); _tq.copy(ID).slerp(_cq, 0.45);
  _M.addVectors(at(armOf(u), _a), at(u.offArm, _b)).multiplyScalar(0.5);
  _cp.set(0, FIGURE.lift - DIM.shY * F.arm, 0).applyQuaternion(_cq).add(_M);
  R.torso.quaternion.copy(_tq); R.chest.quaternion.copy(_q.copy(_tq).invert().multiply(_cq));
  R.hips.quaternion.identity(); R.waist.quaternion.identity();
  _cp.sub(_t.set(0, DIM.chestY * F.trunk, 0).applyQuaternion(_tq));
  R.hips.position.copy(_cp).y -= DIM.torsoY * F.trunk;
  R.head.quaternion.copy(u.head.quaternion);
  R.armR.sh.position.copy(F.shR); R.armL.sh.position.copy(F.shL);

  leg(R.legL, u.thighL, u.shinL, u.footL, R.hips.position);
  leg(R.legR, u.thighR, u.shinR, u.footR, R.hips.position);

  // THE ARMS, in the chest's frame
  R.chest.updateWorldMatrix(true, false);
  _inv.copy(R.chest.matrixWorld).invert();
  const fit = R.chest.userData.bodyFit, B = fit && fit[F.as];
  BODY_FIT.x = B ? B.x : 1; BODY_FIT.z = B ? B.z : 1;
  const inR = weaponHand(R, u), inL = offHand(R, u);

  if (F.marks) copyMarks(F.marks, u, F.target);
  glow(F, u.bodyMat);
  blink(T, dt); express(T, dt, { talk: !!(u.jaw && u.jaw.rotation.x > 0.03) });
  gripHands(T, F.fresh ? 1 : dt, { R: inR[0], holdR: inR[1], RT: inR[2], L: inL[0], holdL: inL[1], LT: inL[2] });
  if (F.fresh){ F.fresh = false; T.vis.updateWorldMatrix(true, true); settleCloth(T, 0.5); }
  else stepCloth(T, dt, g.position.y + 0.02, camera);
}

/* one leg, solved to where the body's foot is: its knee bent the way that knee bends. The figure's ankle stands higher over
   its sole than the body's */
const THIGH = DIM.thigh, SHIN = DIM.shin, ANKLE = DIM.hipY - 0.06 - THIGH - SHIN, FOOT = 0.1;
function leg(L, thigh, shin, foot, hips){
  turn(foot, _q2);
  const fs = _t.setFromMatrixScale(foot.matrixWorld).y / _h.setFromMatrixScale(_m.copy(_inv).invert()).y;
  at(foot, _a).add(_t.set(0, ANKLE - FOOT * fs, 0).applyQuaternion(_q2));
  _h.set(L.hip.position.x, L.hip.position.y, L.hip.position.z).add(hips);
  _d.subVectors(_a, _h);
  const len = Math.min(Math.max(_d.length(), 0.2), THIGH + SHIN - 0.004); _d.normalize();
  // which way the knee points: the body's own knee off the line from its hip to its ankle (straight: ahead)
  at(thigh, _x); at(foot, _y).sub(_x).normalize(); at(shin, _p).sub(_x); _p.addScaledVector(_y, -_p.dot(_y));
  _p.addScaledVector(_z.set(0, 0, 1).applyQuaternion(turn(thigh, _q)), 0.03);
  _p.addScaledVector(_d, -_p.dot(_d)).normalize();
  const a = Math.acos(THREE.MathUtils.clamp((THIGH * THIGH + len * len - SHIN * SHIN) / (2 * THIGH * len), -1, 1));
  const k = Math.PI - Math.acos(THREE.MathUtils.clamp((THIGH * THIGH + SHIN * SHIN - len * len) / (2 * THIGH * SHIN), -1, 1));
  _y.copy(_d).multiplyScalar(-Math.cos(a)).addScaledVector(_p, -Math.sin(a));   // (back up the thigh)
  _z.copy(_p).addScaledVector(_y, -_p.dot(_y)).normalize(); _x.crossVectors(_y, _z);
  L.hip.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
  L.knee.rotation.set(k, 0, 0);
  L.ank.quaternion.copy(L.hip.quaternion).multiply(L.knee.quaternion).invert().multiply(_q2);
}

const BLADE_FIST = new THREE.Matrix4().makeTranslation(-0.058, -0.1, 0.01);   // the fist, from the blade along the back of it (enemies/mesh.js vambraceBlade)
const GRIP_R = new THREE.Vector3(...fistAt(1)), GRIP_L = new THREE.Vector3(...fistAt(-1)), GUN_REST = Q().setFromEuler(new THREE.Euler(1.15, 0, 0)).invert();   // (weapons.js: a pistol's rest in the hand)
const FIST_R = new THREE.Vector3(...saberFistAt(1)), FIST_L = new THREE.Vector3(...saberFistAt(-1));
// the way the blade leaves each fist, in its wrist's frame
const HILT_R = V().set(0, -1, 0).applyEuler(new THREE.Euler(...hiltTurn(1))), HILT_L = V().set(0, -1, 0).applyEuler(new THREE.Euler(...hiltTurn(-1)));
const WRIST = 1.45;   // the most the hand bends on its forearm (rad)
/* a hand closed on something the body holds (at h, the blade leaving it along d, both in the chest's frame). The hilt must stay in
   the fist whatever the pose, so the whole hand is set first: on the hilt, its knuckles away from the forearm (a blade
   straight down the arm says nothing of which way: SIDE keeps the palm turned in to the body), and a wrist bent far lets the hilt lie
   aslant in the fingers (LEAN). The arm is then solved to that wrist; further out than it is long,
   it takes the shoulder with it and gives a little. (The hero's own gripAt lets go of the hilt before it bends the wrist too far) */
const ARM = DIM.upper + DIM.fore, SIDE = 0.35, LEAN = { from: 0.8, most: 0.4 }, DOWN = V().set(0, -1, 0);
const _w = V(), _f = V(), _s = V(), _n = V(), _side = V(), _was = V(), _arm = V(), _W = Q(), _r2 = new THREE.Matrix4();
// the turn that takes the frame (g, n) onto (d, m)
function frame(g, n, d, m, out){
  _x.crossVectors(g, n); _r.makeBasis(g, n, _x); _y.crossVectors(d, m); _r2.makeBasis(d, m, _y);
  return out.setFromRotationMatrix(_r2.multiply(_r.transpose()));
}
const across = (v, d) => v.addScaledVector(d, -v.dot(d));
const handSize = R => 1 / (R.waist.scale.y * R.chest.scale.y);   // (what is in her hand keeps its size, so the hand does too: newwoman/frame.js)
function hold(R, A, fist, h, p, g, d){   // (d null: g is the whole hand's turn, already known)
  const sh = A.sh, wr = A.wr;
  const big = handSize(R);
  _s.copy(sh.position); sh.scale.setScalar(1); wr.scale.setScalar(big); wr.position.set(0, -DIM.fore, 0);
  if (d){ _side.set(0, -d.z, d.y).addScaledVector(across(_x.copy(DOWN), d), 0.2).normalize(); across(_n.copy(DOWN), g).normalize(); } else _W.copy(g);
  _f.subVectors(h, _s).normalize();   // (the forearm's way: the arm's, to start with)
  let over = 0, k = 1;
  for (let i = 0; i < (d ? 4 : 1); i++){
    if (d){
      _arm.copy(_f); across(_f, d).addScaledVector(_side, SIDE).normalize(); if (i) _f.add(_was).normalize(); _was.copy(_f);
      frame(g, _n, d, _f, _W);
      const bent = _f.angleTo(_arm) - LEAN.from; if (bent > 0) _W.premultiply(_q2.setFromAxisAngle(_x.crossVectors(_f, _arm).normalize(), Math.min(bent, LEAN.most)));
    }
    _w.copy(fist).multiplyScalar(big).applyQuaternion(_W).negate().add(h);   // the wrist
    sh.position.copy(_s); _t.subVectors(_w, _s); let len = _t.length();
    over = Math.min(Math.max(0, len - ARM + 0.004), FIGURE.reach); len -= over;
    sh.position.addScaledVector(_t.normalize(), over);
    solveArm(A, _w, p);
    _f.set(0, -1, 0).applyQuaternion(A.el.quaternion).applyQuaternion(sh.quaternion);
    k = Math.min(Math.max(1, len / (ARM - 0.002)), FIGURE.give);
  }
  sh.scale.y = k; wr.scale.y = big / k;
  wr.quaternion.copy(sh.quaternion).multiply(A.el.quaternion).invert().multiply(_W);
}
// where the body's elbow points, off the line of its arm
function pole(sh, el, hand, out){
  at(sh, _x); at(hand, _y).sub(_x).normalize(); at(el, out).sub(_x); out.addScaledVector(_y, -out.dot(_y));
  return out.lengthSq() > 1e-5 ? out.normalize() : out.set(0, -1, -0.2).normalize();
}
// each fist on what the body's is on; says how the fingers close: [how far, on what, a finger on the trigger]
const FREE = [0.35, 'fist', 0], HILT = [1, 'hilt', 0], GUN = [1, 'grip', 1], FIST = [1, 'fist', 0];
const _wp = V(), _wh = V(), _wd = V(), _wq = Q(), _gd = V();
function weaponHand(R, u){
  const A = R.armR, sh = u.weaponArm || u.offArmR, el = u['fore:weaponArm'] || u.elbowR;
  if (u.gunR) return gun(R, A, 1, sh, el, u.gunR);
  if (u.staff && u.gripR) return staff(R, A, FIST_R, HILT_R, sh, el, u.gripR);
  const f = u.fist || u.wristBlade || el, held = u.saber && u.fist && u.saber.parent === u.fist.parent && u.saber.visible ? u.saber : f;
  at(f, _wh); pole(sh, el, f, _wp);
  if (!u.saber){ if (f === u.wristBlade) _wh.setFromMatrixPosition(_m.multiplyMatrices(_inv, _r.copy(f.matrixWorld).multiply(BLADE_FIST))); hold(R, A, GRIP_R, _wh, _wp, turn(f, _wq), null); return FIST; }   // (nothing in it: a fist down the forearm's line)
  hold(R, A, FIST_R, _wh, _wp, HILT_R, _wd.set(0, -1, 0).applyQuaternion(turn(held, _q)));
  return HILT;
}
function offHand(R, u){
  const A = R.armL, el = u.elbowOff || u.elbowL || u['fore:offArm'];
  if (u.gunL) return gun(R, A, -1, u.offArm, el, u.gunL);
  if (u.staff && u.gripL && !(u.staff.userData.cut)) return staff(R, A, FIST_L, HILT_L, u.offArm, el, u.gripL);
  const on = u.offShut && u.offShut.scale.x > 0.5, f = on ? u.offShut : u.offOpen || el;
  at(f, _wh); pole(u.offArm, el, f, _wp);
  if (!on){ A.sh.scale.setScalar(1); A.wr.scale.setScalar(handSize(R)); solveArmClear(A, _wh, _wp); A.wr.quaternion.identity(); return FREE; }
  hold(R, A, FIST_L, _wh, _wp, HILT_L, _wd.set(0, -1, 0).applyQuaternion(turn(u.offSaber && u.offSaber.visible ? u.offSaber : u.saber, _q)));
  return HILT;
}
// a gun lies in the hand as it does in the hero's (player/model/weapons.js), whichever way it points
function gun(R, A, side, sh, el, g){
  at(g, _wh); pole(sh, el, g, _wp);
  hold(R, A, side > 0 ? GRIP_R : GRIP_L, _wh, _wp, turn(g, _wq).multiply(GUN_REST), null);
  return GUN;
}
// a pole: its grip marker stands where the body's wrist goes, the pole a hand's breadth in front of it (enemies/mesh.js holdArm)
function staff(R, A, fist, g, sh, el, grip){
  turn(grip, _wq); at(grip, _wh).addScaledVector(_gd.set(0, 0, 1).applyQuaternion(_wq), 0.08 * _t.setFromMatrixScale(_m.multiplyMatrices(_inv, grip.matrixWorld)).x);
  pole(sh, el, grip, _wp);
  hold(R, A, fist, _wh, _wp, g, _wd.set(0, -1, 0).applyQuaternion(_wq));
  return HILT;
}

// the body's flash as it is hit, and its glow as it winds up, on the figure
function glow(F, M){
  if (!M) return;
  const k = M.emissiveIntensity;
  if (k < 1e-3 && !F.lit) return;
  F.lit = k >= 1e-3;
  for (const { m, c, i } of F.mats){
    if (m.userData.glow) m.userData.glow.copy(M.emissive).multiplyScalar(k * FIGURE.glow);   // (a figure drawn in one piece: player/model/merge.js)
    else if (F.lit){ m.emissive.copy(M.emissive); m.emissiveIntensity = k * FIGURE.glow; } else { m.emissive.copy(c); m.emissiveIntensity = i; }
  }
}

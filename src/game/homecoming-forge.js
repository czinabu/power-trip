// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAY HOME, AT THE FORGE: one season later, the second half of it (data/homecoming.js `forge` has the words, the lenses and
// who is there; game/homecoming.js runs it and has the clock). Its frame: the anvil is at the middle of it with the furnace
// behind, and everybody is on the far side of it, looking out along +z.
//
//   spark   her last blow, as the picture changes · lift  he can · give  and he holds it out to you · eyes  from where he is: it
//   comes down over the picture as you hold F (S.fill, ui/helm-view.js) · on · out  the two helmets, face to face · knock  three
//   times on it, and he says who it is · clan  and all of them knock · whole  and he answers
//
// The forge is a story's, not the hub's (world/arenas/covert-hub.js L.story), so this turns its fires, and moves everybody in it,
// for as long as it is up: behind the last card and the results too.

import * as THREE from 'three';
import { scene, camera } from '../engine/renderer.js';
import { G, shared, player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { groundAt } from '../world/collision.js';
import { toonUnique, inkify } from '../world/ink.js';
import { qualityLevel } from '../engine/quality.js';
import { solveArm } from '../player/anim/ik.js';
import { disposeTree } from '../player/mesh.js';
import { settleCloth } from '../player/model/cloth.js';
import { sparks } from '../fx/ink.js';
import { anvil, knockSound } from '../audio/knock.js';
import { helmView } from '../ui/helm-view.js';
import { commsSpeaker } from './story.js';
import { makeFigure, heroFigure, stepFigure, dropFigure } from './cast.js';
import { hear } from './hear.js';
import { rook, rookAt, rookLook, rookReach, rookRap, rookGlad, rookWear, updateRook, ownHelm, bucketMesh, knock, knuckles, LAND, TAPS } from './rook.js';
import { keepsakeGiven } from './keepsake.js';
import { bodyOf } from './homecoming-throne.js';
import { KNOCK } from '../data/rook.js';
import { FOLK_LOOKS, folkFigure } from '../data/temple-folk.js';
import { HOME, ANVIL_TOP } from '../data/homecoming.js';

const D = HOME.forge, UP = THREE.Object3D.DEFAULT_UP, X = new THREE.Vector3(1, 0, 0), QUARTER = Math.PI / 2, HELD = 0.235, SIZE = 0.8488;   // SIZE: the helmet's, the same as on his head
const mid0 = [0, -1.3];   // what they all stand round
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const _view = new THREE.Frustum(), _pv = new THREE.Matrix4(), _ball = new THREE.Sphere(new THREE.Vector3(), 2);
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();

// her hammer: a square head on a long handle, the head up out of her fist
function hammer(){
  const g = new THREE.Group(), iron = toonUnique(0x5a6068), wood = toonUnique(0x5a3e2a), head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.22), iron), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.46, 8), wood);
  head.position.y = 0.3; shaft.position.y = 0.09; inkify(head, 0.008); g.add(head, shaft); g.traverse(o => { o.userData.noBake = true; o.castShadow = true; }); return g;
}

export function forgeStage(S){
  const at = S.at, yaw = S.A.yaw, me = () => S.mine, low = qualityLevel() === 'low', folk = [], t0 = G.gt;
  const mid = at(0, 1.6, -1.3), his = new THREE.Vector3(), eyes = new THREE.Vector3(), P = { at: new THREE.Vector3(), left: new THREE.Vector3() };
  let t = 0, turn = 0, helm = ownHelm(), gaze = true, lift = -1, give = -1, eye = false, on = -1, out = false, tap = -1, struck = false, clan = -1, beat = 0, side = false;
  helm.scale.setScalar(SIZE); at(...ANVIL_TOP, helm.position); helm.quaternion.setFromAxisAngle(UP, yaw + 0.04); scene.add(helm);

  /* ---------- who is there ---------- */
  for (const q of D.folk){
    if (low && q.more) continue; at(q.at[0], 0, q.at[1], _v); const face = yaw + Math.atan2(mid0[0] - q.at[0], mid0[1] - q.at[1]); let F;
    if (q.who) F = makeFigure(q.who, _v.x, _v.z, face, { scene: true });
    else {
      const L = FOLK_LOOKS[q.look], target = heroFigure(folkFigure(q.look, q.seed));
      F = { name: '', g: target.group, target, kind: 'hero', own: true, scale: L.scale || 1, walk: null, talk: false, look: null, t: q.seed * 1.7 + q.at[0], gest: 0, turn: 0, sort: q.look, seed: q.seed, child: (L.scale || 1) < 0.8, film: true, stand: q.hammer ? 'easy' : null };
      F.g.scale.setScalar(F.scale); F.g.position.set(_v.x, groundAt(_v.x, _v.z, 3), _v.z); F.g.rotation.y = face; scene.add(F.g); stepFigure(F, 1 / 60); F.target.vis.updateWorldMatrix(true, true); settleCloth(F.target, 1);
    }
    if (!F) continue; F.g.userData.noBake = true;
    const guns = []; F.g.traverse(o => { if (o.userData.weapon && !o.visible) guns.push(o); }); for (const o of guns) o.removeFromParent();   // (nobody here has come armed: half of what a hero's figure is made of)
    if (F.target) for (const C of F.target.cloth || []) C.passes = Math.min(C.passes, 3);   // (they stand still: a cape hangs the same at half the work)
    if (q.wears){ const b = bucketMesh(); b.position.set(0, 0.13, 0); b.rotation.set(0.05, 0.08, 0.06); b.scale.setScalar(1.2); F.target.rig.head.add(b); }
    if (q.hammer){ const h = hammer(); h.position.set(0, -0.08, 0.03); h.rotation.set(1.35, 0, 0); F.target.rig.armR.wr.add(h); }
    folk.push({ F, q, owed: 0 });
  }
  function place([x, z], face){ at(x, 0, z, _v); const R = rook(), wears = R && R.wear; rookAt(_v.x, _v.z, yaw + face, { y: S.A.y, pose: 'still' }); if (wears) rookWear(true, true, 'mine'); }
  place(D.gaze, Math.atan2(ANVIL_TOP[0] - D.gaze[0], ANVIL_TOP[2] - D.gaze[1])); rookWear(false); keepsakeGiven(true); see();   // (the bucket is off your belt for good)
  function see(){ const g = bodyOf(S), R = rook(); if (g) eyes.set(g.position.x, g.position.y + (S.kneels ? 1.86 : 2.5), g.position.z); if (R) his.set(R.F.g.position.x, R.F.g.position.y + 1.45, R.F.g.position.z); }

  /* ---------- the helmet ---------- */
  // where he has it: at his chest, as high as he can get it, and held out to you; and where you have it, over him and out of his sight
  const from = (q, x, y, z) => [q[0] + x, y, q[1] + z], CHEST = from(D.rook, 0, 1.52, 0.34), HIGH = from(D.rook, 0, 1.95, 0.05), OUT = from(D.face, 0.38, 1.36, -0.02), OVER = from(D.face, 0.16, 2.12, -0.02), BROW = from(D.face, 0.235, 1.63, 0.02);
  // either side of something that faces `turn`. at: the side on the right of whoever is in front of it
  function sides(p, turn, k = HELD, dy = -0.03){ const a = yaw + turn, c = Math.cos(a), s = Math.sin(a); P.at.set(p.x + c * k, p.y + dy, p.z - s * k); P.left.set(p.x - c * k, p.y + dy, p.z + s * k); return P; }
  const _l = new THREE.Vector3(), _r = new THREE.Vector3();
  function hisHands(turn, dy, o){ sides(helm.position, turn, 0.2, dy); rookReach({ L: _l.copy(P.at), R: _r.copy(P.left), ...o }); }   // (he is behind it)
  function gazing(){ rookReach({ L: at(-0.6, 1.3, -0.24, _l), R: at(-0.86, 1.18, -0.1, _r), lean: 0.12, nod: 0.05, up: 0.05, open: 0.3 }); }   // (both hands on the edge of the anvil, and up on his toes)
  function lifting(dt){   // it doesn't want to come, and then it does, and then it is over his head
    lift += dt; const g = lift - 0.35, a = g < 0 ? 0 : g < 0.45 ? 0.05 * smooth(g / 0.2) + Math.sin(t * 43) * 0.006 : 0.05 + 0.95 * smooth((g - 0.45) / 0.45), b = smooth((g - 0.95) / 0.5);
    at(...ANVIL_TOP, helm.position).lerp(at(...CHEST, _w), a).lerp(at(...HIGH, _w), b); helm.position.y += b * Math.sin(t * 9) * 0.006;
    at(b * Math.sin(t * 5.3) * 0.012, 0, 0, _w).sub(at(0, 0, 0, _v)); helm.position.add(_w);
    helm.quaternion.setFromAxisAngle(UP, yaw + 0.04 * (1 - a)).multiply(_q.setFromAxisAngle(X, -0.12 * b)); hisHands(0, -0.06 - 0.11 * b, { high: b > 0.4, lean: 0.2 * (1 - a), nod: -0.08 * b, up: 0.05 });
  }
  function giving(dt){   // (its face the way he is facing: it goes on him as it is)
    give += dt; const k = smooth(give / 0.5);
    if (!eye){ at(OUT[0] - 0.14 * (1 - k), OUT[1] - 0.05 * (1 - k), OUT[2], helm.position); helm.quaternion.setFromAxisAngle(UP, yaw + QUARTER); }
    if (give < 1.7) hisHands(QUARTER, -0.06, { lean: 0.1 * k }); else rookReach(null);
    if (!me()) return; if (give < 0.9){ player.touch = { look: helm.position.clone() }; return; }
    sides(helm.position, QUARTER); player.touch = { at: P.at.clone(), left: P.left.clone(), look: give < 2 ? helm.position.clone() : his, elbow: 0.4, lean: 0.06 };
  }
  function going_on(dt){
    const f = S.fill, k = smooth(f / 0.36); at(...OUT, helm.position).lerp(at(...OVER, _w), k); helm.quaternion.setFromAxisAngle(UP, yaw + QUARTER); helm.visible = f < 0.4 && on < 0;
    helmView(on >= 0 ? 1 : clamp((f - 0.26) / 0.74, 0, 1));
    if (on >= 0) on += dt; if (!me()) return;
    if (on > 0.7){ player.touch = { look: his }; return; }
    at(OVER[0] + 0.14, 1.62, OVER[2], _v); sides(helm.visible ? helm.position : _v, QUARTER, 0.25); player.touch = { at: P.at.clone(), left: P.left.clone(), look: his, elbow: 0.7, lean: 0.06 };
  }

  /* ---------- three knocks: yours, everybody's, and his ---------- */
  function knocking(dt){
    const far = tap < 0 || tap > TAPS + 0.4 ? 1 : knuckles(tap); at(...BROW, _v);
    if (tap >= 0){ tap += dt; if (tap >= LAND && !struck){ struck = true; knock('helm', _v, { size: 0.45 }); } }
    if (me()) player.touch = tap > TAPS + 0.75 ? { look: his } : { at: at(BROW[0] + 0.09 + far * 0.13, BROW[1] + far * 0.05, BROW[2] - 0.05 * far, _w).clone(), look: his, elbow: 0.4, lean: 0.03 };
  }
  // a fist on a breastplate, `far` off it, in the chest's own space
  const _pole = new THREE.Vector3();
  function thump(F, k, far){
    const R = F.target && F.target.rig; if (!R || k <= 0) return; _qa.copy(R.armR.sh.quaternion); _qb.copy(R.armR.el.quaternion);
    solveArm(R.armR, _v.set(-0.02, 0.1, 0.27 + far * 0.17), _pole.set(0.9, -0.4, 0.1)); R.armR.sh.quaternion.slerpQuaternions(_qa, R.armR.sh.quaternion.clone(), k); R.armR.el.quaternion.slerpQuaternions(_qb, R.armR.el.quaternion.clone(), k);
  }
  const BREATH = 0.55;   // s before they do
  function answer(dt){
    if (clan < 0) return; clan += dt;
    while (beat < KNOCK.n && clan >= BREATH + LAND + beat * KNOCK.gap){ knockSound('hull', at(0, 1.2, -4), 0.7, beat); knockSound('helm', at(-2.6, 1.2, -2.8, _w), 0.55, 1); knockSound('helm', at(2.6, 1.2, -2.8, _w), 0.5, 1); anvil(at(-1.2, 1.2, 0, _w), 0.75); at(-0.8, 1.28, 0, _w); sparks(V3(_w.x, _w.y, _w.z), 0xffc070, 6, 4); beat++; }
  }
  function down(){ S.stand(...D.you, -QUARTER); player.kneel = {}; player._kneel = 1; }   // on one knee in front of him, and nobody has seen you get there
  // your hand on his shoulder, as long as it is up
  function beside(){ const q = D.stand.rook; if (me()) player.touch = { left: at(q[0] + 0.17, 1.29, q[1] + 0.02, P.left).clone(), look: side ? at(0, 1.9, -5).clone() : his, lean: 0.03, elbow: 0.3 }; }

  return {
    act(name, late = 0){
      if (name === 'spark'){ anvil(at(0, 1.3, 0, _v), 0.9); at(ANVIL_TOP[0] + 0.24, ANVIL_TOP[1] - 0.12, ANVIL_TOP[2] + 0.05, _v); sparks(V3(_v.x, _v.y, _v.z), 0xffc070, 16, 6); caption(); if (me()) player.touch = { look: helm.position.clone() }; }
      if (name === 'lift'){ gaze = false; lift = late; place(D.rook, 0); rookGlad(1); if (me()) player.touch = { look: his }; }
      if (name === 'give'){ gaze = false; lift = -1; give = late; S.kneels = true; place(D.face, QUARTER); rookGlad(0); if (me()) down(); }
      if (name === 'eyes') eye = true;
      if (name === 'on'){ on = late; helm.visible = false; knockSound('helm', his, 0.4, 1); }
      if (name === 'out'){ eye = false; give = -1; on = -1; helmView(null); helm.visible = false; rookReach(null); rookWear(true, true, 'mine'); tap = -1; out = true; }
      if (name === 'knock'){ tap = late; struck = late > 1; }
      // on their feet and side by side, with all of them in front
      if (name === 'clan'){ clan = late; beat = late > 1 ? KNOCK.n : 0; out = S.kneels = false; place(D.stand.rook, Math.PI); if (me()){ player.kneel = null; player._kneel = 0; S.stand(...D.stand.you, Math.PI); } }
      if (name === 'whole'){ side = true; rookRap(0.5, 0.9, true); }   // (and he answers them)
    },
    yours(){ if (clan >= 0) S.stand(...D.stand.you, Math.PI); else if (S.kneels) down(); },   // (as at the throne)
    step(dt){
      t += dt; see();
      for (const a of shared.hubAnim || []) a.fn(a.obj, t0 + t, a.base);
      if (gaze) gazing(); if (lift >= 0) lifting(dt); if (give >= 0) giving(dt); if (eye || on >= 0) going_on(dt); if (out) knocking(dt); if (clan >= 0){ answer(dt); beside(); }
      rookLook(clan >= 0 ? at(0, 2.2, -5) : gaze || lift >= 0 && lift < 1.2 ? helm.position : eyes); updateRook(dt, false); const R = rook(); if (R) R.F.g.visible = !eye && on < 0;   // (it is he who is looking)
      const who = commsSpeaker(), k = clan < 0 ? 0 : clamp(clan / 0.45, 0, 1) * (1 - clamp((clan - 2.6) / 0.6, 0, 1)), far = clan < BREATH ? 1 : knuckles(clan - BREATH);
      // (a dozen of them, and most of the lenses have two or three in them: whoever is out of the picture is brought up to date a few times a second)
      _view.setFromProjectionMatrix(_pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); turn++;
      folk.forEach((a, i) => {
        const g = a.F.g; a.owed += dt; _ball.center.copy(g.position).y += 1.4; g.visible = t < 0.5 || _view.intersectsSphere(_ball); g.matrixWorldAutoUpdate = g.visible; if (!g.visible && (turn + i) % 8) return;
        a.F.talk = !!a.F.name && who === a.F.name; a.F.look = mid; hear(a.F.target, a.F.name); stepFigure(a.F, a.owed); a.owed = 0; if (!a.q.hammer) thump(a.F, smooth(k), far);
      });
    },
    end(){ for (const a of folk) dropFigure(a.F); folk.length = 0; scene.remove(helm); disposeTree(helm); helmView(null); rookReach(null); rookLook(null); rookGlad(0); S.kneels = false; if (cap){ cap.remove(); cap = null; } },
  };
}
// where it is, and when, the way a scene has it (styles/hud.css .cs-where)
let cap = null;
function caption(){
  if (cap) cap.remove(); cap = document.body.appendChild(document.createElement('div')); cap.id = 'homeplace';
  for (const s of D.where) cap.appendChild(document.createElement('div')).textContent = s;
}

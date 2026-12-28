// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CLONES ON SET: the bodies of the ARC trooper's story (game/ramp.js, game/no-answer.js, game/lift-door.js, game/docks.js), each a
// figure (game/cast.js) with what a cutscene never asks of one: down on a knee, dragged by the arms, its hands bound, its rifle
// on the ground, and the colour of its visor, which is how you can tell who is in there.
//
//   castBody(who, x, z, yaw)    somebody from data/cast.js by name, or a type with a look of its own ({ model, color, eye, cloth })
//   stepBody(F, dt, o)          one frame. o: look (a point) · kneel, knees (0..1) · dead (its legs hold nothing: it is being dragged) ·
//                               lean (rad, back) · talk · aim (rad: the rifle brought up that far, at whoever it faces) · still (y is somebody else's business: on a ramp, in the air)
//   visor(g, k, color)          k of the way from its own colour to this one · unarm(F, on)   its rifle, gone or back · bind(F)   binders
//   dropBody(F)
//   squadAt(A, spots, x, z, aim) · letGo(list)   and the squad themselves, posted round a scene

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { groundAt } from '../world/collision.js';
import { makeFigure, stepFigure, dropFigure, knownFigure } from './cast.js';
import { allies } from '../allies/squad.js';
import { standMate } from '../allies/company.js';
import { inFrame } from './beats.js';

export function castBody(who, x, z, yaw, o = {}){
  if (typeof who === 'string') return makeFigure(who, x, z, yaw, { scene: true, ...o });
  const g = buildEnemyMesh({ ranged: true, scale: 1, ...who }, { variant: who.variant ?? 0, wear: 0.2 });
  g.traverse(m => { if (m.isLight) m.visible = false; });
  g.position.set(x, groundAt(x, z, 3.2), z); g.rotation.y = yaw; scene.add(g);
  return knownFigure({ name: '', g, own: true, kind: 'foe', scale: who.scale || 1, walk: null, talk: false, look: null });
}
export function dropBody(F){ if (F && F.prop){ scene.remove(F.prop); F.prop = null; } dropFigure(F); }

export function stepBody(F, dt, o = {}){
  if (!F || !F.g || !(dt > 0)) return;
  const g = F.g, down = (o.kneel || 0) > 0.02 || (o.knees || 0) > 0.02 || o.dead;
  F.talk = !!o.talk; F.level = o.aim || 0;
  if (F.kind !== 'foe' || !down && !o.still && !o.lean && !o.face) { F.look = o.look || null; if (F.kind === 'foe') F.kneelOne = 0; return stepFigure(F, dt); }
  g.userData.talk = F.talk; F.kneelOne = o.kneel || 0; F.kneel = F.knees = o.knees || 0;
  if (o.face != null) turnBody(g, o.face, dt, o.rate);
  if (!o.still) g.position.y += (groundAt(g.position.x, g.position.z, g.position.y + 0.6) - g.position.y) * Math.min(1, dt * 12);
  g.rotation.x = o.lean ? -o.lean : 0;
  updateLegs(F, g, dt, down ? 'off' : 'ground');
  updateUpper(F, g, dt, o.look ? { x: o.look.x, y: o.look.y ?? g.position.y, z: o.look.z } : null);
  if (o.bow && g.userData.head) g.userData.head.rotation.x += o.bow;
}
export function turnBody(g, want, dt, rate = 6){ const d = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)); g.rotation.y += d * Math.min(1, dt * rate); return Math.abs(d); }

export const VISOR = { red: new THREE.Color(0xff3a2a), blue: new THREE.Color(0x5ab8ff) };
export function visor(g, k, to = VISOR.red){
  const u = g.userData, E = u.eye; if (!E) return;
  if (!u.ownEye){ u.ownEye = []; E.traverse(m => { if (m.isMesh && m.material && m.material.color){ m.material = m.material.clone(); u.ownEye.push([m.material, m.material.color.clone()]); } }); }
  for (const [m, c] of u.ownEye) m.color.copy(c).lerp(to, k);
}
// lay: it is on the ground by him, not gone
export function unarm(F, off = true, lay = null){
  const r = F && F.g.userData.rifle; if (!r) return; r.visible = !off;
  if (F.prop){ scene.remove(F.prop); F.prop = null; }
  if (off && lay){ const p = F.prop = r.clone(); p.visible = true; p.position.set(lay.x, groundAt(lay.x, lay.z, 3) + 0.07, lay.z); p.rotation.set(0, lay.yaw || 0, Math.PI / 2, 'YXZ'); p.scale.setScalar(F.g.scale.x || 1); scene.add(p); }
}
// a band of light round the wrists and one round the arms, the way the hunters do it (game/bounty-quarry.js)
export function bind(F, color = 0xff5a3a, behind = false){
  const u = F.g.userData, mat = new THREE.MeshBasicMaterial({ color, toneMapped: false }); unarm(F);
  if (behind){ const w = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.026, 6, 16), mat); w.rotation.x = Math.PI / 2; w.position.set(0, 1.07, -0.34); w.scale.x = 1.25; F.g.add(w); F.g.updateMatrixWorld(true); if (u.chest) u.chest.attach(w); F.cuffs = w; return; }   // (his hands behind his back)
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.024, 6, 20), mat); m.rotation.x = Math.PI / 2; m.position.y = 1.36; m.scale.z = 0.8; F.g.add(m);
  F.g.updateMatrixWorld(true); if (u.chest) u.chest.attach(m); F.cuffs = m;
}

// the squad, stood round it (A, their places in it) with their eyes on a point of it, and their rifles too while `aim` says so (`not`: all but him). → whoever it moved
export function squadAt(A, spots, x, z, aim, not = null){
  const at = inFrame(A, x, 0, z).clone(), out = [];
  for (const a of allies){
    const s = spots[out.length]; if (a.net || a === not || a.state === 'down' || !s) continue; const p = inFrame(A, s[0], 0, s[1]), face = () => Math.atan2(at.x - a.group.position.x, at.z - a.group.position.z);
    standMate(a, p.x, p.z, Math.atan2(at.x - p.x, at.z - p.z)); a.hand = () => ({ face: face(), still: true, aim: aim() ? { x: at.x, y: at.y, z: at.z } : null }); out.push(a);
  }
  return out;
}
export const letGo = (list) => { for (const a of list) a.hand = null; };

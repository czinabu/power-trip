// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* EVERYBODY WHO TAKES UP ROOM — whoever is standing about and is not a foe: a partner, a squadmate, somebody being got out, the
   people of a hub, a scene's cast left on the field, a crowd's nearest. The four builders of bodies (player/model/index.js,
   enemies/mesh.js, enemies/civilian.js, boss/mesh.js) hand each one in as it is made, and a crowd (fx/crowd.js) hands itself
   in, so nobody has to remember to make a new character solid: it is, for as long as it is in the scene, seen and upright.
   One that lies on the ground, a hologram, or `userData.ghost` on its group takes up none.

     standing()        this frame's: [{ g, pos, r, vx, vz (its last step, m) }], hero and foes left out
     keepApart(...)    a body the game moves stops at theirs (allies/squad.js, enemies/heroroom.js)

   The hero's own side of it is player/contact.js. */

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, shared, player, enemies } from '../state.js';
import { CONTACT } from '../data/movement.js';

const known = [], crowds = [];   // (held weakly: a body that is dropped is forgotten by itself)
const _h = new THREE.Vector3();

// root: the body's group, or a piece inside it (a hero's model, which its owner puts in a group of his own: then `inner`)
export function person(root, head = null, inner = false){
  known.push({ ref: new WeakRef(root), head: head ? new WeakRef(head) : null, inner, pos: null, own: new THREE.Vector3(), x: NaN, z: 0, vx: 0, vz: 0, up: false, look: 0, r: 0, g: null });
  return root;
}
export function crowdBodies(C){ crowds.push(new WeakRef(C)); }

const inScene = g => { for (let o = g; o; o = o.parent){ if (!o.visible || o.userData.ghost) return false; if (o === scene) return true; } return false; };
const within = (g, set) => { for (let o = g; o; o = o.parent) if (set.has(o)) return true; return false; };
const seeThrough = g => { let m = null; g.traverse(o => { if (!m && o.isMesh && o.visible) m = Array.isArray(o.material) ? o.material[0] : o.material; }); return !!m && !!m.isMeshBasicMaterial && m.transparent; };
// on its feet, its knees or a seat: the head is up off the ground it stands on
function upright(P, g){
  const head = P.head && P.head.deref();
  if (!head) return Math.abs(g.rotation.x) < 0.8 && Math.abs(g.rotation.z) < 0.8;
  return head.getWorldPosition(_h).y - P.pos.y > CONTACT.upright * g.scale.y;
}

let list = [], at = -1, turn = 0;
const foes = new Set();
export function standing(){
  if (at === G.gt) return list;
  const dt = G.gt - at, me = player.group.position; at = G.gt; turn++;
  list = []; foes.clear(); foes.add(player.group);
  for (const e of enemies) foes.add(e.group);
  if (shared.boss && shared.boss.group) foes.add(shared.boss.group);
  for (let i = known.length - 1; i >= 0; i--){
    const P = known[i], root = P.ref.deref();
    if (!root){ known[i] = known[known.length - 1]; known.pop(); continue; }
    const g = P.inner ? root.parent : root;
    if (!g || g === scene || !g.parent || within(g, foes) || !inScene(g)){ P.x = NaN; P.look = 0; continue; }
    P.g = g; P.pos = g.parent === scene ? g.position : g.getWorldPosition(P.own);
    if (Math.abs(P.pos.x - me.x) > CONTACT.far || Math.abs(P.pos.z - me.z) > CONTACT.far){ P.x = NaN; continue; }
    if (P.look <= turn){ P.up = upright(P, g) && !seeThrough(g); P.look = turn + 8 + (i & 7); }   // (looked at again a few times a second, not all in one frame)
    const go = dt > 0 && dt < 0.2 && P.x === P.x;
    P.vx = go ? P.pos.x - P.x : 0; P.vz = go ? P.pos.z - P.z : 0; P.x = P.pos.x; P.z = P.pos.z;
    if (!P.up) continue;
    P.r = CONTACT.person * Math.max(0.5, Math.abs(g.scale.x)); list.push(P);
  }
  for (let i = crowds.length - 1; i >= 0; i--){
    const C = crowds[i].deref();
    if (!C){ crowds.splice(i, 1); continue; }
    if (inScene(C.group)) C.near(me.x, me.z, CONTACT.crowd, (x, y, z, s) => list.push({ g: C.group, pos: { x, y, z }, r: CONTACT.person * s, vx: 0, vz: 0 }));
  }
  return list;
}

/* out of one body at `at`, for a body at `p` that stood at (x0, z0) before its step: what the step took it in by comes off, so it
   slides round, and at `give` m/s it also backs out of one it is already in. `reach`: how near the two may be */
export function setOut(p, x0, z0, at, reach, give){
  if (Math.abs(p.y - at.y) > CONTACT.high) return;
  const dx = p.x - at.x, dz = p.z - at.z, d2 = dx * dx + dz * dz;
  if (d2 >= reach * reach || d2 < 1e-6) return;
  const d = Math.sqrt(d2), nx = dx / d, nz = dz / d, into = -((p.x - x0) * nx + (p.z - z0) * nz), out = Math.min(reach - d, Math.max(0, into) + give);
  p.x += nx * out; p.z += nz * out;
}
/* a body the game moves (its group `g`, its half-width `r`) kept out of everybody standing there. One that hasn't stirred is left
   where it was put: whoever holds somebody, or was set down close to them, isn't pushed off. `skip`: who it leaves to others */
export function keepApart(g, r, x0, z0, dt, skip = null){
  const p = g.position;
  if (Math.abs(p.x - x0) + Math.abs(p.z - z0) < 1e-4) return;
  for (const P of standing()) if (P.g !== g && P.pos !== p && !(skip && skip(P))) setOut(p, x0, z0, P.pos, r + P.r, CONTACT.yield * dt);
}

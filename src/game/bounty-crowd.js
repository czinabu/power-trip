// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PEOPLE AND THINGS OF A BOUNTY HUNT (game/bounty.js): the board, the witness, the crates and bedrolls to turn over, and
// the crowd the target hides in. Each screen builds its own from the hunt as it was dealt (game/bounty-deal.js), as a hero
// first comes near, a figure a frame at most: a hero-model figure is a dear thing to draw.

import * as THREE from 'three';
import { shared } from '../state.js';
import { heroFigure, stepFigure } from './cast.js';
import { slim } from '../world/arenas/tython-folk.js';
import { settleCloth } from '../player/model/cloth.js';
import { disposeTree } from '../player/mesh.js';
import { groundAt } from '../world/collision.js';
import { qualityLevel } from '../engine/quality.js';
import { TRAITS } from '../data/bounties.js';
import { lookFor } from './bounty-deal.js';

const SHOW = { low: 36, medium: 48, high: 56 }, LIVE = { low: 16, medium: 26, high: 30 };   // m, as the zone's other people (game/zone-quests.js)
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0.05, ...o });
const glow = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const add = (g, geo, m, x, y, z, ry = 0, rx = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.castShadow = true; g.add(o); return o; };
const drop = (g) => { if (!g) return; if (g.parent) g.parent.remove(g); disposeTree(g); };

/* ---------- people ---------- */
// one: { x, z, yaw, look, size: [height, width] }. Built when it is first needed (stepPeople)
export const person = (o) => ({ ...o, F: null, talkT: 0, glance: 0, t: Math.random() * 6 });
function build(p){
  const target = heroFigure({ kind: 'hero', as: 'jedi', look: { jedi: p.look } });
  slim(target);
  const F = { g: target.group, target, kind: 'hero', own: true, scale: 1, walk: null, talk: false, look: null, t: Math.random() * 10, gest: 0, turn: 0, sort: 'town', seed: p.i ?? Math.round(Math.abs(p.x * 3 + p.z)) };
  const [h, w] = p.size || [1, 1];
  F.g.scale.set(w, h, w);
  F.g.position.set(p.x, groundAt(p.x, p.z, 3), p.z); F.g.rotation.y = p.yaw || 0;
  shared.arenaGroup.add(F.g);
  stepFigure(F, 0); target.vis.updateWorldMatrix(true, true); settleCloth(target, 1);
  p.F = F;
}
export function dropPerson(p){ if (p && p.F){ drop(p.F.g); p.F = null; } }
// everyone in `list`, once a frame. me: the hero on this screen
export function stepPeople(list, me, dt){
  const q = qualityLevel(), far = SHOW[q] || SHOW.medium, live = LIVE[q] || LIVE.medium;
  let built = false;
  for (const p of list){
    if (p.gone) continue;
    const at = p.F ? p.F.g.position : p, d = Math.hypot(at.x - me.x, at.z - me.z);
    if (!p.F){ if (!built && d < far + 8){ build(p); built = true; } else continue; }
    const F = p.F;
    F.g.visible = d < far;
    if (dt <= 0) continue;
    if (p.leave){   // walking off: gone once they are out of the way
      if (!F.walk && !p.left){ p.left = true; F.walk = { x0: at.x, z0: at.z, x1: p.leave[0], z1: p.leave[1], t: Math.hypot(p.leave[0] - at.x, p.leave[1] - at.z) / 3.4, k: 0 }; }
      else if (!F.walk && p.left){ p.gone = true; dropPerson(p); continue; }
    }
    if (d > far) continue;
    p.talkT = Math.max(0, p.talkT - dt);
    // a few of a crowd talk among themselves, turn about: whoever is hiding never does
    p.t += dt;
    F.talk = p.talkT > 0 || (!!p.chat && !p.leave && (p.t + p.chat * 3) % 9 < 3 && d > 4);
    if (p.leave) F.look = null;
    else if (d < (p.chat != null ? 4 : 9)) F.look = { x: me.x, z: me.z };
    else F.look = p.mid || null;
    if (d < live) stepFigure(F, dt);
  }
}
// the crowd of a hunt, where it stands
export const crowdOf = (H) => H.people.map((p, i) => person({ x: p.x, z: p.z, yaw: p.yaw, look: lookFor(p), size: TRAITS.build[p.build].at, chat: p.it ? 0 : i + 1, it: !!p.it, i, mid: { x: H.hide.x, z: H.hide.z } }));

/* ---------- the board: a post with a slab of faces on it ---------- */
export function buildBoard(x, z, face, tint){
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(0.5, 0.62, 0.24, 10), mat(0x4a4640), 0, 0.12, 0);
  add(g, new THREE.CylinderGeometry(0.09, 0.12, 1.3, 8), mat(0x6a6258), 0, 0.8, 0);
  const slab = add(g, new THREE.BoxGeometry(1.7, 1.15, 0.1), mat(0x2a2c32), 0, 1.95, 0, 0, -0.12);
  add(slab, new THREE.BoxGeometry(1.82, 0.07, 0.16), mat(0x8a7a58), 0, 0.6, 0); add(slab, new THREE.BoxGeometry(1.82, 0.07, 0.16), mat(0x8a7a58), 0, -0.6, 0);
  const faces = [];
  for (let i = 0; i < 3; i++){   // three pucks, each with a head and shoulders over it
    const px = -0.54 + i * 0.54;
    add(slab, new THREE.BoxGeometry(0.44, 0.86, 0.02), glow(new THREE.Color(tint).multiplyScalar(0.28)), px, 0, 0.055);
    const h = new THREE.Group(); h.position.set(px, 0.02, 0.1); slab.add(h);
    add(h, new THREE.SphereGeometry(0.095, 10, 8), glow(tint), 0, 0.14, 0);
    add(h, new THREE.SphereGeometry(0.17, 12, 6, 0, 6.29, 0, 1.4), glow(tint), 0, -0.1, 0).scale.set(1, 1, 0.5);
    faces.push(h);
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 8, 8, 1, true), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 6.6; g.add(beam);
  g.position.set(x, groundAt(x, z, 2), z); g.rotation.y = face;
  shared.arenaGroup.add(g);
  return { g, faces, x, z, t: 0 };
}
export function stepBoard(B, dt){ B.t += dt; B.faces.forEach((f, i) => { f.rotation.y = Math.sin(B.t * 0.9 + i * 1.3) * 0.7; }); }
export const dropBoard = (B) => B && drop(B.g);

/* ---------- the things a search turns over ---------- */
export function buildThing(shape, at){
  const g = new THREE.Group(); let lid;
  if (shape === 'basket'){
    add(g, new THREE.CylinderGeometry(0.42, 0.34, 0.62, 10), mat(0x9a7a4a), 0, 0.31, 0);
    lid = add(g, new THREE.CylinderGeometry(0.46, 0.46, 0.09, 10), mat(0x7a5a34), 0, 0.66, 0);
  } else if (shape === 'pack'){
    add(g, new THREE.CapsuleGeometry(0.28, 0.5, 4, 8), mat(0x5a6048), 0, 0.28, 0, 0, 1.57).rotation.z = 1.57;
    lid = add(g, new THREE.BoxGeometry(0.5, 0.12, 0.5), mat(0x3a3e30), 0, 0.56, 0);
  } else {
    add(g, new THREE.BoxGeometry(0.95, 0.6, 0.7), mat(0x7a5f3e), 0, 0.3, 0);
    for (const x of [-0.34, 0.34]) add(g, new THREE.BoxGeometry(0.09, 0.64, 0.74), mat(0x4a3826), x, 0.31, 0);
    lid = add(g, new THREE.BoxGeometry(1.0, 0.09, 0.76), mat(0x8f7148), 0, 0.65, 0);
  }
  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), glow(0xffd24a)); spark.position.y = 1.15; g.add(spark);
  g.position.set(at.x, groundAt(at.x, at.z, 2), at.z); g.rotation.y = at.yaw;
  shared.arenaGroup.add(g);
  return { g, lid, spark, x: at.x, z: at.z, done: false, t: 0 };
}
export function openThing(t){ if (t.done) return; t.done = true; t.spark.visible = false; t.lid.position.x += 0.36; t.lid.position.y -= 0.12; t.lid.rotation.z = -0.62; }
export function stepThing(t, dt){ if (t.done) return; t.t += dt; t.spark.rotation.y += dt * 1.8; t.spark.position.y = 1.15 + Math.sin(t.t * 2.4) * 0.07; }
export const dropThing = (t) => drop(t.g);

/* ---------- the coat, thrown off ---------- */
export function throwCoat(x, z, color, yaw){
  const y = groundAt(x, z, 3), geo = new THREE.PlaneGeometry(1.5, 1.7, 6, 7), P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(P.getX(i) * 3.1 + i) * 0.12 + Math.cos(P.getY(i) * 2.6) * 0.14);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat(color, { side: THREE.DoubleSide }));
  m.castShadow = true; m.position.set(x, y + 1.5, z); m.rotation.set(-0.5, yaw, 0.3);
  shared.arenaGroup.add(m);
  return { m, y, vx: Math.sin(yaw + 2.2) * 2.6, vz: Math.cos(yaw + 2.2) * 2.6, vy: 3.2, t: 0 };
}
// flung up, turning over, and down flat where it falls. False once it has lain there long enough
export function stepCoat(c, dt){
  c.t += dt;
  const p = c.m.position, down = c.y + 0.07;
  if (p.y > down || c.vy > 0){
    c.vy -= 7 * dt; p.x += c.vx * dt; p.z += c.vz * dt; p.y = Math.max(down, p.y + Math.max(-2.4, c.vy) * dt);
    c.vx *= 1 - dt * 1.4; c.vz *= 1 - dt * 1.4; c.m.rotation.x += dt * 2.4; c.m.rotation.z += dt * 1.3;
  } else c.m.rotation.x += (Math.round((c.m.rotation.x + 1.571) / 3.1416) * 3.1416 - 1.571 - c.m.rotation.x) * Math.min(1, dt * 8);
  if (c.t < 24) return true;
  drop(c.m); return false;
}
export const dropCoat = (c) => drop(c.m);

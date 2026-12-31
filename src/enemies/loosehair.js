// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// LOOSE HAIR on an NPC (a tail, a braid, long hair): the heroes' own strands (player/model/hair.js), fewer of them, kept
// outside whatever this one wears by the same surface (player/model/shell.js): a robe, a collar, a mantle, armour. The bones
// are the design's (enemies/outfit.js hairBands), so the hair stays in the unit's one mesh. enemies/upper.js steps it.

import * as THREE from 'three';
import { makeStrands, stepHair } from '../player/model/hair.js';
import { makeShell, sameShell } from '../player/model/shell.js';

const SHELLS = new WeakMap();   // a design's baked mesh → its outfit's surface, read once and shared by every unit of it

function surface({ head, bodySkin: skin }){
  let shell = SHELLS.get(skin.geometry);
  if (!shell){
    const own = new Set(); head.traverse(o => own.add(o));
    SHELLS.set(skin.geometry, shell = makeShell([skin], head, { skip: b => own.has(b) }));
  }
  return shell;
}
// a design's, ahead of its first fight (engine/prewarm.js, behind the loader)
export const readyHair = u => { if (u.loose && u.head && u.chest && u.bodySkin) surface(u); };
function grow(u, g){
  const { head, chest, bodySkin: skin } = u;
  if (!head || !chest || !skin) return [];
  const shell = sameShell(surface(u), skin.skeleton.bones);
  const mark = (parent, y, z) => { const o = new THREE.Object3D(); o.position.set(0, y, z); parent.add(o); return o; };
  const skull = mark(head, 0.16, -0.01), capsules = [[mark(head, 0.1, 0.01), skull, 0.115], [head, chest, 0.085]];
  return u.loose.map(({ kind, bones, ends, gaps }) => {
    const B = bones.map(l => l.map(n => u[n])), flat = B.flat();
    const strands = B.map((l, s) => { for (const b of l) b.updateMatrix(); return [...l.map(b => b.position.clone()), new THREE.Vector3(...ends[s]).applyMatrix4(l[l.length - 1].matrix)]; });
    let i = 0;
    const A = makeStrands({ joint: head, root: g, shown: head, strands, kind, capsules, group: () => flat[i++] });
    A.gap.set(gaps); A.shell = shell;
    return A;
  });
}
export function stepLooseHair(u, g, dt){
  if (!u.strands) u.strands = { hair: grow(u, g) };
  g.updateWorldMatrix(true, true);
  stepHair(u.strands, dt, g.position.y + 0.02);
}

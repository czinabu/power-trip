// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN'S BUILD (man.js; data/customize.js BUILD: lean, standard, broad). He is made in one size, and so is everything he wears. Another build is drawn by his joints:
// each takes what hangs on it further out from its bone, or closer in, and his trunk goes wider and deeper; skin, cloth and plates alike, so they keep to each other and
// nothing is cut anew. His shoulders go out with his chest, his bones stay as long as they are, and the program that moves his cloth knows of nothing but the shoulders.

import * as THREE from 'three';

/* how much of the pick tells on each part of him: its `bulk` on his limbs, his neck and how deep he is, its `shoulders` on how wide he is */
export const BUILD = { upperarm: 1.3, forearm: 1, thigh: 1, shin: 0.9, neck: 0.6, deep: 0.8, wide: 1.1, hips: 0.7 };

/* { maps: for each joint what it does to whatever hangs on it, or null (his own frame, as he was modelled); wide: his hips, thigh: his thighs, so much of what they were; on(mesh): has a
   mesh on his joints drawn so; shoulders(bones): puts them where they belong, once everything hangs on him; to(name, p): where a place that goes with that joint comes to }. Standard: null */
export function buildOf(rig, { bulk = 1, shoulders = 1 }){
  if (bulk === 1 && shoulders === 1) return null;
  const K = BUILD, part = (n, by = bulk) => 1 + (by - 1) * K[n], at = [], limb = n => n.replace(/[~^]\d/, ''), base = n => limb(n).split('.')[0], of = n => rig.joints.findIndex(j => j.n === n);
  rig.joints.forEach((j, i) => { at[i] = new THREE.Vector3(...j.t); if (j.p >= 0) at[i].add(at[j.p]); });
  // wider and deeper about the middle of him; thicker about a line through a joint
  const middle = at[of('hips')].z, trunk = wide => new THREE.Matrix4().set(wide, 0, 0, 0,  0, 1, 0, 0,  0, 0, part('deep'), middle * (1 - part('deep')),  0, 0, 0, 1);
  const about = (c, a, f) => { const m = (r, s) => (r === s ? f : 0) + (1 - f) * a.getComponent(r) * a.getComponent(s), o = r => c.getComponent(r) - m(r, 0) * c.x - m(r, 1) * c.y - m(r, 2) * c.z; return new THREE.Matrix4().set(m(0, 0), m(0, 1), m(0, 2), o(0),  m(1, 0), m(1, 1), m(1, 2), o(1),  m(2, 0), m(2, 1), m(2, 2), o(2),  0, 0, 0, 1); };
  const own = n => {
    const b = base(n), i = of(limb(n)); if (/^(spine|chest|clavicle)$/.test(b)) return trunk(part('wide', shoulders)); if (b === 'hips') return trunk(part('hips', shoulders));
    if (b === 'neck') return about(at[i], at[of('head')].clone().sub(at[i]).normalize(), part('neck')); return K[b] ? about(at[i], new THREE.Vector3(...rig.axis[limb(n)]).normalize(), part(b)) : new THREE.Matrix4();
  };
  const out = s => new THREE.Vector3(at[of('upperarm.' + s)].x * (part('wide', shoulders) - 1), 0, 0), shift = { L: out('L'), R: out('R') };
  // (a helper at a bend lies between the two that meet there. His upper arm's hangs out on his shoulder already)
  const maps = rig.joints.map(({ n, p }) => {
    const h = rig.helpers.find(h => rig.joints[h.n].n === n && h.kind === 'bend'), M = own(n); if (!h) return M;
    const N = own(rig.joints[h.of].p >= 0 ? rig.joints[rig.joints[h.of].p].n : n); if (base(n) === 'upperarm') N.premultiply(new THREE.Matrix4().makeTranslation(shift[limb(n).split('.')[1]].clone().negate()));
    M.elements.forEach((v, k) => { M.elements[k] = N.elements[k] + (v - N.elements[k]) * h.by; }); return M;
  }).map(M => M.equals(new THREE.Matrix4()) ? null : M);
  const done = new WeakSet();
  return { maps, wide: part('hips', shoulders), thigh: part('thigh'), to: (n, p) => { const M = maps[of(n)]; return M ? new THREE.Vector3(...p).applyMatrix4(M).toArray() : p; },
    on(mesh, bones){ const sk = mesh.skeleton; if (done.has(sk)) return; done.add(sk); sk.bones.forEach((b, k) => { const M = maps[bones.indexOf(b)]; if (M) sk.boneInverses[k].multiply(M); }); },
    shoulders(bones){ rig.joints.forEach(({ n }, i) => { if (/^upperarm\.[LR](\^\d)?$/.test(n)) bones[i].position.add(shift[limb(n).split('.')[1]]); }); } };
}

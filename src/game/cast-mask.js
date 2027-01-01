// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A MASK ON ONE OF THE CAST (data/cast.js `mask`), on the hero model's own head, so the figure in a scene and the one you duel wear the same.
//   pale   the First Blade's: plain and pale from the hood to the chin, with two narrow eyes and one dark stroke down it, like a mark on a wall

import * as THREE from 'three';

const mat = (color, roughness, metalness) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const MASKS = {
  pale(){
    const g = new THREE.Group(), bone = mat(0xd9d0c2, 0.62, 0.06), dark = mat(0x17141a, 0.9, 0), add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.castShadow = true; g.add(q); return q; };
    add(new THREE.SphereGeometry(0.114, 32, 24, 0.12, Math.PI - 0.24, Math.PI * 0.2, Math.PI * 0.62), bone, 0, 0.055, 0.012).scale.set(1.0, 1.32, 1.5);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.046, 0.0085, 0.03), dark, s * 0.042, 0.083, 0.166, 0, s * 0.42, s * 0.1);
    add(new THREE.BoxGeometry(0.0085, 0.088, 0.02), dark, 0, 0.0, 0.176, 0.12);
    return g;
  },
};
const NEW = { at: [0, -0.012, 0.004], size: [1.06, 1.25, 1.2] };
export function wearMask(target, kind){
  const hd = target.rig && target.rig.head, make = MASKS[kind]; if (!hd || !make) return;
  const m = make(); m.name = 'mask:' + kind; m.traverse(o => { o.userData.noBake = true; });
  // (the new man's head is a little bigger, his nose further out: player/model/newman)
  const his = target.man && target.man.bones.find(b => b.name === 'head'); if (his){ m.position.set(...NEW.at); m.scale.set(...NEW.size); }
  (his || hd).add(m);
}

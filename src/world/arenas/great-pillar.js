// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A GREAT PILLAR THAT CAN COME DOWN: the Sith amphitheatre's (world/arenas/sith.js) and the ones Darth Vexis raises
// elsewhere (boss/vexis-room.js, which brings them down and owns their solids).
//
// It is built in pieces, each a small bake of its own (world/ink.js), and only the ones there are to see are drawn:
//   · STAND   the whole shaft: its capital, its lit seam, its banner;
//   · STUMP   what is left standing of it, snapped off over the foot;
//   · FALL    everything above the break, hung on the stump's edge so it can topple;
//   · DRUMS   the two broken lengths it leaves on the floor, sunk in the slabs: low enough to vault, high enough to stop
//             his lightning. The banner lies over the second one.
// A piece carries its place in the camera's list of props with it (world/camblock.js moveProps).

import * as THREE from 'three';
import { shared } from '../../state.js';
import { bakeArena } from '../ink.js';
import { propOwner, moveProps, dropProps } from '../camblock.js';
import { skin, setPiece } from '../dress.js';
import { turned, pennon } from '../shapes.js';

/* the measures the look and the solids share (m). taper: how much narrower the shaft is at its head · brk: where it snaps,
   over the floor · drum: a fallen length's radius, its length, how high it stands out of the floor, and its solid's radius */
export const GREAT = { r: 1.2, taper: 0.82, brk: 2.9, drum: { r: 1.02, len: 2.1, top: 1.32, solid: 1.12 } };

const PI = Math.PI, _q = new THREE.Quaternion(), _ax = new THREE.Vector3();
const PLAIN = { dressed: true, noEdge: true, noDetail: true, passThrough: true };
const std = (c, side) => new THREE.MeshStandardMaterial({ color: c, side: side || THREE.FrontSide });

/* the banner over a fallen length: up over the stone and down to the floor on either side of it */
function draped(w, len, r, y0){
  const nx = 18, nz = 3, P = [], I = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++){
    const u = (i / nx - 0.5) * len, x = Math.sign(u) * (Math.abs(u) < r * 1.2 ? r * Math.sin(Math.abs(u) / r) : Math.abs(u) - r * 0.26), a = Math.abs(x) / r;
    const y = a < 1 ? Math.max(0.05, y0 + r * Math.sqrt(1 - a * a)) : 0.05;
    const v = j / nz - 0.5, tail = i === nx || i === 0 ? (1 - Math.abs(v) * 2) * 0.35 * -Math.sign(u) : 0;
    P.push(x + tail, y + 0.03 + 0.03 * Math.sin(i * 1.9 + j * 2.3), v * w + 0.07 * Math.sin(i * 0.9));
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++){ const a = i * (nz + 1) + j, b = a + nz + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}

/* o: { r, h, side (rad: which way the banner hangs), seam (rad: the side the lit seam runs down), foot: true (its plinth and foot
   are part of it: the hall's own stand in the arena already) } · pal: the world's colours (data/worlds.js pal) · ink: the
   width of its outline. It is modelled over the middle of the floor and stands where `place` puts it. */
export function greatPillar(o, pal, ink = 0.045){
  const { h, r = GREAT.r, side = 0, seam = 0 } = o, yb = GREAT.brk, D = GREAT.drum;
  const root = new THREE.Group(); Object.assign(root.userData, { noBake: true, passThrough: true });   // (its solids are its owner's)
  const stone = std(pal.stone), stoneD = std(pal.stoneD), cloth = std(pal.cloth, THREE.DoubleSide), bone = std(pal.bone, THREE.DoubleSide), metal = std(pal.metal);
  const glow = new THREE.MeshBasicMaterial({ color: pal.voidGlow }); glow.userData.ownGlow = true;   // (P.light drives it, not world/lamps.js)
  // one piece: filled with meshes, baked where it is modelled, then handed to the root
  const bake = (fill) => {
    const g = new THREE.Group(), own = {}; shared.arenaGroup.add(g);
    let host = null;
    fill((geo, mat, px, py, pz, f = {}) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = !f.flat; m.receiveShadow = true;
      Object.assign(m.userData, PLAIN, { noOutline: !!f.flat, propOf: host, noLens: !!f.loose, noBake: !!f.live });
      g.add(m); if (!host && !f.loose) host = m;
      return m;
    }, g);
    propOwner(own); bakeArena(g, ink, false, true); propOwner(null);
    root.add(g); g.userData.own = own;
    return g;
  };
  // drawn or not, and where the camera's own list has it (stone that is still moving neither fades nor stops the lens)
  const show = (g, on, still = on) => { g.visible = on; if (still){ g.updateWorldMatrix(true, false); moveProps(g.userData.own, g.matrixWorld); } else moveProps(g.userData.own, null); };
  const rAt = y => r * (1 - (1 - GREAT.taper) * y / h);
  // what a shaft carries up at its head, and the lit seam down one side of it from y0 up
  const crown = (put, y0) => {
    const sx = Math.sin(side), sz = Math.cos(side), at = (geo, mat, d, y, f) => put(geo.rotateY(side), mat, sx * d, y, sz * d, f);
    put(turned([[r * 0.8, 0], [r * 0.9, 0.3], [r * 0.86, 0.5], [r * 1.3, 1.5], [r * 1.35, 1.9], [0, 1.9]], 14), stoneD, 0, h - 1.7, 0);
    at(pennon(1.2, 5.2, 0.7), cloth, r * 1.02, h - 4.6, { flat: true }); at(new THREE.RingGeometry(0.28, 0.44, 6), bone, r * 1.05, h - 3.4, { flat: true });
    at(new THREE.BoxGeometry(1.5, 0.14, 0.16), metal, r, h - 1.95);
    const l = h * 0.75 - y0;
    put(new THREE.BoxGeometry(0.16, l, 0.06).rotateY(seam), glow, Math.sin(seam) * r * 0.85, y0 + l / 2, Math.cos(seam) * r * 0.85, { flat: true, live: true });
  };
  const footing = (put) => {
    if (!o.foot) return;
    put(new THREE.BoxGeometry(r * 2.6, 0.5, r * 2.6), stoneD, 0, 0.25, 0);
    put(turned([[r * 1.12, 0], [r * 1.14, 0.35], [r * 1.02, 0.5], [r * 1.06, 1.3], [r * 0.98, 1.4]], 14), stoneD, 0, 0.5, 0);
  };
  const stand = bake(put => { skin(put(new THREE.CylinderGeometry(r * GREAT.taper, r, h, 10), stone, 0, h / 2, 0), 'set-col-fluted'); footing(put); crown(put, h * 0.15); });
  const stump = bake(put => { skin(put(new THREE.CylinderGeometry(rAt(yb), r, yb + 0.1, 10), stone, 0, yb / 2, 0), 'set-pillar-broken'); footing(put); });
  const fall = bake(put => { skin(put(new THREE.CylinderGeometry(r * GREAT.taper, rAt(yb), h - yb, 10), stone, 0, (h + yb) / 2, 0), 'set-col-fluted'); crown(put, yb + 0.6); });
  const drums = [0, 1].map(k => bake((put, g) => {   // (its axis along z)
    const m = put(new THREE.CylinderGeometry(D.r, D.r, D.len, 10), stone, 0, D.top - D.r, 0); m.rotation.x = PI / 2; skin(m, 'set-drum-fluted');
    // broken stone at its foot, where it went into the floor
    for (let i = 0; i < 9; i++){
      const a = i * 2.4 + k, s = i % 3 ? 0.32 : 0.52, w = 0.95 + (i % 4) * 0.28, l = D.len / 2 + (i % 2 ? 0.1 : 0.5);
      const c = setPiece(g, 'rubble' + (i + k * 3) % 6, i % 2 ? stoneD : stone, Math.sin(a) * w, 0, Math.cos(a) * l, s, a);
      if (c) c.traverse(q => { q.userData.noLens = true; });
    }
    if (k) put(draped(1.2, 4.6, D.r + 0.03, D.top - D.r), cloth, 0, 0, 0.12, { flat: true, loose: true });
  }));
  // the hinge the broken length turns on: the edge of the stump, on the side it goes over
  const hinge = new THREE.Group(); root.add(hinge); hinge.add(fall);
  let how = 'up', way = null, off = null;
  const turned0 = d => { const a = Math.atan2(d.dx, d.dz) - root.rotation.y; return { dx: Math.sin(a), dz: Math.cos(a) }; };   // (a way in the world, as the turned root has it)
  const P = {
    root, h, r,
    // where it stands, and which way it is turned (rad): its banner hangs that far round from `side`
    place(x, z, ry = 0){ root.position.set(x, 0, z); root.rotation.y = ry; P.state(how, way, off); },
    /* how it stands: 'up', 'falling' (P.tip turns it) or 'down' · dir: { dx, dz }, the way it goes · spots: how far off its middle
       each of its lengths lies (null: there was no floor for that one) */
    state(s, dir = null, spots = null){
      how = s; way = dir; off = spots;
      show(stand, s === 'up'); show(stump, s !== 'up'); show(fall, s === 'falling', false);
      const w = dir && turned0(dir);
      if (s === 'falling'){ hinge.position.set(w.dx * r * 0.8, yb, w.dz * r * 0.8); fall.position.copy(hinge.position).negate(); P.tip(0, dir); }
      drums.forEach((g, k) => {
        const d = s === 'down' && spots ? spots[k] : null;
        if (d != null){ g.position.set(w.dx * d, 0, w.dz * d); g.rotation.y = Math.atan2(w.dx, w.dz) + (k ? 0.22 : -0.14); }
        show(g, d != null);
      });
    },
    // over by `a` rad, with a shiver in it while it is only giving (shake 0..1)
    tip(a, dir, shake = 0){
      const w = turned0(dir);
      hinge.quaternion.setFromAxisAngle(_ax.set(w.dz, 0, -w.dx), a);
      if (shake) hinge.quaternion.multiply(_q.setFromAxisAngle(_ax.set(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(), shake * 0.012));
    },
    // sunk `y` m into the floor (his own, coming up out of it and going back down). going: on its way down the camera still has it where it
    // is, for a shot that is cut to meanwhile (coming up it may do so right under the lens)
    sink(y, going = false){
      root.position.y = -y; root.visible = y < h + 3;
      if (!y) P.state(how, way, off); else for (const g of [stand, stump, ...drums]){ if (going && root.visible && g.visible) show(g, true); else moveProps(g.userData.own, null); }
    },
    // its seam's light: 1 as built
    light(k){ glow.color.setHex(pal.voidGlow).multiplyScalar(k); },
    remove(){
      for (const g of [stand, stump, fall, ...drums]) dropProps(g.userData.own);
      root.traverse(m => { if (m.geometry) m.geometry.dispose(); }); root.removeFromParent();
    },
  };
  shared.arenaGroup.add(root);
  P.state('up');
  return P;
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A SENTINEL's shield against a lightsaber: it is only plate, so the blade goes through it. Every cut burns a gash right
// through the slab (hot at first, then cooling to char) that it wears until it comes apart along the last one, and the
// two pieces fall. Visual only: what a cut does to the shield's strength is in enemies/damage.js.

import * as THREE from 'three';
import { rand, clamp } from '../utils.js';
import { scarClock, throwPiece } from './marks.js';
import { inkAttrs } from '../player/model/styles.js';
import { sparks } from '../fx/ink.js';
import { solidOn } from '../game/wood.js';

// the slab's outline in its own frame (enemies/mesh.js riotShield), its thickness, and how long a gash stays hot
const RIM = [[-0.4, 0.6], [-0.3, 0.7], [0.3, 0.7], [0.4, 0.6], [0.4, -0.56], [0.28, -0.68], [-0.28, -0.68], [-0.4, -0.56]];
const THICK = 0.07, HOT = 2.6, MOST = 6;

const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
const WHITE = new THREE.Color(3.2, 2.1, 1.1), ORANGE = new THREE.Color(2.2, 0.55, 0.08), CHAR = new THREE.Color(0.03, 0.024, 0.02);

// a thin lens of light, 1 long, set through the slab so it shows on both faces
const LENS = (() => {
  const s = new THREE.Shape([[-0.5, 0], [-0.25, 0.02], [0.1, 0.026], [0.5, 0], [0.1, -0.022], [-0.25, -0.018]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }); g.translate(0, 0, -0.065); return g;
})();
function hotLine(len){
  const m = new THREE.Mesh(LENS, new THREE.MeshBasicMaterial({ color: 0xffffff })), t0 = scarClock();
  m.scale.set(len, 1, 1);
  m.onBeforeRender = () => {   // (it cools by the clock, so nothing has to step it)
    const k = clamp((scarClock() - t0) / HOT, 0, 1);
    if (k < 0.3) m.material.color.lerpColors(WHITE, ORANGE, k / 0.3); else m.material.color.lerpColors(ORANGE, CHAR, (k - 0.3) / 0.7);
  };
  return m;
}

/* a blade goes through `e`'s shield. at: where it met the foe, cut: the way its tip was going (world, player/jedi/
   bladehit.js); without them the gash is laid somewhere on the slab */
export function gashShield(e, at, cut){
  const sh = e.group.userData.shield;
  if (!sh || !sh.visible || solidOn()) return;
  sh.updateWorldMatrix(true, false);
  if (at) sh.worldToLocal(_p.copy(at)); else _p.set(rand(-0.15, 0.15), rand(-0.3, 0.4), 0);
  if (cut && cut.lengthSq() > 1e-6) _d.copy(cut).applyQuaternion(sh.getWorldQuaternion(_q).invert()); else _d.set(1, rand(-0.9, 0.9), 0);
  if (Math.hypot(_d.x, _d.y) < 1e-3) _d.set(1, 0.3, 0);
  const x = clamp(_p.x, -0.12, 0.12) + rand(-0.04, 0.04), y = clamp(_p.y, -0.35, 0.42) + rand(-0.06, 0.06), a = Math.atan2(_d.y, _d.x);
  const ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a));
  const half = Math.min(0.42, (0.39 - Math.abs(x)) / Math.max(ca, 1e-3), (0.62 - Math.abs(y)) / Math.max(sa, 1e-3));   // kept on the slab
  const G = sh.userData.gashes || (sh.userData.gashes = []), m = hotLine(half * 2);
  m.position.set(x, y, 0); m.rotation.z = a;
  if (G.length >= MOST) sh.remove(G.shift());
  G.push(m); sh.add(m);
  sh.localToWorld(_p.set(x, y, 0.08));
  sparks(_p, 0xffb060, 6, 5, { life: 0.3 });
}

// the outline on one side of the line through (x, y) at angle a
function half(x, y, a, side){
  const nx = -Math.sin(a) * side, ny = Math.cos(a) * side, out = [], d = p => (p[0] - x) * nx + (p[1] - y) * ny;
  RIM.forEach((p, i) => {
    const q = RIM[(i + 1) % RIM.length], dp = d(p), dq = d(q);
    if (dp >= 0) out.push(p);
    if (dp >= 0 !== dq >= 0){ const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
}
// a piece wears the slab's own paint: whatever the merged draw carries at the slab's edge (enemies/kit.js bakes it per vertex)
function paintAs(g, sh, M){
  inkAttrs(g, M.userData.armorSurf || M, 1);
  let src = null, k = -1;
  sh.traverse(o => {
    const p = k < 0 && o.geometry && o.geometry.attributes.inkCol && o.geometry.attributes.position; if (!p) return;
    for (let i = 0; i < p.count && k < 0; i++) if (Math.abs(p.getX(i)) > 0.38 && Math.abs(p.getX(i)) < 0.44 && Math.abs(p.getY(i)) < 0.62){ src = o.geometry; k = i; }
  });
  if (src) for (const name of ['inkCol', 'inkSurf', 'inkSel']){
    const a = g.attributes[name], b = src.attributes[name]; if (!b) continue;
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) a.setComponent(i, c, b.getComponent(k, c));
  }
  return g;
}
/* the shield is gone. `bladed`: a saber took it apart, so the two pieces fall away along the last gash */
export function dropShield(e, bladed){
  const u = e.group.userData, sh = u.shield;
  if (!sh || !sh.visible) return;
  sh.visible = false;
  const last = sh.userData.gashes && sh.userData.gashes[sh.userData.gashes.length - 1], M = u.bodyMat;
  if (!bladed || !last || !M) return;
  sh.updateWorldMatrix(true, false);
  const { x, y } = last.position, a = last.rotation.z, fx = Math.sin(e.group.rotation.y), fz = Math.cos(e.group.rotation.y), S = sh.getWorldScale(new THREE.Vector3());
  for (const side of [1, -1]){
    const pts = half(x, y, a, side);
    if (pts.length < 3) continue;
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;   // (turns about its own middle)
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0] - mx, p[1] - my))), { depth: THICK, bevelEnabled: false });
    g.translate(0, 0, -THICK / 2);
    const m = new THREE.Mesh(paintAs(g, sh, M), M), edge = hotLine(0.8);
    m.castShadow = true;
    edge.position.set(x - mx, y - my, 0); edge.rotation.z = a; m.add(edge);
    sh.localToWorld(m.position.set(mx, my, 0)); sh.getWorldQuaternion(m.quaternion); m.scale.copy(S);
    // it falls outward, off the bearer's arm: the upper piece tips over, the lower one drops
    const up = Math.cos(a) * side > 0 ? 1 : 0;
    throwPiece(m, new THREE.Vector3(fx * rand(1, 2) + rand(-0.8, 0.8), 1 + up * 1.8, fz * rand(1, 2) + rand(-0.8, 0.8)),
      new THREE.Vector3(rand(2, 5), rand(-2, 2), side * rand(1, 4)), e.group.position.y + 0.05, () => { g.dispose(); edge.material.dispose(); });
  }
}

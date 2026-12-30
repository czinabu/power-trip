// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// How far the hero's lit blade is off the floor and off his legs right now, in metres: below 0, it is in them.
// Run in the page once it has started (page.evaluate(bladeGaps)), then call __gaps() on any frame: [floor, legs, the middle of his head]; 9s with the blade out.
// The legs are as thick as anim/bladeclear.js has them (THIGH, SHIN). Used by tools/smoke/salute.mjs and tools/shots/salutes.mjs.
export function bladeGaps(){
  const p = GAME.player, V = p.group.position.constructor, LEG = [[0.14, 0.13], [0.105, 0.085]], q = new V(), a = new V(), b = new V(), u = new V(), w = new V();
  window.__gaps = () => {
    const root = p.saberBladeRoot, out = [9, 9, 9]; if (p.unlit || !root) return out;
    p.group.updateMatrixWorld(true); const O = p.offSaber;
    for (const r of [root, O && O.node.visible && O.root]) if (r) r.traverse(m => {
      if (!m.isMesh || !m.visible || !/^(Cylinder|Box)Geometry$/.test(m.geometry.type) || !(m.geometry.parameters.height >= 1)) return;
      for (let s = -0.5; s <= 0.501; s += 0.04){
        q.set(0, s * m.geometry.parameters.height, 0).applyMatrix4(m.matrixWorld); out[0] = Math.min(out[0], q.y - p.group.position.y);
        out[2] = Math.min(out[2], q.distanceTo(p.rig.head.getWorldPosition(a)));   // (from the middle of his head)
        for (const L of [p.rig.legL, p.rig.legR]) for (const [i, from, to] of [[0, L.hip, L.knee], [1, L.knee, L.ank]]){
          from.getWorldPosition(a); to.getWorldPosition(b); u.subVectors(b, a);
          const k = Math.max(0, Math.min(1, w.subVectors(q, a).dot(u) / u.lengthSq()));
          out[1] = Math.min(out[1], q.distanceTo(a.addScaledVector(u, k)) - (LEG[i][0] + (LEG[i][1] - LEG[i][0]) * k));
        }
      }
    });
    return out;
  };
}

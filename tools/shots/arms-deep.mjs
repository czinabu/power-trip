// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW DEEP AN ARM GOES (testing only: arms-clear.mjs): put into a page with the game in it (page.evaluate(installDeep)), it adds
//   __deep(figure, arms, skip)   how far (cm) each arm's hand and lower forearm sink into the rest of the figure: every
//     drawn point, posed, against the outline round everything else at its height (skip: what is held, left out). A gun
//     modelled in one piece with its holder counts as body, so a rifleman's hands on it read as deep: look at his picture
//   __bones                      ...and how deep each arm's bones went at that look, from half way down the upper arm to the wrist
//   __heroArms(rig)              the arms of anyone on the heroes' rig
export function installDeep(){
  const v = new (Object.getPrototypeOf(GAME.player.group.position).constructor)();
  const BAND = 0.03;
  const hull = (P) => {   // (Andrew's monotone chain)
    P.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const X = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
    for (const p of P){ while (lo.length > 1 && X(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
    for (const p of P.slice().reverse()){ while (up.length > 1 && X(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  };
  const SLEEVE = 0.05, signed = (H, x, z) => { let d = Infinity; for (let i = 0; i < H.length; i++){ const a = H[i], b = H[(i + 1) % H.length], ex = b[0] - a[0], ez = b[1] - a[1]; d = Math.min(d, (ex * (z - a[1]) - ez * (x - a[0])) / (Math.hypot(ex, ez) || 1)); } return d; };
  const deep = (H, x, z) => { let d = Infinity; for (let i = 0; i < H.length; i++){ const a = H[i], b = H[(i + 1) % H.length], ex = b[0] - a[0], ez = b[1] - a[1]; d = Math.min(d, (ex * (z - a[1]) - ez * (x - a[0])) / (Math.hypot(ex, ez) || 1)); if (d < 0) return 0; } return d; };
  // arms: [{ el, wr }] the joints a hand hangs from; everything else that is drawn, but what is held or worn at the belt, is the body
  window.__deep = (g, arms, skip = []) => {
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert(), body = new Map(), limb = [[], []];
    const under = (o, r) => { for (; o; o = o.parent) if (o === r) return true; return false; };
    const armOf = o => arms.findIndex(a => under(o, a.sh)), low = o => arms.findIndex(a => under(o, a.el));
    const wrY = arms.map(a => v.setFromMatrixPosition(a.el.matrixWorld).applyMatrix4(inv).clone()), kids = arms.map(a => v.set(0, -a.fore, 0).applyMatrix4(a.el.matrixWorld).applyMatrix4(inv).clone());
    const near = (k, p) => { const a = wrY[k], b = kids[k], t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y) + (p.z - a.z) * (b.z - a.z)) / a.distanceToSquared(b); return t > 0.45; };   // (the lower half of the forearm, and the hand)
    g.traverse(o => {
      if (!o.isMesh || o.material.side === 1 || o.material.transparent || o.material.blending === 2) return;
      for (let q = o; q && q !== g.parent; q = q.parent) if (!q.visible) return;
      if (skip.some(s => s && under(o, s))) return;
      const n = o.geometry.attributes.position.count, si = o.isSkinnedMesh && o.geometry.attributes.skinIndex, sw = si && o.geometry.attributes.skinWeight;
      const bl = si && o.skeleton.bones.map(low), ba = si && o.skeleton.bones.map(armOf), fixed = si ? -2 : low(o), arm = si ? -2 : armOf(o);
      if (si) o.skeleton.update();
      for (let i = 0; i < n; i++){
        let k = fixed, a = arm;
        if (si){ let w = [0, 0], u = 0; for (let j = 0; j < 4; j++){ const b = si.getComponent(i, j), x = sw.getComponent(i, j); if (bl[b] >= 0) w[bl[b]] += x; if (ba[b] >= 0) u += x; } k = w[0] > 0.9 ? 0 : w[1] > 0.9 ? 1 : -1; a = u > 0.02 ? 0 : -1; }
        if (k < 0 && a >= 0) continue;
        o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
        if (k >= 0){ if (near(k, v)) limb[k].push(v.x, v.y, v.z); }
        else { const b = Math.floor(v.y / BAND); (body.get(b) || body.set(b, []).get(b)).push([v.x, v.z]); }
      }
    });
    window.__pts = [limb[0].length / 3, limb[1].length / 3, body.size];
    const H = new Map(), res = [0, 0];
    limb.forEach((L, k) => { for (let i = 0; i < L.length; i += 3){ const b = Math.floor(L[i + 1] / BAND); if (!H.has(b)) H.set(b, body.has(b) && body.get(b).length > 5 ? hull(body.get(b)) : null); const h = H.get(b); if (h) res[k] = Math.max(res[k], deep(h, L[i], L[i + 2])); } });
    // (and the arm's bones, from half way down the upper arm to the wrist, with a sleeve's thickness on: a shoulder's own round is left out)
    const at = y => { if (!H.has(y)) H.set(y, body.has(y) && body.get(y).length > 5 ? hull(body.get(y)) : null); return H.get(y); };
    window.__bones = arms.map((a, k) => { const S = v.setFromMatrixPosition(a.sh.matrixWorld).applyMatrix4(inv).clone(); let w = 0;
      for (const [p, q, t0] of [[S, wrY[k], 0.5], [wrY[k], kids[k], 0]]) for (let i = 0; i <= 8; i++){ v.lerpVectors(p, q, t0 + (1 - t0) * i / 8); const h = at(Math.floor(v.y / BAND)); if (h) w = Math.max(w, SLEEVE + signed(h, v.x, v.z)); }
      return w * 100 * (g.scale.x || 1); });
    return res.map(x => x * 100 * (g.scale.x || 1));
  };
  window.__heroArms = R => [R.armR, R.armL].map(A => ({ sh: A.sh, el: A.el, fore: -A.wr.position.y }));
}

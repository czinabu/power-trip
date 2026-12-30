// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// How far a duellist's lit blades are off the floor, its legs and the middle of its head, in metres (below 0: in them), as
// tools/blade-gaps.mjs for the hero. Run in the page (page.evaluate(foeGaps)), then __foeGaps(group) and __foeBlade(group), the way its blade points.
export function foeGaps(){
  const V = GAME.player.group.position.constructor, q = new V(), a = new V(), b = new V(), u = new V(), w = new V(), LEG = [[0.12, 0.1], [0.09, 0.075]];
  const live = n => n.children.filter(m => m.isMesh && m.userData.live && m.visible && m.geometry.parameters && m.geometry.parameters.height && m.scale.y > 0.5);
  window.__foeBlade = g => new V(0, -1, 0).transformDirection(g.userData.saber.matrixWorld);
  window.__foeGaps = g => {
    const U = g.userData, s = g.scale.x, out = [9, 9, 9], L = [[U.thighL, U.shinL, U.footL], [U.thighR, U.shinR, U.footR]];
    for (const n of [U.saber, U.offSaber && U.offSaber.visible && U.offSaber]) if (n) for (const m of live(n)){
      const h = m.geometry.parameters.height;
      for (let i = -0.5; i <= 0.501; i += 0.04){
        q.set(0, i * h, 0).applyMatrix4(m.matrixWorld); out[0] = Math.min(out[0], q.y - g.position.y); if (U.head) out[2] = Math.min(out[2], q.distanceTo(U.head.getWorldPosition(a).add(u.set(0, 0.12 * s, 0))));
        for (const [t, k, f] of L) for (const [j, from, to] of [[0, t, k], [1, k, f]]){
          from.getWorldPosition(a); to.getWorldPosition(b); u.subVectors(b, a); const x = Math.max(0, Math.min(1, w.subVectors(q, a).dot(u) / u.lengthSq()));
          out[1] = Math.min(out[1], q.distanceTo(a.addScaledVector(u, x)) - (LEG[j][0] + (LEG[j][1] - LEG[j][0]) * x) * s);
        }
      }
    }
    return out;
  };
}

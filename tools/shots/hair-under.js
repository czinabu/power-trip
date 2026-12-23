// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// (testing only, run inside the page by hair-clip.mjs and npc-hair.mjs) How much of some hair is UNDER an outfit: points and
// triangles [[x, y, z] ×3] in the chest's frame (y up the spine). A point counts if a triangle lies 0.4 to 10 cm straight
// over it, or straight outside it from the spine. Returns { n, under, deep }.
window.__hairUnder = (points, T) => {
  const over = (px, py, ax, ay, ah, bx, by, bh, cx, cy, ch) => { const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < 1e-10) return null; const u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / d, w = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / d; return u < 0 || w < 0 || u + w > 1 ? null : u * ah + w * bh + (1 - u - w) * ch; };
  let under = 0, deep = 0;
  // the triangles by the 2 cm of height they cover, each with its bounds, so a point only meets those near it
  const rows = new Map(), row = y => Math.floor(y / 0.02), top = Math.max(...points.map(p => p[1])) + 0.1, low = Math.min(...points.map(p => p[1]));
  for (const [a, b, d] of T){
    const t = { a, b, d, lo: Math.min(a[1], b[1], d[1]), hi: Math.max(a[1], b[1], d[1]), x0: Math.min(a[0], b[0], d[0]), x1: Math.max(a[0], b[0], d[0]), z0: Math.min(a[2], b[2], d[2]), z1: Math.max(a[2], b[2], d[2]) };
    if (t.hi <= low || t.lo >= top) continue;
    for (let k = row(Math.max(low, t.lo - 0.1)), e = row(Math.min(top, t.hi)); k <= e; k++){ let R = rows.get(k); if (!R) rows.set(k, R = []); R.push(t); }
  }
  for (const [x, Y, z] of points){
    const r = Math.hypot(x, z) || 1, ux = x / r, uz = z / r, o = q => q[0] * ux + q[2] * uz;
    let hit = 0;
    for (const t of rows.get(row(Y)) || []){
      const { a, b, d } = t;
      if (t.hi <= Y || t.lo >= Y + 0.1) continue;
      if (x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1){
        const up = over(x, z, a[0], a[2], a[1], b[0], b[2], b[1], d[0], d[2], d[1]);
        if (up != null && up - Y > 0.004 && up - Y < 0.1) hit = Math.max(hit, up - Y);
      }
      if (t.lo >= Y) continue;
      const sa = a[2] * ux - a[0] * uz, sb = b[2] * ux - b[0] * uz, sd = d[2] * ux - d[0] * uz;
      if ((sa > 0 && sb > 0 && sd > 0) || (sa < 0 && sb < 0 && sd < 0)) continue;
      const q = over(0, Y, sa, a[1], o(a), sb, b[1], o(b), sd, d[1], o(d));
      if (q != null && q - r > 0.004 && q - r < 0.1) hit = Math.max(hit, q - r);
    }
    if (hit){ under++; deep = Math.max(deep, hit); }
  }
  return { n: points.length, under, deep };
};

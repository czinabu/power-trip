// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* OUT OF YOUR WAY — the ground between you and the foe you are fighting is yours. Whatever the Padawan is about (their
   place in a duel, a shared foe, falling in beside you, stepping in when you are hurt), the last word on where they go is
   here (allies/squad.js, once the spot and the way to it are settled):

     · waySpot: a spot on that ground, or in the sweep of your own blade, is moved out to the side they are nearer; one on
       the far side of it is gone to round its back or behind yours, never across your front
     · wayStep: caught on it because the fight turned, they get off it sideways at once, and they pull up short of it

   Numbers: data/padawan-duel.js `way`. */

const cross = (ux, uz, x, z) => x * uz - z * ux;   // m to the side of the line, signed

// where a point is on the line from you to it: along (m from you), off (m to the side, signed), len
export function onWay(h, q, p){
  const dx = q.x - h.x, dz = q.z - h.z, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len, x = p.x - h.x, z = p.z - h.z;
  return { len, ux, uz, along: x * ux + z * uz, off: cross(ux, uz, x, z) };
}
// how far to the side is clear, that far along: wider by you, where your blade swings
const halfAt = (W, along) => along < W.sweep ? W.near : W.half;
export const inWay = (W, k) => k.along > W.behind && k.along < k.len && Math.abs(k.off) < halfAt(W, k.along);

export function waySpot(W, w, p, h, q, open){
  const k = onWay(h, q, w), me = onWay(h, q, p);
  if (k.len > W.reach) return w;
  if (k.off * me.off < 0){   // the other side of it: where would they cross?
    const t = me.off / (me.off - k.off), at = me.along + (k.along - me.along) * t;
    if (at > -W.round * 0.6 && at < k.len + W.round * 0.6){
      const s = me.off > 0 ? 1 : -1, far = k.len + W.round, ways = [far, -W.round].sort((a, b) => cost(a) - cost(b));
      function cost(a){ return Math.hypot(me.along - a, me.off) + Math.hypot(k.along - a, k.off); }
      for (const a of ways){
        // (out to the side first, then round the end of it)
        const past = a > 0 ? me.along > k.len + 0.3 : me.along < -0.3, off = s * (past ? -0.6 : W.near + 0.5);
        const v = { x: h.x + k.ux * a + k.uz * off, z: h.z + k.uz * a - k.ux * off };
        if (open(v)) return { ...w, ...v, r: 0.3 };
      }
      return { ...w, x: p.x, z: p.z, r: 0.5 };
    }
  }
  if (!inWay(W, k)) return w;
  const sg = (Math.abs(me.off) > 0.2 ? me.off : k.off) >= 0 ? 1 : -1, out = halfAt(W, k.along) + 0.3;
  for (const s of [sg, -sg]){
    const x = h.x + k.ux * k.along + k.uz * s * out, z = h.z + k.uz * k.along - k.ux * s * out;
    if (open({ x, z })) return { ...w, x, z, r: Math.min(w.r, 0.5) };
  }
  // walls on both sides: behind you
  return { ...w, x: h.x - k.ux * W.back, z: h.z - k.uz * W.back, r: 0.5 };
}

// the step they are about to take (v, m/s; changed in place). going: how fast they are moving now
export function wayStep(W, v, p, h, q, going){
  const k = onWay(h, q, p);
  if (k.len > W.reach || k.along <= W.behind || k.along >= k.len) return false;
  const half = halfAt(W, k.along), sg = k.off >= 0 ? 1 : -1, side = cross(k.ux, k.uz, v.x, v.z) * sg;   // (side: m/s away from the line)
  const deep = half - Math.abs(k.off);
  const into = Math.max(0, -cross(k.ux, k.uz, going.x, going.z) * sg);
  if (deep <= -W.edge - into * into / (2 * W.brake)) return false;   // (room to pull up in)
  const need = deep > 0 ? W.push * Math.min(1, 0.35 + deep) : 0;   // (at its edge: no further in. On it: off it)
  if (side >= need) return false;
  const add = (need - side) * sg;
  v.x += k.uz * add; v.z -= k.ux * add;
  return true;
}

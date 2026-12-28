// POWER TRIP 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Pure two-bone NPC IK. Rotation order is XYZ: the hip rolls before pitching,
// then the knee bends in its own plane. Keep reach soft and roll bounded.
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
export function solveEnemyLeg(a, b, dz, dy, dx, softness = 0.03){
  const soft = a + b - softness, reach = Math.max(0.2, Math.hypot(dz, dy, dx));
  const D = reach <= soft ? reach : a + b - softness * Math.exp(-(reach - soft) / softness);
  const bend = Math.PI - Math.acos(clamp((a*a + b*b - D*D) / (2*a*b), -1, 1));
  const alpha = Math.acos(clamp((a*a + D*D - b*b) / (2*a*D), -1, 1));
  const down = D * Math.cos(alpha);
  const roll = Math.asin(clamp(dx / Math.max(down, 1e-4), -0.6, 0.6));
  return [-(Math.atan2(dz, -dy) + Math.atan2(Math.sin(alpha), Math.cos(alpha) * Math.cos(roll))), bend, roll];
}

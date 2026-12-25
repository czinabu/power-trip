// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE BEASTS HEAR: the last few blasts, where and how big. Every explosion in the game goes through S.boom (audio/sfx.js),
// which says so here; beasts/brain.js comes to look, or takes it badly. It imports only the clock, so anything can call it.

import { G } from '../state.js';

const heard = [];
export function blastAt(pos, k = 1){
  if (!pos) return;
  heard.push({ x: pos.x, z: pos.z, k, t: G.gt }); if (heard.length > 6) heard.shift();
}
/* the newest blast since `since` that carries to (x, z): `r` metres for one of size 1. Or null */
export function lastBlast(x, z, r, since){
  for (let i = heard.length - 1; i >= 0; i--){ const h = heard[i]; if (h.t <= since) return null; if (h.t <= G.gt && Math.hypot(h.x - x, h.z - z) < r * Math.sqrt(h.k)) return h; }
  return null;
}
export const hushBlasts = () => { heard.length = 0; };

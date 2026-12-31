// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* ON WATER (Vell: data/zone-vell.js): whatever rides over open country by the speeder's rules (free.js, raiders.js, war-skiff.js, mates.js) asks here
   what it is riding on. Anywhere else the answers are the ground's own. A boat goes where the sea goes, never up onto the land. */

import { shared } from '../state.js';
import { collideSolids, groundAt } from '../world/collision.js';
import { dryY, seaY } from '../data/zone-vell.js';

export const afloat = () => !!(shared.arenaLevel && shared.arenaLevel.layout === 'zoVell');
/* what it rides on at a point */
export const rideY = (x, z, y) => afloat() ? seaY(x, z) : groundAt(x, z, y);
const WAYS = Array.from({ length: 8 }, (_, i) => [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)]);
/* is there water enough here for something r wide */
export const clearSea = (x, z, r) => dryY(x, z) < 0 && WAYS.every(([a, b]) => dryY(x + a * r, z + b * r) < 0);
// off the land: the shore pushes back all round its edge
function keepOff(b, r, x0, z0){
  if (dryY(b.x, b.z) >= 0){ b.x = x0; b.z = z0; }
  for (let k = 0; k < 3; k++){ let px = 0, pz = 0; for (const [a, c] of WAYS) if (dryY(b.x + a * r, b.z + c * r) >= 0){ px -= a; pz -= c; } const d = Math.hypot(px, pz); if (d < 0.01) return; b.x += px / d * 0.24; b.z += pz / d * 0.24; }
}
/* collideSolids for whatever rides: the walls, and at sea the shore as well. (x0, z0): where it was. Gives back the height it rides at */
export function rideSolids(b, r, step, x0, z0){ const g = collideSolids(b, r, true, step); if (!afloat()) return g; keepOff(b, r, x0, z0); return seaY(b.x, b.z); }

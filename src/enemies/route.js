// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAY TO ANYBODY ELSE. The flow field (nav.js) leads to this browser's hero and nowhere else. A foe after a co-op
// partner, a squadmate, somebody being got out or a mission's goal, and a gunner on the way to its place in the line
// (firing.js), asks here for a route of its own round the walls: kept until what it is after has moved, and never more
// than one search a frame between them all, so a crowd costs no more than one body does.

import { navLineClear, navRoute, navSteer } from './nav.js';

const KEEP = 1.6, RETRY = 1.2, CELLS = 6000;   // s a route lasts · s before one that found no way looks again · cells a search may read
let free = 1;
// once a frame (ai.js updateEnemies)
export const routesFrame = () => { free = 1; };

/* which way from (p) to (x, z), for a body of this class: a unit heading in `out`. True when the way is open, or there is no way
   known (straight in, and the AI's own steering round what it meets); false while it follows a route. `dt`: since it last asked */
export function walkTo(e, p, x, z, cls, dt, out, short = 1.3){
  const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1;
  out.x = dx / l; out.z = dz / l;
  if (navLineClear(p.x, p.z, x, z, cls, short)){ e.route = null; return true; }
  let R = e.route;
  // (the further off it is, the further it may go before the old way no longer leads there)
  if ((!R || (R.t -= dt) <= 0 || Math.hypot(R.x - x, R.z - z) > Math.max(2, l * 0.2)) && free > 0){
    free--;
    const pts = navRoute(p.x, p.z, x, z, cls, CELLS);
    R = e.route = { x, z, pts, i: 0, t: (pts ? KEEP : RETRY) * (0.8 + Math.random() * 0.4) };
  }
  if (!R || !R.pts) return true;
  while (R.i < R.pts.length - 1 && (Math.hypot(R.pts[R.i][0] - p.x, R.pts[R.i][1] - p.z) < 0.5 || navLineClear(p.x, p.z, R.pts[R.i + 1][0], R.pts[R.i + 1][1], cls))) R.i++;
  const c = R.pts[R.i], cx = c[0] - p.x, cz = c[1] - p.z, cl = Math.hypot(cx, cz);
  if (cl < 0.05) return true;
  out.x = cx / cl; out.z = cz / cl;
  return false;
}
/* the way to whoever or whatever a foe is after: down the flow field to this browser's hero, by its own route to anybody else */
export const wayTo = (e, p, x, z, cls, dt, mine, out) => mine ? navSteer(p.x, p.z, x, z, cls, out) : walkTo(e, p, x, z, cls, dt, out);

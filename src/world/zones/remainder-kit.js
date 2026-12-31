// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE REMAINDER'S WALLS (data/remainder.js): everything of Auditor Marrow's ship that can be walked into, as one list, and the few loose pieces that stand
// about in her. What is drawn over it is zones/remainder-sets.js. The stacks and the two shutters move, so each is a solid of its own (stackSolids, shutters).

import { ARCH, CHALK, DESKS, DOCK, HALL, OFFICE, READING, ROWS, SHUTTER, STACK, STEPS_UP, WIDE, gapOf, standAt } from '../../data/remainder.js';
import { box } from './zone-kit.js';
import { planContext } from './plan-kit.js';

const T = 1;   // half as thick as her walls are
/* a wall across her at z, with ways through it: [middle, half as wide, how high] */
const across = (z, x0, x1, h, doors, from = 0) => {
  const out = [], D = doors.slice().sort((a, b) => a[0] - b[0]); let a = x0;
  for (const [x, w, top] of D){ if (x - w - a > 0.05) out.push({ x: (a + x - w) / 2, z, hx: (x - w - a) / 2, hz: T, y0: from, h }); out.push({ x, z, hx: w, hz: T, y0: top, h, over: true }); a = x + w; }
  if (x1 - a > 0.05) out.push({ x: (a + x1) / 2, z, hx: (x1 - a) / 2, hz: T, y0: from, h }); return out;
};
const long = (x, z0, z1, h, from = 0) => ({ x, z: (z0 + z1) / 2, hx: T, hz: (z1 - z0) / 2, y0: from, h, side: true });
export const HER_DOOR = { x: 0, z: OFFICE.z1, w: 3.4, h: 7.6 };   // (what the Purge stand in front of)
export const wallLay = [
  ...[-1, 1].flatMap(s => [long(s * (WIDE + T), DOCK.z0, DOCK.z1, DOCK.h), long(s * (WIDE + T), DESKS.z0, DESKS.z1, DESKS.h), long(s * (WIDE + T), HALL.z0, HALL.z1, HALL.h), long(s * (WIDE + T), READING.z0, READING.z1, READING.h), long(s * (OFFICE.x + T), OFFICE.z0, OFFICE.z1, OFFICE.h)]),
  ...across(DOCK.z0, -WIDE, WIDE, DOCK.h, [[SHUTTER.x, SHUTTER.w, SHUTTER.h], [CHALK.x, CHALK.w, CHALK.h]]),
  ...across(DESKS.z0, -WIDE, WIDE, HALL.h, [[0, ARCH.w, ARCH.h]]), ...across(HALL.z0, -WIDE, WIDE, HALL.h, [[0, ARCH.w, ARCH.h]]),
  ...across(OFFICE.z1, -WIDE, WIDE, READING.h, [[0, HER_DOOR.w, HER_DOOR.h]]), ...across(OFFICE.z0, -OFFICE.x, OFFICE.x, OFFICE.h, []),
];
/* over your head: glass, or in the room with the desks a ceiling */
export const roofLay = [[DOCK, WIDE], [DESKS, WIDE], [HALL, WIDE], [READING, WIDE], [OFFICE, OFFICE.x]].map(([r, w]) => ({ x: 0, z: (r.z0 + r.z1) / 2, hx: w + T, hz: (r.z1 - r.z0) / 2, y0: r.h, h: r.h + 1 }));
/* the desks of the counting room: { x, z }, in rows with a way up the middle. Somebody sits at each */
export const deskLay = Array.from({ length: 5 }, (_, j) => [-1, 1].flatMap(s => Array.from({ length: 6 }, (_, i) => ({ x: s * (9.6 + i * 4.6), z: 102.4 + j * 4.8, j, i })))).flat().filter(d => !(Math.abs(d.x - CHALK.x) < 3.4 && d.z > 119));
/* the reading tables, down both sides so that the middle is clear */
export const tableLay = [-1, 1].flatMap(s => [-114, -127, -140].map(z => ({ x: s * 25, z, hx: 8.6, hz: 1.3 })));
export const stepLay = Array.from({ length: STEPS_UP.n }, (_, i) => ({ x: 0, z: STEPS_UP.z + T + (STEPS_UP.n - i - 0.5) * STEPS_UP.deep, hx: STEPS_UP.x, hz: STEPS_UP.deep / 2, h: OFFICE.y * (i + 1) / STEPS_UP.n }));

export function shipSolids(){
  const out = [], put = (c, o) => out.push({ x: c.x, z: c.z, hx: c.hx, hz: c.hz, box: true, h: c.h, matter: 'metal', ...(c.y0 ? { y0: c.y0 } : {}), ...o });
  for (const w of [...wallLay, ...roofLay]) put(w);
  put({ x: 0, z: DOCK.z1 + T, hx: WIDE, hz: T, h: DOCK.h });   // (the shield over the mouth of the dock)
  for (const s of stepLay) put(s, { climbable: true });
  put({ x: 0, z: (OFFICE.z0 + OFFICE.z1) / 2 + T / 2, hx: OFFICE.x, hz: (OFFICE.z1 - OFFICE.z0) / 2 + T / 2, h: OFFICE.y }, { climbable: true });
  for (const d of deskLay) put({ x: d.x, z: d.z, hx: 1.25, hz: 0.6, h: 1.05 }, { matter: 'wood' }); for (const t of tableLay) put({ ...t, h: 1.05 }, { matter: 'wood' });
  for (const r of ROWS){ const [x, z] = standAt(r.i); put({ x, z, hx: 0.4, hz: 0.3, h: 1.2 }, { matter: 'wood' }); }
  put({ x: 0, z: -174, hx: 2, hz: 0.85, h: OFFICE.y + 1.05 }, { matter: 'wood' });
  for (const s of [-1, 1]) put({ x: s * (OFFICE.x - 0.8), z: -170, hx: 0.8, hz: 12, h: OFFICE.y + 9 }, { matter: 'wood' });
  return out;
}
/* the stacks: the carriage to the west of the way through (k 0), and the one to the east of it (k 1) */
export const carriageAt = (i, k, g) => g.x + (k ? 1 : -1) * (g.w + STACK.half);
export const stackSolids = () => ROWS.flatMap(r => { const g = gapOf(r.i); return [0, 1].map(k => ({ x: carriageAt(r.i, k, g), z: r.z, hx: STACK.half, hz: STACK.deep, box: true, h: STACK.h, matter: 'wood', stack: r.i, k })); });
/* the shutter from the dock, the plate that is only chalked on, and the door of her room. up: how far each has gone (game/remainder.js) */
export const DOORWAYS = [{ id: 'shutter', ...SHUTTER }, { id: 'chalk', ...CHALK }, { id: 'hers', ...HER_DOOR }];
export const doorSolids = () => DOORWAYS.map(d => ({ x: d.x, z: d.z, hx: d.w, hz: 0.5, box: true, y0: 0, h: d.h, matter: 'metal', door: d.id }));

export const REMAINDER_KINDS = {
  /* files in boxes, waiting to go on a shelf: `n` boxes a side */
  boxes: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.wood); } },
};
export function planRemainder(Z){
  const { put, pieces } = planContext(Z.seed); for (const w of Z.waystones) put({ t: 'waystone', x: w.x, z: w.z, gate: !!w.gate });
  put({ t: 'pad', x: 17, z: 170, r: 10 }); put({ t: 'shuttle', x: 17, z: 173, yaw: 0 });
  for (const [x, z, hx, hz, h] of [[-32, 136, 3, 2, 3.2], [-35, 158, 2.4, 4, 2.6], [-31, 180, 4, 2.6, 4], [33, 142, 3, 3, 3.4], [35, 156, 2, 3, 2.2], [-13, 157, 2.6, 1.2, 1.5], [6, 152, 2.2, 1.2, 1.5], [-4, 140, 1.4, 1.2, 1.3], [22, 138, 2.4, 1.2, 1.6]]) put({ t: 'boxes', x, z, hx, hz, h });
  return { pieces, roads: [], marks: [], water: [] };
}

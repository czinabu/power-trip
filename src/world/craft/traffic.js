// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TRAFFIC (nose along +z): what flies the skylanes over a town (world/life.js). Drawn by the dozen in one instanced mesh a
   kind and tinted one by one, so a hull is white here and everything else is a grey that takes a little of the tint. */

import { band, bar, box, fin, loft, plate, rod, yard } from './kit.js';

export const PAINT = { hull: 0xffffff, dark: 0x5a5e66, mark: 0xb4b0a8, trim: 0xc8c8c8, glass: 0x26343e, deep: 0x1c2026, box: 0xe0dcd4 };

/* an open sports speeder: a long nose, a wrapped screen, an engine on each hip */
export function racer(){
  const Y = yard(5), S = [{ z: -4.0, w: 0.9, h: 0.4 }, { z: -2.2, w: 1.25, h: 0.62 }, { z: 1.4, w: 1.2, h: 0.55 }, { z: 5.8, w: 0.45, h: 0.16, y: -0.15 }];
  Y.add(loft(S), 'hull'); Y.fine(band(S, 2.6, 3.1, 0.03), 'mark'); Y.fine(box(1.5, 0.3, 2.0), 'deep', 0, 0.55, -0.4);
  Y.add(loft([{ z: 0.4, w: 0.85, h: 0.34, y: 0.8, t: 0.8 }, { z: 1.7, w: 0.6, h: 0.08, y: 0.55 }]), 'glass');
  for (const s of [-1, 1]){ Y.add(rod(0.42, 0.55, 3.8, 9), 'trim', s * 1.65, 0, -1.9); Y.fine(rod(0.45, 0.45, 0.08, 9), 'deep', s * 1.65, 0, 0.02); Y.add(plate([[0, 0.4], [0.9 * s, -0.2], [0.9 * s, -1.6], [0, -1.8]], 0.16), 'hull', s * 0.9, 0, -0.9); Y.add(fin([[-4.2, 0.2], [-2.6, 0.2], [-3.6, 1.3], [-4.4, 1.3]], 0.12), 'mark', s * 1.65); }
  return Y;
}
/* a covered cab: a tall glasshouse on a flat keel */
export function cab(){
  const Y = yard(9), S = [{ z: -3.6, w: 1.1, h: 0.5 }, { z: -2.4, w: 1.45, h: 0.7 }, { z: 2.4, w: 1.45, h: 0.62 }, { z: 4.2, w: 0.95, h: 0.32, y: -0.18 }];
  Y.add(loft(S), 'hull'); Y.fine(band(S, -0.3, 0.1, 0.03), 'mark'); Y.add(loft([{ z: -2.4, w: 1.2, h: 0.5, y: 1.05, t: 0.82 }, { z: 1.2, w: 1.2, h: 0.55, y: 1.1, t: 0.8 }, { z: 2.6, w: 1.0, h: 0.1, y: 0.7 }]), 'glass');
  Y.add(box(1.9, 0.14, 3.4), 'hull', 0, 1.66, -0.6); for (const z of [-2.0, -0.6, 1.0]) for (const s of [-1, 1]) Y.fine(bar([s * 1.24, 0.6, z], [s * 0.98, 1.64, z], 0.14), 'hull');
  for (const s of [-1, 1]){ Y.add(box(0.5, 0.5, 4.4), 'dark', s * 1.6, -0.35, -0.4); Y.fine(box(0.52, 0.3, 0.3), 'deep', s * 1.6, -0.3, -2.7); }
  return Y;
}
/* a cargo hauler: a cab, a ribbed hold under a frame, an engine at each corner of the stern */
export function hauler(){
  const Y = yard(13), C = [{ z: 7.6, w: 2.0, h: 1.6, y: 0.4 }, { z: 9.6, w: 2.2, h: 1.7, y: 0.4, t: 0.85 }, { z: 11.6, w: 1.6, h: 0.9, y: -0.2, t: 0.8 }];
  Y.add(loft(C), 'hull'); Y.add(loft([{ z: 10.0, w: 1.75, h: 0.4, y: 1.3, t: 0.85 }, { z: 11.0, w: 1.45, h: 0.35, y: 0.7, t: 0.85 }]), 'glass');
  Y.add(box(5.6, 3.8, 6.4), 'hull', 0, 0, 4.0); Y.add(box(5.6, 3.8, 6.4), 'box', 0, 0, -3.0); Y.add(box(3, 1, 16), 'dark', 0, 2.1, 0.4); Y.add(box(4.6, 0.8, 15.4), 'dark', 0, -2.1, 0.2);
  for (const s of [-1, 1]){ for (const z of [1.6, 2.8, 4.0, 5.2, 6.4, -5.4, -4.2, -3.0, -1.8, -0.6]) Y.fine(box(0.14, 3.4, 0.26), 'mark', s * 2.84, 0, z); Y.add(rod(1.0, 1.2, 4.6, 10), 'trim', s * 3.7, 0.5, -6.2); Y.fine(rod(1.0, 1.0, 0.1, 10), 'deep', s * 3.7, 0.5, -3.86); Y.add(box(1.4, 0.5, 2.6), 'dark', s * 2.9, 0.5, -6.2); }
  Y.add(box(4.6, 2.8, 2.0), 'dark', 0, 0.2, -7.2); return Y;
}

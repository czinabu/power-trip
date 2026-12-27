// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// What makes a sound in an open zone, by the kind of piece it is (zone-kit.js KINDS). world/zone-stream.js marks them all
// when the zone is planned, not chunk by chunk: they're plain data (world/spots.js), and only the nearest few get a voice.

import { spot } from '../spots.js';

const third = p => Math.floor(p.s / 1e4) % 3 === 0;   // (the piece's own seed: the same ones for everybody)
const BY_PIECE = {
  river: p => { if (Math.floor(p.s / 1e4) % 2 === 0) spot('stream', p.x, 0.3, p.z, 1.2); },
  waterfall: p => { spot('stream', p.x, 2, p.z + 4, 3); spot('stream', p.x, 8, p.z + 2, 3); },
  bridge: p => spot('stream', p.x + 4, 0.4, p.z, 1.6),
  lake: p => spot('stream', p.x - p.a * 0.7, 0.3, p.z - p.b * 0.4),
  pine: p => { if (p.s % 11 === 0) spot('tree', p.x, p.h * 0.6, p.z); },
  broadleaf: p => { if (p.s % 9 === 0) spot('tree', p.x, p.h * 0.7, p.z); },
  waystone: p => spot('kyber', p.x, 2.2, p.z),
  crystal: p => spot('kyber', p.x, 0.8, p.z, 0.8),
  brazier: p => spot('fire', p.x, 1.8, p.z),
  tent: p => spot('flag', p.x, p.h, p.z, 1.3),
  stall: p => { spot('flag', p.x, 2.6, p.z); if (third(p)) spot('crowd', p.x, 1.6, p.z, 0.7); },
  planter: p => spot('tree', p.x, 4.5, p.z, 0.8),
  well: p => spot('drip', p.x, 0.4, p.z),
  mouth: p => { spot('drip', p.x, 1, p.z + p.face[1] * 3); spot('altar', p.x, 2, p.z + p.face[1] * 2, 0.6); },   // the catacombs breathe
  shrine: p => spot('altar', p.x, 1.4, p.z + p.w / 2, 0.45),
  obelisk: p => spot('altar', p.x, 3, p.z),
  shuttle: p => spot('engine', p.x, 1.9, p.z + 2, 1.3),
  gatering: p => spot('gate', p.x, p.r, p.z, 1.2),
  cistern: p => {   // the water coming over the dam at its back, and what drips off the columns
    const z = (p.z0 + p.z1) / 2;
    for (const dz of [-11, 11]) spot('stream', p.x1, 1, z + dz, 1.5);
    spot('drip', 70, 0.2, 72); spot('drip', 94, 0.2, 88);
  },
  garrison: p => {
    for (const z of p.gate) spot('radio', p.x0 + 2, 3, z);
    for (const z of [p.z0 + 24, p.z1 - 24]) spot('flag', p.x0 + 1, 4, z);
    spot('generator', 80, 1.6, p.z0 + 8, 1.4); spot('generator', 80, 1.6, p.z1 - 8, 1.4);
    spot('mast', 100, 9, -18, 1.8); spot('field', 92.5, 2, 16, 1.2);
  },
};
export function spotsOf(p){ const f = BY_PIECE[p.t]; if (f) f(p); }

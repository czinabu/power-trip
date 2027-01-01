// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The new man's threads: one for each man in the game, which works his clothes out beside it (clothes.js starts it, run.js does the work), and one for each of
// his files as it comes in, which opens it (files.js; kits.js does the work).
import { wear, moment } from './run.js';
import { openKits } from './kits.js';
let W = null;
const buffers = (v, all = new Set()) => { if (ArrayBuffer.isView(v)) all.add(v.buffer); else if (v instanceof ArrayBuffer) all.add(v); else if (v && typeof v === 'object') for (const q of Object.values(v)) buffers(q, all); return all; };
onmessage = async ({ data: d }) => {
  try {
    if (d.open){ const f = await openKits(d.open, d.name, d.cloth); postMessage({ opened: f }, [...buffers(f)]); return; }
    if (d.kits){ W = await wear(d.kits, await WebAssembly.compile(d.code)); postMessage({ ready: true }); return; }
    const t = performance.now(); moment(W, d, d.room); postMessage({ room: d.room, ms: performance.now() - t }, [d.room]);
  } catch (e){ postMessage({ failed: String(e && e.message || e) }); }
};

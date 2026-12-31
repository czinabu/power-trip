// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The new man's clothes, worked out beside the game (clothes.js starts one of these for each man, run.js does the work).
import { wear, moment } from './run.js';
let W = null;
onmessage = async ({ data: d }) => {
  try {
    if (d.kit){ W = await wear(d.kit, await WebAssembly.compile(d.kit.code)); postMessage({ ready: true }); return; }
    const t = performance.now(); moment(W, d, d.room); postMessage({ room: d.room, ms: performance.now() - t }, [d.room]);
  } catch (e){ postMessage({ failed: String(e && e.message || e) }); }
};

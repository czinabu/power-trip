// The clothes on a thread of their own: it is told where his joints are and hands back the points that are drawn.
import { wear } from '../runtime.js';
let L, n;
const u8 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
onmessage = async ({ data: d }) => {
  try {
    if (d.clothes){ const q = await (await fetch(d.clothes)).json(); L = await wear(q.kit, u8(q.bin).buffer, u8(q.code)); n = L.places.length; delete q.kit.at; const { mesh, rest } = q.kit, bin = u8(q.bin).buffer, i4 = ([o, k]) => new Int32Array(bin, o, k).slice(); postMessage({ ready: { joints: q.kit.joints, count: n / 3, steps: q.kit.steps, rest: new Float32Array(bin, rest[0], rest[1]).slice(), mesh: Object.fromEntries(Object.entries(mesh).map(([k, m]) => [k, { first: m.first, count: m.count, idx: i4(m.idx), ink: i4(m.ink) }])) } }); return; }
    const t0 = performance.now(); if (d.shift) L.shift(...d.shift); L.wind.set(d.wind); L.to.set(d.to); L.pose(d.turns, d.places); L.frame(d.dt, d.steps); const t1 = performance.now(); L.draw(); const t2 = performance.now(), P = d.room || new Float32Array(n * 3); P.set(L.places); P.set(L.facing, n); P.set(L.colour, n * 2);
    postMessage({ room: P, ms: t2 - t0, cloth: t1 - t0, turns: d.turns, places: d.places }, [P.buffer, d.turns.buffer, d.places.buffer]);
  } catch (e){ postMessage({ failed: String(e && e.message || e) }); }
};

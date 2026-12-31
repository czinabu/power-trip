// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN'S CLOTHES AT WORK: the cloth program (tools/newman/live.c, as WebAssembly in his file) with one man's clothes in a memory of their own.
// It is told where his joints are, moves the cloth on by a moment and hands back every point that is drawn. worker.js runs it beside the game (clothes.js).
// Its places are metres, z up, facing -y; what it hands back is in rig units as the cloth would lie on him in the pose he was modelled in, for the
// graphics card to put on his joints wherever they are by then (skin in live.c).

const START = ['Cx', 'Cnear', 'Cc'];      // what the clothes are put on again from: their places as they hang, and what of him and of each other they lie on

/* kit: the file's `clothes` (file.js), program: its code, compiled */
export async function wear(kit, program){
  const { nums, fields } = kit, n = nums.C.n, nv = nums.L.nv, nj = nums.L.nj, LOW = 1 << 18, up = x => x + 15 & ~15;
  const need = Object.values(kit.at).reduce((s, a) => s + a.length * 4 + 16, 0) + Object.values(kit.blank).reduce((s, k) => s + k * 4 + 16, 0) + LOW + 16384;
  const memory = new WebAssembly.Memory({ initial: Math.ceil(need / 65536) + 1 }), wasm = (await WebAssembly.instantiate(program, { env: { memory } })).exports;
  const F = new Float32Array(memory.buffer), I = new Int32Array(memory.buffer), at = {}, long = {}; let top = up(Math.max(LOW, wasm.__heap_base.value));
  for (const [name, a] of Object.entries(kit.at)){ at[name] = top; long[name] = a.length; (a instanceof Float32Array ? F : I).set(a, top >> 2); top = up(top + a.length * 4); }
  for (const [name, k] of Object.entries(kit.blank)){ at[name] = top; long[name] = k; top = up(top + k * 4); }
  // its two records (Cloth and Live in the C file), one field after the other: a place of an array, a whole number, or a few numbers
  const field = {}, rec = {};
  for (const g of 'CL'){
    let w = (rec[g] = top) >> 2;
    for (const [name, kind] of fields[g]){
      const v = nums[g][name] ?? 0, many = kind === 'p' || kind === 'i' || kind === 'f' ? 1 : +kind.slice(1); field[g + name] = F.subarray(w, w + many);
      if (kind === 'p') I[w] = at[g + name]; else if (kind === 'i') I[w] = v; else if (kind === 'f') F[w] = v; else for (let k = 0; k < many; k++) F[w + k] = v[k] ?? 0;
      w += many;
    }
    top = up(w << 2);
  }
  const { C, L } = rec, part = (A, name, m) => A.subarray(at[name] >> 2, (at[name] >> 2) + m), kept = START.map(name => { const a = part(I, name, long[name]); return [a, a.slice()]; });
  const points = part(F, 'Lvp', nv * 3);
  return {
    steps: kit.steps, nv, nj, turns: part(F, 'Ljw', nj * 4), places: part(F, 'Ljx', nj * 3), rest: part(F, 'Ljb', nj * 3), wind: field.Cwind, ground: field.Cground, points, facings: new Int16Array(memory.buffer, at.Lvq, nv * 4),
    fresh(){ for (const [a, was] of kept) a.set(was); wasm.begin(C, L); }, off(){ wasm.off(C, L); }, on(){ wasm.begin(C, L); },
    frame(dt, steps){ wasm.frame(C, L, dt, steps); }, draw(){ wasm.draw(C, L); }, shift(d){ wasm.shift(C, L, d[0], d[1], d[2]); },
    /* no point lost: a number that is none, or cloth far off him */
    sound(){ for (let i = 0; i < points.length; i += 3) if (!(Math.abs(points[i]) < 4 && Math.abs(points[i + 1]) < 5 && Math.abs(points[i + 2]) < 4)) return false; return true; },
  };
}

export const roomFor = nv => new ArrayBuffer(nv * 20);          // a picture's points: their places (three numbers) and facings (three short ones, and the shade in the fold)

/* one moment. m: { turns, places: his joints now; dt, steps; wind, ground; shift: everything is counted from another spot; how: 'fresh' put on anew, 'carry' the
   clothes as they hang go with him, wherever he is all of a sudden; still: so many moments to come to rest in }. Into `room` */
export function moment(W, m, room){
  if (m.shift) W.shift(m.shift);
  if (m.how === 'carry') W.off();
  W.turns.set(m.turns); W.places.set(m.places); W.wind.set(m.wind); W.ground.set(m.ground);
  const rest = how => { how === 'fresh' ? W.fresh() : W.on(); for (let k = 0; k < (m.still || 8); k++) W.frame(1 / 60, W.steps); };
  if (m.how) rest(m.how); else W.frame(m.dt, m.steps);
  W.draw(); if (!W.sound()){ rest('fresh'); W.draw(); }
  new Float32Array(room, 0, W.nv * 3).set(W.points); new Int16Array(room, W.nv * 12, W.nv * 4).set(W.facings); return room;
}

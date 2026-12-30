/* The clothes in a browser: live.c as wasm, bound to the bundle live.py writes. wear(kit, bin, code) -> { pose(turns, places), frame(dt, steps), draw(), ... }.
   Everything lies in one memory of its own, so it can run on a second thread (page/worker.js) and hand over only the drawn points. */
export async function wear(kit, bin, code){
  const at = {}, H = 1 << 18, size = Object.values(kit.blank).reduce((s, n) => s + n * 4 + 16, 0) + bin.byteLength + H + 4096, memory = new WebAssembly.Memory({ initial: Math.ceil(size / 65536) + 1 });
  const { instance } = await WebAssembly.instantiate(code, { env: { memory } }), wasm = instance.exports; let top = Math.max(H, wasm.__heap_base.value) + 15 & ~15; const base = top;
  const F = new Float32Array(memory.buffer), I = new Int32Array(memory.buffer); new Uint8Array(memory.buffer).set(new Uint8Array(bin), base); top += bin.byteLength + 15 & ~15;
  for (const [n, [o]] of Object.entries(kit.at)) at[n] = base + o; for (const [n, k] of Object.entries(kit.blank)){ at[n] = top; top += k * 4 + 15 & ~15; }
  const room = {}; for (const g of 'CL'){ room[g] = top; let w = top >> 2; for (const [n, kind] of kit.fields[g]){ if (kind === 'p') I[w++] = at[g + n]; else { const v = kit.nums[g][n] ?? 0; if (kind === 'i') I[w++] = v; else if (kind === 'f') F[w++] = v; else { const m = +kind.slice(1); for (let k = 0; k < m; k++) F[w++] = v[k] ?? 0; } } } top = (w << 2) + 15 & ~15; }
  const view = (n, m) => F.subarray(at[n] >> 2, (at[n] >> 2) + m), n = kit.nums.C.n, nv = kit.nums.L.nv, nj = kit.nums.L.nj, W = view('Ljw', nj * 4), X = view('Ljx', nj * 3), kept = view('Cx', n * 3).slice(), field = (g, name) => F.subarray((room[g] >> 2) + kit.fields[g].slice(0, kit.fields[g].findIndex(f => f[0] === name)).reduce((s, [, k]) => s + (k[1] ? +k.slice(1) : 1), 0)); view('Cp', n * 3).set(kept);
  return { memory, points: view('Cx', n * 3), places: view('Lvp', nv * 3), facing: view('Lvn', nv * 3), colour: view('Lvc', nv * 3), wind: field('C', 'wind'), to: field('L', 'to'),
    move: name => { const m = kit.moves[name], a = base + m.turns[0] >> 2, b = base + m.places[0] >> 2; return { frames: m.frames, step: m.step, turns: F.subarray(a, a + m.turns[1]), places: F.subarray(b, b + m.places[1]) }; },
    pose(w, x){ W.set(w); X.set(x); }, frame(dt = 1 / 60, steps = kit.steps){ wasm.frame(room.C, room.L, dt, steps); }, draw(){ wasm.draw(room.C, room.L); }, shift(x, y, z){ wasm.shift(room.C, room.L, x, y, z); } };
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN'S CLOTHES AT WORK: the cloth program (tools/newman/live.c, as WebAssembly in his files) with one man's clothes in a memory of their own:
// what he has on, and maybe a robe over it. It is told where his joints are, moves the cloth on by a moment and hands back every point that is drawn.
// worker.js runs it beside the game (clothes.js).
// Its places are metres, z up, facing -y; what it hands back is in rig units as the cloth would lie on him in the pose he was modelled in, for the
// graphics card to put on his joints wherever they are by then (skin in live.c).

const START = ['Cx', 'Cnear', 'Cc'];      // what the clothes are put on again from: their places as they hang, and what of him and of each other they lie on
const LOW = 1 << 18, up = x => x + 15 & ~15;

/* kits: his clothes and what is worn over them, if anything (clothes.js): { at, blank, nums, fields, steps, thick }; program: their code, compiled */
export async function wear(kits, program){
  const need = kits.reduce((s, k) => s + Object.values(k.at).reduce((s, a) => s + a.length * 4 + 16, 0) + Object.values(k.blank).reduce((s, n) => s + n * 4 + 16, 0) + 4096, LOW);
  const memory = new WebAssembly.Memory({ initial: Math.ceil(need / 65536) + 1 }), wasm = (await WebAssembly.instantiate(program, { env: { memory } })).exports;
  const F = new Float32Array(memory.buffer), I = new Int32Array(memory.buffer); let top = up(Math.max(LOW, wasm.__heap_base.value));
  const put = ({ at: arrays, blank, nums, fields, thick }) => {
    const at = {}, long = {}, field = {}, rec = {};
    for (const [name, a] of Object.entries(arrays)){ at[name] = top; long[name] = a.length; (a instanceof Float32Array ? F : I).set(a, top >> 2); top = up(top + a.length * 4); }
    for (const [name, k] of Object.entries(blank)){ at[name] = top; long[name] = k; top = up(top + k * 4); }
    // its two records (Cloth and Live in the C file), one field after the other: a place of an array, a whole number, or a few numbers
    for (const g of 'CL'){
      let w = (rec[g] = top) >> 2;
      for (const [name, kind] of fields[g]){
        const v = nums[g][name] ?? 0, many = kind === 'p' || kind === 'i' || kind === 'f' ? 1 : +kind.slice(1); field[g + name] = (kind === 'p' ? I : F).subarray(w, w + many);
        if (kind === 'p') I[w] = at[g + name]; else if (kind === 'i') I[w] = v; else if (kind === 'f') F[w] = v; else for (let k = 0; k < many; k++) F[w + k] = v[k] ?? 0;
        w += many;
      }
      top = up(w << 2);
    }
    const part = (A, name, m) => A.subarray(at[name] >> 2, (at[name] >> 2) + m), nv = nums.L.nv, nj = nums.L.nj;
    return { ...rec, at, field, nv, nj, kept: START.map(name => { const a = part(I, name, long[name]); return [a, a.slice()]; }), turns: part(F, 'Ljw', nj * 4), places: part(F, 'Ljx', nj * 3), rest: part(F, 'Ljb', nj * 3),
      points: part(F, 'Lvp', nv * 3), facings: new Int16Array(memory.buffer, at.Lvq, nv * 4), thick, wears: part(F, 'Cqr', long.Cqr), bare: arrays.Cqr };
  };
  const [suit, over] = kits.map(put), all = over ? [over, suit] : [suit];      // (the robe goes first: what lies beneath it is kept in by where that is now)
  if (over){ suit.field.Lox[0] = over.at.Cx; suit.field.Lom[0] = over.at.Cm; }
  const each = f => { for (const g of all) f(g); };
  return {
    steps: kits[0].steps, nj: suit.nj, rest: suit.rest, garments: over ? [suit, over] : [suit], room: all.reduce((s, g) => s + g.nv * 20, 0),      // (room: how many bytes a picture's points take)
    now(m){ each(g => { g.turns.set(m.turns); g.places.set(m.places); g.field.Cwind.set(m.wind); g.field.Cground.set(m.ground); if (g.thick && m.hilts) g.thick.forEach(([i, more], s) => { for (let k = 0; k < i.length; k++) g.wears[i[k]] = g.bare[i[k]] + more[k] * m.hilts[s]; }); }); },
    fresh(){ each(g => { for (const [a, was] of g.kept) a.set(was); wasm.begin(g.C, g.L); }); }, off(){ each(g => wasm.off(g.C, g.L)); }, on(){ each(g => wasm.begin(g.C, g.L)); },
    frame(dt, steps){ each(g => wasm.frame(g.C, g.L, dt, steps)); }, shift(d){ each(g => wasm.shift(g.C, g.L, d[0], d[1], d[2])); },
    draw(){ each(g => wasm.shape(g.C, g.L)); if (over) wasm.tuck(suit.L, over.L); each(g => wasm.give(g.C, g.L)); },
    /* no point lost: a number that is none, or cloth far off him */
    sound(){ for (const { points } of all) for (let i = 0; i < points.length; i += 3) if (!(Math.abs(points[i]) < 4 && Math.abs(points[i + 1]) < 5 && Math.abs(points[i + 2]) < 4)) return false; return true; },
  };
}

/* one moment. m: { turns, places: his joints now; dt, steps; wind, ground; hilts: how far a hilt is on his belt, left and right (0 to 1); shift: everything is counted
   from another spot; how: 'fresh' put on anew, 'carry' the clothes as they hang go with him, wherever he is all of a sudden; still: so many moments to come to rest in }. Into `room`: every
   point of his clothes and then of the robe: its place (three numbers) and its facing (three short ones, and the shade in the fold) */
export function moment(W, m, room){
  if (m.shift) W.shift(m.shift);
  if (m.how === 'carry') W.off();
  W.now(m);
  const rest = how => { how === 'fresh' ? W.fresh() : W.on(); for (let k = 0; k < (m.still || 8); k++) W.frame(1 / 60, W.steps); };
  if (m.how) rest(m.how); else W.frame(m.dt, m.steps);
  W.draw(); if (!W.sound()){ rest('fresh'); W.draw(); }
  let at = 0; for (const { nv, points, facings } of W.garments){ new Float32Array(room, at, nv * 3).set(points); new Int16Array(room, at + nv * 12, nv * 4).set(facings); at += nv * 20; }
  return room;
}

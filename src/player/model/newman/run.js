// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN'S CLOTHES AT WORK: the cloth program (tools/newman/live.c, as WebAssembly in his files) with one man's clothes in a memory of their own:
// what he has on, and maybe a robe over it. It is told where his joints are, moves the cloth on by a moment and hands back every point that is drawn.
// worker.js runs it beside the game (clothes.js).
// Its places are metres, z up, facing -y; what it hands back is in rig units as the cloth would lie on him in the pose he was modelled in, for the
// graphics card to put on his joints wherever they are by then (skin in live.c).

const START = ['Cx', 'Cnear', 'Cc'];      // what the clothes are put on again from: their places as they hang, and what of him and of each other they lie on
const LOW = 1 << 18, up = x => x + 15 & ~15;
const PACE = 0.015, LONG = 45;      // brought from one pose into another before he is seen, he goes so far a moment (metres), in so many moments at most. (Twice as fast, and one time in six a corner of his skirt stayed folded up, or a strip twisted, until he next ran)
const QUICK = 0.06, SHORT = 14, PLAY = 14;      // with the clothes on him already, as they hang: so far, and so many. If no joint of his went faster than the last number (metres a second), he is only on his way, and a moment like any other will do
// How heavy his clothes look: what the files say of these is a spring with next to no brake, and a robe swung to and fro for two seconds after every stop. damp: how quickly (a second) cloth loses what speed it has against him;
// back: how hard a robe is drawn to how it is worn; flow: how far the air he runs into carries it off (live.c has both). Hers are the same.
// (A hood worn by itself is packed held far harder than a robe, 300 against 60, and keeps that)
export const CALM = { suit: { C: { damp: 6 } }, robe: { C: { damp: 13 }, L: { back: [90, 0.4], flow: [0.004, 0.2, 1.15, 0.15] } }, hood: { C: { damp: 14 } } };
const calm = ({ C, L }) => { const m = CALM[!L.back ? 'suit' : L.back[0] < 100 ? 'robe' : 'hood']; return { C: { ...C, ...m.C }, L: { ...L, ...m.L } }; };

/* kits: his clothes and what is worn over them, if anything (clothes.js): { at, blank, nums, fields, steps, thick }; program: their code, compiled */
export async function wear(kits, program){
  const need = kits.reduce((s, k) => s + Object.values(k.at).reduce((s, a) => s + a.length * 4 + 16, 0) + Object.values(k.blank).reduce((s, n) => s + n * 4 + 16, 0) + 4096, LOW);
  const memory = new WebAssembly.Memory({ initial: Math.ceil(need / 65536) + 1 }), wasm = (await WebAssembly.instantiate(program, { env: { memory } })).exports;
  const F = new Float32Array(memory.buffer), I = new Int32Array(memory.buffer); let top = up(Math.max(LOW, wasm.__heap_base.value));
  const put = ({ at: arrays, blank, nums: packed, fields, thick }) => {
    const nums = calm(packed);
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
    stand({ turns, places }){ each(g => { g.turns.set(turns); g.places.set(places); }); }, stood(){ return { turns: suit.turns.slice(), places: suit.places.slice() }; },
    now(m){ each(g => { g.field.Cwind.set(m.wind); g.field.Cground.set(m.ground); if (g.thick && m.hilts) g.thick.forEach(([i, more], s) => { for (let k = 0; k < i.length; k++) g.wears[i[k]] = g.bare[i[k]] + more[k] * m.hilts[s]; }); }); },
    fresh(){ each(g => { for (const [a, was] of g.kept) a.set(was); wasm.begin(g.C, g.L); }); }, off(){ each(g => wasm.off(g.C, g.L)); }, on(){ each(g => wasm.begin(g.C, g.L)); },
    frame(dt, steps){ each(g => wasm.frame(g.C, g.L, dt, steps)); }, shift(d){ each(g => wasm.shift(g.C, g.L, d[0], d[1], d[2])); },
    draw(){ each(g => wasm.shape(g.C, g.L)); if (over) wasm.tuck(suit.L, over.L); each(g => wasm.give(g.C, g.L)); },
    /* no point lost: a number that is none, or cloth far off him */
    sound(){ for (const { points } of all) for (let i = 0; i < points.length; i += 3) if (!(Math.abs(points[i]) < 4 && Math.abs(points[i + 1]) < 5 && Math.abs(points[i + 2]) < 4)) return false; return true; },
  };
}

/* from how he stood (was: when his clothes were cut, or a moment ago) to how he stands now (m). turned: how he stood, but where he is now and facing the same way; far: how far a joint still has to go from there; on(i, all): a step of that way.
   Put straight on a man whose knees are far apart, a robe would begin with them through it */
function towards(was, m){
  const n = m.turns.length / 4, about = q => { const l = Math.hypot(q[0], q[3]); return l > 1e-3 ? [q[0] / l, q[3] / l] : [1, 0]; }, low = p => { let z = Infinity; for (let i = 2; i < p.length; i += 3) z = Math.min(z, p[i]); return z; };
  const [a, b] = about(was.turns), [d, e] = about(m.turns), c = d * a + e * b, s = e * a - d * b, cos = c * c - s * s, sin = 2 * c * s, rise = low(m.places) - low(was.places), T = new Float32Array(n * 4), P = new Float32Array(n * 3); let far = 0;      // (c, s: the turn about the upright from the one to the other)
  for (let i = 0, k = 0, j = 0; i < n; i++, k += 4, j += 3){
    const w = was.turns[k], x = was.turns[k+1], y = was.turns[k+2], z = was.turns[k+3], q = [c * w - s * z, c * x - s * y, c * y + s * x, c * z + s * w], same = q[0] * m.turns[k] + q[1] * m.turns[k+1] + q[2] * m.turns[k+2] + q[3] * m.turns[k+3] < 0 ? -1 : 1; for (let o = 0; o < 4; o++) T[k + o] = q[o] * same;
    const dx = was.places[j] - was.places[0], dy = was.places[j+1] - was.places[1]; P[j] = m.places[0] + cos * dx - sin * dy; P[j+1] = m.places[1] + sin * dx + cos * dy; P[j+2] = was.places[j+2] + rise;
    far = Math.max(far, Math.hypot(P[j] - m.places[j], P[j+1] - m.places[j+1], P[j+2] - m.places[j+2]));
  }
  const on = (i, all) => { if (i >= all) return m; const t = i / all, turns = T.map((v, k) => v + (m.turns[k] - v) * t), places = P.map((v, k) => v + (m.places[k] - v) * t); for (let k = 0; k < turns.length; k += 4){ const l = Math.hypot(turns[k], turns[k+1], turns[k+2], turns[k+3]) || 1; for (let o = 0; o < 4; o++) turns[k + o] /= l; } return { turns, places }; };
  return { turned: { turns: T, places: P }, far, on };
}

/* one moment. m: { turns, places: his joints now; dt, steps; wind, ground; hilts: how far a hilt is on his belt, left and right (0 to 1); shift: everything is counted
   from another spot; how: 'fresh' put on anew, 'carry' the clothes as they hang go with him, wherever he is all of a sudden (since: how long he has had for it, in seconds); still: so many moments to come to rest in }.
   Into `room`: every point of his clothes and then of the robe: its place (three numbers) and its facing (three short ones, and the shade in the fold) */
export function moment(W, m, room){
  if (m.shift) W.shift(m.shift);
  const was = m.how === 'carry' ? W.stood() : null; if (was) W.off();
  W.now(m); const go = () => W.frame(1 / 60, W.steps), goOn = () => { W.stand(m); W.frame(m.dt, m.steps); };
  const by = (way, pace, long) => { const all = Math.min(long, Math.ceil(way.far / pace)); for (let i = 1; i <= all; i++){ W.stand(way.on(i, all)); go(); } W.stand(m); for (let k = 0; k < (m.still || 8); k++) go(); };
  const fresh = () => { const way = towards({ turns: new Float32Array(W.nj * 4).map((_, i) => i % 4 ? 0 : 1), places: W.rest }, m); W.stand(way.turned); W.fresh(); by(way, PACE, LONG); };
  const carry = () => { const way = towards(was, m); W.stand(way.turned); W.on(); W.frame(1 / 240, 1); if (way.far < PLAY * m.since) goOn(); else by(way, QUICK, SHORT); };
  if (m.how === 'fresh') fresh(); else if (was) carry(); else goOn();
  W.draw(); if (!W.sound()){ fresh(); W.draw(); }
  let at = 0; for (const { nv, points, facings } of W.garments){ new Float32Array(room, at, nv * 3).set(points); new Int16Array(room, at + nv * 12, nv * 4).set(facings); at += nv * 20; }
  return room;
}

// How crumpled skirt and tabards get, both heroes, over a move: node folds.mjs <address> <him.json> <clip> <from> <to> <every> [options for the stage, as JSON] ...
// Prints the share of the joints between two squares that are bent past 90 degrees, and the worst frames.
import { open } from './open.mjs';
const [url, file, clip, from, to, every, ...tries] = process.argv.slice(2), sets = tries.length ? tries.map(t => JSON.parse(t)) : [{}];
const { b, p } = await open(url, file, sets[0]);
for (const [i, o] of sets.entries()){
  if (i) await p.evaluate(async o => { __stage.build(__stage.him, o); }, o);
  const r = await p.evaluate(([clip, from, to, every]) => {
    const T = __stage.THREE, S = __stage; S.start(clip, from); const add = [[], []], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); let n = 0;
    const N = (C, r, k) => { const P = C.pos, W = C.W, i = (r * W + k) * 3, j = i + W * 3 + 3, u = i + 3, v = i + W * 3; a.set(P[j] - P[i], P[j+1] - P[i+1], P[j+2] - P[i+2]); b.set(P[v] - P[u], P[v+1] - P[u+1], P[v+2] - P[u+2]); return new T.Vector3().crossVectors(a, b).normalize(); };
    const bent = C => { const L = []; for (let r = 0; r < C.Hn - 1; r++) for (let k = 0; k < C.W - 1; k++) L.push(N(C, r, k)); const w = C.W - 1; let f = 0, m = 0; for (let r = 0; r < C.Hn - 1; r++) for (let k = 0; k < w; k++){ const q = L[r * w + k]; if (k < w - 1){ m++; if (q.dot(L[r * w + k + 1]) < 0) f++; } if (r < C.Hn - 2){ m++; if (q.dot(L[(r + 1) * w + k]) < 0) f++; } } return f / m; };
    const lines = [];
    for (let k = from + 1; k <= to; k++){ S.step(k); if (k < from + 20 || (k - from) % every) continue; n++; [S.H, S.M].forEach((o, h) => { const x = o.cloth.map(bent); add[h].push([k, x[0], (x[1] + x[2] + x[3] + x[4]) / 4]); }); }
    return add.map(L => { const m = j => (L.reduce((s, q) => s + q[j], 0) / L.length * 100).toFixed(1), w = [...L].sort((x, y) => y[1] - x[1]).slice(0, 6).map(q => q[0] + ':' + (q[1] * 100).toFixed(0)).join(' '), t = [...L].sort((x, y) => y[2] - x[2]).slice(0, 6).map(q => q[0] + ':' + (q[2] * 100).toFixed(0)).join(' '); return `skirt folded ${m(1)}% (worst ${w})  tabards ${m(2)}% (worst ${t})`; });
  }, [clip, +from, +to, +every]);
  if (!i) console.log(clip, '\n  today', r[0]); console.log('  new  ', r[1], JSON.stringify(o.tune || {}));
}
await b.close();

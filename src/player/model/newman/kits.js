// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SETS OF CLOTHES IN THE NEW MAN'S FILES, made ready for the cloth program and for a first picture of him, and laid one over another (clothes.js puts them on
// him). By itself, without three.js: his files are opened on a thread of their own (files.js, worker.js), so the game does not wait while one comes in.

import { openFile } from './file.js';
import { wear, moment } from './run.js';
import { underHilt } from './hilt.js';

/* one of his files, opened, its clothes ready to put on. b: the file as it came; cloth: what is in cloth.bin, the program that moves them and how its records lie */
export async function openKits(b, name, cloth){
  const f = await openFile(b, name), robes = Object.values(f.robe || {}), kits = f.clothes ? [f.clothes, ...robes] : robes; if (!kits.length) return f;
  const program = await WebAssembly.compile(cloth.code); for (const kit of robes) kit.thick = underHilt(kit);
  for (const kit of kits) await ready(Object.assign(kit, { fields: cloth.fields }), program);
  for (const kind of Object.values(f.plates || {})) kind.first = await atRest(anew(f.clothes, kind.open.held), program);
  return f;
}
/* as it hangs on him in the modelling pose */
export async function atRest(kit, program){
  const W = await wear([kit], program), turns = new Float32Array(W.nj * 4); for (let i = 0; i < W.nj; i++) turns[i * 4] = 1;
  return moment(W, { turns, places: W.rest.slice(), wind: [0, 0, 0], ground: [0, 0], how: 'fresh', still: 2 }, new ArrayBuffer(W.room));
}
async function ready(kit, program){
  const first = await atRest(kit, program), vs = kit.at.Lvs, dj = kit.at.Ldj, dw = kit.at.Ldw, nv = kit.nums.L.nv, still = new Float32Array(nv * 3), joint = new Uint8Array(nv * 4), part = new Uint16Array(nv * 4);
  for (let i = 0; i < nv; i++) for (let k = 0, a = vs[i]; k < 4; k++){ if (k < 3) still[i * 3 + k] = kit.still[a * 3 + k]; joint[i * 4 + k] = dj[a * 4 + k]; part[i * 4 + k] = Math.round(dw[a * 4 + k] * 65535); }
  kit.drawn = { nv, first, still, joint, part, ...corners(kit) };
}
/* its triangles' corners, those the ink goes round first, then the stitches, which have none. seen: only what may still be seen beneath a robe */
export function corners(kit, seen = null){
  const shows = a => { if (!seen) return a; const vs = kit.at.Lvs, out = []; for (let i = 0; i < a.length; i += 3) if (seen[vs[a[i]]] || seen[vs[a[i + 1]]] || seen[vs[a[i + 2]]]) out.push(a[i], a[i + 1], a[i + 2]); return out; };
  const inked = kit.mesh.map(q => shows(q.idx.subarray(0, q.ink))), all = [...inked, ...kit.mesh.map(q => shows(q.idx.subarray(q.ink)))], index = new Uint16Array(all.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of all){ index.set(a, o); o += a.length; }
  return { index, ink: inked.reduce((s, a) => s + a.length, 0), sheet: kit.mesh[0].sheet && shows(kit.mesh[0].idx.subarray(0, kit.mesh[0].sheet)).length };
}
/* a few numbers of its arrays written anew. news: [{ which: points, at: { an array's name: their numbers } }] */
export function anew(kit, news){
  const at = { ...kit.at };
  for (const { which, at: more } of news) for (const [name, v] of Object.entries(more)){ const a = at[name] = at[name].slice(), by = v.length / which.length; for (let k = 0; k < which.length; k++) for (let c = 0; c < by; c++) a[which[k] * by + c] = v[k * by + c]; }
  return { ...kit, at };
}
export const both = (a, b) => a && b ? a.map((v, i) => v & b[i]) : a || b;
/* one thing beneath another: what is different for the two of them (tools/newman) */
export const with_ = (kit, more) => ({ ...kit, at: { ...kit.at, ...more.at }, blank: { ...kit.blank, ...more.blank }, nums: { C: { ...kit.nums.C, ...more.nums?.C }, L: { ...kit.nums.L, ...more.nums?.L } } });
/* a robe or a hood over his clothes (b: what `beneath` says for the two of them: clothes.js closet), and over plates (what `plates` or `strapped` say) */
export const laidOver = (robe, b, plates) => with_(plates ? anew(robe, plates.over) : robe, { at: b.over.at, nums: { L: b.over.nums } });

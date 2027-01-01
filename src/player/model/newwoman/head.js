// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WOMAN'S HEAD: her own, with her neck and hands one skin, and her own hair. She is drawn in the new man's place (newman/man.js) for whoever picks her
// (newman/files.js), from files of the same kind: joints, clothes and how she is laid into the hero's pose are all his code. What is hers alone is here:
//   look.js    what her skin and hair are drawn with       face.js    how her face moves as the hero's does
//   tail.js    the tail of her hair, which swings          press.js   her hair beneath a hood, and what the tail lies on
// Her hair is tied back, a bob or curls: a row of its own in the customizer (`herhair`), or in a knot, which is the cast's (bun.js). So are the
// marks on her face (look.js MARKS): beards, and the marks the customizer has, are his.

import * as THREE from 'three';
import { windAt } from '../../../fx/wind.js';
import { overOf, twoSided } from '../newman/clothes.js';
import { skinOf, strandsOf, curlsOf, hairInk, white, browed } from './look.js';
import { makeFace } from './face.js';
import { makeTail } from './tail.js';
import { bunOf } from './bun.js';
import { pressed, behind } from './press.js';

const TIED = 'tied', SHEEN = { curls: 0.16 }, sheen = 0.5;      // (how much light lies across it)

/* one of her shapes. Its numbers are everybody's, but each who wears it has them on the graphics card for herself (three.js lets go of them with the first who is taken down). P: where its points are, if not where they were; count: only so much of it; ink: for its outline, which goes only where it has any width */
function shape(q, { P = q.P, count = 0, ink = false } = {}){
  q.at ??= new Uint16Array(q.i); if (q.grey && !q.color){ q.color = new Float32Array(q.grey.length * 3); for (let i = 0; i < q.grey.length; i++) q.color[i * 3] = q.color[i * 3 + 1] = q.color[i * 3 + 2] = q.grey[i]; }
  let T = q.T; if (count) T = T.subarray(0, count); if (ink){ const k = count ? 'inkBare' : 'inkAll'; T = q[k] ??= T.filter((_, t) => { const a = t - t % 3; return q.inkWide[T[a]] + q.inkWide[T[a + 1]] + q.inkWide[T[a + 2]] > 0; }); }
  const g = new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(T, 1));
  for (const [n, a, k] of [['position', P, 3], ['normal', q.N, 3], ['skinIndex', q.at, 4], ['skinWeight', q.w, 4], ['inkWide', q.inkWide, 1], ...ink ? [] : [['color', q.color, 3], ['uv', q.uv, 2], ['uv1', q.uv1, 2]]]) if (a) g.setAttribute(n, new THREE.BufferAttribute(a, k));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 1.6); return g;
}

/* of: what is in her file; R: the hero's rig; S: the look's style; jedi: what index.js dress made of him; root, bones: her joints at rest, to which those of her face are added. What she wears: `first`, her clothes and the robe as they were drawn first (clothes.js), her
   `plates`, and the `guard` that stands round her neck. As newman/head.js makeHead: { parts, hair, knot: the veil's, if she wears one, follow() }, and apart: those of them that keep a draw of their own, again(), step(dt, road): time goes on for her hair */
export function makeHerHead(of, R, S, jedi, root, bones, { first, plates, guard }){
  const { rig, unit } = of, picks = jedi.look.parts, over = overOf(picks), hooded = !!over && over !== 'down', bun = picks.herhair === 'bun', hair = !bun && picks.herhair || TIED, veil = picks.neck === 'veil' ? hair === TIED ? 'over' : 'under' : '', is = { hair, veil, knot: hooded ? '' : 'yes' };
  const all = [...bones], J = {}; for (const { n, p, t } of rig.face.joints){ const g = new THREE.Group(); g.name = n; g.position.fromArray(t); all[p].add(g); all.push(g); J[n] = g; } root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(all), parts = [], apart = [], hung = (g, m, on) => { const o = new THREE.SkinnedMesh(g, m); o.frustumCulled = false; o.boundingSphere = g.boundingSphere; on.add(o); o.updateMatrixWorld(true); o.bind(skeleton, o.matrixWorld); return o; };
  const add = (q, m, ink, how = {}) => { const o = hung(shape(q, how), m, root); o.castShadow = true; o.name = 'her ' + (q.name || 'skin'); if (ink && q.inkWide) hung(shape(q, { ...how, ink: true }), ink, o); parts.push(o); return o; };

  const line = S.outline() && S.outline().userData.wide(), folds = new THREE.Vector3(); apart.push(add(of.skin, skinOf(S, of, folds, picks.marks), line));
  let inked = null; const lies = q => hooded ? pressed(q.P, first[1], unit) : q.P;      // (and beneath a raised hood the tail is tucked in: it comes last in her hair)
  for (const q of of.hair) if (q.when === hair){ const o = add(q, q.look === 'curl' ? curlsOf(S, of) : strandsOf(S, of, q.two, SHEEN[q.name] ?? sheen), line && (inked ??= hairInk(S)), { P: lies(q), count: (hooded || bun) && q.bare || 0 }); if (q.two) twoSided(o); apart.push(o); }
  if (bun && !hooded) apart.push(add(bunOf(unit, all.findIndex(b => b.name === 'head'), of.hair.find(q => q.when === TIED)), apart[1].material, line && inked));      // (the same lock of hair, so the same surface)
  // the rest of her head: her eyes, brows and lashes, teeth and tongue, the fine hairs along her brow, a ribbon, the veil
  for (const q of of.head){
    if (q.when && !q.when.split(',').every(w => { const [k, x] = w.split('='); return is[k] === x; }) || (hooded || bun) && q.name === 'band') continue;
    const more = { ...q.grey || q.color ? { paint: 1 } : {}, ...q.over }; if (q.mat === 'sclera' && more.c === undefined) more.c = white(S); if (q.mat === 'hair' && q.name.startsWith('brow')) more.c = browed(S);
    add(q, S.mat(q.mat, more), line, { P: q.when ? lies(q) : q.P });
  }

  const src = R.head.children.map(o => o.userData).find(u => u.faceJoints), face = src ? makeFace(src, J, rig.face, folds) : () => {};
  const worn = () => [...first.map(d => ({ P: new Float32Array(d.first, 0, d.nv * 3), T: d.index })), ...plates.map(d => ({ P: d.first, T: d.T }))], { torso, plate, neck } = picks;
  const tail = hair === TIED && !hooded && !bun ? makeTail(rig, unit, all, behind([torso, torso === 'armour' && plate, picks.guard, neck, over, !!guard].join(), worn(), unit)) : null, air = [0, 0, 0];
  return { parts, apart, hair: [], knot: veil ? { ...of.veil[veil], on: 'head' } : null, follow: face, again(){ if (tail) tail.again(); },
    step: tail && ((dt, road, turned) => { const e = J.tail0.matrixWorld.elements; windAt(e[12], e[13], e[14], air); air[2] -= road; if (turned) air[0] = -air[0]; tail.step(dt, air, turned); }) };
}

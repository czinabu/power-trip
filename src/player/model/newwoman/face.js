// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HER FACE MOVES AS THE HERO'S DOES (head.js). The game works out what his face does, joint by joint (../life.js, ../face.js, anim/acting.js), and hers are put
// where his are by her own measures: a smile goes further out and less far up, her lids lie over more of her eyes, a round mouth stays small. And the folds
// it draws on her face come and go with it, read off the same joints.

import { MUSCLES } from '../face.js';

/* how much of each of his moves she takes: [x, y, z] of the way a joint goes, and where there are two numbers, the way out, up or forward, and the way back. turn: of a brow's; jaw: of the jaw's;
   wide: of a lid thrown open; tight: how shut she shuts it; follow: how far a lid goes along as she looks up or down; rest: how far it lies over the top of the iris at ease; oh: how far the corners of a round mouth go down with the jaw (his units) */
const TUNE = { cor: [[2.3, 1], [0.62, 0.60], [1, 2.6]], chk: [1, 1.15, 1.6], lipU: [1, [1.35, 1], 1], lipD: [1, 1, 1], brow: [1, 0.9, 1], low: 1, turn: 0.8, jaw: 1, wide: 0.55, tight: 1, follow: 0.55, rest: 0.09, oh: 0.006 };
const of = (v, t, s = 1) => Array.isArray(t) ? t[v * s >= 0 ? 0 : 1] : t, cap = v => v < 0 ? 0 : v > 1 ? 1 : v;

/* U: the hero's face (jedi.js faceJoints); J: her joints, by name; size: one of his units in hers; shut: how far a lid turns to shut; folds: how much of a smile's fold, a frown's and raised brows' shows (a vector: look.js). Returns what lays his face on hers */
export function makeFace(U, J, { size, shut }, folds){
  const M = U.muscles, B = U.faceJoints, home = Object.fromEntries(Object.entries(J).map(([n, g]) => [n, g.position.clone()])), names = Object.keys(MUSCLES).filter(n => Array.isArray(TUNE[n.slice(0, 3)] || TUNE[n]));
  const go = (n, x, y, z, t) => { const h = home[n]; J[n].position.set(h.x + x * size * of(x, t[0], Math.sign(h.x) || 1), h.y + y * size * of(y, t[1]), h.z + z * size * of(z, t[2])); };
  return () => {
    for (const n of names){ const { position: p, userData: { rest: r } } = M[n]; go(n, p.x - r.x, p.y - r.y, p.z - r.z, TUNE[n.slice(0, 3)] || TUNE[n]); }
    J.jaw.rotation.x = B.jaw.rotation.x * TUNE.jaw;
    let smile = 0, raised = 0;
    for (const s of ['L', 'R']){
      // (a round mouth is as round above as below)
      const c = M['cor' + s], r = c.userData.rest, inwards = Math.max(0, (Math.abs(r.x) - Math.abs(c.position.x)) / 0.0115); J['cor' + s].position.y -= TUNE.oh * size * Math.min(1, inwards) * cap(B.jaw.rotation.x / 0.13); smile += (c.position.y - r.y) / 2;
      const b = B['brow' + s], at = b.userData.rest; go('brow' + s, b.position.x - (at.x ?? b.position.x), b.position.y - at.y, 0, TUNE.brow); J['brow' + s].rotation.z = (b.rotation.z - at.z) * TUNE.turn; raised += (b.position.y - at.y) / 2;
      const e = M['eye' + s].rotation; J['low' + s].rotation.x = M['low' + s].rotation.x * TUNE.low; J['eye' + s].rotation.copy(e);
      // (the lid: from open to shut as his; and it goes along when she looks up or down)
      const l = B['lid' + s], [open, closed] = l.userData.roll, k = (l.rotation.x - open) / (closed - open), lies = e.x * TUNE.follow * (1 - cap(k));
      J['lid' + s].rotation.x = (k > 0 ? lies * (1 - k) + shut * k * TUNE.tight : k * (closed - open) * TUNE.wide + lies) + shut * TUNE.rest * (k >= 0 ? 1 - Math.min(1, k) : Math.max(0, 1 + k * 5));
    }
    const R = B.browR, r = R.userData.rest, knit = Math.abs(R.position.x - (r.x ?? R.position.x));
    folds.set(cap(smile / 0.0115), cap(knit / 0.0045 * 0.75 + Math.max(0, r.side * R.rotation.z) * 0.9 - raised / 0.02), cap(raised / 0.0105));
  };
}

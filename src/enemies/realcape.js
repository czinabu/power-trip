// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// REAL CLOTH FOR THE BOSSES: their capes, kama and war-skirts are the heroes' cloth (player/model/cloth.js), blown by
// the same air (fx/wind.js), where every other foe's cape is three sprung bands (enemies/upper.js capeSwing). There is one
// boss up at a time, close to the lens; a crowd of these would cost a third of a millisecond each.
//
// A design asks for it with k.realCape (enemies/mesh.js buildEnemyMesh, boss/mesh.js); its cape() then leaves the
// sheet's outline here instead of building bands. The bake is shared, the cloth is not: attachCapes hangs a fresh one on
// each figure. Anything sewn on (the Magistrate's trophies) rides a bone that follows its patch of the cloth.

import * as THREE from 'three';
import { makeStyle } from '../player/model/styles.js';
import { makeCloth, stepCloth, settleCloth } from '../player/model/cloth.js';

// who wears one, by model or by look (data/saber-cast.js)
const MODELS = new Set(['commander', 'magistrate']), LOOKS = new Set(['DARTH VEXIS', 'DARTH KHAREL']);
export const wearsRealCape = (model, look) => MODELS.has(model) || LOOKS.has(look);

// how much of a boss's own motion his cloth feels (player/model/cloth.js carryAlong): enough to stream and swing, not to crack
const STEADY = { speed: 8, accel: 45, turn: 4, spin: 30 };

let _S = null;
/* one surface for every boss's cape, its colours painted per vertex (so one shader program, warmed up with the rest:
   engine/prewarm.js) */
const surface = () => (_S || (_S = makeStyle('ink'))).mat('npc:cloth', { c: 0xffffff, r: 0.95, side: THREE.DoubleSide, paint: 1 });

// the hem's height at x, along the outline's lower edge ([[x, y]…] left to right)
function hemAt(hem, x){
  for (let i = 1; i < hem.length; i++) if (x <= hem[i][0]){
    const [ax, ay] = hem[i - 1], [bx, by] = hem[i];
    return ay + (by - ay) * Math.max(0, Math.min(1, (x - ax) / Math.max(1e-6, bx - ax)));
  }
  return hem[hem.length - 1][1];
}

/* sheets: what the design's cape() calls left. u: the figure's userData (its bones by name). root: its vis */
export function attachCapes(u, root, sheets){
  root.updateMatrixWorld(true);
  const cloth = [], pins = [];
  for (const S of sheets){
    // the outline runs top left, top right, then the edge back from right to left. A side point above the hem (the
    // swell of a wide cloak) is left out: the cloth's own flare makes it
    const [tl, tr, ...low] = S.outline, edge = low.reverse(), deep = Math.min(...edge.map(p => p[1]));
    const hem = edge.filter((p, i) => !((i === 0 || i === edge.length - 1) && p[1] > deep * 0.6 && edge.length > 6));
    const x0 = hem[0][0], x1 = hem[hem.length - 1][0], wide = x1 - x0, len = -deep;
    const W = Math.max(7, Math.min(17, Math.round(wide / 0.065) + 1)), H = Math.max(7, Math.min(12, Math.round(len / 0.125) + 1));
    const pleats = Math.max(2, Math.round((tr[0] - tl[0]) / 0.13));
    const fold = (x, v) => Math.abs(Math.sin((x + 1) / 2 * Math.PI * pleats + 0.35 * Math.sin(v * 2.2 + x * 2)));
    // (a trimmed hem: its last two rows a narrow band, and the row above close on it, so the colour changes at a line)
    const down = v => { const r = Math.round(v * (H - 1)); return !S.trim ? v : r === H - 1 ? 1 : r === H - 2 ? 0.89 : r / (H - 3) * 0.87; };
    const joint = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
    const base = u.thighL.parent, legs = ['L', 'R'].flatMap(n => [[u['thigh' + n], u['shin' + n], 0.12], [u['shin' + n], u['foot' + n], 0.1]]);
    const capsules = [...legs, [u.thighL, u.thighR, 0.15], [u.chest, u.head, 0.17],
      [joint(u[S.bone], tl[0] * 0.7, -0.17, 0.12), joint(u[S.bone], tr[0] * 0.7, -0.17, 0.12), 0.17]];   // (what it hangs over: the shoulders' plates, or the belt's pouches)
    if (S.skirted) capsules.push([joint(base, 0, 0.95, -0.02), joint(base, 0, 0.3, -0.02), S.skirted],   // a robe's stiff skirts on the hips,
      [joint(u[S.bone], 0, -0.85, 0.2), joint(u[S.bone], 0, -1.7, 0.21), S.skirted],   // the tabard that leans with the chest,
      [joint(u[S.bone], -0.16, -0.85, 0.18), joint(u[S.bone], 0.16, -0.85, 0.18), 0.19]);   // and its belt
    if (u.gearB) capsules.push([joint(u.gearB, 0, -0.02, -0.02), joint(u.gearB, 0, -0.17, -0.02), 0.07]);   // the canteen at the back of a soldier's belt
    const C = makeCloth({ anchor: u[S.bone], W, Hn: H, thick: S.depth, capsules, root, slack: 0.3, loose: 1, pull: 0.006, sparse: true, steady: STEADY,
      rest: (x, v) => {
        const t = (x + 1) / 2, d = down(v), hx = x0 + wide * t;
        return [(tl[0] + (tr[0] - tl[0]) * t) * (1 - d) + hx * d, hemAt(hem, hx) * d, -(0.008 + 0.05 * d) * fold(x, d)];
      },
      material: surface(), outlineMaterial: _S.outline() });
    // painted: light on the folds' backs, shade in their valleys and up under the collar, the trim along the hem
    const n = W * H, col = new Float32Array(n * 2 * 3);
    for (let i = 0; i < n * 2; i++){
      const r = Math.floor(i % n / W), v = down(r / (H - 1)), k = (0.62 + 0.5 * fold((i % n % W) / (W - 1) * 2 - 1, v)) * (0.75 + 0.25 * Math.min(1, v * 4));
      const c = S.trim && r >= H - 2 ? S.trim : S.color, g = c === S.trim ? 1 : k;
      col[i*3] = c.r * g; col[i*3+1] = c.g * g; col[i*3+2] = c.b * g;
    }
    C.mesh.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
    cloth.push(C);
    for (const p of S.pins){
      // the patch it is sewn to: the row by its depth, the column by where that row runs
      let best = 0, bd = 1e9;
      for (let i = W; i < n - W; i++){ const q = C.local[i], d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd && i % W && i % W < W - 1){ bd = d; best = i; } }
      pins.push({ C, i: best, bone: u[p.bone] });
    }
  }
  u.capes = { cloth, vis: root, pins, live: false };
}
/* the cloth's own geometry goes when the figure leaves the scene (everything else it wears is the bake's, shared) */
export function freeCapes(g){ g.addEventListener('removed', () => { for (const C of g.userData.capes.cloth) C.mesh.geometry.dispose(); }); }

const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4(), _i = new THREE.Matrix4(), _s = new THREE.Vector3();
export function stepCapes(u, dt, floor){
  const K = u.capes;
  if (!K.live){ settleCloth(K, 0.4); K.live = true; }   // (hung before it is first seen, not dropping into place)
  else stepCloth(K, dt, floor);
  for (const { C, i, bone } of K.pins){
    const P = C.pos, at = (j, v) => v.set(P[j*3], P[j*3+1], P[j*3+2]);
    at(i + 1, _x).sub(at(i - 1, _s)).normalize();
    at(i - C.W, _y).sub(at(i + C.W, _s)); _z.crossVectors(_x, _y).normalize(); _y.crossVectors(_z, _x);
    _m.makeBasis(_x, _y, _z).setPosition(at(i, _s));
    _m.premultiply(_i.copy(bone.parent.matrixWorld).invert()).decompose(bone.position, bone.quaternion, _s);
  }
}

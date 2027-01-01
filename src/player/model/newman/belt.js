// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HILTS ON HIS BELT (man.js). The game clips a hilt to a socket at the hero's hip (rig.js sockets.belt, player/holster.js STOW). The new man's skirt
// is real cloth and stands further out there, so his hilt hangs by its clip under the belt and lies on whatever is beneath it, skirt or thigh: it leans
// out as far as those push it, and falls back with a little weight. Jar'Kai's second hilt hangs on the same socket, at the other hip: it does the same.

import * as THREE from 'three';
import { BELT } from './hilt.js';

/* skins: [points (rig units, as he was modelled), joints, weights, how much a weight counts] of what may lie under a hilt; the points may be a function, for cloth that moves. robe: the same of a robe worn over it, or none; build: his, if it isn't the one he was modelled in (build.js) */
export function makeBelt(rig, R, skins, robe, build){
  const at = R.sockets.belt, home = at.position.clone(), rest = []; rig.joints.forEach((j, i) => { rest[i] = new THREE.Vector3(...j.t); if (j.p >= 0) rest[i].add(rest[j.p]); });
  const H = rest[0], cx = BELT.clip[0] * (build ? build.wide : 1), [, cy, cz] = BELT.clip, maps = build ? build.maps : [], sides = ['L', 'R'].map(s => ({ s, m: s === 'L' ? 1 : -1, lean: 0, deep: 0, on: 0, under: [], place: new THREE.Matrix4() }));
  // what could come under a hilt, a point every couple of centimetres
  for (const S of sides) for (const [P, J, W, one] of skins){
    const p = typeof P === 'function' ? P() : P, seen = new Set(), list = [];
    for (let i = 0; i < p.length / 3; i++){ const o = p[i*3] * S.m, y = p[i*3+1] - H.y, z = p[i*3+2] - H.z; if (o < 0.1 || y > cy - 0.05 || y < cy - 0.52 || z < -0.14 || z > 0.3) continue; const k = Math.round(y / 0.024) * 1000 + Math.round(z / 0.024); if (!seen.has(k)){ seen.add(k); list.push(i); } }
    S.under.push({ P, J, W, one, list });
  }
  // what of the robe could come over one: its body from the belt to below the knee, all round his side
  if (robe) for (const S of sides){
    const [P, J, W, one] = robe, p = P(), arm = rig.joints.map(j => /^(upperarm|forearm|hand)/.test(j.n)), seen = new Set(), list = [];
    for (let i = 0; i < p.length / 3; i++){ let held = 0; for (let k = i * 4; k < i * 4 + 4; k++) if (arm[J[k]]) held += W[k]; const y = p[i*3+1] - H.y; if (p[i*3] * S.m < 0 || y > cy + 0.1 || y < cy - 0.75 || held > one * 0.3) continue; const k = Math.round(y / 0.03) * 1000 + Math.round(Math.atan2(p[i*3] * S.m, p[i*3+2] - H.z) / 0.07); if (!seen.has(k)){ seen.add(k); list.push(i); } }
    S.over = { P, J, W, one, list };
  }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1);

  /* every point of `of` that lies beside a hilt at that side, as it is now: tell(how far below the clip, how far further out than it, half the hilt's thickness there). turns, places: his joints */
  function beside(S, { P, J, W, one, list }, turns, places, off, tell){
    const p = typeof P === 'function' ? P() : P; _q.copy(turns[0]).invert();
    for (const i of list){
      _b.set(0, 0, 0); for (let k = i * 4; k < i * 4 + 4; k++){ const w = W[k] / one; if (w > 0){ const j = J[k]; _a.set(p[i*3], p[i*3+1], p[i*3+2]); if (maps[j]) _a.applyMatrix4(maps[j]); _b.addScaledVector(_a.sub(rest[j]).applyQuaternion(turns[j]).add(places[j]), w); } }
      _b.sub(places[0]).applyQuaternion(_q).add(off); const down = cy - _b.y; if (down < 0.07 || down > BELT.long + 0.04) continue;
      const thick = BELT.thick[down > BELT.end ? 1 : 0]; if (Math.abs(_b.z - cz - down * BELT.ahead) <= thick) tell(down, _b.x * S.m - cx, thick);
    }
  }
  /* how far out what lies under a hilt pushes it, and how far out the robe over it lets it */
  function pushed(S, ...now){
    let most = 0; for (const of of S.under) beside(S, of, ...now, (down, out, thick) => { most = Math.max(most, Math.atan2(out, down) + Math.asin(Math.min(thick / Math.hypot(out, down), 1)) - BELT.leans); }); return Math.min(most, BELT.most);
  }
  function covered(S, ...now){
    let most = BELT.most, deep = 0; const in_ = BELT.leans + BELT.least;
    if (S.over) beside(S, S.over, ...now, (down, out, thick) => { most = Math.min(most, Math.atan2(out, down) - Math.asin(Math.min((thick + BELT.under) / Math.hypot(out, down), 1)) - BELT.leans); deep = Math.max(deep, down * Math.tan(in_) + (thick + BELT.under) / Math.cos(in_) - out); });
    S.deep = most < BELT.least ? Math.min(deep, BELT.deep) : 0; return Math.max(most, BELT.least);
  }

  /* where a socket at that side goes: out to his new clip, then turned about it (the hero's hips are mirrored: his left is at -x) */
  function put(S, position, quaternion){
    const x = -S.m; quaternion.setFromAxisAngle(_z, x * S.lean); _a.set(cx * x, cy, cz);
    position.copy(home); position.x += (cx - BELT.was[S.s] - S.deep) * x; position.sub(_a).applyQuaternion(quaternion).add(_a);
  }
  const _p = new THREE.Vector3(), _t = new THREE.Quaternion();
  /* dt on. turns, places: his joints in his own frame (man.js) */
  function hang(dt, turns, places){
    const off = _p.set(-R.hips.position.x, R.hips.position.y, R.hips.position.z).sub(places[0]).applyQuaternion(_t.copy(turns[0]).invert()).negate().clone(); let second = false;
    for (const c of at.children) if (c.position.x > 0.2) second = true;
    for (const S of sides){
      const here = at.children.length > 0 && (S.s === 'L' || second); S.on = Math.min(1, Math.max(0, S.on + (here ? dt : -dt) / BELT.swells));
      if (!here){ S.lean = 0; continue; }
      const to = pushed(S, turns, places, off); S.lean = Math.min(S.lean + (to - S.lean) * (dt > 0 ? 1 - Math.exp(-dt / (to > S.lean ? BELT.out : BELT.back)) : 1), covered(S, turns, places, off));      // (better a little into his skirt, where nobody sees it, than out through the robe)
    }
    put(sides[0], at.position, at.quaternion); put(sides[1], _p, _t); sides[1].place.compose(_p, _t, one);
  }
  // the second hilt hangs on the same socket, at his other hip
  const world = new THREE.Matrix4(), plain = THREE.Object3D.prototype.updateMatrixWorld;
  at.updateMatrixWorld = function(force){
    if (!this.children.some(c => c.position.x > 0.2)) return plain.call(this, force);
    if (this.matrixAutoUpdate) this.updateMatrix(); this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); this.matrixWorldNeedsUpdate = false;
    const own = this.matrixWorld; world.multiplyMatrices(this.parent.matrixWorld, sides[1].place); for (const c of this.children){ this.matrixWorld = c.position.x > 0.2 ? world : own; c.updateMatrixWorld(true); } this.matrixWorld = own;
  };
  return { hang, sides, get worn(){ return sides.map(S => S.on); } };
}

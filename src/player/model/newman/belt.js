// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HILTS ON HIS BELT (man.js). The game clips a hilt to a socket at the hero's hip (rig.js sockets.belt, player/holster.js STOW). The new man's skirt
// is real cloth and stands further out there, so his hilt hangs by its clip under the belt and lies on whatever is beneath it, skirt or thigh: it leans
// out as far as those push it, and falls back with a little weight. Jar'Kai's second hilt hangs on the same socket, at the other hip: it does the same.

import * as THREE from 'three';

/* from the hips, in rig units, out to his side, up, ahead */
export const BELT = {
  clip: [0.262, 0.12, 0.035],       // the middle of a hilt where it hangs from the belt
  was: { L: 0.172, R: 0.222 },      // how far out the game's own spot has it there, at each hip
  leans: 0.21, ahead: 0.23,         // how it hangs by itself: out (radians), and how much further ahead for each unit down
  thick: [0.042, 0.06], end: 0.3,   // half its thickness and a little air: the grip, and the end from so far down
  most: 0.85, out: 0.025, back: 0.11,   // leaning out by so much more at most; how quickly it is pushed out, and falls back (seconds)
};

/* skin: [points (rig units, as he was modelled), joints, weights, how much a weight counts] of what may lie under a hilt; the points may be a function, for cloth that moves */
export function makeBelt(rig, R, skins){
  const at = R.sockets.belt, home = at.position.clone(), rest = []; rig.joints.forEach((j, i) => { rest[i] = new THREE.Vector3(...j.t); if (j.p >= 0) rest[i].add(rest[j.p]); });
  const H = rest[0], [cx, cy, cz] = BELT.clip, sides = ['L', 'R'].map(s => ({ s, m: s === 'L' ? 1 : -1, lean: 0, under: [], place: new THREE.Matrix4() }));
  // what could come under a hilt, a point every couple of centimetres
  for (const S of sides) for (const [P, J, W, one] of skins){
    const p = typeof P === 'function' ? P() : P, seen = new Set(), list = [];
    for (let i = 0; i < p.length / 3; i++){ const o = p[i*3] * S.m, y = p[i*3+1] - H.y, z = p[i*3+2] - H.z; if (o < 0.1 || y > cy - 0.05 || y < cy - 0.52 || z < -0.14 || z > 0.3) continue; const k = Math.round(y / 0.024) * 1000 + Math.round(z / 0.024); if (!seen.has(k)){ seen.add(k); list.push(i); } }
    S.under.push({ P, J, W, one, list });
  }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _q = new THREE.Quaternion(), _z = new THREE.Vector3(0, 0, 1), one = new THREE.Vector3(1, 1, 1);

  /* how far out what lies under it pushes a hilt that hangs at that side. turns, places: his joints */
  function pushed(S, turns, places, off){
    let most = 0; _q.copy(turns[0]).invert();
    for (const { P, J, W, one, list } of S.under){
      const p = typeof P === 'function' ? P() : P;
      for (const i of list){
        _b.set(0, 0, 0); for (let k = i * 4; k < i * 4 + 4; k++){ const w = W[k] / one; if (w > 0){ const j = J[k]; _b.addScaledVector(_a.set(p[i*3] - rest[j].x, p[i*3+1] - rest[j].y, p[i*3+2] - rest[j].z).applyQuaternion(turns[j]).add(places[j]), w); } }
        _b.sub(places[0]).applyQuaternion(_q).add(off); const down = cy - _b.y, out = _b.x * S.m - cx; if (down < 0.07 || down > 0.47) continue;
        const thick = BELT.thick[down > BELT.end ? 1 : 0]; if (Math.abs(_b.z - cz - down * BELT.ahead) > thick) continue;
        const far = Math.hypot(out, down), a = Math.atan2(out, down) + Math.asin(Math.min(thick / far, 1)) - BELT.leans; if (a > most) most = a;
      }
    }
    return Math.min(most, BELT.most);
  }

  /* where a socket at that side goes: out to his new clip, then turned about it (the hero's hips are mirrored: his left is at -x) */
  function put(S, position, quaternion){
    const x = -S.m; quaternion.setFromAxisAngle(_z, x * S.lean); _a.set(cx * x, cy, cz);
    position.copy(home); position.x += (cx - BELT.was[S.s]) * x; position.sub(_a).applyQuaternion(quaternion).add(_a);
  }
  const _p = new THREE.Vector3(), _t = new THREE.Quaternion();
  /* dt on. turns, places: his joints in his own frame (man.js) */
  function hang(dt, turns, places){
    const off = _p.set(-R.hips.position.x, R.hips.position.y, R.hips.position.z).sub(places[0]).applyQuaternion(_t.copy(turns[0]).invert()).negate().clone(); let second = false;
    for (const c of at.children) if (c.position.x > 0.2) second = true;
    for (const S of sides){
      if (!at.children.length || (S.s === 'R' && !second)){ S.lean = 0; continue; }
      const to = pushed(S, turns, places, off); S.lean += (to - S.lean) * (dt > 0 ? 1 - Math.exp(-dt / (to > S.lean ? BELT.out : BELT.back)) : 1);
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
  return { hang, sides };
}

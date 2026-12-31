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
  long: 0.47, aside: 0.055, swells: 0.2,   // how far down it reaches; under a robe: how far beside it the cloth comes back down to him, and how long it takes to lift and settle as a hilt comes and goes (seconds)
  under: 0.012, least: -0.5,        // under a robe that lies closer than that (a stride, the wind): how far beneath it a hilt stays, and leaning in by so much at most,
  deep: 0.2,                        // and after that how far it may be pressed in to him
};

/* a robe lies over the hilts on his belt: for each side, which places of his outside it feels them at and by how much further out it lies there. kit: the robe's (clothes.js); metres, z up, facing -y */
export function underHilt(kit){
  const { Lat: at, Lsp: P, Lst: T, Lreg: patch, Ljb: joints } = kit.at, k = 1 / kit.nums.L.to[0], N = new Float32Array(P.length), [cx, cy, cz] = BELT.clip, u = [0, 0, 0], v = [0, 0, 0];
  for (let t = 0; t < T.length; t += 3){
    const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3; for (let i = 0; i < 3; i++){ u[i] = P[b + i] - P[a + i]; v[i] = P[c + i] - P[a + i]; }
    for (let i = 0; i < 3; i++){ const n = u[(i + 1) % 3] * v[(i + 2) % 3] - u[(i + 2) % 3] * v[(i + 1) % 3]; N[a + i] += n; N[b + i] += n; N[c + i] += n; }
  }
  return [1, -1].map(side => {
    const which = [], more = [];
    for (let i = 0; i < patch.length; i++){
      if (patch[i] === 1 || patch[i] === 2 || patch[i] === 5) continue;      // (his arms and his head)
      const p = at[i] * 3, l = Math.hypot(N[p], N[p + 1], N[p + 2]) || 1; let most = 0;
      for (let down = 0; down <= BELT.long; down += 0.03){
        const x = joints[0] + side * k * (cx + down * Math.tan(BELT.leans)) - P[p], y = joints[1] - k * (cz + down * BELT.ahead) - P[p + 1], z = joints[2] + k * (cy - down) - P[p + 2], r = k * BELT.thick[down > BELT.end ? 1 : 0];
        const out = (x * N[p] + y * N[p + 1] + z * N[p + 2]) / l, aside = Math.sqrt(Math.max(x * x + y * y + z * z - out * out, 0)), w = 1 - Math.min(Math.max((aside - r) / BELT.aside, 0), 1); if (out < -r || out > 0.2) continue;
        most = Math.max(most, (out + Math.sqrt(Math.max(r * r - Math.min(aside, r) ** 2, 0))) * w * w);
      }
      if (most > 0.002){ which.push(i); more.push(most); }
    }
    return [new Int32Array(which), new Float32Array(more)];
  });
}

/* skins: [points (rig units, as he was modelled), joints, weights, how much a weight counts] of what may lie under a hilt; the points may be a function, for cloth that moves. robe: the same of a robe worn over it, or none */
export function makeBelt(rig, R, skins, robe){
  const at = R.sockets.belt, home = at.position.clone(), rest = []; rig.joints.forEach((j, i) => { rest[i] = new THREE.Vector3(...j.t); if (j.p >= 0) rest[i].add(rest[j.p]); });
  const H = rest[0], [cx, cy, cz] = BELT.clip, sides = ['L', 'R'].map(s => ({ s, m: s === 'L' ? 1 : -1, lean: 0, deep: 0, on: 0, under: [], place: new THREE.Matrix4() }));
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
      _b.set(0, 0, 0); for (let k = i * 4; k < i * 4 + 4; k++){ const w = W[k] / one; if (w > 0){ const j = J[k]; _b.addScaledVector(_a.set(p[i*3] - rest[j].x, p[i*3+1] - rest[j].y, p[i*3+2] - rest[j].z).applyQuaternion(turns[j]).add(places[j]), w); } }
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

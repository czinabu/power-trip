// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE RISE: beaten down onto his hands, and up again (the keys: data/rise.js). player.rise = { t, k } asks for it: t is where on
   the performance he is, k how much of the pose is his (the scene eases it in and out: game/rise.js), and shake, puff how hard he
   trembles with it and how hard he breathes. Laid over whatever the body was doing, like the kneel. His feet and hands are put
   where the keys say in his own space, so a hand on the snow stays on it however his back moves. */

import * as THREE from 'three';
import { player } from '../../state.js';
import { DIM } from '../model/rig.js';
import { RISE_KEYS } from '../../data/rise.js';
import { solveLeg } from './gait.js';
import { solveArm } from './ik.js';
import { curve, at } from './curves.js';

const CH = ['hip', 'hr', 'to', 'ch', 'he', 'fl', 'fr', 'hl', 'ha', 'wl', 'wr'], T = RISE_KEYS.map(k => k.t);
const C = Object.fromEntries(CH.map(c => [c, RISE_KEYS[0][c].map((_, i) => curve(T, RISE_KEYS.map(k => k[c][i])))]));
const val = (c, t) => C[c].map(q => at(q, t));
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _pole = new THREE.Vector3(), _s = new THREE.Quaternion(), _w = new THREE.Quaternion();
const turn = (J, r, k) => J.quaternion.slerp(_q.setFromEuler(_e.set(r[0], r[1], r[2], J.rotation.order)), k);

export function risePose(vis, R){
  const Q = player.rise; if (!Q || !(Q.k > 0)) return;
  const k = Math.min(1, Q.k), t = Q.t, c = performance.now() / 1000, sh = (Q.shake || 0) * 0.012, b = Math.sin(c * (Q.pace || 3.4)) * (Q.puff || 0);
  const j = (n) => (Math.sin(c * 47 + n * 2.1) + Math.sin(c * 71 + n * 5.3)) * 0.5 * sh;
  const h = val('hip', t); vis.quaternion.slerp(_q.identity(), k);
  R.hips.position.lerp(_p.set(h[0] + j(1) * 0.4, h[1] + b * 0.008, h[2]), k);
  turn(R.hips, val('hr', t), k); if (R.waist) R.waist.quaternion.slerp(_q.identity(), k);
  const to = val('to', t), ch = val('ch', t), he = val('he', t);
  to[0] -= b * 0.025; to[0] += j(2); ch[0] -= b * 0.05; ch[2] += j(3); he[0] += b * 0.04 + j(4); he[1] += j(5);
  turn(R.torso, to, k); turn(R.chest, ch, k); turn(R.head, he, k);
  vis.updateMatrixWorld(true);
  for (const [L, f] of [[R.legL, val('fl', t)], [R.legR, val('fr', t)]]){
    vis.localToWorld(_p.set(f[0], f[1], f[2])); R.hips.worldToLocal(_p).sub(L.hip.position);
    const s = solveLeg(_p.z, _p.y, _p.x, 0), flat = -(R.hips.rotation.x + s[0] + s[1]) + f[3];
    turn(L.hip, [s[0], 0, s[2]], k); turn(L.knee, [s[1], 0, 0], k); turn(L.ank, [flat, 0, -s[2]], k);
  }
  for (const [A, g, w, side] of [[R.armL, val('hl', t), val('wl', t), -1], [R.armR, val('ha', t), val('wr', t), 1]]){
    vis.localToWorld(_p.set(g[0] + j(6 + side) * 0.6, g[1] + (g[1] > 0.3 ? j(9 + side) : 0), g[2])); R.chest.worldToLocal(_p);
    _s.copy(A.sh.quaternion); _w.copy(A.el.quaternion);
    solveArm(A, _p, _pole.set(side * 0.75, -0.35, -0.55));
    A.sh.quaternion.copy(_s.slerp(A.sh.quaternion, k)); A.el.quaternion.copy(_w.slerp(A.el.quaternion, k)); turn(A.wr, w, k);
  }
}

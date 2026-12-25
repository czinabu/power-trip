// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A LINE THAT PULLS: a cord between two hands (game/snatch.js: the Mandalorian's, with a boy on the end of it). A row of
// points, each held to the next, so it hangs when it is slack, goes straight and hums when it is taut, and when it is cut
// each end falls the way a cut line does. Metres and seconds.
//
//   const L = rope({ n, r, color })   a cord of n pieces · L.lay(a, b) stretched between two points, at once
//   L.step(dt, a, b)                  its ends held at a and b (null: that end is loose). len: how much of it there is
//   L.cut(k)                          cut through at k of the way along: the far half is a rope of its own from then on
//   L.dispose()

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { toonUnique } from '../world/ink.js';
import { groundAt } from '../world/collision.js';

const GRAV = 13, DRAG = 0.985, PASSES = 9;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const v = () => new THREE.Vector3();

export function rope({ n = 22, r = 0.02, color = 0xd6dee6, points = null } = {}){
  const P = points || Array.from({ length: n + 1 }, v), Q = P.map(p => p.clone()); n = P.length - 1;
  const geo = new THREE.CylinderGeometry(r, r, 1, 6, 1, false), mat = toonUnique(color), mesh = new THREE.InstancedMesh(geo, mat, n);
  // its outline: the same cord a little fatter, inside out, in ink
  const rim = new THREE.InstancedMesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 1, 6, 1, false), new THREE.MeshBasicMaterial({ color: 0x140e0a, side: THREE.BackSide }), n);
  for (const m of [mesh, rim]){ m.frustumCulled = false; m.userData.noBake = true; m.castShadow = m === mesh; scene.add(m); }
  const L = { P, len: 1, hum: 0, t: 0, mesh, rim, far: null };
  const draw = () => {
    for (let i = 0; i < n; i++){
      _d.subVectors(P[i + 1], P[i]); const l = _d.length() || 1e-4; _q.setFromUnitVectors(UP, _d.multiplyScalar(1 / l));
      _c.addVectors(P[i], P[i + 1]).multiplyScalar(0.5); _m.compose(_c, _q, _s.set(1, l * 1.02, 1)); mesh.setMatrixAt(i, _m); rim.setMatrixAt(i, _m);
    }
    mesh.instanceMatrix.needsUpdate = rim.instanceMatrix.needsUpdate = true;
  };
  L.lay = (a, b) => { for (let i = 0; i <= n; i++){ P[i].lerpVectors(a, b, i / n); Q[i].copy(P[i]); } L.len = a.distanceTo(b); draw(); };
  L.step = (dt, a, b, len = L.len) => {
    if (L.far) L.far.step(dt, null, b);
    if (!(dt > 0)) return;
    dt = Math.min(dt, 1 / 30); L.len = len; L.t += dt;
    const end = L.far ? null : b, seg = L.len / n;
    if (a && end && a.distanceTo(end) >= L.len * 0.985){   // taut: a straight line, and it hums
      L.hum = Math.min(1, L.hum + dt * 6); _d.subVectors(end, a).normalize(); _s.crossVectors(_d, UP).normalize();
      for (let i = 0; i <= n; i++){ Q[i].copy(P[i]); P[i].lerpVectors(a, end, i / n).addScaledVector(_s, Math.sin(L.t * 71) * Math.sin(Math.PI * i / n) * 0.016 * L.hum); }
      draw(); return;
    }
    L.hum = 0;
    for (let i = 0; i <= n; i++){ const p = P[i], q = Q[i]; _d.subVectors(p, q).multiplyScalar(DRAG); q.copy(p); p.add(_d); p.y -= GRAV * dt * dt; }
    for (let k = 0; k < PASSES; k++){
      if (a) P[0].copy(a); if (end) P[n].copy(end);
      for (let i = 0; i < n; i++){
        _d.subVectors(P[i + 1], P[i]); const l = _d.length() || 1e-4; if (l <= seg && !(i === 0 && k === 0)) continue;   // (a cord pulls and never pushes)
        const w0 = i === 0 && a ? 0 : 1, w1 = i === n - 1 && end ? 0 : 1; if (!(w0 + w1)) continue;
        _d.multiplyScalar(Math.max(0, l - seg) / l / (w0 + w1)); P[i].addScaledVector(_d, w0); P[i + 1].addScaledVector(_d, -w1);
      }
    }
    for (let i = 0; i <= n; i++){ const f = groundAt(P[i].x, P[i].z, P[i].y + 0.4) + r; if (P[i].y < f){ P[i].y = f; Q[i].lerp(P[i], 0.6); } }
    draw();
  };
  // the far half goes off as a rope of its own. kick: how hard each end springs back from the cut
  L.cut = (k, kick = 0.22) => {
    if (L.far) return L.far;
    const at = Math.max(2, Math.min(n - 2, Math.round(n * k))), tail = P.slice(at).map(p => p.clone());
    L.far = rope({ r, color, points: tail }); L.far.len = L.len * (n - at) / n;
    // this half: its points spread over what is left of it
    const all = P.map(p => p.clone()); L.len *= at / n;
    for (let i = 0; i <= n; i++){ const f = i / n * at, j = Math.min(n - 1, Math.floor(f)); P[i].lerpVectors(all[j], all[j + 1], f - j); Q[i].copy(P[i]); }
    _d.subVectors(P[0], P[n]).normalize(); for (let i = 0; i <= n; i++) Q[i].addScaledVector(_d, -kick * i / n).y -= 0.05 * i / n;
    L.far.spring(_d.negate(), kick); draw(); return L.far;
  };
  L.spring = (dir, kick) => { for (let i = 0; i <= n; i++) Q[i].addScaledVector(dir, -kick * (1 - i / n)); };
  L.dispose = () => { if (L.far) L.far.dispose(); for (const m of [mesh, rim]){ scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } };
  return L;
}

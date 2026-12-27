// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BANK OF SMOKE somebody can walk out of (game/last-ship.js): soft sheets of it hanging in a box, drifting, thicker the further
// into it you look. It is for a scene: put up when that starts and taken down when it ends.
//
//   makeHaze({ x, y, z, w, h, d, n, color, op, drift }) → { group, step(dt, camera), thin(k), dispose() }

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';

let tex = null;
export function cloud(){
  if (tex) return tex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++){ const a = r() * 6.28, d = r() * r() * 40, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d * 0.8, q = 10 + r() * (26 - d * 0.32), f = g.createRadialGradient(x, y, 0, x, y, q); f.addColorStop(0, 'rgba(255,255,255,.16)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 128, 128); }
  tex = new THREE.CanvasTexture(c); return tex;
}
export function makeHaze(o){
  const group = new THREE.Group(), geo = new THREE.PlaneGeometry(1, 1), list = []; let k = 1;
  for (let i = 0; i < (o.n || 16); i++){
    const u = (i + 0.5) / (o.n || 16), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: cloud(), color: o.color ?? 0x3a2a2c, transparent: true, depthWrite: false, opacity: 0, fog: false }));
    if (o.tint != null && i % 3 === 1) m.material.color.setHex(o.tint);
    const s = (o.h || 5) * (0.9 + Math.random() * 0.8), q = { m, x: (Math.random() - 0.5) * o.w, y: (o.h || 5) * (0.2 + Math.random() * 0.35), z: (u - 0.5) * o.d, s, v: (Math.random() - 0.5) * (o.drift ?? 0.6), r: Math.random() * 6, a: (o.op ?? 0.5) * (0.7 + Math.random() * 0.5), t: Math.random() * 6 };
    m.scale.set(s * 1.5, s, 1); m.renderOrder = 4; group.add(m); list.push(q);
  }
  group.position.set(o.x, o.y || 0, o.z); scene.add(group);
  return {
    group, thin(v){ k = v; },
    step(dt, camera){
      for (const q of list){ q.t += dt; q.x += q.v * dt; const e = o.w / 2; if (Math.abs(q.x) > e) q.x = -Math.sign(q.x) * e; q.m.position.set(q.x, q.y + Math.sin(q.t * 0.5) * 0.25, q.z); q.m.quaternion.copy(camera.quaternion); q.m.rotateZ(q.r + q.t * 0.05); const want = q.a * k * Math.min(1, (e - Math.abs(q.x)) / 1.5); q.m.material.opacity += (want - q.m.material.opacity) * Math.min(1, dt * 2.5); }
    },
    dispose(){ scene.remove(group); geo.dispose(); for (const q of list) q.m.material.dispose(); },
  };
}

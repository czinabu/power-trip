// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GRAVE KNIGHT's own plan (data/recuts.js; the world is the burned temple on Jedha by night): the temple's graveyard.

import * as THREE from 'three';
import { shared, solids } from '../../../state.js';
import { spot } from '../../spots.js';
import { roundBlock, turned } from '../../shapes.js';
import { CUT_SPOTS } from '../../../data/recuts.js';
import { recutKit, mat, glow, picture } from './kit.js';

/* THE KNIGHTS' GRAVES (half-size 30). Not the temple: the ground behind it, where it buried its dead.
     · the ROWS: tombs either side of a processional way, waist-high with a tall stone at the head of some, so you are
       always behind something and never see all of it at once;
     · three CRYPTS with a seal on each door: west, east and north. The violet cracks run from each to the ring;
     · the RING: ten broken pillars round a floor of old tiles, with nothing on it. That is where it meets you. */
export function buildKnightsGraves(L){
  const pal = L.pal || {}, S = CUT_SPOTS.knight, [rx, rz] = S.ring;
  const stone = mat(pal.stone ?? 0x5a5464, 0.95), stoneD = mat(pal.stoneD ?? 0x3a3644, 0.97), char = mat(0x221e2a, 1), bronze = mat(0x7c7690, 0.8), bark = mat(0x2a2430, 1);
  const violet = pal.gate ?? 0x9a6aff, seal = glow(pal.seal ?? 0xff3a2a), candle = glow(0xffb060), cold = glow(violet);
  const { K, R, H } = recutKit(L, 211);
  shared.anchors = {};
  const dress = (m, hx, h, hz, o) => { const y = m.geometry.parameters.height; m.geometry.dispose(); m.geometry = roundBlock(hx, h, hz, { r: 0.14, batter: 0.05, lip: 0.08, seg: 2, ...o }).translate(0, -y / 2, 0); return m; };
  const block = (x, z, hx, hz, h, m) => dress(K.box(x, z, hx, hz, h, m), hx, h, hz);

  // ---- the RING ----
  for (let i = 0; i < 10; i++){
    const a = (i + 0.5) / 10 * Math.PI * 2, x = rx + Math.cos(a) * S.ringR, z = rz + Math.sin(a) * S.ringR, h = [6.4, 3.2, 7.2, 5.2, 2.4][(i * 3) % 5];
    const c = K.column(x, z, 0.7, h, stone, { seg: 10, taper: 1 }); c.geometry.dispose();
    c.geometry = turned([[1.0, -h / 2], [1.0, -h / 2 + 0.35], [0.74, -h / 2 + 0.6], [0.66, h / 2 - 0.3], [0.7, h / 2 - 0.1], [0.45, h / 2], [0, h / 2 - 0.15]], 12);
    if (i % 3 === 0){ picture(K.deco(new THREE.ConeGeometry(0.12, 0.4, 6), candle, x - Math.cos(a) * 0.95, 1.7, z - Math.sin(a) * 0.95)); spot('fire', x, 1.6, z, 0.5); }
  }

  // ---- the CRYPTS: a stone house with a barred door, a seal burning on it ----
  const crypt = (x, z, dz) => {
    block(x, z, 2.9, 2.2, 3.2, stoneD); const Y = 3.2;
    K.deco(new THREE.CylinderGeometry(0.02, 3.5, 1.7, 4, 1), stone, x, Y + 0.85, z, 0, Math.PI / 4, 0).scale.set(1.15, 1, 0.86); solids.push({ x, z, hx: 2.2, hz: 1.6, h: Y + 0.7, box: true }, { x, z, hx: 1, hz: 0.8, h: Y + 1.3, box: true });
    for (const s of [-1, 1]){ K.column(x + s * 2.2, z + dz * 2.55, 0.32, 3.1, stone, { wallKick: false, seg: 8, taper: 0.9 }); picture(K.deco(new THREE.ConeGeometry(0.1, 0.36, 6), candle, x + s * 3.3, 0.5, z + dz * 2.4)); }
    picture(K.deco(new THREE.BoxGeometry(1.9, 2.5, 0.1), char, x, 1.25, z + dz * 2.24)); picture(K.deco(new THREE.TorusGeometry(0.55, 0.07, 6, 24), seal, x, 1.7, z + dz * 2.32)); picture(K.deco(new THREE.OctahedronGeometry(0.2, 0), seal, x, 1.7, z + dz * 2.34));
    spot('gate', x, 1.6, z + dz * 2.6);
  };
  crypt(S.seals[0][0], S.seals[0][1] + 3.6, -1); crypt(S.seals[1][0], S.seals[1][1] - 3.6, 1); crypt(S.seals[2][0], S.seals[2][1] - 3.6, 1);
  // the cracks: from each crypt to the ring, and round it
  for (const [sx, sz] of S.seals){
    const l = Math.hypot(rx - sx, rz - sz), n = Math.round((l - 5) / 1.4); let x = sx, z = sz;
    for (let k = 1; k <= n; k++){ const t = k / n * (l - 5) / l, nx = sx + (rx - sx) * t + (R() - 0.5) * 1.1, nz = sz + (rz - sz) * t + (R() - 0.5) * 1.1; K.strip(x, z, nx, nz, 0.13 + R() * 0.1, violet, 0.6); x = nx; z = nz; }
  }
  { const m = picture(K.deco(new THREE.RingGeometry(4.6, 4.85, 48), glow(violet, { transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }), rx, 0.04, rz, -Math.PI / 2)); m.userData.noBake = true; m.receiveShadow = false; }

  // ---- the ROWS of tombs ----
  const tomb = (x, z, i) => {
    block(x, z, 1.05, 0.62 + 0.5, i % 4 === 1 ? 1.6 : 1.1, i % 3 ? stone : stoneD);
    if (i % 4 !== 1) K.deco(roundBlock(0.55, 0.3, 0.85, { r: 0.2, batter: 0.06, lip: 0.05, seg: 1 }), bronze, x, 1.08, z).userData.passThrough = true;   // the knight in relief on the lid
    if (i % 2 === 0) block(x, z + 1.35, 0.7, 0.2, 2.5 + (i % 3) * 0.4, stoneD);
    if (i % 5 === 0){ picture(K.deco(new THREE.ConeGeometry(0.09, 0.3, 6), candle, x + 1.3, 0.3, z - 0.8)); }
  };
  let i = 0;
  const clear = (x, z) => Math.hypot(x - rx, z - rz) > S.ringR + 3.2 && Math.abs(x) > 3.6 && S.seals.every(([a, b]) => Math.hypot(x - a, z - b) > 4.6)
    && [[S.seals[0], -1], [S.seals[1], 1], [S.seals[2], 1]].every(([[a, b], d]) => Math.abs(x - a) > 5.2 || Math.abs(z - (b - d * 3.6)) > 5);
  for (const z of [21, 15.5, 10, 4.5, -4, -10, -15.5, -21]) for (const x of [-26, -20.5, -15, -9.5, -5, 5, 9.5, 15, 20.5, 26]){
    const px = x + (R() - 0.5) * 0.9, pz = z + (R() - 0.5) * 0.7; i++;
    if (!clear(px, pz) || Math.hypot(px, pz) > 29 || R() < 0.14) continue;
    tomb(px, pz, i);
  }
  // burned trees, and the low wall round it all with its gate in the south
  for (const [x, z, h] of [[-12, 25.6, 7], [23.5, 13, 8], [-27, -14.5, 7.5], [10, -27, 8.5], [27, -20, 7]]){
    K.column(x, z, 0.38, h, bark, { seg: 7, taper: 0.4 });
    for (let k = 0; k < 5; k++){ const a = R() * 6.3, l = 1.6 + R() * 1.8; picture(K.deco(new THREE.CylinderGeometry(0.04, 0.13, l, 5), bark, x + Math.cos(a) * l * 0.4, h * (0.62 + k * 0.08), z + Math.sin(a) * l * 0.4, Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95)); }
    spot('tree', x, h * 0.6, z, 1);
  }
  for (let t = -H; t < H; t += 4) for (const [x, z, a] of [[t + 2, -H - 0.6, 1], [t + 2, H + 0.6, 1], [-H - 0.6, t + 2, 0], [H + 0.6, t + 2, 0]]){
    if (z > H && Math.abs(x) < 4) continue;
    K.deco(roundBlock(a ? 1.9 : 0.4, 2.1 + R() * 0.8, a ? 0.4 : 1.9, { r: 0.15, batter: 0.04, lip: 0.08, seg: 1 }), stoneD, x, 0, z);
  }
  for (const s of [-1, 1]) K.deco(turned([[0.9, 0], [0.8, 0.5], [0.7, 5.5], [1.0, 6], [0, 7]], 8), stone, s * 4.2, 0, H + 0.6);
}

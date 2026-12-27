// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PILGRIM GATE (the Jedi's first chapter: a temple courtyard whose level has `pilgrimGate`): the old way in from the city, across
// the far edge of the court from the temple's own doors. Two towers with an arch between, a barred timber gate, and in the foot
// of the east tower the way up to the bar: the gatehouse. Shut until somebody lifts the bar (game/steps.js).
//
//   buildPilgrimGate(K, m)     by world/arenas/temple.js, with its kit and its stone
//   swingGate(0 or 1)          shut, or thrown open · stepGate(dt): the leaves on their way · gateSpots(): where it all is

import * as THREE from 'three';
import { shared } from '../state.js';
import { spot } from './spots.js';
import { S } from '../audio/sfx.js';
import { burst } from '../fx/particles.js';

const W = 6.4, H = 6.6, TW = 4.2, TH = 10.5, D = 3.4;   // the way through, and a tower: m across, high, deep
const g = { on: null, open: 0, want: 0 };
export const gateSpots = () => g.on && { x: 0, z: g.on.z, door: { x: W / 2 + TW / 2, z: g.on.z + 0.6 }, w: W };
export const gateOpenness = () => g.on ? g.open : 0;
export function resetPilgrimGate(){ g.on = null; g.open = g.want = 0; }
export function buildPilgrimGate(K, m){
  const z = -(shared.arenaHalf + 0.9), F = z - D / 2, dark = new THREE.MeshStandardMaterial({ color: 0x14100d, roughness: 1 });
  const d = (geo, mat, x, y, zz, rx, ry, rz) => { const o = K.deco(geo, mat, x, y, zz, rx, ry, rz); o.castShadow = false; o.userData.passThrough = true; return o; };
  const live = (o) => { o.userData.noBake = true; return o; };
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffb060 }), wood = new THREE.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.85, metalness: 0.05 }), iron = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.55, metalness: 0.6 });
  // the wall either way from it, lower than the temple's: buttresses, a coping, and the towers
  const len = shared.arenaHalf + 6;
  for (const sx of [-1, 1]){
    const x0 = W / 2 + TW, x = sx * (x0 + len / 2);
    d(new THREE.BoxGeometry(len, 5.4, 1.8), m.stoneD, x, 2.7, F - 0.4); d(new THREE.BoxGeometry(len, 0.5, 2.3), m.stone, x, 5.6, F - 0.4); d(new THREE.BoxGeometry(len, 0.8, 0.5), m.stone, x, 0.4, F + 0.7);
    for (let k = 1; k * 5.5 < len; k++) d(new THREE.BoxGeometry(1.1, 4.6, 0.8), m.stone, sx * (x0 + k * 5.5), 2.3, F + 0.7);
    const tx = sx * (W / 2 + TW / 2);
    d(new THREE.BoxGeometry(TW, TH, D), m.stone, tx, TH / 2, F); d(new THREE.BoxGeometry(TW + 0.7, 0.5, D + 0.7), m.trim, tx, TH - 1.7, F); d(new THREE.BoxGeometry(TW + 0.5, 0.9, D + 0.5), m.stoneD, tx, 0.45, F);
    for (const k of [-1, 0, 1]) d(new THREE.BoxGeometry(0.8, 0.9, D + 0.4), m.stoneD, tx + k * 1.55, TH + 0.4, F);   // its battlements
    d(new THREE.BoxGeometry(0.5, 1.5, 0.2), dark, tx, TH - 3.6, F + D / 2 + 0.02);   // a slit up the tower
    live(d(new THREE.BoxGeometry(0.24, 0.5, 0.24), lamp, tx - sx * (TW / 2 + 0.3), 3.4, F + D / 2 + 0.35)); spot('fire', tx - sx * (TW / 2 + 0.3), 3.4, F + D / 2 + 0.35);
  }
  d(new THREE.BoxGeometry(W + 0.6, 2.1, D - 0.4), m.stone, 0, H + 1.05, F); d(new THREE.BoxGeometry(W + 0.9, 0.45, D), m.trim, 0, H + 0.1, F); d(new THREE.BoxGeometry(W + 1.4, 0.5, D + 0.3), m.stoneD, 0, H + 2.3, F);
  // the gatehouse door, in the east tower's foot: a dark way in with a light up the stair
  const door = { x: W / 2 + TW / 2, z: F + D / 2 };
  d(new THREE.BoxGeometry(1.5, 2.9, 0.12), dark, door.x, 1.45, door.z + 0.03); d(new THREE.BoxGeometry(1.95, 0.3, 0.4), m.trim, door.x, 3.0, door.z + 0.1);
  for (const sx of [-1, 1]) d(new THREE.BoxGeometry(0.24, 2.9, 0.4), m.trim, door.x + sx * 0.86, 1.45, door.z + 0.1);
  live(d(new THREE.PlaneGeometry(1.4, 2.8), new THREE.MeshBasicMaterial({ map: stairPic() }), door.x, 1.42, door.z + 0.1));
  // the pilgrim road outside, between its walls, and what has landed on it (seen when it opens)
  const P = 9, shade = new THREE.MeshStandardMaterial({ color: 0x6b4a34, roughness: 1 }); for (const sx of [-1, 1]) d(new THREE.BoxGeometry(0.5, H, P), shade, sx * (W / 2 + 0.25), H / 2, F - D / 2 - P / 2);
  d(new THREE.PlaneGeometry(W, P + D), shade, 0, 0.02, F - P / 2, -Math.PI / 2);
  live(d(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: roadPic(), fog: false }), 0, H / 2, F - D / 2 - P + 0.1));
  // the leaves, on their hinges, and the bar across them
  const leaves = [];
  for (const sx of [-1, 1]){
    const h = live(new THREE.Group()); h.position.set(sx * W / 2, 0, F + 0.6);
    const add = (geo, mat, x, y, zz) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, zz); o.castShadow = false; o.userData.passThrough = true; h.add(o); };
    for (let k = 0; k < 5; k++) add(new THREE.BoxGeometry(W / 10 - 0.03, H - 0.05, 0.26), wood, -sx * (W / 20 + k * W / 10), H / 2, (k % 2) * 0.02);
    for (const y of [0.9, 3.0, 5.5]) add(new THREE.BoxGeometry(W / 2 - 0.15, 0.24, 0.36), iron, -sx * W / 4, y, 0.02);
    for (const y of [0.9, 3.0, 5.5]) for (let k = 0; k < 4; k++) add(new THREE.SphereGeometry(0.07, 6, 5), m.trim, -sx * (0.4 + k * 0.8), y, 0.22);
    shared.arenaGroup.add(h); leaves.push({ h, sx });
  }
  const bar = live(d(new THREE.BoxGeometry(W + 0.5, 0.42, 0.34), wood, 0, 2.15, F + 0.95)); for (const x of [-2, 0, 2]){ const b = live(d(new THREE.BoxGeometry(0.2, 0.5, 0.4), iron, x, 2.15, F + 0.95)); bar.userData.b = [...(bar.userData.b || []), b]; }
  g.on = { z: F + D / 2, F, leaves, bar, bands: bar.userData.b }; g.open = g.want = 0; pose();
}
// two painted views: the road with a lander down on it and its troops formed up, in their own dust · a stair up to a lamp
function paint(w, h, f){ const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const roadPic = () => paint(512, 528, (c) => {
  const sky = c.createLinearGradient(0, 0, 0, 528); sky.addColorStop(0, '#e9b98c'); sky.addColorStop(0.55, '#d99a68'); sky.addColorStop(1, '#8a5a3c'); c.fillStyle = sky; c.fillRect(0, 0, 512, 528);
  const poly = (col, ...p) => { c.fillStyle = col; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.fill(); };
  poly('#c08055', [0, 190], [60, 120], [130, 160], [200, 90], [250, 150], [330, 110], [420, 170], [512, 100], [512, 330], [0, 330]);   // the mesa
  poly('#8f5c40', [0, 300], [512, 300], [512, 528], [0, 528]);
  poly('#4a3530', [120, 250], [170, 178], [340, 178], [392, 250], [392, 322], [120, 322]); poly('#36262a', [170, 178], [205, 120], [218, 178]); poly('#36262a', [340, 178], [305, 120], [292, 178]);   // the lander, wings up
  poly('#ffe9c2', [214, 322], [226, 236], [286, 236], [298, 322]); poly('rgba(255,226,176,.45)', [214, 322], [298, 322], [370, 430], [142, 430]);   // its ramp is down
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9 + row; i++){ const k = 0.62 + row * 0.26, x = 256 + (i - (8 + row) / 2) * 46 * k * 1.15, y = 366 + row * 52, h = 92 * k; c.fillStyle = ['#4a3634', '#35272a', '#231a1e'][row]; c.fillRect(x - 9 * k, y - h * 0.72, 18 * k, h * 0.72); c.beginPath(); c.arc(x, y - h * 0.82, 9.5 * k, 0, 7); c.fill(); if (i % 3 === row % 3) c.fillRect(x + 11 * k, y - h * 1.35, 2.4 * k, h * 1.3); }
  for (let i = 0; i < 26; i++){ const x = (i * 197) % 512, y = 250 + (i * 83) % 250, r = 40 + (i * 37) % 70, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(236,190,140,.16)'); q.addColorStop(1, 'rgba(236,190,140,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
});
const stairPic = () => paint(140, 280, (c) => {
  c.fillStyle = '#140e0b'; c.fillRect(0, 0, 140, 280); const q = c.createRadialGradient(70, 74, 4, 70, 90, 130); q.addColorStop(0, '#ffcf86'); q.addColorStop(0.3, '#b8692c'); q.addColorStop(1, 'rgba(20,14,11,0)'); c.fillStyle = q; c.fillRect(0, 0, 140, 280);
  for (let i = 0; i < 8; i++){ const y = 270 - i * 23, w = 122 - i * 7; c.fillStyle = `rgba(20,12,8,${0.72 - i * 0.05})`; c.fillRect(70 - w / 2, y - 10, w, 12); }
});
export function swingGate(open, now){
  if (!g.on || g.want === open) return; g.want = open;
  if (now){ g.open = open; pose(); return; }
  S.heavy(new THREE.Vector3(0, 3, g.on.z)); burst(new THREE.Vector3(0, 2.4, g.on.z + 0.4), 0xb0a088, 14, 4, 3, 0.9);
}
let hit = false;
export function stepGate(dt){
  if (!g.on || g.open === g.want) return;
  g.open = g.want > g.open ? Math.min(g.want, g.open + dt * 0.62) : Math.max(g.want, g.open - dt * 0.8); pose();
  if (g.open > 0.3 && g.want && !hit){ hit = true; S.slam(new THREE.Vector3(0, 2, g.on.z)); } if (!g.want) hit = false;
}
// the bar goes up first, and then the two of them are thrown back against the towers
function pose(){
  const { leaves, bar, bands } = g.on, u = Math.min(1, g.open / 0.3), k = Math.max(0, (g.open - 0.3) / 0.7), e = 1 - (1 - k) * (1 - k);
  for (const o of [bar, ...bands]){ o.position.y = 2.15 + u * u * 3.4; o.visible = u < 1; }
  for (const L of leaves) L.h.rotation.y = -L.sx * e * 1.75;
}

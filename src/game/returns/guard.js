// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SMITHS OF CALDUS, COME BACK (data/returns.js throne; their uniform: data/campaign-mando.js exegol `foeLook`): the Iron Guard in the
// throne room wear what those smiths poured. Freed, they chalked a cross on every plate where it is thin, and a hit there is worth more.
// Under the ice, nobody finished the last of it: bare metal out of the mould, and less of it.
//
// No mission, so it runs with the room (game/throne.js, every screen by itself); how much a foe can take is the host's.

import * as THREE from 'three';
import { enemies, G, shared } from '../../state.js';
import { comms, dropComms } from '../story.js';
import { sceneOn } from '../cutscene.js';
import { throneState } from '../throne.js';
import { follows } from '../story-wire.js';

const TAG = 'smiths', FRESH = () => ({ room: null, way: null, W: null, t: 0, called: false, n: 0 });
let N = FRESH(), mat = null, geo = null;
export const guardState = () => N.room ? N : null;
// two strokes of chalk, drawn once by hand
function chalk(){
  if (mat) return mat;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.lineCap = 'round';
  for (const [a, b, p, q] of [[22, 18, 108, 112], [106, 20, 20, 106]]) for (let i = 0; i < 26; i++){ const o = () => (Math.sin(i * 12.9 + a) * 43758.5 % 1) * 7; x.strokeStyle = 'rgba(244,240,228,' + (0.34 + (i % 5) * 0.09) + ')'; x.lineWidth = 2 + i % 4; x.beginPath(); x.moveTo(a + o(), b + o() * 0.7); x.lineTo(p + o() * 0.8, q - o()); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; geo = new THREE.PlaneGeometry(0.42, 0.42);
  return mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 });
}
function cross(e){
  const g = e.group, u = g.userData, on = u.chest || g; g.updateMatrixWorld(true);
  for (const [z, yaw] of [[0.33, 0], [-0.36, Math.PI]]){ const m = new THREE.Mesh(geo || (chalk(), geo), chalk()); m.position.set(0.02, 1.46, z); m.rotation.y = yaw; m.renderOrder = 2; g.add(m); g.updateMatrixWorld(true); on.attach(m); }
}
export function updateGuard(dt, row, wayOf, lines){
  const T = throneState(); if (!T.room){ if (N.room) clearGuard(); return; }
  if (N.room !== T.room){ clearGuard(); N.room = T.room; N.way = wayOf(row); N.W = row.ways[N.way]; }
  const W = N.W; if (!W || shared.levelPhase === 'bossfight' || shared.finale) return;
  for (const e of enemies){
    if (e.smiths || e.dead || e.t.beast || e.champion || e.boss) continue; e.smiths = true; N.n++;
    if (W.chalk){ cross(e); e.thin = W.hurt; } else if (!e.net){ e.hp = Math.max(1, Math.round(e.hp * W.hp)); e.maxHp = Math.max(1, Math.round(e.maxHp * W.hp)); }
  }
  if (N.called || !N.n || follows() || sceneOn() || G.mode !== 'play') return;
  if ((N.t += dt) > 2.5){ N.called = true; comms(lines(W.call), { brisk: true, tag: TAG }); }
}
export function clearGuard(){ dropComms(TAG); N = FRESH(); }

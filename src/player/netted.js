// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A NET OVER THE HERO ON THIS SCREEN (the trappers throw them: enemies/ways/trapper.js, numbers in data/ways.js trapper.net): their feet are
// caught for `hold` seconds, their hands are not. Every cut, shot, roll or dash begun inside it takes `tear` off that, so fighting is the way out.

import * as THREE from 'three';
import { G, player } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { playerPos } from './helpers.js';
import { WAYS } from '../data/ways.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { sfx } from '../audio/sfx.js';

const N = WAYS.trapper.net, S = { t: 0, was: false, mesh: null, off: true };
const CORD = 0xd8c48c;
/* a net as it lies over somebody: hoops and ribs of cord. One for the hero, and one for each in the air (enemies/ways/trapper.js) */
export function netMesh(){
  const P = [], R = 9, H = 4, at = (i, j) => { const a = i / R * Math.PI * 2, r = 0.95 * Math.sin((j + 0.35) / (H + 0.35) * 1.45), y = 1.95 * Math.cos((j + 0.35) / (H + 0.35) * 1.5); return [Math.sin(a) * r, y, Math.cos(a) * r]; };
  for (let j = 0; j <= H; j++) for (let i = 0; i < R; i++){ P.push(...at(i, j), ...at(i + 1, j)); if (j < H) P.push(...at(i, j), ...at(i + (j % 2 ? 1 : -1), j + 1)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: CORD, toneMapped: false })); m.userData.noBake = true; m.frustumCulled = false; return m;
}
export const netted = () => S.t > 0;
// false: it slid off them (in a roll, on a rope, already in one)
export function catchHero(){
  if (S.t > 0 || player.dashT > 0 || player.ride || player.downed || player.hp <= 0 || !player.grounded || G.cutscene) return false;
  S.t = N.hold; S.was = true; const p = playerPos(); player.moveVel.set(0, 0, 0); G.shake = Math.max(G.shake, 0.25);
  floater(V3(p.x, p.y + 2.3, p.z), 'NETTED · FIGHT OUT OF IT', '#e8d89a', 'key'); sfx(210, 0.22, 'sawtooth', 0.06, 90); return true;
}
const working = () => player.atkT > 0 || player.firing || player.dashT > 0 || player.castT > 0 || player.kickT > 0 || player.meleeT > 0;
/* once a frame, as the hero moves (player/locomotion.js): how much of their pace is left to them */
export function netPace(dt){
  if (!(S.t > 0)) return 1;
  const w = working(); if (w && !S.was){ S.t -= N.tear; burst(V3(playerPos().x, playerPos().y + 1.2, playerPos().z), CORD, 7, 3, 2, 0.5); sfx(520, 0.05, 'square', 0.04, 240); } S.was = w;
  S.t -= dt; if (S.t > 0 && !player.ride && !player.downed && !G.cutscene) return N.pace;
  S.t = 0; const p = playerPos(); floater(V3(p.x, p.y + 2.3, p.z), 'OUT OF THE NET', '#9fe8a8'); burst(V3(p.x, p.y + 1, p.z), CORD, 16, 5, 3, 0.7); return 1;
}
export const dropNet = () => { S.t = 0; };
/* drawn (enemies/ways.js drawWays: every frame, whether or not the one who threw it is still up) */
export function drawNet(){
  if (!(S.t > 0)){ if (!S.off){ S.off = true; S.mesh.visible = false; } return; }
  const m = S.mesh || (S.mesh = netMesh()), p = playerPos(); if (m.parent !== scene) scene.add(m); S.off = false; m.visible = true; const k = 1 + 0.05 * Math.sin(G.gt * 24); m.position.set(p.x, p.y, p.z); m.scale.set(k, 1, 2 - k);
}

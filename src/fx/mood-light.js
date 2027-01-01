// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BLADE LIGHTS THE SCENE (data/mood-light.js). Whoever runs a big moment calls mood() every frame it lasts; the deepest
// ask of the frame wins, and the light eases back by itself once nobody asks. The world's lights are only turned down for
// the draw itself and put straight back (moodDraw), so whatever drives them (world/atmosphere.js, a storm, a twist) never
// sees the change. The blade's light is one of the held pool lights, so the light count, and every shader, stays as it was.
import { MOOD } from '../data/mood-light.js';
import { holdPoolLight, releasePoolLight } from './lights.js';
import { scene, camera } from '../engine/renderer.js';
import { player, isGunner } from '../state.js';
import * as THREE from 'three';
import { solidOn } from '../game/wood.js';

const ask = { k: 0, lit: 0, color: 0xffffff, at: new THREE.Vector3() };
const M = { w: 0, lit: 0, light: null, lamps: null, at: new THREE.Vector3() };
const OUT = new THREE.Vector3();

// this frame's ask. k: how deep (0..1) · at: where the light is · color: its colour (hex) · lit: how much of it is on (0..1)
export function mood(k, at, color, lit = 1){
  if (k <= ask.k || solidOn()) return;   // (a wooden blade lights nothing: game/wood.js)
  ask.k = k; ask.lit = at ? lit : 0;
  if (at){ ask.at.copy(at); ask.color = color; }
}
// the middle of the hero's own blade, in world space (false: none lit, or a gunner without the darksaber out)
export function heroBladeAt(out){
  const n = isGunner() ? (player.darksaberMesh && player.darksaberMesh.visible ? player.darksaberMesh : null) : player.saberBladeRoot || player.saberHand;
  if (!n || (!isGunner() && player.unlit)) return false;
  n.updateWorldMatrix(true, false);
  n.localToWorld(out.set(0, isGunner() ? 0.7 : 0.9, 0));
  return true;
}
// ...and its colour (a custom saber's own, not just its form's)
export const heroBladeHex = () => isGunner() ? (player.darkLight ? player.darkLight.color.getHex() : 0x9a6cff) : player.blade.glow.material.color.getHex();
export const moodInfo = () => ({ w: M.w, lit: M.lit, held: !!M.light });   // for tests

// every light of the world's own: not the pool's, nor one a character carries (their blades keep burning)
function lamps(){
  const out = [];
  scene.traverse(o => { if (o.isLight && !o.userData.pool && !o.userData.carriedLight) out.push(o); });
  return out;
}
// once a frame, on real time (a slow-motion beat still eases at its own pace)
export function updateMood(dt){
  const to = ask.k, step = Math.min(1, dt * (to > M.w ? MOOD.in : MOOD.out));
  M.w += (to - M.w) * step;
  M.lit += ((to > 0 ? ask.lit : 0) - M.lit) * Math.min(1, dt * (ask.lit > M.lit ? MOOD.in * 2 : MOOD.out));
  if (to > 0 && ask.lit > 0){
    M.at.copy(ask.at).addScaledVector(OUT.subVectors(camera.position, ask.at).normalize(), MOOD.off);
    if (!M.light) M.light = holdPoolLight(ask.color, 0, MOOD.dist);
    if (M.light) M.light.color.setHex(ask.color);
  }
  if (M.w > 0.004){ if (!M.lamps) M.lamps = lamps(); }
  else if (M.lamps || M.light){ releasePoolLight(M.light); M.light = null; M.lamps = null; M.w = M.lit = 0; }
  if (M.light){ M.light.position.copy(M.at); M.light.intensity = MOOD.power * M.w * M.lit; }
  ask.k = 0; ask.lit = 0;
}
const was = [];
export function moodDraw(draw){
  if (!M.lamps) return draw();
  const k = 1 - (1 - (M.light || !M.lit ? MOOD.room : MOOD.bare)) * M.w;
  M.lamps.forEach((l, i) => { was[i] = l.intensity; l.intensity *= k; });
  try { draw(); } finally { M.lamps.forEach((l, i) => { l.intensity = was[i]; }); }
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HE PUTS OUT THE LIGHTS (Darth Vexis, phase III) — the lamps gutter and die, and what is left to see by is two blades: yours, and
// his across the floor from you. His lightning lights the whole place for as long as it runs, and shows you where he stands.
//
// The dark itself is the mood of data/bosses.js VEXIS (world/atmosphere.js setMood, world/lamps.js); the numbers here are
// data/vexis-room.js DARK. Looks only: nothing about the fight is decided here, and every screen of a party draws its own.

import * as THREE from 'three';
import { G, isGunner } from '../state.js';
import { clamp } from '../utils.js';
import { VEXIS } from '../data/bosses.js';
import { DARK as D } from '../data/vexis-room.js';
import { MOOD, setMood } from '../world/atmosphere.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { playerPos } from '../player/helpers.js';
import { handAt, pouring, strikesUp } from './vexis.js';
import { stormPours } from './vexis-storm.js';
import { turnPours } from './vexis-turns.js';
import { bladeLit } from './vexis-blade.js';
import { DREAD } from '../audio/dread.js';

let on = false, t = 0;          // the lights are going, or gone · s since they began to
let zap = 0, pop = 0, popAt = -9, was = 0;   // how much of his lightning is in the air, eased · the last strike's own flash
let his = null, torch = null;   // the two real lights: his blade's (his hands' while the lightning runs), and a gunner's own lamp
const RED = new THREE.Color(0xff2a30), ARC = new THREE.Color(VEXIS.lightningColor).lerp(new THREE.Color(0xffffff), 0.35), _v = new THREE.Vector3();
const eased = (keys, x) => { for (let i = 1; i < keys.length; i++) if (x < keys[i][0]){ const a = keys[i - 1], b = keys[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return keys[keys.length - 1][1]; };

// they start to go (he is on his knee, or stepping in at phase III)
export function darkStart(){
  if (on) return;
  on = true; t = 0;
  setMood(VEXIS.mood); DREAD.gutter(D.gutter[D.gutter.length - 1][0]);
}
export function darkDrop(){
  on = false; zap = pop = was = 0;
  releasePoolLight(his); releasePoolLight(torch); his = torch = null;
}
export const darkOn = () => on;
// how far down the lights are, 0..1, this frame (boss/finale.js puts it into MOOD.k): two last flickers, and out
export function darkK(k, dt){
  if (!on) return Math.max(0, k - dt);
  t += dt;
  return eased(D.gutter, t);
}

/* every frame, on every screen: his blade's light, and the room lit by his lightning. lit: his blade is burning (it goes out as
   he kneels, boss/vexis-finale.js) */
export function darkFrame(e, dt, lit = true){
  const k = MOOD.k;
  if (!on && k <= 0){ if (his || torch) darkDrop(); return; }
  // his lightning: up fast, down slower, and it wavers rather than strobes; a strike of the storm adds a flash of its own, never
  // more than D.pops of them a second
  const pour = pouring() || stormPours() || turnPours(), n = strikesUp(), flashes = Math.min(1, G.flashScale ?? 1);
  if (n > was && G.gt - popAt > 1 / D.pops){ popAt = G.gt; pop = 1; }
  was = n; pop = Math.max(0, pop - dt * 3.2);
  const want = pour ? 1 : n ? 0.45 : 0;
  zap += (want - zap) * Math.min(1, dt * (want > zap ? 14 : 5));
  const waver = 0.82 + 0.18 * Math.sin(G.gt * 8.6) * Math.sin(G.gt * 5.1);
  MOOD.flash = Math.max(zap * waver, pop * 0.8) * (0.35 + 0.65 * flashes) * D.flash;
  // his own light: the blade's red where the blade is, and the arc's white in his hand while it runs
  if (!his) his = holdPoolLight(RED.getHex(), 0, D.blade.reach);
  if (his){
    const s = e.group.userData.saber, up = e.group.visible, blade = lit ? bladeLit(e) : 0, z = up ? clamp(pour ? 1 : zap - 0.45, 0, 1) : 0;
    if (z > 0.3 || !blade){ handAt(e, his.position); his.position.x += Math.sin(e.group.rotation.y) * D.arc.out; his.position.z += Math.cos(e.group.rotation.y) * D.arc.out; his.position.y += 0.5; }
    else if (s){ s.updateWorldMatrix(true, false); s.localToWorld(his.position.set(0, -0.55, 0)); his.position.lerp(_v.set(e.group.position.x, his.position.y, e.group.position.z), 0.15); }
    else his.position.set(e.group.position.x, 1.5, e.group.position.z);
    his.color.lerpColors(RED, ARC, blade ? z : 1);
    his.intensity = (z * D.arc.light * waver * (0.35 + 0.65 * flashes) + (1 - z) * (up ? blade * D.blade.light * (0.94 + 0.06 * Math.sin(G.gt * 31)) : 0)) * k;
    his.distance = D.blade.reach + (D.arc.reach - D.blade.reach) * z;
  }
  // a hero with no blade to see by has a lamp (a partner who fights with a gun)
  if (isGunner() && k > 0.02){
    if (!torch) torch = holdPoolLight(0xbcd4ff, 0, D.torch.reach);
    if (torch){ const p = playerPos(); torch.position.set(p.x + Math.sin(G.yaw) * 1.6, p.y + 1.9, p.z + Math.cos(G.yaw) * 1.6); torch.intensity = D.torch.light * k; }
  }
  // past the reach of the light there is no reading his guard: the badge and the bar over his head go with him
  const p = playerPos();
  e.veil = on && k > 0.6 && MOOD.flash < 0.2 && !e.beaten && Math.hypot(e.group.position.x - p.x, e.group.position.z - p.z) > D.read;
}

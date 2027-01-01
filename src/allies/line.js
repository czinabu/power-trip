// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LINE: the soldiers of yours who hold a row of the moving front (game/front.js). They are not the squad: they take no
// orders, have no names on the HUD, and nothing that counts squadmates counts them. What is here is what the rest of the game
// needs of them: that a bolt, a blast or a blade meant for one can find him (allies/squad.js asks), and a whole body for the few of
// them near enough to this hero to see one (the rest are figures: fx/crowd.js).
//
// A man, as game/front.js keeps him: { side, x, y, z, yaw, st, slot, hp, group: { position }, … }; inLine marks him out from a squadmate

import { scene } from '../engine/renderer.js';
import { through } from '../engine/slowly.js';
import { sendSlowly } from '../engine/send.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { V3, clamp, dampAngle } from '../utils.js';
import { burst } from '../fx/particles.js';
import { batOn } from './battalion.js';
import { BATTALION } from '../data/battalion.js';

export const lineMen = [];   // every one of yours standing in a row now (game/front.js fills it)
export const tall = (m) => m.st === 'down' ? 0.95 : m.st === 'up' && m.slot && !m.slot.stand ? 1.35 : 1.85;   // how much of him there is to hit
const standing = (m) => m.hp > 0 && m.st !== 'fall';

/* the first of them a bolt's step a → b goes through: { ally, t }, or null */
export function lineSweep(a, b, pad){
  let best = null;
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = dx * dx + dz * dz;
  for (const m of lineMen){
    if (!standing(m)) continue;
    const ox = m.x - a.x, oz = m.z - a.z;
    if (ox * ox + oz * oz > 36 && (m.x - b.x) ** 2 + (m.z - b.z) ** 2 > 36) continue;
    const t = L < 1e-6 ? 0 : clamp((ox * dx + oz * dz) / L, 0, 1), px = a.x + dx * t - m.x, pz = a.z + dz * t - m.z, y = a.y + dy * t - m.y;
    if (px * px + pz * pz > (0.4 + pad) ** 2 || y < 0 || y > tall(m)) continue;
    if (!best || t < best.t) best = { ally: m, t };
  }
  return best;
}
export function hurtLine(m, dmg){
  if (!standing(m) || !(dmg > 0)) return;
  m.hp -= dmg * (batOn('hold') ? BATTALION.hold.take : 1); m.flash = 0.14;
  if (m.hp <= 0) burst(V3(m.x, m.y + 1.2, m.z), 0xff6a4a, 8, 5, 4);
}
export function blastLine(pos, r, dmg){
  for (const m of lineMen){
    const d = Math.hypot(m.x - pos.x, m.z - pos.z);
    if (d < r) hurtLine(m, dmg * (1 - d / r * 0.4));
  }
}
// the nearest of them to a spot, within r: what a foe that has reached the row goes for (enemies/line.js)
export function lineNear(x, z, r){
  let best = null, bd = r;
  for (const m of lineMen){ if (!standing(m)) continue; const d = Math.hypot(m.x - x, m.z - z); if (d < bd){ bd = d; best = m; } }
  return best;
}

/* ---------- whole bodies, a few of them, lent to whoever is nearest ---------- */
const pool = [];   // { g, o (what the pose code keeps), key, m }
let made = 0;
function makeBody(look){
  const g = buildEnemyMesh(look.t, { seed: 11 + pool.length * 7 }), b = { g, o: { state: 'chase', t: { ranged: true }, group: g, kneelOne: 0 }, key: look.key, m: null };
  g.userData.noBake = true; pool.push(b);
  return b;
}
// n of them made ahead of time and given to the graphics card, behind the loading screen (game/front.js)
export function readyBodies(look, n){ for (let i = pool.filter(b => b.key === look.key).length; i < n; i++) through(sendSlowly(makeBody(look).g)); }
// a body for this man, if there is one to lend (one is built a frame at most: it is several milliseconds' work, and 40 if nobody has worn its face yet)
export function lendBody(m, look, most){
  let b = pool.find(p => !p.m && p.key === look.key);
  if (!b){
    if (made > 0 || pool.length >= most) return null;
    made = 1; b = makeBody(look);
  }
  b.m = m; m.body = b; m.seenAs = 0;
  b.g.position.set(m.x, m.y, m.z); b.g.rotation.set(0, m.yaw, 0); b.g.visible = true;
  b.o.kneelOne = m.st === 'run' || (m.slot && m.slot.stand && m.st === 'up') ? 0 : 1; b.o.legs = null;
  scene.add(b.g);
  return b;
}
export function takeBody(m){ const b = m.body; if (!b) return; b.m = null; m.body = null; b.g.visible = false; scene.remove(b.g); }
const aim = V3(0, 0, 0);
/* where he is and what he's doing, on the body he has been lent. to: what he's shooting at, or null */
export function poseBody(m, dt, to){
  const b = m.body, g = b.g, o = b.o, u = g.userData;
  g.position.set(m.x, m.y, m.z);
  if (m.st === 'fall'){
    const k = clamp(m.k, 0, 1);
    g.rotation.x = -1.45 * k * k; g.position.y = m.y + 0.1 * k - (m.sink || 0);
    updateLegs(o, g, dt, 'off'); updateUpper(o, g, dt, null, 'off');
    return;
  }
  g.rotation.x = 0; g.rotation.y = dampAngle(g.rotation.y, m.yaw, 9, dt);
  if (m.flash > 0){ m.flash -= dt; u.bodyMat.emissive.setHex(0xff4a3a); u.bodyMat.emissiveIntensity = 1.2; } else u.bodyMat.emissiveIntensity = 0;
  const knee = m.st === 'down' || (m.st === 'up' && !(m.slot && m.slot.stand)) ? 1 : 0;
  o.kneelOne = clamp(o.kneelOne + clamp(knee - o.kneelOne, -dt * 5, dt * 5), 0, 1);
  o.stanceLean = (o.stanceLean || 0) + ((m.st === 'down' ? 0.5 : 0) - (o.stanceLean || 0)) * Math.min(1, dt * 7);
  if (m.shot){ m.shot = false; o.kick = 1; }
  if (to) aim.set(to.x, to.y || 0, to.z);
  updateLegs(o, g, dt, o.kneelOne > 0.02 ? 'off' : 'ground');
  updateUpper(o, g, dt, m.st === 'up' && to ? aim : null, 'on');
  if (m.st === 'cheer' && u.weaponArm) u.weaponArm.rotation.x = -2.35 - Math.sin(m.k * 14) * 0.35;
}
export function lineFrame(){ made = 0; }
export function dropBodies(){ for (const b of pool){ scene.remove(b.g); if (b.m) b.m.body = null; } pool.length = 0; }

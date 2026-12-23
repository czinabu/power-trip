// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR OWN BLADE IN A DUEL burns lower (data/config.js camera.ja.duelBlade): it is the nearest, brightest thing on screen,
// and at full glow it washed out the foe's blade behind it. Your screen only, back to full once the duel is over, and at
// full in a saber lock, a cutscene and the menus. Runs after the camera (main.js), which knows when you are in one.

import { G, player, isGunner } from '../state.js';
import { CFG } from '../data/config.js';
import { duelView } from '../engine/camera.js';

const base = new Map();   // each material's own look
let k = 1;
function dim(m, share){
  if (!m) return;
  if (!base.has(m)) base.set(m, { o: m.opacity, on: 1 });
  const b = base.get(m);
  if (Math.abs(b.on - share) < 0.004) return;
  if (m.isBladeGlow) m.opacity = b.o * share; else m.color.multiplyScalar(share / b.on);
  b.on = share;
}
export function updateBladeDim(dt){
  const duel = !isGunner() && G.mode === 'play' && !G.cutscene && !player.saberLock ? duelView() : 0;
  k += (1 - (1 - CFG.camera.ja.duelBlade) * duel - k) * Math.min(1, dt * 6);
  if (k > 0.995) k = 1;
  for (const w of [player.blade, player.offSaber]) if (w && w.glow){ dim(w.glow.material, k); dim(w.blade && w.blade.material, 0.5 + 0.5 * k); }
}
export const bladeDim = () => k;   // (tests and tools)

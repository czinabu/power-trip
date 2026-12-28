// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SIDE A HERO LEANS TO, laid on one figure (numbers: data/lean-aura.js; when: game/lean-aura.js, and the menu's stand).

import { G } from '../../state.js';
import { LEAN_AURA as A } from '../../data/lean-aura.js';
import { layAurora } from '../../fx/lean-aurora.js';
import { ALIGN } from '../../data/alignment.js';

// how much of it a meter shows, 0..1
export const auraShare = (a) => Math.pow(Math.max(0, Math.min(1, (Math.abs(a) - A.from) / (ALIGN.max - A.from))), A.curve);

/* lay it on one figure (anything player/model/index.js built). a: the meter · level: × · F: how far into a flare, 0..1 */
export function showLean(T, hero, a, level = 1, F = 0){
  if (!T.auraU) return;
  const k = G.leanGlow === false ? 0 : auraShare(a) * level, dark = a < 0, jedi = hero === 'jedi', S = jedi ? (dark ? A.dark : A.light) : A.gleam;
  const w = !k || (!jedi && dark) ? 0 : k * (S.rest + S.flare * F), mode = jedi ? (dark ? 1 : 0) : 2;
  layAurora(T, S, jedi ? w : 0, F, dark);
  for (const u of T.auraU){ u.value.set(S.color[0], S.color[1], S.color[2], jedi ? w * A.aurora.worn : w); u.mode.value = mode; }
  const rough = !jedi && dark ? k : 0;
  T.leanSoot = Math.min(1, rough) * A.ember.soot; T.leanClean = !jedi && !dark ? Math.min(1, k) * A.gleam.clean : 0;   // (wear.js stepWear)
  for (const W of T.wearU || []) W.uHEmber.value = rough * (A.ember.rest + A.ember.flare * F);
  for (const v of T.auraVisor || []){
    const r = Math.min(1, rough), red = A.ember.visor * (1 + F) * r;   // (its own tint gives way to the red the further he goes)
    v.m.emissiveIntensity = 1; v.m.emissive.copy(v.e).multiplyScalar(v.i * (1 - r));
    v.m.emissive.r += red; v.m.emissive.g += red * 0.012; v.m.emissive.b += red * 0.004;
  }
}

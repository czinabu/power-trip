// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PLACE'S OWN LAMPS (world/atmosphere.js MOOD.lamps) — whatever shines without a light on it: lit strips and windows, fires,
// beacons, the tracers of the war outside, the clouds and the mist. A mood that puts the lights out turns these down with the
// rest, and they come back up as it lifts.
//
// Only the colours change, and every material gets its own back: many of them are shared with the next arena.

import { shared } from '../state.js';
import { SCALE_U } from './ink.js';

let list = null, windows = 0, level = 1;
const DARK = 0.012;   // (dimmer than this already: the ink lines)
const lum = c => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
function gather(but){
  const seen = new Set(but.map(o => o && o.material));
  list = []; windows = SCALE_U.lit.value;
  if (shared.arenaGroup) shared.arenaGroup.traverse(o => {
    for (const m of [].concat(o.material || [])){
      if (seen.has(m) || m.userData.ownGlow) continue;   // (ownGlow: something else drives it, world/arenas/great-pillar.js)
      seen.add(m);
      const c = m.isMeshBasicMaterial || m.isPointsMaterial || m.isLineBasicMaterial || m.isSpriteMaterial ? m.color : m.isShaderMaterial && m.uniforms.uColor && m.uniforms.uColor.value.isColor ? m.uniforms.uColor.value : null;
      if (c && lum(c) > DARK) list.push({ m, c, was: c.clone(), op: m.transparent && m.isMeshBasicMaterial && m.blending === 1 ? m.opacity : null });   // (blending 1, normal: a clear pane fades out rather than turning black)
      if (m.emissive && m.emissiveIntensity > 0 && lum(m.emissive) > DARK) list.push({ m, ei: m.emissiveIntensity });
    }
  });
}
// how bright they burn: 1 as built, 0 out. but: meshes that keep their light (the sky and the storm's strike have their own)
export function lamps(k, but = []){
  if (k === level) return;
  if (!list) gather(but);
  for (const q of list){
    if (q.ei != null){ q.m.emissiveIntensity = q.ei * k; continue; }
    q.c.copy(q.was).multiplyScalar(k); if (q.op != null) q.m.opacity = q.op * (0.25 + 0.75 * k);
  }
  SCALE_U.lit.value = windows * k;
  level = k;
  if (k === 1) list = null;
}
export const lampLevel = () => level;

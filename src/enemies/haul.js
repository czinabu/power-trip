// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HAULED UP: a reeling foe lifted off its feet by an unarmed takedown (player/jedi/palm.js), hung there a beat and driven
// down, so it meets the floor as the blow lands. The hero doing it says each frame how far along the blow is. In co-op a
// guest tells the host once (hooks.hold, net/foes.js 'ctl'), whose own copy then keeps its own time and reaches every screen.
import { CFG } from '../data/config.js';
import { clamp } from '../utils.js';

// `u` 0 → 1 up to the blow. `rate` (1 / seconds to the blow): runs on by itself; without one it is let go once nobody says `u`
export function haulFoe(e, u, rate = 0){
  if (e.haul){ e.haul.u = u; e.haul.rate = rate; e.haul.told = true; return; }
  if (e.dead || e.state !== 'stagger' || e.t.heavy || e.t.fly || e.flipY || e.flyY != null || e.legMode) return;
  e.haul = { u, rate, y: 0, told: true };
}
const ease = k => k * k * (3 - 2 * k);
// up over the first half, a beat hung there, then down onto the floor just ahead of the blow
const height = u => { const d = clamp((u - 0.7) / 0.27, 0, 1); return CFG.holster.takedown.lift * ease(clamp((u - 0.2) / 0.38, 0, 1)) * (1 - d * d); };
function letGo(e){ e.haul = null; e.legMode = null; if (!e.net) e.flipY = 0; }

// each frame, for every foe (enemies/ai.js, and net/foes.js for a guest's copies)
export function stepHaul(e, dt){
  const h = e.haul;
  if (!h) return;
  if (e.dead || e.state !== 'stagger'){ letGo(e); return; }   // (thrown or killed: the fall has the body now)
  if (h.rate){ h.u += h.rate * dt; if (h.u >= 1) h.rate = 0; }
  if (h.told || h.rate) h.y = height(h.u);
  else if ((h.y -= dt * 7) <= 0){ letGo(e); return; }   // broken off: let down fast
  h.told = false;
  e.legMode = h.y > 0.05 ? 'air' : null;
  if (!e.net) e.flipY = h.y;   // (ai.js stands it that far over the ground under it)
}
// the blow has landed: feet on the floor
export function haulDown(e){
  if (!e.haul) return false;
  if (!e.net) e.group.position.y -= e.flipY || 0;
  letGo(e);
  return true;
}

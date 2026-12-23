// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW MUCH A DUEL DRAWS right now (data/guard-rings.js DUEL CUES): 1 everything training teaches with … 0 the blades
// alone. A leaf (state and data only), so the words (fx/floaters.js), the rings, the marks and the dial all ask here.

import { G } from '../state.js';
import { GUARD_RINGS } from '../data/guard-rings.js';

let wins = 0, beaten = 0, helpUntil = -99, helpAt = 0;
export const setCueWins = (n) => { wins = n || 0; };
const clamp01 = (k) => Math.max(0, Math.min(1, k));
// a held guard met a blow: beaten on the wrong side `slips` times running brings the cues back for a while (GUIDED)
export function noteGuardMeet(meet){
  if (meet !== 'beaten'){ beaten = 0; return; }
  const H = GUARD_RINGS.help;
  if (++beaten >= H.slips){ beaten = 0; helpAt = G.gt; helpUntil = G.gt + H.for; }
}
export function cueLevel(){
  if (G.training) return 1;   // training shows everything it teaches with
  const m = G.guardRings || 'fading';
  if (m === 'minimal') return 0;
  if (m === 'always' || G.diff === 'padawan') return 1;
  if (G.diff === 'master') return 0;   // a Master reads the blade
  const L = GUARD_RINGS.learn, learned = 1 - clamp01((wins - L.after) / Math.max(1, L.by - L.after));
  const help = G.gt >= helpAt && G.gt < helpUntil ? clamp01((helpUntil - G.gt) / GUARD_RINGS.help.fade) : 0;   // (a new run starts the clock over)
  return Math.max(learned, help);
}
export const bareCues = () => cueLevel() <= 0.02;

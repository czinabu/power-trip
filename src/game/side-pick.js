// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// EITHER SIDE, ANYWHERE: whoever has finished a story in which they changed sides (Six with the Jedi, or the Knight in the Citadel) has had both
// halves of every pair in hand (data/force-sides.js), and can take either set into every mode but a story of their own, which hands out its
// own. Picked on the profile, kept there as `side`, one for each of the two. smoke:side-pick

import { G, recordOf } from '../state.js';
import { profileOf } from './profile.js';
import { taleOf } from './keepsakes.js';
import { bindSide } from '../data/force-sides.js';
import { handOver } from './side-trade.js';
import { syncJediChips } from './flow.js';

const ENDS = { jedi: ['knight-hall', 'knight-steps'], six: ['thirty-nights', 'other-side'] }, OWN = { jedi: 'light', six: 'dark' };
export const bothSides = (h) => { const r = recordOf(h); return !!ENDS[r] && ENDS[r].some(id => (taleOf(r).did || {})[id] || (profileOf(r).cleared || {})[id]); };
export const sideOf = (h) => { const r = recordOf(h), s = bothSides(h) && profileOf(r).side; return s === 'light' || s === 'dark' ? s : OWN[r]; };
bindSide((six) => sideOf(six ? 'six' : 'jedi'));

// (between runs, or at home, where what is in hand changes with it)
export const sideFree = () => G.mode === 'menu' || !!G.hub;
export function pickSide(h, side, save){
  if (!bothSides(h) || !sideFree() || side === sideOf(h)) return false;
  profileOf(recordOf(h)).side = side; save();
  if (G.hub && G.hero === 'jedi' && recordOf() === recordOf(h)){ handOver(side); syncJediChips(); }
  return true;
}

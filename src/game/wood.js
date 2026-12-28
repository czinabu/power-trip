// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WOODEN SABERS, the switch: a Jedi's choice, off until picked, to train with practice blades. It only ever counts in the
// places made for training: the training grounds, the sandbox (its practice ring too) and a duel both sides agreed to
// fight with wood. While it is on, every lightsaber on this screen is wooden, theirs and yours, so nobody brings a live
// blade to a sparring match. A co-op partner's own blade goes by what their screen says (net/pose.js `wd`).
//   the look: fx/wood-blade.js · the sound: audio/wood.js · nobody is cut: enemies/scars.js, shield-cuts.js
//   a beaten partner yields: enemies/damage.js woodYield · a beaten hero gets their breath back: player/damage.js
// Imports nothing but the state, so anything can ask woodOn().

import { G } from '../state.js';

const KEY = 'sw_wood';
let want = false, said = null;
try { want = localStorage.getItem(KEY) === '1'; } catch(e){}

export const matesWood = new Set();   // the co-op partners' bodies whose own blades are wooden just now
export const woodWanted = () => want;
export function setWood(on){ want = !!on; try { localStorage.setItem(KEY, want ? '1' : '0'); } catch(e){} }

/* are the blades wooden here and now? A duel goes by what it was called for (game/duel-mode.js), whatever this screen's choice */
export function woodOn(){
  if (said !== null) return said;
  if (G.duel) return !!G.duel.wood;
  return want && G.hero === 'jedi' && !!(G.training || G.sandbox);
}
/* run `fn` for somebody else's blade: a co-op partner's, wooden or not whatever yours is */
export function asWood(on, fn){ const was = said; said = !!on; try { return fn(); } finally { said = was; } }

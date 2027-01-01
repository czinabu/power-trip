// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WOODEN SABERS, the switch: a Jedi's choice, off until picked, to train with practice blades. It only ever counts in the
// places made for training: the training grounds, the sandbox (its practice ring too) and a duel both sides agreed to
// fight with wood. While it is on, every lightsaber on this screen is wooden, theirs and yours, so nobody brings a live
// blade to a sparring match. A co-op partner's own blade goes by what their screen says (net/pose.js `wd`).
//   the look: fx/wood-blade.js · the sound: audio/wood.js · nobody is cut: enemies/scars.js, shield-cuts.js
//   a beaten partner yields: enemies/damage.js woodYield · a beaten hero gets their breath back: player/damage.js
// Imports nothing but the state, so anything can ask woodOn().
//
// And what else the hero may be holding in place of a lightsaber of their own, G.arm (the Jedi's first chapters: game/first-blade.js
// says which, and when). '' is your own saber, as everywhere else.
//   'wood'   practice blades, for everybody in the room: the bout with Ilsa
//   'lent'   somebody else's lightsaber
//   'vibro'  a vibrosword: it stops a lightsaber, and it can't send a bolt back. Yours alone; nobody else's blade changes
//   'none'   nothing: bare hands, and nothing on the belt to draw

import { G } from '../state.js';

const KEY = 'sw_wood';
let want = false, said = null;
try { want = localStorage.getItem(KEY) === '1'; } catch(e){}

export const matesWood = new Set();   // the co-op partners' bodies whose own blades are wooden just now
export const woodWanted = () => want;
export function setWood(on){ want = !!on; try { localStorage.setItem(KEY, want ? '1' : '0'); } catch(e){} }

/* are the blades wooden here and now? A duel goes by what it was called for (game/duel-mode.js), whatever this screen's choice */
export function woodOn(){
  if (said !== null) return said === 'wood';
  if (G.duel) return !!G.duel.wood;
  if (G.arm === 'wood') return true;
  return want && G.hero === 'jedi' && !!(G.training || G.sandbox);
}
/* run `fn` for somebody else's blade: a co-op partner's, wooden or not whatever yours is */
export function asWood(on, fn){ const was = said; said = on === 'vibro' ? 'vibro' : on ? 'wood' : ''; try { return fn(); } finally { said = was; } }

/* is the blade in your hand a vibrosword? */
export const vibroOn = () => said !== null ? said === 'vibro' : G.arm === 'vibro' && G.hero === 'jedi';
// (somebody else's sound being played: it isn't yours, however near)
export const asked = () => said !== null;
/* something solid, always out: no blade to light, and nothing that burns what it meets */
export const solidOn = () => woodOn() || vibroOn();
/* a bolt it meets stops there and isn't sent back. (Practice blades in the sandbox and the training hall still send them back) */
export const stopsBolts = () => vibroOn() || (G.arm === 'wood' && G.hero === 'jedi');
export const unarmed = () => G.arm === 'none' && G.hero === 'jedi';

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// INTERACT: F, for every hero in every mode (Y on a pad, which sends F). While a prompt is up (a station in the temple:
// game/hub.js, or someone on your side to talk to in a lull: game/talk.js) a tap of F answers it; anywhere else F is the
// hero's own power (Force Push, the flamethrower, the trooper's grenade), so a fight never loses it. engine/input.js
// asks here first.

import { G, shared } from '../state.js';
import { talkTap, talkReady } from './talk.js';

export const INTERACT_KEY = 'F';   // the label the prompts show (padKeys turns it into the pad's button)

let hubTap = () => false, hubNear = () => null;
export function setHubInteract(tap, near){ hubTap = tap; hubNear = near; }   // the temple's stations (game/hub.js)
// anything else F answers on a map (a secret: game/secrets.js): tap() true when it took the press, ready() true while its
// prompt is up. (A hoisted function, so a module registering inside an import cycle still finds the list.)
function others(){ return others.list || (others.list = []); }
// hands: it is what they are full of (game/held.js, game/snatch.js: a moment of the story). Nothing else near by answers F then
export function onInteract(tap, ready, hands = false){ others().push({ tap, ready, hands }); }
const open = (h) => h.hands || !shared.handsFull;

export const stationUp = () => !!(G.hub && hubNear());
// is there something F would answer right now?
export const interactReady = () => !shared.handsFull && !!(G.hub && hubNear()) || others().some(h => open(h) && h.ready()) || !shared.handsFull && talkReady();

// F was tapped: open the station you're at, or talk to whoever the prompt is over. True when it did (F does nothing else)
export function interactTap(){
  if (G.mode !== 'play' || G.paused) return false;
  if (!shared.handsFull && G.hub && hubTap()) return true;
  for (const h of others()) if (open(h) && h.tap()) return true;
  return !shared.handsFull && talkTap();
}

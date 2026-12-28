// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STORY'S LINES ACTED OUT where they are said in play and not in a cutscene (game/story.js puts them up): the marks Rook
// leaves, the walk with him, the way home. Whoever is on set and built like a hero says or hears the line that is up with his
// face and his head, the way a cutscene's people do (player/anim/acting.js; what a line feels like: data/feelings.js).
//
//   hear(target, who)        each frame, before it is posed: who it is, by the name its own lines are under
//   hearing(on)              the hero too, for as long as a scene has him (game/held.js)
//   updateHearing()          each frame, his share of it

import { player } from '../state.js';
import { net } from '../net/session.js';
import { takeLine, endLine } from '../player/anim/acting.js';
import { commsLine } from './story.js';

export function hear(target, who){
  const l = commsLine();
  if (l) takeLine(target, { who: l.who, say: l.say, room: l.room, speaking: l.who === who, comm: target === player && l.via === 'comm', foe: l.rival }); else if (target.acting) endLine(target);
}
let on = false;
export function hearing(is){ on = is; if (!is) endLine(player); }
export function updateHearing(){ if (on) hear(player, net.role === 'guest' ? null : 'YOU'); }   // (in a party the hero's own lines are the host's)

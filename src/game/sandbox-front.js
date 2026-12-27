// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MOVING FRONT IN THE SANDBOX: the battle of the Grass Sea, or the trench on Hoth (game/front.js), as often as you like, with whatever
// kit, squad and side the panel has set. Won, your men hold the ground until the floor is cleared or it is started again; fallen, TRY AGAIN starts it over.

import { G } from '../state.js';
import { setObjectiveHud } from './objectives.js';
import { setupFront, updateFront, clearFront, FRONT_KIND } from './front.js';
import { showBanner } from '../ui/banners.js';
import { MUSIC } from '../audio/music.js';

const BOX = {
  grassland: { title: 'BREAK THEIR LINE', won: 'Their line is broken' },
  icefront: { title: 'HOLD THE TRENCH', won: 'The trench is held' },
  whitefield: { title: 'CROSS THE WHITE FIELD', won: 'The field is yours' },
};
let O = null;   // the battle being fought, as an objective
export const SF = { map: 'grassland', up: false, live: false, s: null };

export function frontBegin(){
  O = { kind: 'front', map: SF.map, kicker: 'SANDBOX', ...BOX[SF.map] };
  SF.up = setupFront(SF.map); SF.live = SF.up; SF.s = {};
  if (SF.up) FRONT_KIND.begin(O, SF.s);
}
export function frontEnd(){
  if (!SF.up) return;
  SF.up = SF.live = false; clearFront(); setObjectiveHud(null); MUSIC.setCue(null);
}
export function updateSandboxFront(dt){
  if (!SF.up) return;
  updateFront(dt);
  if (!SF.live) return;
  MUSIC.setCue('battle', FRONT_KIND.music());
  if (!FRONT_KIND.update(O, SF.s, dt)) return;
  SF.live = false; setObjectiveHud(null); MUSIC.setCue(null);
  showBanner('VICTORY', O.won + ' · B to fight it again', 3.5);
}

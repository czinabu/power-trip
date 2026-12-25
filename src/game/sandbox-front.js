// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MOVING FRONT IN THE SANDBOX: the battle of the Grass Sea (game/front.js) as often as you like, with whatever kit, squad and
// side the panel has set. Won, your men hold the gate until the floor is cleared or it is started again; fallen, TRY AGAIN starts it over.

import { G } from '../state.js';
import { setObjectiveHud } from './objectives.js';
import { setupFront, updateFront, clearFront, FRONT_KIND } from './front.js';
import { showBanner } from '../ui/banners.js';
import { MUSIC } from '../audio/music.js';

const MAP = 'grassland', O = { kind: 'front', map: MAP, kicker: 'SANDBOX', title: 'BREAK THEIR LINE' };
export const SF = { map: MAP, up: false, live: false, s: null };

export function frontBegin(){
  SF.up = setupFront(MAP); SF.live = SF.up; SF.s = {};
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
  showBanner('VICTORY', 'Their line is broken · B to fight it again', 3.5);
}

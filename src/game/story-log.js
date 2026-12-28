// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STORY LOG: every line spoken since the game was opened, under the place it was said in, for the pause screen's STORY LOG
// (ui/story-log-ui.js). The voice strip (game/story.js) and the story scenes (game/cutscene.js) write here, and so do lines that
// lost their turn to something urgent. A line said again in the same place (a retry) is kept once.
import { G } from '../state.js';
import { chapterLabel } from './campaign.js';
import { missionState } from './mission.js';

const MOST = 400;   // lines kept
export const storyLog = [];   // { place, lines: [{ who, say }] }, oldest first
let count = 0;
function placeNow(){
  if (G.training) return 'TRAINING GROUNDS';
  if (G.chapter >= 0) return chapterLabel();
  if (G.hub) return 'AT HOME';
  if (G.zone) return 'OPEN ZONE';
  const m = missionState(); if (m && m.def && m.def.name) return m.def.name;
  return G.endless ? 'SURVIVAL' : G.sandbox ? 'SANDBOX' : 'STORY';
}
// via: how the voice came ('comm', 'force': game/voice-from.js), if they weren't standing there
export function logLine(who, say, via = ''){
  if (!say) return;
  const place = placeNow();
  let at = storyLog[storyLog.length - 1];
  if (!at || at.place !== place) storyLog.push(at = { place, lines: [] });
  if (at.lines.some(l => l.who === who && l.say === say)) return;
  at.lines.push({ who: who || '', say, via });
  if (++count > MOST){ storyLog[0].lines.shift(); count--; if (!storyLog[0].lines.length) storyLog.shift(); }
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TAVI'S TRIAL, PLAYED AS TAVI (data/tavi-trial.js has the mission and the words; game/mission.js runs it like any side mission). This
// puts Tavi on the field instead of you, says what they say to themselves, and is the one thing you can still do for them: if
// you taught them to hold on, they do, once.

import { G, shared, sixRun } from '../state.js';
import { rebuildPlayerModel, setPlayAs } from '../player/mesh.js';
import { applySaberGrip } from '../player/model/weapons.js';
import { heldGrip, bladeColor } from '../player/helpers.js';
import { dressHeroParts } from '../player/hero.js';
import { STANCES } from '../data/stances.js';
import { HERO_LOOKS } from '../data/hero-allies.js';
import { LESSON } from '../data/tavi-lessons.js';
import { SIX } from '../data/six.js';
import { TRIAL_ID, TRIAL_WORDS as W } from '../data/tavi-trial.js';
import { padawanBlade } from '../allies/apprentice.js';
import { wearLook } from '../allies/apprentice-wear.js';
import { PATHS } from '../data/jedi-paths.js';
import { pathOf } from './jedi-path.js';
import { dyeThread } from '../player/model/trim.js';
import { lessonsKnown, knows, rise, taviPath } from '../allies/tavi-lessons.js';
import { missionState, missionId } from './mission.js';
import { endingState } from './endings.js';
import { comms, commsBusy } from './story.js';
import { player } from '../state.js';

const T = { as: null, on: false, run: -1, i: -1, taken: false, left: [], next: 0, held: false, begun: false };
export const trialNow = () => T;   // (tests)
export const playingTavi = () => T.on;
const say = (lines) => comms(lines.map(([who, line]) => ({ who, say: line })), { next: true, brisk: true });   // (in a fight or not: a line that waits for a lull is about something else by then)

/* a level starts (game/flow.js startLevel, before the hero is dressed): Tavi's own body for the trial, Six's for theirs (data/six.js),
   and yours for everything else */
export function dressAs(level){
  const as = G.hero === 'jedi' && level && (level.as || (sixRun() ? 'grown' : null)) || null, on = as === 'tavi', six = as === 'six' ? SIX.twelve : as === 'grown' ? SIX.grown : null;   // (all of CROSSED OUT is Six: at twelve where a level says so, grown everywhere else)
  if (as === T.as) return;
  T.as = as; shared.child = as === 'six'; player.group.scale.setScalar(six ? six.scale : 1);
  T.on = on; T.run = -1; T.begun = false; T.left = on ? lessonsKnown().slice(0, 3) : []; if (shared.tavi === HOOK) shared.tavi = null;
  const look = wearLook('jedi', HERO_LOOKS['TAVI 2']);
  setPlayAs(on ? { jedi: { ...look.jedi, wear: 0.4, saber: padawanBlade() } } : six ? six.look : null);
  rebuildPlayerModel(); applySaberGrip(player, heldGrip(), true);
  const st = STANCES[G.stance]; if (st && player.blade){ player.blade.glow.material.color.setHex(bladeColor(st)); player.blade.light.color.setHex(bladeColor(st)); }
  dressHeroParts();
  const P = on ? PATHS[taviPath()] : PATHS[pathOf().id]; dyeThread(player, six ? null : P && P.dye, on || pathOf().deep);
}
const HOOK = { guard: () => false, dodged(){}, fall(){ if (T.held || !knows('hold')) return false; T.held = true; rise(LESSON.hold); comms(W.hold.map(([who, line]) => ({ who, say: line })), { now: true }); return true; } };

// every frame (main.js)
export function updateTrial(){
  if (T.as && G.mode === 'menu') return dressAs(null);
  if (!T.on) return;
  if (G.mode !== 'play' || G.paused || missionId() !== TRIAL_ID) return;
  shared.tavi = HOOK;
  const M = missionState();
  if (T.run !== M.run){ T.run = M.run; T.i = -1; T.taken = false; T.held = false; T.next = G.gt + 26; if (!T.begun && !M.i){ T.begun = true; say(W.start); } }
  const i = M.o ? M.i : -1;
  if (i >= 0 && i !== T.i){ T.i = i; if (i === 1) say(W.last); }
  if (i === 1 && !T.taken && endingState().taken){ T.taken = true; say(W.taken); T.next = G.gt + 34; }
  if (T.left.length && i >= 0 && G.gt > T.next && !commsBusy()){ T.next = G.gt + 30; say([['TAVI', W.recall[T.left.shift()]]]); }
}

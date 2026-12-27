// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ARC TROOPER'S STORY, IN PLAY: the one door between a mission (game/mission.js) and the pieces of his story that are played on
// the field. Each is a file of its own, with its words, lenses and numbers in the data file of the same name:
//
//   game/midnight.js     the prologue: the Marshal, when he was your brother        objective kind 'brothers'
//   game/ramp.js         the war camp: his answer, and the run for the Captain      objective kind 'ramp'
//   game/no-answer.js    The Hunt: nobody on the channel, and then him              a capture's `report`, and kind 'loose'
//   game/corps.js        The Hunt's end: ARC trooper or clone commando              objective kind 'corps'
//   game/the-word.js     The Last Assault's start, by which of them he is           objective kind 'word'
//   game/the-list.js     The Last Assault: whoever was on the Halcyon's list        a hold's `list`
//   game/lift-door.js    before the last fight: what the Captain never told you     objective kind 'liftdoor', and a duel's `captain`
//
// A piece that is an objective is a kind in KINDS below. Everything here runs on every screen of a party: the host's plays it,
// and a guest's follows (game/story-wire.js, game/in-hand.js).

import { BROTHERS_KIND, bindMidnight, updateMidnight, clearMidnight, skipMidnight, midnightSpot, midnightFrac, midnightState } from './midnight.js';
import { RAMP_KIND, bindRamp, updateRamp, clearRamp, skipRamp, rampSpot, rampFrac, rampStart, rampState } from './ramp.js';
import { LOOSE_KIND, bindNoAnswer, updateNoAnswer, clearNoAnswer, skipNoAnswer, looseSpot, looseFrac, noAnswerState } from './no-answer.js';
import { CORPS_KIND, bindCorps, updateCorps, clearCorps, skipCorps, corpsSpot, corpsFrac, corpsState, wearSide } from './corps.js';
import { WORD_KIND, updateWord, clearWord, skipWord, wordFrac, wordState } from './the-word.js';
import { bindList, updateList, clearList, listState } from './the-list.js';
import { DOOR_KIND, bindLiftDoor, updateLiftDoor, clearLiftDoor, skipLiftDoor, liftDoorSpot, liftDoorFrac, liftDoorState } from './lift-door.js';

// (each keeps where it has got to in its own file: what the mission holds for it says only that it is on)
const piece = (part, K) => ({ ...K, begin(o, s){ s.part = part; return K.begin(o, s); } });
export const TROOPER_KINDS = { brothers: piece('brothers', BROTHERS_KIND), ramp: piece('ramp', RAMP_KIND), loose: piece('loose', LOOSE_KIND), corps: piece('corps', CORPS_KIND), word: piece('word', WORD_KIND), liftdoor: piece('liftdoor', DOOR_KIND) };
const BIND = [bindMidnight, bindRamp, bindNoAnswer, bindCorps, bindLiftDoor, bindList], CLEAR = [clearMidnight, clearRamp, clearNoAnswer, clearCorps, clearWord, clearLiftDoor, clearList];
export function bindTrooperStory(api){ for (const f of BIND) f(api); }
// every frame of a mission: def, i, the objective it is on (or on its way to) · live: it has begun
export function updateTrooperStory(dt, def, i, live, guest){ updateMidnight(def, i, dt, live, guest); updateRamp(def, i, dt, live, guest); updateNoAnswer(def, i, dt, live, guest); updateCorps(def, i, dt, live, guest); updateWord(def, i, dt, live, guest); updateLiftDoor(def, i, dt, live, guest); updateList(def, i, dt, live, guest); }
export function clearTrooperStory(){ for (const f of CLEAR) f(); }
// the dev console's and the tests' skip: true if there was a piece of it to put away
export function skipTrooperStory(kind){ const f = { brothers: skipMidnight, ramp: skipRamp, loose: skipNoAnswer, corps: skipCorps, word: skipWord, liftdoor: skipLiftDoor }[kind]; if (f) f(); return !!f; }
export const trooperSpot = (o) => ({ brothers: midnightSpot, ramp: rampSpot, loose: looseSpot, corps: corpsSpot, liftdoor: liftDoorSpot }[o.kind] || (() => null))(o);
export const trooperFrac = (o) => ({ brothers: midnightFrac, ramp: rampFrac, loose: looseFrac, corps: corpsFrac, word: wordFrac, liftdoor: liftDoorFrac }[o.kind] || (() => 0))(o);
// a duel that ends with him getting away: true if what comes after it is played (it is told where he stood)
export const trooperEscape = (def, next, p) => !!next && next.kind === 'ramp' && rampStart(next, p);
// tests and pictures (window.GAME.trooper)
export const trooperApi = { midnight: midnightState, ramp: rampState, noAnswer: noAnswerState, corps: corpsState, word: wordState, liftDoor: liftDoorState, list: listState, wear: wearSide };

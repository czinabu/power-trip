// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// EVERY HERO'S BENCH, in one place: the Jedi's SABER WORKBENCH (data/saber-parts.js), the trooper's ARMORY LOCKER
// (data/trooper-locker.js) and the Mando's BESKAR FORGE (data/beskar-forge.js). Each is a list of rows of earned parts,
// and each has ONE row whose part is a capped sidegrade on the hero's own numbers (SIDE_ROW; game/saber-bench.js fits it).
// game/profile.js hands out every hero's parts from here; ui/kitbench.js and ui/workbench.js show them.
// Leaf data only (but game/not-yet.js, asked when used): data/customize.js and the model read this while the modules load.
import { BENCH } from './saber-parts.js';
import { LOCKER } from './trooper-locker.js';
import { FORGE } from './beskar-forge.js';
import { finishRow } from './places.js';
import { tallyRow } from './assignments.js';
import { shownPart } from '../game/not-yet.js';

export const BENCHES = { jedi: BENCH, trooper: LOCKER, mando: FORGE };
const allOf = (hero) => BENCHES[hero] || BENCH;
// (the Mando's jetpack pieces are left out until his story has given him one: game/not-yet.js)
export const benchOf = (hero) => hero !== 'mando' ? allOf(hero) : allOf(hero).map(r => r.parts.every(p => shownPart(r.id, p.id)) ? r : { ...r, parts: r.parts.filter(p => shownPart(r.id, p.id)) }).filter(r => r.parts.length);
// the row whose part changes the hero's numbers (its parts each carry `fx`)
export const SIDE_ROW = { jedi: 'saber', trooper: 'pack', mando: 'forged' };
export const sideParts = (hero) => (allOf(hero).find(r => r.id === SIDE_ROW[hero]) || { parts: [] }).parts;
// THE ROWS THAT ARE EARNED BUT SIT IN APPEARANCE, not on a bench: a mastered place's finish (data/places.js) and what
// finished assignments hang on the belt (data/assignments.js). They are won, told,
// pictured and kept exactly as a bench's parts are
const LOOKS = Object.fromEntries(Object.keys(BENCHES).map(h => [h, [finishRow(h), tallyRow(h)]]));
export const lookRowsOf = (hero) => LOOKS[hero] || LOOKS.jedi;
export const inAppearance = (hero, row) => lookRowsOf(hero).some(r => r.id === row);
// a row of either kind by its id, and one part of it
export const partRow = (hero, id) => [...allOf(hero), ...lookRowsOf(hero)].find(r => r.id === id);
export const partOf = (hero, row, id) => ((partRow(hero, row) || {}).parts || []).find(p => p.id === id);
// every earnable part of a hero, as [row id, part] (game/profile.js announces each once)
export const earnableOf = (hero) => [...benchOf(hero), ...lookRowsOf(hero)].flatMap(r => r.parts.filter(p => p.earn).map(p => [r.id, p]));
// what each bench is called, on its screen, on the menu button and on the card that hands a part over
export const BENCH_NAME = { jedi: 'SABER WORKBENCH', trooper: 'ARMORY LOCKER', mando: 'BESKAR FORGE' };
export const BENCH_BUTTON = { jedi: 'SABER', trooper: 'LOCKER', mando: 'FORGE' };
export const BENCH_KICKER = { jedi: 'FOR YOUR SABER', trooper: 'FOR YOUR LOCKER', mando: 'FROM THE FORGE' };

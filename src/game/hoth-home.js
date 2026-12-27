// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT HOTH LEAVES YOU (data/missions-hoth.js): once the White Field is won the teacher you found lives in your hub, and takes a place
// in the squad you call (allies/squad.js), and so do the wounded you got across. Kept on the hero's profile: `hoth`, the most groups
// brought home in one battle. A story chapter never has her: they are set before it.
import { G, shared } from '../state.js';
import { profileOf, saveProfile, sideWon } from './profile.js';
import { THREL_ALLY } from '../data/threl.js';

const HOME = new Set();   // the stretches whose people got home in this battle, as this screen saw it (game/twists/crossing.js)
export const crossedHome = () => [...HOME].sort();
export const resetCrossing = () => HOME.clear();
export const noteCrossed = (i) => HOME.add(i);

export const HOTH_WON = 'side:white-field';
export const threlHome = (hero = G.hero) => sideWon(HOTH_WON, hero);
export const groupsHome = (hero = G.hero) => threlHome(hero) ? profileOf(hero).hoth || 0 : 0;
export function noteHoth(){ const p = profileOf(), n = crossedHome().length; if (n > (p.hoth || 0)){ p.hoth = n; saveProfile(); } }
// who else answers when this hero calls a squad: [{ def, at: where in the roster }]
const HERS = { underice: 1, whitefield: 1 };   // (…nor do her own two maps, where she is somebody you find)
export const recruits = () => threlHome() && !(G.chapter >= 0) && !(G.mission && HERS[shared.arenaLevel && shared.arenaLevel.layout]) ? [{ def: THREL_ALLY, at: G.hero === 'trooper' ? 3 : 0 }] : [];
export const RECRUIT_DEFS = [THREL_ALLY];

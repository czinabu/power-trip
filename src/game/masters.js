// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MASTERS (data/teachings.js): which of them the story has reached, and who is waiting to teach this hero. What has
// been learned and picked is game/teachings.js (apart, so the powers can read it without pulling the story in).

import { teachingsOf, KILLED, LAST } from '../data/teachings.js';
import { chapterReached, refreshSandboxScope } from './sandbox-unlocks.js';
import { learned } from './teachings.js';
import { taleOf } from './keepsakes.js';

// (one already learned stays theirs, wherever the story has got to: a new campaign, or a lesson taken before its chapter moved)
export const masterMet = (t) => learned(t.id) || chapterReached(t.at) && (taughtBy(t) !== LAST.by || chapterReached(LAST.at));
// who teaches it: the master, or whoever took it up if the story killed them (data/teachings.js heirs)
const lives = (who, hero) => taleOf(hero).picks[KILLED[who]] !== 'struck';
export const heirUp = (t) => !!t && !!t.heirs && !lives(t.by, t.hero);
export const taughtBy = (t) => heirUp(t) ? t.heirs.find(who => lives(who, t.hero)) || LAST.by : t.by;
// each master of this hero's: { t, met, learned }
export function mastersOf(hero){ refreshSandboxScope(); return teachingsOf(hero).map(t => ({ t, met: masterMet(t), learned: learned(t.id) })); }
export const mastersWaiting = (hero) => mastersOf(hero).filter(m => m.met && !m.learned).map(m => m.t);

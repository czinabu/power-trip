// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MASTERS (data/teachings.js): which of them the story has reached, and who is waiting to teach this hero. What has
// been learned and picked is game/teachings.js (apart, so the powers can read it without pulling the story in).

import { teachingsOf } from '../data/teachings.js';
import { chapterReached, refreshSandboxScope } from './sandbox-unlocks.js';
import { learned } from './teachings.js';

// (one already learned stays theirs, wherever the story has got to: a new campaign, or a lesson taken before its chapter moved)
export const masterMet = (t) => chapterReached(t.at) || learned(t.id);
// each master of this hero's: { t, met, learned }
export function mastersOf(hero){ refreshSandboxScope(); return teachingsOf(hero).map(t => ({ t, met: masterMet(t), learned: learned(t.id) })); }
export const mastersWaiting = (hero) => mastersOf(hero).filter(m => m.met && !m.learned).map(m => m.t);

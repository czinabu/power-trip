// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT EACH THING PAYS, AND HOW IT READS: the rank XP every payment is worth, in one table (game/profile.js earn), and its
// line on the results screen (ui/payoff-ui.js) and on a mission's card (game/next-up.js winPays). Edit the words freely; the
// numbers are data/profile.js RANK_XP, data/ngplus.js NG_XP and data/medals.js MEDAL_XP.

import { RANK_XP } from './profile.js';
import { NG_XP } from './ngplus.js';
import { MEDAL_XP } from './medals.js';

export const WORTH = { ...RANK_XP, ngChapter: NG_XP.chapter, ngWon: NG_XP.won, 'medal-clear': MEDAL_XP.clear, 'medal-par': MEDAL_XP.par, 'medal-bonus': MEDAL_XP.bonus };

// the lines, in the order the results screen lists them. `many`: the words when it was paid more than once (the count goes
// after them). `first`: a first time, tagged as one, since it pays more than the next time will
export const PAID = [
  { id: 'won', say: 'Campaign beaten', first: true },
  { id: 'ngWon', say: 'NEW GAME+ beaten' },
  { id: 'wonAgain', say: 'Campaign beaten again' },
  { id: 'trial', say: 'Trial passed', first: true },
  { id: 'chapter', say: 'Chapter cleared', first: true },
  { id: 'ngChapter', say: 'NEW GAME+ chapter cleared' },
  { id: 'replay', say: 'Chapter cleared again' },
  { id: 'mission', say: 'Mission won', first: true },
  { id: 'missionAgain', say: 'Mission won again' },
  { id: 'side', say: 'Side mission won', first: true },
  { id: 'sideAgain', say: 'Side mission won again' },
  { id: 'bountyAlive', say: 'Bounty brought in alive', many: 'Bounties brought in alive', first: true },
  { id: 'bountyAliveAgain', say: 'Bounty brought in alive again', many: 'Bounties brought in alive again' },
  { id: 'bounty', say: 'Bounty brought in', many: 'Bounties brought in', first: true },
  { id: 'bountyAgain', say: 'Bounty brought in again', many: 'Bounties brought in again' },
  { id: 'assignment', say: 'Assignment finished' },
  { id: 'raid', say: 'Raid won', first: true },
  { id: 'raidAgain', say: 'Raid won again today' },
  { id: 'arcade', say: 'Challenge won' },
  { id: 'medal-par', say: 'Par time medal' },
  { id: 'medal-bonus', say: 'Bonus goal medal' },
  { id: 'wave', say: 'Wave cleared', many: 'Waves cleared' },
  { id: 'duel', say: 'Duellist beaten', many: 'Duellists beaten' },
  { id: 'form', say: 'Form mastery rank', many: 'Form mastery ranks' },
  { id: 'power', say: 'Mastery rank', many: 'Mastery ranks' },
  { id: 'holocron', say: 'Holocron found', many: 'Holocrons found' },
  { id: 'cave', say: 'Crystal cave harvested', many: 'Crystal caves harvested' },
  { id: 'beskar', say: 'Lost beskar recovered', many: 'Lost beskar recovered' },
  { id: 'lockbox', say: 'Lockbox opened', many: 'Lockboxes opened' },
  { id: 'tags', say: 'Fallen brother found', many: 'Fallen brothers found' },
  { id: 'cache', say: 'Supply cache opened', many: 'Supply caches opened' },
  { id: 'meditate', say: 'Meditation spot found', many: 'Meditation spots found' },
];

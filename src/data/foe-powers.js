// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE FORCE IN A DUELLIST'S HAND (Caleb, 2026-12-31; enemies/foe-cast.js runs it). Only those who have the Force (data/foe-force.js):
   an adept shoves you off when you crowd him; a knight, a master or a named one also drags you in from range and cuts as you arrive.
     · you see it coming: the off hand comes up open, a red ring, the DODGE alarm. His blade is not guarding while he does it
     · dash as it goes, or be out of the way of the hand · push him back (any shove of yours) and it breaks on him, wide open
       · cut him, or shoot him hard enough, and he loses it · a Barrier stops it
     · one of them at a time on each hero, and a breath between any two
     · how far it moves you is the gap between his Force Level and yours: never nothing, never across the room
   Not initiates, final bosses (they have powers of their own) or a lesson's sparring partners. In the practice ring the mirror has
   both, as you do there: they move you and score nothing (data/duel-mode.js force). */
export const FOE_POWERS = {
  rank: {   // what each may do · crowd: s you may stand on him before he has had enough · cd: × the rest between two of his own
    adept:  { moves: ['push'], crowd: 3, cd: 1.3 },
    knight: { moves: ['push', 'pull'], crowd: 2.4, cd: 1 },
    master: { moves: ['push', 'pull'], crowd: 1.9, cd: 0.85 },
  },
  mirror: { moves: ['push', 'pull'], crowd: 3, cd: 1.3 },   // the practice ring's
  first: [3, 6],        // s into the fight before he thinks of it
  rest: [11, 16],       // s between two of his own
  gap: 6,               // s on one hero between anybody's and the next
  diff: { padawan: 1.5, knight: 1, master: 0.9 },   // × both
  lock: 0.65,           // this share of the wind-up he still turns after you; then the hand is set, and a step aside is enough
  gap1: 0.12, k: [0.5, 1.6],   // the strength: 1 + gap1 for each level he is above you, inside k
  gunner: 0,            // the gap for a hero without the Force (the Mandalorian, the trooper): as if you were even
  break: 0.07,          // a cut always breaks it; shots do once they have taken this share of his health during it
  // near/far: how far off you may stand (m) · reach, arc: what the hand covers as it goes (m, rad either side) · dist: m, dmg: × his cut, both × the strength
  push: { near: 0, far: 3.2, wind: 0.5, reach: 4.4, arc: 0.8, dist: 3.4, time: 0.42, hop: 3, dmg: 0.3, rest: 0.25, miss: 1 },
  // to: how near he brings you · off: s you must have stood off · then: the cut's wind-up once you are there (s)
  pull: { near: 5, far: 11, wind: 0.75, reach: 13, arc: 0.17, to: 2.3, time: 0.4, hop: 2, dmg: 0.12, off: 0.9, then: 0.5, rest: 0.4, miss: 1.1 },
};

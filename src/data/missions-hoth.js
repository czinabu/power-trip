// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NEVER UP, and THE WHITE FIELD: the rescue under the ice on Hoth and the battle to walk out of it, one after the other. They are
// handed out as side missions once a hero's own story has ended (data/side-quests.js), and the second opens when the first is won.
//
// The hook was there all along: a holocron in the trench says "If the line falls, take them deeper. Never up." (data/secrets.js), and
// the children's old teacher is mentioned at the end of the Jedi's Hoth and never named. She took the ones who could not run deeper.
// Eight years after the Order, a listening post hears tapping.
//
// KEPT OUT OF IT, on purpose: Ilsa and Vexis (what became of them is the player's own choice), Vael, and the Ledger.
// Fields are data/missions.js's. The kinds of the first: game/heavy-door.js. `folk`: people who are only there (game/finding.js).
// The second is a moving front (data/front.js FRONTS.whitefield) with a twist of its own (game/twists/crossing.js).

import { UNDERICE_SPOTS as U } from '../world/arenas/underice.js';
import { WHITEFIELD_SPOTS as W } from '../world/arenas/whitefield.js';
import { BATTLE_MAPS } from './battlemaps.js';
import { TEACHER, THREL_ALLY } from './threl.js';
import { hersOr as kast } from './after-kast.js';

const all = (v) => ({ jedi: v, mando: v, trooper: v });
const CROSS = 'CORPORAL DUNN';               // the clone who has kept the wounded alive
const threl = (say) => ({ who: TEACHER, say }), dunn = (say) => ({ who: CROSS, say });


export const HOTH_MISSIONS = {
  // ---------------- UNDER THE ICE ----------------
  underice: {
    id: 'underice', title: 'NEVER UP', campaignOnly: true,
    blurb: 'follow the tapping down into the old tunnels, and find out who it is',
    level: { name: 'MISSION — UNDER THE ICE ON HOTH', sub: 'The enclave\'s old cellars, eight years shut. Somebody is tapping.',
             arena: 52, arenaZ: 120, floor: 0x5c78a4, fog: 0x2c4470, sky: 0x1c3058, layout: 'underice', jetCeiling: 11, waves: [], hazards: {} },
    start: U.start, kit: 5, squadCap: 2,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    routes: false,
    folk: [ { who: TEACHER, at: U.teacher }, { who: CROSS, at: [-9.6, -33, 1.2] }, ...U.cots.slice(1).map(([x, z], i) => ({ who: 'WOUNDED CLONE', at: [x, z - 0.95, Math.PI], lie: 0.62, seed: i })) ],
    objectives: [
      { kind: 'advance', title: 'FOLLOW THE TAPPING', status: 'GO DEEPER', dist: 60,
        say: all('Go quietly. The Empire holds the old base over your head, and its patrols have found the way down.'),
        task: all('Follow the tapping down through the tunnels'),
        twist: { kind: 'tapping', at: [0, 1.2, -16], every: 7 },
        groups: [ { group: { grunt: 2, blaster: 1 }, spots: U.patrol },
                  { group: { grunt: 2, blaster: 3 }, spots: U.stores.slice(0, 5), z: 20, line: 'A PATROL IN THE STORES' },
                  { group: { officer: 1, phalanx: 1, grunt: 2 }, spots: U.stores.slice(4), z: 2 } ],
        lines: [ { z: 40, say: all('There. Three taps, and three more. That is no machine.') }, { z: 14, say: all('It is coming from behind the far door.') } ],
        clearLine: 'QUIET AGAIN · LISTEN', to: [0, -11.4], r: 3.4 },
      { kind: 'heavydoor', title: 'THE DOOR THAT NEEDS TWO', start: [0, -4, Math.PI], dist: 10,
        say: all('That door was built to be raised from one side and locked from the other. It will not stay up by itself.'),
        task: all('Raise the door and stay under it until it is locked'),
        at: U.door, r: 4.6, lock: U.lock, lift: 5, work: 17,
        words: { mate: ['HOLD IT UP', '%n goes through to set the lock.'], party: ['HOLD IT UP', 'One of you stay under it. The other goes through, to the lamp on the right.'],
                 alone: ['HOLD IT UP', 'Somebody on the other side is limping to the lock.'], go: 'I\'LL GET THE LOCK. DON\'T LET GO.' },
        waves: [ { t: 3, group: { grunt: 3 }, spots: [[-6, 21], [-7, 23]], line: 'THEY HEARD THE DOOR' }, { t: 11, group: { blaster: 2, grunt: 2 }, spots: [[-6, 21], [-4, 23]] } ],
        doneLine: 'THE DOOR IS LOCKED OPEN', doneSub: 'Somebody is standing in the light.', scene: 'threl-found', sceneAt: [U.teacher[0], U.teacher[1]] },
      { kind: 'relay', title: 'CALL FOR SHIPS', start: [0, -24, Math.PI], dist: 12,
        say: all('Their transmitter still has power. If any of their old legion is in this system, it will come. Keep it on the air.'),
        task: all('Stay by the transmitter until the call is through'),
        at: U.relay, r: 6.5, time: 46, awayRate: 0.35, status: 'THE CALL IS GOING OUT',
        chat: [ { when: 1.5, lines: [threl('They will hear that upstairs. They have been listening for eight years.')] },
                { when: 15, lines: [kast('This is Kast. Say that again. Say the names again.', 'Say that again. Say the names again.')] },
                { when: 24, lines: [dunn('Rear guard, Hoth. Nine of us left. Sorry we\'re late.')] },
                { when: 33, lines: [kast('I wrote to your brothers. I told them how you died.', 'The General wrote to all of us. She told us how you died.'), kast('Hold on. I am bringing everyone I have.', 'Hold on. We are coming. All of us.')] } ],
        waves: [ { t: 6, group: { grunt: 3, blaster: 1 }, spots: U.shafts.slice(0, 1), line: 'THEY\'RE COMING DOWN THE SHAFT' },
                 { t: 17, group: { grunt: 2, blaster: 2 }, spots: U.shafts.slice(1, 2), line: 'THE OTHER SHAFT' },
                 { t: 29, group: { grunt: 3, blaster: 1, lancer: 1 }, spots: U.shafts.slice(0, 2), line: 'BOTH SHAFTS' },
                 { t: 40, group: { phalanx: 1, grunt: 2, blaster: 2 }, spots: U.shafts.slice(0, 2) } ],
        doneLine: 'THEY ARE COMING', doneSub: 'There is only one way out of here with wounded. Up.' },
    ],
    done: all('They cannot be carried out the way you came. When the ships land, you go up, and through whatever is standing there.'),
  },

  // ---------------- THE WHITE FIELD ----------------
  whitefield: {
    id: 'whitefield', title: 'THE WHITE FIELD', campaignOnly: true,
    blurb: 'three groups of wounded, three stretches of open snow, and the base behind them',
    level: { ...BATTLE_MAPS.whitefield.level, name: 'MISSION — THE WHITE FIELD OF HOTH', sub: 'Three groups of wounded under the snow, and an army standing on it.' },
    start: W.allyStart, kit: 5,
    grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] },
    squad: 2, battle: true,
    guests: [ { ...THREL_ALLY, joins: { at: 2, from: [3, -78], line: 'Eight years I told them never up. Let me finish the lesson.' } } ],
    objectives: [
      { kind: 'front', map: 'whitefield', title: 'BRING THEM OVER THE SNOW',
        say: all('Three shafts, three groups of wounded. Push the line past a shaft and they can come up behind it. They have to cross all that snow to the ships.'),
        task: all('Push each stretch past its shaft, and keep it while the wounded cross'),
        twist: { kind: 'crossing', line: 2, shafts: W.shafts, ships: [[-22, 90], [2, 90], [22, 90]], time: 34, count: 3, rise: true,
                 chat: { first: [kast('There they are. All of you, on that line. Nobody gets past it.', 'There they are. On that line, brothers. Nobody gets past it.')], home: [[dunn('First of us aboard.')], [kast('That is two. I can see their faces from here.', 'That is two. I know that one. I know that one!')], [kast('That is every name. Every one.', 'That is every name. She should have seen this.')]],
                         lost: [kast('We lost them. Remember the shaft they went back down. I am not finished with it.', 'We lost them. Remember the shaft they went back down. We are not finished with it.')] } },
        doneLine: 'THE FIELD IS YOURS', doneSub: 'Now the base, before they send for more.' },
      { kind: 'capture', title: 'TAKE THE GATE GUNS', start: [0, -46, Math.PI], music: 'battle',
        say: all('Those guns at the gate can still reach the ships. Take both.'),
        task: all('Take both gun posts at the gate'),
        posts: [ { at: W.posts[0], guards: { phalanx: 1, grunt: 2, blaster: 1 } }, { at: W.posts[1], guards: { officer: 1, grunt: 2, blaster: 2 } } ],
        r: 5.5, time: 9, squadRate: 0.6, perMate: 0.15, trickle: { every: 13, cap: 7, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI + 0.5, -0.5], aggro: 9,
        doneLine: 'THE GUNS ARE QUIET', doneSub: 'Somebody is walking out into the yard.' },
      { kind: 'duel', title: 'FACE THE COMMANDER', start: [0, -74, Math.PI],
        say: all('That is the one who has held this place for eight years, and never knew what was under it.'),
        task: all('Win the duel in the yard'),
        foe: 'duelist', name: 'COMMANDER HADRAK', kicker: 'THE BASE\'S COMMANDER', hp: 4.6, dmg: 1.15, scale: 1.1, tint: 0x5c6880, at: [0, -92],
        line: all('Eight years. Under my own floor.'), rage: 0.45, trickle: { every: 15, cap: 3, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI + 0.5, -0.5] },
    ],
    done: all('The base is taken, and Hoth is quiet. They walked out into the light on their own feet, those who could.'),
  },
};

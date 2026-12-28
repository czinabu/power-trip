// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE GARRISON TURNS (docs/level-design.md, "The red canyons of Kesh"). Three things keep two thousand men sat round their fires: brothers
   still walking the canyons, a list nobody will read out, and a captain who means to make the spire talk again. See to any two and a man
   who has waited eight years will stop waiting. The captain, if he was seen to, is not there on the night.
   What is only done here: a clone who is beaten goes to his knees, and somebody can tell him it is over (game/kesh-turn.js). */
import { CUTS, SPIRE } from './zone-kesh.js';

/* TELLING HIM: when he goes to his knees, and how long he stays there before he makes up his own mind */
export const TURN = {
  at: 0.3, time: 14,       // a blow that leaves him under this share of his health · s
  officer: 26,             // m: he will not, with an officer this near and still on his feet
  words: { jedi: 'TELL HIM IT IS OVER', mando: 'TELL HIM TO GO HOME', trooper: 'TELL HIM, BROTHER TO BROTHER' },
  tip: ['BEATEN, THEY KNEEL', 'With no officer near, a beaten man goes to his knees. F tells him it is over, and he walks home.'],
  knelt: ['I do not... what are we doing?', 'Good soldiers... good soldiers...', 'Who gave that order?', 'I am so tired.'],
  home: ['How long has it been?', 'Is there anything to eat?', 'Are the others there?', 'Nobody told me. Nobody told me.'],
  walk: { pace: 1.7, far: 70, most: 6 },   // m/s · m he goes before he is let out of sight · how many at once
};

/* THE NIGHT THEY WALK OUT: the road over the pass, end to end, and how they go along it */
export const NIGHT = {
  road: [[0, 14], [0, 58], [4, 98], [-6, 122], [-8, 140], [0, 166], [2, 190]],
  pace: 1.9, gap: 4.4, side: 1.15, pass: [-4, 118], wake: 40, rest: 3,   // m/s · m between one pair and the next · m each keeps from the middle
  ships: { every: 17, first: 9, climb: 26 },   // s between one gunship and the next · to the first · it is in sight
};

const west = [CUTS.slot[0][0] - 16, CUTS.slot[0][1] + 7], east = [CUTS.well[0][0] + 26, CUTS.well[0][1] + 9];
export const KESH_QUESTS = [
  { id: 'friend', title: 'A FRIEND ASKS', kicker: 'A THOUSAND FIRES',
    giver: { name: 'THE COOK', at: [11.4, 27.6], face: 0.9, clone: true, hair: 0x8d8983, beard: 'full',
      small: ['Ration paste again. The new recruits get meat. We get what the new recruits sent back.', 'There were two thousand of us here once. I still make too much. I do not know how to make less.'] },
    ask: 'Four of mine are still up at the last camp, walking a line nobody drew. I send food. It comes back. Do not kill them. Put them on their knees if you must, and then say it is over. I do not think anyone ever has.',
    doneBy: { home: 'All four. Look at them eat. I made too much every night for eight years, and tonight it was not enough.', lost: 'Not all of them, then. ...No. You went. I only ever sent food. Sit down, there is a place.' },
    steps: [
      { kind: 'sway', at: [-176, 128], foes: ['blaster', 'grunt', 'blaster', 'grunt'], task: 'Beat the cook\'s squad to their knees, and tell each man it is over' },
      { kind: 'back', task: 'Back to the cook' },
    ] },
  { id: 'names', title: 'THE SIXTY-ONE', kicker: 'A THOUSAND FIRES',
    giver: { name: 'A MAN WHO CANNOT SLEEP', at: [-19.2, 23.4], face: -0.8, clone: true, hair: 0x4a4038, beard: 'stubble',
      small: ['The spire went quiet and I heard myself think. First time in eight years. I did not much like what I heard.', 'Nobody talks about it. Look at them. You can see every one of them not talking about it.'] },
    ask: 'Sixty-one of us said no, and said it out loud. They were put in the stockade, and one morning they were gone. Shipped home, we were told. We do not have a home. I want to know. I think we all already do.',
    done: 'He read out every name. It took a while. Nobody told them to stand up for it, and there was not a man left sitting.',
    steps: [
      { kind: 'clear', at: [150, -106], foes: ['blaster', 'officer', 'grunt', 'blaster', 'grunt'], task: 'Get past the guard on the stockade' },
      { kind: 'take', at: [[139, -122]], name: 'DUTY LOG', verb: 'TAKE THE DUTY LOG', task: 'Find the stockade\'s duty log' },
      { kind: 'take', at: [[122, -168], [113, -190], [101, -205]], name: 'HELMET', verb: 'READ THE NAME INSIDE', task: 'Follow the log down the gully to the shore',
        says: ['A helmet, half buried. There is a name inside, and a small drawing of a fish.', 'Eleven more, in a row. Somebody set them all to face the water.', 'The rest. The log says: discharged, on the Marshal\'s order. It gives a time. It does not say anything else.'] },
      { kind: 'back', task: 'Take the names back to the man who cannot sleep' },
    ] },
  { id: 'voice', title: 'THE VOICE IN THE SPIRE', kicker: 'THE DEAD SPIRE',
    giver: { name: 'THE LOOKOUT', at: [-26, -182], face: 2.7, clone: true, hair: 0x2a2220, beard: 'stubble',
      small: ['I used to watch the lights on that thing. Now I watch the water.', 'It still hums if you put your helmet to it. Only the wind. I checked. I check most nights.'] },
    ask: 'Captain Rusk is taking cells out of the walkers. Three so far. He means to light that thing up again and let it tell us what to do. The bad part is how many would be glad of it.',
    done: 'I put my helmet to it just now. Nothing. Not even the wind. I think I will take a night off.',
    steps: [
      { kind: 'clear', at: [-140, -98], foes: ['blaster', 'officer', 'grunt', 'grenadier', 'blaster', 'grunt'], task: 'Stop Captain Rusk at the motor pool' },
      { kind: 'take', at: [[-158, -94], [-131, -108], [-154, -118]], name: 'POWER CELL', verb: 'TAKE THE CELL', task: 'Take back the walkers\' power cells' },
      { kind: 'work', at: [{ x: SPIRE.x - 18, z: SPIRE.z + 14, r: 3.4, what: 'burnspire', time: 3 }], task: 'Burn out the spire\'s last relay' },
      { kind: 'back', task: 'Tell the lookout it is done' },
    ] },
  // THE ENDING. Any two of the three will open it
  { id: 'quiet', title: 'ALL QUIET ON KESH', kicker: 'A THOUSAND FIRES',
    needs: { of: ['friend', 'names', 'voice'], n: 2, until: 'The Marshal said wait for orders. So we wait. What do you do, if nobody ever comes and tells you to stop?' },
    giver: { name: 'A MAN STILL WAITING', at: [-59, -5.2], face: -2, clone: true, helm: true, small: ['It has been a good while now.'] },
    ask: 'He is not coming back, is he. No. ...There are gunships with fuel in them, and Imma\'s people know a place that is not on a chart. Sound the muster. If they stand up, hold the pass till they are through it. The ones who still believe will come to stop them.',
    done: 'Kesh garrison. All quiet, nothing to report. ...That is all they ever wanted to hear. We can say it for as long as they like.',
    steps: [
      { kind: 'work', at: [{ x: -13, z: 6, r: 3, what: 'muster', time: 2.4 }], task: 'Sound the muster at the middle of the camp' },
      { kind: 'leave', at: NIGHT.pass, task: 'Hold the pass while they walk out', wait: 'Get ahead of them, to the pass', fewer: 'voice',
        bands: [ { at: west, foes: ['blaster', 'grunt', 'grunt', 'blaster'] }, { at: east, foes: ['grunt', 'blaster', 'grenadier', 'blaster', 'grunt'] }, { at: west, foes: ['officer', 'grunt', 'blaster', 'blaster', 'sniper', 'grunt'], less: ['grunt', 'blaster', 'blaster', 'grunt'] } ] },
      { kind: 'back', task: 'Back to the man who was waiting' },
    ],
    choice: { title: 'WHO ANSWERS THE RADIO', lines: ['The Empire calls every tenth day, to hear that nothing has happened. Somebody has to stay and tell it so.', 'There are men at the last fire who have not gone yet. They are looking at you.'],
      options: [ { key: 'ask', side: 'light', label: 'ASK WHO WANTS TO', line: 'Eleven hands go up. They will take it in turns, and they have already started arguing about the rota.' },
                 { key: 'order', side: 'dark', label: 'ORDER ONE TO STAY', line: 'He says yes, at once, and he looks relieved. That is the worst part of it.' } ] } },
];
/* once they have gone: hardly anybody out there, and what the few who stayed have to say */
export const AFTER = {
  threat: { trail: { tier: 1, n: 2, foes: ['blaster', 'grunt'], first: 40, rest: 260 }, pool: { tier: 1, n: 2, foes: ['blaster', 'grunt'], first: 40, rest: 260 } },
  say: { gate: ['I drew the night watch. I asked for it. It is different when you ask for it.', 'Imma\'s grandchildren light the fires. Every one, every night. From up there you would swear we never left.'],
    elder: ['They took my sister\'s ladder with them. For luck, they said. I have never been so pleased to be robbed.', 'My grandchildren keep the fires. A thousand of them. They think it is a game, and I have told them that it is.'] },
};

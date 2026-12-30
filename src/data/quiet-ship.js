// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE QUIET SHIP: chapter 1 of CROSSED OUT (data/campaign-six.js). A prison ship that is on no list, nine children in its cells, and you
// with a red blade. They are afraid of you, and they are right to be: nobody else has ever come through that door for their good.
// Played by game/quiet-ship.js on its own plan of the ship (world/arenas/recuts/quiet-ship.js; the places are CUT_SPOTS.quiet).
//
// The children walk only while your blade is out and nobody is shooting. Light it, or let a guard close, and they run back and get
// down. Nothing on the ship can hurt them, and in the end they come whatever you do, so nobody is ever stuck here.

import { CUT_SPOTS } from './recuts.js';

export const QUIET_ID = 'quiet-ship';
const P = CUT_SPOTS.quiet, VEXIS = 'DARTH VEXIS', YOU = 'YOU', KEEPER = 'THE KEEPER';
const say = (who, line) => ({ who, say: line });

export const WALK = {
  speed: 3.1, back: 4.6, flee: 7,       // m/s to the ship, m/s away from the blade, and how far they go before they get down
  leash: 24, fear: 12, foe: 13,         // m: how far ahead of you they'll go · how near a lit blade frightens them · and a guard
  gap: 1.25, side: 0.55, r: 6,        // m between one and the next, off to a side, and how near you hold a hand out
  calm: 0.9, nag: 26, patience: 20,     // s from the blade going out until they come · s until they'd come to a lit one anyway, in the cell and on the way
  ambush: 0.24,                         // how far along the way each lot of them is when the guard comes
  groups: [ { grunt: 2, blaster: 2 }, { grunt: 2, blaster: 1, lancer: 1 }, { grunt: 3, blaster: 1, officer: 1 } ],
};

export const HUD = {
  title: 'BRING THEM TO YOUR SHIP',
  call: 'HOLD OUT A HAND TO THEM', lit: 'THEY ARE AFRAID OF THE BLADE · PUT IT AWAY', guards: 'THE GUARDS FIRST', come: 'THEY ARE COMING WITH YOU · STAY CLOSE', far: 'THEY WON\'T GO ON WITHOUT YOU',
  tell: ['THEY ARE AFRAID OF YOU', 'Put your blade away'],
};
export const WORDS = {
  // the first time one of them sees it lit
  fear: [say('BEX', 'It\'s one of them! It\'s one of them!')],
  blocks: [
    [say('HARL', 'Please don\'t. We were quiet. We were good.'), say(YOU, 'The door is open.'), say('ONA', 'It was open last time too. That was a trick.'), say(YOU, 'Then stay. I am going that way.')],
    [say('IVO', 'Is it red because you killed somebody with it?'), say(YOU, 'Yes.'), say('RUA', 'Can you keep it off?'), say(YOU, 'Until somebody makes me light it.')],
    [say('SEFA', 'Wen says you aren\'t with them.'), say(YOU, 'How does Wen know?'), say('WEN', 'You looked at the door before you looked at us.')],
  ],
  // the second time the guards come down on them, with Wen there to see it
  brave: [say('WEN', 'Stop running. It isn\'t for us. Look at it. It\'s for them.')],
  half: [say(VEXIS, 'You are slow today.'), say(YOU, 'They are small.')],
  all: [say(YOU, 'That is nine.')],
};

// at the foot of the ramp, once it is over. Its frame: the ramp's foot, +z to the deck
export const RAMP_SCENE = {
  at: { x: P.ramp[0], z: P.ramp[1] + 1.2, yaw: 0 },
  you: [0.25, null, 2.5, Math.PI], party: [[2.4, null, 3], [-2.2, null, 3.2], [0, null, 4.4]], out: [0.25, 2.5, 0], gap: 0.55,
  wen: [0, 0.35, 0], peek: [[-1.0, -1.7, 0.3], [0.85, -2.1, -0.25]],   // Wen, and the two who come back down to look
  shots: {
    wide: { from: [4.4, 1.9, 3.4], to: [0.1, 1.25, 1.1], fov: 46, push: 0.06 },
    wen: { from: [0.95, 1.5, 1.75], to: [-0.02, 1.12, 0.3], fov: 34, push: 0.07 },
    you: { from: [-0.75, 1.25, -0.45], to: [0.25, 1.95, 2.45], fov: 38, push: 0.05 },
    low: { from: [-0.75, 1.25, -0.45], to: [0.25, 1.4, 2.4], fov: 38, push: 0.05 },
    out: { from: [-3.2, 2.5, 6.6], to: [0.3, 1.5, 0], fov: 44, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.6 },
    { shot: 'wen', who: 'WEN', say: 'Are you a Jedi?' },
    { shot: 'you', who: YOU, say: 'No.', gap: 0.7 },
    { shot: 'wen', who: 'WEN', say: 'Your sword is the same colour as the alarm.' },
    { shot: 'you', who: YOU, say: 'I know.', gap: 0.7 },
    { shot: 'wen', who: 'WEN', say: 'I\'m Four. They count you when you come aboard.' },
    { shot: 'wide', act: 'kneel', for: 1.5 },
    { shot: 'low', who: YOU, say: 'What were you before they counted?', gap: 0.5 },
    { shot: 'wen', who: 'WEN', say: 'Wen.' , gap: 0.5 },
    { shot: 'low', who: YOU, say: 'Then you are Wen.', gap: 0.5 },
    { shot: 'wen', who: 'WEN', say: 'What were you?', gap: 1.1 },
    { shot: 'low', for: 1.9 },
    { shot: 'low', who: YOU, say: 'Get inside, Wen.', act: 'in', gap: 0.6 },
    { shot: 'out', act: 'stand', for: 1.4 },
    { shot: 'out', who: VEXIS, say: 'How many?' },
    { shot: 'out', who: YOU, say: 'Nine.', gap: 0.7 },
    { shot: 'out', who: VEXIS, say: 'Good. Bring them home.', gap: 1.0 },
  ],
};

export const QUIET_MISSION = {
  id: QUIET_ID, title: 'THE QUIET SHIP', heroes: ['jedi'], story: 'crossed', order: 1, rank: 1, campaignOnly: true, routes: false,
  blurb: 'a prison ship that is on no list has nine children in it. They are afraid of you, and they have reason to be',
  level: { name: 'CROSSED OUT — THE QUIET SHIP', sub: 'On no list, and answering no calls', arena: 84, floor: 0x6a7078, fog: 0x1c1216, sky: 0x020308, layout: 'frigate', cut: QUIET_ID, waves: [], hazards: {} },
  start: P.start, kit: 1,
  objectives: [
    { kind: 'sabotage', title: 'OPEN THE CELLS', music: 'infiltrate', consoleName: 'CELL LOCK', consoleDone: 'OPEN', doneLine: 'THE CELLS ARE OPEN', doneSub: 'Nobody has come out.',
      say: 'Three blocks, with a lock on each. Opening one will wake the ship. Let it.',
      task: 'Open the three cell blocks', r: 2.6, time: 5.5,
      consoles: [ { at: P.locks[0], guards: { grunt: 2, blaster: 1 } }, { at: P.locks[1], guards: { grunt: 1, blaster: 2 } }, { at: P.locks[2], guards: { grunt: 2, lancer: 1 } } ],
      trickle: { every: 16, cap: 5, group: { grunt: 1, blaster: 1 } }, from: [-Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5] },
    { kind: 'nine', title: HUD.title, music: 'calm', start: [0, 6, 0],
      say: 'They will not thank you. Bring them anyway.', task: 'Bring all nine children to your ship' },
    { kind: 'duel', title: 'FACE THE KEEPER', music: 'duel', start: [0, -27, 0],
      say: 'There is still somebody aboard.', task: 'Get past the ship\'s keeper', enter: 'The lift at the end of the hall is coming down.',
      foe: 'brute', name: KEEPER, kicker: 'OF A SHIP ON NO LIST', line: 'Nobody is looking for them. That is the whole point of this ship.',
      hp: 2.6, dmg: 1.05, scale: 1.24, tint: 0x8a1c1c, at: [0, -9], rage: 0.4 },
    { kind: 'counted', title: 'GET ABOARD', music: 'calm', task: 'Get aboard' },
  ],
  done: 'Nine of them, and not one of them is on any list.',
};

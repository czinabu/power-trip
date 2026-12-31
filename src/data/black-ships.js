// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BLACK SHIPS: chapter 13 of CROSSED OUT (data/campaign-six.js), for a Six who went back (`wall: back`). Played by game/black-ships.js
// on the ground of the ash road (data/ash-road.js), at night, with the gate behind you this time.
//
// It is the second night of three. The Empire has worked out what the empty beds were, and it comes for the nine. Six sinks the stones
// that the children walked over, holds the gate, and tries to pull a ship out of the sky. It is too big for one. Nobody asks the children
// to help, and they come out and do it, and there were people in it. The chapter doesn't say that they were wrong to, or that it is all right.
//
// Later chapters must agree with: Vexis came back, and a night EARLY (Vael came three years late, and Vexis himself once stood outside a
// wall for twenty-seven nights and did not knock). Everybody goes to Exegol: the small ones sit two to a seat, which nobody had asked them.
// So nobody ever had to be left, and One and Vexis both know it now. The house is empty, and its lamp was left burning. The ship is in the river.

import { CUT_SPOTS } from './recuts.js';

export const SHIPS_ID = 'black-ships';
const P = CUT_SPOTS.ash, VEXIS = 'DARTH VEXIS', YOU = 'YOU', SHIP = 'THE BLACK SHIP', TOVE = 'TOVE', CLERK = 'THE CLERK';
const say = (who, line, o) => ({ who, say: line, ...o });

export const HUD = {
  out: 'SOMEBODY IS ON THE ROAD', stones: 'SINK THE STONES', back: 'GET BACK TO THE GATE', lamp: 'SEFA IS AT THE WINDOW',
  gate: 'THE GATE', cut: 'THEY ARE CUTTING THROUGH IT', held: 'NINE OF THEM ARE HOLDING IT', next: 'LISTEN FOR WHERE THEY COME FROM', hands: 'DOV HAS SOMETHING FOR YOU',
  pull: 'PULL IT DOWN', dark: 'IT CAN\'T SEE YOU · PULL', light: 'IT SEES YOU · LET GO AND RUN', all: 'ALL OF YOU · DON\'T LET GO',
};
/* THE GATE. Whoever gets to it cuts at it; the nine have hold of it from inside, and it heals while nobody does. Cut right through, it is shut again by the
   nine, all at once, and everybody near it is thrown down the steps (`burst`). It is never lost */
export const HOLD = {
  gate: [0, -47.2], r: 4.6, cut: 0.03, mend: 0.035, burst: { r: 11, back: 0.55 }, first: 3, lead: 1.7, gap: 2.2, left: 1,
  // where they come from: over the river on their packs, round the far rocks, and down a rope from the ship
  from: { river: [[-7, -33.4], [6, -33.6], [0, -34]], rocks: [[36, -40], [39, -44], [34, -44]], rope: [[4, -38], [-4, -39], [0, -36]] },
  waves: [
    { call: say('HARL', 'There! By the rocks!'), rocks: { grunt: 3 } },
    { call: say('IVO', 'They can jump! They\'re coming over the river!'), river: { flyer: 2, grunt: 1 } },
    { call: say(SHIP, 'Children. You must be hungry. There is hot food on this ship.'), more: [say('IVO', 'What sort?'), say('HARL', 'Ivo.')], rocks: { grunt: 2, blaster: 2 }, aid: true },
    { call: say('WEN', 'There\'s a rope! Right in front of you!'), rope: { phalanx: 1, lancer: 2 } },
    { call: say('ONA', 'It\'s everywhere. It\'s all of them.'), rocks: { grunt: 2, officer: 1 }, river: { flyer: 2 }, rope: { lancer: 1 } },
  ],
};
/* THE SHIP. It hangs over the river and looks for you with its light. In the dark you can pull; once it has you, it fires where you stood. Every third of the
   way down three more of them come out. With all nine there, nobody lets go */
export const FALL = {
  at: [0, 19, -29], sway: 5, low: 7.5, spot: [0, -39.5], r: 5.2,
  light: { r: 2.9, speed: 3.4, seek: [2.6, 3.4], see: 0.85, burst: 5, every: 0.13, dmg: 9, hurtR: 1.7, blind: 2.6 },
  pull: 0.052, sag: 0.01, all: 4.2, stages: [1 / 3, 2 / 3],
  out: [['harl', 'ona', 'ivo'], ['wen', 'toma', 'dov'], ['bex', 'rua', 'sefa']],
  stand: [[-2.4, -41.6], [2.4, -41.6], [-3.9, -40.2], [3.9, -40.2], [-1.2, -43], [1.2, -43], [-4.9, -42.3], [4.9, -42.3], [0, -44.4]],
};
export const WORDS = {
  start: [say('HARL', 'Six! There\'s lights on the road!')],
  sink: [
    [say('HARL', 'That\'s the one I stood on.')],
    { taught: [say('BEX', 'I walked over that one. By myself.')], carried: [say('BEX', 'That\'s the one you carried me off.')] },
    [say(YOU, 'They can find their own way across.')],
  ],
  lamp: [say('SEFA', 'Should I put the lamp out?'), say(YOU, 'No. Leave it on.'), say('SEFA', 'But they\'ll see it.'), say(YOU, 'So will he.')],
  hold: [say(YOU, 'Get inside. All of you, hands on the gate, and don\'t let go of it until I say.')],
  tove: [say(TOVE, 'I\'ve got the back stairs. Nobody\'s coming up them.')],
  cut: [say('RUA', 'Six! It\'s moving! The gate\'s moving!')],
  burst: [say('WEN', 'Was that us?'), say('HARL', 'Push again!')],
  aid: { carried: [say('DOV', 'Hold still. I know how it goes.')], taught: [say('DOV', 'Hold still. I watched how you did mine.')] },
  over: [say('TOMA', 'Have they gone?'), say(YOU, 'Stay there.')],
  ship: [say(SHIP, 'Open that gate, or we\'ll open it from up here.'), say(YOU, 'No, you won\'t.')],
  seen: [say(YOU, 'I can\'t hold it and run.')],
  out: [
    [say('HARL', 'It\'s too big for one.'), say(YOU, 'Get back inside!'), say('HARL', 'No.')],
    [say('WEN', 'It\'s only a bigger stone.'), say('TOMA', 'I can do six.')],
    [say('RUA', 'That\'s all nine. I counted.'), say(YOU, 'Then don\'t let go.')],
  ],
};

/* AT THE RIVER. Its frame: the bank, +z over the fire to where they are */
export const MEET = {
  at: { x: 0, y: 0, z: -33.6, yaw: 0 }, you: [0, null, 0, 0], party: [[2.4, null, -1.4], [-2.4, null, -1.4], [0, null, -3]], out: [0, -1.6, 0], gap: 0.5,
  shots: {
    wide: { from: [-5.4, 2.6, -8.5], to: [1.0, 5.2, 14], fov: 52, push: 0.06 },
    ship: { from: [1.2, 1.7, -2.6], to: [-0.5, 9.5, 21], fov: 46, push: 0.05 },
    you: { from: [1.3, 1.85, 2.4], to: [0, 1.95, 0], fov: 40, push: 0.06 },
    gate: { from: [2.2, 1.9, -7.6], to: [-0.6, 1.9, -14], fov: 40, push: 0.05 },
  },
  beats: [
    { shot: 'wide', act: 'come', for: 2.6 },
    { shot: 'ship', who: SHIP, say: 'Academy. Eleven of our men went down your stairs, and none of them has come up.' },
    { shot: 'you', who: YOU, say: 'He isn\'t here.', gap: 0.8 },
    { shot: 'ship', who: SHIP, say: 'We were told of two people in this house, and shown thirteen beds. Somebody should have asked about that.', gap: 0.8 },
    { shot: 'ship', who: SHIP, say: 'Send out the children, and you can keep the house.' },
    { shot: 'gate', who: 'DOV', say: 'That\'s what the last ones said.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'No.' },
    { shot: 'ship', who: SHIP, say: 'There is one of you.' },
    { shot: 'gate', who: 'RUA', say: 'Ten.', gap: 1.0 },
  ],
  kids: { harl: [-1.6, -12.6], dov: [-0.7, -12.3], rua: [0.4, -12.2], sefa: [1.4, -12.7], bex: [-2.5, -13.1] },
};
/* AFTERWARDS. Its frame: the yard, +z to the river and what is in it */
export const AFTER = {
  at: { x: 0, y: 0, z: -39.5, yaw: 0 }, you: [0, null, 0, 0], party: [[4.4, null, -2.4], [-4.4, null, -2.4], [0, null, -5]], out: [0, 0.6, Math.PI], gap: 0.55,
  kids: [[-1.5, 0.5], [1.5, 0.4], [-2.4, -0.5], [2.4, -0.7], [-0.9, -1.3], [0.9, -1.2], [-1.9, -1.9], [2.0, -1.9], [0.1, -2.3]],   // (in the order they came out)
  vexis: { from: [14.5, -1.4], to: [3.7, 1.3] }, toveAt: [-4.6, -1.2, 0.6], clerkAt: [-5.4, -2.6, 0.8],
  shots: {
    wide: { from: [3.4, 2.7, -7.2], to: [-0.4, 2.2, 6], fov: 52, push: 0.06 },
    kids: { from: [-2.4, 1.75, 3.9], to: [0.5, 1.15, -0.7], fov: 50, push: 0.05 },
    you: { from: [0.95, 1.8, 2.3], to: [0, 1.9, 0], fov: 38, push: 0.05 },
    sefa: { from: [1.0, 1.4, 1.1], to: [1.95, 1.05, -1.0], fov: 46, push: 0.05 },
    harl: { from: [-0.5, 1.5, 2.2], to: [-1.5, 1.2, 0.5], fov: 40, push: 0.05 },
    bex: { from: [-0.75, 1.5, -0.1], to: [-1.9, 1.1, -1.9], fov: 40, push: 0.05 },
    dark: { from: [-3.6, 1.9, -1.0], to: [9, 1.8, -0.4], fov: 46, push: 0.05 },
    vexis: { from: [0.3, 2.35, 3.2], to: [3.7, 2.6, 1.3], fov: 42, push: 0.05 },
    two: { from: [-2.6, 2.1, 3.6], to: [2.0, 1.9, 0.4], fov: 46, push: 0.05 },
    river: { from: [1.4, 2.5, -5.4], to: [2.6, 2.9, 9], fov: 52, push: 0.05 },
    clerk: { from: [-6.6, 2.0, -0.4], to: [-5.4, 1.85, -2.6], fov: 38, push: 0.05 },
    lamp: { from: [-1.6, 2.6, -3.4], to: [-4.3, 4.2, -12], fov: 38, push: 0.09 },
  },
  open: [
    { shot: 'wide', for: 2.4 },
    { shot: 'kids', who: 'TOMA', say: 'We did it! Did you see?', gap: 1.0 },
    { shot: 'sefa', who: 'SEFA', say: 'Were there people in it?', gap: 1.3 },
    { shot: 'you', who: YOU, say: 'Yes.', gap: 1.2 },
    { shot: 'kids', who: 'DOV', say: 'How many?' },
    { shot: 'you', who: YOU, say: 'I don\'t know.', gap: 0.6 },
    { shot: 'kids', who: 'RUA', say: 'I didn\'t count them. I was counting us.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'That was me. I pulled it down. Not you.' },
    { shot: 'harl', who: 'HARL', say: 'We all had hold of it, Six.', gap: 1.4 },
  ],
  bex: {
    taught: [ { shot: 'bex', who: 'BEX', say: 'I\'m not sorry.' }, { shot: 'you', who: YOU, say: 'You don\'t have to be. You don\'t have to be glad, either.', gap: 1.0 } ],
    carried: [ { shot: 'bex', who: 'BEX', say: 'I let go. Right at the end. I didn\'t want to do it any more.' }, { shot: 'you', who: YOU, say: 'That\'s all right.' }, { shot: 'bex', who: 'BEX', say: 'It still fell.', gap: 1.2 } ],
  },
  clerk: [ { shot: 'clerk', who: CLERK, say: 'Forty, in a ship of that kind. I used to do the lists.', gap: 1.1 } ],
  close: [
    { shot: 'dark', act: 'come', who: 'SEFA', say: 'There\'s somebody coming.' },
    { shot: 'you', who: YOU, say: 'Get behind me.', gap: 1.4 },
    { shot: 'vexis', who: VEXIS, say: 'Put it away, Six. It\'s only me.', gap: 0.9 },
    { shot: 'kids', who: 'RUA', say: 'It\'s only been two nights.' },
    { shot: 'vexis', who: VEXIS, say: 'Yes. I know.', gap: 0.7 },
    { shot: 'you', who: YOU, say: 'You said three.' },
    { shot: 'vexis', who: VEXIS, say: 'I got as far as two.', gap: 1.4 },
    { shot: 'river', who: VEXIS, say: 'Who showed them how to do that?' },
    { shot: 'you', who: YOU, say: 'Nobody. I told them to stay inside.', gap: 0.7 },
    { shot: 'vexis', who: VEXIS, say: 'All nine.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'Don\'t look at them like that.' },
    { shot: 'vexis', who: VEXIS, say: 'Like what?' },
    { shot: 'you', who: YOU, say: 'Like it\'s a good thing.', gap: 0.9 },
    { shot: 'two', who: VEXIS, say: 'It\'s a terrible thing. I am only glad that they are still here to have done it.', gap: 1.3 },
    { shot: 'vexis', who: VEXIS, say: 'I have a ship in the ash with nine seats, and I am in one of them.' },
    { shot: 'kids', who: 'RUA', say: 'We\'re small. We can go two to a seat.', gap: 1.6 },
    { shot: 'vexis', who: VEXIS, say: 'Did you say that to One?' },
    { shot: 'kids', who: 'RUA', say: 'Nobody asked me.', gap: 1.8 },
    { shot: 'sefa', who: 'SEFA', say: 'Who\'s going to do the lamp?' },
    { shot: 'lamp', who: YOU, say: 'We\'ll leave it on.', gap: 2.4 },
  ],
};

export const SHIPS_MISSION = {
  id: SHIPS_ID, title: 'THE BLACK SHIPS', heroes: ['jedi'], story: 'crossed', order: 13, rank: 2, campaignOnly: true, routes: false,
  blurb: 'the second night of three, one gate, and the Empire on the road',
  level: { name: 'CROSSED OUT — THE BLACK SHIPS', sub: 'The academy gate, Mustafar. The second night.', arena: 112, floor: 0x4c4460, fog: 0x2a1c34, sky: 0x0e0a1c, layout: 'foundry', cut: SHIPS_ID, waves: [], hazards: {}, finds: false },
  start: [0, -43, 0], kit: 5,
  objectives: [
    { kind: 'shipsroad', title: 'THE SECOND NIGHT', music: 'infiltrate', task: 'See who is on the road' },
    { kind: 'shipsgate', start: [0, -42, 0], title: 'HOLD THE GATE', music: 'defend', task: 'Keep them off the gate. The nine have hold of it from inside' },
    { kind: 'shipsfall', start: [0, -40, 0], title: 'PULL IT DOWN', music: 'duel', task: 'Pull while its light is off you' },
  ],
  done: 'The house is empty, and the lamp is still on.',
};

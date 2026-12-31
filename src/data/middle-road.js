// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MIDDLE OF THE ROAD: chapter 15 of CROSSED OUT (data/campaign-six.js), for a Six who went back (`wall: back`). Played by
// game/middle-road.js on the road behind the Citadel (world/arenas/recuts/middle-road.js).
//
// The Jedi are on the stairs, and Vexis has gone down to meet them. Six walks the nine down the road behind, to an old landing field. One's
// people hold the ditch on one side of it with orders that nobody leaves, and General Kast's hold the other with the same orders. Each takes the
// children for the other's. A blade is the best thing there is to stand behind, until the wrecks run out; and then it is what they are
// all shooting at. The way across the last of it is to put it out, and light the lamp, so that everybody can see who it is.
//
// Neither side is wicked in it and neither is let off. Later chapters must agree with: Kast let them by, and was asked to write it down; One could
// have given the word and didn't, and says so; the nine are aboard Vexis's ship on the old field, with ten names on its seats; the
// storm over the Citadel stopped, and nobody down there knows if he is dead (the Jedi's story says which: data/choices.js 'vexis'); One
// means to sit in the chair, and to send for the nine; and Six has gone back up, and said "before the oil goes".

import { CUT_SPOTS } from './recuts.js';

export const ROAD_ID = 'middle-road';
const P = CUT_SPOTS.middle, YOU = 'YOU', ONE = 'THE FIRST BLADE', KAST = 'GENERAL KAST', TOVE = 'TOVE', CLERK = 'THE CLERK';
const say = (who, line, o) => ({ who, say: line, ...o });

export const HUD = {
  go: 'TELL THEM WHEN', walk: 'WALK THEM ACROSS', left: 'FROM THE LEFT · STAND THERE', right: 'FROM THE RIGHT · STAND THERE', both: 'BOTH SIDES · TEAR UP A PLATE', held: 'IT HOLDS · STAND ON THE OTHER SIDE',
  quiet: 'KEEP THEM MOVING', down: 'THEY\'RE DOWN · STAY WITH THEM', back: 'BACK! GET BACK INSIDE!', fight: 'KEEP THEM OFF THE WRECK',
  bare: 'THERE IS NOTHING LEFT TO STAND BEHIND', out: 'PUT YOUR BLADE OUT', lamp: 'WALK WITH THE LAMP', lit: 'PUT IT OUT · THEY CAN SEE IT', ship: 'TAKE THEM TO THE SHIP',
};
/* THE ROAD. They go from wreck to wreck when you say, at their own pace. A side lights up (`warn` s), and then it fires: stand on that side of
   them and it is yours to turn. Nobody there, and they go down in the road; `nerve` of those on one stretch and they run back.
     legs   how a stretch is shot at: 'one' side at a time, or 'both' at once now and then (`both`: the share of them) */
export const FIRE = {
  pace: 2.5, near: 6.5, side: 0.35, warn: [1.25, 1.15, 1.1, 1.05], rest: [1.5, 1.35, 1.2, 1.1], bolts: 9, every: 0.075, speed: 40, dmg: 5, lie: 1.5, nerve: 3,
  legs: [{ both: 0 }, { both: 0 }, { both: 0.55, first: true }, { both: 0.6 }],
  plate: { time: 5.5, rest: 1.6 },
};
/* what comes down onto the road, once they are inside a wreck: after which stretch, and who */
export const GUARDS = [null, { grunt: 3, lancer: 1 }, null, { phalanx: 1, grunt: 2, flyer: 2 }];
export const LAMP = { pace: 1.75, shy: 1.5, quiet: 0.42 };   // m/s · s between a lit blade and what it brings · how far along the last of it they stop

export const WORDS = {
  start: [say('HARL', 'Where\'s he gone?'), say(YOU, 'Down the front stairs. We\'re going down the back.'), say('RUA', 'Nine.')],
  ready: [say(YOU, 'Two and two, and hold on to each other. When I say, you walk. You don\'t run.')],
  first: [say('IVO', 'Which ones are the bad ones?'), say(YOU, 'They\'re both shooting.')],
  left: [say('BEX', 'Left!')], right: [say('BEX', 'Right!')], both: [say('BEX', 'It\'s both! It\'s both of them!')],
  plate: [say(YOU, 'Stay in close.')],
  fell: [[say('SEFA', 'Six!')], [say('TOMA', 'I\'ve lost my shoe!'), say('HARL', 'Leave it!')], [say('DOV', 'I\'m all right. I\'m all right.')]],
  back: [say(YOU, 'Back! Get back inside!')],
  at: [
    [say('RUA', 'Nine.'), say(ONE, 'Six. Bring them inside.'), say(YOU, 'He said that we could go.'), say(ONE, 'He isn\'t here to say it twice.')],
    [say('RUA', 'Nine.'), say(ONE, 'You are walking them into the Jedi\'s guns.'), say(YOU, 'And out of yours.')],
    [say('RUA', 'Nine.'), say('IVO', 'What are they shooting at us for?'), say(YOU, 'They think that we\'re each other.')],
    [say('RUA', 'Nine. There aren\'t any more wrecks, Six.')],
  ],
  tove: [say(TOVE, 'I\'ve got the back. I\'m good at the back.')],
  // the last of it
  bare: {
    taught: [say('BEX', 'They\'re not shooting at us. They can\'t see us.'), say(YOU, 'What can they see?'), say('BEX', 'You.')],
    carried: [say('HARL', 'They\'re not shooting at us. They can\'t even see us.'), say(YOU, 'What can they see?'), say('HARL', 'You.')],
  },
  out: [say('SEFA', 'I brought the lamp. Off the ship.'), say(YOU, 'Light it.')],
  lamp: [say(YOU, 'All round me. Where they can count you.')],
  one: [say(ONE, 'Pick it up, Six. They will cut you down.'), say(YOU, 'Then you\'ll all have to watch.')],
  hush: [say('IVO', 'They\'ve stopped.'), say('HARL', 'Don\'t say it.')],
  lit: [say('HARL', 'Six! Put it out!')],
  // and by the ship
  field: [say(ONE, 'I could have given the word, on that road. I would like you to remember that I didn\'t.'), say(YOU, 'Which word?')],
};

/* GENERAL KAST, in the middle of the road. Its frame: where you are stopped, +z on toward the field */
export const MEET = {
  at: { x: 0, y: 0, z: P.meet, yaw: 0 }, you: [0, null, 0, 0], party: [[-5.0, null, -5.6], [5.0, null, -5.6], [0, null, -6.6]], out: [0, 1.2, 0], gap: 0.6,
  kids: [[-0.95, -0.35], [0.95, -0.35], [-1.7, -1.0], [1.7, -1.0], [-0.6, -1.35], [0.6, -1.4], [-1.35, -2.1], [1.35, -2.1], [0, -2.35]], tove: [-2.5, -2.9, 0.1], clerk: [2.5, -3.0, -0.1],
  kast: { from: [-4.4, 12.5], to: [-0.5, 3.5] },
  shots: {
    wide: { from: [6.2, 3.1, -6.4], to: [-0.4, 1.3, 1.4], fov: 50, push: 0.06 },
    kast: { from: [0.95, 1.85, 0.5], to: [-0.5, 1.72, 3.5], fov: 38, push: 0.05 },
    you: { from: [-1.2, 1.9, 2.9], to: [-0.1, 1.84, 0], fov: 38, push: 0.05 },
    all: { from: [0.5, 1.75, 4.6], to: [0, 1.15, -0.8], fov: 46, push: 0.05 },
    rua: { from: [2.1, 1.4, 1.35], to: [0.8, 1.12, -0.4], fov: 40, push: 0.05 },
    dov: { from: [-2.0, 1.4, 1.35], to: [-0.85, 1.12, -0.4], fov: 40, push: 0.05 },
    side: { from: [-5.4, 1.9, 1.9], to: [0, 1.5, 1.6], fov: 40, push: 0.05 },
  },
  front: ['rua', 'dov'],   // (these two stand beside you: the rest as they come)
  beats: [
    { shot: 'wide', act: 'come', who: KAST, say: 'That\'s near enough.', gap: 0.8 },
    { shot: 'you', who: YOU, say: 'They\'re children.' },
    { shot: 'kast', who: KAST, say: 'I can see that. Now I can.', gap: 0.9 },
    { shot: 'kast', who: KAST, say: 'Whose are they?' },
    { shot: 'you', who: YOU, say: 'Nobody\'s. They\'re with me.' },
    { shot: 'side', who: KAST, say: 'I saw what you were holding, up there. I have buried people who met one of those.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'Yes.', gap: 1.2 },
    { shot: 'kast', who: KAST, say: 'My orders are that nobody leaves that rock.' },
    { shot: 'you', who: YOU, say: 'Who gave them?' },
    { shot: 'kast', who: KAST, say: 'I did.', gap: 1.2 },
    { shot: 'rua', who: 'RUA', say: 'Are you going to count us?' },
    { shot: 'kast', who: KAST, say: 'No. I was going to ask if anybody was hurt.', gap: 0.7 },
    { shot: 'dov', who: 'DOV', say: 'Six is.', gap: 1.3 },
    { shot: 'side', who: KAST, say: 'There are beds on my ships. There\'s a temple, for anybody who wants one.' },
    { shot: 'you', who: YOU, say: 'Somebody told fifteen of us that, once. Wait here, and somebody will come.', gap: 0.8 },
    { shot: 'kast', who: KAST, say: 'I know. He told me himself. He\'s why I\'m here.', gap: 1.2 },
    { shot: 'you', who: YOU, say: 'Then go up and get him. He\'s in front of the chair.', gap: 1.0 },
    { shot: 'kast', act: 'turn', who: KAST, say: 'Hold your fire! Both ditches! Pass it down!', gap: 1.0 },
    { shot: 'side', who: KAST, say: 'Go on. I never saw you.' },
    { shot: 'you', who: YOU, say: 'You did, though. Write it down.', gap: 0.8 },
    { shot: 'all', act: 'aside', who: KAST, say: 'Nine, and a lamp.', gap: 1.8 },
  ],
};

/* AT THE SHIP. Its frame: the foot of its ramp, +z up it */
export const END = {
  at: { x: P.ramp[0], y: 0, z: P.ramp[1] - 4.6, yaw: 0 }, you: [0, null, 0, 0], party: [[-4.6, null, -1.4], [4.6, null, -1.4], [0, null, -4.6]], out: [0, -1.6, Math.PI], gap: 0.6,
  kids: [[-1.5, 1.6], [1.2, 1.9], [-2.5, 0.9], [2.3, 1.1], [-0.7, 2.3], [0.5, 2.7], [-1.9, 2.5], [1.9, 2.7], [-0.4, 3.3]], tove: [3.7, 1.7, -2.2], clerk: [-3.9, 1.8, 2.2],
  shots: {
    wide: { from: [5.6, 2.5, -5.2], to: [-0.6, 1.7, 3.0], fov: 52, push: 0.06 },
    kids: { from: [2.0, 1.75, -1.0], to: [-0.4, 1.1, 2.3], fov: 48, push: 0.05 },
    you: { from: [-1.1, 1.88, 2.7], to: [0, 1.84, 0], fov: 38, push: 0.05 },
    harl: { from: [-0.4, 1.45, 0.2], to: [-1.5, 1.2, 1.6], fov: 40, push: 0.05 },
    sefa: { from: [3.1, 1.45, 0.9], to: [1.85, 1.12, 2.7], fov: 38, push: 0.05 },
    sky: { from: [1.4, 1.5, 3.2], to: [-1.0, 5.2, -14], fov: 52, push: 0.03 },
    lamp: { from: [2.6, 1.5, -2.6], to: [0.2, 1.3, 2.0], fov: 40, push: 0.09 },
  },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'kids', who: 'TOMA', say: 'The seats have got names on.', gap: 0.6 },
    { shot: 'kids', who: 'RUA', say: 'Ten.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'He didn\'t put one on for himself.' },
    { shot: 'harl', who: 'HARL', say: 'He said not to wait for him.' },
    { shot: 'you', who: YOU, say: 'Yes.', gap: 0.9 },
    { shot: 'harl', who: 'HARL', say: 'Are we going to?', gap: 1.0 },
    { shot: 'sky', act: 'still', for: 2.6 },
    { shot: 'sky', who: 'WEN', say: 'It\'s stopped.' },
    { shot: 'kids', who: 'IVO', say: 'What has?' },
    { shot: 'kids', who: 'WEN', say: 'The sky.', gap: 1.6 },
    { shot: 'kids', who: 'BEX', say: 'Is he dead?' },
    { shot: 'you', who: YOU, say: 'I don\'t know.', gap: 1.8 },
    { shot: 'sky', who: ONE, say: 'Six. The chair is empty.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'Did you see him?' },
    { shot: 'sky', who: ONE, say: 'I saw that it was empty. Somebody has to sit in it. And when I have, I am going to send for the nine.', gap: 1.2 },
    { shot: 'harl', who: 'HARL', say: 'You\'re going back.' },
    { shot: 'you', who: YOU, say: 'Yes.' },
    { shot: 'harl', who: 'HARL', say: 'How many nights?', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'None. Shut the ramp, and put the lamp where I can see it. I\'ll be back before the oil goes.', gap: 0.8 },
    { shot: 'sefa', who: 'SEFA', say: 'I\'ll do the oil.', gap: 1.4 },
    { shot: 'lamp', for: 2.6 },
  ],
};

export const ROAD_MISSION = {
  id: ROAD_ID, title: 'THE MIDDLE OF THE ROAD', heroes: ['jedi'], story: 'crossed', order: 15, rank: 3, campaignOnly: true, routes: false,
  blurb: 'nine children, one road, and an army down each side of it',
  level: { name: 'CROSSED OUT — THE MIDDLE OF THE ROAD', sub: 'Behind the Citadel, Exegol. The Jedi are on the front stairs.', arena: 128, floor: 0x3b3f4a, fog: 0x2a3448, sky: 0x0e1420, layout: 'sith', cut: ROAD_ID, finds: false, waves: [], hazards: {} },
  start: P.start, kit: 7,
  objectives: [
    { kind: 'roadfire', title: 'THE ROAD BEHIND', music: 'defend', task: 'Walk the nine from wreck to wreck, and stand on the side that is firing' },
    { kind: 'roadlamp', start: [0, P.wrecks[4] - 1.4, 0], title: 'THE LAST OF IT', music: 'calm', task: 'Walk them across the open ground' },
    { kind: 'roadfield', start: [0, P.meet + 2, 0], title: 'THE OLD FIELD', music: 'calm', task: 'Take them to the ship' },
  ],
  done: 'There are nine of them in it, and a lamp in the window. You went back up.',
};

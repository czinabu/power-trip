// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TWENTY-SEVEN NIGHTS: chapter 14 of CROSSED OUT (data/campaign-six.js), for a Six who went back (`wall: back`). Played by
// game/twenty-seven.js on the floor of the Citadel, at night (world/arenas/recuts/citadel-night.js). The duel's twist is game/twists/nights.js.
//
// The nine are asleep behind a door. Six can't, and draws on a wall what was on the outside of the farmhouse (data/thirtieth-night.js), and
// Vexis comes down and sees it. He doesn't deny it, and what he says is not an excuse: he waited until there was room for him. Six asks the
// rest with a blade. In the duel he does again what he did then, and stands out in the dark; he will wait for longer than you can. You have to do
// what nobody told a child of twelve to do, and go out and look.
//
// Nobody forgives anybody. He would do it again and he is sorry, and neither is said to cancel the other. Later chapters must agree with: the
// Jedi have found the road; he goes down to meet them, and has Vael chained before the throne so that they come to him and not to the children
// (the Jedi's VAEL'S CHAINS); the road out runs behind the Citadel to an old landing field, and Six is to take all nine down it; "Don't wait
// for me." And at the end of it he knocks on a door, which he has never done.

import { CUT_SPOTS } from './recuts.js';

export const NIGHTS_ID = 'twenty-seven-nights';
const P = CUT_SPOTS.nights, VEXIS = 'DARTH VEXIS', YOU = 'YOU', ONE = 'THE FIRST BLADE';
const say = (who, line, o) => ({ who, say: line, ...o });

export const HUD = { lamp: 'LIGHT THE LAMP', chalk: 'DRAW WHAT WAS ON THE WALL' };
export const WORDS = {
  start: [say('SEFA', 'Six? Are you going to be long?'), say(YOU, 'No. Go to sleep.')],
  lamp: [say(YOU, 'It\'s off the ship. It\'ll do.')],
  marks: [
    [say(YOU, 'He started on the third night. So this one is the third.')],
    [say(YOU, 'That\'s the eighth. I had the last of the bread.')],
    [say(YOU, 'I\'d stopped looking, by this one.')],
  ],
};
/* THE WALL: `at` is where you stand, and each go puts so many more on it */
export const CHALK = { at: P.stand, r: 1.9, goes: [10, 20, 27], time: 3.2, off: 0.8 };

/* WHAT HE IS ASKED, each time he is found (game/twists/nights.js) · `missed`: when he has waited out all twenty-seven and comes in by himself */
export const ASKED = {
  found: [
    [say(YOU, 'Did you see me?'), say(VEXIS, 'Every night. You put your hand flat on the glass before you slept.')],
    [say(YOU, 'You knew when I ran out of bread.'), say(VEXIS, 'On the eighth. I had some in my coat.'), say(YOU, 'And?'), say(VEXIS, 'I ate it. So that I would not have to think about it.')],
    [say(YOU, 'Who else knew?'), say(VEXIS, 'One. One asked me every night if it was time.'), say(YOU, 'What did you say?'), say(VEXIS, 'I said, not yet.')],
  ],
  missed: [say(VEXIS, 'You had stopped looking. I could tell by how you sat.')],
};

/* THE ASKING. Its frame: under the wall, +z to the marks, and he comes down off the floor behind you */
export const ASK = {
  at: { x: P.stand[0], y: 0, z: P.stand[1] - 0.6, yaw: 0 }, you: [0, null, 0, Math.PI], party: [[2.6, null, 0.6], [-2.6, null, 0.6], [3.6, null, -0.6]], out: [0, -0.6, Math.PI], gap: 0.6,
  vexis: { from: [2.2, -13], to: [0.7, -3.5] },
  shots: {
    wide: { from: [5.0, 2.5, -8.4], to: [-0.2, 1.9, 2.2], fov: 48, push: 0.06 },
    you: { from: [0.95, 1.85, -2.2], to: [0, 1.85, 0], fov: 40, push: 0.05 },
    close: { from: [0.6, 1.95, -1.7], to: [0, 1.95, 0], fov: 38, push: 0.04 },
    vexis: { from: [-0.95, 2.2, -0.75], to: [0.7, 2.5, -3.5], fov: 44, push: 0.05 },
    his: { from: [-0.35, 2.55, -1.0], to: [0.7, 2.72, -3.5], fov: 38, push: 0.05 },
    marks: { from: [-1.5, 1.9, -1.0], to: [0.5, 2.35, 2.9], fov: 50, push: 0.07 },
    side: { from: [5.2, 1.9, -1.4], to: [0.2, 2.0, -1.8], fov: 42, push: 0.05 },
  },
  beats: [
    { shot: 'wide', act: 'come', who: VEXIS, say: 'You ought to be asleep.', gap: 0.7 },
    { shot: 'you', who: YOU, say: 'Count them.', gap: 1.3 },
    { shot: 'marks', for: 1.8 },
    { shot: 'vexis', who: VEXIS, say: 'Twenty-seven.', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'You didn\'t count them.' },
    { shot: 'vexis', who: VEXIS, say: 'No.', gap: 1.4 },
    { shot: 'side', who: YOU, say: 'It was the third night. Something moved, out by the gate.' },
    { shot: 'vexis', who: VEXIS, say: 'You came to the window and held up the lamp. I thought that you had seen me.', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'I said that it was nobody.' },
    { shot: 'his', who: VEXIS, say: 'I heard you.', gap: 1.5 },
    { shot: 'you', who: YOU, say: 'Why didn\'t you knock?', gap: 1.2 },
    { shot: 'vexis', who: VEXIS, say: 'Because you would have let me in. You\'d have given me half of what you had, and gone back to the window to look for him.' },
    { shot: 'his', who: VEXIS, say: 'He had told you that somebody would come. You believed it, all the way down. There was no room in there for anybody else.' },
    { shot: 'close', who: YOU, say: 'So you waited until there was.' },
    { shot: 'his', who: VEXIS, say: 'Yes.', gap: 1.4 },
    { shot: 'close', who: YOU, say: 'I was twelve. I thought that I was going to die in there.' },
    { shot: 'vexis', who: VEXIS, say: 'I would never have let you.' },
    { shot: 'close', who: YOU, say: 'I didn\'t know that!', gap: 0.9 },
    { shot: 'his', who: VEXIS, say: 'No. That was the part that worked.', gap: 2.0 },
    { shot: 'side', act: 'draw', for: 1.3 },
    { shot: 'vexis', who: VEXIS, say: 'Six. They\'re asleep.' },
    { shot: 'close', who: YOU, say: 'Then be quiet.', gap: 0.8 },
  ],
};

/* AFTER IT. The same frame's way round, out on the floor by the lamp: +z to the door the nine are behind */
export const AFTER = {
  at: { x: P.lamp[0] - 2.6, y: 0, z: P.lamp[1] + 1.2, yaw: 0 }, you: [0, null, 0, Math.PI], party: [[-2.8, null, 0.4], [3.4, null, 1.4], [-3.4, null, 1.8]], out: [0, 0.5, 0], gap: 0.6,
  vexis: [0.3, -2.3, 0], one: { from: [-4, -10], to: [-2.7, -4.4] }, door: P.door,
  shots: {
    wide: { from: [-4.6, 2.3, 3.4], to: [0.5, 1.4, -1.8], fov: 48, push: 0.06 },
    vexis: { from: [-1.35, 1.95, 0.9], to: [0.25, 2.1, -2.3], fov: 38, push: 0.05 },
    you: { from: [1.95, 1.75, -1.95], to: [0, 1.8, 0], fov: 38, push: 0.05 },
    one: { from: [-1.5, 1.85, -1.9], to: [-2.7, 1.85, -4.4], fov: 42, push: 0.05 },
    three: { from: [4.3, 2.3, 1.4], to: [-0.8, 2.0, -2.8], fov: 48, push: 0.05 },
    up: { from: [-1.4, 2.1, 0.9], to: [0.3, 2.5, -2.3], fov: 42, push: 0.05 },
    door: { from: [6.0, 1.9, 15.2], to: [2.5, 2.1, 20.2], fov: 44, push: 0.06 },
    lamp: { from: [0.4, 1.5, 1.4], to: [2.6, 0.35, -1.2], fov: 38, push: 0.07 },
  },
  beats: [
    { shot: 'wide', for: 2.0 },
    { shot: 'vexis', who: VEXIS, say: 'Go on. You have earned it.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'Would you do it again?', gap: 1.4 },
    { shot: 'vexis', who: VEXIS, say: 'Yes.', gap: 1.2 },
    { shot: 'you', who: YOU, say: 'You could say that you\'re sorry.' },
    { shot: 'vexis', who: VEXIS, say: 'I have been sorry since the third night. It never once made me knock.', gap: 1.2 },
    { shot: 'you', who: YOU, say: 'He had a reason for every night, and so did you. I\'ve heard all of them now.', gap: 0.9 },
    { shot: 'vexis', who: VEXIS, say: 'And what will you do?' },
    { shot: 'you', act: 'lower', who: YOU, say: 'I didn\'t come back for you. I came back for them.', gap: 0.9 },
    { shot: 'vexis', who: VEXIS, say: 'I know. I was glad of it anyway.', gap: 1.4 },
    { shot: 'three', act: 'come', who: ONE, say: 'They have found the road.', gap: 0.5 },
    { shot: 'one', who: ONE, say: 'One ship over the storm, and a fleet behind it. The Jedi will be on the stairs by morning.' },
    { shot: 'up', act: 'rise', for: 1.6 },
    { shot: 'up', who: VEXIS, say: 'Then I shall go down and meet them. Have Oren brought up, and chain him before the throne, where they can see him.' },
    { shot: 'you', who: YOU, say: 'Why?' },
    { shot: 'up', who: VEXIS, say: 'So that they come to me, and not to that door.', gap: 1.0 },
    { shot: 'three', who: VEXIS, say: 'There is a road behind the Citadel. It goes down to an old landing field. Take them, Six. All nine.' },
    { shot: 'you', who: YOU, say: 'And then we wait for you.', gap: 0.6 },
    { shot: 'up', who: VEXIS, say: 'No. Don\'t wait for me. Not for one night.', gap: 2.0 },
    { shot: 'three', who: ONE, say: 'I will wake them.' },
    { shot: 'up', who: VEXIS, say: 'No. I\'ll do it.', gap: 0.6 },
    { shot: 'door', act: 'door', for: 2.0 },
    { shot: 'door', act: 'knock', for: 1.5 },
    { shot: 'door', who: 'HARL', say: 'Who is it?' },
    { shot: 'door', who: VEXIS, say: 'It\'s only me.', gap: 1.4 },
    { shot: 'you', who: YOU, say: 'Now he knocks.', gap: 1.6 },
    { shot: 'lamp', for: 2.4 },
  ],
};

export const NIGHTS_MISSION = {
  id: NIGHTS_ID, title: 'TWENTY-SEVEN NIGHTS', heroes: ['jedi'], story: 'crossed', order: 14, rank: 3, campaignOnly: true, routes: false,
  blurb: 'nobody else is awake, and you have a piece of chalk',
  level: { name: 'CROSSED OUT — TWENTY-SEVEN NIGHTS', sub: 'The Citadel, Exegol. Nine of them are asleep behind that door.', arena: 64, floor: 0x3b3f4a, fog: 0x141a28, sky: 0x080c16, layout: 'sith', cut: NIGHTS_ID, finds: false, waves: [], hazards: {} },
  start: P.start, kit: 7,
  objectives: [
    { kind: 'nightmarks', title: 'YOU CAN\'T SLEEP', music: 'calm', task: 'Light the lamp, and draw what was on the wall' },
    { kind: 'duel', start: [P.lamp[0], P.lamp[1] - 1.6, Math.PI], title: 'ASK HIM', music: 'duel', task: 'When he stands out in the dark, go and find him',
      foe: 'acolyte', name: VEXIS, form: 'juyo', kicker: 'THE ONE WHO CAME', line: 'I will answer. You have only to get close enough to ask.', hp: 4.0, dmg: 1.1, scale: 1.49, tint: 0x2c2a30, at: [P.lamp[0], P.lamp[1] - 8],
      duel: { block: 0.84, posture: 185, feint: 0.3, chain: 3, counter: 0.5 }, rage: 0.4, rageDuel: { chain: 4, counter: 0.55 }, yields: 'nightsend',
      twist: { kind: 'nights', lamp: P.lamp, r: 4.6, marks: [0.76, 0.5, 0.24], out: [10, 14], near: 3.2, secs: 24, from: 3, to: 30, open: 4.2, dmg: 16, named: 'HE WILL WAIT', kicker: 'THE DARK', line: { jedi: 'He stands out there and watches. Leave the lamp, and find him.' } } },
  ],
  done: 'He went to the door that they were asleep behind, and he knocked on it.',
};

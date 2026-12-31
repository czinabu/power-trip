// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TOVE: chapter 6 of CROSSED OUT (data/campaign-six.js), the one who ran. Vexis's third student lived at the academy when Six came to it,
// and taught Six to read tracks. A year ago she walked out. She is in a wreck on Jakku, and Six is sent to bring her home.
// Played by game/tove.js on its own ground (world/arenas/recuts/tove.js; the places are CUT_SPOTS.tove).
//
// The hunt is a lesson turned round: she knows exactly how whoever comes will look, so she has laid tracks for them. The true ones drag
// the left foot, which the river on the ash road burned. The false ones have two good feet, or drag the wrong one, or are too neat. Last of
// all there are none, because she swept them. Following her so well is what brings the Empire to her door.
//
// Her lamp is not lit, so that nobody comes. Vexis was kind to her, and she could never go anywhere he didn't know about: both are true, and
// nobody in it may say that either cancels the other. It must not be said here who hid Six, nor how long Vexis stood outside the farmhouse.
// The First Blade ("One") is only spoken of, and never as he or she. Nor is Six.

import { CUT_SPOTS } from './recuts.js';

export const TOVE_ID = 'tove';
const P = CUT_SPOTS.tove, VEXIS = 'DARTH VEXIS', YOU = 'YOU', TOVE = 'TOVE';
const say = (who, line, o) => ({ who, say: line, ...o });

/* THE HUNT. At each fork there are two or three sets of tracks (P.forks, the first is hers). `look`: what Six makes of each,
   `coin`: what she left at the end of a false one, in her own voice */
export const HUNT = {
  sign: 4.6, end: 3.2,                  // m along a set of tracks where you stoop to look · how near its end you have followed it
  nag: 50,                              // s at a fork until Six says which it is
  trap: { grunt: 1, blaster: 1 }, dmg: 6,   // who hears the noise a false one makes, and what the flash costs
  forks: [
    { look: ['It drags. The left foot. That is her.', 'Somebody with two good feet.'],
      coin: [null, 'That was a trader. You never looked at the feet.'], hint: 'The left foot. She always dragged the left foot.' },
    { look: ['The left again. Short steps. She was tired.', 'It drags, but it is the right foot.'],
      coin: [null, 'Wrong foot. I walked that one backwards, and it hurt.'], hint: 'It is the left one. She can\'t change which foot it is.' },
    { look: ['Nothing at all. Somebody has swept the sand.', 'The left foot, and every step the same. Nobody limps that neatly.', 'The wrong foot again.'],
      coin: [null, 'You saw what you wanted to see. That is how he gets people.', 'Still looking down. If this is Six, I am sorry about the noise.'], hint: 'Where there is nothing. That is where she went.' },
  ],
};
export const HUD = { hunt: 'FOLLOW THE LEFT FOOT', look: 'WHICH ONE IS HERS?', back: 'NOT HERS · GO BACK TO THE FORK', foes: 'THEY HEARD THAT', mouth: 'SOMEBODY LIVES IN HERE', hunters: 'NOBODY LEAVES HERE TO TELL THEM' };
export const WORDS = {
  start: [say(VEXIS, 'She drags the left foot. The river did that. She taught you to read tracks, Six, so she knows what you will look for.')],
  forks: [null, [say(YOU, 'She came through here at night. She walked round everything that shines.')], [say(YOU, 'She knows it is me.'), say(VEXIS, 'She hopes it is you. She will be thinking of who else it could have been.')]],
  mouth: [say(YOU, 'A broom. She swept all the way to her own door.')],
  hunters: [say('THE HUNTERS', 'There. The one in the robe led us right to her.'), say(VEXIS, 'You only looked in front of you. None of them may leave, Six.')],
  last: [say(YOU, 'I read her tracks, and they read mine.')],
};
// who followed you: one lot, and then the rest
export const HUNTERS = [{ grunt: 3, blaster: 2 }, { grunt: 2, blaster: 1, lancer: 2 }];

/* AFTER THE DUEL: she is down under her own window, and the lamp on the sill is out. Its frame: her, +z back toward the way in. The answer is
   given with your hands: a press takes her home, F held lets her run (ui/two-ways.js) */
export const TALK = {
  at: { x: P.window[0], z: P.window[1] + 2.5, yaw: 0 }, choice: 'tove', ways: { strike: 'back', spare: 'run' },
  you: [0.25, null, 1.9, Math.PI], party: [[2.4, null, 2.6], [-2.4, null, 2.6], [0, null, 3.8]], out: [0.2, 4.2, 0], gap: 0.5,
  risen: [-0.5, null, 0.15], door: [-1.4, null, 15], sill: [0.45, null, -2.1, Math.PI + 0.35],
  shots: {
    wide: { from: [4.2, 1.9, 5.2], to: [0, 1.45, -0.6], fov: 46, push: 0.06 },
    her: { from: [0.95, 1.55, 1.35], to: [0, 1.2, 0], fov: 36, push: 0.06 },
    you: { from: [-0.9, 1.25, 0.1], to: [0.25, 1.95, 1.95], fov: 40, push: 0.05 },
    two: { from: [3.9, 1.6, 1.1], to: [0.1, 1.45, 0.9], fov: 42, push: 0.05 },
    lamp: { from: [0.8, 2.0, -0.6], to: [0, 1.72, -3.0], fov: 34, push: 0.07 },
    up: { from: [1.35, 2.0, 1.55], to: [-0.5, 1.92, 0.1], fov: 36, push: 0.05 },
    upyou: { from: [1.4, 2.05, -0.1], to: [0.25, 1.98, 1.9], fov: 40, push: 0.05 },
    go: { from: [-2.5, 2.1, -1.7], to: [-0.6, 1.5, 6], fov: 46, push: 0.05 },
    sill: { from: [-2.4, 1.85, -0.5], to: [0.25, 1.75, -2.5], fov: 40, push: 0.06 },
    glow: { from: [-1.35, 1.95, -1.3], to: [0, 1.72, -3.04], fov: 36, push: 0.06 },
    far: { from: [-2.6, 1.7, 7.2], to: [0.3, 1.7, -2.4], fov: 40, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.6 },
    { shot: 'her', who: TOVE, say: 'You took the one I swept.' },
    { shot: 'you', who: YOU, say: 'You taught me to look for what somebody has tidied.' },
    { shot: 'her', who: TOVE, say: 'I was hoping it was you. I was hoping it wasn\'t, too.', gap: 0.8 },
    { shot: 'you', who: YOU, say: 'He could have sent One.' },
    { shot: 'her', who: TOVE, say: 'If he were angry, he would have. Is he angry?' },
    { shot: 'you', who: YOU, say: 'No. Your bed is still made up.' },
    { shot: 'her', who: TOVE, say: 'That is the worst part.', gap: 1.1 },
    { shot: 'lamp', who: YOU, say: 'You have a lamp. It isn\'t lit.' },
    { shot: 'lamp', who: TOVE, say: 'If it\'s lit, somebody comes.', gap: 1.3 },
    { shot: 'you', who: YOU, say: 'That is what they are for.' },
    { shot: 'her', who: TOVE, say: 'He sat up with me when I had the fever. Four nights. Nobody had ever done that.' },
    { shot: 'you', who: YOU, say: 'Then why did you go?' },
    { shot: 'her', who: TOVE, say: 'Have you ever tried the gate? It isn\'t locked.' },
    { shot: 'you', who: YOU, say: 'I know it isn\'t.' },
    { shot: 'her', who: TOVE, say: 'Have you ever seen anybody go through it?', gap: 1.5 },
    { shot: 'two', who: YOU, say: 'The Empire knows where this is now. There will be more of them.' },
    { shot: 'two', who: TOVE, say: 'I know. I hear them at night. I sleep anyway. I never did, up there.' },
    { shot: 'you', who: VEXIS, say: 'Tell her nobody is angry, Six. Tell her to come home.', gap: 0.8 },
    { shot: 'her', who: TOVE, say: 'I won\'t walk back up that road. Not if you ask me nicely.', gap: 0.5 },
    { shot: 'two', act: 'ask', wait: 'answer', for: 0.4 },
  ],
  then: {
    back: [
      { shot: 'you', who: YOU, say: 'They will kill you out here.' },
      { shot: 'her', who: TOVE, say: 'Probably.' },
      { shot: 'you', who: YOU, say: 'Then I am not leaving you to them.', gap: 0.7 },
      { shot: 'her', who: TOVE, say: 'That is just how he said it.', gap: 1.2 },
      { shot: 'up', act: 'up', for: 1.3 },
      { shot: 'up', who: TOVE, say: 'You\'ll have to walk behind me. If you walk in front, I\'ll stop.' },
      { shot: 'upyou', who: YOU, say: 'I know.', gap: 0.7 },
      { shot: 'lamp', who: TOVE, say: 'Leave that here. I don\'t want to see it lit.', gap: 0.7 },
      { shot: 'go', act: 'go', for: 1.8 },
      { shot: 'go', who: VEXIS, say: 'Is she with you? Good. Good. Walk slowly. She won\'t say that her foot hurts.', gap: 1.4 },
    ],
    run: [
      { shot: 'you', who: YOU, say: 'Which way will you go?' },
      { shot: 'her', who: TOVE, say: 'Don\'t ask me. Then you won\'t have to lie to him.', gap: 0.8 },
      { shot: 'up', act: 'up', for: 1.3 },
      { shot: 'up', who: TOVE, say: 'You could come. It\'s only a gate.', gap: 1.2 },
      { shot: 'upyou', who: YOU, say: 'There are nine of them now.' },
      { shot: 'up', who: TOVE, say: 'There were three of us, once. It\'s always somebody.', gap: 0.9 },
      { shot: 'go', act: 'go', for: 2.2 },
      { shot: 'go', who: YOU, say: 'Sweep behind you.', gap: 1.4 },
      { shot: 'sill', act: 'sill', ask: 'lightlamp' },
      { shot: 'sill', act: 'light', for: 1.8 },
      { shot: 'sill', who: VEXIS, say: 'Six. Have you found her?' },
      { shot: 'sill', who: YOU, say: 'I found where she was. I left a light on in it.', gap: 1.6 },
      { shot: 'glow', who: VEXIS, say: 'Then they will all be looking there. And not at the road.', gap: 1.0 },
      { shot: 'far', who: VEXIS, say: 'Come home, Six.', gap: 1.6 },
    ],
  },
};

export const TOVE_MISSION = {
  id: TOVE_ID, title: 'TOVE', heroes: ['jedi'], story: 'crossed', order: 6, rank: 2, campaignOnly: true, routes: false,
  blurb: 'a hunt through a field of wrecks, after somebody who taught you how to hunt',
  level: { name: 'CROSSED OUT — TOVE', sub: 'The starship graveyard, Jakku. The sun is going down.', arena: 104, floor: 0xa88a60, fog: 0xd89a78, sky: 0x4a4a80, layout: 'graveyard', cut: TOVE_ID, waves: [], hazards: {} },
  start: P.start, kit: 6,
  objectives: [
    { kind: 'tovehunt', title: 'FOLLOW HER TRACKS', music: 'infiltrate', task: 'Look at the tracks, and find which are hers' },
    { kind: 'tovehunters', start: [0, -11, 0], title: 'THE EMPIRE FOLLOWED YOU', music: 'battle', task: 'Let none of them leave' },
    { kind: 'duel', start: [0, -20.5, Math.PI], title: 'FIGHT TOVE', music: 'duel', task: 'Win the duel',
      say: 'She will not come because you ask. Try not to hurt her more than you must.',
      enter: 'Somebody has been standing in the dark at the back.',
      foe: 'acolyte', name: TOVE, form: 'shien', kicker: 'THE THIRD OF HIS STUDENTS', line: 'I heard all that. You brought them to my door, Six. You always did walk too heavily.', hp: 3.2, dmg: 0.95, scale: 1.0, tint: 0xd8a24a, at: P.duel,
      duel: { block: 0.78, posture: 145, feint: 0.3, chain: 3, counter: 0.45 }, rage: 0.4, rageDuel: { chain: 3, counter: 0.5 }, yields: 'tovetalk',
      twist: { kind: 'stalker', first: 9, every: 15, rageEvery: 11, hide: 1.8, tell: [1.7, 1.1], back: 4, dust: [0xd4a878, 0xa47a58], quiet: true, named: 'SHE PUTS THE SAND BETWEEN YOU', kicker: 'TOVE', line: { jedi: 'Listen for the foot that drags, and turn to meet her.' } } },
  ],
  done: 'She was only ever as hard to find as she needed to be.',
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW EACH HERO'S SCENES ARE FILMED, and the one line in each that gets a real close-up (game/cutscene.js filmCut, dress).
// Whoever is playing decides the style, whatever the scene: a talk, a duel's entrance, a boss's arrival. Edit freely.
//
//   The Jedi's lens is still and balanced: level with the eyes, the pair square on, faces in the middle, nothing moves but a
//   slow push in. The Mandalorian's is a Western's: low, wide, faces off to one side with the open ground beside them, and a
//   slow pan. The trooper's is a camera in somebody's hands, close in among the squad.
//
//   single   someone talking or listening on their own
//     lenses   angles of view to try, longest lens first (degrees, top to bottom of the frame)
//     tall     how much height the frame takes in, as a share of the usual, at the start and the end
//     up       the lens over (+) or under (-) their eyes, in metres (it looks up or down at them from there)
//     aside    how far off the middle they sit, as a share of the frame's width: the open side is the side they face. Start, end
//   pair     the two of them side by side: lenses, tall and up the same · turn: how far round from square on, start and end
//     look     how far under their eyes the middle of the frame is
//   hand     a camera in somebody's hands: how far the picture wanders (a share of its height), its tilt (radians), how fast.
//            It goes by Settings, CAMERA SWAY, and is gone on COMFORT and with reduced motion
//   key      the close-up: `tall` metres of the frame's height, `up` and `aside` as above, and how it arrives.
//              push: no cut, one slow move in from a wider frame over the whole line · cut: straight in, and hold ·
//              snap: the operator zooms in on the moment (a cut, when `hand` is off)
export const SCENE_STYLE = {
  jedi: {
    single: { lenses: [18, 22, 28, 36, 46], tall: [1.02, 0.9], up: 0, aside: [0, 0] },
    pair: { lenses: [24, 30, 36, 42], tall: [1.08, 1], up: 0, turn: [0, 0], look: 0.45 },
    hand: null,
    key: { how: 'push', tall: [1.7, 0.86], up: 0, aside: [0, 0] },
  },
  mando: {
    single: { lenses: [32, 36, 42, 28, 22], tall: [1.12, 1.06], up: -0.72, aside: [0.13, 0.2] },
    pair: { lenses: [40, 46, 36, 30], tall: [1.16, 1.12], up: -1.35, turn: [-0.34, 0.26], look: 0.2 },
    hand: null,
    key: { how: 'cut', tall: [0.88, 0.83], up: -0.12, aside: [0.05, 0.07] },
  },
  trooper: {
    single: { lenses: [28, 32, 38, 24, 46], tall: [0.94, 0.88], up: 0.08, aside: [0.06, 0.05] },
    pair: { lenses: [34, 40, 30, 46], tall: [0.96, 0.92], up: 0.05, turn: [0.5, 0.42], look: 0.42 },
    hand: { move: 0.02, roll: 0.009, rate: 1 },
    key: { how: 'snap', tall: [0.98, 0.94], up: 0.02, aside: [0.03, 0.03] },
  },
};
export const styleOf = (hero) => SCENE_STYLE[hero] || SCENE_STYLE.jedi;

/* THE LINE THAT MATTERS MOST in a scene, by a few of its words. A voice in the hero's ear is a close-up of the hero hearing
   it. A scene with none of these picks for itself, by what the line feels like (KEY_FEEL, data/feelings.js), how short it is
   and how late it comes */
export const KEY_LINES = [
  // the Jedi
  'why the Order hides', 'Guard up, this time', 'Three somebodies', 'And I opened it', 'I already know the way down', 'was my student too', 'Because I held the steps',
  'Nobody would hear them', 'Ilsa did not wait', 'on the night the order came', 'does not find the rest', 'We are looking for children', 'He still pours your cup', 'So am I. Come home',
  'He knows we are here', 'You should have let me go', 'He made me stand watch', 'Because you were scared', 'the last thing they watch',
  // the Mandalorian
  'Somebody might be alive', 'It\'s right THERE', 'Not a bucket with eye', 'Rook?', 'Get on the ship, Rook', 'By the old custom',
  'Then she flies off it', 'Yes.', 'Brakka never answers', 'Then find out', 'I have nothing left to sell', 'making helmets for children',
  'The boy asks for you', 'Then let us knock',
  // the trooper
  'we are not following it', 'Same face', 'the way they taught us', 'The ship that put the chips in', 'twenty-one and good at it',
  'dream about the rain', 'You switched our chips off', 'Because you three asked questions', 'It is an invitation', 'Not mine. Ours', 'I remember.',
];
export const KEY_FEEL = { sad: 3, afraid: 3, shocked: 2.6, angry: 2.4, menace: 2.2, warm: 2, worried: 1.6, firm: 1, wry: 0.8, asking: 0.8, calm: 0 };

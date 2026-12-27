// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CHOICE ON THE DOCK: how the long chase ends in the Jedi's story (played by game/dock.js). Ilsa is beaten in front of her
// own ship, and she is not finished for you: she is on her knees with her saber out of reach, and what happens next is in
// your hand. Everything is in the scene's own frame: where she kneels, +z toward you, her ship behind her. Edit freely.

const ILSA = 'ILSA VENN', KAST = 'GENERAL KAST', HERO = 'YOU';
export const DOCK = {
  at: { x: 0, y: 0, z: 134.4, yaw: Math.PI },
  choice: 'ilsa',                                 // whose answer this is (data/campaign-jedi.js JEDI_CHOICES), and how each is given:
  ways: { strike: 'struck', spare: 'spared' },    // a press of the blade · F held, and the blade put out
  her: [0, 0, 0], hilt: [-1.25, 0.05, 0.75], book: [0.95, 0.06, 0.35],
  point: [0.42, 1.42, 1.42], low: [-0.38, 1.0, 1.75], clasp: [0.1, 1.24, 0.7], near: 1.5,   // where the hand with the blade in it is · where the two hands meet, and how near he comes for it
  scene: {
    you: [0.12, null, 1.95, Math.PI], party: [[-2.0, null, 3.3], [2.1, null, 3.4], [0.5, null, 4.6]], out: [0.12, 2.3, Math.PI], gap: 0.35,
    shots: {
      down: { from: [2.7, 1.25, 4.6], to: [-0.15, 1.25, -0.4], fov: 44, push: 0.08 },
      her: { from: [0.95, 1.62, 1.2], to: [0.0, 1.3, 0.05], fov: 36, push: 0.1 },
      you: { from: [-1.15, 1.3, 0.3], to: [0.1, 2.0, 1.95], fov: 38, push: 0.05 },   // (past the blade, with nothing of it over his face)
      two: { from: [4.3, 1.5, 0.95], to: [0, 1.32, 0.95], fov: 40, push: 0.05 },
      hands: { from: [1.5, 1.45, 0.3], to: [0.05, 1.27, 0.76], fov: 34, push: 0.06 },
      up: { from: [2.9, 1.85, 1.75], to: [-0.1, 1.82, 0.85], fov: 38, push: 0.08 },
      hilt: { from: [-2.2, 0.34, 1.5], to: [-0.75, 0.3, 0.3], fov: 40, push: 0.08 },
      after: { from: [2.6, 5.6, 5.0], to: [0.0, 0.3, 0.6], fov: 40, push: -0.05 },
    },
    beats: [
      { shot: 'down', act: 'down', for: 1.8 },
      { shot: 'her', who: ILSA, say: 'Go on. He taught me that the Order always finishes it. Prove him right.' },
      { shot: 'you', who: KAST, say: 'Whatever you choose, I will stand by it. But you are the one who has to live with it.' },
      { shot: 'two', act: 'ask', wait: 'answer', for: 0.4 },
    ],
    // and what comes of it
    then: {
      spared: [
        { shot: 'you', act: 'off', for: 1.3 },
        { shot: 'hands', act: 'hand', for: 1.5 },
        { shot: 'her', who: ILSA, say: 'You dropped your guard.' },
        { shot: 'up', act: 'up', who: HERO, say: 'I know.', for: 2.2 },
      ],
      struck: [
        { shot: 'hilt', act: 'strike', for: 2.2 },
        { shot: 'after', act: 'after', for: 3.0 },
      ],
    },
  },
};

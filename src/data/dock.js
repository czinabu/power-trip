// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CHOICE ON THE DOCK: how the long chase ends in the Jedi's story (played by game/dock.js). Ilsa is beaten in front of her
// own ship, and she is not finished for you: she is on her knees with her saber out of reach, and what happens next is in
// your hand. Everything is in the scene's own frame: where she kneels, +z toward you, her ship behind her. Edit freely.

const ILSA = 'ILSA VENN', KAST = 'GENERAL KAST', HERO = 'YOU';
// who came to the dock with you, if you struck General Kast down at her trial: the clones who came out of Longwater
const guard = ({ general, sexton } = {}) => general !== 'struck' ? KAST : sexton === 'lost' ? 'HINGE' : 'COMMANDER SEXTON';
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
      // (General Kast dead at her own trial, Commander Sexton has the comms: he was there)
      { by: 'general', struck: { shot: 'you', who: 'COMMANDER SEXTON', say: 'I will not tell you what to do, General. I was on Hoth.' },
        else: { shot: 'you', who: KAST, say: 'Whatever you choose, I will stand by it. But you are the one who has to live with it.' } },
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

/* IN HER PLACE: the second thing that is asked there, straight after the first (game/dock-cross.js). The comm on her wrist goes, and it is Darth
   Vexis. The Knight doesn't turn in a night: they won't let go of somebody, for the second time. Gone, the rest of the story is
   data/knight-road.js; not gone, it goes on as it always did. Neither is called the right one. In the dock's own frame. */
const VEXIS = 'DARTH VEXIS', say = (who, line, o) => ({ who, say: line, ...o });
export const CROSS = {
  choice: 'cross', ways: { strike: 'stay', spare: 'went' }, default: 'stay',
  you: [0.12, null, 1.95, Math.PI], party: [[-2.6, null, 3.6], [2.6, null, 3.8], [0.5, null, 5.0]], out: [0.12, 2.3, Math.PI], gap: 0.5,
  her: [-1.1, 0.2, 0.55], go: [0, null, -4.6, Math.PI],
  shots: {
    two: { from: [4.0, 1.75, 2.0], to: [-0.3, 1.6, 1.0], fov: 42, push: 0.05 },
    you: { from: [1.0, 1.95, 0.15], to: [0.12, 2.03, 1.95], fov: 38, push: 0.05 },
    close: { from: [-0.45, 2.05, 0.5], to: [0.12, 2.16, 1.95], fov: 36, push: 0.04 },
    her: { from: [0.75, 2.0, 1.6], to: [-1.1, 1.9, 0.2], fov: 38, push: 0.05 },
    low: { from: [1.9, 1.15, 1.5], to: [0, 0.35, 0.1], fov: 40, push: 0.06 },
    ship: { from: [1.3, 1.9, 4.9], to: [-0.3, 2.4, -8], fov: 48, push: 0.07 },
    go: { from: [1.1, 1.8, -0.4], to: [-0.1, 2.0, -7], fov: 46, push: 0.08 },
  },
  // (`party`: there are more of you, and they come too)
  beats: ({ ilsa, ...rest }, party) => { const up = ilsa !== 'struck', KAST = guard(rest), her = up ? 'her' : 'low'; return [
    { shot: her, act: 'call', for: 1.4 },
    ...(up ? [
      { shot: 'her', ...say(ILSA, 'That\'s him. He calls when I\'m late.', { gap: 0.7 }) },
      { shot: 'two', ...say(VEXIS, 'Seven? You are not alone.') },
      { shot: 'you', ...say(HERO, 'No. She isn\'t.', { gap: 0.8 }) },
    ] : [
      { shot: 'low', ...say(VEXIS, 'Seven? You are late.', { gap: 1.2 }) },
      { shot: 'you', ...say(HERO, 'She\'s dead.', { gap: 1.4 }) },
      { shot: 'low', ...say(VEXIS, 'I had wondered which of you it would be.', { gap: 1.0 }) },
    ]),
    { shot: 'close', ...say(VEXIS, 'Then you are Oren\'s student. He is here with me. He has stopped asking what day it is.') },
    { shot: 'you', ...say(HERO, 'Let me talk to him.') },
    { shot: 'close', ...say(VEXIS, 'I was going to finish it tonight. I would sooner have somebody to talk to.', { gap: 0.8 }) },
    { shot: 'ship', ...say(VEXIS, 'Her ship knows the way. Come back in her place, ' + (party ? 'and he lives. Bring whoever is standing next to you, and nobody else.' : 'by yourself, and he lives.') + ' Nobody will come after you if you don\'t. You will only know.', { gap: 0.8 }) },
    { shot: 'two', ...say(KAST, 'He is lying to you.') },
    up ? { shot: 'her', ...say(ILSA, 'He isn\'t. He never has to.', { gap: 1.2 }) } : { shot: 'you', ...say(HERO, 'I don\'t think he is.', { gap: 1.2 }) },
    { shot: 'two', act: 'ask', wait: 'answer', for: 0.4 },
  ]; },
  then: ({ ilsa, tarn, sera, ...rest }, party) => { const up = ilsa !== 'struck', KAST = guard(rest); return {
    went: [
      { shot: 'you', ...say(HERO, 'I let go of that door once. I\'m not doing it again.', { gap: 0.8 }) },
      { shot: 'two', ...say(KAST, 'You would be going ' + (party ? 'without the rest of us' : 'alone') + ', Knight. I can\'t send anybody after you.') },
      { shot: 'you', ...say(HERO, ['I know.', tarn !== 'struck' && 'Tell Tarn that I\'m sorry.', sera !== 'struck' && 'Tell Sera that there was nothing she could have said.', tarn === 'struck' && sera === 'struck' && 'Nobody else has to.'].filter(Boolean).join(' '), { gap: 0.8 }) },
      ...(up ? [{ shot: 'her', ...say(ILSA, 'There\'s somebody called Harl, in the bed by the window. Say that I\'m late.', { gap: 1.4 }) }] : [{ shot: 'low', for: 1.8 }]),
      { shot: 'go', act: 'go', for: 2.2 },
      { shot: 'go', ...say(VEXIS, 'Good. Are you cold? There is a coat behind her seat.', { gap: 1.8 }) },
    ],
    stay: [
      { shot: 'you', ...say(HERO, 'No.', { gap: 1.0 }) },
      { shot: 'close', ...say(VEXIS, 'No?') },
      { shot: 'you', ...say(HERO, 'He told me to run, and I ran. I\'ll come for him when I\'m not running.', { gap: 1.0 }) },
      { shot: 'close', ...say(VEXIS, 'He told somebody that before. I shall tell him that you said it.', { gap: 1.4 }) },
      { shot: 'two', act: 'off', ...say(KAST, 'We will get him back.') },
      { shot: 'you', ...say(HERO, 'You don\'t know that.', { gap: 1.2 }) },
    ],
  }; },
};

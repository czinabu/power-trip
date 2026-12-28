// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LIFT DOOR (the ARC trooper's story, between the last uplink and the Marshal, played by game/lift-door.js). Edit freely.
//
// The Marshal is on his way down, and there is nothing to do but stack up and wait. The Captain is behind you, with his hand on
// your shoulder, where you can't see his face: so he answers what you asked him in the canyon (data/no-answer.js). General Kast
// switched off three chips (data/campaign-trooper.js lothal). He was never one of the three.
// It is also how you get through the next ten minutes: boss/order-reach.js.
//
//   door   the scene. A shot's and a beat's fields: game/beats.js. The door is at -z; a lens at +z sees your backs
//   lift   the light of it coming down the spire: m a second, and as low as it comes before the scene lets it in
const YOU = 'YOU', CAPT = 'THE CAPTAIN';
const you = (say, o) => ({ who: YOU, say, ...o }), capt = (say, o) => ({ who: CAPT, say, ...o });

export const LIFT_DOOR = {
  hud: { title: 'STACK UP AT THE LIFT DOOR', status: 'THE LIFT IS COMING DOWN' },
  say: [{ who: 'COMMANDER SEXTON', say: 'It has stopped. He has put his rifle down. Whoever you are up there: thank you. After you.' }, capt('The spire is dark, and the lift is moving. That is him.'), capt('Stack up on the door, brother. I have your back.')],
  near: 3.2, off: 1.2,                  // m from your place in the stack · m from there to the door
  him: [0.12, 0.86],                   // his place: right behind yours, over your left shoulder
  lift: { from: 30, rate: 0.62, wait: 9, last: 0.9 },
  door: {
    gap: 0.35, you: [0.55, null, 0, Math.PI], party: [[-1.7, null, 1.7, Math.PI], [1.9, null, 1.9, Math.PI], [0.2, null, 2.9, Math.PI]], out: [0.3, 4.6, Math.PI],
    squad: [[-1.25, -0.2], [-1.4, 0.74], [3.1, 0.5], [-3.4, 1.0]],
    shots: {
      wide: { from: [1.9, -0.3, 4.6], to: [-0.15, 2.2, -1.2], fov: 52, push: 0.05 },
      two: { from: [-0.42, 2.32, -1.3], to: [0.33, 2.12, 0.4], fov: 42, push: 0.03 },
      his: { from: [-0.55, 2.02, -0.3], to: [0.12, 1.92, 0.86], fov: 34, push: 0.06 },
      you: { from: [0.0, 2.35, -1.05], to: [0.45, 2.22, 0.2], fov: 38, push: 0.05 },
      vant: { from: [-0.2, 2.35, -1.1], to: [-1.28, 2.12, 0.1], fov: 38, push: 0.05 },
      lift: { from: [1.7, -0.2, 2.7], to: [0, 8.5, -2.2], fov: 62, push: 0 },
      hand: { from: [-0.85, 2.55, 0.0], to: [0.3, 2.1, 0.45], fov: 40, push: 0.08 },
      door: { from: [1.7, 2.0, 3.3], to: [-0.05, 2.3, -1.9], fov: 46, push: 0.16 },
    },
    beats: [
      { shot: 'wide', act: 'stack', for: 1.6 },
      { shot: 'two', ...capt('You asked me what I hear at night.') },
      you('Wind, you said.'),
      { shot: 'his', ...capt('Kast switched off three chips, brother. Yours. Vant\'s. Brisk\'s.') },
      capt('Count us.', { gap: 0.6 }),
      { shot: 'you', act: 'turn', ...you('Captain—', { gap: -0.35 }) },
      { act: 'front', ...capt('Eyes on the door.') },
      { shot: 'vant', act: 'count', for: 1.3 },
      { shot: 'his', ...capt('Nobody switched mine off. I hear it every night. And every night I say no.') },
      { shot: 'two', ...you('How?') },
      { shot: 'his', ...capt('It wants you to do something. So you do nothing. Hands still, and you wait. It runs out of words before I do.') },
      { shot: 'lift', act: 'near', for: 1.7 },
      { shot: 'hand', ...capt('If it gets as far as you in there—', { gap: -0.2 }) },
      you('Hands still.'),
      { shot: 'two', act: 'offer', ask: 'gohand' },
      { shot: 'door', act: 'open', ...capt('Right behind you, brother.') },
      { act: 'back', for: 0.9 },
    ],
  },
};

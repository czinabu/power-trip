// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MARSHAL'S GARRISON, ITS LAST FEW MINUTES (the ARC trooper's story, played by game/ramp.js). Edit freely.
//
//   knee     he is beaten and he is on a knee. Your hand on his shoulder, the way his was on yours (data/midnight.js), and he
//            argues back: you were let off the order, and nobody ever let him off it
//   the run  his gunship is down at your landing zone and they are dragging the Captain up its ramp. Halfway there the Captain
//            orders you to stay where you are, and THE GAME AGREES WITH HIM: the objective is STAND DOWN, its marker is at your
//            feet. It is the first time this story asks you not to do as you are told (the second: data/order-reach.js)
//   reach    you ran on: you have his hand, for as long as you can hold it
//   stay     you did as you were told: "Good. Good sol—", and he hears himself say it
//
// A shot's and a beat's fields: game/beats.js.
const YOU = 'YOU', MARSHAL = 'THE MARSHAL', CAPT = 'THE CAPTAIN', VANT = 'SGT. VANT', BRISK = 'BRISK';
const you = (say, o) => ({ who: YOU, say, ...o }), him = (say, o) => ({ who: MARSHAL, say, rival: true, ...o }), capt = (say, o) => ({ who: CAPT, say, ...o });

export const RAMP = {
  ship: { hull: 0x5c616c, dark: 0x363a44, stripe: 0xa82a22, door: 0xff7a4a, come: 4.6, high: 30, away: 70, lift: 9, top: 11, go: 13, over: 5.5 },   // its colours · s it takes to come down, from how high and far · how it leaves: m/s² up, m/s at most, m/s² along, s until it is gone
  drag: { wait: 1.0, pace: 2.3, up: 1.35, at: 1.95, gang: 0.62 },   // s before they start · m/s along the ground, and up the ramp · m down the ramp where they have to stop with him · m each of the two is from his middle
  order: 1.7,                    // s into the run: "Stay where you are!"
  ring: 3.2,                     // m from where you were told to stay that is still staying there
  sit: 6.5, max: 34,             // s of not coming any nearer, and s in all, before the ramp shuts
  reach: 2.7,                    // m from the foot of the ramp
  gun: { every: [0.5, 0.9], off: [1.6, 4.2], dmg: 5 },   // its door gun, over your head and round your feet: s, m off, and what one costs you
  hud: { run: 'GET TO THE CAPTAIN', status: 'HIS GUNSHIP IS AT OUR LANDING ZONE', order: 'STAND DOWN', stay: 'THE CAPTAIN\'S ORDER: STAY WHERE YOU ARE', back: 'RETURN TO YOUR POSITION', near: 'GET TO THE CAPTAIN' },
  say: {
    run: [{ who: BRISK, say: 'It is at our landing zone! They have the Captain!' }],
    order: [capt('Stay where you are! All of you! That is an order!')],
    moved: [{ who: VANT, say: 'You heard the man, brother.' }, you('I heard him. Run!')],
    near: [{ who: VANT, say: 'The ramp! Get to the ramp!' }],
  },

  // him on his knee at 0, 0, facing you (+z), and the gate and the ship behind him (-z)
  knee: {
    gap: 0.35, you: [0.12, null, 1.12, Math.PI], party: [[-1.7, null, 2.2, 2.6], [1.8, null, 2.3, -2.6], [2.9, null, 1.6, -2.2]], out: [0, 1.6, Math.PI],
    squad: [[-2.1, 3.5], [2.2, 3.6], [-4.0, 2.7], [4.1, 3.2]],   // the four of them, round him, with their rifles on him
    shots: {
      wide: { from: [3.3, 1.35, -0.7], to: [0, 1.2, 0.75], fov: 46, push: 0.06 },
      two: { from: [-2.5, 1.5, 0.95], to: [0.05, 1.45, 0.5], fov: 42, push: 0.05 },
      his: { from: [1.0, 1.42, 1.0], to: [-0.04, 1.62, 0], fov: 40, push: 0.08 },
      hand: { from: [-1.25, 2.0, 0.8], to: [-0.2, 1.74, 0.06], fov: 40, push: 0.06 },
      you: { from: [-0.75, 1.45, -1.0], to: [0.12, 1.98, 1.1], fov: 42, push: 0.04 },
      off: { from: [-3.1, 1.6, 0.8], to: [0, 1.55, 0.95], fov: 50, push: 0.04 },
      sky: { from: [1.5, 1.0, 3.6], to: [0, 3.3, -9], fov: 58, push: 0 },
    },
    beats: [
      { shot: 'wide', act: 'down', for: 1.5 },
      { act: 'near', ask: 'shoulder' },
      { shot: 'two', act: 'hand', for: 0.7 },
      you('Come home, brother.'),
      { shot: 'his', ...him('You said no because she let you.') },
      him('I stood the watch that night. I heard her switch you off. One, two, three. Nobody called me in.'),
      { shot: 'you', ...you('Then come in now.') },
      { shot: 'hand', act: 'blue', for: 2.3 },
      { act: 'red', for: 0.8 },
      { shot: 'his', ...him('Nobody ever let me.', { gap: 0.5 }) },
      { shot: 'off', act: 'throw', for: 1.0 },
      him('You came for my orders. I came for your Captain.', { act: 'stood' }),
      { shot: 'sky', act: 'ship', ...capt('Contact, at the landing zone! They are all over th—', { gap: -0.5 }) },
      { act: 'gone', for: 1.5 },
    ],
  },
  // the foot of the ramp at 0, 0, and the ship up it, toward -z. `lift`: how high it has climbed by the time you lose him (m)
  onramp: {
    gap: 0.3, you: [0.12, null, 0.72, Math.PI], party: [[-1.7, null, 1.5, Math.PI], [1.9, null, 1.6, Math.PI], [0.2, null, 2.7, Math.PI]], out: [0, 0.9, Math.PI], lift: 0.8,
    squad: [[-2.6, 3.4], [2.9, 3.0], [-4.1, 2.2], [4.3, 3.9]],
    shots: {
      hands: { from: [-1.95, 2.1, 0.2], to: [-0.05, 1.85, -0.3], fov: 44, push: 0.08 },
      his: { from: [1.15, 2.15, 0.45], to: [0.0, 1.95, -1.15], fov: 42, push: 0.05 },
      you: { from: [1.2, 2.2, -1.0], to: [0.12, 2.0, 0.7], fov: 42, push: 0.04 },
      hold: { from: [-2.6, 1.35, 1.0], to: [0, 1.9, -0.6], fov: 46, push: 0.1 },
      up: { from: [1.1, 1.15, 3.6], to: [0, 4.4, -6], fov: 58, push: 0 },
      face: { from: [-0.55, 2.12, -0.75], to: [0.1, 2.1, 1.4], fov: 36, push: 0.06 },
    },
    beats: [
      { shot: 'hands', act: 'grab', for: 0.9 },
      { shot: 'his', ...capt('You never did take an order.') },
      { shot: 'you', ...you('Who do you think I got that from?') },
      { shot: 'hold', act: 'climb', ask: 'holdon', hold: true, time: 2.6 },
      { act: 'slip', ...capt('Do not come after me! That is an—', { gap: -0.5 }) },
      { shot: 'up', act: 'up', for: 2.2 },
      { shot: 'face', act: 'ear', ...capt('No. Forget that. Come and get me, brother.', { gap: 0.2 }) },
      { act: 'cut', for: 1.5 },
    ],
  },
  // you, stood where he told you to, facing the ship (-z)
  stood: {
    gap: 0.4, you: [0, null, 0, Math.PI], party: [[-1.6, null, 0.9, Math.PI], [1.7, null, 1.0, Math.PI], [0.2, null, 2.0, Math.PI]], out: [0, 0, Math.PI],
    squad: [[-2.6, 1.6], [3.0, 1.9], [-4.2, 0.6], [4.6, 1.0]],
    shots: {
      back: { from: [0.95, 2.05, 2.3], to: [-0.35, 1.8, -8], fov: 42, push: 0 },
      face: { from: [-0.6, 2.08, -1.95], to: [0.02, 2.02, 0], fov: 36, push: 0.1 },
    },
    beats: [
      { shot: 'back', act: 'shut', ...capt('Good. Good sol—', { gap: -0.45 }) },
      { act: 'leave', for: 2.4 },
      { shot: 'face', act: 'ear', ...capt('No. No, not that. Not to you.', { gap: 0.6 }) },
      capt('Come and get me, brother.', { gap: 0.2 }),
      { act: 'cut', for: 1.5 },
    ],
  },
};

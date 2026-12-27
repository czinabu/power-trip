// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NOBODY ANSWERS (the ARC trooper's story, THE HUNT, played by game/no-answer.js). Edit freely.
//
// The Captain's voice has been in your ear since the first mission, and the Marshal has him (data/ramp.js). So for a whole chapter the
// channel is empty: you take a camp, you report it the way you always have, and nothing comes back. Vant starts to do it for you. Then
// the Marshal leaves him at the top of the canyon with a question to ask him, and he doesn't answer it (he does: data/lift-door.js).
//
//   camps   one for each camp but the last: you, what is said if you press F there · then, after the quiet · alone, what Vant says if you don't
//   last    the last camp: he has learned how it goes
//   loose   the objective after the duel, and its scene. A shot's and a beat's fields: game/beats.js
//           (what the squad's armour turns into, ARC or commando, belongs right after it: the Captain is on his feet, and there is one fight left)
const YOU = 'YOU', CAPT = 'THE CAPTAIN', VANT = 'SGT. VANT';
const you = (say, o) => ({ who: YOU, say, ...o }), capt = (say, o) => ({ who: CAPT, say, ...o }), vant = (say, o) => ({ who: VANT, say, ...o });

export const NO_ANSWER = {
  reach: 7, wait: 9, quiet: 2.4,      // m from the middle of a camp you can report from · s before Vant does it · s of nothing on the channel
  camps: [
    { you: [you('Captain. First camp is ours.')], then: [vant('He is not on the channel, brother.'), you('I know. Habit.')], alone: [vant('First camp is ours, Capt—')], late: [vant('Right. Habit.')] },
    { you: [you('Second camp is clear.')], then: [vant('It is not a report without his name on it.'), vant('Second camp is clear, Captain. All of us still standing.')], alone: [vant('Second camp is clear, Captain. All of us still standing.')], late: null },
  ],
  last: [vant('Last camp is clear, Captain. We are right behind you.')],
  hud: { title: 'CUT THE CAPTAIN LOOSE', status: 'HE IS AT THE TOP OF THE CANYON' },
  say: [vant('The Captain! There, where the ship was!')],
  near: 2.4,                          // m from him
  // him on his knees at 0, 0, facing you (+z)
  loose: {
    gap: 0.35, you: [0.25, null, 1.25, Math.PI], party: [[-1.9, null, 1.7, 2.4], [2.0, null, 1.6, -2.3], [-0.6, null, 2.6, Math.PI]], out: [0.6, 1.9, Math.PI],
    squad: [[-1.75, 2.5], [2.2, 2.7], [-3.1, 1.2], [3.5, 1.6]],
    shots: {
      wide: { from: [-3.3, 1.5, -0.4], to: [0.05, 1.2, 0.7], fov: 46, push: 0.06 },
      his: { from: [-0.85, 1.75, 1.35], to: [0.02, 1.5, 0], fov: 38, push: 0.06 },
      hands: { from: [1.1, 1.45, 0.85], to: [0.05, 1.25, 0.1], fov: 42, push: 0.06 },
      two: { from: [2.7, 1.75, 0.35], to: [0.1, 1.72, 0.65], fov: 42, push: 0.05 },
      up: { from: [-0.95, 2.05, 1.4], to: [0.02, 1.84, 0], fov: 34, push: 0.08 },
      vant: { from: [-0.75, 2.15, 0.45], to: [-1.75, 1.95, 2.5], fov: 38, push: 0.05 },
      you: { from: [-0.6, 2.2, -0.5], to: [0.25, 2.05, 1.25], fov: 38, push: 0.05 },
    },
    beats: [
      { shot: 'wide', act: 'bound', for: 1.2 },
      { shot: 'his', ...capt('You took your time.') },
      { shot: 'hands', act: 'cut', ask: 'cutloose', hold: true, time: 1.6 },
      { shot: 'two', act: 'free', ...you('You told me to stay where I was.') },
      capt('I say a lot of things. Get me up.'),
      { act: 'offer', ask: 'up' },
      { act: 'rise', for: 1.3 },
      { shot: 'up', ...capt('He left my comm in my ear. I heard every camp.') },
      { shot: 'vant', ...vant('All of it?') },
      { shot: 'up', ...capt('All of it. Say it again the next time you lose me.') },
      { shot: 'you', ...you('He told me to ask what you hear at night.', { gap: 0.2 }) },
      { shot: 'up', act: 'away', for: 1.9 },
      capt('Wind, mostly. Come on. He has a spire to get to, and so do we.'),
    ],
  },
};

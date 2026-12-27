// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WORD (the ARC trooper's story, the start of THE LAST ASSAULT, played by game/the-word.js). Edit freely.
//
// What you took at the end of the canyon (data/corps.js) is how the last assault opens. An ARC trooper has volunteers, and a battery
// laid on the right gun. A clone commando has Harrow Squad, and their charges are already under it. Either way it waits for you to
// say so, and either way the same gun is hit as hard, and the same number of men go up the beach beside you.
//
//   scenes   what is said, and the lenses (game/beats.js). The frame is the landing ground: the gun at -z, +x to the right of whoever faces it
//   men      the three who go in with you, to the end of the fight for the guns (squad defs: data/allies.js) · at: their places in the frame
//   hits     what comes down on the gun, or goes up under it: [s after the word, m to its right, m past it, how big]
//   left     what the men at the gun have left of their health · near: m from it that counts
//   after    what they say once the guns are yours: they hold them, and you go on
const YOU = 'YOU', VANT = 'SGT. VANT', STAVE = 'STAVE', RUNG = 'RUNG', COG = 'COG', TALLY = 'TALLY';
const by = (who) => (say, o) => ({ who, say, ...o });
const you = by(YOU), vant = by(VANT), stave = by(STAVE), rung = by(RUNG), cog = by(COG), tally = by(TALLY);
const clone = { role: 'rifle', model: 'clone', color: 0xe4e2da, eye: 0x5ab8ff }, katarn = (name, o) => ({ name, role: 'rifle', hero: 'trooper', cast: name, eye: 0x5fe0d0, color: 0x8f9a96, ...o });

// (Harrow stands a head higher than a line clone: h)
const lenses = (h) => ({
  wide: { from: [2.9, 0.9, -4.6], to: [-0.2, 1.75, 0.6], fov: 52, push: 0.06 },
  left: { from: [-0.35, 2.2 + h, -1.25], to: [-1.75, 2.0 + h, 0.5], fov: 36, push: 0.05 },
  right: { from: [0.35, 2.2 + h, -1.25], to: [1.75, 2.0 + h, 0.5], fov: 36, push: 0.05 },
  far: { from: [1.0, 2.2 + h, -1.5], to: [3.1, 1.95 + h, 0.75], fov: 38, push: 0.05 },
  vant: { from: [-1.75, 2.15, -1.1], to: [-3.1, 1.95, 0.75], fov: 38, push: 0.05 },
  you: { from: [-0.6, 2.25, -2.0], to: [0.03, 2.22, 0], fov: 40, push: 0.06 },
  gun: { from: [0.9, 3.1, 2.4], to: [0.35, 2.35, -14], fov: 28, push: 0.06 },
});
export const WORD = {
  hud: { title: 'GIVE THE WORD' },
  gun: 0,                       // which of the battery's (data/front.js relay `back`), and where they go to hold them
  squad: [[-3.1, 0.75], [4.4, 1.9], [-4.6, 2.0], [0.2, 3.2]],
  at: [[-1.75, 0.5], [1.75, 0.5], [3.1, 0.75]],
  near: 8, left: 0.4, ground: 3.2,   // (ground: m round each hit that the men of a line go down in)
  men: {
    arc: [{ ...clone, name: TALLY, cloth: 0xb8842e, variant: 2 }, { ...clone, name: 'LONG', cloth: 0xb8842e, variant: 0 }, { ...clone, name: 'DROP', cloth: 0xb8842e, variant: 2 }],
    commando: [katarn(STAVE), katarn(RUNG, { heroScale: 1.04 }), katarn(COG, { heroScale: 0.98 })],
  },
  hits: {
    arc: [[0.95, -2.2, -2.4, 3.8], [1.25, 2.4, -1.6, 3.8], [1.5, 0.3, -3.4, 5.2], [1.85, -3.6, 0.4, 3.8], [2.1, 3.4, 1.2, 3.8], [2.4, 0, 1.6, 5.2]],
    commando: [[0.5, -4.4, -2.6, 3.8], [0.66, -2.6, -3.1, 3.8], [0.82, -0.8, -3.4, 3.8], [0.98, 1.0, -3.4, 3.8], [1.14, 2.8, -3.1, 3.8], [1.75, 0, 0.6, 6.5]],
  },
  scenes: {
    arc: { gap: 0.35, you: [0, null, 0, Math.PI], party: [[-0.9, null, 2.0, Math.PI], [1.0, null, 2.1, Math.PI], [2.2, null, 2.4, Math.PI]], out: [0, -0.6, Math.PI], shots: lenses(0),
      beats: [
        { shot: 'wide', act: 'form', for: 1.3 },
        { shot: 'left', ...tally('Volunteers only for the first run, ARC. That is what we heard.') },
        { shot: 'you', ...you('Heard from who?') },
        { shot: 'left', ...tally('Nobody. So we came.') },
        { shot: 'vant', ...vant('The battery is laid on the right gun. It is waiting for you.') },
        { shot: 'you', act: 'raise', ask: 'theword' },
        { shot: 'you', act: 'drop', ...you('Now.'), for: 0.5 },
        { shot: 'gun', act: 'blow', for: 3.6 },
      ] },
    commando: { gap: 0.35, you: [0, null, 0, Math.PI], party: [[-0.9, null, 2.0, Math.PI], [1.0, null, 2.1, Math.PI], [2.2, null, 2.4, Math.PI]], out: [0, -0.6, Math.PI], shots: lenses(0.27),
      beats: [
        { shot: 'wide', act: 'form', for: 1.3 },
        { shot: 'far', ...cog('The right gun is sitting on every charge we own. We went in before it was light.') },
        { shot: 'right', ...rung('Cog sneezed.') },
        { shot: 'far', ...cog('Nobody heard.') },
        { shot: 'left', ...stave('Moss always gave the count. It goes with the place, Three.') },
        { shot: 'you', act: 'raise', ask: 'theword' },
        { shot: 'you', act: 'drop', ...you('Three. Two. One.'), for: 1.3 },
        { shot: 'gun', act: 'blow', for: 3.2 },
      ] },
  },
  after: {
    arc: [tally('We have the guns, ARC. The door is yours.')],
    commando: [stave('We will keep the guns, Three. Go and get your brother.')],
  },
  go: { pace: 5.2, for: 9 },   // back to the gun: m/s · s at the most
};

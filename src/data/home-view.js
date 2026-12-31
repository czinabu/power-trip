// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PLACE BEHIND THE HERO on the home screen (ui/home-view.js draws it). Each hero stands outside their home: the Jedi before the
// temple on Tython, the Mandalorian in the covert's canyon, the trooper on a platform in Kamino's sea, Six at the academy's gate on Mustafar. It is day there, and night
// while their story is in one of its dark chapters. The pictures (src/assets/home) are filmed in the game's own maps by
// tools/shots/home-views.mjs: run it again when one of these places changes.

/* the lens they are filmed with, and the home screen's own at rest: metres from the hero's feet */
export const LENS = { eye: 1.05, look: 1.4, back: 7.2, fov: 40 };
/* what a picture holds, in heights of the screen: room above and below for the camera's drift, and to the sides for a wide screen.
   The hero stands `x` of the way across it */
export const PLATE = { wide: 2.4, over: 1.1, x: 0.72, cols: 264, rows: 110, near: 2.4 };   // near: the closest a depth can say (m)

export const VIEWS = {
  jedi: {
    at: 'zone:tython', pos: [-14, 80], yaw: 0.02, air: 'motes',
    day:   { key: 0xfff0d0, keyI: 1.5, from: [-3, 5, 4.5], sky: 0xcfe2ff, ground: 0x8a9a5a, fill: 1.0, rim: 0xfff3d8, rim2: 0xfff3d8, rimI: 0.8, shade: 0.5, air: 0xfff2c4 },
    night: { key: 0x9db8ff, keyI: 0.9, from: [-3, 4, 5], sky: 0x4a66a8, ground: 0x101a14, fill: 0.5, rim: 0xffd9a0, rim2: 0x86a8ff, rimI: 1.7, shade: 0.5, air: 0xc8f08a },
    dusk: { tint: [0.16, 0.25, 0.44], lamp: [1, 0.74, 0.42], lit: [0.8, 0.08], warm: [0.22, 0.12] },
  },
  mando: {
    at: 'covert', pos: [-4, -16], yaw: Math.PI + 0.52, air: 'embers',
    day:   { key: 0xffc890, keyI: 1.4, from: [-4, 4, 3], sky: 0xd88a86, ground: 0x8a4a38, fill: 0.75, rim: 0xffc07a, rim2: 0xff9a6a, rimI: 1.8, shade: 0.5, air: 0xff9a4a },
    night: { key: 0xb4b0ff, keyI: 0.75, from: [-3, 4, 5], sky: 0x5a4a90, ground: 0x201018, fill: 0.5, rim: 0xd0c0ff, rim2: 0xffb870, rimI: 1.8, shade: 0.5, air: 0xff8a3a },
    dusk: { tint: [0.3, 0.225, 0.5], lamp: [1, 0.7, 0.4], lit: [0.72, 0.1], warm: [0.35, 0.1], low: 0.45, moon: [0.42, 0.4, 0.62] },   // (low: lamps only below this height, so the sun isn't one: it is the moon)
  },
  // Six before the academy on Mustafar, at the end of the ash road (data/ash-road.js), where the lamp is
  six: {
    at: 'mission:ash-road', pos: [2.2, -41], yaw: 3.26, air: 'embers',
    day:   { key: 0xffb48a, keyI: 1.25, from: [-3, 4, 4.5], sky: 0xa86a72, ground: 0x6a2c1c, fill: 0.75, rim: 0xff8a4a, rim2: 0xff5a34, rimI: 1.9, shade: 0.55, air: 0xff7a3a },
    night: { key: 0xc89ab8, keyI: 0.7, from: [-3, 4, 5], sky: 0x4a3458, ground: 0x2a100c, fill: 0.5, rim: 0xff7a44, rim2: 0xff5a34, rimI: 1.9, shade: 0.5, air: 0xff6a2a },
    dusk: { tint: [0.78, 0.5, 0.86], lamp: [1, 0.62, 0.32], lit: [0.34, 0.14], warm: [0.42, 0.12] },
  },
  trooper: {
    at: 'kamino', pos: [0, -36], yaw: Math.PI - 0.3, air: 'rain',
    day:   { key: 0xe6f2ff, keyI: 1.2, from: [2, 5, 4], sky: 0x9cc4ea, ground: 0x3a6a9a, fill: 0.75, rim: 0xd8f0ff, rim2: 0xd8f0ff, rimI: 1.3, shade: 0.45, air: 0xdff0ff },
    night: { key: 0xa8ccff, keyI: 0.7, from: [2, 4, 5], sky: 0x4a78a8, ground: 0x0c1c28, fill: 0.5, rim: 0xbfeaff, rim2: 0xbfeaff, rimI: 1.7, shade: 0.5, air: 0x9cc8f0 },
    dusk: { tint: [0.17, 0.25, 0.38], lamp: [0.62, 0.85, 1], lit: [0.8, 0.12] },
  },
};

/* THE DARK CHAPTERS of each hero's story (ids: data/campaign.js; Act IV's: data/campaign-gate.js). It is night while CONTINUE
   leads into one of them */
const GATE = ['gate-wake', 'gate-jedi', 'gate-warship', 'gate-heart'];
export const DARK = {
  jedi: ['last-lesson', 'siege', 'archive', 'lothal', 'trial-acrobat', 'mustafar', 'return', 'spearhead', 'chains', 'exegol', ...GATE],
  mando: ['finding', 'archive', 'refuge', 'trial-first', 'lothal', 'trial-acrobat', 'spearhead', 'exegol', ...GATE],
  six: ['other-door', 'seven', 'wardens-clerk'],
  trooper: ['order', 'refuge', 'mustafar', 'chase', 'spearhead', 'exegol', ...GATE],
};

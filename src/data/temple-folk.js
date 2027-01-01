// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TEMPLE'S PEOPLE (world/arenas/tython-folk.js): who lives in each wing of the hidden temple, how they're dressed,
// and what they do there. Edit freely.
//
// FOLK_LOOKS: each kind of person, as partial looks for the hero model (player/model/appearance.js, the customizer's
// options): one is picked per person by its seed. `scale` sizes them (a youngling is about 0.62), `saber` hangs a hilt at
// the belt, `drawn` puts a lit training saber in the hand instead.
// TEMPLE_FOLK: per wing, a list of people. Each one is either
//   walking a loop   { loop: [[x, z], …], speed (m/s), lead (metres along it: a file walks one behind another) }
//   or standing      { x, z, toward: [x, z] (who or what they face), talk: 0 or 1 (a pair takes turns talking) }
// plus `drill` (the saber drill's pace, with `phase`) or `kneel` (meditating). x, z in metres from the wing's middle.
// A hero figure costs far more to draw than a prop: keep a wing to about six.
// THE HOME GROWS (data/hub-growth.js): `grow: '<id>'` puts someone there only once that restoration is done (the younglings
// you rescued, the archivists back on their rounds, the council sitting again), `ruin: '<id>'` only until it is.
// THE STORY'S OWN PEOPLE stand among them (data/home-folk.js): `yields: '<place>[:<stage>]'` is away once somebody has that place,
// `or` has someone there for it even before their `grow` is done.
// HUB_FOLK: the same, for every hub that has people of this kind (the covert's foundlings and clan).

import { FOUNDLINGS } from './foundling.js';
import { CAST } from './cast.js';

const robe = (robe, tabard, tunic) => ({ robe, tabard, tunic });
const SKIN = [0xc58c64, 0xe0ac86, 0x8a5536, 0x3f261a, 0xf1c9a5, 0x8aa66a];
const HAIR = [0x140e0a, 0x6a2c16, 0x85817c, 0xd8d4cc, 0x3a2414];

export const FOLK_LOOKS = {
  master: { saber: true, looks: [0, 1, 2, 3].map(i => ({
    parts: { head: 'hood', robe: 'outer', hair: 'short', waist: 'long', beard: ['full', 'none', 'goatee', 'none'][i] },
    palette: { skin: SKIN[i], hair: HAIR[(i + 2) % 5], ...robe([0x3b2a1e, 0x2a2724, 0x4a3a2a, 0x24331f][i], 0x6b4f37, 0xd2c4a2) } })) },
  knight: { saber: true, looks: [0, 1, 2, 3, 4].map(i => ({
    parts: { robe: 'outer', hair: ['short', 'braid', 'topknot', 'long', 'bald'][i], beard: ['stubble', 'none', 'none', 'moustache', 'none'][i] },
    palette: { skin: SKIN[(i + 1) % 6], hair: HAIR[i], ...robe([0x5a4632, 0x3b2a1e, 0x6b5a44, 0x2e2a28, 0x4a3a2a][i], 0x8c7656, [0xd2c4a2, 0xe6e2d8, 0xc9b48f, 0xb8a080, 0xd2c4a2][i]) } })) },
  youngling: { scale: 0.62, looks: [0, 1, 2, 3].map(i => ({
    parts: { robe: 'none', hair: ['short', 'braid', 'bald', 'topknot'][i] },
    palette: { skin: SKIN[(i + 3) % 6], hair: HAIR[i], ...robe(0x8c7656, 0xb39d78, [0xe6e2d8, 0xd2c4a2, 0xc9b48f, 0xe6e2d8][i]) }, build: { head: 1.12 } })) },
  pupil: { scale: 0.62, drawn: true, looks: [0, 1, 2, 3].map(i => ({
    parts: { robe: 'none', hair: ['braid', 'short', 'topknot', 'bald'][i] },
    palette: { skin: SKIN[(i + 2) % 6], hair: HAIR[(i + 1) % 5], ...robe(0x8c7656, 0xb39d78, 0xe6e2d8) }, build: { head: 1.12 } })) },
  // THE COVERT'S PEOPLE: foundlings in a cut-down flight suit and hand-me-down plate, never robes (a robe is a Jedi's:
  // data/foundling.js), and the clan in its armour (as: 'mando', the hero model's beskar)
  foundling: { scale: 0.62, as: 'mando', looks: FOUNDLINGS },
  clan: { as: 'mando', looks: [0, 1, 2, 3].map(i => ({
    palette: { beskar: [0x9aa7b5, 0x8a2a26, 0x5f6e45, 0x3e5f8a][i], beskar2: [0x667381, 0x4a4f58, 0x7e4428, 0xaab4c0][i] } })) },
  // out of the ice on Hoth (data/missions-hoth.js): the children's old teacher, and Kast's rear guard out of their armour. They all have
  // the one face
  threl: { saber: true, looks: [CAST['MASTER THREL'].look] },
  rearguard: { looks: [0, 1, 2].map(i => ({ parts: { robe: 'none', hair: ['short', 'bald', 'short'][i], beard: ['stubble', 'full', 'none'][i] },
    palette: { skin: 0xc58c64, hair: [0x3a332c, 0x85817c, 0x5a5048][i], ...robe(0x4a4f58, 0x5c6470, [0x8a8d90, 0x7c8088, 0x9a9ca0][i]) } })) },
  // who follows the lamp on the temple's roof in (data/tython-places.js LOST): travellers' clothes, years of them
  lost: { looks: [
    { parts: { robe: 'none', hair: 'braid' }, palette: { skin: 0x8a5536, hair: 0x3a2414, ...robe(0x7c4a2c, 0x4a3a2a, 0xb8a080) } },
    { parts: { robe: 'outer', hair: 'bald', beard: 'full' }, palette: { skin: 0xe0ac86, hair: 0xd8d4cc, ...robe(0x5c6470, 0x4a4f58, 0x9a9ca0) } },
    { parts: { robe: 'none', hair: 'short', beard: 'stubble' }, palette: { skin: 0xc58c64, hair: 0x140e0a, ...robe(0x3e5f5a, 0x2e2a28, 0x8c9a84) } },
    { parts: { robe: 'outer', hair: 'long' }, palette: { skin: 0xf1c9a5, hair: 0x6a2c16, ...robe(0x6b5a44, 0x3b2a1e, 0xc9b48f) } } ] },
  archivist: { looks: [0, 1, 2].map(i => ({
    parts: { robe: 'outer', hair: ['bald', 'long', 'short'][i], beard: ['full', 'none', 'goatee'][i] },
    palette: { skin: SKIN[(i + 4) % 6], hair: 0xd8d4cc, ...robe([0xb8a080, 0xd8c8a0, 0xa8946a][i], 0x8c7656, 0xe6e2d8) } })) },
};

// one of them, as game/cast.js heroFigure builds it (a look is its hero's own, or { bare, jedi, mando }: a face over a flight suit)
export function folkFigure(kind, seed){
  const L = FOLK_LOOKS[kind], q = L.looks[seed % L.looks.length], as = L.as || 'jedi', both = !!(q.mando || q.jedi);
  return { kind: 'hero', as, bare: !!q.bare, look: both ? { jedi: q.jedi || {}, mando: q.mando || {} } : { [as]: q }, saber: !!L.saber && !L.drawn };
}

const HALL_LOOP = [[-14, -36], [14, -36], [14, 36], [-14, 36]];

// who comes home from Hoth (hoth: 0, once the White Field is won; 1 to 3, with that many groups of the wounded got across: game/hoth-home.js; the host's, in a party: game/hub-growth.js)
const fromHoth = ([x, z, toward], men) => [ { kind: 'threl', x, z, toward, hoth: 0 },
  ...men.map(([mx, mz], i) => ({ kind: 'rearguard', x: mx, z: mz, toward: men[(i + 1) % 3], seed: i, talk: i ? undefined : 0, hoth: i + 1 })) ];
export const TEMPLE_FOLK = {
  hall: [
    // (once the first younglings are home) a master leading two of them up and down the processional
    { kind: 'master', loop: HALL_LOOP, speed: 1.1, lead: 0, grow: 'home' },
    { kind: 'youngling', loop: HALL_LOOP, speed: 1.1, lead: -1.6, grow: 'home' },
    { kind: 'youngling', loop: HALL_LOOP, speed: 1.1, lead: -3.0, grow: 'home' },
    // two knights by the west colossus, talking; one by the pool, watching the map turn
    { kind: 'knight', x: -27, z: 6, toward: [-25.6, 7.4], talk: 0 },
    { kind: 'knight', x: -25.6, z: 7.4, toward: [-27, 6], talk: 1 },
    { kind: 'master', x: 9.5, z: -9.5, toward: [0, 0] },
    ...fromHoth([-9.5, 9.5, [0, 0]], [[27, 6], [25.6, 7.6], [24.4, 5.6]]),
  ],
  council: [
    // (once the council sits again) two masters at the table, over the galaxy, taking turns, and a third at the window
    { kind: 'master', x: -4.6, z: 3.6, toward: [4.6, 3.6], talk: 0, grow: 'hall' },
    { kind: 'master', x: 4.6, z: 3.6, toward: [-4.6, 3.6], talk: 1, grow: 'hall' },
    { kind: 'master', x: 18, z: 20, toward: [24, 26], grow: 'hall' },
    // one knight walking slowly round it, always
    { kind: 'knight', loop: [...Array(12)].map((_, i) => [Math.cos(-i / 12 * Math.PI * 2) * 7.2, Math.sin(-i / 12 * Math.PI * 2) * 7.2]), speed: 0.6 },
  ],
  training: [
    // (once the yard reopens) a class on the training grounds' mat, drilling a form on their master's count
    { kind: 'master', x: -6, z: -23, toward: [-6, -18], talk: 0, grow: 'yard', yields: ['ilsa:teach', 'six'] },
    { kind: 'pupil', x: -9, z: -20.4, toward: [-9, -26], drill: 1.6, grow: 'yard', or: ['ilsa:teach', 'six'] },
    { kind: 'pupil', x: -6, z: -20.4, toward: [-6, -26], drill: 1.6, grow: 'yard', or: ['ilsa:teach', 'six'] },
    { kind: 'pupil', x: -3, z: -20.4, toward: [-3, -26], drill: 1.6, grow: 'yard', or: ['ilsa:teach', 'six'] },
    // two younglings sparring on the proving ground, either side of its ring
    { kind: 'pupil', x: -8.6, z: 18, toward: [-6, 18], drill: 2.4, phase: 0, grow: 'yard' },
    { kind: 'pupil', x: -3.4, z: 18, toward: [-6, 18], drill: 2.4, phase: Math.PI, grow: 'yard' },
    // (until then) a knight looking over the rubble, wondering where to start
    { kind: 'knight', x: 18.5, z: 29, toward: [21, 32], ruin: 'yard' },
  ],
  archives: [
    // (once the archives light up) archivists on their rounds of the reading floor, and a knight reading down an aisle
    { kind: 'archivist', loop: [[-18, -6.4], [18, -6.4], [18, 6.4], [-18, 6.4]], speed: 0.8, lead: 0, grow: 'light' },
    { kind: 'archivist', loop: [[-18, -6.4], [18, -6.4], [18, 6.4], [-18, 6.4]], speed: 0.8, lead: -36, grow: 'light' },
    { kind: 'knight', x: -14, z: 11.25, toward: [-20, 11.25], grow: 'light' },
    // the last archivist, always at the desk
    { kind: 'archivist', x: 0, z: -3.3, toward: [0, 0] },
  ],
  trophies: [
    // the hall's keeper by the ledger
    { kind: 'archivist', x: 2.8, z: -2.6, toward: [0, 0] },
  ],
  forge: [
    // (once the forge is relit) a Jedi kneeling in meditation at the edge of the circle, facing the heart crystal
    { kind: 'knight', x: -4.2, z: 9.2, toward: [0, 6], kneel: true, grow: 'heart' },
  ],
};

/* the hidden covert (world/arenas/covert-hub.js): who comes home to it as it grows */
export const COVERT_FOLK = {
  clan: [
    // (once the foundlings are home) children sitting by the hearth, a warrior of the clan standing over them, telling it
    { kind: 'foundling', x: -4, z: -24, toward: [-4, -30], kneel: true, grow: 'home' },
    { kind: 'foundling', x: 0, z: -23.4, toward: [0, -30], kneel: true, grow: 'home' },
    { kind: 'foundling', x: 4, z: -24, toward: [4, -30], kneel: true, grow: 'home' },
    { kind: 'clan', x: 7.5, z: -25.5, toward: [0, -24], talk: 0, grow: 'home', yields: 'brakka' },
    ...fromHoth([-7.5, -25.5, [0, -24]], [[13, -14], [14.6, -12.6], [12.6, -11.6]]),
  ],
  vault: [
    { kind: 'clan', x: 3.4, z: -3.6, toward: [0, 0], grow: 'light' },
  ],
  pit: [
    // (once the pit reopens) two foundlings at their drill in the pit, two of the clan watching from the tiers
    { kind: 'foundling', x: 9.4, z: 0, toward: [14.6, 0], drill: 2.2, phase: 0, grow: 'yard' },
    { kind: 'foundling', x: 14.6, z: 0, toward: [9.4, 0], drill: 2.2, phase: Math.PI, grow: 'yard' },
    { kind: 'clan', x: 26, z: -3.4, toward: [12, 0], talk: 0, grow: 'yard' },
    { kind: 'clan', x: 26.4, z: 3.2, toward: [12, 0], talk: 1, grow: 'yard' },
  ],
  hangar: [
    { kind: 'clan', x: -11, z: 6, toward: [-9.4, 8.2], talk: 0, grow: 'hall' },
    { kind: 'clan', x: -9.4, z: 8.2, toward: [-11, 6], talk: 1, grow: 'hall' },
  ],
  forge: [
    // (once the clan gathers) the clan round the great forge
    { kind: 'clan', x: -13, z: 12, toward: [-11.4, 13.8], talk: 0, grow: 'heart' },
    { kind: 'clan', x: -11.4, z: 13.8, toward: [-13, 12], talk: 1, grow: 'heart' },
    { kind: 'clan', x: 12, z: 12, toward: [0, 0], grow: 'heart' },
    { kind: 'foundling', x: 10.6, z: 13.4, toward: [0, 0], grow: 'heart' },
  ],
};
/* the clone citadel (world/arenas/clone-citadel.js): its people are troopers of its own, and these */
export const CITADEL_FOLK = { deck: fromHoth([-7, 12, [0, 6]], [[13, 13], [14.6, 14.4], [12.6, 15.4]]) };
export const HUB_FOLK = { temple: TEMPLE_FOLK, covert: COVERT_FOLK, citadel: CITADEL_FOLK };

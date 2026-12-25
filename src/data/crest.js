// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CREST: what a hero earns past the top rank (data/profile.js CREST: a level for every 500 rank XP, with no end). Each
// hero's is a drawing of their own, and each of its first 20 levels adds a piece to it: the wings a feather at a time, then
// rays, leaves and stars, and last the ring round it all. The metal changes on the way (METALS). After the twentieth the
// drawing is whole and the number keeps going up.
//
// Drawing data only, 120 x 120, so anything can draw it (ui/crest.js: SVG, for every screen). A piece:
//   { d: an SVG path, at: [x, y], turn: degrees, k: scale, mat, z: what it lies over, two: on both sides of x = 60, thin: no outline }
//   mat: 'm' the metal, 'l' its light side, 'd' its dark side, 'a' the hero's own colour, 'w' white, 'k' ink
// `core` is level 1; `grow[n]` is what level n + 2 adds (one piece, or a list of them).

export const METALS = [
  { from: 1,  nm: 'IRON',       m: '#8d99a5', l: '#c3cdd6', d: '#56616c' },
  { from: 5,  nm: 'BRONZE',     m: '#b5763c', l: '#e0a767', d: '#6d421f' },
  { from: 10, nm: 'SILVER',     m: '#bccad6', l: '#eff5fa', d: '#77879a' },
  { from: 15, nm: 'GOLD',       m: '#dba52f', l: '#f8da83', d: '#8c6114' },
  { from: 20, nm: 'WHITE GOLD', m: '#f3dd9f', l: '#fffdf2', d: '#c0923c' },
];
export const metalOf = (level) => METALS.reduce((a, x) => level >= x.from ? x : a, METALS[0]);

/* ---------- the pieces ---------- */
const rad = (a) => a * Math.PI / 180;
const r1 = (n) => Math.round(n * 100) / 100;
const both = (d, mat, at, turn, k, z, more) => ({ d, mat, at: at.map(r1), turn, k, z, two: true, ...more });
// a piece set `r` out from `c` along the angle `a` (0 is right, -90 up), pointing outward
const out = (d, mat, c, a, r, k, z) => both(d, mat, [c[0] + Math.cos(rad(a)) * r, c[1] + Math.sin(rad(a)) * r], a, k, z);
// long pieces lie along +x from their root
const FEATHER = 'M0 -5.5 C12 -11 30 -9 43 -1 C33 5.5 13 7.5 0 5.5 Z';
const SHORT = 'M0 -5 C8 -8.5 18 -7 26 -0.5 C19 4.5 8 6 0 5 Z';
const SPIKE = 'M0 -5 L31 -6.5 L45 0 L31 3.5 L0 5 Z';
const TOOTH = 'M0 -4.6 L16 -5.4 L25 0 L16 3 L0 4.6 Z';
const LEAF = 'M0 0 C4 -8.5 15 -8.5 21 -1 C14 6 5 6.5 0 0 Z';
const RAY = 'M0 -3 L24 0 L0 3 Z';
const STAR = 'M0 -6.6 L1.8 -2 L6.6 -2 L2.8 1.2 L4.2 6 L0 3.2 L-4.2 6 L-2.8 1.2 L-6.6 -2 L-1.8 -2 Z';
const GEM = 'M0 -6 L4.4 0 L0 6 L-4.4 0 Z';
const CHEV = 'M-15 -4 L0 4 L15 -4 L15 1.5 L0 9.5 L-15 1.5 Z';
const INGOT = 'M-7 -3.6 L7 -3.6 L9 3.6 L-9 3.6 Z';
const hoop = (r, w) => `M${-r} 0 A${r} ${r} 0 1 1 ${r} 0 A${r} ${r} 0 1 1 ${-r} 0 Z M${-(r - w)} 0 A${r - w} ${r - w} 0 1 0 ${r - w} 0 A${r - w} ${r - w} 0 1 0 ${-(r - w)} 0 Z`;
function cog(r, w, n){
  const p = [];
  for (let i = 0; i < n; i++) for (const [f, R] of [[0.0, r - w], [0.18, r], [0.5, r], [0.68, r - w]]){ const a = (i + f) / n * Math.PI * 2; p.push(r1(Math.cos(a) * R) + ' ' + r1(Math.sin(a) * R)); }
  return 'M' + p.join(' L') + ' Z';
}

const wings = (d, c, r, from, by, ks, z) => ks.map((k, i) => out(d, i % 2 ? 'l' : 'm', c, from + by * i, r, k, z - i * 0.05));

export const CRESTS = {
  // THE JEDI's: a drawn blade between two wings
  jedi: { colour: '#2f9fe0',
    core: [
      { d: 'M-4.6 0 L-3.6 -60 Q0 -68 3.6 -60 L4.6 0 Z', mat: 'a', at: [60, 78], z: 5 },
      { d: 'M-1.5 -3 L-1.2 -57 Q0 -60 1.2 -57 L1.5 -3 Z', mat: 'w', at: [60, 78], z: 5.1, thin: true },
      { d: 'M-5.4 0 L5.4 0 L5.4 24 L-5.4 24 Z', mat: 'd', at: [60, 80], z: 5.2 },
      { d: 'M-5.4 6 L5.4 6 L5.4 9.5 L-5.4 9.5 Z M-5.4 13 L5.4 13 L5.4 16.5 L-5.4 16.5 Z', mat: 'l', at: [60, 80], z: 5.3, thin: true },
      { d: 'M-9.5 0 L9.5 0 L7 7.5 L-7 7.5 Z', mat: 'l', at: [60, 75], z: 5.4 },
      { d: 'M-7 0 L7 0 L4 6.5 L-4 6.5 Z', mat: 'm', at: [60, 103], z: 5.4 },
      ...wings(FEATHER, [62, 84], 5, -14, -15, [0.78, 0.9], 2),
    ],
    grow: [
      ...wings(FEATHER, [62, 84], 5, -44, -15, [1, 1.08, 1.12], 1.9),                       // 2 to 4: the wings
      { d: GEM, mat: 'a', at: [60, 79], k: 0.86, z: 6 },                                    // 5: a crystal in the hilt
      ...wings(SHORT, [62, 88], 5, 6, 17, [0.86, 0.72], 1.8),                               // 6, 7: the short feathers under them
      ...[[-24, 43], [-44, 52], [-64, 51]].map(([a, r]) => out(RAY, 'l', [60, 74], a, r, 0.92, -1)),   // 8 to 10: rays past the wings
      ...[0, 1, 2, 3].map(i => both(LEAF, i % 2 ? 'l' : 'm', [64 + i * 10, 108 - i * i * 1.5], -22 - i * 13, 0.98 - i * 0.05, 3 - i * 0.1)),   // 11 to 14: the laurel
      ...[[75, 11], [90, 18], [102, 29]].map(([x, y], i) => both(STAR, 'l', [x, y], 0, 1.05 - i * 0.1, 6)),   // 15 to 17: stars
      { d: hoop(27, 4), mat: 'm', at: [60, 58], k: 1, z: 0.5 },                             // 18: a ring behind the blade
      { d: STAR, mat: 'w', at: [60, 9], k: 1.25, z: 6 },                                    // 19: the first star, over the blade's point
      { d: hoop(58, 5), mat: 'm', at: [60, 61], k: 1, z: -3 },                              // 20: the ring round it all
    ] },
  // THE MANDO's: the great skull, and the blades of the clans behind it
  mando: { colour: '#c8472a',
    core: [
      both('M13 6 C29 5 40 15 38 35 C33 23 25 18 11 18 Z', 'm', [60, 58], 0, 1, 4.8),
      { d: 'M0 -26 C8 -28 14 -24 17 -16 L25 -21 C28 -12 25 -5 19 0 L15 8 L12 22 L6 38 L3 33 L0 41 L-3 33 L-6 38 L-12 22 L-15 8 L-19 0 C-25 -5 -28 -12 -25 -21 L-17 -16 C-14 -24 -8 -28 0 -26 Z', mat: 'l', at: [60, 58], z: 5 },
      both('M4 -3 L15 -9 L14 1 L7 4 Z', 'k', [60, 58], 0, 1, 5.1, { thin: true }),
      { d: 'M0 9 L3.4 19 L-3.4 19 Z', mat: 'k', at: [60, 58], z: 5.1, thin: true },
      { d: 'M0 -24 L5 -14 L0 -4 L-5 -14 Z', mat: 'a', at: [60, 58], z: 5.2 },
      out(SPIKE, 'm', [60, 60], -72, 14, 0.86, 2),
    ],
    grow: [
      ...[-54, -36, -18].map((a, i) => out(SPIKE, i % 2 ? 'm' : 'l', [60, 60], a, 14, 0.94 + i * 0.03, 1.9 - i * 0.1)),   // 2 to 4: the blades
      both('M-1.9 0 L-1.9 -101 L1.9 -101 L1.9 0 Z M-5.4 -99 L0 -116 L5.4 -99 L0 -94 Z', 'd', [88, 109], -33, 1, 0.8),       // 5: two spears, crossed behind
      ...[4, 24].map((a, i) => out(TOOTH, 'm', [60, 62], a, 26, 1 - i * 0.1, 1.5)),                                        // 6, 7: the short ones below
      ...[[-27, 45], [-45, 51], [-63, 45]].map(([a, r]) => out(RAY, 'l', [60, 60], a, r, 0.84, -1)),                      // 8 to 10: rays between them
      ...[0, 1, 2, 3].map(i => i ? both(INGOT, i % 2 ? 'l' : 'm', [60 + i * 14, 110 - i * i * 1.7], -i * 10, 0.86, 3 - i * 0.1) : { d: INGOT, mat: 'm', at: [60, 110], k: 0.95, z: 3 }),   // 11 to 14: beskar, in bars
      ...[[74, 10], [89, 16], [101, 27]].map(([x, y], i) => both(GEM, 'a', [x, y], 0, 0.95 - i * 0.08, 6)),                // 15 to 17: the marks of the clans
      { d: hoop(34, 4), mat: 'd', at: [60, 60], z: 0.4 },                                                                  // 18: a ring behind the skull
      { d: 'M-17 0 L-13 -13 L-6.5 -6 L0 -17 L6.5 -6 L13 -13 L17 0 Z', mat: 'm', at: [60, 33], z: 5.5 },                    // 19: the crown
      { d: hoop(58, 5), mat: 'm', at: [60, 61], z: -3 },                                                                   // 20: the ring round it all
    ] },
  // THE TROOPER's: the bucket on the army's wheel, and the laurel round it
  trooper: { colour: '#2f7fd6',
    core: [
      { d: cog(31, 5, 16), mat: 'm', at: [60, 60], z: 1 },
      { d: 'M-19 2 C-19 -14 -12 -24 0 -24 S19 -14 19 2 V10 C19 15 15 20 11 21 L7 26 H-7 L-11 21 C-15 20 -19 15 -19 10 Z', mat: 'w', at: [60, 60], z: 5 },
      { d: 'M-16 -5 H16 V1 H4 V14 L0 18 L-4 14 V1 H-16 Z', mat: 'k', at: [60, 60], z: 5.1, thin: true },
      { d: 'M-2.8 -24 L2.8 -24 L2.8 -7 L-2.8 -7 Z', mat: 'a', at: [60, 60], z: 5.2, thin: true },
      both('M12 8 L17 5 L16 13 L12 16 Z', 'a', [60, 60], 0, 1, 5.2, { thin: true }),
      { d: CHEV, mat: 'a', at: [60, 97], k: 0.95, z: 4 },
    ],
    grow: [
      ...[[80, 95, -24], [91, 84, -48], [98, 70, -72]].map(([x, y, t], i) => both(LEAF, i % 2 ? 'l' : 'm', [x, y], t, 1.05, 2.4 - i * 0.1)),   // 2 to 4: the laurel
      { d: CHEV, mat: 'l', at: [60, 106], k: 0.95, z: 3.9 },                                                                                 // 5: a second chevron
      ...[[101, 54, -92], [97, 39, -112]].map(([x, y, t], i) => both(LEAF, i % 2 ? 'm' : 'l', [x, y], t, 1 - i * 0.08, 2 - i * 0.1)),        // 6, 7: the laurel, up to the brow
      ...[-20, -42, -64].map((a, i) => out(RAY, 'l', [60, 60], a, 33, 0.9, 0.6)),                                                            // 8 to 10: rays off the wheel
      both('M-2.6 0 L-2.6 -60 L-1.4 -60 L-1.4 -76 L1.4 -76 L1.4 -60 L2.6 -60 L2.6 0 L6 14 L-3 14 Z', 'd', [83, 104], -31, 1, 0.8),           // 11: two rifles, crossed behind
      ...[[70, 92, -8], [73, 28, -58]].map(([x, y, t], i) => both(LEAF, 'l', [x, y], t, 0.8, 2.6)),                                          // 12, 13: the last leaves
      { d: CHEV, mat: 'm', at: [60, 115], k: 0.95, z: 3.8 },                                                                                 // 14: a third chevron
      ...[[74, 12], [88, 17], [100, 27]].map(([x, y], i) => both(STAR, 'l', [x, y], 0, 1.05 - i * 0.1, 6)),                                  // 15 to 17: stars
      { d: hoop(35.5, 3), mat: 'l', at: [60, 60], z: 0.9 },                                                                                  // 18: a band round the wheel
      { d: STAR, mat: 'w', at: [60, 11], k: 1.35, z: 6 },                                                                                    // 19: the first star
      { d: hoop(58, 5), mat: 'm', at: [60, 61], z: -3 },                                                                                     // 20: the ring round it all
    ] },
};
export const crestOf = (hero) => CRESTS[hero] || CRESTS.jedi;
// what the crest looks like at a level: its pieces, back to front
export function crestPieces(hero, level){
  const C = crestOf(hero), n = Math.max(0, Math.min(C.grow.length, level - 1));
  return [...C.core, ...C.grow.slice(0, n).flat()].map((x, i) => [x, i]).sort((a, b) => (a[0].z || 0) - (b[0].z || 0) || a[1] - b[1]).map(([x]) => x);
}
// what each level added, in words: the results screen's tile, the corner note and the profile
const SAY = {
  jedi: ['A drawn blade between two wings.', 'Another feather on each wing.', 'Another feather on each wing.', 'The wings are full.', 'A crystal in the hilt, and the metal turns to bronze.',
    'Short feathers under the wings.', 'A second row under the wings.', 'A ray past each wing.', 'A second ray on each side.', 'The last of the rays, and the metal turns to silver.',
    'A leaf of laurel on each side.', 'More laurel.', 'More laurel.', 'The laurel is whole.', 'Two stars, and the metal turns to gold.', 'Two more stars.', 'Two more stars.',
    'A ring behind the blade.', 'One star over the point.', 'The ring round it all, in white gold.'],
  mando: ['The great skull, and two blades behind it.', 'Another blade on each side.', 'Another blade on each side.', 'Eight blades: one for each clan.', 'Two spears crossed behind, and the metal turns to bronze.',
    'Short blades under the horns.', 'A second pair under the horns.', 'A ray between the blades.', 'A second ray on each side.', 'The last of the rays, and the metal turns to silver.',
    'A bar of beskar under the skull.', 'More beskar.', 'More beskar.', 'Seven bars, and all of it came home.', 'Two clan marks, and the metal turns to gold.', 'Two more clan marks.', 'Two more clan marks.',
    'A ring behind the skull.', 'The crown.', 'The ring round it all, in white gold.'],
  trooper: ['The bucket on the army\'s wheel.', 'The first leaves of the laurel.', 'More laurel.', 'More laurel.', 'A second chevron, and the metal turns to bronze.',
    'The laurel climbs the wheel.', 'The laurel climbs to the brow.', 'A ray off the wheel.', 'A second ray on each side.', 'The last of the rays, and the metal turns to silver.',
    'Two rifles crossed behind.', 'More laurel at the foot.', 'The laurel closes over the top.', 'A third chevron.', 'Two stars, and the metal turns to gold.', 'Two more stars.', 'Two more stars.',
    'A band round the wheel.', 'One star over the fin.', 'The ring round it all, in white gold.'],
};
export const CREST_WHOLE = SAY.jedi.length;   // the level its drawing is finished at
export const crestSay = (hero, level) => (SAY[hero] || SAY.jedi)[level - 1] || 'The crest is whole. The number keeps climbing.';

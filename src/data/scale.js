// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HOW BIG EACH WORLD IS. What stands past a map's edge, in metres, added to the world's own backdrop (data/worlds.js) and its haze
   lengthened to match. The recipe, the same for every world: three rows of land that overlap, each farther, several times larger
   and paler; known small things at their feet and on their rims; one landmark only this world has. The builders are in
   world/scale.js, the rules in docs/world-guidelines.md ("Scale"). Nothing here collides.

     layout: { drop: [kinds of the old backdrop this replaces], haze: { len, max }, fogEnd…, set: { kind: changes }, add: [pieces] } */
const RED = [0xa4523c, 0x94463a, 0xb26048];
const ORVANE_FAR = { kind: 'ranges', seed: 12, colors: RED, rows: [
  { d: [330, 520], h: [170, 260], w: [90, 150], n: 7, skip: [[Math.PI, 0.5]] },
  { d: [900, 1300], h: [380, 560], w: [190, 330], n: 9 },
  { d: [2000, 2700], h: [760, 1080], w: [420, 640], n: 9, slim: [0, 0.2] }] };
const ORVANE_HOMES = { kind: 'rulers', at: ['house'], top: ['house', 'house', 'mast'], foot: 7, rim: 4, within: 900, body: 0xe6d2b4, dark: 0x6a4a3c };
const BONES = { kind: 'leviathan', color: 0xeee2cc, color2: 0xcdb698, dark: 0x5a3038 };

/* three rows for a world of its own colours: `near` how far out the first stands (m), `tall` × the heights, `wide` × the widths,
   `n` hills a row; the rest goes to the builder (shape butte | needle | peak, snow, line, slim, skip) */
const rows3 = (colors, { near = 200, tall = 1, wide = 1, n = [8, 9, 9], far = 1, slim, ...o } = {}) => ({ kind: 'ranges', seed: 7, ...o, colors, rows: [
  [near, near * 1.7, 130, 210, 62, 105], [near + 420 * far, near + 760 * far, 330, 480, 160, 260], [near + 1300 * far, near + 1900 * far, 640, 920, 360, 560] ]
  .map(([d0, d1, h0, h1, w0, w1], i) => ({ d: [d0, d1], h: [h0 * tall, h1 * tall], w: [w0 * wide, w1 * wide], n: n[i], ...(slim && { slim }) })) });
const homes = (body, dark, at, o) => ({ kind: 'rulers', body, dark, at, foot: 5, rim: 4, within: 800, ...o });
const night = (lit, o) => ({ night: true, lit, ...o });
const steel = (colors, lit, o = {}) => ({ kind: 'pinnacles', seed: 4, colors, lit, beacon: 0xff3a2a, ...o, rows: o.rows || [
  { d: [90, 190], h: [130, 230], w: [26, 44], n: 11 }, { d: [380, 640], h: [300, 520], w: [60, 110], n: 13 }, { d: [1200, 1700], h: [620, 1000], w: [130, 230], n: 13 }, { d: [1300, 1500], h: [1500, 1800], w: [240, 300], n: 3 }] });

const JEDHA = [0xc07c64, 0xa86858], CONES = [0xb48c74, 0x987468, 0xc49a78], ICE = [0x9ccce4, 0x84b4d8], EXEGOL = [0x4a586c, 0x3c4a5e], DUREN = [0x5c5868, 0x6c6070];
const jedha = { drop: ['buttes'], haze: { len: 850, max: 0.82 }, set: { colossi: { h: [170, 205], r: 3.5 } }, add: [
  rows3(JEDHA, { near: 330, tall: 1.05, wide: 1.5, n: [6, 8, 8], slim: [0, 0.2] }), homes(0xe8c8a4, 0x4a3040, ['house'], { top: ['house', 'house', 'stone'], foot: 8, rim: 7 })] };
const jedhaDark = { drop: ['buttes'], haze: { len: 700, max: 0.78 }, set: jedha.set, add: [rows3([0x544c74, 0x484068], { near: 330, tall: 1.05, wide: 1.5, n: [6, 8, 8], slim: [0, 0.2] }), homes(0x504868, 0x2c2448, ['house'], night(0xffc070, { foot: 8, rim: 7 }))] };
const lothal = near => ({ drop: ['buttes'], haze: { len: 900, max: 0.8 }, add: [rows3(CONES, { near, shape: 'needle', tall: 1.15, wide: 0.52, n: [10, 12, 13], slim: [0.8, 1] }), homes(0xe0d8c4, 0x5c5458, ['house', 'house', 'mast'], { foot: 3, rim: 0 })] });
const hoth = { drop: ['buttes'], haze: { len: 1100, max: 0.7 }, add: [
  { kind: 'ranges', seed: 6, colors: ICE, rows: [{ d: [50, 110], h: [42, 80], w: [26, 44], az: [-0.5, 0.45, 1.0, 2.15, 2.6, 3.6] }] },
  rows3([0x8cb4d4, 0x7ca4cc], { near: 260, shape: 'peak', snow: 0xeaf2fc, line: 0.3, tall: 1.05, wide: 1.5 }), homes(0x98a4b8, 0x5c6880, ['bunker', 'mast'], night(0xffc890, { foot: 3, rim: 2 }))] };

export const SCALES = {
  // ORVANE: Monument Valley's tables over Uyuni's salt; a town under a cliff, and the bones of what the sea dried up under
  outpost: { drop: ['buttes'], haze: { len: 900, max: 0.84 }, set: { souk: { h: [5.5, 11], w: [8, 14] } }, add: [
    { kind: 'ranges', seed: 5, colors: RED, rows: [{ d: [34, 60], h: [150, 210], w: [44, 62], az: [0.62, -0.5, 2.25], slim: [0.1, 0.4] }] }, ORVANE_FAR, ORVANE_HOMES, { ...BONES, az: 2.86, d: 300, len: 330, h: 74 }] },
  saltflats: { drop: ['buttes'], haze: { len: 900, max: 0.82 }, add: [ORVANE_FAR, ORVANE_HOMES, { ...BONES, az: -2.9, d: 170, len: 330, h: 78 }] },
  crashnight: { drop: ['buttes'], haze: { len: 800, max: 0.84 }, add: [ORVANE_FAR, { ...ORVANE_HOMES, night: true, lit: 0xffb060 }, { ...BONES, az: -2.9, d: 170, len: 330, h: 78, color: 0xb8b0c8, color2: 0x8c84a4 }] },
  covert: { drop: ['buttes'], haze: { len: 700, max: 0.82 }, add: [   // its canyon, at the depth of a real one
    { kind: 'ranges', seed: 8, colors: [0xa85c44, 0x9a5444, 0x8a4a48], rows: [{ d: [22, 60], h: [90, 170], w: [26, 46], n: 11, skip: [[-1.4, 0.4]] }] },
    rows3([0x9a5444, 0x8a4a48], { near: 260, wide: 1.3 }), homes(0xbc9270, 0x33222e, ['house'], night(0xffb060, { foot: 1, rim: 4 }))] },
  // JEDHA: the holy city on its tableland, and the desert it looks out over; the statues at the height of the one lying in the sand in Rogue One
  temple: jedha, archive: { ...jedha, haze: { len: 520, max: 0.8 } }, archiveRoute: { ...jedha, haze: { len: 520, max: 0.8 } }, jedhaNight: jedhaDark,
  zoJedha: { ...jedha, set: { colossi: { h: [170, 205], r: 2.5 } }, haze: { len: 1100, max: 0.8 } },
  // MUSTAFAR: a range of black rock round a mountain that is on fire
  foundry: { drop: ['buttes'], haze: { len: 700, max: 0.82 }, add: [rows3([0x6c5c7c, 0x54486a], { near: 190, tall: 1.1, slim: [0.3, 0.8] }), homes(0x545870, 0x3c3850, ['bunker', 'mast'], night(0xff8a2a, { foot: 3, rim: 3 }))] },
  chipworks: { haze: { len: 650, max: 0.82 }, add: [rows3([0x6c5870, 0x54445c], { near: 260, tall: 1.2 }), homes(0x5c5870, 0x3c3444, ['bunker', 'mast'], night(0xff8a2a, { foot: 3, rim: 3 }))] },
  // LOTHAL: cones of banded rock out of the grass, the near ones hills, the far ones mountains
  grassland: lothal(110), prison: lothal(120),
  // HOTH: a snowfield with a mountain range behind it
  icefront: hoth, whitefield: { ...hoth, haze: { len: 1300, max: 0.74 } },
  hangar: { drop: ['buttes'], haze: { len: 900, max: 0.7 }, add: [rows3([0x8cb4d4, 0x7ca4cc], { near: 460, shape: 'peak', snow: 0xeaf2fc, line: 0.3, wide: 1.5 })] },
  meltworks: { drop: ['buttes'], haze: { len: 800, max: 0.8 }, add: [
    { kind: 'ranges', seed: 5, colors: [0x9ccce0, 0xb8dcea, 0x84b4d4], rows: [{ d: [26, 70], h: [50, 100], w: [22, 38], n: 10 }] }, rows3([0x94c0d8, 0x84b0d0], { near: 520, shape: 'peak', snow: 0xf4fafe, line: 0.3, wide: 1.5 }), homes(0x6a7484, 0x586478, ['bunker', 'mast'], night(0xff9a4a, { foot: 3, rim: 2 }))] },
  // JAKKU: the wrecks at the length they were launched with
  graveyard: { drop: ['buttes'], haze: { len: 1100, max: 0.78 }, set: { hulk: { len: 900, r: 7.5 } }, add: [
    rows3([0xc87850, 0xb46444, 0xd89464], { near: 220, tall: 0.75, wide: 1.4, n: [6, 8, 8] }), homes(0xd8c0a0, 0x6c4c40, ['hut', 'hut', 'mast'], { foot: 4, rim: 2 })] },
  // EXEGOL: only shapes, one behind another, each time the lightning goes
  approach: { drop: ['buttes'], haze: { len: 420, max: 0.93 }, set: { colossi: { h: [210, 240], r: 1.6 } }, add: [rows3(EXEGOL, { near: 90, shape: 'needle', tall: 1.2, wide: 0.6, n: [14, 13, 12], slim: [0.85, 1], far: 0.6 })] },
  sith: { drop: ['buttes'], haze: { len: 300, max: 0.92 }, set: { colossi: { h: [150, 175], r: 2.8 }, colonnade: { h: [70, 96], radius: [3.4, 4.6], r: [1.6, 1.75] } }, add: [rows3(EXEGOL, { near: 130, shape: 'needle', tall: 1.2, wide: 0.6, n: [13, 12, 12], slim: [0.85, 1], far: 0.6 })] },
  // KESH from inside it: only what stands over the canyons' own rim is ever seen, so it starts far off and tall
  zoKesh: { add: [rows3([0xa85a40, 0x8a4a3c], { near: 260, tall: 1.05, wide: 1.4, n: [8, 9, 9], slim: [0, 0.3], skip: [[-Math.PI / 2, 0.75]] })] },
  // KHEL DAR by night brings its own towers (world/zones/kheldar-sets.js); these are the ones on the horizon, that nobody has ever walked to
  zoKheldar: { add: [steel([0x1c343a, 0x162a30], 0xffb868, { rows: [{ d: [1500, 1900], h: [420, 760], w: [90, 160], n: 15 }, { d: [2300, 2700], h: [900, 1350], w: [160, 260], n: 9 }] })] },
  zoOrvane: { add: [{ ...ORVANE_FAR, seed: 22, rows: [{ d: [120, 260], h: [150, 240], w: [80, 130], n: 9 }, { d: [700, 1100], h: [360, 540], w: [190, 330], n: 9 }, { d: [1900, 2600], h: [760, 1080], w: [420, 640], n: 9, slim: [0, 0.2] }] }, ORVANE_HOMES, { ...BONES, az: 2.6, d: 420, len: 330, h: 84 }] },
  zoRuins: { drop: ['buttes'], haze: { len: 900, max: 0.8 }, set: { colossi: { h: [170, 205], r: 2.6 } }, add: [rows3([0x605078, 0x54486c], { near: 200, tall: 1.05, wide: 1.3 }), homes(0x64587c, 0x342848, ['stone'], { foot: 6, rim: 4 })] },
  // the hidden REFUGE and the training hall: alps, with whole forests small enough to miss
  refuge: { drop: ['peaks'], haze: { len: 900, max: 0.72 }, add: [rows3([0x746c94, 0x82749a], { near: 260, shape: 'peak', snow: 0xf8e4e4, line: 0.48, wide: 1.45, tall: 1.1 }), homes(0xb89c88, 0x3c4c50, ['tree', 'tree', 'tree', 'hut'], night(0xffc070, { leaf: 0x3c6454, foot: 26, rim: 0 }))] },
  hall: { haze: { len: 800, max: 0.78 }, add: [rows3([0x8c88a4, 0x747490], { near: 220, shape: 'peak', snow: 0xf4f0f8, line: 0.42, wide: 1.45, tall: 1.1 }), homes(0xc4beb6, 0x54546c, ['tree', 'tree', 'tree', 'stone'], { leaf: 0x4c6c64, foot: 20, rim: 0 })] },
  forge: { haze: { len: 600, max: 0.78 }, add: [rows3([0x8c6464, 0x6c4c5c], { near: 230, tall: 1.1, wide: 1.2 }), homes(0x8c6c64, 0x3c2c3c, ['house'], night(0xffb060, { foot: 4, rim: 4 }))] },
  // THANE: cedars no two hands could ring, and the valley walls they look small on
  holdfast: { haze: { len: 420, max: 0.86 }, set: { giants: { h: [95, 150], trunk: [3.4, 5.2], crown: [14, 20] } }, add: [rows3([0x8ca094, 0x7c9088], { near: 150, tall: 1.05, wide: 1.4, n: [7, 8, 8] }), homes(0x8e705c, 0x5c5048, ['tree'], { leaf: 0x3e6c50, foot: 18, rim: 14 })] },
  jungle: { haze: { len: 420, max: 0.84 }, set: { giants: { h: [90, 135], trunk: [3.6, 5.6], crown: [16, 23] } }, add: [rows3([0x2c5450, 0x244848], { near: 150, tall: 1.05, wide: 1.2 }), homes(0x2c5450, 0x3c3c40, ['tree'], { leaf: 0x2c5c50, foot: 16, rim: 14 })] },
  // the Marshal's worlds: a plateau under a wall of mountains, and a canyon that opens on more canyon
  warcamp: { haze: { len: 700, max: 0.8 }, add: [rows3([0x68709c, 0x545c84], { near: 460, shape: 'peak', snow: 0xe8ecf0, line: 0.4, wide: 1.45, tall: 1.15 }), homes(0x5c5870, 0x3c3c54, ['bunker', 'mast'], night(0xffa060, { foot: 4, rim: 0 }))] },
  canyon: { haze: { len: 900, max: 0.8 }, set: { bluffs: { h: [95, 160] } }, add: [rows3([0xc87450, 0xa45c48], { near: 210, wide: 1.4, slim: [0, 0.3] }), homes(0xd8a888, 0x5c3830, ['house', 'mast'], { foot: 4, rim: 4 })] },
  relay: { haze: { len: 420, max: 0.84 }, set: { bluffs: { count: 7, skip: [[Math.PI / 2, 0.8], [-Math.PI / 2, 0.7], [Math.PI, 0.35]] } }, add: [rows3([0x50545f, 0x64666f], { near: 170, slim: [0.3, 0.9] }), homes(0x50545f, 0x343a4c, ['mast', 'bunker'], night(0x9adcff, { foot: 3, rim: 3 }))] },
  pens: { drop: ['buttes'], haze: { len: 560, max: 0.82 }, add: [   // Tessaril: the prison at the bottom of a well of rock
    { kind: 'ranges', seed: 11, colors: [0x5c6488, 0x4c5478], rows: [{ d: [18, 46], h: [80, 150], w: [22, 38], n: 13, slim: [0.3, 0.8] }], skip: [[-Math.PI / 2, 0.5]] },
    rows3([0x4c5478, 0x5c6488], { near: 220, tall: 1.1, slim: [0.3, 0.9] }), homes(0x4c5478, 0x343c5c, ['bunker', 'mast'], night(0xffa080, { foot: 2, rim: 4 }))] },
  barge: { drop: ['buttes'], haze: { len: 520, max: 0.86 }, add: [rows3([0x3e566a, 0x34495e], { near: 170, shape: 'needle', wide: 0.7, tall: 1.1, slim: [0.3, 0.95] }), homes(0x46586a, 0x2c3c4c, ['mast', 'bunker'], night(0xffe2a8, { foot: 0, rim: 3 }))] },
  // worlds of steel: Vorran's yards, the garrison, Duren. A city whose towers have more floors than you can count
  shipyard: { haze: { len: 620, max: 0.8 }, add: [steel([0x3c5460, 0x4c6470], 0xffc070)] },
  garrison: { haze: { len: 560, max: 0.8 }, add: [steel([0x4a5474, 0x5c6888], 0xffa080, { seed: 9 })] },
  citadel: { haze: { len: 620, max: 0.84 }, set: { tower: { h: 420, w: 70, r: 2.6 } }, add: [steel(DUREN, 0xff8a4a, { seed: 13 })] },
  ironroad: { haze: { len: 800, max: 0.84 }, set: { tower: { h: 620, w: 110, r: 2 } }, add: [steel(DUREN, 0xff8a4a, { seed: 21, rows: [{ d: [160, 330], h: [120, 220], w: [30, 50], n: 11 }, { d: [560, 900], h: [320, 540], w: [70, 120], n: 13 }, { d: [1500, 2000], h: [640, 1000], w: [140, 240], n: 12 }], skip: [[Math.PI / 2, 0.25]] })] },
  pursuit: { haze: { len: 850, max: 0.8 }, add: [   // Khel Dar: a port town in the shadow of its own spires, after Daiyu
    steel([0xd8a486, 0xecccaa, 0xc08870], null, { seed: 6, sides: [6, 8], rows: [{ d: [110, 230], h: [90, 170], w: [18, 30], n: 9 }, { d: [420, 700], h: [260, 460], w: [44, 80], n: 11 }] }), rows3([0xd48c78, 0xb87868], { near: 700, n: [0, 8, 9], wide: 1.4 })] },
  // SALLOW REACH: the tide out as far as you can see, and other islands' lamps on the other side of it
  sallow: { drop: ['buttes'], haze: { len: 900, max: 0.8 }, add: [rows3([0x4c5e66, 0x43545c], { near: 420, tall: 0.62, wide: 1.5, n: [5, 7, 8], slim: [0.05, 0.4], skip: [[Math.PI / 2, 0.6]] }), homes(0x5c6c70, 0x2c3a44, ['hut', 'hut', 'mast'], night(0xffd08a, { foot: 4, rim: 1 }))] },
  // LONGWATER: hills behind hills to the south, and the far shore of the lake no thicker than a line
  marrowmere: { drop: ['buttes'], haze: { len: 950, max: 0.78 }, add: [rows3([0x4c4866, 0x5a5070, 0x443f5e], { near: 270, tall: 0.75, wide: 1.5, n: [6, 8, 9], slim: [0.05, 0.4], skip: [[Math.PI / 2, 1.1]] })] },
  longwater: { drop: ['buttes'], haze: { len: 1000, max: 0.78 }, add: [rows3([0x74805e, 0x687858, 0x7c8468], { near: 260, tall: 0.6, wide: 1.6, n: [6, 8, 9], slim: [0.05, 0.35], skip: [[Math.PI / 2, 1.1]] })] },
  // KAMINO: Tipoca's pods, and behind them the rest of the city, out over the same sea
  kamino: { haze: { len: 520, max: 0.82 }, add: [{ kind: 'pods', count: 9, r: [6, 9], h: [110, 190], size: [50, 85], color: 0xd4dede, color2: 0x98b0bc, glow: 0xd8f0ff }, { kind: 'pods', count: 8, r: [17, 24], h: [260, 420], size: [130, 210], color: 0xd4dede, color2: 0x98b0bc, glow: 0xd8f0ff }] },
};
for (const k of ['kmDeck', 'kmWar', 'kmRange', 'kmHalls', 'kmArmory']) SCALES[k] = { ...SCALES.kamino, haze: { len: 700, max: 0.72 } };

/* THE GIANT: one landform a world that climbs out of the top of the picture, the clouds behind its shoulders, and a lesser one at
   your back. It is the world's own rock (its first set of rows), up to 2 km tall and pale with distance. `giant`: its bearing,
   or false for none; without one it stands a little left of the way you face as you land */
const GIANT = { butte: [1500, 1750, 720], needle: [1300, 1850, 420], peak: [1500, 2050, 1350] };   // [metres past the edge, tall, wide]
function giant(S, clear){
  const own = (S.add || []).find(b => b.kind === 'ranges' && b.rows.length > 2); if (!own || S.giant === false) return [];
  const [d, h, w] = GIANT[own.shape || 'butte'], off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const free = a => { for (let i = 0; i < 24; i++){ const q = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.13; if (clear.every(([c, s]) => off(q, c) > s + 0.3)) return q; } return null; };
  const az = free(S.giant ?? -Math.PI / 2 - 0.42), back = free((az ?? 0) + 2.75), row = (a, k) => a == null ? [] : [{ d: [d * k, d * k], h: [h * k, h * k], w: [w * k, w * k], az: [a], slim: own.shape === 'needle' ? 0.8 : 0.3 }];
  return [{ ...own, seed: (own.seed || 7) + 2, skip: null, rows: [...row(az, 1), ...row(back, 0.8)] }];
}

// what already stands far out on a bearing keeps that piece of the sky to itself
const LANDMARK = { destroyer: 0.42, pyramid: 0.5, temple: 0.45, volcano: 0.5, tower: 0.22 };
export function grow(worlds){
  for (const [key, S] of Object.entries(SCALES)){
    const T = worlds[key]; if (!T) continue;
    const kept = (T.backdrop || []).filter(b => !(S.drop || []).includes(b.kind)).map(b => S.set && S.set[b.kind] ? { ...b, ...S.set[b.kind] } : b);
    const clear = kept.filter(b => LANDMARK[b.kind] && b.az != null).flatMap(b => [].concat(b.az).map(a => [a, LANDMARK[b.kind]]));
    const add = (S.add || []).map(b => !b.rows ? b : { ...b, rows: b.rows.map(r => ({ ...r, skip: [...(r.skip || b.skip || []), ...clear.filter(([, w]) => r.d[1] > (w === LANDMARK.destroyer ? 700 : 60))] })) });
    worlds[key] = { ...T, ...S.look, haze: { ...T.haze, ...S.haze }, backdrop: [...kept, ...add, ...giant(S, clear)] };
  }
}

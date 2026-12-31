// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT THINGS ARE MADE OF, for the ear: how each stuff sounds when a bolt, a fist, a boot or a blade meets it, and which
   stuff every painted surface, floor and fighter is. world/matter.js works out what a wall or a spot of ground is from
   these; audio/takes.js writes the sounds; audio/hits.js plays them. A new surface kind, floor kind or foe model needs a
   line in the maps below (npm run sounds:check fails without one). */

/* A STUFF, as the ear knows it:
     f      the pitch of a piece of it, Hz [lo, hi]
     tones  [times that pitch, level]…: what rings in it. None: stuff that gives way (sand, snow, cloth)
     dead   how fast a tone dies: 0.01 rings like a plate, 0.05 is a dull knock
     crack  [lo, hi, s, level]: the snap of its surface · thud [Hz, level, s]: the weight behind it
     give   [lo, hi, s, level, onset s]: the crunch of stuff giving way
     bits   the pieces that come off it · pour: the grains that run after
     burn   what plasma does to it: the hiss's band, and `n` pops of pitch f, each `tau` long (air: how much of a pop is breath)
     loose  plates or parts that knock about on it · foot: how much a boot deadens it · pieces: how many a blast throws up */
export const MATTER = {
  // ── walls and ground ──
  stone: { f: [900, 1450], dead: 0.055, tones: [[1, 1], [1.53, 0.8], [2.21, 0.6], [2.94, 0.45], [3.9, 0.3]], crack: [900, 7500, 0.007, 0.8], thud: [125, 0.5, 0.02],
           bits: { n: 18, secs: 0.36, f: [1700, 5600], tau: [0.0012, 0.0035], amp: 0.42, air: 0.25 }, burn: { lo: 900, hi: 4200, n: 26, f: [900, 3400], tau: [0.0012, 0.004], air: 0.45 } },
  metal: { f: [235, 350], dead: 0.013, foot: 5, tones: [[1, 0.5], [1.73, 0.7], [2.33, 0.75], [3.11, 0.75], [4.2, 0.7], [5.43, 0.6], [6.9, 0.5], [8.8, 0.42], [11.2, 0.3], [14.6, 0.2]], crack: [1800, 9000, 0.003, 0.7], thud: [98, 0.5, 0.035],
           bits: { n: 7, secs: 0.3, f: [2600, 7200], tau: [0.002, 0.006], amp: 0.2, air: 0.15, tone: 0.8 }, pieces: 13, burn: { lo: 2600, hi: 8000, n: 16, f: [2600, 7600], tau: [0.0015, 0.007], air: 0.25 } },
  wood:  { f: [230, 340], dead: 0.034, tones: [[1, 1], [2.42, 0.7], [4.1, 0.42], [6.2, 0.25], [8.9, 0.14]], crack: [600, 3800, 0.007, 0.55], thud: [110, 0.55, 0.026],
           bits: { n: 12, secs: 0.24, f: [900, 3000], tau: [0.0012, 0.004], amp: 0.34, air: 0.5 }, pieces: 13, burn: { lo: 500, hi: 2600, n: 18, f: [500, 2300], tau: [0.0015, 0.006], air: 0.35 } },
  sand:  { f: [240, 330], dead: 0.4, tones: [], thud: [78, 0.6, 0.034], give: [160, 2300, 0.05, 1.2, 0.005], pour: { n: 150, secs: 0.4, lo: 2600, hi: 9500, amp: 0.3 }, burn: { lo: 1800, hi: 7000, n: 40, f: [2400, 7000], tau: [0.0004, 0.0014], air: 0.8 } },
  snow:  { f: [300, 400], dead: 0.4, tones: [], thud: [72, 0.5, 0.036], give: [140, 1300, 0.045, 1.2, 0.008],
           bits: { n: 60, secs: 0.16, f: [900, 3200], tau: [0.0006, 0.0018], amp: 0.3, air: 0.75 }, burn: { lo: 2200, hi: 9000, n: 14, f: [1200, 4200], tau: [0.001, 0.003], air: 0.8 } },
  ash:   { f: [240, 330], dead: 0.4, tones: [], thud: [74, 0.5, 0.036], give: [120, 1500, 0.05, 1.2, 0.006], bits: { n: 26, secs: 0.2, f: [1100, 3800], tau: [0.0006, 0.002], amp: 0.26, air: 0.6 },
           pour: { n: 60, secs: 0.3, lo: 1800, hi: 6000, amp: 0.13 }, burn: { lo: 700, hi: 3200, n: 22, f: [800, 3000], tau: [0.0008, 0.003], air: 0.7 } },
  soil:  { f: [200, 280], dead: 0.4, tones: [], thud: [72, 0.55, 0.04], give: [90, 850, 0.036, 1.1, 0.004], bits: { n: 12, secs: 0.22, f: [500, 1900], tau: [0.0012, 0.004], amp: 0.2, air: 0.7 },
           pour: { n: 60, secs: 0.24, lo: 2600, hi: 7000, amp: 0.1 }, burn: { lo: 600, hi: 3000, n: 16, f: [600, 2400], tau: [0.001, 0.004], air: 0.7 } },
  ice:   { f: [1500, 2300], dead: 0.012, foot: 4, tones: [[1, 0.8], [1.58, 0.9], [2.24, 0.7], [2.92, 0.5], [4.1, 0.35]], crack: [2500, 12500, 0.004, 0.8], thud: [130, 0.35, 0.02],
           bits: { n: 22, secs: 0.38, f: [3200, 9000], tau: [0.002, 0.008], amp: 0.3, air: 0.08, tone: 0.6 }, burn: { lo: 2400, hi: 10000, n: 20, f: [2600, 8000], tau: [0.0015, 0.006], air: 0.3 } },
  salt:  { f: [700, 1100], dead: 0.09, tones: [[1, 0.6], [1.7, 0.5], [2.6, 0.4]], crack: [1200, 7000, 0.006, 0.6], thud: [90, 0.55, 0.026], give: [200, 2400, 0.024, 0.6, 0.004],
           bits: { n: 40, secs: 0.24, f: [1500, 5200], tau: [0.0007, 0.0022], amp: 0.36, air: 0.4 }, burn: { lo: 1500, hi: 6000, n: 34, f: [1500, 5200], tau: [0.0006, 0.002], air: 0.5 } },
  water: { f: [420, 900], dead: 0.04, tones: [], thud: [90, 0.4, 0.03], give: [350, 4200, 0.05, 0.9, 0.007], bits: { n: 16, secs: 0.24, f: [480, 1700], tau: [0.006, 0.018], amp: 0.22, air: 0 }, pour: { n: 50, secs: 0.3, lo: 1800, hi: 7000, amp: 0.2 },
           burn: { lo: 2400, hi: 9500, n: 10, f: [700, 2400], tau: [0.003, 0.009], air: 0.2 } },
  cloth: { f: [300, 420], dead: 0.3, tones: [], thud: [95, 0.45, 0.03], give: [140, 1100, 0.045, 1.1, 0.006], bits: { n: 8, secs: 0.12, f: [900, 2600], tau: [0.002, 0.005], amp: 0.2, air: 1 }, burn: { lo: 400, hi: 2200, n: 10, f: [600, 2000], tau: [0.001, 0.004], air: 0.7 } },
  leaf:  { f: [300, 420], dead: 0.3, tones: [], thud: [80, 0.3, 0.03], give: [900, 5200, 0.05, 0.5, 0.012], bits: { n: 46, secs: 0.26, f: [1800, 6000], tau: [0.0008, 0.003], amp: 0.3, air: 0.85 }, burn: { lo: 900, hi: 4600, n: 24, f: [1200, 4600], tau: [0.0008, 0.003], air: 0.6 } },
  // ── what fighters wear, or are ──
  armor: { f: [620, 900], dead: 0.05, tones: [[1, 1], [1.41, 0.8], [1.93, 0.65], [2.67, 0.5], [3.4, 0.35], [4.6, 0.2]], crack: [1300, 6000, 0.004, 0.45], thud: [118, 0.6, 0.03], loose: 2,   // a trooper's hard white plastic
           bits: { n: 4, secs: 0.12, f: [1500, 3800], tau: [0.0015, 0.004], amp: 0.16, air: 0.2 }, burn: { lo: 800, hi: 3600, n: 14, f: [900, 2800], tau: [0.0015, 0.005], air: 0.4 } },
  plate: { f: [390, 520], dead: 0.007, foot: 5, tones: [[1, 0.7], [1.62, 0.9], [2.41, 0.8], [3.2, 0.6], [4.5, 0.5], [5.9, 0.35], [7.7, 0.2]], crack: [1800, 9000, 0.003, 0.5], thud: [100, 0.6, 0.034],   // beskar and battle plate: it rings
           bits: { n: 3, secs: 0.14, f: [3000, 7000], tau: [0.003, 0.007], amp: 0.16, air: 0.1 }, burn: { lo: 2400, hi: 7600, n: 18, f: [2800, 7600], tau: [0.002, 0.008], air: 0.2 } },
  shell: { f: [380, 560], dead: 0.02, foot: 4, tones: [[1, 0.8], [1.3, 0.7], [1.71, 0.8], [2.2, 0.7], [2.9, 0.6], [3.6, 0.5], [4.7, 0.4], [6.1, 0.3], [8.3, 0.18]], crack: [1500, 8000, 0.0035, 0.5], thud: [128, 0.45, 0.026], loose: 5,   // a droid: thin tin, hollow, full of parts
           bits: { n: 9, secs: 0.24, f: [1600, 5200], tau: [0.0015, 0.005], amp: 0.26, air: 0.15, tone: 0.6 }, burn: { lo: 2000, hi: 7000, n: 20, f: [1800, 6400], tau: [0.0015, 0.006], air: 0.2 } },
  robe:  { f: [300, 420], dead: 0.3, tones: [], thud: [96, 0.7, 0.034], give: [130, 1100, 0.026, 1.1, 0.002], bits: { n: 4, secs: 0.05, f: [900, 2200], tau: [0.002, 0.005], amp: 0.2, air: 1 }, burn: { lo: 500, hi: 2600, n: 8, f: [600, 2000], tau: [0.001, 0.004], air: 0.7 } },
  // ── a deflector shield: nothing there but the field, humming when it's struck ──
  field: { f: [225, 290], dead: 0.03, tones: [[1, 0.5], [2.01, 0.6], [3.02, 0.55], [4.98, 0.4], [7.05, 0.25]], thud: [120, 0.3, 0.05], arc: [104, 1.3, 0.085], burn: { lo: 1500, hi: 6000, n: 24, f: [1500, 6000], tau: [0.0008, 0.003], air: 0.5 } },
};

/* a painted surface (world/surface.js SURF_KINDS) */
export const SURFACE = { plaster: 'stone', rock: 'stone', stone: 'stone', wood: 'wood', bark: 'wood', metal: 'metal', cloth: 'cloth', leaf: 'leaf' };
/* a floor (data/worlds.js floor.kind) */
export const FLOOR = { flagstone: 'stone', basalt: 'stone', deck: 'metal', parquet: 'wood', grass: 'soil', sand: 'sand', ash: 'ash', snow: 'snow', ice: 'ice', salt: 'salt' };
/* a palette colour whose name says more than its paint does (a sandbag is painted as stone)… */
export const NAMED = { bag: 'sand', ice: 'ice', iceD: 'ice', glacier: 'ice', glacierD: 'ice', cloth: 'cloth', banner: 'cloth', robe: 'cloth', linen: 'cloth', mat: 'cloth', tarp: 'cloth' };
/* …one that means something else in one arena (a warship's wall is plate, not stone; a city's trims are carved)… */
export const NAMED_HERE = { frigate: { wall: 'metal' }, kamino: { wall: 'metal' }, warcamp: { sand: 'sand' }, zoJedha: { trim: 'stone' }, zoRuins: { trim: 'stone' }, zoTython: { trim: 'stone' }, zoOrvane: { trim: 'wood' }, zoKesh: { trim: 'wood' }, zoKheldar: { trim: 'metal' }, zoThane: { trim: 'wood' }, zoTessaril: { trim: 'metal' }, zoVell: { trim: 'metal' }, zoVorran: { trim: 'metal' }, zoRemainder: { trim: 'metal' }, zoJakku: { trim: 'wood' } };
/* …and the names to go by where a colour isn't painted as anything */
export const PLAIN = { stone: 'stone', stoneD: 'stone', stone2: 'stone', stone3: 'stone', dark: 'stone', inlay: 'stone', trim: 'metal', brazier: 'metal', metal: 'metal', metalD: 'metal', rust: 'metal', stripe: 'metal', ship: 'metal', hull: 'metal',
  imperial: 'metal', gold: 'metal', crate: 'wood', wood: 'wood', snow: 'snow', snowD: 'snow' };
/* an arena whose floor, or whose walls, aren't what its floor's kind says: the Jedi's ship is laid in planks, the Iron Citadel's walls are iron, and
   a ship graveyard's are hull */
export const FLOOR_HERE = { shJedi: 'wood' }, WALLS_HERE = { citadel: 'metal', graveyard: 'metal' };
/* a fighter, by the body it's drawn with (data/enemies.js model), and the heroes */
export const BODY = {
  purge: 'armor', storm: 'armor', jet: 'armor', riot: 'armor', grenadier: 'armor', lancer: 'armor', scout: 'armor', clone: 'armor', commander: 'armor', marshal: 'armor',
  heavy: 'plate', magistrate: 'plate', mandalorian: 'plate',
  magna: 'shell', b1: 'shell', hound: 'robe', greathorn: 'robe', longarm: 'robe',   // (a hide takes it as a robe does)
  acolyte: 'robe', officer: 'robe',
};
export const HERO_BODY = { jedi: 'robe', mando: 'plate', trooper: 'armor' };

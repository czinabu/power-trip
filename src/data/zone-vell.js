// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VELL, THE STORM SEA: open water with real waves on it, crossed in a boat of your own, and the prison ship at anchor in the middle of it. Where
// everything stands, how high the sea is at any moment, and what everybody says, as plain data: world/zones/vell-kit.js works out the walls and
// what you walk on, vell-sets.js draws the sea, the ship and the places, game/vell.js has the people, the moorings and the great wave.
//
//   · THE SEA is four swells run together, the same sum in the shader as in here, so what lifts a boat is what you see. In the LEE of a place, on
//     its south side, it lies down: that is where every harbour is.
//   · THE TOLLMAN is one wave far bigger than the rest. He comes out of the north every few minutes and crosses the whole of it. Meet him bow
//     on, or be behind something. Nobody turns their back on him.
//   · Drawn from Narkina 5, the water world with a prison nobody outside it had heard of, and from Kef Bir and the skiffs people cross it in.
//
// x is east, z is south, metres. The storm is in the north; the hero lands in the south and faces it.

export const SIZE = 960, SEA = 10;   // (the sea's own level: high enough that no trough ever shows the floor under it)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/* ---------------- the places, as terraces: flat ground at a height, one box to a floor ---------------- */
/* [place, x0, z0, x1, z1, how high, what it is faced with] */
export const FLOORS = [
  // TULL'S LANDING: a pilots' village in three steps, its back to the storm
  ['landing', -94, 326, -26, 356, 24, 'stone'], ['landing', -112, 356, -8, 388, 18, 'stone'], ['landing', -116, 388, -4, 404, 12.4, 'stone'], ['landing', -84, 404, -79, 426, 12.4, 'wood'], ['landing', -41, 404, -36, 426, 12.4, 'wood'],
  // THE GALLOWS, at anchor, her bow to the weather
  ['gallows', -17, -78, 17, 18, 21, 'hull'], ['gallows', -11, -94, 11, -78, 21, 'hull'], ['gallows', -5, -101, 5, -94, 21, 'hull'], ['gallows', -17, 2, 17, 18, 26, 'hull'], ['gallows', 17, -15, 23, 3, 12.4, 'deck'], ['gallows', -23, -15, -17, 3, 12.4, 'deck'],
  // THE BREAKWATER: the wall the Empire built so that she could lie still
  ['breakwater', -34, -192, 34, -174, 23, 'imp'], ['breakwater', -98, -182, -28, -166, 23, 'imp'], ['breakwater', 28, -182, 98, -166, 23, 'imp'], ['breakwater', 66, -166, 80, -154, 23, 'imp'], ['breakwater', 2, -174, 42, -156, 12.4, 'imp'],
  // THE GLASS: the storm station
  ['glass', 284, -298, 336, -252, 22, 'imp'], ['glass', 294, -294, 326, -270, 28, 'imp'], ['glass', 288, -252, 338, -242, 12.4, 'imp'],
  // THE DARK LIGHT
  ['darklight', -364, 84, -316, 112, 17, 'stone'], ['darklight', -360, 58, -320, 84, 22, 'stone'], ['darklight', -354, 112, -326, 122, 12.4, 'stone'],
  // THE TEETH: what is left of the Meridian Honour, across the reef
  ['teeth', -332, -308, -300, -290, 19, 'wreck'], ['teeth', -300, -304, -270, -286, 15, 'wreck'], ['teeth', -270, -297.5, -262, -293.5, 15, 'wreck'], ['teeth', -262, -300, -236, -282, 21, 'wreck'], ['teeth', -302, -286, -276, -274, 12.4, 'rock'],
  // THE CROWN: the beach inside the ring
  ['crown', 217, 252, 263, 270, 12.4, 'rock'], ['crown', 225, 266, 255, 281, 17, 'rock'],
].map(([place, x0, z0, x1, z1, y, face]) => ({ place, x0, z0, x1, z1, y, face }));
/* RAMPS, cut into the higher floor: [place, x0, z0, x1, z1, foot, head, the way down] */
export const RAMPS = [
  ['landing', -51, 342, -44, 356, 18, 24, 's'], ['landing', -98, 374, -91, 388, 12.4, 18, 's'], ['landing', -30, 374, -23, 388, 12.4, 18, 's'],
  ['gallows', 9, 2, 14.5, 15, 21, 26, 'n'], ['breakwater', 42, -166, 66, -158, 12.4, 23, 'w'], ['glass', 298, -284, 304, -270, 22, 28, 's'], ['glass', 328, -274, 335, -252, 12.4, 22, 's'],
  ['darklight', -334, 100, -327.5, 112, 12.4, 17, 's'], ['darklight', -354, 71, -347.5, 84, 17, 22, 's'], ['teeth', -297, -294, -290, -286, 12.4, 15, 's'], ['teeth', -312, -302, -300, -296, 15, 19, 'e'], ['teeth', -262, -298, -249, -293, 15, 21, 'w'], ['crown', 236, 266, 243, 276, 12.4, 17, 'n'],
].map(([place, x0, z0, x1, z1, y0, y1, d]) => ({ place, x0, z0, x1, z1, y0, y1, d }));
export const rampY = (r, x, z) => { const k = r.d === 's' ? (r.z1 - z) / (r.z1 - r.z0) : r.d === 'n' ? (z - r.z0) / (r.z1 - r.z0) : r.d === 'e' ? (r.x1 - x) / (r.x1 - r.x0) : (x - r.x0) / (r.x1 - r.x0); return r.y0 + (r.y1 - r.y0) * clamp(k, 0, 1); };

/* THE CROWN: a ring of cliff round still water, open to the north, where a bar of sand lies just under */
export const CROWN = { x: 240, z: 190, in: 98, out: 136, h: 36, gap: 0.3 };
export function crownY(x, z){
  const dx = x - CROWN.x, dz = z - CROWN.z, r = Math.hypot(dx, dz); if (r < CROWN.in - 9 || r > CROWN.out + 9) return -1;
  const a = Math.atan2(dx, -dz), wob = Math.sin(a * 5 + 1) * 3.4 + Math.sin(a * 11 + 2.2) * 1.8, r0 = CROWN.in + wob, r1 = CROWN.out + wob * 1.3 + Math.sin(a * 3) * 4, t = (r - r0) / (r1 - r0); if (t <= 0 || t >= 1) return -1;
  const open = ease((Math.abs(a) - CROWN.gap) / 0.12), h = CROWN.h * (0.72 + 0.2 * Math.sin(a * 4 + 0.6) + 0.12 * Math.sin(a * 9 + 1.4) + 0.05 * Math.sin(a * 23));
  const y = 2 + (h + 6) * Math.min(ease(t / 0.24), ease((1 - t) / 0.34)) * open + Math.sin(x * 0.21) * Math.sin(z * 0.19) * 1.2; return y > 7.5 ? y : -1;
}
/* THE TEETH themselves: [x, z, how wide, how high] */
export const TEETH = [[-346, -318, 8, 34], [-352, -284, 6, 25], [-338, -264, 5, 21], [-318, -272, 4.4, 18], [-262, -262, 6, 27], [-244, -266, 4, 19], [-226, -288, 7, 31], [-224, -312, 5, 24], [-250, -322, 7.4, 38], [-284, -324, 6, 29], [-312, -326, 5, 22], [-210, -268, 4, 17], [-368, -302, 5, 19], [-296, -250, 3.6, 15.5], [-270, -240, 4, 17], [-376, -262, 4.4, 18]];
/* …and rock standing alone out in the open: something to steer by, and to be behind */
export const STACKS = [[-190, 250, 9, 30], [-206, 262, 5, 20], [92, 300, 10, 36], [104, 312, 6, 21], [-180, 40, 7, 26], [170, -40, 9, 33], [182, -50, 5, 19], [120, -330, 11, 40], [-120, -340, 9, 34], [-132, -330, 5, 22], [400, -60, 9, 31], [-420, -120, 10, 37], [400, 380, 8, 27], [-300, 300, 8, 28], [-420, 250, 6, 23], [60, 130, 6, 22], [420, -400, 9, 32], [-60, -430, 7, 27]];

/* WHERE THE GALLOWS IS: at anchor, gone from there (somebody has the wheel), or home, lying in the Crown the other way about (game/vell-ship.js).
   Everything of hers above is written as it lies at anchor; HOMEWARD takes a place on her to the same place on her once she is home */
export const HARBOUR = { at: 'anchor' };
export const homeward = (x, z) => [240 - x, 124 - z];
/* HOW HIGH THE DRY GROUND IS, or -1 where there is only sea */
const AREA = {}; for (const f of [...FLOORS, ...RAMPS]){ const a = AREA[f.place] ||= { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9, floors: [], ramps: [] }; a.x0 = Math.min(a.x0, f.x0); a.z0 = Math.min(a.z0, f.z0); a.x1 = Math.max(a.x1, f.x1); a.z1 = Math.max(a.z1, f.z1); (f.d ? a.ramps : a.floors).push(f); }
const AREAS = Object.values(AREA); export const areaOf = (id) => AREA[id];
export function dryY(x, z){
  let y = -1; const cx = x - CROWN.x, cz = z - CROWN.z; if (cx * cx + cz * cz < 22500) y = crownY(x, z);
  for (const a of AREAS){ if (a === AREA.gallows && HARBOUR.at !== 'anchor'){ if (HARBOUR.at === 'home'){ const h = onDeck(a, 240 - x, 124 - z); if (h > y) y = h; } continue; } if (x < a.x0 || x > a.x1 || z < a.z0 || z > a.z1) continue; for (const r of a.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return rampY(r, x, z); for (const f of a.floors) if (f.y > y && x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) y = f.y; }
  return y;
}

function onDeck(a, x, z){
  if (x < a.x0 || x > a.x1 || z < a.z0 || z > a.z1) return -1; for (const r of a.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return rampY(r, x, z);
  let y = -1; for (const f of a.floors) if (f.y > y && x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) y = f.y; return y;
}

/* ---------------- the lee: how still the water lies, and how far off the land is ---------------- */
export const LEE = { n: 301, cell: 4, half: 600, on: null, shore: null };
export function leeMaps(){
  if (LEE.on) return LEE; const { n, cell, half } = LEE, dry = new Uint8Array(n * n), shore = new Float32Array(n * n).fill(99); let on = new Float32Array(n * n);
  const rock = [...TEETH, ...STACKS]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (dryY(i * cell - half, j * cell - half) > 0) dry[j * n + i] = 1;
  for (const [x, z, r] of rock) for (let j = Math.floor((z - r + half) / cell); j <= (z + r + half) / cell; j++) for (let i = Math.floor((x - r + half) / cell); i <= (x + r + half) / cell; i++) if (Math.hypot(i * cell - half - x, j * cell - half - z) < r) dry[j * n + i] = 1;
  // from the north down: whatever stands there casts still water behind it, less with every metre
  const run = new Float32Array(n); for (let j = 0; j < n; j++){ const row = run.slice(); for (let i = 0; i < n; i++){ const near = Math.max(row[i], (row[i - 1] || 0) * 0.94, (row[i + 1] || 0) * 0.94); run[i] = dry[j * n + i] ? 1 : near * 0.962; on[j * n + i] = run[i]; } }
  // the ring keeps its own water still, and the whole of it shoals toward the bar
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const r = Math.hypot(i * cell - half - CROWN.x, j * cell - half - CROWN.z); if (r < CROWN.out) on[j * n + i] = Math.max(on[j * n + i], 0.94 * ease((CROWN.out - r) / 30)); }
  // …except on the one night when he is let in at the gap, with a ship on his back (game/vell-ship.js)
  if (HARBOUR.at === 'sea') for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){ const x = Math.abs(i * cell - half - CROWN.x), z = j * cell - half; if (x < 44 && z > -140) on[j * n + i] *= Math.max(ease((x - 30) / 14), ease((z - 96) / 80)); }
  for (let k = 0; k < 3; k++){ const q = on.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++){ const c = j * n + i; q[c] = (on[c] * 4 + (on[c - 1] + on[c + 1] + on[c - n] + on[c + n]) * 2 + on[c - n - 1] + on[c - n + 1] + on[c + n - 1] + on[c + n + 1]) / 16; } on = q; }
  // how far to the nearest land, two sweeps
  for (let c = 0; c < n * n; c++) if (dry[c]) shore[c] = 0; const D = 1.414 * cell;
  for (let j = 1; j < n; j++) for (let i = 1; i < n - 1; i++){ const c = j * n + i; shore[c] = Math.min(shore[c], shore[c - 1] + cell, shore[c - n] + cell, shore[c - n - 1] + D, shore[c - n + 1] + D); }
  for (let j = n - 2; j >= 0; j--) for (let i = n - 2; i > 0; i--){ const c = j * n + i; shore[c] = Math.min(shore[c], shore[c + 1] + cell, shore[c + n] + cell, shore[c + n + 1] + D, shore[c + n - 1] + D); }
  LEE.on = on; LEE.shore = shore; return LEE;
}
const read = (map, x, z) => { const { n, cell, half } = LEE, u = clamp((x + half) / cell, 0, n - 1.001), v = clamp((z + half) / cell, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, c = j * n + i; return (map[c] * (1 - a) + map[c + 1] * a) * (1 - b) + (map[c + n] * (1 - a) + map[c + n + 1] * a) * b; };
export const leeAt = (x, z) => read(leeMaps().on, x, z), shoreAt = (x, z) => read(leeMaps().shore, x, z);

/* ---------------- the sea ---------------- */
/* each swell: how long, how high, the way it runs (from straight south, radians), where it starts. w: how fast it goes by, from how long it is */
export const SWELLS = [[124, 2.5, 0.12, 0], [71, 1.45, -0.34, 2.1], [37, 0.72, 0.62, 4.4], [18, 0.27, -0.9, 1.3]].map(([L, a, d, p]) => { const k = Math.PI * 2 / L; return { L, a, k, kx: Math.sin(d) * k, kz: Math.cos(d) * k, w: Math.sqrt(9.8 * k), p }; });
export const MID = 0.466;   // (the middle of exp(sin - 1): what keeps the sea at its own level)
/* THE TOLLMAN: how often, how fast, how tall, where he starts and stops, how steep his face and how long his back, and the hollow that goes before him */
export const TOLL = { every: 168, v: 22, tall: 21, from: -1180, to: 780, face: 22, back: 46, bow: 16, ahead: 58, hollow: 3.4, horn: 9, first: 62 };
export const SHELTER = 0.9;   // (how much of him a lee keeps off you: in the best of them he still comes up over a low quay)
export const CLOCK = { t: 0, shift: 0 };   // (seconds of sea: the host's, in a party: game/vell.js)
/* where his crest is now, and whether he is out there at all */
export const tollPhase = (t = CLOCK.t) => ((t + CLOCK.shift + TOLL.every - TOLL.first) % TOLL.every + TOLL.every) % TOLL.every;   // (s since he set out)
export function tollZ(t = CLOCK.t){ const z = TOLL.from + tollPhase(t) * TOLL.v; return z > TOLL.to ? 1e5 : z; }
/* …and put where he is wanted, with the rest of the sea left as it is */
export function callToll(z){ CLOCK.shift = 0; CLOCK.shift = (((z - TOLL.from) / TOLL.v - tollPhase()) % TOLL.every + TOLL.every) % TOLL.every; }
export const tollLine = (x) => Math.sin(x * 0.0085 + 0.6) * TOLL.bow;
export function tollAt(x, z, zt = tollZ()){
  const d = z - zt - tollLine(x); if (d > 140 || d < -190) return 0; const q = d / (d > 0 ? TOLL.face : TOLL.back), h = (d - TOLL.ahead) / 24; return TOLL.tall * Math.exp(-q * q) - TOLL.hollow * Math.exp(-h * h);
}
export function seaY(x, z, t = CLOCK.t){
  const lee = leeAt(x, z); let h = 0; for (const s of SWELLS) h += s.a * 2 * (Math.exp(Math.sin(x * s.kx + z * s.kz - s.w * t + s.p) - 1) - MID);
  return SEA + h * (1 - 0.88 * lee) + tollAt(x, z, tollZ(t)) * (1 - SHELTER * lee);
}
/* what there is to stand on, or float on, at a point */
export function landY(x, z){ const d = dryY(x, z); if (d > 17) return d; const s = seaY(x, z); return d > s ? d : s; }
export const isSea = (x, z) => dryY(x, z) < 0;

export const SUN = [7, 15, -38];   // (where the light comes from: low, out of the clear strip in the north)

/* ---------------- boats ---------------- */
/* MOORINGS: where one lies, and where you stand beside it: [place, its x, z and heading, your x, z] */
const BERTHS = { landing: 'TULL\'S LANDING', gallows: 'THE GALLOWS', breakwater: 'THE BREAKWATER', glass: 'THE GLASS', darklight: 'THE DARK LIGHT', teeth: 'THE TEETH', crown: 'THE CROWN' };
export const MOORINGS = [
  ['landing', -33.2, 416, 0, -37.6, 416], ['landing', -76.2, 416, 0, -80.6, 416], ['gallows', 26.4, -8, Math.PI, 21.4, -8], ['gallows', -26.4, -8, Math.PI, -21.4, -8], ['breakwater', 22, -152.6, Math.PI / 2, 22, -157.6],
  ['glass', 306, -238.6, -Math.PI / 2, 306, -243.6], ['darklight', -342, 125.4, -Math.PI / 2, -342, 120.4], ['teeth', -284, -270.6, Math.PI / 2, -284, -275.6], ['crown', 248, 248.4, Math.PI / 2, 248, 253.4],
].map(([place, x, z, yaw, sx, sz], i) => ({ i, place, name: BERTHS[place], x, z, yaw, stand: [sx, sz] }));
/* LADDERS up a side: [place, foot x, z, head x, z, foot height, head height, what F says] */
export const LADDERS = [
  { id: 'port', foot: [18.4, -6], top: [14.9, -6], y0: 12.4, y1: 21, up: 'CLIMB ABOARD', down: 'GO DOWN THE SIDE' }, { id: 'star', foot: [-18.4, -6], top: [-14.9, -6], y0: 12.4, y1: 21, up: 'CLIMB ABOARD', down: 'GO DOWN THE SIDE' },
  { id: 'light', foot: [-340, 79.4], top: [-340, 77.7], y0: 22, y1: 57, up: 'CLIMB THE LIGHT', down: 'CLIMB DOWN', tower: true },
];
/* THE LIGHTHOUSE */
export const LIGHT = { x: -340, z: 72, r: 5.2, h: 62, deck: 57, deckR: 8.6 };
/* THE SHIP: what stands on her deck */
export const SHIP = { x: 0, z: -40, deck: 21, helm: [-2, 5.4], blocks: [[-10, -43, 4, 22, 6.4], [10, -43, 4, 22, 6.4]], house: [-3.5, 13, 8, 3.6, 5.4], crane: [0, -10] };

/* ---------------- people ---------------- */
export const FOLK = [
  { id: 'tull', who: 'HESPER TULL', at: [-54, 331.5], face: Math.PI,
    say: ['You see her? Under the lights. Eleven years ago somebody paid me a month\'s money to bring a big ship in over the bar at night, and told me not to ask what she carried. So I did not ask.', 'I was the only pilot on Vell who could have done it. I have thought about that a good deal. If I had said no, she would be on the rocks.', 'I have not been out since. Take my boat. Skip knows the way to everywhere. He is only a droid in a bucket, but he has never once been wrong about water.'],
    jedi: 'Your people used to come through here. They always paid the pilot themselves, and they always asked our names.', mando: 'I heard somebody got aboard her once and let them all out. They had her full again inside a month. I am not saying it was wasted.', trooper: 'You stand like the ones who used to come before the grey ones. They were good boys. They were sick the whole way.' },
  { id: 'bell', who: 'THE BELL RINGER', at: [-33.4, 330.6], face: 2.7,
    say: ['When the horn goes I ring this, and everybody comes up off the quay. Then he goes by. Then I ring it again and we all go back down.', 'We call him the Tollman because he always comes, and he always takes something. Never turn your back on him. Point your nose at him and go up. It is only a hill.', 'My gran says he used to come once a year. Then they built the wall out there to keep their ship still, and now there is nowhere for all that water to go but round.'] },
  { id: 'nets', who: 'THE NET MENDER', at: [-57.6, 386], face: 0.4,
    say: ['No boats past the point without a paper. No papers since spring. So I mend nets, and nobody uses them, and they stay very well mended.', 'The cutters go round and round out there. If one lights you up, do not run straight. Put a hill of water in between.'],
    trooper: 'Two of the boys on the cutters come in for bread. They pay. They do not say anything, but they pay.' },
  { id: 'keeper', who: 'THE KEEPER OF THE LIGHT', at: [-343.6, 78], y: 57, face: 0.6,
    say: ['Four hundred years it burned. Then a lieutenant came up all those steps, quite out of breath, and read me an order that said it was unauthorised signalling.', 'I still come up. I clean the glass. You never know who will be out there, and it would be a shame to have it dirty when they lit it.', 'Three boats, the first winter. I rowed out for them. It is not far when you know they are there.'],
    jedi: 'There was a lantern in every one of your temples, I was told. Somebody must have cleaned the glass.' },
  { id: 'glass', who: 'THE WEATHER OFFICER', at: [309, -282.5], face: 0,
    say: ['I am not armed. I am a meteorologist. I tell them when he is coming and they bring the cutters in. That is all I do. I have a mug with a cloud on it.', 'They used to ask me what the weather would do. Now they tell me what I should have said. If the glass and the order disagree, I am to believe the order.', 'I heard it once, in a calm. The ship. When the wind drops you can hear them. They were not shouting. They were counting, all together, to keep warm.'],
    mando: 'You are dripping on eleven years of records. Please go on. It improves them.' },
  { id: 'block', who: 'THE VOICE IN BLOCK B', at: [5.1, -40], face: Math.PI / 2, voice: true,
    say: ['Is that you, or is it the pipes? The pipes have been very good company, but they do not climb.', 'You feel her lift? Every time he goes by, eleven hundred people hold on to the same rail. I have never seen a face down here. I would know every one of those hands.', 'There was somebody here once who opened all the doors. We got as far as the rail. There was nothing on the other side of it but sea. Next time bring a way off, or bring the whole ship.'],
    jedi: 'You are very quiet for somebody that size. No. You are very quiet for somebody that bright.' },
  { id: 'wrecker', who: 'THE WRECKER', at: [-318, -300.5], face: 1.7,
    say: ['She is the Meridian Honour. Grain and blankets. She came in the winter they put the light out, looking for it.', 'I take what she can spare. Copper, mostly. I leave the cabins alone. There is a shoe in one of them.'],
    mando: 'Salvage is first come. But you know that. You have a look at a thing and you know what it weighs.' },
  { id: 'drowned', who: 'THE DROWNED MAN', at: [250, 274], face: -2.7,
    say: ['I went over the rail two years ago in the dark with my hands tied. It is written down that I drowned. I have not wished to trouble anybody by correcting it.', 'Nobody comes in here. It is not on their chart. A bar, they think, and rock behind it. You could put the biggest ship on Vell in here and she would never be seen again.', 'These stones are pilots. They were all brought here by water, over the bar, on a big sea. That is the only way in for anything deep. I look after them. It is the least that a drowned man can do.'],
    jedi: 'I knew you were not one of theirs. They look at the cliffs. You looked at the stones.' },
];
/* the village out and about, when it is safe to be */
export const VILLAGERS = 24;
export const COTTAGES = [[-104, 362, 4.6, 3.6], [-91, 361.4, 4.4, 3.4], [-78, 362, 5, 3.6], [-65, 361.4, 4.2, 3.4], [-37, 361.6, 4, 3.4], [-26, 361.8, 4.4, 3.6], [-14.6, 362, 4.2, 3.6], [-106.6, 381, 3.6, 4], [-80, 382, 5, 3.2], [-65, 382, 4.4, 3.2], [-50, 382, 4.6, 3.2], [-38, 382, 4, 3.2], [-14, 381.4, 4, 3.6]];

/* PLACES WORTH FINDING */
export const SIGHTS = [
  { id: 'log', at: [-82, 367.6], label: 'READ THE LOG', title: 'A PILOT\'S LOG', line: 'Every ship she ever brought in, in a small square hand: name, draught, tide. The last line is eleven years old. Under NAME she has written THE GALLOWS, and then crossed it out, and then written it again.' },
  { id: 'helm', at: SHIP.helm, label: 'PUT YOUR HANDS ON THE WHEEL', title: 'THE WHEEL OF THE GALLOWS', line: 'Taller than you are, and it has not been turned in eleven years. You lean on it, only to see. A long way under your feet, something that has been asleep moves over.',
    byHero: { jedi: 'Eleven hundred people feel it. Nobody says a word.', mando: 'It would take one pair of hands. Somebody would have to be fool enough.', trooper: 'A ship is only a garrison that floats. Somebody holds this, or nobody does.' } },
  { id: 'tally', at: [-5.2, -58], label: 'LOOK THROUGH THE HATCH', title: 'BLOCK A', line: 'Bunks to the roof, a rail down the middle worn bright, and a mark on the wall for each time the great wave has gone by. They ran out of wall and went on along the ceiling.' },
  { id: 'chain', at: [0, -176.4], label: 'LOOK DOWN THE CHAIN', title: 'THE CHAIN HOUSE', line: 'Two chains go out through the wall to her bow, each link as long as a speeder. When she lifts they come up out of the water singing. When she drops they lie quite slack, for about as long as a breath.' },
  { id: 'globe', at: [315, -277.4], label: 'LOOK INTO THE GLASS', title: 'THE GLASS', line: 'A ball of black water in a cage, and inside it, very small, the whole storm going round. A light creeps down from the top edge every few minutes. That is him.',
    byHero: { jedi: 'You put a finger near it and it leans toward you.', mando: 'Whoever could set this wrong would own every cutter on the water.' } },
  { id: 'lens', at: [-336.4, 78.4], y: 57, label: 'LOOK OUT', title: 'THE DARK LIGHT', line: 'Four hundred years of soot, and then a clean ring where the lamp was. From up here you can see all of it: her lights, the wall, the hills of water going south in rows. It was the right place for a light.' },
  { id: 'honour', at: [-246, -287], label: 'READ THE MANIFEST', title: 'THE MERIDIAN HONOUR', line: 'Grain, blankets, two hundred lamps, and passengers, one hundred and six. Somebody at the bottom has added, in a different pen: light not seen.' },
  { id: 'pilots', at: [230.5, 275], label: 'READ THE STONES', title: 'WHERE THE PILOTS ARE', line: 'Thirty-one stones, each with a boat cut in it, all of them pointing at the gap. The last one has no name yet. Somebody has cut TULL on the back of it, small, and left the front clean.',
    byHero: { jedi: 'It is the quietest place on this world. You had forgotten what your own breathing sounds like.', trooper: 'You read all of them. It takes a while. Nobody is in a hurry.' } },
];

/* ---------------- who is out there ---------------- */
const T = 'blaster', G = 'grunt', S = 'sniper', O = 'officer', B = 'brute';
const calm = (tier, n, foes, rest = 34) => ({ tier, n, foes, first: 4, rest, calm: true }), boats = (tier, ride, first = 12, rest = 48) => ({ tier, n: 0, foes: [], ride, first, rest });
export const VELL_LIFE = {
  threat: {
    landing: { tier: 0 }, darklight: { tier: 0 }, crown: { tier: 0 }, teeth: { tier: 0 },
    gallows: calm(3, 5, [T, O, G, B, T], 28), breakwater: calm(3, 4, [T, O, G, T], 28), glass: calm(2, 3, [T, G, S]),
    roads: boats(1, [['gun'], ['gun', 'ram'], ['gun', 'gun']], 16, 60), west: boats(2, [['gun', 'ram'], ['gun', 'gun', 'ram'], ['skiff']]), east: boats(2, [['gun', 'gun'], ['skiff'], ['gun', 'ram', 'ram']]), deep: boats(3, [['gun', 'gun', 'ram'], ['skiff', 'gun'], ['gun', 'ram', 'boss']], 10, 44),
  },
  cap: { low: 7, medium: 9, high: 11 }, sea: true, quests: [],
  secrets: [{ id: 'vell-light', kind: 'meditate', at: [-326, 63] }, { id: 'vell-crown', kind: 'meditate', at: [227.6, 279] }],
};
/* THE ROUNDS they walk: her decks, the wall, and the station */
export const BEATS = [
  { foes: [T, G], path: [[0, -70], [0, -22]] }, { foes: [T, T], path: [[15.6, -68], [15.6, -18]] }, { foes: [G, T], path: [[-15.6, -18], [-15.6, -68]] }, { foes: [T, O, G], path: [[-8, -72.6], [8, -72.6]] }, { foes: [T, B], path: [[-9, -16.6], [9, -16.6]] }, { foes: [O, T], path: [[-12, 5], [5, 5]] },
  { foes: [T, G], path: [[-87, -178], [-63, -178]] }, { foes: [T, T], path: [[40, -174], [88, -174]] }, { foes: [T, O, G], path: [[-24, -188], [24, -188]] }, { foes: [G, T], path: [[8, -163], [34, -163]] },
  { foes: [T, G, T], path: [[296, -261], [325, -261]] }, { foes: [T, T], path: [[296, -247], [326, -247]] }, { foes: [T, S], path: [[297, -286.6], [319, -286.6]] },
];
export const WATCH = { range: 17, fov: 0.95, seen: 0.42, run: 0.4, blade: 0.8, hands: 0.6, air: 0.3, loud: 1.7, near: 0.35, close: 3.2, drain: 0.18, call: 44, cool: 11, word: 5, hunt: 34, reach: 70, clear: 26, drop: 100, rest: 80, high: 6.5, cap: { low: 7, medium: 9, high: 11 } };

/* HER THINGS, wherever she is: the ladders up her sides and the moorings under them, the voice in her, and what there is to see on her */
const HERS = [...LADDERS.slice(0, 2).flatMap(l => [l.foot, l.top]), ...MOORINGS.filter(m => m.place === 'gallows').map(m => m.stand), ...FOLK.filter(m => m.id === 'block').map(m => m.at), ...SIGHTS.filter(s => s.id === 'helm' || s.id === 'tally').map(s => s.at)].map(a => ({ a, x: a[0], z: a[1] }));
const BESIDE = MOORINGS.filter(m => m.place === 'gallows').map(m => ({ m, x: m.x, z: m.z, yaw: m.yaw }));
export function harbour(at){
  HARBOUR.at = at; LEE.on = null; const go = (x, z) => at === 'anchor' ? [x, z] : at === 'home' ? homeward(x, z) : [1e5, 1e5];
  for (const h of HERS) [h.a[0], h.a[1]] = go(h.x, h.z); for (const b of BESIDE){ [b.m.x, b.m.z] = go(b.x, b.z); b.m.yaw = at === 'home' ? b.yaw + Math.PI : b.yaw; b.m.name = at === 'home' ? 'THE SHIP IN THE CROWN' : BERTHS.gallows; }
}

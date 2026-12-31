// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// JAKKU, THE GRAVEYARD OF SHIPS: seven hundred metres of moving sand with the ships of the last war in it, and you go inside them. Where everything
// stands, how the sand lies, when the storm comes, and what everybody says, as plain data: world/zones/jakku-kit.js makes what you walk on out of
// this, jakku-sets.js draws the wrecks, the sand and the storm, game/jakku.js has the people, the ropes and the crews inside.
//
//   · THE STEADFAST, a Republic cruiser, stands on her nose in the middle of it. Her bulkheads are floors, her corridors are shafts, and every bed,
//     table and chair in her sticks out of a wall. FLOORS, FLIGHTS and OPEN are her inside, from the sand to her engines a hundred and seventy metres up.
//   · THE BREATH. A sandstorm crosses every few minutes and moves the dunes: SHIFT goes from one lie of the land (`a`) to the other (`b`) and back.
//     Ways into the wrecks are buried in one and open in the other, and one ship is only ever there in the second. Where it is hangs on the clock alone.
//   · Drawn from Jakku itself: the graveyard of ships, the pilgrims' road, the hermits who came there to be left alone, and the breath of R'iia, which
//     is what the people there call the wind. It is years before the last battle of the next war, so every wreck here is from the one before.
//
// x is east, z is south, metres. The hero lands in the south and faces north, with her in front of them.

export const SIZE = 720, HALF = SIZE / 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/* ---------------- THE STEADFAST ---------------- */
/* where her nose went in, how far she leans to the east for every metre up, and how high her stern is */
export const HER = { x: 0, z: -40, lean: 0.06, top: 172 };
/* half as wide and half as deep as she is at y, and where her middle is */
export const wide = (y) => 18 + 34 * y / HER.top, deep = (y) => 10.5 + 9 * y / HER.top, midX = (y) => HER.x + HER.lean * y;
/* FLOORS: how high each is. `well`: her hangar is cut through it, [u0, v0, u1] (from there to her south side) */
export const THICK = 0.6, WELL = [-13, -4.5, 13];
export const FLOORS = [
  { id: 'sand', y: 0 }, { id: 'stores', y: 14 }, { id: 'guns', y: 28 }, { id: 'hangar', y: 42 }, { id: 'bunks', y: 56, well: 1 }, { id: 'mess', y: 70, well: 1 }, { id: 'cells', y: 84, well: 1 },
  { id: 'maps', y: 98, well: 1 }, { id: 'sick', y: 112, well: 1 }, { id: 'heart', y: 126 }, { id: 'walk', y: 139, walk: 1 }, { id: 'engines', y: 152 }, { id: 'top', y: 172 },
];
export const FLOOR = Object.fromEntries(FLOORS.map(f => [f.id, f]));
/* FLIGHTS of planks the scavengers put in, one storey each: [from, to, foot u, foot v, head u, head v, half width]. u is east of her middle there, v south of it */
export const FLIGHTS = [
  ['sand', 'stores', 13, -7.4, -7, -7.4, 2], ['stores', 'guns', -14, 7.4, 6, 7.4, 2], ['guns', 'hangar', 13.5, -8.4, -6.5, -8.4, 2],
  ['hangar', 'bunks', -20.5, 9, -20.5, -10, 2], ['bunks', 'mess', 21, -10, 21, 9.4, 2], ['mess', 'cells', -23, 10, -23, -9.6, 2], ['cells', 'maps', -10, -10.4, 10, -10.4, 2],
  ['maps', 'sick', 26, -11, 26, 9, 2], ['sick', 'heart', -28, 11.4, -28, -8.6, 2], ['heart', 'walk', 35, 12.4, 35, -7, 2], ['walk', 'engines', 27, -14, 7, -14, 2], ['engines', 'top', -34, 6, -6, 6, 2.2],
].map(([a, b, u0, v0, u1, v1, w]) => { const ya = FLOOR[a].y, yb = FLOOR[b].y; return { from: a, to: b, w, ya, yb, x0: midX(ya) + u0, z0: HER.z + v0, x1: midX(yb) + u1, z1: HER.z + v1 }; });
/* the catwalk round her heart, half way up the room: [u0, v0, u1, v1] */
export const WALKWAY = [[29, -16.4, 42, -5], [-32, -17, 29, -11.4], [-42, -17, -32, 12], [-32, 8, -18, 14]];
const HEAD = 9.6;   // m of floor left out over the top end of a flight, so that nobody meets it with their head
export const holesIn = (f) => { const out = []; if (f.well) out.push([midX(f.y) + WELL[0], HER.z + WELL[1], midX(f.y) + WELL[2], HER.z + 40]);
  for (const s of FLIGHTS) if (s.to === f.id){ const dx = s.x1 - s.x0, dz = s.z1 - s.z0, l = Math.hypot(dx, dz), al = Math.abs(dx) > Math.abs(dz), x = s.x1 - dx / l * HEAD, z = s.z1 - dz / l * HEAD, p = s.w + 0.3; out.push(al ? [Math.min(x, s.x1), s.z1 - p, Math.max(x, s.x1), s.z1 + p] : [s.x1 - p, Math.min(z, s.z1), s.x1 + p, Math.max(z, s.z1)]); }
  return out; };
/* is (x, z) on that floor of hers, at least m from its edges and from anything cut in it? */
export const onFloor = (f, x, z, m = 0) => { const u = x - midX(f.y), v = z - HER.z; if (Math.abs(u) > wide(f.y) - 1.2 - m || Math.abs(v) > deep(f.y) - 1.2 - m) return false; if (f.walk) return WALKWAY.some(([a, b, c, d]) => u > a + m && u < c - m && v > b + m && v < d - m);
  return !holesIn(f).some(([a, b, c, d]) => x > a - m && x < c + m && z > b - m && z < d + m); };
/* OPEN: where she has no side. [side, y0, y1, from, to] along it */
export const OPEN = [
  ['s', 0, 8, -5, 5], ['s', 45, 120, -1.7, 1.7], ['w', 56.02, 63, -6, 3], ['e', 98.02, 105, -5, 5], ['s', 152.02, 157, -2.2, 2.2], ['n', 15, 19, 4, 9], ['e', 30, 33, -4, 1], ['n', 72, 77, -9, -3], ['w', 86, 90, 2, 7], ['n', 114, 118, 12, 20], ['n', 141, 147, -8, 6], ['w', 155, 160, -9, -2],
];
/* HER BRIDGE sticks out of her side on a neck, and what were its front windows are its floor */
export const BRIDGE = { y: 152, neck: [2.8, 19], room: [10.4, 19, 34], h: 7 };
/* HER ENGINES, pointing at the sky: [u, v, how wide at the lip, how high] */
export const BELLS = [[-39, -1, 8.6, 23], [-17, -8, 6.4, 17], [17, -4, 9, 25], [39, 1, 8, 21]];

/* ---------------- THE OTHER WRECKS ---------------- */
/* THE LONG HOLD: a troop transport on her belly, broken off at the east end. `side`: the hole in her south side, west end */
export const HOLD = { x: -214, z: 120, hx: 48, hz: 13, h: 11, mouth: 6.4, side: [-250, -242], gallery: { y: 5.4, d: 4.4, x0: -258, x1: -190 } };
/* THE CORE of a droid control ship, down in the sand to its waist: the round hall in the middle of it, and the two ways in (0 is south, a quarter turn is east) */
export const CORE = { x: 214, z: 60, r: 36, cy: 7, hall: 24, h: 25, doors: [-Math.PI / 2, 0], door: 3.6, ring: { y: 9.6, r0: 17.4, r1: 23.6, from: 0.7, to: 5.3 } };
/* THE RIBS of a frigate somebody has already been through, and the walk along her spine */
export const RIBS = { x: -215, z0: -286, z1: -118, w: 20, h: 25, n: 13, spine: 2.2 };
/* THE ONE UNDER THE SAND: a small red ship that sent for somebody. Only the second lie of the sand leaves her door clear */
export const RED = { x: 112, z: 226, hx: 5.6, hz: 17, h: 7, mouth: 2.6 };
export const WALKER = [-70, 238], CELLS = [-290, -20], DOOR = [262, -286], TOWN = [-80, -120];

/* ---------------- THE SAND ---------------- */
/* FLATS: ground that keeps still: [x0, z0, x1, z1, how far out it takes to become dunes] */
const FLATS = [
  [-26, 262, 34, 326, 26], [-7, -20, 7, 270, 9], [-90, 222, -52, 254, 20], [98, 200, 126, 256, 10], [-32, -72, 38, 0, 26], [-132, -172, -34, -78, 24], [-270, 98, -150, 144, 16], [168, 16, 260, 106, 14], [-246, -296, -184, -80, 20], [-316, -46, -264, 8, 20], [210, -330, 320, -236, 26],
  [-64, 104, 0, 112, 9], [-160, 100, -64, 116, 9], [0, 56, 170, 64, 9], [-186, -190, -120, -180, 8], [-20, 60, 20, 116, 20],
];
/* HEAPS over the ways in: [x, z, half wide, half deep, how high, in which lie] */
const HEAPS = [
  [-160, 120, 17, 24, 10.4, 'b'], [-246, 138, 17, 14, 9, 'a'], [172, 60, 15, 17, 9, 'a'], [214, 102, 17, 15, 9, 'b'], [112, 226, 30, 42, 6.4, 'a'], [112, 226, 24, 34, 1.4, 'b'], [112, 252, 17, 15, 8, 'a'],
  [-27, -66, 24, 14, 7, 'ab'], [32, -12, 20, 13, 5, 'ab'], [40, -56, 22, 20, 8, 'ab'], [-34, -20, 15, 14, 4, 'ab'],
  [-214, 98, 60, 13, 5, 'ab'], [-272, 122, 17, 24, 6.4, 'ab'], [240, 26, 22, 18, 7, 'ab'], [248, 88, 19, 17, 6, 'ab'],
];
/* …and the floors inside them, where none of it gets further than the door */
const within = (x, z) => Math.abs(x - HOLD.x) < HOLD.hx - 0.4 && Math.abs(z - HOLD.z) < HOLD.hz - 0.4 || Math.hypot(x - CORE.x, z - CORE.z) < CORE.r - 3 || Math.abs(x - RED.x) < RED.hx - 0.2 && Math.abs(z - RED.z) < RED.hz - 0.2 || Math.abs(x - HER.x) < 17 && Math.abs(z - HER.z) < 9.6;
function duneAt(x, z, s){
  let m = 1; for (const [x0, z0, x1, z1, d] of FLATS){ const q = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) / d; if (q < 1) m = Math.min(m, ease(q)); }
  const u = x / 74 + 0.8 * Math.sin(z * 0.0105 + 1) + 0.3 * Math.sin(z * 0.027 + x * 0.006) + (s === 'b' ? 0.46 : 0), f = u - Math.floor(u), r = f < 0.66 ? ease(f / 0.66) : ease((1 - f) / 0.34);
  const big = 4.6 + 2.6 * Math.sin(x * 0.013 + z * 0.019 + 0.6) + 2 * Math.sin(z * 0.031 - x * 0.007); let y = m * (0.5 + Math.max(1.4, big) * r); if (within(x, z)) return s === 'a' && z > HOLD.z + HOLD.hz - 1.6 && z < HOLD.z + HOLD.hz && x > HOLD.side[0] - 2.4 && x < HOLD.side[1] + 2.4 ? 4.4 : 0;   // (it comes in at the hold's side door, as far as the lintel)
 
  for (const [hx, hz, a, b, h, w] of HEAPS) if (w.includes(s)){ const q = ((x - hx) / a) ** 2 + ((z - hz) / b) ** 2; if (q < 1) y = Math.max(y, h * (1 - q) * (1 - q) * 1.0 + y * q * 0.6); }
  const e = HALF - Math.max(Math.abs(x), Math.abs(z)); return e < 34 ? 0.08 + (y - 0.08) * ease(e / 34) : Math.max(0, y);
}
/* both lies of the land, read off once every STEP metres. What you walk on and what is drawn are the same squares, cut the same way (jakku-sets.js) */
export const STEP = 3, N = SIZE / STEP;
export const SHIFT = { k: 0, v: 0 };   // (0 the first lie of the sand, 1 the second. `v` counts the changes)
let grids = null;
export function sandGrids(){ if (grids) return grids; const n = N + 1; grids = ['a', 'b'].map(s => { const g = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) g[j * n + i] = duneAt(-HALF + i * STEP, -HALF + j * STEP, s); return g; }); return grids; }
export function sandAt(x, z, k = SHIFT.k){
  const [A, B] = sandGrids(), n = N + 1, u = clamp((x + HALF) / STEP, 0, N - 0.0001), w = clamp((z + HALF) / STEP, 0, N - 0.0001), i = u | 0, j = w | 0, a = u - i, b = w - j, o = j * n + i, h = (q) => A[q] + (B[q] - A[q]) * k;
  const h01 = h(o + n), h10 = h(o + 1); return a + b <= 1 ? h(o) * (1 - a - b) + h10 * a + h01 * b : h(o + n + 1) * (a + b - 1) + h10 * (1 - b) + h01 * (1 - a);
}
export const landY = (x, z) => sandAt(x, z);
/* the most and the least there ever is of it at a point */
export const sandMost = (x, z) => Math.max(sandAt(x, z, 0), sandAt(x, z, 1)), sandLeast = (x, z) => Math.min(sandAt(x, z, 0), sandAt(x, z, 1));

/* ---------------- THE BREATH OF R'IIA ---------------- */
/* one round of the clock, s: the horn, when the wall of it reaches the middle, while the sand is moving, and when it is over. `from`: how far off the wall is first seen */
export const BREATH = { every: 330, horn: 236, hit: 268, move: [274, 296], end: 304, from: 900, first: 60, hurt: 5, floor: 0.4, beat: 1.4, lee: 9 };
export const CLOCK = { t: 0 };
/* where the storm is at t: { u (s into the round), wall (m west of the middle its front is; null when there is none), k (how thick it is on you, 0 … 1), lie (0 … 1) } */
export function breathAt(t, out = {}){
  const T = BREATH.every, tt = t + BREATH.first, n = Math.floor(tt / T), u = tt - n * T, odd = ((n % 2) + 2) % 2, B = BREATH; out.u = u; out.n = n;
  out.wall = u > B.horn && u < B.hit + 6 ? -B.from * (1 - (u - B.horn) / (B.hit - B.horn)) : null; out.k = u < B.hit - 2 ? 0 : u < B.hit + 3 ? ease((u - B.hit + 2) / 5) : u < B.end - 6 ? 1 : 1 - ease((u - B.end + 6) / 9);
  const m = ease((u - B.move[0]) / (B.move[1] - B.move[0])); out.lie = odd ? 1 - m : m; return out;
}

/* ---------------- WAYS UP ---------------- */
/* ROPES: [foot x, foot z, foot y, top x, top z, top y, what it says, id]. `let`: it hangs up there until somebody lets it down from the top; `up`: only ever up */
const side = (f, u, v) => [midX(FLOOR[f].y) + u, HER.z + v];
export const ROPES = [
  { id: 'bunks', foot: [midX(56) - 33.5, HER.z - 1.4], top: side('bunks', -24.4, -1.4), y0: 0, y1: 56, to: 'THE BUNKS', let: true }, { id: 'maps', foot: [midX(98) + 47, HER.z], top: side('maps', 32.4, 0), y0: 0, y1: 98, to: 'THE CHART ROOM', let: true },
  { id: 'top', foot: [midX(172) + 5, HER.z + 25], top: side('top', 4, 15), y0: 0, y1: 172, to: 'HER ENGINES', let: true },
  { id: 'red', foot: [RED.x, RED.z - 12], top: [RED.x, RED.z - 6], y0: 0, y1: RED.h, to: 'OUT BY THE HATCH', up: true },
];

export const ROADS = [
  [[[0, 326], [0, 262], [0, 160], [0, 90], [0, -10]], 4.4], [[[0, 108], [-64, 108], [-164, 120]], 3], [[[0, 60], [90, 60], [170, 60]], 3], [[[-32, -40], [-58, -84], [-90, -118], [-128, -160], [-184, -186]], 3], [[[-24, 290], [-70, 246]], 2.4], [[[30, 280], [80, 262], [112, 262]], 2.2],
];

/* PEOPLE with something to say. `y`: how high up they stand. `jedi`, `mando`, `trooper`, `six`: what they say to that hero first */
export const FOLK = [
  { id: 'helm', who: 'THE HELMSWOMAN', at: [9, 7], face: 0.5,
    say: ['Eight years ago I put her there. I was at the helm. People ask me how anybody lands a ship like that, and I say you do not, you miss. I was missing a village.', 'She is called the Steadfast. I know. We had a good laugh about it, those of us who got out.', 'Go up, if you are going. Everything in her is on its side, so walk on the walls and mind the doors, because the doors are holes. I have not been past the hangar since. I get as far as the hangar.'],
    trooper: 'You. I know that armour. Your lot carried me out of there, two of you, and then one of you sat down on the sand and would not say what he had been told to do. I never got to thank him.',
    jedi: 'We had one of yours aboard. She was in the mess, with a cup of tea, when the order came through. I turned the ship over. I thought, if nobody can stand up, nobody can shoot. That is the whole story. That is why she is standing on her nose.' },
  { id: 'mover', who: 'THE WOMAN WHO MOVES THE TOWN', at: [-92, -104], face: 2.2,
    say: ['Four times a day. When your feet get warm, pick up your end and walk. We have never once been in the sun, and we have never once been in the same place.', 'It is her shadow we live in. That is the rent, she never asks for it, and nobody here would hear a word said against her.'],
    mando: 'A house you can carry. I would have thought you people would be impressed.' },
  { id: 'climber', who: 'A GIRL WITH A ROPE', at: [midX(42) + 16, HER.z + 6], y: 42, face: -1.2,
    say: ['Everybody goes up the middle. Do not go up the middle. You go up the west side, then the east side, then the west side. There are planks. I put in half of them.', 'If you find a rope tied off at the top, kick it down. Then it is a rope for everybody. That is the only rule we have.', 'The chairs are on the wall and the lights are on the floor. After a week you stop noticing. Then you go outside and fall over.'],
    six: 'You came up quiet. I sleep up here, and I did not hear you. Teach me that and I will show you where the tea is.' },
  { id: 'clone', who: 'THE OLD GUNNER', at: [-62.4, 240], face: 1.2,
    say: ['She lay down on her side in the third week and I never had the heart to move out. Good roof. Bit of a slope to the kitchen.', 'When the horn goes, get inside something. Anything. They built these to have worse than sand thrown at them.'],
    trooper: 'Well, look at you. Sit down, brother. There is a stool, it is an ammunition box, it is a good one. I do not ask what company. I find it is better not to ask.' },
  { id: 'counter', who: 'THE MAN WHO COUNTS', at: [CORE.x - 12, CORE.z + 14], face: 0.8,
    say: ['Four thousand, one hundred and six. I count them every morning. It has never been four thousand, one hundred and five, and that is the only reason I can sleep.', 'Folded up like chairs. All it wants is somebody to say good morning. I whisper, in here. You notice I am whispering.'] },
  { id: 'hermit', who: 'THE HERMIT', at: [-284, -12], face: 0.9,
    say: ['You may stay as long as you like and you need not tell me anything. That is more or less all we believe.', 'The wind takes the sand off one thing and puts it on another. People say it is a god breathing. I say, whatever it is, it is fair.'],
    jedi: 'We have a box here that one of you left. No, I do not know what is in it. He said that somebody would come and be curious, and that I was to give them soup instead.' },
  { id: 'trader', who: 'THE WEIGHER', at: [-66, -132], face: -0.8,
    say: ['Copper by the arm, glass by the crate, chairs I do not take. I have so many chairs.', 'The crews in the ribs get paid whether they find anything or not. You ask yourself what somebody wants, that he pays people to look and does not mind them finding nothing. He wants everyone else to stop looking.'] },
  { id: 'pilgrim', who: 'A MAN GOING THE OTHER WAY', at: [-10.4, 268], face: 0.9,
    say: ['It is all sand and dead ships. I have been walking for a month, and I would not have missed it.', 'There is something red out there, east of the road. I saw it yesterday. Today it is a hill.'] },
];

/* PLACES WORTH FINDING: what F says there, and what it tells you. `y`: how high up. `byHero`: the one line that is this hero's own */
export const SIGHTS = [
  { id: 'glass', at: [midX(152), HER.z + 28], y: 152, label: 'LOOK DOWN', title: 'STANDING ON THE WINDOW', line: 'Her bridge. The captain\'s chair is over your head, and what you are standing on is the front window. Under your boots there is a hand of glass and a hundred and fifty metres of air.',
    byHero: { mando: 'You check your jetpack. Then you check it again.', trooper: 'Somebody has written HOLD ON on the wall, with a finger, in dust. You hope that they did.' } },
  { id: 'cup', at: [midX(70) - 24, HER.z - 11.4], y: 70, label: 'LOOK AT THE CUP', title: 'A CUP OF TEA', line: 'Forty tables on the wall, and all the plates are at the bottom of the hangar. One cup is still up there, stuck to the magnet in the table top, exactly where somebody put it down.',
    byHero: { jedi: 'You could reach it from here without moving. You leave it where it is.' } },
  { id: 'top', at: [midX(172) + 28, HER.z + 8], y: 172, label: 'LOOK ROUND', title: 'THE TOP OF HER', line: 'The engines are round you like towers with the sky in them. You can see the whole war from up here, lying on its side as far as the sand goes, and a small town, walking.' },
  { id: 'days', at: [HOLD.x - 32, HOLD.z - 7.4], label: 'COUNT THE MARKS', title: 'FORTY-ONE DAYS', line: 'Scratched in the wall with a knife, in fives. Under each day there is a line of numbers, everybody who was there to answer. The line gets shorter, and then it gets longer. Somebody came. All of them are there on the last day.',
    byHero: { trooper: 'You know three of the numbers. You had thought that they were dead.' } },
  { id: 'count', at: [CORE.x + 3, CORE.z + 5], label: 'STAND STILL', title: 'FOUR THOUSAND, ONE HUNDRED AND SIX', line: 'Row over row, all the way round and up into the dark, with their knees against their chests. The light comes down through the hole in the roof and moves along them, one at a time, as if it were looking for somebody.',
    byHero: { six: 'Nobody ever asked them, either.', trooper: 'You have never seen so many of them so quiet. Your hand does not believe it.' } },
  { id: 'red', at: [RED.x, RED.z - 13.6], label: 'PLAY THE MESSAGE', title: 'THE ONE UNDER THE SAND', line: 'A courier. The seats are still belted. The message is one line long: it says that they are down safe, there are four of them, there is water for nine days, and they will wait by the ship.',
    byHero: { jedi: 'It was sent to the Temple, two days after there was anybody there to hear it.' } },
  { id: 'door', at: [DOOR[0], DOOR[1] + 5.6], label: 'TOUCH THE DOOR', title: 'THE DOOR IN THE ROCK', line: 'Black, smooth, and cold, in the middle of the day. No handle. No sand on it, either: it lies in a neat line, a metre short. Every scavenger on Jakku can tell you where this is, and not one of them has ever tried it.',
    byHero: { six: 'You know this kind of quiet. You grew up in it. You take your hand away.', jedi: 'Something behind it has noticed you. You would rather that it had not.' } },
];

/* WHO IS OUT THERE. The crews are paid by the day to take the wrecks apart and to see that nobody else does. Inside a wreck each floor has its own (POSTS) */
const T = 'blaster', G = 'grunt', S = 'sniper', O = 'officer', B = 'brute', L = 'lancer';
export const JAKKU_LIFE = {
  threat: {
    landing: { tier: 0 }, shade: { tier: 0 }, cells: { tier: 0 }, stead: { tier: 0 }, red: { tier: 1, n: 3, foes: [T, G, T], first: 16, rest: 60 },
    hold: { tier: 1, n: 3, foes: [T, G, T], first: 14, rest: 55 }, core: { tier: 2, n: 4, foes: [T, G, T, O], first: 12, rest: 50 }, ribs: { tier: 3, n: 5, foes: [T, O, G, B, T], first: 8, rest: 36 }, plateau: { tier: 3, n: 4, foes: [T, S, G, O], first: 14, rest: 60 },
    sands: { tier: 2, n: 4, foes: [T, G, L, T], first: 20, rest: 70 },
  },
  high: 9,   // m: nobody on the sand is sent after somebody that far over it (each floor has its own: POSTS)
  cap: { low: 6, medium: 8, high: 10 },
  quests: [],
  secrets: [{ id: 'jakku-road', kind: 'meditate', at: [-20, 322] }, { id: 'jakku-ribs', kind: 'meditate', at: [-215, -302] }],
};
/* THE CREWS inside: which floor of hers, or `at` ground level in another wreck (`room`), where they keep to (x0, z0, x1, z1), who, how tough, and where they stand */
const on = (f, l) => l.map(([u, v]) => side(f, u, v)), box = (f, u0, v0, u1, v1) => [...side(f, u0, v0), ...side(f, u1, v1)];
export const POSTS = [
  { id: 'stores', floor: 'stores', in: box('stores', -19, -10, 19, 10), foes: [G, T], tier: 1, at: on('stores', [[14, 2], [2, -4]]) },
  { id: 'bunks', floor: 'bunks', in: box('bunks', -27, -12, 27, 12), foes: [T, G, T], tier: 1, at: on('bunks', [[-3, -9], [20, 5], [14.8, -9]]) },
  { id: 'cells', floor: 'cells', in: box('cells', -33, -13, 33, 13), foes: [T, B, T], tier: 2, at: on('cells', [[-16, -9], [16, -9], [24, 4]]) },
  { id: 'sick', floor: 'sick', in: box('sick', -38, -15, 38, 15), foes: [T, O, G, T], tier: 2, at: on('sick', [[-18, -10], [0, -10], [20, -9], [-20, 4]]) },
  { id: 'heart', floor: 'heart', in: box('heart', -41, -16, 41, 16), foes: [T, B, O, T], tier: 3, at: on('heart', [[14, 6], [-12, 8], [0, 12], [-22, 2]]) },
  { id: 'engines', floor: 'engines', in: box('engines', -46, -17, 46, 17), foes: [T, L, G], tier: 3, at: on('engines', [[16, 0], [30, 6], [-20, -4]]) },
  { id: 'hold', room: 'hold', in: [HOLD.x - 46, HOLD.z - 7.6, HOLD.x + 44, HOLD.z + 11], foes: [G, T, T], tier: 1, at: [[-206, 124], [-222, 118], [-186, 122]] },
  { id: 'core', room: 'core', in: [CORE.x - 22, CORE.z - 22, CORE.x + 22, CORE.z + 22], foes: [T, G, O], tier: 2, at: [[222, 48], [206, 46], [226, 62]] },
];
export const inRoom = (r, x, z, m = 0) => r === 'hold' ? Math.abs(x - HOLD.x) < HOLD.hx - 1 - m && z > HOLD.z - HOLD.hz + 5.4 + m && z < HOLD.z + HOLD.hz - 1 - m : Math.hypot(x - CORE.x, z - CORE.z) < CORE.hall - 1 - m && Math.hypot(x - CORE.x, z - CORE.z) > 4.4 + m;
export const POST = { see: 22, near: 52, drop: 90, rest: 130, fall: 4 };
export const TOWNSFOLK = 34;

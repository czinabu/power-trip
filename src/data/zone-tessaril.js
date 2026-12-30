// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TESSARIL, THE WELL: a prison you empty while its reports still say it is full. Where everything stands in it, as plain data:
// world/zones/tessaril-plan.js lays the ground out from this, tessaril-sets.js draws the well, the tower and the sea, game/tessaril.js has its
// people and the lifts, game/tessaril-lamp.js the light.
//
//   · THE WELL is a square pit cut down through the rock in four steps, LEVELS, with cells in the face of every step and black water at the
//     bottom. The sea outside is higher than the bottom of it.
//   · THE LAMP stands in the middle on a tower and turns all night. Open ground belongs to the lamp; the covered walks along the cells belong
//     to the guards. You are never safe from both in the same place, so you go from one to the other.
//   · Drawn from Nur, the Inquisitors' fortress moon: a black sea, a lit tower, and most of it below the water.
//
// x is east, z is south, metres. The hero lands in the south, up on the rim, and faces north into the well.

export const SIZE = 480;

/* THE STEPS: how high each floor is, and how far out from the middle the face at its outer side stands. Past the last is the RIM */
export const LEVELS = [0, 7, 14, 21, 28], EDGES = [42, 80, 122, 166], RIM = 28, SEA = 9, FACE = 1.2;
export const levelAt = (x, z) => { const u = Math.max(Math.abs(x), Math.abs(z)); let i = 0; while (i < 4 && u >= EDGES[i]) i++; return i; };

/* RAMPS cut back into the step above: [which face, side, how far along it]. They are never in line with each other */
export const RAMP = { w: 4, len: 24 };
export const RAMPS = [[3, 's', 0], [3, 'e', 74], [3, 'n', 28], [2, 'w', -34], [2, 'e', -20], [2, 's', 84], [1, 's', 36], [1, 'n', -34], [0, 'w', 14], [0, 'e', -14]];
/* a ramp's middle line: from its foot [x, z] on the lower floor to its head on the upper one */
export const SIDES = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };
export const sideAt = (s, u, t) => { const [ox, oz] = SIDES[s]; return ox ? [ox * u, t] : [t, oz * u]; };
export const rampLay = RAMPS.map(([i, s, t]) => ({ i, s, t, y0: LEVELS[i], y1: LEVELS[i + 1], foot: sideAt(s, EDGES[i], t), head: sideAt(s, EDGES[i] + RAMP.len, t) }));

/* THE FALLEN CORNER in the north-west: three winters ago the rim came down across the top two steps, and nobody has ever put it back */
export const SLIDE = { u0: 112, u1: 194, y0: 14, half: 24, soft: 11 };
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export const slideK = (x, z) => { if (x > 0 || z > 0) return 0; const u = Math.max(-x, -z); return u < SLIDE.u0 || u > SLIDE.u1 + 6 ? 0 : 1 - ease((Math.abs(x - z) - SLIDE.half) / SLIDE.soft); };

/* HOW HIGH THE GROUND IS at a point: what you walk on, what the well is drawn from and what the guards find their way over */
const rough = (x, z) => (Math.sin(x * 0.061 + 1.3) * Math.sin(z * 0.053 + 0.4) + Math.sin(x * 0.13 + z * 0.09) * 0.4) * 1.5;
export function landY(x, z){
  const u = Math.max(Math.abs(x), Math.abs(z)), i = levelAt(x, z); let y = LEVELS[i];
  if (i === 4){ const flat = Math.min(1, (u - EDGES[3] - 6) / 14); if (flat > 0) y += Math.max(-0.4, rough(x, z)) * flat * openRim(x, z); }
  for (const r of rampLay){ const [ox, oz] = SIDES[r.s], a = ox ? x * ox : z * oz, t = (ox ? z : x) - r.t; if (Math.abs(t) <= RAMP.w && a >= EDGES[r.i] && a <= EDGES[r.i] + RAMP.len) return r.y0 + (r.y1 - r.y0) * (a - EDGES[r.i]) / RAMP.len; }
  const k = slideK(x, z); if (k > 0){ const s = Math.max(0, Math.min(1, (u - SLIDE.u0) / (SLIDE.u1 - SLIDE.u0))); y += (SLIDE.y0 + (RIM - SLIDE.y0) * s + Math.sin(x * 0.33) * Math.sin(z * 0.29) * 0.7 * Math.min(1, s * 6) * Math.min(1, (1 - s) * 6) - y) * k; }
  return y;
}

/* PLACES ON THE RIM that were levelled to build on: [x, z, how far out it is flat] */
export const LEVELLED = [[-182, -182, 40], [0, 214, 34], [-112, 208, 46], [206, 26, 38], [28, -206, 52], [-206, -8, 34], [186, -186, 44], [200, 204, 24]];
const openRim = (x, z) => LEVELLED.reduce((k, [a, b, r]) => Math.min(k, ease((Math.hypot(x - a, z - b) - r) / 16)), 1);

/* THE TOWER in the middle, the gallery you can stand on, and where the light comes from */
export const TOWER = { r: 6.4, top: 5, h: 66, deck: 48, deckR: 9.4, base: 13 };
/* THE LAMP: how high it hangs, how wide it is (radians either side), how long once round takes, and how fast it swings when it is after somebody */
export const LAMP = { y: 56, half: 0.105, turn: 21, chase: 0.95, near: 27, far: 246, soft: 0.02 };
/* …and where nobody minds you being seen: visitors are allowed as far as the gate */
export const allowed = (x, z) => z > 191 && x < 58;

/* COVERED WALKS along the foot of a face, under the upper row of cells: [which face, side, from, to]. A roof, and a screen of panels on the side
   the lamp is, with a way through it every `every` metres */
export const WALK = { deep: 3.2, y: 3.6, t: 0.24, panel: 2.6, every: 9.5, gap: 2.6 };
export const WALKS = [
  [3, 's', -120, -14], [3, 's', 16, 58], [3, 's', 92, 150], [3, 'e', -150, -96], [3, 'e', -64, 14], [3, 'e', 88, 150], [3, 'n', 42, 150], [3, 'n', -92, 14], [3, 'w', -86, -48], [3, 'w', -18, 60], [3, 'w', 84, 150],
  [2, 's', -108, -52], [2, 's', -26, 40], [2, 'e', -108, -62], [2, 'e', -2, 66], [2, 'n', -40, 30], [2, 'n', 56, 108], [2, 'w', -16, 40], [2, 'w', 62, 108],
  [1, 's', -66, -14], [1, 's', 46, 68], [1, 'e', -60, 6], [1, 'e', 30, 68], [1, 'n', -8, 60], [1, 'w', -66, -20], [1, 'w', 4, 60],
];

/* THE CELLS SOMEBODY OPENS (data/tessaril-quests.js): [which face, side, how far along it, its number]. The last one is a schoolteacher's */
export const CELLS = [[3, 'e', -92, 1204], [3, 'e', -34, 1219], [3, 'e', 24, 1233], [2, 'e', -84, 718], [2, 'e', 2, 740], [2, 'e', 50, 752], [1, 's', -15, 40]];

/* CHAIN LIFTS up a face: [which face, side, how far along]; and the one that goes up the tower */
export const LIFTS = [[3, 'w', 72], [3, 'e', -80], [3, 's', 74], [2, 's', -40], [2, 'n', 43], [1, 'e', 18], [1, 'w', -8], [0, 's', 20], [0, 'n', -20]];
export const LIFT = { rate: 7.5, reach: 2.3 };
export const liftLay = [...LIFTS.map(([i, s, t]) => ({ i, s, t, foot: sideAt(s, EDGES[i] - 1.7, t), top: sideAt(s, EDGES[i] + FACE + 1.2, t), y0: LEVELS[i], y1: LEVELS[i + 1] })),
  { tower: true, foot: [0, 10.2], top: [0, 8.1], y0: 1, y1: TOWER.deck }];

/* the places: their middles */
export const DOCK = [0, 214], WAITING = [-112, 208], PUMPS = [206, 26], PENS = [28, -206], STONES = [-206, -8], DECK = [186, -186], HEAP = [200, 204], YARD = [0, 101];

/* THE WAITING: the families' shelters, [x, z, half width, half depth] */
export const SHELTERS = [[-86, 214, 3, 2.4], [-98, 222, 3.4, 2.4], [-112, 216, 2.6, 2.6], [-126, 223, 3.4, 2.4], [-138, 212, 3, 2.6], [-128, 199, 3, 2.4], [-106, 198, 2.6, 2.4], [-152, 222, 2.6, 2.4], [-150, 200, 3, 2.4], [-78, 225, 2.6, 2.2]];
/* THE NUMBERED STONES: rows of them, facing the sea */
export const GRAVES = { rows: 7, cols: 13, dx: 5.2, dz: 3.6 };

/* PEOPLE with something to say. `y`: how high up they stand, where it is not the ground. `voice`: you only ever hear them. `jedi`, `mando`, `trooper`: what they say to that hero first */
export const FOLK = [
  { id: 'parcel', who: 'THE WOMAN WITH THE PARCEL', at: [-70, 203], face: 1.9,
    say: ['Every tenth day. Socks, mostly, and a cake if there was sugar. They take it at the hatch and they give me a slip with his number on it.', 'He hid two children in a flour cellar. That is what he is in for. They found the children anyway. Then somebody came and let the children out, and nobody came for the ones who hid them.', 'Four years of slips. I have never once been told that he said thank you, and he would have. He was brought up to.'],
    jedi: 'I know what that is on your belt. Do not tell me. There are people here who would have to say so if they were asked.' },
  { id: 'boat', who: 'THE BOATMAN', at: [23, 206], face: -0.6,
    say: ['I bring them out on the tenth day and I take them home on the eleventh. I have never yet taken one more home than I brought.', 'Watch the light a while before you go down. It is twenty-one seconds round. People forget that a thing which never stops is also a thing which is mostly somewhere else.'],
    mando: 'You are not family and you have not got a parcel. So I have not seen you, and it has been a pleasure.' },
  { id: 'missing', who: 'THE MAN WHO IS NOT MISSING', at: [-153, -146], face: 0.9,
    say: ['Two years ago the rock came down and took the front off my cell. I walked out. I have been sat up here ever since waiting to be looked for.', 'Nobody has looked. I went back and read the sheet. It says I am in. It says I had soup.', 'They do not count us, you see. They count the lamps over the doors. If the lamp is lit, there is a man in there. I have thought about that more than is good for me.'],
    trooper: 'You are not one of theirs. You walk as if you still mind where you put your feet.' },
  { id: 'forty', who: 'THE VOICE IN CELL FORTY', at: [-15, 77.4], face: 0, voice: true,
    say: ['Is it raining? You can always tell, but it is nice to be told.', 'I had nine of them in my school the night the ships came. I put them out of a window one at a time and told them it was a game. All nine won it.', 'If you are the one who opened the children\'s side: we heard it. We all heard it. Two thousand people keeping quiet so that they would not send anybody to look.'],
    jedi: 'One of mine could move a cup without touching it. She was so pleased with herself. You would have been kind to her, I think.' },
  { id: 'cook', who: 'THE COOK', at: [139, -47], face: -1.2,
    say: ['Two thousand and eleven bowls out. Two thousand and eleven bowls back. If you want to know anything about this place, ask me about the bowls.', 'There are forty bowls that come back full. Same forty, every night. I scrape them and I sign that they were eaten. I am not going to be the one who tells them that they are short.'],
    trooper: 'I cooked for a barracks once. Same face, four hundred times, and every one of them wanted more salt. Sit. It is only soup.' },
  { id: 'roll', who: 'THE ROLL DROID', at: [58, 111], face: 2.6,
    say: ['Good evening. The roll is two thousand and eleven. Yesterday the roll was two thousand and eleven. I find that restful.', 'I am not able to report an absence. It would need a form, and the form is kept in the office of the Warden, and the Warden has not been in.', 'Please do not stand in the light. It upsets the total.'] },
  { id: 'keeper', who: 'THE LAMP KEEPER', at: [-7.6, 2.2], y: TOWER.deck, face: -1.3,
    say: ['Up here you are the one thing it never shines on. I have thought of putting a chair out.', 'I oil it, I wind it, and I keep it turning. In nineteen years nobody has asked me to point it at the sea. There are boats out there that could have done with it.'],
    mando: 'That is a long way to climb with all that on your back. I would offer you tea, but I am supposed to raise the alarm, and I cannot do both.' },
];
/* …and the ones who only wait, or walk round: the families up on the rim, and the prisoners at their hour in the yard */
export const FAMILIES = 26, MARCH = { n: 34, gap: 1.7, speed: 0.72, pts: [[-46, 91], [18, 91], [18, 106], [-46, 106]] };

/* PLACES WORTH FINDING: what F says there, and what it tells you */
export const SIGHTS = [
  { id: 'lamp', at: [4.6, -7], y: TOWER.deck, label: 'LOOK OUT', title: 'THE LAMP ROOM', line: 'All of it, from the inside of the light: four steps of doors, one white lamp to a door, and past the rim the sea going on in the dark. It would be beautiful if it were a town.',
    byHero: { jedi: 'You can feel every one of them. Nobody down there is asleep.', mando: 'One way in, one way out and nine hundred metres of open ground. Whoever drew this was good at it.', trooper: 'You find that you are counting the guards. You stop at sixty.' } },
  { id: 'cell', at: [-140, -124], label: 'LOOK INSIDE', title: 'THE CELL WITH NO FRONT', line: 'A bunk, a cup, a peg for a coat. The whole of the front wall is two floors down in pieces. The lamp over the door is still lit, so somebody is still in here.' },
  { id: 'chalk', at: [28, -226], label: 'READ THE FLOOR', title: 'FORTY-ONE STEPS', line: 'Chalk, a child\'s hand, one line for each step from the wall to the wall. They have hosed it down more than once. You can still read it when the lamp comes round.',
    byHero: { jedi: 'The last line is not a step. It is a door, drawn open.', trooper: 'You walk it. It is only nineteen, for you.' } },
  { id: 'stones', at: [-206, -8], label: 'READ A STONE', title: 'THE NUMBERED STONES', line: 'A number, and under it another number, which is the bunk. Somebody has been out here with a nail. On every one of them, very small, low down where it would not be seen from the path, there is a name.' },
  { id: 'sea', at: [201, 33], label: 'PUT A HAND ON THE PIPE', title: 'THE SEA PUMPS', line: 'It is shaking. Everything below the second step is under the level of the sea, and this is all that is keeping it dry. The pumps have a better roof than the cells do.' },
  { id: 'heap', at: [200, 199], label: 'TURN ONE OVER', title: 'WHERE THE PARCELS GO', line: 'Brown paper, string, a number. Four years of them, up to your chest, wet through and not one of them opened.',
    byHero: { mando: 'You pick one up, square off the corners, and put it back where it was dry.', trooper: 'Socks. It is nearly all socks.' } },
  { id: 'bowls', at: [151, -30], label: 'COUNT THE BOWLS', title: 'THE KITCHEN WALL', line: 'Two thousand and eleven pegs. Two thousand and eleven bowls. One of them has a flower scratched in the bottom, where you would only find it by finishing.' },
  { id: 'water', at: [-28, 27], label: 'LOOK DOWN', title: 'THE BLACK WATER', line: 'No sun has ever been in it. The lamp goes over the top and leaves nothing behind. It is the only place in the well the light does not come down to, and there is nobody here to need it.' },
];

/* WHO IS OUT THERE: the Purge, who guard the walks. Until they know about you a district sends nobody */
const T = 'blaster', G = 'grunt', S = 'sniper', O = 'officer', B = 'brute';
const calm = (tier, n, foes, rest = 32) => ({ tier, n, foes, first: 4, rest, calm: true });
export const TESSARIL_LIFE = {
  threat: {
    dock: { tier: 0 }, waiting: { tier: 0 }, water: calm(3, 4, [T, O, G, B], 28), deep: calm(3, 4, [T, O, G, T], 28), yard: calm(2, 4, [T, G, T, S]), upper: calm(2, 3, [T, G, T]),
    fallen: calm(1, 2, [T, G], 44), pens: calm(2, 3, [T, G, T]), landing: calm(3, 5, [T, O, G, B, T], 28), pumps: calm(2, 3, [T, G, S]), stones: calm(1, 2, [T, T], 44), rim: calm(1, 3, [T, G, T], 36),
  },
  cap: { low: 7, medium: 9, high: 11 },
  quests: [],
  secrets: [{ id: 'tess-stones', kind: 'meditate', at: [-228, 22] }, { id: 'tess-pens', kind: 'meditate', at: [72, -228] }],
};
/* THE ROUNDS they walk: along the covered walks, mostly, where the lamp does not go: [who, the two ends] */
const at = (i, s, a, b, off = 1.7) => [sideAt(s, EDGES[i] - off, a), sideAt(s, EDGES[i] - off, b)];
export const BEATS = [
  { foes: [T, G], path: at(3, 's', -108, -24) }, { foes: [T, T], path: at(3, 's', 22, 64) }, { foes: [G, T], path: at(3, 'e', -58, 8) }, { foes: [T, O, G], path: at(3, 'e', -144, -100) }, { foes: [T, T], path: at(3, 'e', 94, 144) },
  { foes: [T, G], path: at(3, 'n', 64, 144) }, { foes: [T, T], path: at(3, 'n', -80, 8) }, { foes: [G, T], path: at(3, 'w', -12, 54) }, { foes: [T, G], path: at(3, 'w', 90, 146) },
  { foes: [T, O, T], path: at(2, 's', -20, 34) }, { foes: [G, T], path: at(2, 's', -102, -56) }, { foes: [T, S], path: at(2, 'e', 4, 60) }, { foes: [T, G], path: at(2, 'e', -102, -66) }, { foes: [T, T], path: at(2, 'n', -34, 26) }, { foes: [G, T], path: at(2, 'w', -10, 36) }, { foes: [T, G], path: at(2, 'w', 66, 102) },
  { foes: [T, O, G], path: at(1, 's', -60, -18) }, { foes: [T, T], path: at(1, 'e', -54, 2) }, { foes: [G, B], path: at(1, 'n', -4, 54) }, { foes: [T, G], path: at(1, 'w', 8, 54) },
  { foes: [T, G, T], path: [[167, -196], [199, -185]] }, { foes: [T, B], path: [[182, -150], [182, -112]] }, { foes: [T, T], path: [[0, -198], [54, -198]] }, { foes: [T, G], path: [[172, 13], [198, 13]] }, { foes: [T, T], path: [[178, 120], [184, 176]] }, { foes: [G, T], path: [[-175, 30], [-173, -44]] },
];
/* what gives you away (game/kheldar-watch.js has every key). In this rain a man sees half as far as he would anywhere else, and he leaves the open ground to the lamp:
   `glare` is how fast the meter goes up while it is on you */
export const WATCH = { range: 15, fov: 0.9, seen: 0.5, run: 0.35, blade: 0.9, hands: 0.6, air: 0.2, loud: 1.7, near: 0.3, close: 3, drain: 0.16, glare: 1.75, call: 46, cool: 11, word: 5, hunt: 30, reach: 64, clear: 26, drop: 92, rest: 80, high: 6, cap: { low: 8, medium: 10, high: 12 } };

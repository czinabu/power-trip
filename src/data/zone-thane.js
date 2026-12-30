// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THANE, THE HIGH FOREST: a hunt. Where everything stands in it, as plain data: world/zones/thane-plan.js lays the ground out from this,
// thane-sets.js draws the great cedars and the rope roads, game/thane.js has its people and the ways up, game/kheldar-watch.js its trappers.
//
//   · TWO FLOORS. The ground belongs to the people who are hunting; the HIGH ROAD, some twenty metres up, belongs to the people they are
//     hunting for. The whole country can be crossed without touching the ground, and nobody on the ground looks up.
//   · Drawn from Kashyyyk: a people who live in the branches because of what walks about underneath, and an Empire that sees timber.
//
// x is east, z is south, metres. The hero lands in the south and faces north.

export const SIZE = 480;

/* THE HIGH ROAD'S TREES: [id, x, z, trunk's radius, how high its deck is, the deck's radius]. m is the Mother Cedar, with the village round her */
export const DECKS = [
  ['m', 0, -10, 9, 22, 21],
  ['v1', -40, 22, 4.4, 20, 9.4], ['v2', 40, 20, 4.4, 20.6, 9.4], ['v3', 34, -50, 4.4, 22.6, 9.4], ['v4', -34, -52, 4.4, 22.8, 9.4],
  ['s1', 26, 66, 4, 19, 8.6], ['s2', -22, 108, 4.4, 17.6, 9.6],
  ['w1', -84, 10, 4.2, 21.4, 8.8], ['w2', -128, 34, 4.4, 22.4, 9], ['w3', -164, 62, 4.6, 24, 10],
  ['nw1', -80, -76, 4.2, 24, 8.8], ['nw2', -116, -112, 4.6, 25, 10],
  ['n1', 20, -104, 4.2, 24.6, 8.8], ['n2', -14, -150, 4.8, 27, 10.4],
  ['e1', 86, -8, 4.2, 21.8, 8.8], ['e2', 132, -20, 4.4, 23, 9], ['e3', 176, -40, 4.6, 24.6, 10],
  ['ne1', 78, -86, 4.2, 24, 8.8], ['ne2', 122, -112, 4.6, 25, 10],
  ['se1', 66, 112, 4.2, 18.6, 8.8], ['se2', 108, 88, 4.4, 19.6, 10],
  ['sw1', -72, 86, 4.2, 18.6, 8.8], ['sw2', -112, 124, 4.6, 19, 10],
].map(([id, x, z, r, y, R]) => ({ id, x, z, r, y, R }));
export const DECK = Object.fromEntries(DECKS.map(d => [d.id, d]));

/* ROPE BRIDGES between them; they hang `sag` of their own length in the middle */
export const BRIDGE = { w: 1.35, sag: 0.05, step: 0.95 };
export const BRIDGES = [['s2', 's1'], ['s1', 'v2'], ['s1', 'v1'], ['v1', 'm'], ['v2', 'm'], ['v3', 'm'], ['v4', 'm'], ['v1', 'w1'], ['w1', 'w2'], ['w2', 'w3'], ['v4', 'nw1'], ['nw1', 'nw2'],
  ['v3', 'n1'], ['n1', 'n2'], ['v2', 'e1'], ['e1', 'e2'], ['e2', 'e3'], ['v3', 'ne1'], ['ne1', 'ne2'], ['s2', 'sw1'], ['sw1', 'sw2'], ['s1', 'se1'], ['se1', 'se2']];
/* LONG ROPES between trees too far apart for a bridge: you hang from a hook and go. Either way, but quicker downhill */
export const ROPES = [['w3', 'sw2'], ['e3', 'se2'], ['nw2', 'w2'], ['ne2', 'e3'], ['n2', 'ne2'], ['nw2', 'n2'], ['v1', 'sw1']];
export const ROPE = { over: 3.3, sag: 0.035, speed: 19, slow: 13, accel: 15, reach: 2.4 };
/* STAIRS that wind up round a trunk, [tree, which way round they start (radians, 0 is south), +1 or -1 the way they turn], and HOISTS: a rope with a weight on the other end */
export const STAIRS = [['s2', 0.6, 1], ['m', 3.23, 1], ['w3', 3.6, 1], ['e3', -2.0, 1], ['n2', 2.2, 1]];
export const HOISTS = [['v1', -1.2], ['v2', 0.9], ['nw2', 2.7], ['ne2', -2.4], ['sw2', 1.0], ['se2', 1.2], ['n1', 2.6], ['e1', 0.4], ['w1', 3.0]];
export const HOIST = { time: 1.5, reach: 2.3 };

/* HUTS up there: [tree, which way round, how far out from the trunk, its radius] */
export const HUTS = [['m', 1.5, 15.4, 2.6], ['m', 1.94, 15.6, 2.9], ['m', 3.05, 15.8, 3.1], ['m', 4.55, 15.4, 2.6], ['m', 5.95, 15.6, 2.8], ['v1', 3.9, 6.9, 1.9], ['v2', 3.7, 6.9, 1.9], ['v3', 1.2, 6.9, 1.9], ['v4', 0.2, 6.9, 1.9], ['s1', 1.7, 6.3, 1.7], ['w2', 0.4, 6.6, 1.8], ['e2', 0.4, 6.6, 1.8], ['nw1', 2.2, 6.4, 1.8]];

/* ROADS on the ground: [corners, half width]. Nothing grows on them */
export const ROADS = [
  [[[0, 214], [0, 146], [4, 122], [2, 84], [0, 44]], 3.6],
  [[[0, 44], [18, 26], [28, -10], [12, -48], [0, -74], [0, -122], [16, -170]], 3.2],
  [[[0, 44], [-60, 46], [-110, 16], [-146, -6], [-158, -16], [-178, -16]], 2.8],
  [[[0, 44], [40, 44], [74, 28], [112, 14], [160, 4], [194, 2]], 2.8],
  [[[0, -74], [-56, -88], [-96, -138], [-142, -152]], 2.6],
  [[[12, -48], [28, -69], [60, -68], [106, -70], [142, -112], [146, -154]], 2.6],
  [[[4, 122], [40, 132], [92, 124], [136, 148]], 2.6],
  [[[4, 122], [-48, 134], [-88, 146], [-138, 164]], 2.6],
];
/* WATER: the pool under the fall, and the stream out of it. It is never deeper than your ankles */
export const POOL = { x: 206, z: -6, a: 19, b: 20 };
export const STREAM = { w: 3.4, pts: [[204, 12], [202, 30], [194, 46], [186, 62], [184, 80], [178, 98], [166, 112], [154, 128], [150, 146], [156, 166], [160, 184], [154, 204], [150, 224], [150, 240]] };
/* THE CLIFF in the east and the fall that comes over it: the rock's face, how high, and the dry place behind the water */
export const FALL = { x: 226, z: -8, w: 13, h: 62, z0: -96, z1: 78, cave: { hz: 5.4, depth: 11, h: 8 } };

/* CLEARINGS nothing grows tall in: [x, z, radius] */
export const OPEN = [[0, 212, 24], [-184, -14, 33], [-166, -166, 36], [164, -166, 34], [168, 164, 38], [206, -6, 26]];
/* THE CUTTING in the north: every tree in it felled in nine days, and the machine that did it */
export const CUT = { x0: -112, x1: 116, z0: -240, z1: -172, feller: [52, -206] };
/* THE HOLLOW GIANT: a cedar that came down before there were roads. The way in goes through her */
export const HOLLOW = { x: 0, z: 168, r: 6.6, in: 4.9, len: 36 };
/* THE OLD HOLDFAST, THE FARM AND THE TRAPPERS' CAMP: their middles */
export const FORT = [-186, -16], FARM = [-168, -168], CAMP = [166, -168], GLADE = [168, 164], ROOTS = [-172, 168];

/* PEOPLE with something to say; four of them have something to ask as well (data/thane-quests.js). `y`: how high up they stand. `jedi`, `mando`, `trooper`: what they say to that hero first */
export const FOLK = [
  { id: 'warden', who: 'THE ROAD WARDEN', at: [-9.5, 124], face: 0.5,
    say: ['Up is safe. Down is quick. That is all there is to know about Thane, and most people learn it the wrong way round.', 'The trappers are paid by the skin, and nobody told them whose. They look at tracks all day long. I have never once seen one of them look up.'],
    jedi: 'You walk quietly. Good. The stair is behind me. If you have a lamp that hums, keep it off until you are over their heads.' },
  { id: 'rope', who: 'THE ROPEMAKER', at: [-6.3, -26.9], y: 22, face: 3.5,
    say: ['Every rope up here gets cut down and made again once a year, by hand, by whoever is going to walk on it. You would be surprised how carefully people work.', 'My grandmother tied the first knot of that long one. It has been a new rope sixty times since, and it is still her knot.'],
    mando: 'That is a good harness. Whoever stitched it meant for you to live. Mine are the same, only longer.' },
  { id: 'elder', who: 'THE WOMAN WHO COUNTS', at: [6.2, 6.9], y: 22, face: 0.35,
    say: ['Two hundred and twelve of us came up the night they landed. I count them every evening. It is two hundred and nine now.', 'They think we are the hunt. We are not. They want the big ones, the old ones, for somebody with a wall to hang them on. We are only in the way.'],
    trooper: 'I have seen that face on a great many men, and every one of them carried my mother\'s shopping. Sit down. You are thin.' },
  { id: 'boy', who: 'THE BOY ON THE RAIL', at: [-17.6, -5.6], y: 22, face: -1.3,
    say: ['I am not allowed on the long ropes. I have been on all of the long ropes.', 'If you hang on the one from the west tree and lift your feet you go right over their heads. They never know. I dropped a cone on one once.'] },
  { id: 'look', who: 'THE LOOKOUT', at: [-7.4, -156], y: 27, face: 2.9,
    say: ['Nine days. That is how long it took. I sat here and watched it, because somebody ought to have.', 'They do not even want the wood. It is a road for the machine, and the machine is for making roads.'] },
  { id: 'smith', who: 'A MAN WHO USED TO TRAP', at: [115.4, -106.4], y: 25, face: 2.2,
    say: ['I set those for eleven years. A cage has one pin. You do not need a key and you do not need to be strong. You only need to be on the right side of it when it opens.', 'A hound in a cage knows exactly who put it there. They all do. That is why we never turned our backs.'] },
];
/* …and the ones who only live there: [tree, how many] */
export const VILLAGE = [['m', 16], ['v1', 3], ['v2', 3], ['v3', 2], ['v4', 2], ['s1', 1], ['w1', 1], ['e1', 1]];

/* PLACES WORTH FINDING: what F says there, and what it tells you. `y`: how high up. `byHero`: the one line that is this hero's own */
export const SIGHTS = [
  { id: 'mother', at: [0, 0.4], y: 22, label: 'LAY A HAND ON HER', title: 'THE MOTHER CEDAR', line: 'Nobody has ever cut a mark in her. They lean a hand on her as they go past, that is all, and there is a smooth place at the height of a hand. There is a lower one for the children.',
    byHero: { jedi: 'She is awake, in the slow way that trees are. She has known you were coming since you landed.', mando: 'A clan could do worse than this for a wall.', trooper: 'You salute. You could not say why.' } },
  { id: 'fort', at: [-186, -8], label: 'LOOK AT THE WALLS', title: 'THE OLD HOLDFAST', line: 'Somebody held this place alone against a whole company, and not very long ago. The forest has already made a start on the walls.',
    byHero: { mando: 'You know who. You do not say it out loud, but you do put a stone back.' } },
  { id: 'farm', at: [-168, -158.5], label: 'TRY THE DOOR', title: 'THE HILL FARM', line: 'On the latch. Two cups on the table, one chair pushed back. They went up into the trees in a hurry, and somebody took the time to bank the fire first.',
    byHero: { jedi: 'There is a tune in your head as you step up onto the porch. You could not say where you learned it.' } },
  { id: 'fall', at: [233, -8], label: 'LOOK AT THE WALL', title: 'BEHIND THE FALL', line: 'Dry, and loud. Every beast in the forest is drawn on the back wall, in order of size, by a great many different hands. People are down at the small end.' },
  { id: 'stump', at: [-30, -203], label: 'COUNT THE RINGS', title: 'THE WIDEST STUMP', line: 'You stop at four thousand, with a good way still to go. The cut is nine days old.',
    byHero: { trooper: 'You have seen cities taken with less.' } },
  { id: 'roots', at: [-176, 176], label: 'TOUCH THE LIGHT', title: 'THE DARK ROOTS', line: 'It is only a fungus, and it is warm. It was lit before anybody had a word for a lamp, and it has never once been out.' },
  { id: 'salt', at: [172, 158], label: 'LOOK AT THE STONE', title: 'THE SALT STONE', line: 'Worn into a bowl by tongues. Everything in the forest comes here, and nothing hunts anything else within sight of it. The trappers have not worked that out yet.' },
  { id: 'nest', at: [181, -46], y: 24.6, label: 'LOOK OUT', title: 'THE LAST TREE EAST', line: 'From here you can see the whole of it: the cliff, the water, the roof of the forest going on for ever, and one straight brown line where it does not.' },
];

/* WHO IS OUT THERE. The trappers walk their rounds and see nothing above them (game/kheldar-watch.js); until they know about you a district sends nobody */
const T = 'blaster', G = 'grunt', S = 'sniper', O = 'officer', B = 'brute';
export const THANE_LIFE = {
  threat: {
    landing: { tier: 0 }, village: { tier: 1, n: 3, foes: [T, G, T], first: 5, rest: 32, calm: true },
    fort: { tier: 2, n: 3, foes: [T, G, S], first: 5, rest: 32, calm: true }, farm: { tier: 2, n: 3, foes: [T, G, T], first: 5, rest: 32, calm: true },
    cutting: { tier: 3, n: 5, foes: [T, O, G, B, T], first: 4, rest: 26, calm: true }, camp: { tier: 3, n: 5, foes: [T, O, G, S, G], first: 4, rest: 26, calm: true },
    fall: { tier: 2, n: 3, foes: [T, S, G], first: 5, rest: 32, calm: true }, glade: { tier: 1, n: 3, foes: [T, G, T], first: 6, rest: 36, calm: true },
    roots: { tier: 2, n: 3, foes: [G, T, G], first: 6, rest: 36, calm: true }, forest: { tier: 1, n: 3, foes: [T, G, T], first: 5, rest: 32, calm: true },
  },
  cap: { low: 7, medium: 9, high: 11 },
  quests: [],
  secrets: [{ id: 'thane-fall', kind: 'meditate', at: [190, -30] }, { id: 'thane-roots', kind: 'meditate', at: [-198, 146] }],
};
/* THE ROUNDS they walk: [who, the two ends] */
export const BEATS = [
  { foes: [T, G], path: [[2.4, 92], [0, 46]] }, { foes: [T, T], path: [[42, 43], [72, 29]] }, { foes: [G, T], path: [[-24, 45], [-60, 46]] }, { foes: [T, G, T], path: [[4, -66], [0, -118]] },
  { foes: [T, T], path: [[-72, 38], [-108, 17]] }, { foes: [T, O, G], path: [[-152, -16], [-180, -16]] }, { foes: [T, G], path: [[-60, -93], [-94, -135]] }, { foes: [G, T], path: [[-142, -150], [-172, -150]] },
  { foes: [T, T], path: [[78, 29], [112, 14]] }, { foes: [T, S], path: [[150, 7], [190, 14]] }, { foes: [T, G], path: [[62, -68], [104, -70]] }, { foes: [T, O, T], path: [[142, -152], [176, -152]] }, { foes: [G, B], path: [[154, -186], [184, -178]] },
  { foes: [T, G], path: [[48, 131], [90, 124]] }, { foes: [T, T], path: [[140, 150], [168, 176]] }, { foes: [G, T], path: [[-52, 135], [-88, 146]] }, { foes: [T, G], path: [[-138, 164], [-172, 152]] },
  { foes: [T, O, T], path: [[-60, -196], [-12, -188]] }, { foes: [T, B], path: [[24, -186], [78, -188]] }, { foes: [T, T], path: [[84, -222], [30, -228]] },
  { foes: [T, G, T], path: [[20.6, 17], [28, -10], [14.4, -42]] },   // (right under the village: two bridges cross it)
];
/* what gives you away (game/kheldar-watch.js has every key). A stranger on the ground is what they are here for, so only being SEEN is enough;
   `high`: m over their heads at which nobody sees you, whatever you do quietly */
export const WATCH = { range: 21, fov: 0.95, seen: 0.42, run: 0.5, blade: 0.9, hands: 0.6, air: 0.2, loud: 1.7, near: 0.3, close: 3, drain: 0.2, call: 30, cool: 12, word: 5, hunt: 32, reach: 66, clear: 28, drop: 96, rest: 80, high: 9, cap: { low: 8, medium: 10, high: 12 } };

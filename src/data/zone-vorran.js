// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VORRAN, THE SHIPYARD: the front half of a cruiser, hung in its slip with its open end over the road, and a yard that never stops moving
// round it. Where everything stands, where each lift is at any moment, and what everybody says, as plain data: world/zones/vorran-kit.js
// makes what you walk on out of this, vorran-sets.js draws the ship, the gantries and the cranes, game/vorran.js has the people, the lifts
// and the wardens on her decks.
//
//   · THE LIFTS. Three cranes carry hull plates up to her and a winch goes up through her belly, all day, whether anybody is on them or
//     not. Step on one and it takes you. Where a lift is hangs on the clock alone (liftAt), so in a party everybody sees the same one.
//   · THE NOISE. Nobody here can hear anything. Wardens on one deck have no idea what is happening on the next.
//   · Drawn from Bracca, where the Empire has the ships of the last war cut up; here the plates go straight into the next one.
//
// x is east, z is south, metres. The hero lands in the south and faces north, with her open end in front of them.

export const SIZE = 480;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

/* ---------------- HER: five floors, one over another ---------------- */
/* how much of her full width she has at z: all of it aft, a point at the bow */
export const taper = (z) => z > -60 ? 1 : Math.max(0.04, 1 - Math.pow(clamp((-60 - z) / 134, 0, 1), 2.2) * 0.96);
/* DECKS: how high, half as wide, from z0 (north) to z1 (the open end: every deck sticks out past the one over it), and what is cut in it */
const WELL = [-8, -26, 8, -8];
export const DECKS = [
  { id: 'a', y: 27, w: 20, z0: -84, z1: 48, holes: [[-7, -56, 7, -42]] },
  { id: 'b', y: 37, w: 38, z0: -104, z1: 41, holes: [[-14.8, 5, -10.2, 16], WELL] },
  { id: 'c', y: 47, w: 36, z0: -104, z1: 34, holes: [[21.7, -1, 26.3, 10], WELL] },
  { id: 't', y: 57, w: 24, z0: -188, z1: 27, holes: [[-19.3, -15, -14.7, -4]] },
];
export const DECK = Object.fromEntries(DECKS.map(d => [d.id, d]));
/* WHERE SHE WOULD BREAK, if she did: just behind the well. `at`: 'whole', 'going' (down the slip, by herself) or 'gone' (standing in the sea): game/vorran-launch.js */
export const CUT = -40, HER = { at: 'whole' };
export const FULL = 4, THICK = 0.6;   // north of FULL she has her plates on, south of it there is nothing but ribs
/* is (x, z) on that deck, at least m from its edges and from anything cut in it? */
export const onDeck = (d, x, z, m = 0) => z > d.z0 + m && z < d.z1 - m && Math.abs(x) < d.w * taper(z) - m && !d.holes.some(([x0, z0, x1, z1]) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m);
/* WALLS across her, with their doors: [deck, z, the doors' middles, half a door] */
export const BULKHEADS = [['a', -34, [0], 5], ['b', -40, [-20, 20], 3.4], ['c', -40, [0], 4], ['b', -74, [0], 4], ['c', -74, [-14, 14], 2.6]];
/* THE HOUSE on her back, and the bridge on top of it */
export const HOUSE = { x: 11, z0: -126, z1: -100, y: 67 }, BRIDGE = { x: 10, z0: -124, z1: -108, y: 67, h: 4.8, door: 1.7 };
/* STAIRS, all of them going up to the north or the south in one straight flight: [x, half width, foot z, head z, foot y, head y] */
export const TOWER = { x0: -50, x1: -44, z0: 6, z1: 28 };
export const STAIRS = [
  [-12.5, 2.1, 20, 5, 27, 37], [24, 2.1, 14, -1, 37, 47], [-17, 2.1, 0, -15, 47, 57], [-13.2, 2.1, -89, -104, 57, 67],
  // the staging up her west side
  [-48.6, 1.4, 24, 10.5, 0, 9], [-45.4, 1.4, 10.5, 24, 9, 18], [-48.6, 1.4, 24, 10.5, 18, 27], [-45.4, 1.4, 10.5, 24, 27, 37],
  // up onto what is left of the old one
  [150, 2.4, 178, 162, 0, 11],
].map(([x, w, za, zb, ya, yb]) => ({ x, w, za, zb, ya, yb }));
/* flat places on their own: [x0, z0, x1, z1, how high]: the staging's landings and gangways, the crane driver's, the old ship's back */
export const FLATS = [
  [-50, 6, -44, 10.6, 9], [-50, 23.9, -44, 28, 18], [-50, 6, -44, 10.6, 27], [-50, 23.9, -44, 28, 37], [-44.1, 6.6, -19.9, 9.8, 27], [-44.1, 24.4, -37.9, 27.6, 37],
  [9, -59, 23, -50, 92], [-15.4, -108.4, -10.9, -103.9, 67],
].map(([x0, z0, x1, z1, y]) => ({ x0, z0, x1, z1, y }));

/* ---------------- WHAT HOLDS HER ---------------- */
export const GANTRY = { x: 64, y: 96, h: 5, leg: 2.6, at: [56, -4, -60, -116, -172] };
/* CRANES: where the mast stands, how far out the load hangs, the way round it is picked up and set down (0 is south), and how high */
const rad = Math.PI / 180;
export const JIB = 108;
export const CRANES = [
  { id: 'east', x: 58, z: 74, r: 50.2, a0: 20 * rad, a1: -134.2 * rad, y: 37.45, off: 0, to: 'THE GUN DECK' },
  { id: 'west', x: -62, z: 64, r: 52.8, a0: -20 * rad, a1: 127.3 * rad, y: 47.45, off: 13, to: 'THE CREW DECK' },
  { id: 'north', x: 66, z: -88, r: 49.5, a0: 90 * rad, a1: -76 * rad, y: 57.45, off: 22, to: 'HER BACK' },
];
export const WINCH = { id: 'belly', x: 0, z: -49, hx: 6.7, hz: 6.7, y: 27.02, off: 7 };
export const LIFT = { down: 5, up: 13, set: 5, back: 11, hx: 3.6, hz: 2.6, t: 0.3, floor: 0.38, winch: [6, 9, 6, 9] };
export const CLOCK = { t: 0 };   // (the yard's: game/vorran.js runs it, and a guest is given the host's)
/* where a lift is at t: { x, y (its top), z, k (0 on the ground … 1 set down), left (s until it moves; 0 while it does), up } */
export function liftAt(c, t, out = {}){
  const w = c === WINCH, [dn, up, st, bk] = w ? LIFT.winch : [LIFT.down, LIFT.up, LIFT.set, LIFT.back], T = dn + up + st + bk; let u = ((t + c.off) % T + T) % T, k = 0, left = 0;
  if (c.stop != null && t >= c.stop){ u = 0; left = 99; } else if (u < dn) left = dn - u; else if ((u -= dn) < up) k = u / up; else if ((u -= up) < st){ k = 1; left = st - u; } else k = 1 - (u - st) / bk;
  out.k = k; out.left = left; out.up = k > 0; out.y = LIFT.floor + (c.y - LIFT.floor) * ease(w ? k : k / 0.66);
  if (w){ out.x = c.x; out.z = c.z; out.a = 0; } else { const a = out.a = c.a0 + (c.a1 - c.a0) * ease((k - 0.08) / 0.92); out.x = c.x + Math.sin(a) * c.r; out.z = c.z + Math.cos(a) * c.r; }
  return out;
}
export const pickOf = (c) => c === WINCH ? [c.x, c.z] : [c.x + Math.sin(c.a0) * c.r, c.z + Math.cos(c.a0) * c.r];
export const LIFTS = [...CRANES, WINCH];
/* when the load that is up now is next on the ground; `stop` on a lift: from then on it stays there */
export const downAt = (c, t) => { const T = c === WINCH ? LIFT.winch.reduce((a, b) => a + b) : LIFT.down + LIFT.up + LIFT.set + LIFT.back; return t + T - ((t + c.off) % T + T) % T; };
/* CAGES, for anybody in a hurry: [foot x, foot z, foot y, top x, top z, top y, what it says going up] */
export const CAGES = [[43, 21, 0, 35, 21, 37, 'THE GUN DECK'], [43, -70, 0, 21, -70, 57, 'HER BACK'], [16, -47.4, 57, 16, -52, 92, 'THE CRANE DRIVER']].map(([fx, fz, y0, tx, tz, y1, to]) => ({ foot: [fx, fz], top: [tx, tz], y0, y1, to }));
/* …with her front gone, the one to her back goes nowhere, and the crane driver's comes all the way down to the ground */
const LONG = { foot: [16, -47.4], top: CAGES[2].top, y0: 0, y1: CAGES[2].y1, to: CAGES[2].to };
export const cages = () => HER.at === 'whole' ? CAGES : [CAGES[0], LONG];

/* ---------------- ROUND HER ---------------- */
/* THE OLD ONE: a Republic cruiser of the last war, down to a third of herself */
export const OLD = { x: 150, z: 131, hx: 14, hz: 31, y: 11 };
export const ROADS = [
  [[[0, 214], [0, 150], [0, 90], [0, 40], [0, -40], [0, -120], [0, -205]], 5],
  [[[0, 150], [-60, 146], [-120, 150], [-190, 156]], 3.6], [[[0, 150], [60, 148], [96, 128], [112, 90], [112, 20]], 3.6],
  [[[112, 20], [112, -60], [116, -140], [150, -196]], 3.6], [[[-62, 130], [-86, 80], [-90, 0], [-90, -80], [-110, -150]], 3.6], [[[-90, -40], [-40, -40], [40, -40], [112, -40]], 3.6],
];
export const BELL = [-150, 176], FORGE = [168, -44], BLOCK = [-160, -166], CANTEEN = [-150, 196];

/* PEOPLE with something to say. `y`: how high up they stand. `jedi`, `mando`, `trooper`, `six`: what they say to that hero first */
export const FOLK = [
  { id: 'tally', who: 'THE TALLY CLERK', at: [7.4, 112], face: 0.3,
    say: ['Plates in, plates out. That is the job. The ones coming in are from ships I used to wave at.', 'If you want to get up there, do not walk. Stand on something that is already going.'],
    trooper: 'I know that walk. You worked the night shift down here once, under a number. You are still owed eleven days\' pay. I kept the slip.' },
  { id: 'rider', who: 'THE PLATE RIDER', at: [-73.4, 121], face: 0.8,
    say: ['Wait for it to touch the ground, step on, stand in the middle. The wardens say it is forbidden. The wardens take the stairs.', 'The trick is getting off. She stops for five seconds up there, and then she is coming back down whether you have decided or not.'],
    mando: 'You have a jetpack. I hope you are ashamed of yourself.' },
  { id: 'brack', who: 'THE FOREWOMAN', at: [-9, 62], face: 0.2,
    say: ['Four hundred of us, eleven months, and that is half of her. The back half goes on in the spring. Everybody here can do that sum, and nobody likes the answer.', 'You cannot hear a thing in here. I have been shouting for thirty years. Use it. Whatever happens on one deck, the next deck finds out at supper.'],
    jedi: 'I had one of yours in here once, years ago, before all this. Asked every one of us what we were building it for. Nobody has asked since.' },
  { id: 'cutter', who: 'THE CUTTER', at: [121, 128], face: -1.2,
    say: ['Three years I served on her. Gunnery. Now I cut her into squares, two metres by three, and I send them over there.', 'I start every one with my hand flat on it. You would, too.'],
    trooper: 'You were carried in one of these, I should think. Do not look at the third deck. I have not started on the bunks.' },
  { id: 'cook', who: 'THE COOK', at: [-147, 189.6], face: 0.2,
    say: ['It was an engine. Best kitchen I ever had. Nothing gets cold in there.', 'The new ones come in off the transports and they do not eat for two days. On the third day they eat for six.'],
    six: 'Sit. You have the look of somebody who eats standing up. Nobody will take it from you here.' },
  { id: 'rivet', who: 'THE RIVETER', at: [-30, 26], y: 47, face: -0.4,
    say: ['Mind the edge. Mind all the edges. There are a great many of them.', 'Look at the plates as you go by. We are supposed to paint the names out. We do paint them out. Some days we use a very thin paint.'] },
  { id: 'driver', who: 'THE CRANE DRIVER', at: [20.6, -57], y: 92, face: 0.9,
    say: ['From up here it looks like something a child is making. That is the best thing about up here.', 'I do not stop them. I could not if I wanted. They go round, I sit, and on the hour somebody shouts a number at me.'] },
  { id: 'block', who: 'A MAN WITH A BUCKET', at: [-131, -140], face: 0.9,
    say: ['I paint the numbers on the doors. They change the numbers so that nobody will know which door is which. Then they ask me.', 'That long one at the back they never had me paint. They said it did not need a number.'],
    trooper: 'You have gone a bad colour. You do not have to go round the back. I would not, if I had been in there.' },
];

/* PLACES WORTH FINDING: what F says there, and what it tells you. `y`: how high up. `byHero`: the one line that is this hero's own */
export const SIGHTS = [
  { id: 'plate', at: [33.6, -22], y: 37, label: 'LOOK AT THE PLATE', title: 'A NAME UNDER THE PAINT', line: 'Grey over red, and under the red, letters as tall as you are. HER HONOUR THE. The rest of it is on some other plate. She is being built out of the ships that fought the last war, and she does not know it.',
    byHero: { trooper: 'You can finish the name. You came down a ramp out of her once, with forty others.' } },
  { id: 'bunks', at: [-24, -84], y: 47, label: 'READ THE TAGS', title: 'BEDS FOR SIX THOUSAND', line: 'Made up already, every one, the blanket folded to a line. There is a tag on each with a number and a birthday. The birthdays are the part you keep looking at.',
    byHero: { six: 'You were not that old when they gave you a bed like this.', mando: 'Your own first bunk had a name on it. That is the whole difference.' } },
  { id: 'chair', at: [0, -117.4], y: 67, label: 'SIT DOWN', title: 'THE CAPTAIN\'S CHAIR', line: 'Still in its wrapping. From here you can see the bow, and past the bow, the sea with the old ships standing in it.',
    byHero: { jedi: 'You get up again quite quickly.', trooper: 'You have stood behind a good many of these. It is not even comfortable.' } },
  { id: 'cab', at: [13, -57.4], y: 92, label: 'LOOK DOWN', title: 'THE TOP OF THE YARD', line: 'The whole of her, end to end, with the daylight coming through. A house for giants that somebody has forgotten to put a front on.' },
  { id: 'old', at: [150, 113.6], y: 11, label: 'WIPE THE GLASS', title: 'WHAT IS LEFT OF THE LAST ONE', line: 'The bridge of a Republic cruiser. Somebody has swept it. Somebody has gone on sweeping it, every week, while the rest of her was being taken away.',
    byHero: { jedi: 'There is a general\'s mark scratched under the rail, where only a general would have put a hand. You knew the general.' } },
  { id: 'kill', at: [-196, -190], label: 'TRY THE DOOR', title: 'THE LONG BUILDING WITH NO NUMBER', line: 'Bolted, from the outside. Through the slit there is a street, with doors, and windows, and nobody has ever lived in it.',
    byHero: { trooper: 'You know how many steps it is from this door to the first corner. You wish that you did not.' } },
  { id: 'bell', at: [-153.6, 171.4], label: 'PUT YOUR HAND ON IT', title: 'THE ENGINE THAT BECAME A KITCHEN', line: 'Everybody who has ever eaten here has scratched a name on the inside. It goes all the way up. They must have used a crane.' },
];

/* WHO IS OUT THERE. The noise means nobody comes running: each part of the yard has its own, and each deck of her has its own (POSTS) */
const T = 'blaster', G = 'grunt', S = 'sniper', O = 'officer', B = 'brute';
export const VORRAN_LIFE = {
  threat: {
    landing: { tier: 0 }, row: { tier: 0 }, slip: { tier: 1, n: 3, foes: [T, G, T], first: 14, rest: 60 }, plates: { tier: 1, n: 3, foes: [T, G, T], first: 12, rest: 46 },
    breaking: { tier: 2, n: 4, foes: [T, G, T, O], first: 10, rest: 40 }, forge: { tier: 2, n: 4, foes: [T, B, G, T], first: 8, rest: 38 }, block: { tier: 3, n: 5, foes: [T, O, G, S, G], first: 6, rest: 32 }, quay: { tier: 3, n: 4, foes: [T, S, G, O], first: 8, rest: 36 },
  },
  high: 14,   // m: nobody on the ground is sent after somebody that far over it (each deck has its own: POSTS)
  cap: { low: 6, medium: 8, high: 10 },
  quests: [],
  secrets: [{ id: 'vorran-bow', kind: 'meditate', at: [0, -214] }, { id: 'vorran-old', kind: 'meditate', at: [196, 190] }],
};
/* THE WARDENS on her decks: which deck, where they keep to (x0, z0, x1, z1), who, how tough, and which way they walk */
export const POSTS = [
  { id: 'belly', deck: 'a', in: [-19, -82, 19, -36], foes: [T, G, T], tier: 1, at: [[-10, -62], [11, -64], [0, -74]] },
  { id: 'guns', deck: 'b', in: [-37, -38, 37, 20], foes: [T, T, G], tier: 2, at: [[-26, -20], [27, -16], [0, -33]] },
  { id: 'magazine', deck: 'b', in: [-37, -102, 37, -42], foes: [T, B, O], tier: 2, at: [[-22, -60], [18, -88], [0, -54]] },
  { id: 'crew', deck: 'c', in: [-31, -72, 31, -28], foes: [T, G, O], tier: 2, at: [[-20, -56], [18, -52], [2, -64]] },
  { id: 'back', deck: 't', in: [-22, -98, 22, -22], foes: [T, S, B, T], tier: 3, at: [[-12, -44], [4, -92], [10, -84], [-9, -70]] },
];
export const POST = { see: 24, near: 74, drop: 120, rest: 110, fall: 4 };
export const YARDMEN = 46;

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RED CANYONS OF KESH AS OPEN COUNTRY (data/zones.js ZONES.kesh): where everything stands, in metres, north −z. One long canyon runs
// from the landing in the south to the sea in the north, with a wide bowl in the middle of it where the Marshal's garrison is camped, and
// six others leave it and come back. The rock is everything that isn't floor: world/zones/kesh-walls.js raises it from the lines below.
// Drawn from Star Wars' Kesh, a Wild Space world that never joined the Republic; its clone garrisons left to rot, as Barton IV's was in The
// Bad Batch; and real canyon country: Wadi Rum, the slots of Antelope Canyon, the cliff houses of Mesa Verde.

export const SIZE = 480;

/* THE FLOOR: every canyon as a line of [x, z, half its width there] */
export const CUTS = {
  south:  [[4, 212, 16], [0, 178, 14], [-14, 140, 12], [4, 100, 13], [0, 62, 21]],
  north:  [[4, -56, 24], [16, -92, 15], [2, -126, 16], [10, -166, 28]],
  shore:  [[-150, -212, 30], [-60, -210, 36], [30, -206, 42], [150, -212, 32]],
  trail:  [[-80, 12, 13], [-122, 30, 10], [-158, 62, 11], [-186, 108, 14], [-184, 146, 21]],
  slot:   [[-12, 136, 4.4], [-44, 150, 3.4], [-70, 128, 3.2], [-98, 140, 3], [-128, 114, 3.4], [-160, 120, 3.4], [-184, 116, 6]],
  houses: [[82, -8, 14], [124, -22, 11], [158, -14, 22], [180, -10, 23]],
  well:   [[2, 98, 8], [44, 112, 7], [84, 104, 8], [122, 118, 15], [148, 126, 26]],
  stair:  [[152, 112, 8], [178, 78, 6], [168, 42, 6], [174, 4, 10]],
  pool:   [[-62, -40, 13], [-104, -74, 11], [-140, -98, 22], [-164, -108, 23]],
  drain:  [[-150, -116, 9], [-136, -160, 8], [-112, -198, 14]],
  stock:  [[172, -26, 8], [190, -66, 7], [160, -104, 13], [148, -124, 22]],
  gully:  [[146, -132, 9], [118, -172, 9], [108, -202, 14]],
};
export const BOWL = { x: 0, z: -2, a: 92, b: 64 };   // where the garrison is camped

/* value noise, the same in every browser: the rock's edge and its top wander by it */
const h2 = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, z, s = 1){
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (h2(i, j, s) * (1 - a) + h2(i + 1, j, s) * a) * (1 - b) + (h2(i, j + 1, s) * (1 - a) + h2(i + 1, j + 1, s) * a) * b;
}
const LINES = Float64Array.from(Object.values(CUTS).flatMap(l => l.slice(1).flatMap(([bx, bz, bw], i) => { const [ax, az, aw] = l[i], dx = bx - ax, dz = bz - az; return [ax, az, dx, dz, 1 / (dx * dx + dz * dz), aw, bw - aw]; })));
/* how far into the rock (x, z) is, in metres: under zero out on the floor */
export function rockIn(x, z){
  const n = (noise(x / 11, z / 11, 3) - 0.5) * 2 + (noise(x / 4.5, z / 4.5, 5) - 0.5) * 0.9; let d = 1e9;
  for (let i = 0; i < LINES.length; i += 7){
    const px = x - LINES[i], pz = z - LINES[i + 1], dx = LINES[i + 2], dz = LINES[i + 3], t = Math.max(0, Math.min(1, (px * dx + pz * dz) * LINES[i + 4])), w = LINES[i + 5] + LINES[i + 6] * t, ex = px - dx * t, ez = pz - dz * t;
    d = Math.min(d, Math.sqrt(ex * ex + ez * ez) - w + n * Math.min(1.9, w * 0.17));
  }
  const qx = (x - BOWL.x) / BOWL.a, qz = (z - BOWL.z) / BOWL.b; d = Math.min(d, (Math.sqrt(qx * qx + qz * qz) - 1) * BOWL.b + n * 2);
  return Math.min(d, z + 214 + n);   // (and past the shore it is all sea)
}

/* the way through, worn into the sand: [points, half width] */
const way = (k, w) => [CUTS[k].map(([x, z]) => [x, z]), w];
export const ROADS = [
  [[[4, 212], [0, 178], [-14, 140], [4, 100], [0, 62], [0, -56], [16, -92], [2, -126], [14, -164]], 3.4],
  [[[0, 10], [-80, 12], [-122, 30], [-158, 62], [-186, 108], [-184, 136]], 2.2], [[[0, 4], [82, -8], [124, -22], [156, -14]], 2.4],
  way('well', 1.8), way('stair', 1.5), [[[-20, -20], [-62, -40], [-104, -74], [-140, -98]], 3], way('drain', 1.6), way('stock', 1.8), way('gully', 1.6), way('slot', 0.9),
];
/* THE PASS: the ground climbs between the landing and the bowl, so the fires and the spire come up over the top of it all at once */
export const HILLS = [[-6, 128, 30, 46, 9.5]];
export function landY(x, z){ let y = 0; for (const [hx, hz, a, b, h] of HILLS){ const q = ((x - hx) / a) ** 2 + ((z - hz) / b) ** 2; if (q < 1) y = Math.max(y, h * (1 - q) ** 2); } return y; }

export const SPIRE = { x: 34, z: -192, h: 128 };        // the Marshal's, dark since the last night of the war
export const POND = { x: 154, z: 130, a: 13, b: 9 };    // the only sweet water for a day's walk
/* the garrison's hearths: [x, z, how many men sit up at each] */
export const HEARTHS = [[-22, 26, 5], [14, 30, 4], [38, 18, 5], [60, 4, 4], [34, -10, 6], [12, -20, 4], [-16, -8, 5], [-40, 6, 6], [-62, -8, 4], [-44, -28, 5], [-14, -34, 4], [44, -34, 5], [66, -20, 3], [-66, 20, 4], [22, 46, 3], [-30, 44, 3]];

/* THE MEN, and what they say to somebody who walks up out of the dark. They are clones, eight years on: about forty to look at, and tired.
   `jedi`, `mando`, `trooper`: what they say to that hero first. `hair`, `beard`, `helm`: the face, or a man who keeps his helmet on */
export const MEN = [
  { id: 'gate', who: 'THE MAN AT THE EDGE', at: [-10, 50], face: 0, helm: true,
    say: ['I did not see you. I want that understood. I have not seen anybody all night.', 'Keep out of the canyons if you can. The ones who still walk them are the ones who still believe it.'],
    trooper: 'You are that ARC. The one who shut it off. ...Keep your voice down. Some of them would thank you, and some of them would not.', jedi: 'That is a lightsaber. Put it away, please. There are men here who would have to do something about it.' },
  { id: 'cook', who: 'THE COOK', at: [11.4, 27.6], face: 0.9, hair: 0x8d8983, beard: 'full',
    say: ['Ration paste again. The new recruits get meat. We get what the new recruits sent back.', 'There were two thousand of us here once. I still make too much. I do not know how to make less.'] },
  { id: 'count', who: 'A MAN WHO CANNOT SLEEP', at: [-19.2, 23.4], face: -0.8, hair: 0x4a4038, beard: 'stubble',
    say: ['The spire went quiet and I heard myself think. First time in eight years. I did not much like what I heard.', 'Nobody talks about it. Look at them. You can see every one of them not talking about it.'] },
  { id: 'medic', who: 'THE MEDIC', at: [36.4, -12.8], face: 0.8, hair: 0x6a645c, beard: 'none',
    say: ['Half of them are on joint braces and not one of them is past twenty-two. We were built to be fast. Nobody planned for after.', 'I take the chips out, if they ask. They come at night, one at a time, and each of them thinks he is the only one.'] },
  { id: 'wall', who: 'A MAN STILL WAITING', at: [-59, -5.2], face: -2, helm: true,
    say: ['The Marshal said wait for orders. So we wait. It has been a good while now.', 'What do you do, if nobody ever comes and tells you to stop?'] },
  { id: 'shore', who: 'THE LOOKOUT', at: [-26, -182], face: 2.7, hair: 0x2a2220, beard: 'stubble',
    say: ['I used to watch the lights on that thing. Now I watch the water.', 'It still hums if you put your helmet to it. Only the wind. I checked. I check most nights.'] },
  { id: 'elder', who: 'IMMA OF THE CLIFF HOUSES', at: [172, -16], face: -1.7, local: true,
    say: ['We were here before the Republic drew its map, and it drew us outside it. That suited us. It suited us right up until the soldiers came.', 'I feed the ones who climb up. They fix my ladders. Forty of them came to my sister\'s burying, and stood in lines, and cried like boys.'] },
];

/* PLACES WORTH FINDING: [x, z], what F says there, and what it tells you. `byHero`: the one line that is this hero's own */
export const SIGHTS = [
  { id: 'helmets', at: [-28, -36], label: 'READ THE NAMES', title: 'THE RAIL', line: 'A helmet for every man they lost waiting. The names are painted inside, where an officer would not look.' },
  { id: 'spire', at: [16, -178], label: 'PUT A HAND ON THE SPIRE', title: 'THE DEAD SPIRE', line: 'Cold. The whole height of it moves a little in the wind.',
    byHero: { trooper: 'Your hand is over the panel where you shut it off. Somebody has scratched a line under it, and a date.', jedi: 'You listen for whoever is in it. There is nobody. There are two thousand men behind you, all holding their breath.', mando: 'Good metal. Your people would have made something of it. His only made it talk.' } },
  { id: 'camp', at: [-184, 144], label: 'LOOK OVER THE CAMP', title: 'WHERE THE TRAIL ENDED', line: 'A cold fire and a folded blanket. He made his own bed every morning, right to the last of them.',
    byHero: { trooper: 'You caught up with the Marshal here. The ground still has the scorch marks, and somebody has swept round them.' } },
  { id: 'hands', at: [-98, 140], label: 'LOOK AT THE WALL', title: 'THE NARROWS', line: 'Handprints in red clay, hundreds, going back further than anyone knows. The newest are all the same size, and all the same hand.' },
  { id: 'stockade', at: [150, -120], label: 'LOOK ROUND', title: 'THE STOCKADE', line: 'Sixty-one bunks, sixty-one tallies cut in the crates. Each one stops on the same day.' },
  { id: 'gunship', at: [-124, -93], label: 'READ THE NOSE', title: 'THE LAST GUNSHIP', line: 'LUCKY FOR SOME, in flaking red. It has fuel in it. Somebody has kept it fuelled the whole time.' },
  { id: 'well', at: [137, 133], label: 'LOOK IN THE WATER', title: 'THE SWEET WELL', line: 'Two cups on one chain. One is Kesh clay and one is army tin, and both of them are worn.' },
];

/* WHO IS OUT THERE. The camp itself is quiet: the men at the fires look at you, and then they look at the fire. It is the ones still walking
   the canyons who will shoot: clones in the Marshal's ochre, who cover and move the way your own squad does (data/factions.js TURNED).
   data/zone-jedha.js has what every field means */
export const KESH_LIFE = {
  threat: {
    landing: { tier: 0 }, fires: { tier: 0 }, houses: { tier: 0 },
    well:   { tier: 1, n: 3, foes: ['blaster', 'grunt', 'blaster'], first: 10, rest: 80 },
    narrows: { tier: 1, n: 2, foes: ['blaster', 'grunt'], first: 16, rest: 120 },
    trail:  { tier: 2, n: 4, foes: ['blaster', 'grunt', 'blaster', 'grenadier'], first: 8, rest: 70 },
    shore:  { tier: 2, n: 4, foes: ['blaster', 'sniper', 'grunt', 'blaster'], first: 10, rest: 75 },
    pool:   { tier: 3, n: 5, foes: ['blaster', 'officer', 'grunt', 'grenadier', 'blaster'], first: 8, rest: 60 },
    stock:  { tier: 3, n: 5, foes: ['blaster', 'officer', 'grunt', 'blaster', 'sniper'], first: 8, rest: 60 },
  },
  cap: { low: 6, medium: 8, high: 9 },
  quests: [],
  secrets: [ { id: 'kesh-spire', kind: 'meditate', at: [68, -204] }, { id: 'kesh-well', kind: 'meditate', at: [140, 104] } ],
};

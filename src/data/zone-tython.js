// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT LIVES IN THE VALLEY OUTSIDE THE HIDDEN TEMPLE (data/zones.js has the valley itself, world/zones/tython-plan.js its
// ground, game/valley.js what is only here). Nobody from the Empire has found it, so there are no patrols: only the beasts.
// Everything out here changes something you can see afterwards, and nothing is counted. Edit the words freely.
//
//   THREAT, QUESTS: as data/zone-jedha.js has them, with two things more:
//     quiet       the quest that ends the threat for good (a hero who has done it meets no more packs)
//     step `wild` a beast that can be ended two ways (game/valley.js): { at, foe, task }. How it ended is kept on the
//                 profile and picks the thanks: `doneBy: { calmed, killed }`
//     step `take` with `look: 'tracks'` leaves prints to read on the ground
//     step `work` something worked by hand, F held (game/handwork.js): { at: [{ x, z, r, what, time }…], task }. What it moves is
//                 the place's own to show (game/valley-library.js)
//   THE LAST THREE PLACES (the library, the field of names, the seeing stone): their words are in data/tython-places.js
//   GROVE: who plants a tree once they are home. { id, who, for (the heroes it is for: all, if left out), when (a name in
//     game/valley.js HOME), folk (who stands there to plant it: data/temple-folk.js), say, name, line (what the tree says after) }
//   HERD, CHILDREN: where the greathorns graze and where the younglings play once it is safe.

import { LIBRARY } from './tython-places.js';

// THE GROUND'S LINES (world/zones/tython-plan.js lays them out, data/worlds.js paints the paths, ui/zone-map-art.js draws the map)
export const HALF = 192;   // m from the middle to the edge
export const RIVER = [[-64, -194], [-68, -131], [-50, -93], [-48, -54], [-16, -24], [24, -14], [60, 10], [92, 29]];
export const OUTFLOW = [[134, 50], [157, 58], [173, 74], [194, 82]];
export const LAKE = { x: 114, z: 36, a: 42, b: 29 };
export const PATHS = [   // [points…], half-width
  [[[0, 137], [-4, 118], [-10, 88], [0, 48], [6, 12], [9, -18], [4, -54], [10, -90], [3, -120], [1, -142]], 3],
  [[[-10, 88], [-40, 76], [-82, 68], [-112, 26], [-108, -18], [-122, -54], [-128, -72]], 2.4],
  [[[0, 48], [35, 58], [67, 66], [99, 84], [124, 104]], 2.4],
  [[[4, -54], [45, -67], [83, -88], [104, -100]], 2.4],
  [[[-4, 118], [-20, 125], [-33, 127]], 1.8],
];
/* THE LAND: hills that roll up out of the valley floor and back into it, [x, z, half-length along x, along z, how high]. You walk
   straight over every one (world/collision.js moundY `bell`), and so does a path. Never under water, a waystone or a quest's ground */
export const SEEING = [0, -147, 54, 44, 17];
export const HILLS = [SEEING, [-54, 18, 34, 27, 8], [34, 32, 21, 14, 3.4], [60, -62, 36, 30, 9], [72, 100, 31, 22, 6], [-14, -84, 17, 22, 4.5], [-162, -14, 42, 42, 14], [-112, 134, 46, 34, 12],
  [172, 140, 30, 46, 13], [154, -34, 44, 34, 11], [-122, -160, 40, 28, 12], [84, -164, 44, 32, 13], [-80, -38, 22, 24, 5.5], [30, -112, 16, 20, 4], [-172, 118, 34, 40, 15], [176, -120, 34, 50, 16]];
const bell = (h, x, z) => { const q = ((x - h[0]) / h[2]) ** 2 + ((z - h[1]) / h[3]) ** 2; return q < 1 ? h[4] * (1 - q) ** 2 : 0; };
export const landY = (x, z) => HILLS.reduce((y, h) => Math.max(y, bell(h, x, z)), 0);
export const THO_YOR = { x: 52, z: -520, y: 330, k: 4.4 };   // where the old ship hangs, over its tower of rock (k: how many times the model's 46 m)
export const YARD = [46, 126, 92, 168];

// a line through the points, bent smoothly, a sample every `step` metres
export function smooth(pts, step = 3){
  const out = [], P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++){
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++){ const t = k / n, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); out.push([f(0), f(1)]); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const robe = (robe, tunic, skin, hair, parts = {}) => ({ parts: { robe: 'outer', hair: 'short', ...parts }, palette: { skin, hair, robe, tabard: robe, tunic } });

export const TYTHON_LIFE = {
  threat: {
    heart: { tier: 1, n: 3, foes: ['hound'], rest: 75 },
    ridge: { tier: 2, n: 4, foes: ['hound'], rest: 60 },
  },
  quiet: 'ridge',
  cap: { low: 5, medium: 6, high: 6 },

  quests: [
    { id: 'meadow', title: 'THE BLADE IN ITS SIDE', kicker: 'GREATHORN MEADOW',
      giver: { name: 'A YOUNG KNIGHT', at: [-86, 74], face: -2.2, look: robe(0x5a4632, 0xe6e2d8, 0xe0ac86, 0x6a2c16, { hair: 'braid' }) },
      ask: 'Careful. The big bull charges anyone on this path. There is an old blade in its side, right up to the hilt. When it hits those stones it stands there dazed. Somebody quick could pull it out. Or somebody could end it. I could not do either.',
      doneBy: {
        calmed: 'You pulled it out. They are kin to the uxibeasts, you know. They pick one friend, and they keep them. I think it just picked you.',
        killed: 'It is over, then. It was in pain. I will put the blade on a stone here, so somebody remembers. I do not think the herd will come back.',
      },
      steps: [{ kind: 'wild', at: [-118, 60], foe: 'greathorn', task: 'Calm it or daze it on the stones and pull the blade out, or put it down' }],
    },
    { id: 'ridge', title: 'WHAT CAME DOWN THE RIDGE', kicker: 'HOWLING RIDGE',
      giver: { name: 'THE GATE WARDEN', at: [-11, 131], face: 2.4, look: robe(0x24331f, 0xd2c4a2, 0x8a5536, 0x85817c, { beard: 'full' }) },
      ask: 'The ridgebacks never used to come below the ridge. Now they run the whole valley, and I will not let the children past this stair. And that storm has not moved in a week. The valley does that when something in it is wrong. Find out what. Their tracks start west of the river.',
      done: 'A longarm in their den. So they were not hunting us, they had nowhere to go. They will be home by tonight. Look up, the storm is going too. I can let the children out. Some of them have never stood on grass.',
      steps: [
        { kind: 'take', look: 'tracks', at: [[-97, 43], [-116, 12], [-111, -22]], name: 'TRACKS', verb: 'READ THE TRACKS', task: 'Follow the pack\'s tracks up to the ridge',
          says: ['Running, not hunting. Every one of them came down in a hurry.', 'Small prints here too. They brought their young with them.', 'And these are not a ridgeback\'s. Something with hands.'] },
        { kind: 'clear', at: [-121, -48], foes: ['hound', 'hound', 'hound', 'hound'], task: 'Get past the pack on the ridge' },
        { kind: 'clear', at: [-127, -82], foes: ['longarm'], task: 'Drive the longarm out of their den' },
        { kind: 'back', task: 'Tell the gate warden' },
      ] },
    { id: 'library', title: 'WHAT THE LAKE IS FOR', kicker: 'THE DROWNED LIBRARY',
      giver: { name: 'THE LAKE ARCHIVIST', at: [107, 74.5], face: 0.4, look: robe(0x2c4a5c, 0xe6e2d8, 0x3f261a, 0xd8d4cc, { hair: 'long' }) },
      ask: 'You see the walls out there? Every book says this lake was always here. The stones say otherwise. There is a ring on the shore, and it is not for a boat. I think the first of us drowned their own library, and I would dearly like to know why. I am too old to lift a lake.',
      done: 'Three lenses. It is a lamp. It goes on the roof, it always went on the roof. They were not hiding books, they were hiding a light, because somebody had begun to follow it. Well. Nobody is following it now but our own. Shall we?',
      steps: [
        { kind: 'work', at: [{ x: LIBRARY.ring[0], z: LIBRARY.ring[1], r: 3, what: 'raiselake', time: 3 }], task: 'Work the bronze ring on the shore' },
        { kind: 'work', at: [{ x: LIBRARY.slab[0], z: LIBRARY.slab[1], r: 2.8, what: 'liftslab', time: 2 }, { x: LIBRARY.gap[0], z: LIBRARY.gap[1], r: 2.8, what: 'gapreach', time: 2.6 }], task: 'Find the two lenses in the library' },
        { kind: 'work', at: [{ x: LIBRARY.stand[0], z: LIBRARY.stand[1], r: 2.6, what: 'setlens', time: 1.4 }], task: 'Set them in the old lamp stand' },
        { kind: 'work', at: [{ x: LIBRARY.far[0] + 2.6, z: LIBRARY.far[1] + 1, r: 3.4, what: 'lenstop', time: 1.8 }], task: 'Follow the light to the third lens' },
        { kind: 'back', task: 'Take the lenses to the archivist' },
      ] },
  ],
  secrets: [],

  grove: {
    at: [-45, 128],
    trees: [
      { id: 'you', who: 'YOU', at: [0, -5], name: 'YOUR TREE', say: 'There is a spade, a row of seedlings and an empty ring of stones. The first one is yours.', line: 'The first tree in the grove. You planted it.' },
      { id: 'younglings', who: 'A YOUNGLING', for: ['jedi'], when: 'home', folk: 'youngling', at: [5, -2], name: 'THE YOUNGLINGS\' TREE',
        say: 'We all carried the water. It is for the ones who are not back yet. Will you help me push it in?', line: 'Planted by the children you brought home. Somebody has tied a ribbon to it.' },
      { id: 'tavi', who: 'TAVI', for: ['jedi'], when: 'apprentice', folk: 'youngling', seed: 1, at: [3.4, 4.2], name: 'TAVI\'S TREE',
        say: 'My name was the last one on the Ledger. I want it to be the first one on something.', line: 'TAVI is cut into the stone at its foot, in letters that get straighter as they go.' },
      { id: 'light', who: 'AN ARCHIVIST', for: ['jedi'], when: 'light', folk: 'archivist', at: [-3.4, 4.2], name: 'THE ARCHIVISTS\' TREE',
        say: 'Every book we saved used to be one of these. It seemed only fair to give one back.', line: 'The archivists come out to read under it, small as it is.' },
      { id: 'council', who: 'A MASTER', for: ['jedi'], when: 'hall', folk: 'master', at: [-5, -2], name: 'THE COUNCIL\'S TREE',
        say: 'I walked past the empty rings for a week. I was not sure I was staying. I am staying.', line: 'Planted the day the council sat again.' },
      { id: 'rin', who: 'RIN', for: ['mando'], when: 'apprentice', folk: 'foundling', at: [5, -2], name: 'RIN\'S TREE',
        say: 'The clan does not do trees. I asked. They said find one that is hard to kill.', line: 'An ironwood. Rin picked it because it is hard to kill.' },
      { id: 'second', who: 'YOUR SECOND', for: ['trooper'], when: 'apprentice', folk: 'rearguard', at: [5, -2], name: 'THE SQUAD\'S TREE',
        say: 'We never got to put up a stone for the others, Captain. I thought maybe this.', line: 'There are numbers scratched on the stones round it, and names next to the numbers.' },
      { id: 'threl', who: 'MASTER THREL', when: 'threl', folk: 'threl', at: [-7.4, 3.4], name: 'THREL\'S TREE',
        say: 'Years under the ice, and do you know what I missed? Leaves. The noise they make.', line: 'Threl planted this one with bare hands, and sat by it until dark.' },
      { id: 'guard', who: 'ONE OF THE REAR GUARD', when: 'guard', folk: 'rearguard', seed: 1, at: [7.4, 3.4], name: 'THE REAR GUARD\'S TREE',
        say: 'One tree for all of us that got across that snow. We argued about where it goes. For an hour.', line: 'Planted by the wounded you got home from the White Field.' },
      { id: 'lamp', who: 'A WOMAN IN A PILOT\'S JACKET', when: 'lamp', folk: 'lost', at: [-0.6, 8.2], name: 'THE LAMP\'S TREE',
        say: 'I saw your light from a long way up. I would like to put something down that stays where I leave it.', line: 'Planted by the first one who followed the lamp in.' },
      { id: 'survivor', who: 'SOMEBODY WHO CAME HOME', when: 'survivor', folk: 'lost', seed: 3, at: [5.4, -7.2], name: 'THE LAST ONE HOME',
        say: 'I walked past these with you and did not dare ask. Is there one left?', line: 'There is a small flat stone at the foot of this one, from the top of a waterfall.' },
    ],
  },
  herd: { wild: [[-146, 50], [-154, 68], [-142, 84], [-160, 46]], home: [[-18, 107], [18, 110], [-28, 98], [26, 99]] },
  children: { loops: [{ seed: 0, speed: 2.7, lead: 0 }, { seed: 1, speed: 2.7, lead: 2.6 }], loop: [[8, 124], [16, 118], [9, 110], [-2, 114], [-1, 122]], sits: [{ seed: 2, at: [-15, 122], face: -0.6 }, { seed: 3, at: [-13.6, 122.8], face: -0.9 }] },
};

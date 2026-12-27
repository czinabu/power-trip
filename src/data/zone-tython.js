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
//   GROVE: who plants a tree once they are home. { id, who, for (the heroes it is for: all, if left out), when (a name in
//     game/valley.js HOME), folk (who stands there to plant it: data/temple-folk.js), say, name, line (what the tree says after) }
//   HERD, CHILDREN: where the greathorns graze and where the younglings play once it is safe.

// THE GROUND'S LINES (world/zones/tython-plan.js lays them out, data/worlds.js paints the paths, ui/zone-map-art.js draws the map)
export const RIVER = [[-34, -120], [-36, -82], [-26, -58], [-30, -34], [-10, -14], [16, -8], [38, 6], [58, 18]];
export const OUTFLOW = [[80, 26], [98, 34], [108, 48], [121, 52]];
export const LAKE = { x: 68, z: 21, a: 25, b: 17 };
export const PATHS = [   // [points…], half-width
  [[[0, 92], [-2, 76], [-6, 54], [0, 30], [4, 8], [6, -10], [2, -34], [6, -56], [2, -78]], 2.6],
  [[[-6, 54], [-26, 46], [-52, 42], [-72, 16], [-70, -12], [-78, -34]], 2],
  [[[0, 30], [22, 36], [42, 40], [62, 52], [80, 66]], 2],
  [[[2, -34], [28, -42], [52, -56], [64, -62]], 2],
  [[[-2, 76], [-14, 79], [-20, 81]], 1.6],
];
export const THO_YOR = { x: 18, z: -158, y: 78 };   // where the old ship hangs, over its tower of rock
export const YARD = [26, 80, 55, 101];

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
      giver: { name: 'A YOUNG KNIGHT', at: [-47, 47], face: -2.2, look: robe(0x5a4632, 0xe6e2d8, 0xe0ac86, 0x6a2c16, { hair: 'braid' }) },
      ask: 'Careful. The big bull charges anyone on this path. There is an old blade in its side, right up to the hilt. When it hits those stones it stands there dazed. Somebody quick could pull it out. Or somebody could end it. I could not do either.',
      doneBy: {
        calmed: 'You pulled it out. They are kin to the uxibeasts, you know. They pick one friend, and they keep them. I think it just picked you.',
        killed: 'It is over, then. It was in pain. I will put the blade on a stone here, so somebody remembers. I do not think the herd will come back.',
      },
      steps: [{ kind: 'wild', at: [-70, 34], foe: 'greathorn', task: 'Calm it or daze it on the stones and pull the blade out, or put it down' }],
    },
    { id: 'ridge', title: 'WHAT CAME DOWN THE RIDGE', kicker: 'HOWLING RIDGE',
      giver: { name: 'THE GATE WARDEN', at: [-9, 83], face: 2.4, look: robe(0x24331f, 0xd2c4a2, 0x8a5536, 0x85817c, { beard: 'full' }) },
      ask: 'The ridgebacks never used to come below the ridge. Now they run the whole valley, and I will not let the children past this stair. And that storm has not moved in a week. The valley does that when something in it is wrong. Find out what. Their tracks start west of the river.',
      done: 'A longarm in their den. So they were not hunting us, they had nowhere to go. They will be home by tonight. Look up, the storm is going too. I can let the children out. Some of them have never stood on grass.',
      steps: [
        { kind: 'take', look: 'tracks', at: [[-57, 27], [-73, 6], [-69, -15]], name: 'TRACKS', verb: 'READ THE TRACKS', task: 'Follow the pack\'s tracks up to the ridge',
          says: ['Running, not hunting. Every one of them came down in a hurry.', 'Small prints here too. They brought their young with them.', 'And these are not a ridgeback\'s. Something with hands.'] },
        { kind: 'clear', at: [-75, -30], foes: ['hound', 'hound', 'hound', 'hound'], task: 'Get past the pack on the ridge' },
        { kind: 'clear', at: [-79, -47], foes: ['longarm'], task: 'Drive the longarm out of their den' },
        { kind: 'back', task: 'Tell the gate warden' },
      ] },
  ],
  secrets: [],

  grove: {
    at: [-26, 82],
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
    ],
  },
  herd: { wild: [[-92, 30], [-98, 44], [-88, 54], [-101, 24]], home: [[-13, 64], [14, 67], [-22, 57], [20, 58]] },
  children: { loops: [{ seed: 0, speed: 2.7, lead: 0 }, { seed: 1, speed: 2.7, lead: 2.6 }], loop: [[8, 76], [16, 70], [9, 62], [-2, 66], [-1, 74]], sits: [{ seed: 2, at: [-15, 74], face: -0.6 }, { seed: 3, at: [-13.6, 74.8], face: -0.9 }] },
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE COUNT (docs/level-design.md, "The Well of Tessaril"). A horn goes, every lamp in the well goes out, and each one lights again when somebody
   inside presses the plate by his bunk. That is how they count. They count lamps, so what has to be left behind is something that presses a plate:
   a bowl, under a leak, in a place where it never stops raining. Three things hold the prison: the count, the lamp and the Warden's orders.
   Any two will do. What is only done here: taking a man out between two counts, turning the enemy's own searchlight so that it never falls on
   anybody, and a whole prison answering when there is nobody in it (game/tessaril-count.js). */
import { BEATS, DECK, FOLK, TOWER, landY } from './zone-tessaril.js';

export const DROID = 'THE ROLL DROID', FORTY = 'THE VOICE IN CELL FORTY';

/* how long between two horns: when nobody is at it, and while you are; how long a bowl takes to fill; how near a door you have to be */
export const COUNTS = { idle: 120, busy: 46, fill: 9, short: 5, reach: 2.5, first: 20 };
/* THE LINE BEHIND YOU: how far back the first of them walks, how far apart, how fast they catch up */
export const LINE = { back: 2, gap: 1.5, speed: 7.5 };
/* where they are taken: behind the pump house, which has the better roof */
export const HIDE = { at: [204, 24], r: 9, sit: [[212, 34], [214, 33], [216, 34.4], [211, 31.6], [218, 33], [215, 31]] };

/* THE CRANK, up in the gallery: where it is, how fast the lamp goes round by hand, and how long it may hang in one place before somebody rings up about it */
export const CRANK = { at: [7.9, 0.6], y: TOWER.deck, r: 2.6, leave: 3.4, rate: 1.05, slow: 0.14, warn: 3, still: 6.5, gap: 0.34, touch: 0.5, strikes: 3 };
/* …and the people it must not fall on: from blind to blind on three sides of the well, up a ramp and away, so that there is always somebody
   somewhere, and no side of it that is safe to look at. `ramp`: which one they go out by. `go`: when they set off */
export const RUNS = [
  { n: 7, go: 2, name: 'THE EAST SIDE', ramp: 'e', low: true, stops: [[96.8, -36], [140.6, 4], [139.6, 47], [136.6, 77]], end: [197, 74] },
  { n: 7, go: 5, name: 'THE NORTH SIDE', ramp: 'n', stops: [[-96, -138.6], [-54, -137.6], [-26, -137.6], [4, -138.6]], end: [28, -207] },
  { n: 7, go: 8, name: 'THE SOUTH SIDE', ramp: 's', stops: [[-138.6, 75], [-137.6, 97], [-124, 138.6], [-76, 138.6], [-26, 134.6]], end: [0, 200] },
];
export const RUN = { speed: 4.6, gap: 1.15 };

/* THE BOARDS the Warden's orders are pinned to, and who goes when they have read them: places in BEATS */
export const BOARDS = [{ at: [158, -88], beats: [2, 3, 4, 5, 6] }, { at: [50, -114], beats: [11, 12, 13] }, { at: [73, 27], beats: [16, 17, 18] }];
export const MARCH_OFF = { to: [222, -60], spd: 2.6, gone: 40, look: ['The Warden is back?', 'All of us? To the sea wall?', 'It has his stamp on it. Move.'] };
const office = [DECK[0] - 22, DECK[1] - 23.4];
/* THE LONG BARS: one lets go every door on a step */
export const BARS = [[-52, 157], [-113, 49], [-33, 72]].map(([x, z]) => ({ x, z }));

/* THE NIGHT THEY ALL LEAVE, second by second from the last bar. horn: when it goes (`ease`: that much later once the bowls have been done before) */
export const NIGHT = { horn: 74, ease: 12, done: 17, near: 70, speed: 3.1, gap: 0.62, side: 1.5, sea: -1.9,
  from: [[[-50, 60], 1], [[22, 64], 1], [[62, 30], 1], [[-90, 101], 2], [[104, 66], 2], [[20, 104], 2], [[-118, 146], 3], [[118, 146], 3], [[-146, 70], 3], [[60, 150], 3]],
  dock: [34, 226], boats: 9,
  lines: [
    [2, 'THE BOATMAN', 'Nine boats, and not one lamp lit on any of them. Bring them down. Nobody run. If you must run, run quietly.'],
    [13, FORTY, 'Go on, all of you. I can hear that you are waiting for me, and I can hear that it is raining. I only need somebody with a bowl.'],
    [30, 'THE LAMP KEEPER', 'I am looking at the sea. Nobody has told me to stop, so I am looking at the sea.'],
  ],
  over: [[2, DROID, 'Good evening. This is the count.'], [11.4, DROID, 'The roll is two thousand and eleven. Yesterday the roll was two thousand and eleven. I find that restful.']],
  late: [DROID, 'Cell forty was late. I have written that cell forty was late. It is permitted to be late.'],
  banner: ['THE PRISON IS FULL', 'Two thousand and eleven lamps, and nobody in there but the rain.'] };

const who = Object.fromEntries(FOLK.map(m => [m.id, m]));
const ask = (id, q) => { const m = who[id], g = { name: m.who, at: m.at, y: m.y, face: m.face, body: 'tessaril:' + m.id, small: m.say, later: LATER[id] && { quest: 'full', say: LATER[id] } }, own = {}; for (const h of ['jedi', 'mando', 'trooper']) if (m[h]) own[h] = { giver: { ...g, small: [m[h], ...m.say] } }; return { ...q, giver: g, byHero: own }; };
/* what the ones who asked say once it is over. They have all stayed, for reasons of their own */
const LATER = {
  boat: ['I have retired. I have retired twice this week. I only came back to look at it.', 'They still have visitors\' day. The families come out with their parcels, and wave at the wall, and go home and have supper with him.'],
  cook: ['Two thousand and eleven bowls. I go round and tip them out so that they do not run over. It is the quietest kitchen I ever worked in.', 'I still make the soup. If I stopped making the soup somebody might ask who it was for.'],
  keeper: ['Once a night I let it look at the sea. There was a boat out there, and it blinked at me.', 'I do keep turning it. It would be a pity if somebody came all the way out here and could not see how full we are.'],
  missing: ['The Warden is in. ...No, I like how that sounds. The Warden is in, and he is not to be disturbed.', 'I sign for things. Soup, mostly. Two thousand and eleven soups. My handwriting is getting to be very like his.'],
};
const spot = (x, z, what, time, r = 2.8) => ({ x, z, r, what, time, y: landY(x, z) });
export const TESSARIL_QUESTS = [
  ask('cook', { id: 'bowls', title: 'SOMETHING THAT ANSWERS', kicker: 'THE KITCHEN',
    ask: 'A horn goes, the lamps go out, and every man in there presses the plate by his bunk to light his own again. That is the count. They have never once counted a man. Now, there is a leak in every cell, and I have two thousand bowls. A bowl fills up in nine seconds. A full one is as heavy as a thumb. You see where I am going with this.',
    done: 'I sat here and I watched them all light up. Six cells with nobody in them, and they answered quicker than the rest. I am short of six bowls. I am going to have to report that, and I am not going to.',
    steps: [
      { kind: 'work', quiet: true, at: [spot(149.4, -30, 'bowls', 1.8)], task: 'Take a stack of bowls off the kitchen wall' },
      { kind: 'count', n: 6, task: 'Open a cell, leave a bowl under the leak, and bring him with you' },
      { kind: 'lead', at: HIDE.at, r: HIDE.r, task: 'Lead them up to the pump house, on the east rim' },
      { kind: 'back', task: 'Tell the cook' },
    ] }),
  ask('keeper', { id: 'crank', title: 'WHERE IT IS NOT LOOKING', kicker: 'THE LAMP ROOM',
    ask: 'There are twenty-one of them down there tonight with a door that does not shut, and all they need is for me to look the other way. I have never learned how to. It goes round, you see, and I oil it. But there is a crank. Take the crank. Keep it off them, and for pity\'s sake keep it moving, or they ring up and ask me if it is broken.',
    done: 'Do you know, I have been up here for nineteen years, and I always thought of it as the thing that finds people. It takes just as much work to miss them. I believe I will go on practising.',
    steps: [
      { kind: 'crank', task: 'Take the crank and keep the light off the people running' },
      { kind: 'back', task: 'Talk to the lamp keeper' },
    ] }),
  ask('missing', { id: 'orders', title: 'BY ORDER OF THE WARDEN', kicker: 'THE FALLEN CORNER',
    ask: 'The Warden went off to hunt somebody two years ago and did not come back. Nobody has dared to say so. So they go on doing the last thing he told them. His office is up by the landing deck, with his stamp still in the drawer. If he were to tell them something new, I do not think there is one man here who would ask him about it.',
    done: 'I watched them go. Forty men in a line in the rain, off to guard a wall. One of them saluted the piece of paper. ...I could be a Warden, I think. You only have to not be there.',
    steps: [
      { kind: 'work', quiet: true, at: [spot(...office, 'wardenstamp', 2.2, 3.2)], task: 'Take the stamp from the Warden\'s office, by the landing deck' },
      { kind: 'work', quiet: true, at: BOARDS.map(b => spot(...b.at, 'pinorder', 1.6)), task: 'Pin his new orders to the three boards, with nobody after you' },
      { kind: 'back', task: 'Tell the man who is not missing' },
    ] }),
  // THE ENDING. Any two of the three will open it
  ask('boat', { id: 'full', title: 'THE PRISON IS FULL', kicker: 'THE VISITORS\' DOCK',
    needs: { of: ['bowls', 'crank', 'orders'], n: 2, until: 'I have asked round, and I can get boats. But I am not bringing them in under that lamp, past those men, for a count that comes up short. Get me two of the three and I will see about the other one.' },
    ask: 'I said I have never taken one more home than I brought. Well, I have nine boats behind the point, and I brought nobody. There is a long bar on every step that lets go all of the doors at once. The cook has been round with the bowls since supper, and he has done every cell but one. Pull the bars. Then find me the one.',
    done: 'Two thousand and ten, and a schoolteacher. I counted them on. You would think somebody would have noticed, but there it is, look at it. All lit up. I have never seen a place so full.',
    steps: [
      { kind: 'work', quiet: true, at: BARS.map(b => spot(b.x, b.z, 'longbar', 2.2, 3)), task: 'Pull the long bar on each of the lower steps, with nobody after you' },
      { kind: 'night', task: 'Put the last bowl down in cell forty before the horn goes' },
      { kind: 'back', task: 'Back up to the boatman' },
    ],
    choice: { title: 'THE FORTY FULL BOWLS', lines: ['Forty bowls came back full every night, and the cook always knew what that meant. He has written down which doors they are.', 'It would take you until morning. The boats cannot wait that long, and there are still people who would shoot you for being here.'],
      options: [ { key: 'names', side: 'light', label: 'OPEN THE FORTY DOORS', line: 'You carry them out to the stones, one at a time, in the rain. The man who is not missing holds the light, and scratches in the names.' },
                 { key: 'count', side: 'dark', label: 'LET THEM BE COUNTED', line: 'They will answer with the rest. Nobody will ever know that there were forty fewer, and that is the end of them.' } ] } }),
];

/* afterwards: who is still here, what they say, and who keeps guarding it. Everybody else has gone home */
export const AFTER = {
  threat: { dock: { tier: 0 }, waiting: { tier: 0 }, ...Object.fromEntries(['water', 'deep', 'yard', 'upper', 'fallen', 'pens', 'landing', 'pumps', 'stones', 'rim'].map(d => [d, { tier: 1, n: 2, foes: ['blaster', 'grunt'], first: 7, rest: 60, calm: true }])) },
  beats: BEATS.map((b, i) => i).filter(i => i % 3 === 0),
  stay: ['roll', 'forty'],
  say: {
    roll: ['Good evening. The roll is two thousand and eleven. There were no complaints at supper. There were no complaints at all. I find that restful.', 'The prisoners have become very punctual.'],
    forty: ['Drip. Drip. Drip. Click.'],
  },
  names: { forty: 'CELL FORTY' },
  sights: { cell: 'A bunk, a cup, a peg for a coat. There is a bowl on the plate by the bunk now, and it is full. The lamp over the door is lit, so somebody is still in here.',
    bowls: 'Two thousand and eleven pegs, and not one bowl on them.', heap: 'It is smaller. Somebody has been coming up here at night with a boat, and reading the numbers.',
    stones: 'A number, and under it another number. The names are cut deep now, by somebody who was not afraid of being seen doing it.' },
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HUNT (docs/level-design.md, "The high forest of Thane"). Nobody is going to beat forty trappers out of a forest. The forest is going to
   make them add up what it costs. Three things hold it: the patrols, the cages, and the machine that makes the road. Any two will do.
   What is only done here: taking a man off the ground from a bridge over his head, letting a camp's own catch out on it, and standing
   where a greathorn will miss you and hit something else (game/thane-hunt.js). */
import { FOLK, CAMP, CUT } from './zone-thane.js';

export const FOREMAN = 'FOREMAN HASK', SURVEYOR = 'SURVEYOR TILLE', TRACKER = 'THE ONE WHO LOOKS UP';

/* THE SNARE: a loop on a long rope, let down from a bridge. reach: m off the middle of him · high: m over his head at least · rise: s he takes to come up */
export const SNARE = { reach: 3.4, near: 9, high: 9, rise: 0.8, drop: 4.6, keep: 5, stare: 2.6, run: 5.4, gone: 9, verb: 'DROP THE SNARE',
  cry: ['WHAT THE...', 'PUT ME DOWN!', 'MY HAT!', 'UP! LOOK UP!', 'NOT AGAIN!'], left: ['WHERE DID HE GO?', 'HE WAS RIGHT HERE.', 'THIS IS NOT FUNNY.', 'PELL? ...PELL?'], last: ['NO. NO, NO, NO.', 'I QUIT!', 'KEEP THE MONEY!'],
  at: [[1, 49], [3, 86], [24.5, 8], [19, -32], [-102, 19]] };   // (where a round goes under a bridge)
/* THE ONE MAN WHO DOES LOOK UP: he walks, slows, and turns his lamp up into the trees. Be still while he does */
export const LAMP = { path: [[28.4, -58], [29, -69], [58, -68], [74, -68.4]], walk: 6.2, warn: 1.1, up: 2.5, r: 17, still: 0.7, moving: 1.3, drain: 0.25, spd: 1.35 };
/* THE CAGES in the camp, by their place in it: what is in each. `big`: the one they are proudest of */
export const CAGES = [
  { at: [-15, -17], s: 2.4, beast: 'hound' }, { at: [-7, -21], s: 2.4, beast: 'longarm' }, { at: [2, -22], s: 2.4, beast: 'hound' }, { at: [12, -19], s: 3.4, beast: 'greathorn', big: true }, { at: [23, -14], s: 2.4, beast: 'hound' },
].map(c => ({ ...c, x: CAMP[0] + c.at[0], z: CAMP[1] + c.at[1], hz: c.s * 0.86, h: c.s * 1.36 }));
const front = (c) => ({ x: c.x, z: c.z + c.hz + 1.1, r: 2.6 });
/* THE MACHINE: how near a crash has to be, how many it takes, and where the beast is found */
export const RAM = { at: CUT.feller, hx: 9.4, hz: 12.4, n: 3, from: [CUT.feller[0] - 24, CUT.feller[1] + 3], hp: 2.2, stand: [CUT.feller[0] - 9.5, CUT.feller[1] + 1] };

/* THEY GIVE UP, second by second. The clock is the host's, and runs while somebody is there to see it */
const [X, Z] = CAMP;
export const QUIT = {
  at: [X, Z + 2], r: 56, near: 30, land: [X - 1, Z + 24], down: [40, 50], walk: 53, pace: 2.4, up: [66, 78], out: [20, 27], turn: 72, dark: 78, end: 82, gone: 130,
  lines: [
    [1, SURVEYOR, 'Forty-one of you signed on, Foreman. I am counting nineteen. Where have you put the others?'],
    [8, FOREMAN, 'Up.'],
    [10, SURVEYOR, 'Up where?'],
    [12.4, FOREMAN, 'That is what the others said.'],
    [17, 'TRAPPER', 'There are eyes in the trees. Foreman? There are a lot of eyes in the trees.'],
    [25, FOREMAN, 'Thirty years I have trapped. They run, or they come at you. They do not stand there and wait for you to go home.'],
    [33.5, SURVEYOR, 'There is no box for this on the form. Put down sickness. A fever, in the wood itself. Nobody will ever ask to see it.'],
    [42, FOREMAN, 'And if somebody does?'],
    [45, SURVEYOR, 'Then we tell them the truth. The forest is not worth the men. If Auditor Marrow wants it counted, Auditor Marrow can come and count it.'],
  ],
  banner: ['THEY ARE GOING HOME', 'Nobody cheers. Somewhere up in the branches, somebody starts to hum.'],
};
/* THE HORN: three places round the camp to sound it from. `y`: how high up */
export const HORNS = [{ x: 121, z: -119.5, y: 25, r: 3.2, what: 'bonehorn', time: 2.6 }, { x: 128, z: -186, r: 3.4, what: 'bonehorn', time: 2.6 }, { x: 205, z: -160, r: 3.4, what: 'bonehorn', time: 2.6 }];

const who = Object.fromEntries(FOLK.map(m => [m.id, m]));
// somebody who already lives in the trees, now with something to ask: what they used to say is what they say when they are not asking
const ask = (id, q) => { const m = who[id], g = { name: m.who, at: m.at, y: m.y, face: m.face, body: 'thane:' + m.id, small: m.say }, own = {}; for (const h of ['jedi', 'mando', 'trooper']) if (m[h]) own[h] = { giver: { ...g, small: [m[h], ...m.say] } }; return { ...q, giver: g, byHero: own }; };
export const THANE_QUESTS = [
  ask('elder', { id: 'snares', title: 'THE COUNT', kicker: 'THE MOTHER CEDAR',
    ask: 'Two hundred and nine. I would like the other side to do some counting. Their rounds go right under our bridges, and there is a loop on every rail. Stand over one, let it down, and there is one man fewer on the ground. Do not hurt them. A man who is only gone is much worse for the rest.',
    done: 'Five in the nets, and I hear two more ran all the way to the landing without their boots. We will feed them. They will not enjoy the stairs. ...And would you believe it, three of ours have just walked in from the west tree. Two hundred and twelve.',
    steps: [
      { kind: 'snare', n: 4, task: 'Snare trappers from the bridges over their rounds' },
      { kind: 'lamp', task: 'Take the one who looks up, from the bridges north-east of the village' },
      { kind: 'back', task: 'Tell the woman who counts' },
    ] }),
  ask('smith', { id: 'cages', title: 'THE RIGHT SIDE OF THE DOOR', kicker: 'ABOVE THE CAMP',
    ask: 'Five cages, down there behind the fire. Every pin on them is one of mine. Pull the four small ones and nothing will happen, they are too clever to move first. Then go and pull the big one. When that door goes down they all come out at once, and I would not be standing in front of it. I would be standing behind it.',
    done: 'I counted them out. The old horn stopped at the trees and looked round, straight up at me. Eleven years, and he let me off with a look. I think I would rather have had the horns.',
    steps: [
      { kind: 'work', quiet: true, at: CAGES.filter(c => !c.big).map(c => ({ ...front(c), what: 'cagepin', time: 1.6 })), task: 'Pull the pins on the four small cages, with nobody after you' },
      { kind: 'work', quiet: true, at: CAGES.filter(c => c.big).map(c => ({ ...front(c), r: 3.2, what: 'bigpin', time: 2.4 })), task: 'Pull the pin on the big one' },
      { kind: 'loose', foes: ['blaster', 'officer', 'grunt', 'sniper', 'grunt', 'blaster'], task: 'They know who put them there. Stay out of the way, or help' },
      { kind: 'back', task: 'Back up to the man who used to trap' },
    ] }),
  ask('look', { id: 'feller', title: 'SOMETHING BIGGER THAN IT IS', kicker: 'THE CUTTING',
    ask: 'You cannot blow it up. I have seen people try. It is built to have trees fall on it. But nobody built it to be run into, three times, in the same place, by something that means it. There is a greathorn at the edge of the stumps and he hates that noise more than I do. Stand in front of the machine until he comes for you. Then do not.',
    done: 'Listen. ...No, that is it. That is what it used to sound like. I had started to think I made it up.',
    steps: [
      { kind: 'ram', task: 'Stand with the machine behind you, and step aside when the greathorn comes' },
      { kind: 'back', task: 'Back up to the lookout' },
    ] }),
  // THE ENDING. Any two of the three will open it
  ask('rope', { id: 'worth', title: 'NOT WORTH THE MEN', kicker: 'THE MOTHER CEDAR',
    needs: { of: ['snares', 'cages', 'feller'], n: 2, until: 'They are only annoyed so far. An annoyed man stays. Bring me two good reasons and I will show you what my grandmother kept on the wall.' },
    ask: 'They have a man down from the ministry tonight, to ask why it is taking so long. So let us show him. This is a bone horn. It does not call anybody to fight, it only says: come and look at this. Sound it three times round their camp. Then sit very still and let the forest do the talking.',
    done: 'A fever in the wood! They have put us down as catching. Nobody will come here for a hundred years, except the ones who can read. ...Keep the horn. No, on second thoughts, put it back on the wall. It is not for people who are leaving.',
    steps: [
      { kind: 'work', quiet: true, at: HORNS, task: 'Sound the bone horn round the camp, with nobody after you' },
      { kind: 'quit', at: QUIT.at, wait: 'Get near the camp and be still', task: 'Watch' },
      { kind: 'back', task: 'Back to the ropemaker' },
    ],
    choice: { title: 'THE ONE THEY LEFT', lines: ['There is a trapper still down there, hung up by one foot in one of his own nets. The ship did not wait to count.', 'He is about nineteen. The hounds have found him. They are only sitting there, for now.'],
      options: [ { key: 'cut', side: 'light', label: 'CUT HIM DOWN', line: 'He cannot stop saying thank you. The woman who counts looks him over, and says a new number out loud.' },
                 { key: 'leave', side: 'dark', label: 'LEAVE HIM THERE', line: 'You hear him for a while, going up the stair. Then you do not.' } ] } }),
];

/* once they have gone: a few who never heard, and what people say */
export const AFTER = {
  threat: Object.fromEntries(['village', 'fort', 'farm', 'cutting', 'camp', 'fall', 'glade', 'roots', 'forest'].map(d => [d, { tier: 1, n: 2, foes: ['blaster', 'grunt'], first: 7, rest: 55, calm: true }])),
  beats: [5, 7, 9, 14, 16],     // of BEATS: the ones nobody told
  sights: { farm: 'There is smoke from the chimney, and three cups on the table now. Somebody has started the second row.', stump: 'You stop at four thousand, with a good way still to go. In the crack on the north side somebody has put a seed, and a ring of small stones round it, so that nobody will step on it.',
    salt: 'Worn into a bowl by tongues. It is wet. Something very large was here a minute ago, and it did not feel it had to hurry.' },
  say: { warden: ['Up is safe. Down is quick. And now down is safe as well, mostly, so I am going to have to think of something else to say.', 'A few of them never got the word. They are out there guarding nothing for nobody. We leave bread out.'],
    boy: ['I am allowed on the ground now. It is flat. I do not see what all the fuss was about.', 'I dropped a cone on nobody today. It is not the same.'] },
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE CON (docs/level-design.md, "Khel Dar by night"). Nobody is going to throw the governor of Khel Dar out of her tower. Her own side is
   going to walk her up the light in front of the whole market, because of three things a stranger moved from one pocket to another: her
   account book, her gambling debts, and a ship that looks very much as if she meant to leave in it. Any two will do.
   What is only done here: following a man who looks round, taking things out of pockets, putting things where they will be found, and
   hunters who can be paid to go home (game/kheldar-con.js). */
import { FOLK, MARKET, PUMP } from './zone-kheldar.js';

export const GOVERNOR = 'GOVERNOR ORLE', INSPECTOR = 'INSPECTOR DREL';

/* FOLLOWING SOMEBODY. He walks, slows, stops and looks round. Be still, be far back or be round the corner when he does */
export const TAIL = {
  pace: 1.85, warn: 1.1, look: 2.3, start: 26,      // m/s · s he slows for before he turns · s he looks · m: he sets off once you are this near
  seen: 17, fov: 1.0, still: 0.7,                   // m he sees when he looks · rad each side of his nose · m/s: slower than this is standing still
  moving: 1.5, near: 5.5, close: 0.7, heel: 2.6, on: 0.5, drain: 0.22,   // how fast he has you: moving · within `near` · right behind him within `heel` (a second)
  far: 36, lost: 9, bolt: 5.2, bolts: 6,            // m, and s that far off, before you have lost him · m/s and s he runs for once he has seen you
};
export const LIFT = { reach: 1.9, side: 1.75, turn: 5.2, sweep: 1.15 };   // m · rad off his nose that counts as behind him · s to look one way and back
export const PURSE = { most: 3, verb: 'TAKE HIS PURSE', tip: ['AN OFFICER\'S PURSE', 'Get behind an officer who has not noticed you and F takes it. A hunter will go home for less than you would think.'] };

/* THE HUNTERS, one at a time, and what each says. name: its look and kit are in data/named-looks.js and data/mando-foes.js */
export const HUNTER = { hp: 1.7, dmg: 0.8, from: [17, 26], wait: 8, think: 0.45, mull: 6, walk: 3, gone: 9, chance: 0.5, after: [12, 24], rest: 200 };   // s he gives you before he starts · the share of his health at which he thinks again, and for how long · how often one is put on you once soldiers have lost you
export const HUNTERS = {
  sill: { name: 'SILL THE PATIENT', foe: 'duelist', open: 'I have been on that roof since you landed. She pays by the head. How much is it worth to you that I was looking the other way?', mull: 'You are more work than it said on the sheet. Make me an offer.', paid: 'I never saw you. I have very bad eyes, everybody says so.' },
  nix: { name: 'NIX VARO', foe: 'lancer', open: 'There you are. Nothing personal, I have a ship to pay off. Unless you would like to pay it off?', mull: 'Hold on, hold on. How much have you got on you?', paid: 'See, that is all anybody had to do. Mind the street, it is wet.' },
  otto: { name: 'BIG OTTOMAR', foe: 'duelist', open: 'They told me you were bigger. I charge the same. You can beat her price, if you are quick about it.', mull: 'My knee. All right. Talk money.', paid: 'Pleasure. If she asks, you broke my arm.' },
  stitch: { name: 'THE STITCHER', foe: 'duelist', open: 'Do not run, it only makes them pay me more. Money, or the other way. I do not mind.', mull: 'That was my good coat. Pay for the coat and we are finished.', paid: 'You are a better class of job. Good night.' },
};

/* THE FALL OF THE GOVERNOR, second by second. The clock is the host's, and runs while somebody is there to see it */
export const SHOW = {
  at: [MARKET.x, MARKET.z - 6], r: 52, dais: [-5, -12], lift: [MARKET.x, MARKET.z - 20], men: 4, pace: 2.6,
  down: [15, 24], out: 25, lead: 50, up: [61, 71], ship: 71, dark: 74, rain: 82, end: 84, gone: 150,
  hush: 34,           // m: everybody this near her stops to listen
  lines: [
    [1, GOVERNOR, 'People of Khel Dar. Eleven streets of you will have to go on being patient. Order is a gift, and somebody has to pay for it.'],
    [9, GOVERNOR, 'I ask nothing of you that I do not ask of mys... Why is the lift running? Nobody called the lift.'],
    [33.5, INSPECTOR, 'Governor Orle. Four hundred thousand for the pumps, every month. The pumps are off. I have the book here. It is in your own hand.'],
    [40.5, GOVERNOR, 'That was in my... Somebody has put that there! Ask anyone! Ask any of them!'],
    [46, INSPECTOR, 'I have asked. Nobody here has ever seen anything. That is what they all say about you, too. Bring her.'],
    [64, INSPECTOR, 'Captain, we are finished here. Somebody will be sent. Somebody cheap. And have the books packed for Auditor Marrow. She will want to read every page.'],
  ],
  banner: ['THE SHIP LEAVES', 'It has been raining on the night market for the first time in eleven months. Nobody is going in.'],
};

const who = Object.fromEntries(FOLK.map(m => [m.id, m]));
// somebody who already stands in the city, now with something to ask: what they used to say is what they say when they are not asking
const ask = (id, q) => { const m = who[id], g = { name: m.who, at: m.at, face: m.face, body: m.id, small: m.say }, own = {}; for (const h of ['jedi', 'mando', 'trooper']) if (m[h]) own[h] = { giver: { ...g, small: [m[h], ...m.say] } }; return { ...q, giver: g, byHero: own }; };
export const KHELDAR_QUESTS = [
  ask('pumps', { id: 'pumps', title: 'THE PUMP MONEY', kicker: 'THE LOW TOWN',
    ask: 'Her bursar comes down here every night to sign that the pumps are still off. Then he walks up to the market and pays the money in, under her name. He writes it all in a little book. I would follow him, only he knows my face. Stay back. When he stops, you stop.',
    done: 'Four hundred thousand a month, and it says who to. That is a thing the Empire would want to know about itself. ...Listen. Do you hear that? I have just turned a key I was told not to.',
    steps: [
      { kind: 'tail', who: 'THE BURSAR', path: [[-182, 14], [-182, -6], [-42, -6], [-42, 13], [-37, 17], [-34, 22]], stops: [26, 58, 92, 126, 166], task: 'Follow the bursar, and do not let him see you' },
      { kind: 'pocket', who: 'THE BURSAR', at: [-34, 22], face: 2.2, purse: 2, verb: 'TAKE THE BOOK', got: 'A small black book, and the purse beside it. He goes on counting.', task: 'Get behind him and take the book' },
      { kind: 'back', task: 'Take the book to the pump keeper' },
    ] }),
  ask('dealer', { id: 'marker', title: 'THE HOUSE KEEPS THE PAPER', kicker: 'THE LONG ODDS',
    ask: 'The governor owes this house more than the house is worth. It is all on paper, and the paper is in a strongbox round the side. The key is on the doorman. I cannot be the one who takes it. I have to work here.',
    done: 'Her name, thirty-one times. She always did sign as if somebody was going to frame it. She cannot pay her hunters with this out of the box, either. She will be down to the cheap one.',
    steps: [
      { kind: 'pocket', who: 'THE DOORMAN', at: [143, -172], face: -1.57, verb: 'TAKE THE KEY', got: 'A key on a gold loop. He scratches his ear, and looks at the rain.', task: 'Get behind the doorman and take the key' },
      { kind: 'work', quiet: true, at: [{ x: 172, z: -143.6, r: 3.2, what: 'strongbox', time: 3.2 }], task: 'Open the strongbox while nobody is looking' },
      { kind: 'hunter', who: ['nix'], at: [158, -146], task: 'Pay the hunter off, or see to them' },
      { kind: 'back', task: 'Take her markers to the dealer' },
    ] }),
  ask('clerk', { id: 'berth', title: 'A SHIP WITH NOBODY\'S NAME ON IT', kicker: 'THE BERTHS',
    ask: 'There is a ship on the east side, fuelled, loaded, not on any list. It is a smuggler\'s, and he is in a cell. But if there were crates in it with the governor\'s seal on, and her name in the log, a suspicious man might think she was going somewhere. I know a great many suspicious men.',
    done: 'I have just looked her up on my own list, and do you know, there she is. Governor Orle, one passenger, one way. I wonder how that got there.',
    steps: [
      { kind: 'take', at: [[135, 93]], name: 'THE SEAL PRESS', verb: 'POCKET THE PRESS', task: 'Take the seal press from the customs post' },
      { kind: 'work', quiet: true, at: [{ x: 141, z: 74, r: 3, what: 'sealit', time: 2.2 }, { x: 145, z: 22, r: 3, what: 'sealit', time: 2.2 }, { x: 145, z: -34, r: 3, what: 'sealit', time: 2.2 }], task: 'Put her seal on the crates, with nobody looking' },
      { kind: 'work', quiet: true, at: [{ x: 153, z: 46, r: 3, what: 'logbook', time: 2.8 }], task: 'Write her name in the ship\'s log' },
      { kind: 'back', task: 'Tell the clerk his list is wrong' },
    ] }),
  // THE ENDING. Any two of the three will open it
  ask('keeper', { id: 'fall', title: 'ORDER IS A GIFT', kicker: 'OLD KHEL DAR',
    needs: { of: ['pumps', 'marker', 'berth'], n: 2, until: 'One story about a governor is gossip. Bring me two, and I know a man on that ship who will have to read them.' },
    ask: 'It is enough. There is an inspector up there who hates her, and he eats alone. Put it all in the crate that goes up to him from the market. She has had the same thought, though. There are hunters on you, and they followed you to my door. See to them first. Quietly, this is a respectable street.',
    done: 'I watched it from the roof with both my sisters. She waved. She thought they were cheering. ...We will be getting a new one. He has been told to sign nothing, spend nothing and touch nothing. It is the best government we have ever had.',
    steps: [
      { kind: 'hunter', who: ['sill', 'otto'], fewer: ['marker', ['sill']], at: [-190, -176], task: 'Pay the hunters off, or see to them' },
      { kind: 'work', quiet: true, at: [{ x: 6, z: -30, r: 3.2, what: 'slipin', time: 3 }], task: 'Slip it all into the inspector\'s crate, by the lift' },
      { kind: 'fall', at: SHOW.at, wait: 'Go and stand in the market', task: 'Be one more face in the crowd, and watch' },
      { kind: 'back', task: 'Back to the woman with the keys' },
    ],
    choice: { title: 'THE OTHER BOOK', lines: ['There was a second book in her desk. It is a list of everybody in the city who ever told her anything, and what for.', 'Some did it for money. Most of them did it for a blanket, or a name taken off another list.'],
      options: [ { key: 'burn', side: 'light', label: 'BURN IT', line: 'It takes a long time to catch, in this rain. Nobody asks you what it was.' },
                 { key: 'pin', side: 'dark', label: 'PIN IT TO THE BOARD', line: 'By morning there are forty empty rooms in the stacks. Nobody says where they went.' } ] } }),
];

/* once she has gone: fewer soldiers with less to do, and what people say */
export const AFTER = {
  threat: Object.fromEntries(['market', 'avenue', 'sinks', 'docks', 'old', 'stacks', 'guild', 'odds', 'seat'].map(d => [d, { tier: 1, n: 2, foes: ['blaster', 'grunt'], first: 6, rest: 50, calm: true }])),
  beats: [0, 2, 5, 6, 9, 14],     // of BEATS: the ones who still walk
  sights: { dry: 'It rains here now, like everywhere else. People still stop and look up, and get it in the eyes, and laugh.', pumps: 'There is a pale square on the wall where the notice was. The pumps have been running so long that nobody hears them any more.' },
  say: { cook: ['Eleven months in the dry, and now look at it. Rain in the broth. I have never sold so much of it in my life.', 'You can see the sky from here. I had forgotten which way up it went.'],
    hunter: ['Nobody has paid any of us since she went up the light. We are thinking of taking up something honest. It is a short list.', 'The new governor asked us not to bother him. So we do not. He sent a fruit basket.'] },
};
// (the pump house, for whoever wants to listen to it run)
export const PUMPS_AT = [PUMP.x, PUMP.z];

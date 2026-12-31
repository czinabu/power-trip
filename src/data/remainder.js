// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE REMAINDER: Auditor Marrow's own ship, and the last mission of the war (docs/level-design.md, "The last page"). Where everything stands, how the
   stacks move, who gets you aboard, and what everybody says, as plain data. world/zones/remainder-kit.js makes what you walk on out of this,
   remainder-sets.js draws her, game/remainder.js plays it.

     · FOUR DOORS IN ONE SHIP: the dock, the shutter, the hall, the guard outside her room. Each of the eight worlds has somebody who can help with one of
       them (GIFTS), two worlds to a door. Whoever you have set free is there. Where nobody is, you do it by yourself.
     · THE HALL OF FILES: eight stacks, one to a world, sixty metres of shelf that roll from side to side on rails. When a file is called for they all roll
       at once, and the way through is somewhere else. Nothing here can crush you: a gap moves and takes you with it.
     · THE FILE is a thin book on her desk. There is no copy. You burn it, or you carry it out, and the way back is not the same.

   x is east, z is south, metres. You come in at the stern (south) and walk toward the bow. Edit the words freely. */
import { WAR } from './marrow.js';

export const SIZE = 480, KEY = 'remainder', QUEST = 'page';
export const NEED = 4;   // how many worlds have to be free before anybody can get you aboard

/* ---------------- THE SHIP ---------------- */
export const WIDE = 40;   // half as wide as her rooms are
export const DOCK = { z0: 128, z1: 190, h: 24 }, DESKS = { z0: 97, z1: 128, h: 13 }, HALL = { z0: -104, z1: 97, h: 34 }, READING = { z0: -150, z1: -104, h: 26 }, OFFICE = { z0: -186, z1: -150, x: 17, y: 1.6, h: 18 };
export const SHUTTER = { x: 0, z: 128, w: 6, h: 9 }, CHALK = { x: -25, z: 128, w: 2.6, h: 4.4 };   // (half as wide, and how high)
export const ARCH = { w: 7, h: 9 };   // the way from the desks into the hall, and from the hall into the reading room
export const STEPS_UP = { z: -150, n: 4, deep: 0.9, x: 8 };   // up to her room
export const DESK = { x: 0, z: -174, reach: 4.2 }, LAMP = [1.5, -173.9], BOOK = [0, -173.7];
export const PAD = { x: 17, z: 170 };

/* THE STACKS, one to a world, in the order of the war. z: its middle · deep: half as deep as it is · h: how high · half: how long each of its two carriages is, half */
export const STACK = { deep: 3, h: 14, half: 30, gap: 4.6, first: 80, every: 24, hold: 9, roll: 3.4 };
export const ROWS = WAR.map((w, i) => ({ id: w.id, i, z: STACK.first - i * STACK.every }));
/* where the way through each of them is, one call after another (m from the middle) */
const WAYS = [[-16, 14, -4, 20], [12, -18, 18, -8], [-20, 6, -12, 16], [18, -10, 8, -20], [-6, 20, -18, 10], [16, -14, 20, -4], [-18, 10, -8, 18], [8, -20, 14, -12]];
export const ROUND = STACK.hold + STACK.roll;
const ease = (k) => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
/* the hall's own clock: { t, open: the moment they were all rolled into one line, or null, k: how far each is closed (0 open, 1 shut), fell: the moment each
   went over (the fire), or null } */
export const CLOCK = { t: 0, open: null, k: ROWS.map(() => 0), fell: ROWS.map(() => null) };
export function resetClock(){ CLOCK.t = 0; CLOCK.open = null; CLOCK.k.fill(0); CLOCK.fell.fill(null); }
const wayAt = (i, t) => { const n = Math.floor(t / ROUND), u = t - n * ROUND, L = WAYS[i], a = L[n % L.length], b = L[(n + 1) % L.length]; return a + (b - a) * ease((u - STACK.hold) / STACK.roll); };
/* the way through stack i now: { x: its middle, w: half as wide as it is, move: true while it rolls } */
export function gapOf(i, C = CLOCK, out = {}){
  const t = C.open == null ? C.t : Math.min(C.t, C.open), k = C.open == null ? 0 : ease((C.t - C.open - i * 0.32) / 2.6);
  const x = wayAt(i, t); out.x = x * (1 - k); out.w = STACK.gap * (1 - ease(C.k[i])); out.move = C.open == null ? C.t % ROUND > STACK.hold : k > 0 && k < 1; return out;
}
export const nextCall = (t) => STACK.hold - t % ROUND;   // (s until they roll again; less than nothing while they do)

/* what is called for as they roll. {w}: the world of the stack that is wanted */
export const CALLS = ['{w}. PAGE NINETEEN.', '{w}. EVERYTHING BEFORE THE FIRE.', '{w}. THE SECOND COPY. THERE IS NO SECOND COPY.', '{w}. PERSONS, MISSING.', '{w}. PERSONS, FOUND.', '{w}. GRAIN, SHOES AND BELLS.', '{w}. WHO SIGNED FOR IT.', '{w}. THE ONE WITH THE STAIN.'];

export const STACKS = ['THE STACKS MOVE', 'When a file is called for they all roll at once, and the way through is somewhere else. If you are in it, it takes you along.'];

/* ---------------- WHO GETS YOU ABOARD ---------------- */
/* door: which of the four they help with · at: [x, z, facing] · card: the galaxy map · say: over your comlink, as you get to it · small: if you stop and talk · out: as you come back past them */
export const DOORS = ['dock', 'shutter', 'hall', 'guard'];
export const GIFTS = {
  kesh:     { door: 'dock', at: [-9, 133.5, 0.5], card: 'The night watch have got themselves put on her dock, in the right coats.', say: 'Kesh garrison, on loan. We have the dock tonight. All quiet, nothing to report.',
    small: ['Our coats, their buttons. Nobody looks at buttons.', 'The other lot have been sent to guard a cupboard. It is a very good cupboard.'], out: 'All quiet. Nothing to report. Go on, get in.' },
  orvane:   { door: 'dock', at: [-21, 166, 0.9], card: 'The pirates are going past her bow with everything lit, so half of her guard is up at the front, looking.', say: 'Look out of the front, all of you! There, look, pirates! ...Not you. You go in at the back.',
    small: ['I rang the bell, and they all came. I have not enjoyed anything so much since the money ran off.', 'He says that he is not stealing. He says that he is looking after it.'], out: 'They have got her second anchor. I did not ask what for.' },
  kheldar:  { door: 'shutter', at: [8.6, 122.5, 2.6], card: 'The woman with the keys has got one for the shutter.', say: 'A door is only a wall that somebody was told about. Come up to it. It will open.',
    small: ['Four hundred and six keys on this ring, and I have never been given one of them.', 'Hers was in her other coat. People always have another coat.'], out: 'Leave it open behind you. I like to see them look at it.' },
  vorran:   { door: 'shutter', at: [-20.6, 131.4, 0.2], card: 'She was plated on Vorran. There is a chalk line on the wall beside the shutter, and nothing behind it.', say: 'One bulkhead, port side. Out. It is chalked. We chalked all of them, to be on the safe side.',
    small: ['Eleven years ago somebody on the night shift thought: you never know. I have the page.', 'Bad steel. It is a terrible thing. You could cut it with a word.'], out: 'I have put the hole down as ventilation.' },
  jakku:    { door: 'hall', at: [12, 91, 2.9], card: 'Four hundred old droids have hired themselves out to push her shelves. They push them for you now.', say: 'They have wanted something to carry for eight years. I have asked them to stop pushing for a bit. Look up the middle.',
    small: ['She pays them in oil. They asked me what they should do with it. I told them, drink it slowly.', 'Mind the step. They will tell you as well.'], out: 'They say good evening. They all say it. Give them a minute.' },
  thane:    { door: 'hall', at: [-31, 91, 0.6], card: 'There is a rope along the roof of her, from one end to the other. It has been oiled.', say: 'Nobody looks up, not even here. There is a rope over your head. It goes the whole way.',
    small: ['A roof that long, and she had put nothing on it. It seemed a waste.', 'I came along it twice, to be sure of it. I am seventy-one.'], out: 'I will take the rope in after you. It is a good rope.' },
  tessaril: { door: 'guard', at: [-20, 39, 1.4], card: 'The cook made the guard\'s supper. Two of the watches in the hall are asleep in it.', say: 'I did their supper. It was very good soup. Go quietly past the ones who had seconds.',
    small: ['Two thousand and eleven bowls I used to do. Forty is a holiday.', 'They will wake up tomorrow, and they will feel wonderful.'], out: 'One of them has just asked me for the recipe. In his sleep.' },
  vell:     { door: 'guard', at: [-31, -100, 1.2], card: 'The weather officer gave her a course: fair, with sunshine. It goes through the middle of a storm, and in the middle of a storm her lamps go out.', say: 'I have told them that it is fair, with sunshine. It will get dark in a minute. It does not trouble you, does it, the dark?',
    small: ['It is the second forecast that I ever got wrong on purpose. It gets easier. I do not like how much easier.', 'It comes about every quarter of a minute. I have checked it. I have checked it twice.'], out: 'Clearing from the west. ...That one is true.' },
};
export const helpers = (free, door) => free.filter(z => GIFTS[z] && GIFTS[z].door === door);
export const aboard = (free) => free.length >= NEED;

/* ---------------- WHO IS NOT ---------------- */
const T = 'blaster', G = 'grunt', S = 'sniper', O = 'officer', B = 'brute', D = 'duelist';
export const FOES = {
  dock: { foes: [T, G, T, O, G, T], fewer: [T, G, T], at: [[-6, 146], [8, 142], [0, 134], [-16, 150], [22, 150], [12, 134]], tier: 2 },
  alarm: { foes: [T, T, G], at: [[-7, 118], [7, 118], [0, 112]], tier: 2 },   // (they come out as the shutter goes up, if you had to lift it)
  purge: [[D, T, D], [T, D, B, D, T]], purgeAt: [0, -132], tier: 3, dark: { every: 14, last: 6 },
  chase: [[T, G, T], [D, T, D]],
};
/* THE WATCH in the hall: between which stacks, who, and whether the cook has been round (soup) */
export const POSTS = [
  { id: 'first', in: [-38, 61, 38, 75], foes: [T, G, T], tier: 2, at: [[-14, 68], [12, 70], [2, 64]] },
  { id: 'second', in: [-38, 13, 38, 27], foes: [T, S, G], tier: 2, at: [[-22, 20], [20, 22], [0, 16]], soup: true },
  { id: 'third', in: [-38, -35, 38, -21], foes: [G, B, T], tier: 3, at: [[16, -28], [-12, -26], [0, -32]] },
  { id: 'fourth', in: [-38, -83, 38, -69], foes: [T, O, G, T], tier: 3, at: [[-18, -76], [18, -74], [4, -80], [-6, -72]], soup: true },
];
/* …and the ones on her dock, if nobody has seen to them */
export const DOCK_POST = { id: 'dock', in: [-38, 130, 38, 187], tier: 2, near: 90 };
/* where the shelf of each world is read from: a stand, by the wall, in front of its stack */
export const standAt = (i) => [i % 2 ? 33 : -33, ROWS[i].z + STACK.deep + 2.2];
/* the rope along the roof of her (Thane): where it is tied, and where it comes down */
export const ROPE = { a: [-31, 3.1, 90], top: [-31, 24, 80], b: [-31, 2.9, -108], slow: 8, speed: 25, lift: 1.7 };
export const POST = { see: 26, near: 60, drop: 110, rest: 400, fall: 4 };

/* ---------------- A SHELF FOR EACH WORLD ---------------- */
/* what is written there of what was done. F at the end of each stack. Free or not, it is all in here */
export const SHELVES = {
  orvane:   ['ORVANE. GRAIN, SHOES AND BELLS', 'They took the bells first. There is a receipt for each one, by weight, and under every weight somebody has written down what it used to sound like. That was not asked for.'],
  kesh:     ['KESH. PERSONS, LENT', 'Two thousand and forty men, issued. Beside each number, in another ink, a name. It must have taken her a winter.'],
  kheldar:  ['KHEL DAR. DOORS', 'Every door in the city that was ever locked from the outside, and for how long. The longest is nine years. It was a cupboard.'],
  thane:    ['THANE. WHERE THEY WERE LAST SEEN', 'A drawing of the wood, with a cross for everybody who was taken out of it. She has gone over some of the crosses, and made them into trees.'],
  tessaril: ['TESSARIL. BOWLS', 'Two thousand and eleven, every day, for eleven years. In the margin, once: they do not give them spoons.'],
  vell:     ['VELL. THE WEATHER', 'Each order for sunshine, and what came. Pinned to it, a list of the boats that went out because it said sunshine.'],
  vorran:   ['VORRAN. HANDS', 'Not how many people. How many hands. The two numbers ought to come out even, and they do not.'],
  jakku:    ['JAKKU. ONE BATTLE', 'Four thousand ships\' names, and nobody has ever crossed one out. This was asked for eleven times, from above, and eleven times it was sent back: STILL COUNTING.'],
};

/* ---------------- HER ---------------- */
export const NAME = 'AUDITOR MARROW', SPEAKER = 'THE SHIP';
export const HERS = {
  jedi: 'There is a list of you with ten thousand names on it, and a date against each one. Yours has a date. I do so dislike it when a date is wrong.',
  mando: 'I looked for you in four hundred ledgers. You are in all of them. You are always down as a cost.',
  trooper: 'You are down twice. Once as lost, and once as equipment. I have corrected the second one.',
  six: 'Twelve beds, with nobody in them. I have thought about that since. Nobody makes a bed that badly who has not just climbed out of it.',
};
export const TALK = {
  before: ['You are eleven minutes later than I had you down for. Sit, if you like. Nobody ever does.', 'Eight hundred thousand files, and every one of them is wrong. Somebody rounded up. Somebody was ashamed.'],
  after: ['That one is right. It is the only one that I ever finished. What was done to those people, all of it. And then what you did.', 'There is no copy. They would have read it, and said well done, and then gone back to every one of those places with a ship. So I stopped sending it.', 'I only count things. It is not for me to say what they come to.'],
};
export const CHOICE = { kicker: 'THE ONLY COPY', title: 'WHAT IT COMES TO', lines: ['It is thinner than you thought, and it is quite heavy.', 'If it burns, nobody will ever be able to go back and hurt them for it. If it leaves this room, people will know what was done to them, and that it stopped.'],
  hint: 'Both of them end the war.',
  options: [{ key: 'burn', label: 'BURN IT', line: 'Hold it to her lamp. Keep every one of them safe, and never be thanked.' }, { key: 'carry', label: 'CARRY IT OUT', line: 'Put it inside your coat and run. Everybody ought to know.' }] };
export const AFTERWARD = {
  burn: ['Mind your sleeve. ...Dear me. It has got as far as the curtain. This ship is made of paper, you know.', 'I shall put it down as the wiring. That will be the first thing I ever wrote that was not so. Go along. I have to see to my coat.'],
  carry: ['Then you will have to run. I am obliged to ring this, and I have never once not done what I was obliged to.', 'I ring it slowly.'],
};
/* THE WAY OUT. pace: how fast somebody has to be to get to each stack before it shuts, m/s · grace: s on top of that · late: s that somebody holds one for you */
export const OUT = { pace: 7.4, grace: 6, shut: 2.4, late: 7, prop: 0.42, wheel: 2.2, fire: 9, near: 22, home: 152 };   // (fire: how fast it comes, m/s · near: it is never nearer than this to the last of you · prop: how far a stack is closed while somebody holds it · wheel: s to wind one open by hand)
export const RUN = {
  bell: ['ALL HANDS. SOMEBODY HAS TAKEN A BOOK OUT.', 'CLOSE THE STACKS. ALL OF THEM. FROM THE FRONT.'],
  fire: ['ALL HANDS TO THE HALL. IT IS ONLY PAPER.', 'IT IS ALL PAPER.', 'ALL HANDS AWAY FROM THE HALL.'],
  held: 'SOMEBODY IS HOLDING IT OPEN',
};
/* THE LAST PICTURES: her ship from outside, and what is said over it */
export const LAST = {
  burn: [['SHIP', 'PERSONS ABOARD, ALL OFF. FILES ABOARD, NONE.'], ['HER', 'Cause of fire, wiring. Persons to blame, none.'], ['HER', 'Is anything missing? No. ...It says here that nothing is missing.']],
  carry: [['HER', 'It was in this room, and now it is not. I could not say who had it. I was counting.']],
};
/* …and each of them reading their own page of it out, to whoever is in the kitchen */
export const READ = {
  orvane: 'It has the bells in it. It has what they sounded like. Who would have written that down?',
  kesh: 'It is our names, sir. All two thousand and forty. She has spelled mine right.',
  kheldar: 'Nine years, it says. I had thought that nobody but me was counting.',
  thane: 'She has made some of the crosses into trees. Those are the ones who came home.',
  tessaril: 'They do not give them spoons. That is all it says. I read that one twice.',
  vell: 'Here are the boats that went out because I said sunshine. I shall learn them. It is only forty names.',
  vorran: 'Four hundred people, and seven hundred and ninety-one hands. It is right. I checked.',
  jakku: 'Still counting, it says. Well. So am I.',
};
export const END = {
  burn: ['NOBODY IS LOOKING FOR YOU', 'Nobody ever was. It says so. The worlds you freed are safe, and not one of them can say why.'],
  carry: ['PEOPLE KNOW', 'It is being read out loud, in kitchens, on worlds that you have never been to. Somebody always asks who carried it. Nobody has written that down.'],
};
/* the galaxy map */
export const CARD = {
  near: ['Marrow\'s ship, the Remainder', 'She keeps the only copy of her file aboard, and she is on the last page. Nobody can get you onto her yet. Set more worlds free, and there will be enough people who know a way in.'],
  ready: ['Marrow\'s ship, the Remainder', 'She has one page left to write, and there is no copy.'],
  burn: ['The Remainder, burned out', 'Her file went first. Nobody will ever know what you did, and nobody will ever come back for it.'],
  carry: ['The Remainder, with one book missing', 'What was done to those worlds is being read out loud, all over the galaxy. She has never said who took it.'],
  alone: 'Nobody can help you with this one.',
  aboard: 'Auditor Marrow is aboard her ship, out in deep space, with one page left to write.', kept: 'This is the only copy, and you have it.',
  doors: { dock: 'Her dock', shutter: 'The shutter', hall: 'The hall of files', guard: 'The guard at her door' },
};
export const TASKS = { dock: 'Get off the dock, and through the shutter', hall: 'Go through the eight stacks, to the far end of the hall', guard: 'Beat the Purge, outside her room', desk: 'Go up to her desk', burn: 'Walk out, the way you came', carry: 'Run. Get to the dock with the book before they shut' };
/* the quest it is played as (game/zone-quests.js: `mission`, it begins by itself as you land). Each step's kind is game/remainder.js's own */
export const LIFE = {
  threat: { dock: { tier: 0 }, desks: { tier: 0 }, hall: { tier: 0 }, reading: { tier: 0 }, office: { tier: 0 } }, cap: { low: 8, medium: 10, high: 12 }, secrets: [],
  quests: [{ id: QUEST, mission: true, kicker: 'THE REMAINDER', title: 'THE LAST PAGE', giver: { name: SPEAKER, at: [0, 170], voice: true }, ask: '', done: '',
    steps: [{ kind: 'rdock', task: TASKS.dock }, { kind: 'rhall', task: TASKS.hall }, { kind: 'rguard', task: TASKS.guard }, { kind: 'rdesk', task: TASKS.desk }, { kind: 'rout', task: TASKS.burn }] }],
};

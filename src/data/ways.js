// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WAYS OF FIGHTING: what the rank and file of each side do that nobody else does. Who wears which side's uniform is
   data/factions.js. The code is enemies/ways.js (who takes part, and what the AI asks of it) and one file a side in
   enemies/ways/.

   THE RULES EVERY WAY KEEPS
     · it shows from across the room: a line on the floor, a light, a man on one knee. Never just a number that changed
     · it is told before it lands, and every hero has at least two answers to it
     · beating it pays: break one of them and the others stand open
     · it sits on top of what the enemy types already do (their health, their damage, their swings). A named foe, a
       duellist and a boss never take part, and a foe a mission has given something else to do is left to it

   A number given by difficulty is by(padawan, knight, master); [a, b] is anything between the two.

   tip: the card the first time a side does it in a run: how to beat it, in one sentence (the card holds no more)
   habit: how they carry themselves the rest of the time (enemies/ai.js)
     ring      m outside its reach a melee foe waits its turn at (the Empire's: data/enemies.js ENGAGE.ringPad)
     stalk     × its pace as it circles there        still     it waits without circling
     walkIn    a gunner doesn't sidestep at its range, it keeps coming to this many metres (0: it sidesteps)
     walkFire  m/s it keeps coming at while it aims and fires
     noCover   it never hides behind anything
     pace      × its pace, within paceIn m of you */
const by = (padawan, knight, master) => ({ padawan, knight, master });

// a hero with a squad round them is left alone for longer between a side's moves: + this share of the pause for each
// squadmate standing within `near` m, up to `most` of them
export const WITH_SQUAD = { each: 0.2, most: 3, near: 20 };

export const WAYS = {
  /* THE PURGE hunts in pairs. Two of them run round to your two sides, plant, and charge through you at once, down the
     red lines. Answers: break either one (a cut, a shot, a shove, a parry) and the other loses its nerve · step, roll or
     jump off the line and they run into each other · put a wall at your side and there is no room for one */
  purge: {
    col: 0xff3a2a, css: '#ff6a5a',
    tip: ['THEY HUNT IN PAIRS', 'Break either one and the other loses its nerve, or step off the red line and they run into each other.'],
    habit: { ring: 2.4, stalk: 1, walkIn: 6, walkFire: 1.6, noCover: true },
    first: 2.5,               // s in reach of you before the first hunt...
    every: by([8, 11], [6, 8.5], [4.5, 6.5]),   // ...and between one and the next
    again: 2,                 // s before it tries again, when a pair couldn't get round you
    reach: 24,                // m: how far off a pair can be picked from
    side: [6.5, 5.2, 8], pace: 1.55,   // m out to your side they plant (the first there is room for) · × their pace getting there
    closeT: 4.5, rocked: 1.6, patient: 1.4,   // s they have to get round · to get over being hit on the way, between the two of them · with no room for them where you stand, before they give it up
    near: 1.4,                // m from its place counts as there
    square: 2.62, loose: 2,   // rad apart round you: set (150°) · good enough once the time is up (115°)
    band: [4.5, 9],           // m from you either may plant at
    hold: 14,                 // m: everyone else this close holds its blow while a pair is on you
    charge: { tell: 1, lockAt: 0.72, speed: 22, over: 5.5, hitR: 1.05, dmgMul: 0.8, miss: 1.1, wall: 1.6 },   // (enemies/tactics.js: the lancer's lunge with other numbers. wall: s it reels when it runs into one)
    nerve: 1,                 // s the partner of a broken one stands open
    crash: { r: 1.5, open: 2.4, hurt: 0.3 },   // run into each other: m apart · s they reel · share of their health it costs
    /* (front: their brute or shield trooper, on every side that puts him to use: enemies/ways/front.js. reach m he can be from where he is wanted ·
     pace × his · fight m from you he stops standing there and fights · say what is shouted) here he walks up to `at` metres in front of you and has the next turn,
     and the pair takes your two sides from him. Knock him out of it on the way and they both lose their nerve */
    front: { reach: 18, pace: 1.35, fight: 3.4, at: 2.8, say: ['HOLD THEM THERE!', 'KEEP THEIR EYES ON YOU!', 'STAND IN THEIR FACE!'] },
    // their officer falls: no running. They come on faster and wide open, and hunt at once
    wild: { radius: 22, time: 5, pace: 1.35, next: 0.5 },
  },

  /* THE HOLLOW CHOIR sings. They walk at you and never take cover. One stands back, arms raised, and sings: a thread of
     light to each of the ones round it, who take half of every blow and will not fall. Beaten, they hang in the light, and
     get up again if the song goes on. Answers: hurt the singer, shove, pull or stagger it, and the song breaks: the ones
     hanging drop dead and the rest reel · run (dash, jet, slide) through a thread to cut it · drag one out of the light */
  choir: {
    col: 0xb06aff, css: '#c99aff',
    tip: ['SILENCE THE SINGER', 'Nobody its light holds will fall: hit the singer hard, or shove it, and they all drop, or run through the light to cut it.'],
    habit: { ring: 1.4, stalk: 0.8, still: true, walkIn: 5.5, walkFire: 1.3, noCover: true, pace: 0.62, paceIn: 15 },
    song: {
      first: 2, every: [5, 8],   // s before the first, and from the end of one to the next
      min: 3, gather: 11,       // it takes this many of them (the singer too) this close together (nearer than it can reach: they walk on while its arms go up)
      sight: 20,                // m from you a song can start at
      tell: 0.8,                // s the arms take to go up, and the note to swell
      thread: 0.25, most: by(3, 4, 5), reach: 13, snapAt: 15,   // s between threads · how many · m to start one (from the back to the ones at your throat) · m that breaks one
      ward: 0.5,                // × the damage the held take
      rise: 4, riseHp: 0.35,    // s one hangs before it gets up (once each) · with this share of its health
      breath: 14, winded: 1.6,  // s a song lasts · s its singer stands open after it
      breakAt: 0.18,            // the song breaks when the singer has lost this share of its health to it
      silenced: 1.8, reel: 1.4, // s the singer and the ones it held stand open when it is broken
      cross: { r: 0.8, speed: 3.6, reel: 0.7, gap: 6 },   // a hero crossing a thread this close (m), this fast (m/s) cuts it · s the held one reels · s before it can be held again
    },
    front: { reach: 12, pace: 1.3, fight: 3.4, most: 2, at: 2.1, apart: 1, say: ['BEFORE THE VOICE.', 'STAND BEFORE HIM.', 'NONE SHALL PASS THE SONG.'] },   // the biggest of them, this many, stand this far in front of the singer, this far apart
    next: { officer: 0.6, singer: 2.6 },   // their officer falls: s before another takes a song up · when he was the one singing
  },

  /* THE TURNED fight the way your own squad does. One goes down on a knee and covers, the others run while he fires, and
     a man down is picked up. Answers: rush the one kneeling, or turn his fire back · catch them on the run · finish the
     man down, or hit the brother kneeling over him */
  turned: {
    col: 0xffa83a, css: '#ffc46a',
    tip: ['THEY FIGHT LIKE YOUR SQUAD', 'Rush the one on his knee while the others run, and finish a man who is down before a brother picks him up.'],
    habit: { ring: 3.2, stalk: 0.55 },
    bound: {
      first: 2, every: by([4, 6], [2.5, 4], [1.8, 3]),
      reach: 24, gun: [5.5, 19],   // m: who can take part · how far off the one covering may be
      tell: 0.6, shots: by(5, 7, 8), gap: 0.22, dmg: 0.4, spread: 0.05, open: 1.1,   // on one knee this long before the first bolt · then a stream · then he stands open
      breakAt: 0.3, broken: 1.2,   // the cover breaks when he has lost this share of his health to it · s he reels
      movers: 2, pace: 1.7, turn: [1.05, 1.75], at: [7.5, 10], sword: [4.5, 6], least: 5, time: 2.8, caught: 0.9,   // how many run · × their pace · rad round you, and m off, they make for (one with a blade: nearer) · m of a run it is, where there is room · s they have · s they stand open if the cover breaks
    },
    down: {
      share: by(0.45, 0.8, 1), early: 0.4,   // of the ones that would fall, how many go down on a knee instead · and the least share of that early in a run (it climbs with data/tactics.js RAMP)
      most: 2, grace: 0.5,      // at once · s before the finishing blow can land
      bleed: 6,                 // s before he goes by himself
      reach: 16, pace: 1.5, kneel: 2.2, stop: 10, off: 1.3,   // m a brother comes from · × his pace · s he kneels over him · damage that stops him · s he reels then
      hp: 0.45,                 // share of his health he gets up with (once each)
    },
    front: { reach: 14, pace: 1, fight: 3, at: 1.5, time: 2.6, run: 1.6, say: ['BEHIND THE SHIELD!', 'ON MY SHIELD, BROTHER!'] },   // a shield trooper: the one covering runs up behind him first (m behind · s he has to get there · × his pace)
    command: { radius: 24 },    // their officer falls: the nearest trooper this close takes it up. When that one falls too, the line breaks
  },

  /* THE DRILL fires by numbers. They march on a beat, form a rank, level their rifles together and fire down the line, one
     after another, on a count that speeds up. Answers: put any one of them down, or out of line, and the count breaks ·
     turn the bolts back on the beat, or run along the rank and stay ahead of it · drop the one with the antenna and every
     droid near it shuts down */
  drill: {
    col: 0x7ad8ff, css: '#9fe4ff',
    tip: ['BY THE NUMBERS', 'Put any one of the rank down and the count breaks, or drop the one with the antenna and they all shut down.'],
    habit: { ring: 3.2, stalk: 1, noCover: true },
    beat: { step: 0.3, halt: 0.25, pace: 1.75 },   // s they step, all together, and s they stand · × their pace on the step
    rank: {
      first: 2, every: by([3.5, 5], [2, 3.2], [1.5, 2.5]),
      reach: 26, min: 2, most: 5,   // m · droids in a rank
      at: 9.5, gap: 2,          // m from you · m between them
      form: 4.5, near: 0.7,     // s they have to form up · m from its place counts as there
      present: 0.8,             // s from LEVEL to the first shot
      passes: by([0.68, 0.52, 0.42], [0.54, 0.4, 0.3], [0.46, 0.33, 0.25]), shots: 13,   // s between one shot and the next, each time down the line (every other time, back up it) · the most in one count
      lead: [0.35, 0.75, 1],    // how much of your running each pass aims ahead of you by (1: all of it)
      flash: 0.25, dmg: 1,    // s a droid's eyes flare before its shot · × its damage
      breakAt: 0.4,             // a droid is out of line when it has lost this share of its health to it (or been knocked, shoved or put down)
      reload: 2.4,              // s they stand open after the last pass
      jitter: by(2.2, 1.8, 1.2),   // ...and when the count is broken
      again: 0.6,               // then the ones left close ranks and start over: s before they do
    },
    front: { reach: 20, pace: 1.4, fight: 3, at: 1.8, say: ['SHIELD TO THE FRONT.', 'COVER THE RANK.'] },   // a shield trooper, this far before the middle of the rank. Put him down and the count breaks
    off: { radius: 22, time: 3.2, boot: 0.6 },   // the one with the antenna falls: m · s they stand dead · s coming back up
  },

  /* THE PIRATES want what you are carrying. A shout, and the crowd comes at you all at once; under cover of it one of them,
     ringed in gold, goes for your pack. He has it, and he runs. Answers: hit the one in gold on his way in, parry his hand or
     step out of it · run him down (or shoot him) and what he took is yours again, and more · hurt their captain badly
     enough and his nerve goes, and when he runs they all do */
  pirate: {
    col: 0xffa030, css: '#ffc46a', gold: 0xffd84a,
    tip: ['THEY WANT YOUR PACK', 'The one ringed in gold is after it: hit him first, or run him down. Hurt their captain and they all run.'],
    habit: { ring: 1.4, stalk: 1.25, walkIn: 7, walkFire: 1.5, noCover: true },
    first: 2, every: by([9, 12], [7, 10], [5, 7.5]), reach: 24, min: 2,
    most: by(2, 3, 4),        // how many rush, the thief not counted
    /* they count first: all of them (data/lineups.js FOE_COST) against `hero` for each hero and `mate` for each squadmate near. No more
       than that, and nobody goes for your pack: the ones with blades back off to `at` metres and jeer, wide open */
    hang: { hero: 4, mate: 0.75, near: 20, most: 3, at: [8, 10], back: 2.4, pace: 1.35, jeer: 2.2, rush: 3.2, caught: 1.3 },   // how many · m off · s they have to get there · × their pace · s of it · m from one that is on him before he knows · s he stands open then
    jeer: 0.85,               // s they stand and shout first
    rush: { pace: 1.7, near: 2.8, time: 3.4 },   // × their pace · m from you they are in it, and fight as anybody does · the most s of it
    grab: { r: 1.9, tell: 0.5, reach: 2.7, dmg: 0.7, parried: 1.8, missed: 1.1 },   // m he starts his grab at · s his hand takes · m it reaches · × his blow · s he stands open when it is parried, and when it finds nothing
    loot: { pace: 1.2, time: 6.5, stop: 0.12, open: 1.8, heal: 0.16, within: 26 },   // × his pace, running with it · s till he is away with it · the share of his health that makes him drop it · s he reels · the share of yours you get back · m from it you can be
    nerve: { at: 0.45, radius: 24, time: [3, 4.2] },   // the captain's share of health left when it goes, once · m round him · s he runs
  },

  /* THE TRAPPERS want you whole. One swings a net round his head and the ring on the ground is where it comes down; the one in charge
     whistles up two hounds. Answers: walk out of the ring, hit him while he swings, or stand by his friends and let it have them ·
     caught, fight: every blow tears it · hit the one in charge while he whistles, or drop him after, and his hounds turn on the rest */
  trapper: {
    col: 0xc8e05a, css: '#d8f07a',
    tip: ['THEY WANT YOU ALIVE', 'Leave the ring before the net lands, or let it fall on them. Drop the one who whistles and his hounds turn on the rest.'],
    habit: { ring: 3, stalk: 1.35, walkIn: 0, walkFire: 0 },
    first: 2.5, every: by([8, 11], [6, 9], [4.5, 7]), most: by(1, 1, 2),   // s · s between nets · how many are in the air at once
    eyes: { near: 5, patience: 3.5 },   // the net waits until somebody else has you busy, this close (m) · s before he throws it all the same
    net: { least: 3.5, reach: 15, tell: 1.05, lock: 0.3, fly: 0.55, apart: 0.5, r: 2, open: 1, caught: 2.2,   // m from you he throws from · s he swings it · s before he lets go that the ring stops following you · s in the air · s between two of them · m across half the ring · s he stands open after · s one of his own is stuck
      hold: 2.6, tear: 0.75, pace: 0.06 },   // s you are in it · s each blow takes off that · the share of your pace you keep
    whistle: { first: 4, tell: 1.2, reach: 24, n: 2, most: 4, from: 13 },   // s before he thinks of it · s his fingers are in his mouth · m · hounds, and the most there are at once · m behind him they come out
  },
};

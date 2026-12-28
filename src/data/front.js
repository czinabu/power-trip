// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MOVING FRONT (game/front.js runs it; an objective of kind `front` in data/missions.js, or a sandbox battle).
//
// The battle is on the field, not on the skyline: two rows of soldiers face each other across every stretch of the map (LEFT,
// CENTRE, RIGHT) and shoot it out. Neither can shift the other. What moves the line is a hero:
//
//   EACH ROW OF THEIRS IS HELD TOGETHER BY ONE THING (FRONT.back), standing where you can see it:
//     officer   gives the orders, tucked in behind his men               reach him, or pick him off when he shows himself
//     gun       a heavy repeater behind bags, that pins your row          out of its arc, over it, or its own fire sent back
//     shield    a wall of light no bolt goes through (bodies and blades do)  walk through it and put the one holding it down
//   Bring it down and the row breaks: they run for the next line, and your men get up and take the ground. Kill the row itself and
//   it breaks as well, but while the thing stands more of them keep running up.
//   A STRETCH LEFT TWO LINES BEHIND ITS NEIGHBOUR is outflanked and pulls back on its own: go deep, or go wide.
//   THEY PUSH BACK where you are not, one stretch at a time, once a horn has told you where. Get there (or send two of the squad) and it
//   breaks on you, and your men go after it. Leave it and that stretch loses a line: never the first one, and never the mission.
//   WHEN EVERY STRETCH HAS GONE FAR ENOUGH the whole army goes, and you with it.
//
// A LINE YOU HOLD (FRONTS.x.hold) is the same battle the other way up: your men start in a trench and it is theirs that come, a stretch
// at a time and then two at once. Each stretch of theirs has so many pushes in it. Break them on the trench, or go out over the snow and
// bring down what sends them, and that stretch is done. One left alone falls back to the trench behind, and has to be taken back.
//
// This file is every number and every word, and FRONTS: where the lines are on each battle map.

export const FRONT = {
  /* ---------- how many, and who is real ---------- */
  men: [9, 9],            // to a row, on a stretch: [yours, theirs]
  behind: 4,              // of theirs already dug in on the line behind it
  few: 0.6,               // × those, on the lowest graphics setting
  near: 34, far: 42,      // m: one of theirs this near a hero is a whole foe (enemies/ai.js); past `far` he is a figure again (fx/crowd.js)
  ours: 15, oursFar: 19,  // m: the same for one of yours, whose body is only for show
  foes: 14, mates: 8,     // the most of each to have whole at once
  swap: 17, first: 18,    // m: with that many about, one further than this makes way for a nearer one · how much nearer a man counts who is pushing
  aimed: 78,              // m: one your sights are on is made whole that far out, so a long shot is a real one

  /* ---------- a row ---------- */
  gap: 1.9,               // m, at least, between two men's places
  band: 6.5,              // m either side of a line that a wall still counts as on it
  up: [1.8, 3.4], down: [1.2, 2.8],   // s a man is up shooting, and down behind what he's behind
  fire: [0.9, 2.1],       // s between a figure's shots while he is up
  pool: 7,                // how many more run up to a row of theirs, one line, before there are none left to send
  refill: [2.4, 3.8],     // s between them
  loss: [5, 11],          // s between men who go down to the other row's fire, a stretch and a side: they are made up at no cost to the pool
  run: 5.6, flee: 6.6,    // m/s: running up · running for the next line
  taken: 0.55,            // the share of a row that has to be on the new line before it counts as taken

  /* ---------- one of theirs, whole, in his place in the row (enemies/line.js) ---------- */
  mind: 10.5,             // m: a hero this near is what he fights now, wherever his place is
  onHim: 3, touch: 3.2,   // of them who do at once, and m: closer than this he does whoever else has
  back: 19,               // m: and with him this far off again he goes back to it
  sees: 27,               // m he shoots at a hero from, one shot in `heroShot` (never more at once than any trooper: enemies/director.js)
  heroShot: 0.42,
  shot: [1.5, 3.1],       // s between his shots
  dmg: 0.55,              // × what one of his shots at your men does to a hero who gets in its way
  hurt: 5,                // s he forgets his place for after a hero has hurt him
  tough: 0.8, bite: 0.6,  // × a trooper's health, and × what he does to a hero: there are a lot of them

  /* ---------- your men's fire ---------- */
  theirHp: 3,             // what a shot of theirs takes off a whole foe: he notices it, and it is not what beats him
  tells: 0.55, after: 0.12,   // how many of their shots do tell on him · and once the line is won, and there is nobody left to shoot at but whoever comes for you
  hp: 40,                 // yours: a couple of bolts

  /* ---------- what holds a row together ---------- */
  officer: { type: 'officer', hp: 2.4, guard: { grunt: 2 }, off: 3.4, name: 'THE OFFICER', task: 'CUT THE OFFICER DOWN' },
  gun: { type: 'blaster', hp: 3.4, guard: { grunt: 2 }, off: -0.4, name: 'THE GUN', task: 'SILENCE THE GUN',
    arc: 62,              // degrees either side of straight ahead that it can be swung to
    reach: 36,            // m
    turn: 46,             // degrees a second it swings at: step across it faster than that and it can't follow
    burst: 7, rate: 0.13, rest: [1.5, 2.4],   // rounds, s between them, s between bursts
    tell: 0.7,            // s it settles on a hero before it opens up
    dmg: 0.5, spread: 0.035, speed: 27, onRow: 0.05,
    plate: 0.3 },         // × what a bolt from in front does to the man behind the plate (not one of its own sent back, nor a blast)
  shield: { type: 'phalanx', hp: 1.6, guard: { grunt: 1, blaster: 1 }, off: 1.4, name: 'THE SHIELD', task: 'GO THROUGH THE LIGHT · TAKE THE BEARER',
    ahead: 3.2, wide: 15, high: 3.4, bend: 0.5 },   // m in front of him it stands, how wide, how tall, how far round it bends (rad)

  wake: 46,               // m: the one on a line further back is there in person once a hero is this near (the line you face, always)

  /* ---------- it breaks ---------- */
  left: 1,                // or: this many of the row still standing, and nobody left to send
  rout: 4.5,              // s they run for (enemies/rout.js: a few give up)
  whistle: 0.7,           // s before your men are up and going
  flank: 5.5,             // s a stretch two lines behind its neighbour holds on

  /* ---------- they push ---------- */
  push: { first: 20, every: [22, 30], from: 1,   // s · from: lines taken in all before they do
    gather: 3, men: 6, group: { grunt: 4, blaster: 2 }, run: 6.4,
    hold: 13,             // s your row lasts with nobody there
    kills: [1.3, 2.3],    // s between those of yours it puts down meanwhile
    near: 15,             // m from the row that a hero counts as being there
    squad: 2, squadRate: 1.5,   // squadmates who can hold it without you, and s for each of theirs they put down
    beat: 1,              // of them left standing: the rest give it up
    away: 20 },           // m from every hero a stretch has to be for them to try it there

  /* ---------- the whole line goes ---------- */
  charge: { wait: 2.4, men: 13, time: 13, run: 6.6, blast: [0.5, 1.1] },   // s before it, men to a stretch, the longest it takes, their pace, s between shells
};
FRONT.battery = { type: 'officer', hp: 4, guard: { grunt: 2, blaster: 2 }, off: 1.2, name: 'THE GUN', task: 'TAKE THE GUN · BRING ITS CAPTAIN DOWN' };   // a big gun already there (the map's own), and the man giving it its marks
FRONT.kinds = { officer: FRONT.officer, gun: FRONT.gun, shield: FRONT.shield, battery: FRONT.battery };

// the words it says (WORDS.x: a string, or one a hero, or [banner, line])
export const FRONT_WORDS = {
  first: { jedi: ['THEY FOLLOW YOU', 'Break what holds their line together, and your men take the ground.'],
           mando: ['THEY FOLLOW YOU', 'Break what holds their line together, and the clan takes the ground.'],
           trooper: ['THEY FOLLOW YOU', 'Break what holds their line together, and the company takes the ground.'] },
  up: (s) => s + ' MOVES UP',
  flanked: (s) => s + ' IS OUTFLANKED · THEY PULL BACK',
  push: (s) => ['THEY\'RE PUSHING ' + s, 'Get there, or let the squad hold it.'],
  held: (s) => s + ' HOLDS · THEY BREAK',
  lost: (s) => s + ' FALLS BACK',
  charge: ['THE WHOLE LINE GOES', 'Go with them.'],
  hud: { ahead: 'YOUR MEN ARE MOVING UP', wait: 'THEY\'RE RUNNING', push: (s) => 'THEY\'RE PUSHING ' + s + ' · GET THERE, OR LET THE SQUAD HOLD IT', there: (s, n) => 'HOLD ' + s + ' · ' + n + ' OF THEM LEFT',
    charge: 'ALL THE WAY TO THE GATE', lines: (n, of) => 'LINE ' + n + ' / ' + of },
  // a line you hold
  hold: {
    first: { jedi: ['THEY WILL COME ALL ALONG IT', 'Be where they push. Or go out and cut down who sends them.'],
             mando: ['THEY WILL COME ALL ALONG IT', 'Be where they push. Or go out and drop who sends them.'],
             trooper: ['THEY WILL COME ALL ALONG IT', 'Be where they push. Or go out and drop who sends them.'] },
    up: (s) => s + ' IS HELD · THEY PULL BACK',
    back: (s) => s + ' TAKES THE TRENCH BACK',
    sent: (s, n) => n ? 'ONE ATTACK FEWER ON ' + s : 'NOBODY LEFT TO SEND THEM AT ' + s,
    push: (s) => ['THEY\'RE COMING AT ' + s, 'Get there, or let the squad hold it.'],
    lost: (s) => s + ' FALLS BACK · THEY HAVE THE TRENCH',
    hud: { push: (s) => 'THEY\'RE COMING AT ' + s + ' · GET THERE, OR LET THE SQUAD HOLD IT', wait: 'TAKING IT BACK', charge: 'THE TRENCH IS HELD',
      lost: (s) => 'TAKE ' + s + ' BACK · CUT THE OFFICER DOWN', next: (n) => n ? 'HOLD THE TRENCH · ' + n + (n === 1 ? ' ATTACK' : ' ATTACKS') + ' TO COME' : 'THEY\'RE PULLING BACK' },
  },
  // shouted by a man near you
  cries: { go: ['UP! UP! GO!', 'WITH THE GENERAL!', 'TAKE THE RIDGE!', 'MOVE! THEY\'RE RUNNING!', 'FORWARD!'],
           mando: ['UP! UP! GO!', 'THIS IS THE WAY!', 'TAKE THE RIDGE!', 'MOVE! THEY\'RE RUNNING!', 'FORWARD!'],
           back: ['BACK! GET BACK!', 'WE CAN\'T HOLD IT!', 'TOO MANY OF THEM!'],
           hold: ['HERE THEY COME!', 'HOLD THE LINE!', 'STEADY!'] },
};

/* WHERE, on each battle map. ahead: which way along z your men go (-1: south) · stretches: { name, x: [from, to] } · ours, theirs: the z of each
   line, first to last (yours is one longer: the last is where the charge ends) · back[line][stretch]: what holds theirs, and
   where it stands · garrison: once the line is broken and the rest of the mission is fought, where each stretch's men are kneeling:
   [objective after it, or the objective's own `men`][stretch] = [[x, z, yaw, up], …] (yaw: Math.PI looks south · up: 1, he is on his feet, behind bags a kneeling man can't see over)
   tries: how many times they have to have pushed before the army goes · away: m a push keeps off the heroes, if not FRONT.push.away
   men: how many, on a map too small for FRONT's: { men: [yours, theirs], behind, charge } · words: its own, over FRONT_WORDS · par: s
   a good run takes (data/medals.js) · places are as the map was laid out, like a mission's (world/spread.js moves them); lines and stretches are as it stands
   hold: a line yours defend. from: the line it begins on (0 is the one they fall back to) · pushes: how many each stretch gets (or a list, one a stretch) · first,
   every: s to the first, and between them · both: after this many they come two at a time · stand: s a stretch lasts with nobody there ·
   near: m from the row that counts as there · relief: with their officer down there is one attack fewer, not none, and s until the next officer ·
   after: s between the last of it and the objective ending · groups: who comes, the first push, the second… (the last one repeats) */
// whose men a front of the Jedi's is: his own squad's look unless it says so (`look`). Kast's are the old legion's, in its blue
export const FRONT_LOOKS = {
  legion: { cloth: 0x2f63c4, flag: [0x2f6fd0, 0xf2f4f8, 'legion'] },
  door: { cloth: 0x8f9296, door: true, flag: [0x3a4048, 0xf4c02c, 'door'] },   // the Doorkeepers (allies/kit.js has the last word on both)
};
export const FRONTS = {
  grassland: {
    ahead: -1,
    story: { jedi: ['legion', 'door', 'legion'] },   // (whose men hold each stretch in the Jedi's own story: the Doorkeepers have the middle)
    stretches: [{ name: 'THE LEFT', x: [-56, -23] }, { name: 'THE CENTRE', x: [-19, 12] }, { name: 'THE RIGHT', x: [15, 50] }],
    ours: [41, 20, 0, -18, -38], theirs: [16, -4, -22, -47], rear: -58,
    stops: [[24.5, 16.4], [-36, -7], [-4, -24]],   // where the heroes' own routes lead (data/routes.js): one of theirs a line, three is all there is room for
    need: 3,   // lines each stretch has to take before the whole army goes
    back: [
      [{ kind: 'gun', at: [-40, 16] }, { kind: 'officer', at: [-4, 14] }, { kind: 'shield', at: [24.5, 16.4] }],
      [{ kind: 'officer', at: [-36, -7] }, { kind: 'shield', at: [2, -6] }, { kind: 'gun', at: [34, -5] }],
      [{ kind: 'shield', at: [-38, -23] }, { kind: 'gun', at: [-4, -24] }, { kind: 'officer', at: [34, -26] }],
    ],
    garrison: [
      // HOLD THE GATE: the middle one is yours, and they have the two at the sides
      [[[-27.4, -38, 2.4], [-23.4, -36, 2.8], [-18.4, -35.6, -2.9], [-13.8, -37.6, -2.4], [-21, -33.4, 3.1]],
       [[-10.4, -33.2, 2.8], [-8.2, -31.6, 2.9], [8.6, -31.8, -2.9], [10.8, -33.4, -2.8]],
       [[27.4, -38, -2.4], [23.6, -36, -2.8], [18.2, -35.6, 2.9], [13.8, -37.6, 2.4], [21, -33.4, 3.1]]],
      // LAST STAND: drawn in round the rise with you
      [[[-20, -27.4, 2.8], [-17.6, -29.4, 2.9], [-15, -31.4, 3], [-13.6, -28, 3]],
       [[-11.4, -25.6, 3.1], [6.6, -25.4, 3.1], [-2.2, -21.8, 3.14]],
       [[9.4, -31.6, -3], [12, -29, -3], [14.8, -31.2, -2.9], [17.4, -28.6, -2.8]]],
    ],
  },
  // HOTH: the forward trench, and the rear one to fall back to. Theirs dig in across no-man's land
  icefront: {
    ahead: -1,
    // in the Jedi's story and the trooper's, the left of it is the Doorkeepers' and the rest General Kast's own (whose: FRONT_LOOKS, one a stretch)
    story: ['door', 'legion', 'legion'],
    stretches: [{ name: 'THE LEFT', x: [-45, -15] }, { name: 'THE CENTRE', x: [-13, 13] }, { name: 'THE RIGHT', x: [15, 45] }],
    ours: [32, 11, 11], theirs: [7, -20, -47], rear: -60,
    par: 130,
    hold: { from: 1, pushes: 2, first: 9, every: [4, 7], both: 1, stand: 13, after: 1.6,
      groups: [{ grunt: 4, blaster: 2 }, { grunt: 5, blaster: 2 }, { grunt: 4, blaster: 2, phalanx: 1 }, { grunt: 5, blaster: 2, grenadier: 1 }, { grunt: 4, blaster: 2, lancer: 1 }, { grunt: 5, blaster: 2, brute: 1 }] },
    stops: [[-34, -21], [0, -21], [35, -21]],
    need: 2,
    back: [
      [{ kind: 'officer', at: [-30, 4.5] }, { kind: 'officer', at: [0, 5.5] }, { kind: 'officer', at: [30, 5.5] }],
      [{ kind: 'officer', at: [-35, -22] }, { kind: 'gun', at: [0, -22] }, { kind: 'shield', at: [35, -21] }],
    ],
    garrison: [
      // THE WALKER: they stay in the trench it is shelling
      [[[-34, 9.4, 3.14, 1], [-30, 9.4, 3.14, 1], [-26, 9.4, 3.14, 1], [-20, 12.4, 3.14, 1], [-15, 12.4, 3.14, 1]],
       [[-4, 11.4, 3.14, 1], [0, 11.4, 3.14, 1], [4, 11.4, 3.14, 1]],
       [[15, 12.4, 3.14, 1], [20, 12.4, 3.14, 1], [26, 9.4, 3.14, 1], [30, 9.4, 3.14, 1], [34, 9.4, 3.14, 1]]],
      // THE REAR TRENCH, with you, while the transports go (and for the duel)
      [[[-37, 35.4, 3.14, 1], [-29, 35.4, 3.14, 1], [-26, 35.4, 3.14, 1], [-20, 31.4, 3.14, 1], [-14, 31.4, 3.14, 1]],
       [[-9, 31.4, 3.14, 1], [9, 31.4, 3.14, 1]],
       [[14, 31.4, 3.14, 1], [20, 31.4, 3.14, 1], [26, 35.4, 3.14, 1], [29, 35.4, 3.14, 1], [37, 35.4, 3.14, 1]]],
    ],
  },
  // THE WHITE FIELD OF HOTH: the largest there is. Open ground, three stretches a run apart, and more men to a row
  whitefield: {
    ahead: -1, par: 260, hill: true,
    men: { men: [13, 12], behind: 6, charge: 16 },
    stretches: [{ name: 'THE RIDGE', x: [-86, -36] }, { name: 'THE OPEN SNOW', x: [-25, 25] }, { name: 'THE LAKE', x: [36, 86] }],
    ours: [62, 36, 10, -18, -52], theirs: [35, 8, -20, -60], rear: -70,
    stops: [[-54, 8], [2, -21], [62, 8]],
    need: 3,
    back: [
      [{ kind: 'officer', at: [-62, 35] }, { kind: 'gun', at: [0, 34] }, { kind: 'shield', at: [62, 35] }],
      [{ kind: 'gun', at: [-60, 8] }, { kind: 'shield', at: [3, 7] }, { kind: 'officer', at: [62, 7] }],
      [{ kind: 'shield', at: [-52, -21] }, { kind: 'officer', at: [2, -21] }, { kind: 'gun', at: [62, -21] }],
    ],
    garrison: [
      // the gate posts: a third of them at each way through the wall
      [[[-41, -70, 3.14], [-37, -69, 3.14], [-30, -69, 3.14], [-26, -70, 3.14]], [[-6, -70, 3.14], [-2, -69, 3.14], [2, -69, 3.14], [6, -70, 3.14]], [[26, -70, 3.14], [30, -69, 3.14], [37, -69, 3.14], [41, -70, 3.14]]],
      // the yard: in a wide ring, watching
      [[[-24, -80, 2.2], [-26, -86, 1.8], [-26, -92, 1.4], [-24, -98, 1]], [[-14, -77, 2.8], [-7, -76, 3], [7, -76, -3], [14, -77, -2.8]], [[24, -80, -2.2], [26, -86, -1.8], [26, -92, -1.4], [24, -98, -1]]],
    ],
  },
  // SALLOW REACH (the Jedi's After You: data/after-you.js), twice over the same ground, and a dozen men are all there are. First the sea wall in front
  // of the house is theirs to hold; then they come over it with you, to the landing. (look: whose men these are, FRONT_LOOKS)
  sallowYard: {
    ahead: 1, par: 95, look: 'door', men: { men: [6, 6], behind: 3, charge: 8 },
    words: { first: { jedi: ['TWELVE MEN AND A WALL', 'Be where they push. H calls all of them at once: tap WITH ME, hold HOLD THE LINE.'] },
      up: (s) => s + ' IS HELD · THEY PULL BACK', back: (s) => s + ' TAKES THE WALL BACK', lost: (s) => s + ' FALLS BACK · THEY HAVE THE WALL',
      hud: { charge: 'THE WALL IS HELD', lost: (s) => 'TAKE ' + s + ' BACK · CUT THE OFFICER DOWN', next: (n) => n ? 'HOLD THE SEA WALL · ' + n + (n === 1 ? ' ATTACK' : ' ATTACKS') + ' TO COME' : 'THEY\'RE PULLING BACK' } },
    stretches: [{ name: 'THE BOAT SIDE', x: [-28, -4] }, { name: 'THE PILE SIDE', x: [4, 28] }],
    ours: [-17, -9.8, -9.8], theirs: [-6, 10.4, 22.4], rear: 32, stops: [],
    hold: { from: 1, pushes: 3, first: 8, every: [5, 8], both: 2, stand: 14, after: 1.6, near: 8, relief: 15,
      groups: [{ grunt: 3, blaster: 1 }, { grunt: 3, blaster: 2 }, { grunt: 3, blaster: 2, lancer: 1 }, { grunt: 3, blaster: 2, phalanx: 1 }] },
    need: 2,
    back: [[{ kind: 'officer', at: [-16, -4] }, { kind: 'officer', at: [16, -4] }], [{ kind: 'officer', at: [-14.4, 12] }, { kind: 'officer', at: [14.4, 12] }]],
    garrison: [[[[-25, -10, 0, 1], [-21.6, -10, 0, 1], [-16.6, -10, 0, 1], [-14, -10, 0, 1], [-9, -10, 0, 1], [-6.6, -10, 0, 1]],
                [[25, -10, 0, 1], [21.6, -10, 0, 1], [16.6, -10, 0, 1], [14, -10, 0, 1], [9, -10, 0, 1], [6.6, -10, 0, 1]]]],
  },
  sallowLanding: {
    ahead: 1, par: 75, look: 'door', men: { men: [6, 6], behind: 3, charge: 8 },
    words: { first: { jedi: ['OVER THE WALL', 'A gun and a shield hold the landing. Bring them down and your men take it. Tap H, and they go in with you.'] },
      charge: ['THE LANDING IS OPEN', 'All of them. Go with them.'], hud: { charge: 'ALL THE WAY TO THE SHIP', ahead: 'THEY ARE COMING UP BEHIND YOU' } },
    stretches: [{ name: 'THE BOAT SIDE', x: [-28, -4] }, { name: 'THE PILE SIDE', x: [4, 28] }],
    ours: [-9.8, 7, 14], theirs: [10.4, 22.4, 31], rear: 33, stops: [[-14.4, 11.8], [14.4, 11.4]],
    need: 1, tries: 1, away: 14,
    back: [[{ kind: 'gun', at: [-14.4, 11.8] }, { kind: 'shield', at: [14.4, 11.4] }], [{ kind: 'officer', at: [-20.4, 24] }, { kind: 'officer', at: [20.4, 24] }]],
    garrison: [[[[-11, 13.4, 3.6, 1], [-13.6, 16.4, 4.4, 1], [-14.4, 20, 4.7, 1], [-13.4, 26, 5.2, 1], [-6.4, 10.4, 3.3, 1]],
                [[11, 13.4, 2.7, 1], [13.6, 16.4, 1.9, 1], [14.4, 20, 1.6, 1], [13.4, 26, 1.1, 1], [6.4, 10.4, 3, 1]]]],
  },
  // LONGWATER (the Jedi's The Open Door: data/open-door.js), twice over the same plain. First the dyke is yours to hold, a ship behind each stretch
  // of it; then the last of them is up, and the whole line goes the other way. `short`: with the thirty-one men who still have chips kept aboard
  // (the story's own choice), laid over the rest. more: the most a stretch can be sent when a ship behind another has gone
  longwaterHold: {
    ahead: -1, par: 150, look: 'door', more: 4,
    words: { first: { jedi: ['A SHIP BEHIND EACH OF THEM', 'Hold a stretch long enough and its ship gets away. H calls all of them at once: tap WITH ME, hold HOLD THE LINE.'] },
      up: (s) => s + ' HOLDS · ITS SHIP CAN GO', back: (s) => s + ' TAKES THE DYKE BACK', lost: (s) => s + ' FALLS BACK · THEY HAVE THE DYKE',
      hud: { charge: 'THE DYKE IS HELD', lost: (s) => 'TAKE ' + s + ' BACK · CUT THE OFFICER DOWN', next: (n) => n ? 'HOLD THE DYKE · ' + n + (n === 1 ? ' ATTACK' : ' ATTACKS') + ' TO COME' : 'THEY\'RE PULLING BACK' } },
    stretches: [{ name: 'THE LEFT DYKE', x: [-70, -27] }, { name: 'THE ROAD', x: [-21, 21] }, { name: 'THE RIGHT DYKE', x: [27, 70] }],
    ours: [50, 26, 26], theirs: [22, -4, -32], rear: -78, stops: [],
    hold: { from: 1, pushes: [3, 4, 3], first: 9, every: [4, 7], both: 1, stand: 14, after: 1.6,
      groups: [{ grunt: 4, blaster: 2 }, { grunt: 5, blaster: 2 }, { grunt: 4, blaster: 2, phalanx: 1 }, { grunt: 5, blaster: 2, grenadier: 1 }, { grunt: 4, blaster: 2, lancer: 1 }, { grunt: 5, blaster: 2, brute: 1 }] },
    short: { men: { men: [6, 9], behind: 4, charge: 10 }, hold: { from: 1, pushes: [3, 4, 3], first: 9, every: [4, 7], both: 1, stand: 10, after: 1.6,
      groups: [{ grunt: 4, blaster: 2 }, { grunt: 5, blaster: 2 }, { grunt: 4, blaster: 2, phalanx: 1 }, { grunt: 5, blaster: 2, grenadier: 1 }, { grunt: 4, blaster: 2, lancer: 1 }, { grunt: 5, blaster: 2, brute: 1 }] } },
    need: 2,
    back: [
      [{ kind: 'officer', at: [-48, 20] }, { kind: 'officer', at: [0, 20] }, { kind: 'officer', at: [48, 20] }],
      [{ kind: 'officer', at: [-46.5, -5.5] }, { kind: 'officer', at: [2, -6] }, { kind: 'officer', at: [46.5, -5.5] }],
    ],
    garrison: [[
      [[-65, 26.4, 3.14, 1], [-54.5, 25.2, 3.14, 1], [-44, 26.4, 3.14, 1], [-33.5, 25.4, 3.14, 1]],
      [[-17.4, 26.2, 3.14, 1], [-14.4, 26.2, 3.14, 1], [14.4, 26.2, 3.14, 1], [17.4, 26.2, 3.14, 1]],
      [[33.5, 25.4, 3.14, 1], [44, 26.4, 3.14, 1], [54.5, 25.2, 3.14, 1], [65, 26.4, 3.14, 1]],
    ]],
  },
  longwaterCharge: {
    ahead: -1, par: 140, look: 'door',
    words: { first: { jedi: ['THE WHOLE LINE, WITH YOU', 'Nothing left to guard. Break what holds each stretch, and they take the ground behind you.'] },
      charge: ['ALL OF THEM', 'Every man who can run. Go with them.'], hud: { charge: 'ALL THE WAY TO THEIR SHIPS', ahead: 'THEY ARE COMING UP BESIDE YOU' } },
    stretches: [{ name: 'THE LEFT', x: [-70, -27] }, { name: 'THE ROAD', x: [-21, 21] }, { name: 'THE RIGHT', x: [27, 70] }],
    ours: [26, -2, -30, -56], theirs: [-4, -32, -62], rear: -78, stops: [],
    need: 2,
    short: { men: { men: [7, 9], behind: 4, charge: 11 } },
    back: [
      [{ kind: 'officer', at: [-46.5, -6] }, { kind: 'shield', at: [2, -6] }, { kind: 'gun', at: [46.5, -4] }],
      [{ kind: 'gun', at: [-53.5, -32] }, { kind: 'officer', at: [6, -34] }, { kind: 'shield', at: [53.5, -34] }],
    ],
    garrison: [
      // THE WALKER: down behind what the Empire dropped on the grass, either side of it
      [[[-60, -29.8, 2.3, 1], [-47, -28.6, 2.3, 1], [-34, -30, 2.2, 1], [-44, -28.8, 2.3, 1]], [[-31, -1.4, 2.6, 1], [31, -1.4, -2.6, 1], [-41, -2.4, 2.6, 1], [41, -2.4, -2.6, 1]], [[60, -29.8, -2.3, 1], [47, -28.6, -2.3, 1], [34, -30, -2.2, 1], [44, -28.8, -2.3, 1]]],
      // THE ROLL: drawn up behind the dyke, facing the ships' empty places
      [[[-6, 28.4, 0.2, 1], [-8, 28, 0.2, 1], [-10, 28.4, 0.3, 1], [-12, 28, 0.3, 1]], [[-7, 26, 0.2, 1], [-9, 26.4, 0.2, 1], [7, 26, -0.2, 1], [9, 26.4, -0.2, 1]], [[6, 28.4, -0.2, 1], [8, 28, -0.2, 1], [10, 28.4, -0.3, 1], [12, 28, -0.3, 1]]],
    ],
  },
  // MARROWMERE (THE LAST FERRY: data/last-ferry.js): a wall to hold while two winches behind it pull a boat over, then up the lane for the last of them
  ferryWall: {
    ahead: -1, par: 130, look: 'door',
    words: { first: { jedi: ['THE WALL AND THE WINCHES', 'H calls the whole line: tap WITH ME, hold HOLD THE LINE. While it holds, its men turn both winches.'], mando: ['THE WALL AND THE WINCHES', 'Be where they push. The line turns the winches when it can.'], trooper: ['THE WALL AND THE WINCHES', 'Be where they push. Send one man to each winch, and the boat never stops.'] },
      up: (s) => s + ' HOLDS · THEY PULL BACK', back: (s) => s + ' TAKES THE WALL BACK', lost: (s) => s + ' FALLS BACK · THEY HAVE THE WALL',
      hud: { charge: 'THE WALL IS HELD', lost: (s) => 'TAKE ' + s + ' BACK · CUT THE OFFICER DOWN', next: (n) => n ? 'HOLD THE WALL · ' + n + (n === 1 ? ' ATTACK' : ' ATTACKS') + ' TO COME' : 'KEEP THE WINCHES TURNING' } },
    stretches: [{ name: 'THE LEFT WALL', x: [-70, -27] }, { name: 'THE LANE', x: [-21, 21] }, { name: 'THE RIGHT WALL', x: [27, 70] }],
    ours: [46, 22, 22], theirs: [18, -9, -35], rear: -72, stops: [],
    hold: { from: 1, pushes: [3, 3, 3], first: 10, every: [5, 8], both: 2, stand: 14, after: 1.6,
      groups: [{ grunt: 4, blaster: 2 }, { grunt: 5, blaster: 2 }, { grunt: 4, blaster: 2, phalanx: 1 }, { grunt: 5, blaster: 2, lancer: 1 }, { grunt: 5, blaster: 2, brute: 1 }] },
    need: 2,
    back: [
      [{ kind: 'officer', at: [-48, 16] }, { kind: 'officer', at: [0, 16] }, { kind: 'officer', at: [48, 16] }],
      [{ kind: 'officer', at: [-46, -11] }, { kind: 'officer', at: [2, -11] }, { kind: 'officer', at: [46, -11] }],
    ],
    garrison: [[
      [[-65, 22.4, 3.14, 1], [-54.5, 21.2, 3.14, 1], [-44, 22.4, 3.14, 1], [-33.5, 21.4, 3.14, 1]],
      [[-17.4, 22.2, 3.14, 1], [-14.4, 22.2, 3.14, 1], [14.4, 22.2, 3.14, 1], [17.4, 22.2, 3.14, 1]],
      [[33.5, 21.4, 3.14, 1], [44, 22.4, 3.14, 1], [54.5, 21.2, 3.14, 1], [65, 22.4, 3.14, 1]],
    ]],
  },
  ferryLane: {
    ahead: -1, par: 90, look: 'door',
    words: { first: { jedi: ['UP THE LANE', 'Break what holds each stretch, and they take the ground behind you.'], mando: ['UP THE LANE', 'Break what holds each stretch, and they take the ground behind you.'], trooper: ['UP THE LANE', 'Break what holds each stretch, and they take the ground behind you.'] },
      charge: ['THE LANE IS OPEN', 'All the way to the meeting house.'], hud: { charge: 'ALL THE WAY TO THE LAMP', ahead: 'THEY ARE COMING UP BESIDE YOU' } },
    stretches: [{ name: 'THE LEFT', x: [-70, -27] }, { name: 'THE LANE', x: [-21, 21] }, { name: 'THE RIGHT', x: [27, 70] }],
    ours: [22, -6, -31], theirs: [-9, -35], rear: -72, stops: [],
    need: 1, men: { men: [8, 8], behind: 4, charge: 11 },
    back: [
      [{ kind: 'gun', at: [-46, -10] }, { kind: 'shield', at: [2, -11] }, { kind: 'officer', at: [46, -11] }],
      [{ kind: 'officer', at: [-47, -37] }, { kind: 'officer', at: [-6, -37] }, { kind: 'officer', at: [47, -37] }],
    ],
    garrison: [
      // BRING THEM DOWN: along the lane, looking out
      [[[-9, -12, -2, 1], [-9, 4, -1.6, 1], [-9, 18, -1.6, 1]], [[-8, -26, 3, 1], [8, -26, -3, 1]], [[9, -12, 2, 1], [9, 4, 1.6, 1], [9, 18, 1.6, 1]]],
      // BRING THE BOAT BACK: round the landing
      [[[-20, 45.6, 3.14, 1], [-10, 45, 3.14, 1], [-14, 50, -2.4, 1]], [[-5, 45.4, 3.14, 1], [5, 45.4, 3.14, 1]], [[10, 45, 3.14, 1], [20, 45.6, 3.14, 1], [14, 50, 2.4, 1]]],
      // GET ABOARD
      [[], [], []],
    ],
  },
  // THE RELAY SPIRE (the trooper's Last Assault): the company is pinned on the beach by three guns. Take one and it is yours, until they come for it
  relay: {
    ahead: 1, par: 120,
    men: { men: [6, 6], behind: 3, charge: 8 },
    words: { first: { trooper: ['THE COMPANY IS PINNED', 'Take a gun, and the men in front of it can move up.'] },
      charge: ['ALL THREE ARE OURS', 'Everyone up. Go with them.'], hud: { charge: 'ALL THE WAY TO THE SPIRE', ahead: 'THEY\'LL WANT THE GUNS BACK' } },
    stretches: [{ name: 'THE RIGHT GUN', x: [-41, -20] }, { name: 'THE MIDDLE GUN', x: [-9, 14] }, { name: 'THE LEFT GUN', x: [17, 40] }],
    ours: [-25, -7, 7], theirs: [-4, 14, 32], rear: 38,
    stops: [[-18, -8], [17, -5], [0, 1]],
    need: 1, tries: 2, away: 14,
    back: [
      [{ kind: 'battery', at: [-18, -8], guard: { grunt: 2, blaster: 2, grenadier: 1 } }, { kind: 'battery', at: [0, 1], guard: { grunt: 3, blaster: 2, lancer: 1 } }, { kind: 'battery', at: [17, -5], guard: { grunt: 1, blaster: 2, phalanx: 1, sniper: 1 } }],
      [{ kind: 'officer', at: [-22, 11] }, { kind: 'officer', at: [6, 11] }, { kind: 'officer', at: [21, 11] }],
    ],
    garrison: [
      // HOLD THE LIFT DOOR: in a ring round it with you, looking out
      [[[-9, 4, -2.4], [-10, 9, -1.6], [-8.5, 14, -1]],
       [[-3, 0.5, 3.1], [3, 0.5, 3.1]],
       [[9, 4, 2.4], [10, 9, 1.6], [8.5, 14, 1]]],
    ],
  },
};

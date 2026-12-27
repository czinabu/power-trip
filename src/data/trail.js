// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TRAIL HE LEAVES, AS DATA (the Mandalorian's story, Act II to the gate of the citadel): what Rook has left behind him in
// each place the Magistrate has had him, and what is said over it. game/trail.js plays it. Edit the words and the numbers freely.
//
// THE IDEA. He was taken in chapter 4 and isn't seen again until the throne. In between, every world has something of his: a
// wall he counted the nights on, his voice on a stolen comm, an arrow too big to see from the ground, a warning where only
// he would think to put one. Each is for a different sense, each says how he is, and all of it is the three knocks and the one
// crooked arrow (data/rook.js, game/rook.js). The other half of it is the Magistrate, who has had all of these in front of
// him and never looked: he lets the boy draw, and he lets him knock.
//
// A FIND, by chapter id. It comes in the quiet after the chapter's last fight (game/aftermath.js), before the way on:
//   at        [x, z, yaw] where it is, in the map's built metres, and the way it faces · 'foe': where the last duel's foe fell
//   go        the walk to it: { label, to } on the HUD, and `lines`
//   near      m: this close and `here` is said, and its prompt comes up with the last of those words
//   do        the prompt (data/handwork.js HAND_WORDS), and `status` on the HUD
//   stand     where the hero is for it (one place for each of a party): [x, z] in the find's own frame, +z out of it toward
//             you and +x to your right as you look at it · pose: 'kneel', 'stand'
//   folk      who is there with you: { who, at: [x, z], yaw, stand: 'folded' (data/idles.js), leaves: [[x, z]…] the way they walk off after }
//             (from: where they walk up from, [x, z] in the same frame, or 'you': from behind you)
//   in        it isn't found in the quiet: 'lift', told from the hatch of the ship that comes for you (its frame is the ship's own:
//             -z is out of its hatch, and he is at the lip of its ramp, [0.1, 1.06, -6.75]), and 'take', when the thing an escape
//             is for is picked up, with the run still to come (game/endings.js waits for it). `at` is still where the thing itself
//             is · size: the arrow's, tip to tail, in m · out: 'take' again: how far in front of it he is stood when it is over, m
//   beats     what happens, in order. { who, say } a line · for: seconds, for a beat with no line (or a longer one) · act: something
//             of the find's own (game/trail-marks.js) · ask: it waits this long (`for`) for your hand on F (HAND_WORDS), and goes
//             on without it · to: [x, z] he is stood there from this beat on (with a new lens, so nobody sees him moved), and
//             [x, z, fx, fz] faces him to fx, fz · wait: true: not past it while somebody who was talking already still is · shot:
//             the lens, until another beat names another
//   shots     { from, to } in the find's frame [x, height, z], and `fov` · push: how far along to what it looks at it creeps (0.05)
//   hint      a word of it in the middle of the chapter's fight, that only makes sense once you have been here: { i, frac } that far
//             through objective i, `off` of the foes run off, shouting `cry`, and somebody says `lines`
// Lines are [who, say], or { who, say, … } in a beat (rival: said by somebody who isn't on your side). 'YOU' is the hero.

import { ROOK } from './rook.js';

const SKYE = 'SKYE', BRAKKA = 'BRAKKA', KAEL = 'KAEL VARR', A = 'THE ARMORER', YOU = 'YOU', VX = 'VX-7', HUNTER = 'A HUNTER', GUARD = 'A GUARD', MAG = 'THE IRON MAGISTRATE';

export const TRAIL_CFG = {
  near: 8,        // m
  reach: 2.4,     // m: how close F answers
  wait: 70,       // s a find waits for somebody to walk to it, and then the chapter goes on without it
  party: 14,      // m: a hero this near is in it, a partner's too (co-op). Anybody further off hears the words
  gap: 0.3,       // s between two lines
  aloft: 0.4,     // s the view has been up there with the ship before one is told from its hatch (in: 'lift')
};

export const TRAIL = {
  // ---------------- THE GALLOWS: TWELVE NIGHTS ----------------
  // a wall. Skye was in the cell beside it, and never knew who was knocking
  lothal: {
    mark: 'tally', at: [34.33, -8.07, -Math.PI / 2],   // (the back wall of world/arenas/barge.js `cells.open`, as built)
    go: { label: 'THE CELL NEXT TO HERS', to: 'GO TO BLOCK B', lines: [[SKYE, 'Block B. The cell next to mine. You need to see this.']] },
    near: 7.5, here: [[SKYE, 'Three knocks, every night, through that wall. I thought it was the pipes.']],
    do: 'look', status: 'LOOK AT THE WALL', pose: 'kneel',
    stand: [[0.56, 0.86], [0.3, 3.1], [1.5, 3.3], [-0.6, 4.0]],
    folk: [{ who: SKYE, at: [-0.82, 2.24], yaw: 2.6, stand: 'folded', leaves: [[-0.2, 4.6], [3.4, 9.6], [3.4, 15]] }],
    beats: [
      { for: 1.5, shot: 'in' },
      { who: SKYE, say: 'Twelve nights. What\'s the one with the arrow?', shot: 'tally', act: 'touch' },
      { who: YOU, say: 'His finding day.', act: 'line', shot: 'line' },
      { who: YOU, say: 'He cut the line himself.' },
      { who: SKYE, say: 'One night I hit the wall to make it stop. It went on till morning.', act: 'rest', shot: 'her' },
      { who: YOU, say: 'You knocked back.', shot: 'him' },
      { who: SKYE, say: '...Outside. Now.', shot: 'her', gap: 0.7 },
    ],
    shots: {
      in: { from: [0.05, 2.32, 3.35], to: [0.2, 1.62, 0], fov: 50 },
      tally: { from: [-0.42, 1.66, 1.5], to: [0.3, 1.34, 0], fov: 44 },
      line: { from: [-0.95, 1.92, 1.4], to: [-0.12, 1.72, 0], fov: 42 },
      her: { from: [-0.2, 1.92, 0.2], to: [-0.72, 2.02, 2.24], fov: 48 },
      him: { from: [-0.62, 1.62, 0.34], to: [0.42, 1.74, 0.86], fov: 46 },
    },
  },

  // ---------------- THANE: CAPTAIN CAPTAIN ----------------
  // a voice. Half the hunters left in the middle of the fight, and this is who sent them
  hoth: {
    mark: 'comm', at: 'foe', on: [HUNTER, GUARD],
    hint: { i: 0, frac: 0.5, off: 4, cry: ['CAPTAIN\'S ORDERS!', 'NORTH HILL! MOVE!'], lines: [[BRAKKA, 'Half of them just ran for the north hill. There is nothing on the north hill.']] },
    go: { label: 'A COMM, STILL TALKING', to: 'FIND THE COMM', lines: [[BRAKKA, 'Its comm is still talking.']] },
    near: 11, here: [[ROOK, 'This is... Captain. The Mandalorian\'s on the north hill. Everybody go to the north hill.'], { who: HUNTER, rival: true, say: 'Who is this? Captain who?' }],
    do: 'listen', status: 'LISTEN', pose: 'palm',
    stand: [[0, 0.95], [-1.7, 1.5], [1.9, 0.6], [0.3, 3.0]],
    folk: [{ who: BRAKKA, at: [1.35, 1.85], yaw: 3.5, from: 'you', leaves: [[2.6, 6], [3, 14]] }],
    beats: [
      { who: ROOK, say: 'Captain... Captain.', shot: 'comm', gap: 0.7 },
      { who: YOU, say: 'Rook.', shot: 'him', gap: 0.8 },
      { for: 1.7, act: 'knock', shot: 'comm' },
      { ask: 'tapback', for: 9, shot: 'him' },
      { for: 1.7, act: 'tap', shot: 'comm' },
      { who: ROOK, say: '...Did it work?', gap: 0.2 },
      { who: YOU, say: 'It worked. Half of them are still up there. Where are you?', shot: 'him' },
      { who: ROOK, say: 'I don\'t know. It\'s cold. There\'s a—', shot: 'comm', gap: 0 },
      { who: GUARD, rival: true, say: 'Give me that.', act: 'cut' },
      { for: 1.6, shot: 'him' },
      { who: BRAKKA, say: 'Captain Captain.', shot: 'brakka', gap: 1.0 },
    ],
    shots: {
      comm: { from: [1.3, 1.35, -0.4], to: [0.2, 1.24, 0.48], fov: 46 },
      him: { from: [0.55, 1.25, -0.95], to: [0.02, 1.7, 0.85], fov: 42 },
      brakka: { from: [0.35, 1.5, -1.3], to: [0.8, 1.95, 1.5], fov: 44 },
    },
  },

  // ---------------- JAKKU: LOOK DOWN ----------------
  // an arrow twenty metres long, made of what they gave him to sort. You have been walking over it since the storm
  jakku: {
    mark: 'arrow', at: [-12.5, 16.6, 0], size: 22, in: 'lift',
    go: { label: 'LOOK DOWN' }, pose: 'stand',
    beats: [
      { who: SKYE, say: 'Look down.', shot: 'hatch' },
      { who: SKYE, say: 'No. DOWN.', shot: 'down', act: 'look', gap: 1.6 },
      { who: YOU, say: 'That\'s his.', shot: 'him' },
      { who: SKYE, say: 'He used to sit on my wing and point. He knew I\'d see it from up here.', shot: 'arrow' },
      { who: SKYE, say: 'They had him sorting scrap. Nobody looked at how.' },
      { who: SKYE, say: 'I know that heading. That\'s the run to Caldus.', shot: 'down' },
      { who: A, say: 'The cores say the same.', gap: 0.9 },
    ],
    shots: {
      hatch: { from: [2.6, 2.5, -10.2], to: [0.1, 2.35, -6.4], fov: 46 },
      down: { from: [-1.0, 4.3, -4.45], to: [2.0, -27, -39], fov: 50, push: 0.006 },
      him: { from: [-1.7, 2.0, -8.9], to: [0.1, 2.55, -6.6], fov: 40 },
      arrow: { from: [0.1, 3, -7.8], to: [-7.2, -27, -39.5], fov: 28, push: 0.08 },
    },
  },

  // ---------------- CALDUS: THE ONE FACING THE WALL ----------------
  // a warning. The Magistrate has let the boy leave you every one of these, and has never looked inside a helmet
  mustafar: {
    mark: 'shelf', at: [14, 27.2, Math.PI], in: 'take',
    go: { label: 'THE SMALL HELMETS' }, pose: 'stand', out: 5.4,
    stand: [[0.25, 1.15], [-1.3, 2.0], [1.7, 1.9], [-0.6, 3.0]],
    beats: [
      { for: 2.0, wait: true, shot: 'shelf' },
      { who: YOU, say: 'That one\'s facing the wall.', act: 'reach', shot: 'turned', gap: 0.1 },
      { for: 1.2, act: 'take', shot: 'hold' },
      { for: 2.6, act: 'read', shot: 'inside' },
      { who: MAG, rival: true, say: 'You followed every mark he left you. So did I.', act: 'mag', shot: 'over', to: [0.25, 1.15, -0.6, 5] },
      { who: MAG, rival: true, say: 'I let him draw. I let him knock.', shot: 'mag', gap: 0.5 },
      { who: YOU, say: 'You never looked inside them.', act: 'show', shot: 'him', gap: 0.8 },
      { who: MAG, rival: true, say: '...Close it.', act: 'shut', shot: 'mag', gap: 0.2 },
    ],
    shots: {
      shelf: { from: [2.5, 2.35, 4.3], to: [0.25, 1.6, 0], fov: 46 },
      turned: { from: [1.8, 2.3, 1.5], to: [0.52, 1.98, 0.15], fov: 44 },
      hold: { from: [1.5, 2.3, 0.35], to: [0.2, 2.0, 0.95], fov: 46 },
      inside: { from: [0.28, 2.42, 1.02], to: [0.28, 1.8, 0.56], fov: 38 },
      over: { from: [1.15, 2.75, 0.55], to: [-0.5, 1.9, 5], fov: 50 },
      mag: { from: [0.35, 1.75, 1.9], to: [-0.95, 2.45, 5.6], fov: 38 },
      him: { from: [-0.7, 1.95, 3.7], to: [0.2, 1.95, 1.3], fov: 42 },
    },
  },

  // ---------------- KHEL DAR: THE DROID'S QUESTION ----------------
  // the one that took him. It has listened to him every night, and there is one thing it can't work out
  chase: {
    mark: 'droid', at: 'foe',
    go: { label: 'ITS MEMORY CORE', to: 'GO TO THE DROID', lines: [[SKYE, 'Get its core before it wipes itself.']] },
    near: 9, here: [{ who: VX, rival: true, say: 'Status: terminal. One query pending.' }],
    do: 'memory', status: 'TAKE ITS MEMORY', pose: 'kneel', face: [0, -0.2],
    stand: [[0.95, 0.45], [-1.1, 1.3], [1.7, 1.6], [0.2, 2.6]],
    beats: [
      { for: 1.5, act: 'hand', shot: 'two' },
      { who: VX, rival: true, shot: 'face', say: 'Query. The foundling strikes his wall three times. Nightly. Purpose: unknown.' },
      { who: YOU, say: 'It means he\'s still there.', shot: 'him' },
      { who: VX, rival: true, say: '...Noted.', shot: 'face', gap: 0.2 },
      { for: 1.4, act: 'out' },
      { for: 1.7, act: 'core', shot: 'him' },
      { who: YOU, say: 'Now we go and get him.', gap: 0.9 },
    ],
    shots: {
      two: { from: [-1.15, 1.75, 1.35], to: [0.3, 1.25, -0.05], fov: 46 },
      face: { from: [0.32, 1.78, 1.2], to: [0.06, 1.5, -0.35], fov: 38 },
      him: { from: [-0.95, 1.5, 0.15], to: [0.9, 1.72, 0.42], fov: 42 },
    },
  },

  // ---------------- DUREN: THE GATE ----------------
  // the last wall between them
  spearhead: {
    mark: 'gate', at: [0, -53, 0],   // (the arch on the front of the citadel's gatehouse: world/arenas/ironroad-look.js)
    go: { label: 'THE GATE', to: 'WALK UP TO THE GATE', lines: [[A, 'The road is open. We go through that gate together.']] },
    near: 9, here: [[BRAKKA, 'Well? Knock.']],
    do: 'knockgate', status: 'KNOCK', pose: 'stand', face: [0.1, 0],
    stand: [[0.1, 0.95], [-0.9, 2.4], [1.0, 2.6], [0.1, 3.5]],
    folk: [{ who: BRAKKA, at: [1.9, 2.0], yaw: 3.45, from: [7, 6] }, { who: SKYE, at: [-1.8, 1.9], yaw: 2.85, from: [-7, 6] }, { who: KAEL, at: [-3.0, 3.0], yaw: 2.7, from: [-9, 7] }],
    beats: [
      { for: 0.9, act: 'fist', shot: 'fist' },
      { for: 1.5, act: 'knock' },
      { for: 2.8, act: 'lower', to: [0.1, 1.8], shot: 'four' },
      { for: 1.9, act: 'answer', shot: 'door' },
      { who: SKYE, say: 'He heard.', shot: 'four' },
      { who: BRAKKA, say: 'So did the other one.', shot: 'brakka', gap: 0 },
      { for: 3.0, act: 'open', shot: 'wide' },
    ],
    shots: {
      fist: { from: [1.55, 2.0, 1.15], to: [0.35, 1.9, 0.3], fov: 46 },
      four: { from: [0.35, 2.05, 0.4], to: [-0.4, 1.95, 2.6], fov: 60 },
      brakka: { from: [0.75, 1.95, 0.7], to: [1.85, 2.3, 2.0], fov: 46 },
      door: { from: [1.15, 2.15, 3.2], to: [-0.15, 1.5, 0], fov: 46 },
      wide: { from: [2.5, 1.9, 4.6], to: [-0.4, 1.75, 0], fov: 56, push: 0.08 },
    },
  },
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DAY YOU FOUND HIM: the Mandalorian's prologue, two missions on the salt flats of Orvane (world/arenas/saltflats.js).
// The first is the night a freighter came down with a boy shut in its hold; the second is five years on, the same wreck,
// the same boy. The fields are data/missions.js's, with two objective kinds of their own (game/finding.js):
//
//   knock    somebody is knocking on the inside of something: follow it, and open it with your hands.
//            at: where you stand to work it · door: where the knocking comes from · time: seconds of work · scene: the
//            scene that plays as it opens (data/cutscenes.js)
//   stroll   a walk with Rook. He runs ahead to each of `stops`, waits, and the two of you talk.
//            a stop: { at: where you go, rook: [x, z, yaw] where he waits, race: true (he means to win), go: what is said on
//            the way, won / lost: by who got there first, act: { what, status, before, pose } what he is waiting for you to do
//            (HAND_WORDS), what he says until you do and how he stands for it, told: and what comes of it, told (game/word.js) }
// Any objective can also carry
//   rook     where he is while it lasts: { at: [x, z, yaw], y: up on something, up: how he climbs it, [[x, z, y]…], pose }
//            (game/rook.js)
//   chat     lines said over comms as it goes: [{ when, lines }]. when: 'begin' · 'heard', 'near' (a knock: you've heard it,
//            you're close to it) · 'run', 'lift' (a flee with a pickup: you're off, you're aboard) · 'watched' (you've come
//            within sight of the watcher) · a number of seconds (from the run, if there is one)
//   watcher  somebody up on a height who doesn't fight: { who, at: [x, z, yaw], y, near: how close you come before he's noticed }
// A mission can carry `folk`: [{ who, at: [x, z, yaw], work: [x, y, z] }] people who are only there, busy at something.
// Lines are said by whoever is named: a plain string is the story's voice, { who, say } anybody else ('YOU': the hero).

import { FLATS_SPOTS as F } from '../world/arenas/saltflats.js';
import { BOY, ROOK } from './rook.js';

const all = (v) => ({ jedi: v, mando: v, trooper: v });
const SKYE = 'SKYE', VX = 'VX-7', YOU = 'YOU';
const you = (say) => ({ who: YOU, say }), boy = (say) => ({ who: BOY, say }), rook = (say) => ({ who: ROOK, say }), skye = (say) => ({ who: SKYE, say });

// the boy, three years old, down at the back of the locker (enemies/civilian.js rook3). ride: he goes up in the hatch with you
const HIM = { kind: 'child', who: 'rook3', at: [22.62, -27, -Math.PI / 2], ride: true };
// where he sits on the day: out on the wing of Skye's ship, his legs over the edge of its engine, looking at all of it
const WING = { at: [F.wing[0], F.wing[1], 1.9], y: F.wing[2], up: F.wingUp, pose: 'sit' };

// THE SALT PICKERS: they strip whatever falls on the flats. Rust, dirty bone and dark cloth, lamps for eyes
const PICK = { color: 0xb8643a, eye: 0xffb84a, cloth: 0x3a3230 }, BONE = { color: 0xc4b49a, eye: 0xffb84a, cloth: 0x4a342a };
export const PICKERS = { any: PICK,
  grunt: { ...BONE, model: 'scout' }, blaster: { ...PICK, model: 'purge' }, grenadier: { ...PICK, model: 'grenadier' }, lancer: { ...BONE, model: 'magna' },
  officer: { ...PICK, model: 'jet', cloth: 0x7a2a1e }, brute: { ...PICK, model: 'heavy' }, sniper: { ...BONE, model: 'scout', cloth: 0x7a2a1e } };

/* THE THREE TIMES HE STANDS STILL ON THE DAY, told (game/word.js has what every field means). The end of the story answers all
   three of them, in the same words, and the last one from the same places too (data/homecoming.js): change one, look at both. */
const Q = Math.PI / 2;
const AT_THE_PLATE = {   // the frame: the line he is about to have, over the middle of it, on the plate
  at: [-8.1, -4.01, 0], rook: [0, 0.27, 0], you: [[-0.72, 0.62, 2.35], [2.2, 2.2, -2.3], [-2.4, 2.4, 2.4], [1.2, 3.2, -2.8]], out: [1.7, 2.7, 2.36],
  shots: {
    tall: { from: [1.35, 1.75, 2.9], to: [-0.16, 1.6, 0.1], fov: 46 },
    line: { from: [1.0, 1.75, 1.15], to: [-0.02, 1.66, 0.05], fov: 40 },
    two: { from: [0.75, 1.95, 2.75], to: [-0.06, 1.72, 0.2], fov: 45 },
    his: { from: [-0.2, 1.95, 1.85], to: [0.06, 1.5, 0.3], fov: 32 },
  },
  beats: [
    { shot: 'tall', rook: { pose: 'tall' }, ...you('Hold still.') },
    rook('I AM holding still.'),
    { shot: 'line', act: 'cut', for: 1.9 },
    { shot: 'two', rook: { at: [0.62, 0.58, -2.35], pose: 'still', point: [0.1, 1.5, 0] }, ...rook('That\'s four fingers since last year.') },
    you('Three.'),
    { shot: 'his', rook: { at: [0.05, 0.5, -0.6], pose: 'stand', point: null }, ...rook('Four. I measured.') },
    { shot: 'two', ...you('With what?') },
    { shot: 'his', rook: { hands: [[-0.2, 1.5, 0.9], null] }, ...rook('Fingers.') },
    { for: 0.8 },
  ],
};
const AT_THE_LOCKER = {   // the frame: the mouth of the locker, looking out of it into the hold
  at: [22.05, -27, -Q], rook: [0.05, 0.62, Math.PI], you: [[0.7, 1.7, 3.62], [-1.5, 2.9, 2.7], [1.7, 3.2, 3.6], [0.2, 3.8, 3.2]], out: [0, 3.2, 0],
  shots: {
    in: { from: [0.45, 1.14, -1.07], to: [0.2, 1.62, 1.3], fov: 50 },
    two: { from: [2.35, 1.5, 0.75], to: [0.1, 1.42, 1.12], fov: 44 },
    his: { from: [-0.42, 1.72, 1.95], to: [0.07, 1.42, 0.65], fov: 30 },
    helm: { from: [-0.42, 1.42, 0.42], to: [0.6, 1.86, 1.7], fov: 36 },
  },
  beats: [
    { shot: 'in', kneel: true, rook: { hands: [[0.42, 1.2, 0.05], [-0.42, 1.2, 0.05]], lean: 0.2 }, ...rook('It was bigger.') },
    you('You were smaller.'),
    { shot: 'two', rook: { at: [0.05, 0.62, 0], pose: 'still', hands: null }, ...rook('Was I scared?') },
    you('You were knocking.'),
    { shot: 'his', ...rook('I still do it. When I can\'t sleep.') },
    { shot: 'helm', ...you('I know. The walls are thin.') },
    { shot: 'his', ...rook('You never said.') },
    { shot: 'two', for: 1.7, ...you('No.') },
  ],
};
const A_MANDALORIAN = {   // the frame: between the two of them, his ship behind, and the numbers are the forge's own (data/homecoming.js `two`, `eyes`, `his`)
  at: [-4.6, 13.4, Q], rook: [-0.52, 0, Q], you: [[0.6, -0.05, -Q], [1.9, -0.4, -1.9], [-1.95, -0.4, 1.9], [2.6, 0.4, -1.7]], out: [1.6, 1.4, 2.6],
  shots: {
    two: { from: [0.06, 1.62, 2.25], to: [0.06, 1.52, 0], fov: 40 },
    eyes: { from: [-0.5, 1.47, 0], to: [0.6, 1.72, 0.12], fov: 62, push: 0 },
    his: { from: [1.25, 1.85, 0.9], to: [-0.45, 1.5, 0.05], fov: 32 },
    you: { from: [-1.1, 1.35, 0.75], to: [0.55, 1.85, -0.05], fov: 34 },
  },
  beats: [
    { shot: 'two', kneel: true, act: 'tap', rook: { pose: 'proud' }, for: 1.5 },
    { shot: 'eyes', act: 'inside', ...rook('Who is it?') },
    you('A Mandalorian.'),
    { shot: 'two', act: 'out', ...rook('Me too.') },
    { shot: 'his', ...rook('When do I get a real one?') },
    { shot: 'you', ...you('When you can lift it.') },
    { shot: 'his', rook: { pose: 'still' }, ...rook('Is it heavy?') },
    { shot: 'two', for: 2.2, ...you('It\'s supposed to be.') },
  ],
};

export const FINDING_MISSIONS = {
  // ---------------- THE NIGHT IT FELL ----------------
  finding: {
    id: 'finding',
    title: 'THE FREIGHTER',
    campaignOnly: true,
    heroes: ['mando'],
    blurb: 'follow the knocking, and carry him out before the fire does',
    level: { name: 'MISSION — THE FREIGHTER', sub: 'Six years ago. A freighter down on the salt flats, and somebody already looking through it.',
             arena: 84, floor: 0x6a6684, fog: 0x3c3a68, sky: 0x0c1034, layout: 'crashnight', waves: [], hazards: {} },
    start: F.start,
    kit: 2,
    routes: false,   // (no masts, no stones, no first-time word about them: data/routes.js)
    grant: all([]),
    objectives: [
      { kind: 'advance', title: 'GET TO THE WRECK', status: 'FIGHT UP THE FURROW', dist: 60,
        say: all('Imperial troops, all down the furrow. They are not looking for survivors. They are making sure.'),
        task: all('Fight your way up to the freighter'),
        groups: [ { group: { grunt: 2, blaster: 1 }, spots: [[-3, 15], [4, 13], [0, 9]] },
                  { group: { grunt: 2, blaster: 2 }, spots: [[-6, -3], [5, -6], [0, -8], [-2, -1]], z: 6 },
                  { group: { officer: 1, grunt: 2, blaster: 1 }, spots: [[0, -20], [-4, -18], [4, -18], [7, -19]], z: -8, line: 'THEIR OFFICER IS AT THE BREAK' } ],
        clearLine: 'THE FURROW IS QUIET',
        to: [0, -23], r: 3.4, doneLine: 'THE WRECK', doneSub: '' },

      { kind: 'knock', title: 'LOOK FOR ANYBODY', start: [0, -20, Math.PI], music: 'calm',
        say: all('Nobody is answering on any channel. That is everyone. Come home.'),
        task: all('Search the wreck'),
        at: F.locker, door: [F.door[0], 1.1, F.door[1]], r: 2.1, time: 3.2, prize: HIM, scene: 'found',
        chat: [{ when: 'heard', lines: [you('Somebody\'s knocking.')] }, { when: 'near', lines: [boy('...Hello?'), you('Stand back from the door.')] }] },

      { kind: 'flee', title: 'CARRY HIM OUT', start: [18.4, -27, -Math.PI / 2],
        say: all('There is fuel all through that sand, and it is going up. Whatever you have found, leave it or carry it.'),
        task: all('Get him to the ship before the fire does'),
        take: F.locker, takeStatus: 'TAKE HIS HAND', runStatus: 'GET HIM TO THE SHIP', prize: HIM,
        pickup: { at: F.pickup, look: { hull: 0x8c8e88, dark: 0x4a4e52, stripe: 0xd9a43a } },
        twist: { kind: 'flood', look: 'fuel', spd: 4.8, wait: 2.6, line: all('The fuel has caught. The Cinderwake is to the south. Run.') },
        groups: [ { group: { grunt: 1, blaster: 1 }, spots: [[10, -12], [4, -8]] }, { group: { grunt: 2 }, spots: [[13, 6], [5, 8]] }, { group: { blaster: 2 }, spots: [[2, 17], [16, 19]] } ],
        watcher: { who: VX, at: [21.4, 11.4, -0.4], y: 3.35 },
        chat: [ { when: 'run', lines: [you('Carrying him.'), 'Him?'] },
                { when: 'watched', lines: [{ who: VX, rival: true, say: 'Passengers: forty-one. Found: forty. One unaccounted for.' }, boy('It\'s looking at us.'), you('Don\'t look back.')] },
                { when: 'lift', lines: [{ who: VX, rival: true, say: 'Located. Carried by: one Mandalorian. Opening a file.' }] } ],
        doneLine: 'AWAY', doneSub: 'He has not let go of your hand.' },
    ],
    done: all('One boy, out of forty-one. Bring him home.'),
  },

  // ---------------- FIVE YEARS ON ----------------
  'finding-day': {
    id: 'finding-day',
    title: 'FINDING DAY',
    campaignOnly: true,
    heroes: ['mando'],
    blurb: 'walk Rook back to where you found him, and let him call your shots',
    level: { name: 'MISSION — FINDING DAY', sub: 'A year ago. The same wreck, the same boy, and a ship that will not start.',
             arena: 84, floor: 0xb4a49c, fog: 0xb8b0d0, sky: 0x2c6cb0, layout: 'saltflats', waves: [], hazards: {} },
    start: [-4, 27, Math.PI],
    kit: 2,
    routes: false,
    grant: all([]),
    foeLook: PICKERS,
    folk: [{ who: SKYE, at: [-9.7, 11.7, -Math.PI / 2], work: [-10.7, 1.9, 11.9] }],   // Skye, under the engine that won't start, with Rook sitting on it over her head
    objectives: [
      { kind: 'stroll', title: 'WALK HIM TO HIS WRECK', music: 'calm',
        task: all('Go with Rook'),
        rook: { at: [-3.4, 22.4, 0] },
        stops: [
          { at: [-7.6, -1.9], rook: [-8.1, -3.75, 0], race: true, status: 'RACE HIM TO THE PLATE',
            go: [rook('Race you to the plate!'), you('Your legs are short.'), rook('So I\'ll run MORE!')],
            won: [rook('You cheated. You have a jetpack.')], lost: [rook('I won. You have a jetpack, and I WON.')],
            act: { what: 'notch', status: 'CUT HIS LINE FOR THIS YEAR', pose: 'tall', before: [rook('Do my line! Do my line!')] }, told: AT_THE_PLATE },
          { at: [18.5, -27], rook: [20.9, -26.1, -1.9], status: 'FOLLOW HIM INTO THE WRECK',
            go: [rook('Skye says you came down here because you were lost.'), you('I was passing.'), rook('Skye says nobody passes here.')],
            act: { what: 'kneel', status: 'WHERE YOU FOUND HIM', pose: 'stand', before: [rook('It was this one.')] }, told: AT_THE_LOCKER },
        ],
        doneLine: 'COMPANY', doneSub: 'Salt pickers, coming in over the flats.' },

      { kind: 'hold', title: 'KEEP THEM OFF SKYE\'S SHIP', holding: 'ENGINE', overrun: 'CLEAR THE SHIP', unguarded: 'GET BACK TO THE SHIP', start: [-6, 9, Math.PI],
        task: all('Hold the ship while Skye fixes the engine'),
        chat: [ { when: 'begin', lines: [skye('Hate to break up the party. Salt pickers. They strip whatever\'s down out here, and right now that\'s me. Give me a minute with this engine.'),
                                         rook('I can see ALL of them from up here! I\'ll tell you which!')] } ],
        rook: WING,
        at: [-6.4, 11.5], r: 9, time: 48, awayRate: 0.4,
        twist: { kind: 'calls', line: all('Hit the one under Rook\'s arrow, quickly. It hurts far more.') },
        pulses: [ { grunt: 2, blaster: 1 }, { grunt: 2, grenadier: 1 }, { blaster: 2, lancer: 1 }, { grunt: 2, officer: 1 }, { grunt: 2, blaster: 1, sniper: 1 } ],
        every: [8, 11], cap: 6, from: [-Math.PI * 0.45, Math.PI * 0.95], aggro: 9,
        doneLine: 'THE ENGINE CATCHES', doneSub: 'One of them is not done with you.' },

      { kind: 'duel', title: 'DROP THE BREAKER', start: [-4, 12, Math.PI],
        task: all('Beat the Breaker'),
        rook: WING,
        foe: 'brute', name: 'THE BREAKER', kicker: 'SALT PICKER · WEARING THE FREIGHTER', hp: 2.6, dmg: 0.9, scale: 1.12, tint: 0xb8643a, at: [4, -3],
        line: all('Everything that falls on this salt is mine. That ship. That armour. You.'),
        twist: { kind: 'plates', line: all('Rook knocks three times. Get clear, then hit its open plates.') },
        trickle: { every: 15, cap: 2, group: { grunt: 1 } }, from: [-Math.PI * 0.4, Math.PI * 0.6] },

      { kind: 'stroll', title: 'SEE WHAT ROOK HAS MADE', music: 'calm',
        task: all('Go and see what Rook has made'),
        chat: [ { when: 'begin', lines: [skye('She turns over! Get in, the pair of you.'), rook('Wait. WAIT. I have to show you something first.')] } ],
        rook: WING,
        stops: [
          { at: [-2.9, 13.3], rook: [-5.5, 13.5, Math.PI / 2], status: 'SEE WHAT ROOK HAS MADE', lost: [rook('I made something. Don\'t laugh.')], wear: true,
            act: { what: 'knock', status: 'KNOCK ON IT', pose: 'proud' }, told: A_MANDALORIAN },
        ],
        doneLine: 'FINDING DAY', doneSub: 'Year five.' },
    ],
    done: all('He is eight. He will be a Mandalorian before you are ready for it.'),
  },
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST FERRY: a side mission for after a hero's own story (data/side-quests.js last-ferry), alone or in a party. The Doorkeepers of the
// Jedi's story and the Captain of the ARC trooper's are in the same place for the first time, and so are the two ways of commanding men:
//
//   THE LINE      three stretches of wall, held by men who answer to the Jedi as a whole (H: WITH ME, HOLD THE LINE)
//   THE WINCHES   two wheels behind it, a long way apart, that pull the only boat over. Each wants a pair of hands of its own: a trooper sends
//                 ONE man to each (the wheel, 1 to 4), HOLD THE LINE puts the line's own men on both, and any hero can turn one himself. Left
//                 alone they are turned at half speed, and not at all while that end of the wall is being pushed
//
// Played by game/last-ferry.js on world/arenas/marrowmere.js; its two battles are data/front.js ferryWall and ferryLane. Edit freely.
// Every place in the scene is in its own frame: x to the right of it, y up, z out in front (over the water).

import { MARROWMERE_SPOTS as P } from '../world/arenas/marrowmere.js';

export const CAPTAIN = 'THE CAPTAIN', SEXTON = 'COMMANDER SEXTON', HINGE = 'HINGE', HERO = 'YOU';
const all = (v) => ({ jedi: v, mando: v, trooper: v });
const capt = (say) => ({ who: CAPTAIN, say }), cmd = (say) => ({ who: 'CMD', say }), you = (say) => ({ who: HERO, say });   // (CMD: the Commander, or Hinge where he never came home from Longwater)

export const BOAT = {
  load: 7, cross: 19, unload: 3.5, back: 0.62,   // s · back: × the time over, empty
  line: 0.6, r: 4.2, slow: 0.4,                  // what a wheel gets from the line's own men · m from it that a hero or a squadmate has hold of it · how fast the landing is held with nobody on either
  turn: 3.1,                                     // rad/s of the wheel at full speed
  trips: 2, aboard: 8, calm: 12,                 // trips while the wall is held · people to a trip · the longest the wall is left alone while there is a boat to pull, s
  look: { full: 0x7bffae, half: 0xffc878, none: 0xff4a38 },
};
export const BOAT_WORDS = {
  kick: (n, of) => 'BOAT ' + n + ' OF ' + of,
  load: 'LOADING', over: (k) => 'CROSSING ' + Math.round(k * 100) + '%', back: 'COMING BACK', far: 'ON THE FAR BANK',
  hands: ['NOBODY ON THE WINCHES', 'ONE WINCH TURNING', 'BOTH WINCHES TURNING'],
  tell: { trooper: ['TWO WINCHES, TWO MEN', 'Hold H, press a man\'s number, and point MOVE THERE at a winch. He will turn it until you call him back.'],
          jedi: ['TWO WINCHES', 'Hold H for HOLD THE LINE, and the men nearest take both wheels. Or turn one yourself.'],
          mando: ['TWO WINCHES', 'The line turns them when it can. Stand at one and it goes twice as fast.'] },
  stop: (side) => ['THE ' + side + ' WINCH HAS STOPPED', 'They are pushing that end of the wall, and its men have gone to it.'], sides: ['LEFT', 'RIGHT'],
  away: (n, of) => ['BOAT ' + n + ' IS OVER', n < of ? 'It is coming back for the rest.' : 'Everybody on this shore is across.'],
};
export const BOAT_LINES = {
  open: [cmd('Two wheels, Captain, and the boat only goes when somebody turns them. My men will do it when nobody is shooting at them.'), capt('Then somebody has to pick the men who do it anyway.')],
  over: [[cmd('That is the first of them on dry ground.')], [capt('Both boats over. Commander, there is a lamp still lit up the lane.'), cmd('I see it. The meeting house. Somebody stayed to help the little ones hide.')]],
  last: [capt('Boat is on the far side. We need it back here one more time.'), cmd('Same two wheels. Same men. Nobody asks them twice.')],
};

/* ---------- the last boat ---------- */
// far: out over the water, looking back at whoever is on the rope
export const ABOARD = {
  hud: { title: 'GET ABOARD', status: 'THE BOAT IS LOADED' }, near: 3.4, yaw: 0, gap: 0.35,
  you: [0.2, null, 1.6, 0], party: [[1.9, null, 1.2, 0], [-2.4, null, 0.6, 0], [2.6, null, -0.4, 0]], out: [0.2, 0.6, 0],
  stand: { cmd: [-1.45, 3.5], capt: [1.75, 3.6], wick: [-3.3, -1.6], hinge: [3.4, -2.2] }, kin: [[-3.7, 4.3], [-3.0, 5.0], [3.5, 5.0], [3.7, 3.4]],
  drift: { from: 7.4, rate: 0.62, most: 12 },   // s into it that the rope comes tight · m/s · m
  shots: {
    wide: { from: [-6.6, 3.5, -5.4], to: [0.6, 1.5, 2.6], fov: 48, push: 0.05 },
    capt: { from: [0.95, 2.15, 0.7], to: [1.55, 1.86, 3.6], fov: 36, push: 0.06 },
    cmd: { from: [-0.55, 2.15, 0.7], to: [-1.5, 1.86, 3.5], fov: 36, push: 0.06 },
    you: { from: [0.15, 2.2, 4.9], to: [0.2, 1.85, 1.6], fov: 38, push: 0.05 },
    wheel: { from: [-28.4, 2.6, -20.2], to: [-34.2, 1.5, -15.4], fov: 44, push: 0.05 },
    rope: { from: [6.9, 2.7, -2.4], to: [4.6, 2.1, 9], fov: 46, push: 0.05 },
    far: { from: [2.2, 3.4, 74], to: [-1.8, 2.2, 84.6], fov: 44, push: 0.1 },
    two: { from: [0.05, 3.0, -1.6], to: [0.15, 2.0, 3.6], fov: 46, push: 0.05 },
    back: { from: [0.4, 3.1, -5.2], to: [0, 2.4, 14], fov: 54, push: 0.08 },
  },
  beats: (lead) => { const C = (say, o) => ({ who: lead, say, ...o }), K = (say, o) => ({ who: CAPTAIN, say, ...o }), Y = (say, o) => ({ who: HERO, say, ...o }); return [
    { shot: 'wide', for: 1.6 },
    { shot: 'capt', ...K('Commander. Who is turning the winches?') },
    { shot: 'wheel', act: 'still', for: 1.8 },
    { shot: 'cmd', ...C('Nobody. I counted every one of them aboard.') },
    { shot: 'rope', act: 'taut', for: 2.2 },
    { shot: 'you', ...Y('Then who is pulling?') },
    { shot: 'far', act: 'far', for: 3.4 },
    { shot: 'cmd', ...C('That is everybody we sent over.') },
    { shot: 'capt', ...K('Eight years I have been getting people out. I never once saw them come back for me.') },
    { shot: 'cmd', ...C('When we get there. After you, Captain.') },
    { shot: 'two', ...K('No. After you.') },
    { shot: 'you', ...Y('It is a wide boat. We can all get off at once.') },
    { shot: 'back', for: 3 },
  ]; },
};

/* ---------- THE MISSION (data/missions.js takes it in) ---------- */
export const LAST_FERRY = {
  marrowmere: {
    id: 'marrowmere', title: 'THE LAST FERRY', campaignOnly: true, ferry: true, voice: CAPTAIN,
    blurb: 'one boat, two winches, and a village to get over the water',
    level: { name: 'MISSION — MARROWMERE', sub: 'Terraces, a cold mere, and the only boat on it.', arena: 170, floor: 0x6a6c4c, fog: 0x8a6c84, sky: 0x4a3c6c, layout: 'marrowmere', waves: [], hazards: {} },
    start: P.allyStart, kit: 9, grant: { jedi: ['throw', 'slam'], mando: ['grapple', 'birds'] }, squad: 3, battle: true,
    escort: all({ kids: 3, name: 'THE LAST THREE', kicker: 'WHOEVER LIT THE LAMP', hp: 300 }),
    objectives: [
      { kind: 'front', map: 'ferryWall', title: 'HOLD THE WALL · TURN THE WINCHES', music: 'battle',
        say: all('Deserters\' families, the whole village of them, and the purge is coming down the hill. One boat. It goes over on two ropes, and there is a winch for each. Hold the wall, and keep both of them turning.'),
        task: all('Hold the wall, and keep the winches turning until two boats are over'), doneLine: 'TWO BOATS OVER', doneSub: 'There is a lamp still lit, up the lane.' },
      { kind: 'front', map: 'ferryLane', later: true, title: 'OPEN THE LANE', start: [0, 26, Math.PI], music: 'battle',
        say: all('Three children and whoever is minding them, in the meeting house, with an army between us. The Commander has the line. Go and open the lane.'),
        task: all('Take the line up the lane as far as the meeting house'), doneLine: 'THE LANE IS OPEN', doneSub: 'The door of the meeting house is opening.' },
      { kind: 'escort', title: 'BRING THEM DOWN', start: [3, -39, 0], music: 'battle',
        say: all('There they are. Straight down the lane to the landing, and do not let go of anybody\'s hand.'), task: all('Stay with them down to the landing, and keep foes off them'),
        path: P.walk, speed: 2.9, leash: 13, threat: 5, dps: 4, regen: 2.5, aggro: 7,
        ambush: [ { at: [0, -24], group: { grunt: 3, blaster: 1 }, from: [-Math.PI + 0.4, -Math.PI / 2] }, { at: [0, 4], group: { grunt: 2, blaster: 2, lancer: 1 }, from: [-0.6, 0.6] }, { at: [0, 34], group: { grunt: 3, brute: 1 }, from: [Math.PI - 0.6, Math.PI + 0.6] } ],
        trickle: { every: 15, cap: 7, group: { grunt: 2, blaster: 1 } }, from: [-Math.PI + 0.4, -0.4], doneLine: 'THEY ARE ON THE LANDING', doneSub: 'And the boat is on the other side.' },
      { kind: 'hold', title: 'BRING THE BOAT BACK', start: [0, 48, Math.PI], music: 'battle', boat: true, trouble: false,
        say: all('Everybody back to the landing. The boat has to come over once more, for all of us this time. Hold here, and keep those winches turning.'), task: all('Hold the landing until the boat is back'),
        at: [0, 51], r: 8.5, time: 40, awayRate: 0.35, squadRate: 0.7, holding: 'THE BOAT IS COMING', overrun: 'CLEAR THE LANDING', unguarded: 'THE LANDING IS UNGUARDED', doneLine: 'THE BOAT IS IN', doneSub: 'Everybody. Now.',
        pulses: [ { grunt: 3, blaster: 2 }, { grunt: 3, blaster: 1, lancer: 1 }, { grunt: 2, officer: 1, blaster: 2 }, { grunt: 3, brute: 1, blaster: 1 }, { grunt: 3, phalanx: 1, blaster: 1 } ], every: [8, 11], cap: 12, from: [-Math.PI + 0.5, -0.5], aggro: 9 },
      { kind: 'aboard', title: 'GET ABOARD', start: [0, 54, 0], music: 'calm', tellAt: Infinity, task: all('Get aboard the ferry'), doneLine: 'THE LAST FERRY', doneSub: 'Nobody left behind.' },
    ],
    done: all('Everybody is over. The Commander says his door is open to us, any night. I told him ours is too.'),
  },
};

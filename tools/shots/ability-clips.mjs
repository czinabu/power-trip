// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ABILITY CARDS' CLIPS, as data: what tools/shots/ability-cards.mjs films. The key is the file's name in public/abilities/.
// A STAGE is a place a hero's clips are shot: map (GAME.mapLevels), at [x, z, degrees they face], and the usual camera.
// A CLIP: hero, stage, secs, and
//   kit      the sandbox kit rows switched on (data/sandbox.js); every other row is off · form / weapon what is in hand
//   level    the Force Level that brings the Jedi this power (data/store.js `force`): as grand and as strong as it is when the card comes up, and no more
//   look     customizer picks for this clip alone (data/customize.js) · squad how many clones, squadAt where [side, ahead]
//   foes     [type, side, ahead, { live: fights back, hp }] : side is metres to the hero's right, ahead metres in front
//   do       [frame, what] at 60 frames a second: 'tap:c' or 'tap:c:20' (held 20 frames), 'down:space' / 'up:space' (lmb and
//            rmb too), 'turn:40:30' (the aim swept 40 degrees to the left over 30 frames), 'pitch:0.3', 'hurt:40', 'fell:0' (a squadmate goes down)
//   cam/aim  where the camera stands and looks, [side, up, ahead] of where the hero starts; camTo/aimTo it drifts there by
//            the end; follow [across, up] how much of the hero's own travel it goes with; fov
// Keep a clip to two or three seconds, start it just before the key goes down, and end it once the effect has settled.
const near = { cam: [4.4, 1.9, -2.6], aim: [-0.3, 1.15, 3], fov: 38 };
export const STAGES = {
  refuge: { map: 'refuge', at: [10, -10, 0], ...near },
  field:  { map: 'refuge', at: [-8, -14, 180], ...near },     // room to run and leap
  throne: { map: 'throne', at: [0, 0, 0], ...near },
  wrecks: { map: 'graveyard', at: [32, 20, 90], ...near },   // open sky
  canyon: { map: 'canyon', at: [10, 0, 90], ...near },
  range:  { map: 'kmRange', at: [0, 0, 0], ...near },
};
const three = [['grunt', -1.3, 6], ['grunt', 0.2, 6.8], ['grunt', 1.6, 6.2]];
const deep = (n) => three.map(([t, s, a]) => [t, s, a + n]);
const ring = [['grunt', -2.4, 2.2], ['grunt', 0.3, 3.4], ['grunt', 2.6, 2.4], ['grunt', -2.6, -1.4], ['grunt', -0.6, -2.8]];
const far = { cam: [5.8, 2.6, -4.2], aim: [-0.2, 1.1, 2.8], fov: 38 };
const chest = { cam: [-2.8, 1.7, 4], camTo: [-1.8, 1.7, 4.6], aim: [0, 1.3, 0], fov: 38 };   // the hero alone, from in front
const travel = { cam: [7.5, 1.9, 1], aim: [0, 1.9, 1], follow: [1, 1], fov: 44 };          // along beside them
const muzzle = { cam: [3, 1.8, 3.4], aim: [0.1, 1.3, 1], fov: 40 };                            // the gun, from ahead
const turntable = { hero: 'trooper', stage: 'range', secs: 3, weapon: 'rifle', cam: [2.4, 1.6, 4], camTo: [-1.8, 1.8, 4.2], aim: [0, 1.42, 0], fov: 39 };
const rank = (legion, kit = 'phase2', kama = 'none') => ({ helmet: kit, shoulders: kit, gear: kit === 'captain' ? 'phase2' : kit, kama, legion });

export const CLIPS = {
  // ---------------- the Jedi ----------------
  pull:    { hero: 'jedi', level: 5, stage: 'refuge', secs: 2, kit: ['pull'], foes: [['grunt', 0, 5.5]], do: [[14, 'tap:c']] },   // (a nudge as it comes, so it is filmed come into its strength)
  grasp:   { hero: 'jedi', level: 5, stage: 'refuge', secs: 3.4, kit: ['pull'], foes: [['grunt', 0, 6], ['grunt', -4.5, 6.5], ['grunt', -5.6, 5.2]], do: [[8, 'down:c'], [60, 'turn:42:30'], [120, 'up:c'], [124, 'tap:f']], cam: [4.6, 2.3, -4.4], aim: [-1.6, 1.4, 3.4], fov: 44 },
  jump:    { hero: 'jedi', level: 3, stage: 'field', secs: 3.4, kit: ['fj', 'slam'], foes: [['grunt', 0, 15], ['grunt', -1.9, 13.8], ['grunt', -1.7, 16.4]], do: [[0, 'down:w'], [16, 'down:space'], [60, 'up:w'], [104, 'tap:lmb'], [112, 'up:space']], ...travel },   // the leap, and the Dive Strike out of it
  path:    { hero: 'jedi', level: 7, stage: 'refuge', at: [-8.5, -12.5, 90], secs: 3.4, kit: ['path'], foes: [['grunt', -0.8, 20], ['grunt', 0.9, 21]], do: [[8, 'tap:f'], [9, 'down:w'], [104, 'tap:e'], [150, 'up:w']], cam: [8.5, 2.2, -1.5], aim: [0, 2, 2.2], follow: [1, 0.7], fov: 46 },   // (from the cracked ground: world/routes.js)
  throw:   { hero: 'jedi', level: 4, stage: 'refuge', secs: 2.4, kit: ['throw'], foes: three, do: [[8, 'down:rmb'], [14, 'tap:lmb'], [24, 'up:rmb']] },
  barrier: { hero: 'jedi', level: 4, stage: 'refuge', secs: 3.6, kit: ['barrier'], foes: [['blaster', -3, 8.5, { live: 1 }], ['blaster', -0.9, 9.6, { live: 1 }], ['blaster', 1.2, 9.2, { live: 1 }], ['blaster', 3.2, 8.4, { live: 1 }]], do: [[10, 'tap:v'], [146, 'tap:v']], ...far },
  jslam:   { hero: 'jedi', level: 5, stage: 'refuge', secs: 2.4, kit: ['slam'], foes: [['grunt', -1.4, 5], ['grunt', 0.2, 5.8], ['grunt', 1.6, 5]], do: [[10, 'tap:x']], ...far, follow: [0.4, 0.3] },
  mend:    { hero: 'jedi', level: 5, stage: 'refuge', secs: 2.6, kit: ['mend'], do: [[1, 'hurt:40'], [12, 'tap:x']], ...chest },
  judge:   { hero: 'jedi', level: 7, stage: 'refuge', secs: 2.6, kit: ['judge'], foes: three, do: [[10, 'down:r'], [110, 'up:r']] },
  judgeUp: { hero: 'jedi', level: 10, stage: 'refuge', secs: 2.8, kit: ['judge', 'judgeUp'], foes: [...three, ['grunt', -3.2, 7.6], ['grunt', 3.2, 8], ['grunt', -0.6, 9]], do: [[10, 'down:r'], [120, 'up:r']], ...far },
  repulse: { hero: 'jedi', level: 7, stage: 'refuge', secs: 2.2, kit: ['repulse'], foes: ring, do: [[14, 'tap:r']], ...far },
  repulseUp: { hero: 'jedi', level: 10, stage: 'refuge', secs: 2.4, kit: ['repulse', 'repulseUp'], foes: [...ring, ['grunt', -4, 5], ['grunt', 4.4, 5.4], ['grunt', 0.6, 6.6]], do: [[14, 'tap:r']], cam: [6.8, 3.4, -5.2], aim: [0, 1, 2], fov: 46 },
  grip:    { hero: 'jedi', level: 7, stage: 'refuge', secs: 3, kit: ['pull', 'graspMulti'], foes: three, do: [[8, 'down:c'], [118, 'up:c'], [122, 'tap:f']], ...far },
  // ---------------- the Mandalorian ----------------
  flame:   { hero: 'mando', stage: 'throne', secs: 2.8, kit: ['flame'], foes: [['grunt', -1.2, 4.4], ['grunt', 0.3, 5.2], ['grunt', 1.5, 4.6]], do: [[10, 'down:f'], [36, 'turn:16:26'], [66, 'turn:-26:30'], [110, 'up:f']] },
  dual:    { hero: 'mando', stage: 'throne', secs: 2.4, kit: ['dual'], foes: three, do: [[8, 'down:lmb'], [118, 'up:lmb']] },
  cells:   { hero: 'mando', stage: 'throne', secs: 2.6, kit: ['cells'], foes: three, do: [[8, 'tap:lmb'], [22, 'tap:lmb'], [36, 'tap:lmb'], [50, 'tap:lmb'], [64, 'tap:lmb'], [78, 'tap:lmb'], [92, 'tap:lmb'], [106, 'tap:lmb'], [120, 'tap:lmb'], [134, 'tap:lmb']], ...muzzle },
  jet:     { hero: 'mando', stage: 'wrecks', secs: 3.4, kit: ['jet'], do: [[0, 'down:w'], [10, 'down:space'], [84, 'down:shift'], [130, 'up:shift'], [140, 'up:space']], ...travel },
  grapple: { hero: 'mando', stage: 'throne', secs: 2.2, kit: ['grapple'], foes: [['grunt', 0, 9]], do: [[12, 'tap:x']] },
  mslam:   { hero: 'mando', stage: 'wrecks', secs: 2.8, kit: ['jet', 'mslam'], foes: [['grunt', -1.8, 1.8], ['grunt', 1.6, 2.4], ['grunt', 0, 3.2]], do: [[4, 'down:space'], [44, 'up:space'], [50, 'tap:x']], ...far, follow: [0.6, 0.75], fov: 44 },
  bacta:   { hero: 'mando', stage: 'throne', secs: 2.4, kit: ['bacta'], do: [[1, 'hurt:40'], [12, 'tap:g']], ...chest },
  birds:   { hero: 'mando', stage: 'wrecks', secs: 3.3, kit: ['birds'], foes: [...three, ['grunt', -3.2, 7.8], ['grunt', 3.4, 8]], do: [[2, 'turn:22:16'], [20, 'turn:-44:30'], [52, 'turn:22:14'], [70, 'tap:v']], ...far },
  deto:    { hero: 'mando', stage: 'wrecks', secs: 3.2, kit: ['deto'], foes: [['grunt', -1.2, 8], ['grunt', 0, 8.6], ['grunt', 1.3, 8]], do: [[10, 'tap:v']], ...far },
  disruptor: { hero: 'mando', stage: 'throne', secs: 2.6, kit: ['disruptor'], weapon: 'disruptor', foes: [['grunt', 0, 8]], do: [[4, 'down:rmb'], [54, 'tap:lmb'], [130, 'up:rmb']], cam: [5, 2, -1.8], aim: [0, 1.3, 3], fov: 44 },
  darksaber: { hero: 'mando', stage: 'throne', secs: 2.8, kit: ['darksaber'], weapon: 'darksaber', foes: [['grunt', -0.6, 2.8, { hp: 400 }], ['grunt', 1, 3.2, { hp: 400 }]], do: [[8, 'tap:lmb'], [44, 'tap:lmb'], [84, 'tap:lmb']], cam: [4.8, 2, -2.4], aim: [0, 1.4, 1.6], fov: 44 },
  missile: { hero: 'mando', stage: 'wrecks', secs: 2.4, kit: ['jet', 'jetmissile'], foes: [['grunt', -1.4, 10], ['grunt', 0, 10.8], ['grunt', 1.4, 10]], do: [[10, 'tap:z']], ...far },
  // ---------------- the clone trooper ----------------
  't-scan':     { hero: 'trooper', stage: 'canyon', secs: 2.4, kit: ['scan'], foes: three, do: [[12, 'tap:q']], ...far },
  't-frag3':    { hero: 'trooper', stage: 'canyon', secs: 3, weapon: 'rifle', foes: three, do: [[8, 'tap:g'], [50, 'tap:g']], ...far },
  't-cells':    { hero: 'trooper', stage: 'canyon', secs: 2.6, weapon: 'rifle', foes: three, do: [[8, 'tap:lmb'], [32, 'tap:lmb'], [56, 'tap:lmb'], [80, 'tap:lmb'], [104, 'tap:lmb'], [128, 'tap:lmb']], ...muzzle },
  't-modAuto':  { hero: 'trooper', stage: 'canyon', secs: 2.8, kit: ['modAuto'], foes: three, do: [[4, 'tap:1'], [40, 'down:lmb'], [150, 'up:lmb']] },
  't-modScope': { hero: 'trooper', stage: 'canyon', secs: 2.8, kit: ['modScope'], foes: [['grunt', -0.6, 9], ['grunt', 1.2, 9.6]], do: [[4, 'tap:1'], [34, 'down:rmb'], [70, 'tap:lmb'], [120, 'tap:lmb'], [156, 'up:rmb']], ...near },
  't-squad3':   { hero: 'trooper', stage: 'canyon', secs: 3, squad: 3, squadAt: [[-2.2, 1], [2.2, 0.6], [-3.8, -0.6]], foes: [['blaster', -2.2, 9, { live: 1 }], ['blaster', 0.4, 10, { live: 1 }], ['blaster', 2.6, 9, { live: 1 }]], cam: [1.6, 3.8, -8], aim: [0, 1, 4.5], fov: 50 },
  't-bshield':  { hero: 'trooper', stage: 'canyon', secs: 3, kit: ['bshield'], foes: [['blaster', -2.4, 9, { live: 1 }], ['blaster', 0.4, 10, { live: 1 }], ['blaster', 2.6, 9.4, { live: 1 }]], do: [[12, 'tap:v']], cam: [-6.4, 2.6, -4.6], aim: [0, 1.5, 3], fov: 48 },
  't-medic':    { hero: 'trooper', stage: 'canyon', secs: 2.6, kit: ['medic'], squad: 3, squadAt: [[0.2, 1.7], [2.6, 1.4], [-2.2, 0.4]], do: [[1, 'fell:0']], cam: [3.6, 2.2, 6], aim: [-0.4, 0.9, 1.4], fov: 40 },
  't-ion':      { hero: 'trooper', stage: 'canyon', secs: 2.6, kit: ['ion'], foes: three, do: [[10, 'tap:f']], ...far },
  't-breach':   { hero: 'trooper', stage: 'canyon', secs: 2.4, kit: ['breach'], foes: [['grunt', -1, 4], ['brute', 0.6, 4.8]], do: [[10, 'tap:f'], [62, 'tap:f']], ...far },
  't-commander': { hero: 'trooper', stage: 'canyon', secs: 4.2, kit: ['artillery'], foes: deep(2.5), do: [[8, 'tap:z']], cam: [5.8, 2.6, -4.2], aim: [0.6, 1.5, 4.4], fov: 46 },
  't-commando': { hero: 'trooper', stage: 'canyon', secs: 2.4, kit: ['launcher'], look: rank('yellow', 'commando'), weapon: 'launcher', foes: deep(2.5), do: [[16, 'tap:lmb']], ...far },
  't-strafe':   { hero: 'trooper', stage: 'canyon', secs: 3, kit: ['strafe'], foes: [...three, ['grunt', 0, 11], ['grunt', 1, 14]], do: [[4, 'tap:x']], cam: [-5.4, 2.2, -5], aim: [0.4, 1.9, 4], fov: 48 },
  // his promotions that change his kit (a sergeant's and a lieutenant's paint is too small to read here)
  't-captain':    { ...turntable, look: rank('red', 'captain') },
  't-marks':      { ...turntable, look: rank('yellow', 'captain') },
  't-promotion':  { ...turntable, look: rank('yellow', 'arc', 'long') },
  't-katarn':     { ...turntable, look: rank('yellow', 'commando') },
};

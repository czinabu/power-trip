// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ACADEMY ON MUSTAFAR: the Sith's home (data/hub.js HUBS.academy), the house Vexis keeps at the end of the ash road (data/ash-road.js,
// data/seven.js). The same plan as the other homes: five rooms, each its own build (world/arenas/academy-hub.js, the ac* layouts;
// data/worlds.js ACADEMY_WORLDS colours them), joined by great doors. Edit freely.
//
//        VEXIS'S STUDY --- THE FIRE HALL --- THE PRACTICE FLOOR
//                               |                    |
//                         THE LONG ROOM ------ THE ASH GATE  (the Wick)            (north is up)
//
// Sides: n is −z, s is +z, e is +x, w is −x (data/hub.js SIDE_OUT). There are no calls for aid here: nobody calls this house.

const PI = Math.PI;
export const ACADEMY_WINGS = {
  hall: {
    name: 'THE FIRE HALL', short: 'FIRE HALL',
    blurb: 'Fire under the floor and the mountain in the window. The black table sends you, and your party, anywhere.',
    level: { name: 'THE ACADEMY — THE FIRE HALL', sub: 'Mustafar. Walk up to a station and tap F.', arena: 64, layout: 'acHall', waves: [], hazards: {} },
    doors: { e: 'floor', w: 'study', s: 'longroom' },
    spawn: [0, 21, PI],
    stations: [
      { id: 'table', x: 0, z: -6, name: 'THE BLACK TABLE', act: 'council', r: 7 },
      { id: 'map', x: 9, z: 17, name: 'ACADEMY MAP', act: 'travel', r: 3.6 },
    ],
  },
  floor: {
    name: 'THE PRACTICE FLOOR', short: 'PRACTICE FLOOR',
    blurb: 'A ring worn into black stone by everybody who has stood in it. Learn the moves, fight anything, or see how long you can hold.',
    level: { name: 'THE ACADEMY — THE PRACTICE FLOOR', sub: 'Training, sparring and the long night.', arena: 76, layout: 'acFloor', waves: [], hazards: {} },
    doors: { w: 'hall', s: 'gate' },
    spawn: [-28, 0, PI / 2],
    stations: [
      { id: 'posts', x: -14, z: -21, name: 'THE POSTS', act: 'training' },
      { id: 'ring', x: 12, z: 0, name: 'THE WORN RING', act: 'sparring', r: 4 },
      { id: 'night', x: -14, z: 21, name: 'THE LONG NIGHT', act: 'proving' },
      { id: 'console', x: -31, z: 10, name: 'ACADEMY MAP', act: 'travel' },
      // DUEL MODE (game/duel-mode.js): the worn ring is the duel ring; spectators watch from the step against the east wall
      { id: 'duelring', x: 12, z: -19, name: 'DUEL RING', act: 'duel' },
      { id: 'honours', x: 28, z: -22, name: 'DUEL HONOURS', act: 'honours' },
    ],
  },
  longroom: {
    name: 'THE LONG ROOM', short: 'LONG ROOM',
    blurb: 'Thirteen beds, a table, and a lamp in the window that the whole road can see.',
    level: { name: 'THE ACADEMY — THE LONG ROOM', sub: 'Your things, by the door, where they have always been.', arena: 44, layout: 'acLong', waves: [], hazards: {} },
    doors: { n: 'hall', e: 'gate' },
    spawn: [0, -12, 0],
    stations: [
      { id: 'things', x: -7.4, z: -17, name: 'YOUR THINGS', act: 'forge', r: 3.4 },
      { id: 'console', x: 7.4, z: -17.4, name: 'ACADEMY MAP', act: 'travel', r: 3 },
    ],
  },
  study: {
    name: 'VEXIS\'S STUDY', short: 'THE STUDY',
    blurb: 'Every book the Order hid and he found. The names of everyone you have met are in one of them, and yours is in another.',
    level: { name: 'THE ACADEMY — VEXIS\'S STUDY', sub: 'His books, the black glass, and the record he keeps of you.', arena: 56, layout: 'acStudy', waves: [], hazards: {} },
    doors: { e: 'hall' },
    spawn: [18, 0, -PI / 2],
    stations: [
      { id: 'books', x: 0, z: 0, name: 'THE LOCKED BOOKS', act: 'codex', r: 4 },
      { id: 'glass', x: -10, z: -17, name: 'THE BLACK GLASS', act: 'profile' },
      { id: 'records', x: 10, z: -17, name: 'MISSION RECORDS', act: 'records' },
      { id: 'deeds', x: 0, z: 16, name: 'WHAT YOU HAVE WON', act: 'deeds' },   // (data/hub-growth.js DEEDS_HALL)
      { id: 'console', x: 21, z: 10, name: 'ACADEMY MAP', act: 'travel' },
    ],
  },
  gate: {
    name: 'THE ASH GATE', short: 'ASH GATE',
    blurb: 'The end of the road, under the lamp. Your ship stands here with its ramp down.',
    level: { name: 'THE ACADEMY — THE ASH GATE', sub: 'The Wick on its pad, ready for anywhere in the galaxy.', arena: 72, layout: 'acGate', waves: [], hazards: {} },
    doors: { n: 'floor', w: 'longroom' },
    spawn: [0, -24, 0],
    stations: [
      { id: 'shuttle', x: 8, z: -3, name: 'THE WICK', act: 'shuttle', r: 4 },
      { id: 'console', x: -10, z: -26, name: 'ACADEMY MAP', act: 'travel' },
    ],
  },
};
export const ACADEMY_ORDER = ['hall', 'floor', 'study', 'longroom', 'gate'];
// THE BEDS of the long room, in the order the story numbers them (data/recuts.js CUT_SPOTS.seven.beds): nine for the nine, and the four
// that were made up for the names in the daybook. `row`: how far either side of the middle they stand
export const LONG_BEDS = [[-12.6, 15], [12.6, 15], [-12.6, 11], [12.6, 11], [-12.6, 7], [12.6, 7], [-12.6, -4.5], [-12.6, -8.5], [12.6, -8.5], [12.6, -12.5], [-12.6, -12.5], [-12.6, 3], [12.6, 19]];

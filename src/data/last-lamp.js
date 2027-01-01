// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST LAMP: how CROSSED OUT ends (data/campaign-six.js), after The Empty Chair and by its answer (`chair`). Two short places, played by
// game/last-lamp.js, and the same thing in both of them: you light a lamp, and you wait, and this time somebody comes.
//
//   sat    the Citadel, on the floor of chapter 14. Two children who saw the light. Nobody here is ever left, and the thing under the chair
//          is pleased with you.
//   broke  the farmhouse, eight years on. There is nobody to send for anybody, and not everybody who set out has got here.
//
// Neither is the good one, and nobody in either may say that it is. What is under the chair is never named (Act IV's), and One's face is never
// seen: One's name isn't said either, only that there is one.

import { FARM } from '../world/arenas/farmhouse.js';

const YOU = 'YOU', ONE = 'THE FIRST BLADE', VOICE = 'A VOICE', CHILD = 'A CHILD', PI = Math.PI;
const say = (who, line, o) => ({ who, say: line, ...o });
export const LAST_IDS = { sat: 'lamp-citadel', broke: 'lamp-road' };
export const HUD = { lamp: 'LIGHT THE LAMP', door: 'OPEN THE DOOR', sit: 'SIT DOWN' };

const T = FARM.table, C = FARM.chairs[0], D = FARM.door;
/* `lamp`: where it stands (x, y, z) · `jobs`: what you do, in order · `kids`: where the nine are · `scene`: what comes of it */
export const LAST = {
  sat: {
    lamp: [2.5, 0.02, 27.2], glow: [26, 19], fill: [-1.6, 3.2, 21.5, 14],
    start: [say(YOU, 'It goes by the door tonight. You can see it from the stairs.')],
    jobs: [
      { at: [2.3, 25.7], r: 1.8, kind: 'hold', what: 'lightlamp', time: 2.0, hud: HUD.lamp, eye: [2.5, 0.5, 27.2], say: [say('SEFA', 'One brought a whole barrel. We don\'t have to turn it down any more.'), say(YOU, 'Then we won\'t.')] },
      { at: [0, 29.4], r: 1.9, kind: 'hold', what: 'leaveopen', time: 1.4, hud: HUD.door, eye: [0, 1.5, 31], act: 'open', say: [say(VOICE, 'They will come. You will see.')] },
    ],
    // the frame: the step before the door, +z toward it
    at: { x: 0, y: 0, z: 26, yaw: 0 }, you: [0, null, 0.4, PI], party: [[-2.6, null, 0.6], [3.8, null, 0.2], [-3.4, null, 1.6]], out: [0, 0.2, PI], gap: 0.6,
    kids: [[-1.5, 2.5], [-0.7, 3.1], [1.0, 2.8], [2.0, 3.0], [-2.3, 3.1], [0.3, 3.4], [-3.0, 2.4], [2.9, 1.9], [-1.4, 3.5]],
    one: { from: [-1.4, -13], to: [-1.5, -2.7] }, two: [{ seed: 11, from: [0.2, -14], to: [0.15, -2.3] }, { seed: 14, from: [1.0, -14.6], to: [0.95, -2.7] }],
    shots: {
      wide: { from: [5.8, 2.7, -7.8], to: [0.3, 1.6, 2.6], fov: 50, push: 0.05 },
      come: { from: [2.7, 1.9, 2.7], to: [-0.3, 1.2, -7], fov: 46, push: 0.05 },
      one: { from: [0.75, 1.75, -0.5], to: [-1.5, 1.85, -2.7], fov: 40, push: 0.04 },
      two: { from: [-0.75, 1.25, -0.3], to: [0.55, 0.95, -2.6], fov: 38, push: 0.05 },
      you: { from: [-0.9, 1.5, -2.0], to: [0, 1.8, 0.4], fov: 40, push: 0.05 },
      nine: { from: [2.6, 1.7, -1.0], to: [-0.8, 1.1, 3.0], fov: 46, push: 0.04 },
      lamp: { from: [0.6, 1.2, -1.6], to: [2.5, 0.5, 1.2], fov: 38, push: 0.1 },
    },
    beats: [
      { shot: 'wide', for: 2.6 },
      { shot: 'come', act: 'come', for: 2.8 },
      { shot: 'one', who: ONE, say: 'Two more. They walked down to where the ship was, and asked for the place with the lamp.', gap: 0.8 },
      { shot: 'two', who: CHILD, say: 'Is it true that nobody gets left here?' },
      { shot: 'you', who: YOU, say: 'It\'s true.', gap: 0.7 },
      { shot: 'lamp', who: VOICE, say: 'Nobody. Ever.', gap: 1.2 },
      { shot: 'two', who: CHILD, say: 'What if we don\'t like it?', gap: 1.6 },
      { shot: 'you', who: YOU, say: 'Then you tell me, and I take you home.' },
      { shot: 'two', who: CHILD, say: 'We haven\'t got one.', gap: 1.0 },
      { shot: 'you', who: YOU, say: 'Then there\'s soup. Go in. Mind the lamp.', gap: 0.6 },
      { shot: 'nine', act: 'in', who: 'TOMA', say: 'That\'s eleven.', gap: 1.0 },
      { shot: 'one', who: ONE, say: 'Shall I shut the door?' },
      { shot: 'you', who: YOU, say: 'No. Leave it.', gap: 1.2 },
      { shot: 'lamp', who: VOICE, say: 'You are so good at this. He never was.', gap: 1.8 },
      { shot: 'you', for: 2.4 },
      { shot: 'wide', for: 3.2 },
    ],
  },
  broke: {
    lamp: FARM.lamp, glow: [30, 22], fill: [-1.8, 2.7, 1.9, 13], shut: true,
    start: [say('SEFA', 'Can I put it where he had it?'), say(YOU, 'No. In the window.')],
    jobs: [
      { at: [FARM.lamp[0] - 0.3, FARM.lamp[2] - 1.5], r: 1.7, kind: 'hold', what: 'lightlamp', time: 2.0, hud: HUD.lamp, eye: [FARM.lamp[0], FARM.lamp[1] + 0.3, FARM.lamp[2]], say: [say('WEN', 'Shall I do a mark? There\'s chalk.'), say(YOU, 'We\'re not counting.')] },
      { at: [C[0] - 1.1, C[1] - 0.1], r: 1.6, kind: 'call', what: 'sitdown', hud: HUD.sit },
    ],
    at: { x: 0, y: 0, z: 0, yaw: 0 }, you: [C[0], null, C[1], 0], party: [[-2.6, null, -3.2], [-3.8, null, -2.6], [-1.6, null, -4.2]], out: [D.x + 0.4, 3.2, 0], gap: 0.6,
    kids: [[2.5, -1.4], [1.9, -3.1], [3.6, -3.7], [3.4, -2.2], [2.8, -4.3], [1.7, 0.7], [4.9, -1.2], [4.0, 3.9], [2.7, 0.0]],
    one: { from: [D.x + 0.1, FARM.hz + 7], to: [D.x + 0.05, FARM.hz + 1.7] }, stand: [D.x + 0.05, null, FARM.hz - 1.5, 0],
    shots: {
      wide: { from: [-6.6, 2.7, -4.9], to: [1.2, 1.0, 1.6], fov: 58, push: 0.04 },
      you: { from: [1.35, 1.75, 1.2], to: [C[0], 1.72, C[1]], fov: 36, push: 0.05 },
      kids: { from: [0.5, 1.6, 2.9], to: [2.5, 0.95, -2.0], fov: 44, push: 0.05 },
      sefa: { from: [1.5, 1.3, 1.9], to: [3.8, 1.05, 4.6], fov: 42, push: 0.05 },
      door: { from: [-1.7, 1.7, -1.9], to: [D.x, 1.4, FARM.hz], fov: 42, push: 0.07 },
      one: { from: [D.x - 1.75, 2.0, FARM.hz + 3.7], to: [D.x + 0.2, 1.7, FARM.hz - 0.4], fov: 42, push: 0.05 },
      in: { from: [D.x - 0.6, 1.85, FARM.hz + 0.75], to: [D.x + 0.1, 1.8, FARM.hz - 1.5], fov: 44, push: 0.04 },
      far: { from: [9.5, 2.5, 21], to: [0.4, 2.1, 5], fov: 40, push: 0.12 },
    },
    beats: [
      { shot: 'wide', for: 2.4 },
      { shot: 'kids', who: 'TOMA', say: 'Nobody\'s coming, are they?' },
      { shot: 'you', who: YOU, say: 'I don\'t know. That isn\'t what it\'s for.', gap: 0.8 },
      { shot: 'kids', who: 'DOV', say: 'What\'s it for?' },
      { shot: 'you', who: YOU, say: 'So that they\'d know which house.', gap: 2.2 },
      { shot: 'door', act: 'knock', for: 2.4 },
      { shot: 'kids', who: 'HARL', say: 'What do we do?', gap: 0.9 },
      { shot: 'you', who: YOU, say: 'We open it.', gap: 0.6 },
      { shot: 'in', act: 'open', for: 1.8 },
      { shot: 'one', who: ONE, say: 'You said that it wouldn\'t be locked.' },
      { shot: 'in', who: YOU, say: 'It isn\'t.', gap: 1.0 },
      { shot: 'one', who: ONE, say: 'Eleven of us set out for here. There are four at the gate.', gap: 1.6 },
      { shot: 'in', who: YOU, say: 'Five, with you.', gap: 1.4 },
      { shot: 'one', who: ONE, say: 'I have thought of it. My name.', gap: 1.4 },
      { shot: 'in', who: YOU, say: 'Come in and tell me.', gap: 1.4 },
      { shot: 'sefa', who: 'SEFA', say: 'Shall I put it out now?' },
      { shot: 'in', who: YOU, say: 'No. Leave it.', gap: 1.2 },
      { shot: 'far', for: 4.2 },
    ],
  },
};

const mission = (key, m) => ({ id: LAST_IDS[key], heroes: ['jedi'], story: 'crossed', rank: 3, campaignOnly: true, routes: false, kit: 7, ...m });
export const LAST_MISSIONS = [
  mission('sat', { title: 'THE LAMP BY THE DOOR', order: 17, blurb: 'you light a lamp by the door of the Citadel, and leave the door open', start: [0, 21.5, 0],
    level: { name: 'CROSSED OUT — THE LAMP BY THE DOOR', sub: 'The Citadel, Exegol. Thirty nights later.', arena: 64, floor: 0x3b3f4a, fog: 0x2a3448, sky: 0x0e1420, layout: 'sith', cut: 'twenty-seven-nights', finds: false, quiet: true, waves: [], hazards: {} },
    objectives: [{ kind: 'lastlamp', title: 'THIRTY NIGHTS LATER', music: 'calm', task: 'Light the lamp, and open the door' }], done: 'The door stays open.' }),
  mission('broke', { title: 'THE LAMP IN THE WINDOW', order: 18, blurb: 'you light a lamp in the window of an empty farmhouse, and sit down', start: [-0.6, 3.4, 0],
    level: { name: 'CROSSED OUT — THE LAMP IN THE WINDOW', sub: 'A farmhouse, on an empty road. Some weeks later.', arena: 56, floor: 0x5c5a40, fog: 0x2c4258, sky: 0x203a60, layout: 'farmhouse', later: true, waves: [], hazards: {}, quiet: true, bare: true, story: true, finds: false },
    objectives: [{ kind: 'lastlamp', title: 'A LAMP IN A WINDOW', music: 'calm', task: 'Light the lamp, and sit down' }], done: 'The lamp is still lit.' }),
];
/* THE LAST PAGE of the campaign, by how it ended */
export const LAST_PAGE = {
  sat: ['The lamp is lit', 'Nobody is ever left at the Citadel. The door is open, and children come to it out of the dark. Something under the floor is very pleased, and so far you haven\'t asked it why.'],
  broke: ['The lamp is lit', 'Nobody sits over them any more. Some of them got lost, and some of them are still walking. There is a farmhouse on an empty road with a lamp in the window, and the door isn\'t locked.'],
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW IT ENDS FOR A SIX WHO WALKED AWAY (data/campaign-six.js), by what became of Darth Vexis (`vexis`, data/throne-six.js). Two short places,
// played by game/crossed-ends.js, as the lamps are for a Six who went back (data/last-lamp.js):
//
//   vael    a cell under the temple, on the thirtieth night. Six was let think, once, that nobody was coming, and does not do it to him
//   ended   the back of the farmhouse, some weeks later. Vael has written the names out again, and there is a line through one of them
//
// Must stay true: neither is the good one. Nobody forgives anybody. What Six was called before is never said, only that there was a name.
// Vexis stood at the wall from the third night (chapter 11). The daybook had lines through four names and Six's.

import { CELL } from '../world/arenas/vael-cell.js';
import { MARKS } from './thirtieth-night.js';

const YOU = 'YOU', VAEL = 'MASTER VAEL', VEXIS = 'DARTH VEXIS', say = (who, line, o) => ({ who, say: line, ...o });
export const END_IDS = { vael: 'thirty-nights', ended: 'other-side' };
const L = CELL.lamp, C = CELL.crate;

export const NIGHT = {
  him: [-1.1, -24.9, 0.5], lamp: L,
  start: [say(VAEL, 'He\'s asked me what night it is. He won\'t tell me what he\'s counting from.'), say(YOU, 'I know what from.')],
  jobs: [
    { at: [L[0] + 0.2, L[2] + 1.0], r: 1.4, kind: 'hold', what: 'lightlamp', time: 1.7, hud: 'LIGHT THE LAMP', eye: [L[0], L[1] + 0.3, L[2]], say: [say(VEXIS, 'You needn\'t have lit that.'), say(YOU, 'It has to be lit before it\'s dark.'), say(VEXIS, 'I can\'t tell when that is, in here.')] },
    { at: [C.x + 0.6, C.z + 0.9], r: 1.6, kind: 'call', what: 'sitwith', hud: 'SIT DOWN' },
  ],
  you: [C.x, null, C.z, -2.42], party: [[-3.0, null, -20.9, 2.7], [1.7, null, -17.4], [-1.7, null, -17.4]], out: [C.x + 0.7, C.z + 0.9, -2.4], gap: 0.6,
  shots: {
    wide: { from: [3.3, 2.3, -20.4], to: [-0.4, 1.2, -24.4], fov: 50, push: 0.06 },
    him: { from: [0.35, 1.85, -23.55], to: [-1.1, 2.1, -24.9], fov: 44, push: 0.07 },
    close: { from: [-0.2, 1.95, -23.85], to: [-1.1, 2.18, -24.9], fov: 36, push: 0.05 },
    you: { from: [-0.75, 1.7, -24.35], to: [0.72, 1.62, -23.05], fov: 34, push: 0.06 },
    lamp: { from: [0.0, 1.35, -23.8], to: [0.95, 0.98, -25.2], fov: 36, push: 0.06 },
    two: { from: [3.45, 1.55, -24.6], to: [-0.4, 1.3, -24.2], fov: 46, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 2.2 },
    { shot: 'him', ...say(VEXIS, 'Thirty.') },
    { shot: 'you', ...say(YOU, 'Thirty.', { gap: 1.4 }) },
    { shot: 'him', ...say(VEXIS, 'I have been listening for you. In the passage. I thought, that is what Six would do.') },
    { shot: 'you', ...say(YOU, 'It\'s what you\'d do.', { gap: 1.0 }) },
    { shot: 'close', ...say(VEXIS, 'Were you never out there?') },
    { shot: 'you', ...say(YOU, 'Once. The third night. I got as far as the stairs.', { gap: 1.4 }) },
    { shot: 'him', ...say(VEXIS, 'The third is when I came to yours.') },
    { shot: 'you', ...say(YOU, 'I know. I went back up.') },
    { shot: 'two', ...say(VEXIS, 'Then why are you here?', { gap: 0.8 }) },
    { shot: 'you', ...say(YOU, 'To tell you how it works. If I\'m here, I\'ll knock. If I haven\'t knocked, then I\'m not here.') },
    { shot: 'close', ...say(VEXIS, 'That is colder than anything I did to you.') },
    { shot: 'you', ...say(YOU, 'Maybe. But you\'ll know.', { gap: 2.0 }) },
    { shot: 'him', ...say(VEXIS, 'Are you coming tomorrow?') },
    { shot: 'you', ...say(YOU, 'No. The night after.', { gap: 1.2 }) },
    { shot: 'close', ...say(VEXIS, 'I will count.') },
    { shot: 'you', ...say(YOU, 'You don\'t have to. I\'ve told you when.', { gap: 1.8 }) },
    { shot: 'lamp', ...say(VEXIS, 'Are you taking the lamp?', { gap: 0.8 }) },
    { shot: 'lamp', ...say(YOU, 'No. That\'s yours.', { gap: 1.4 }) },
    { shot: 'wide', for: 3.4 },
  ],
};

/* THE OTHER SIDE OF THE WALL. Its frame: out at the back of the house, +z toward the wall and the marks on it */
export const NAME = {
  hud: 'GO ROUND THE BACK', first: [say('HARL', 'He\'s been out there for ages. He\'s only looking at the wall.'), say(YOU, 'I\'ll go and get him.')],
  at: { x: MARKS[0] - 0.4, y: 0, z: MARKS[2] - 2.3, yaw: 0 }, near: 3, you: [0, null, 0, 0.5], party: [[0.4, null, -3.6], [2.8, null, -5.6], [0.8, null, -6]], out: [0, -1.2, 0], gap: 0.6,
  who: { vael: [VAEL, 1.35, 0.35, -1.7, false] }, crate: [0.75, 0.95], kids: { harl: [3.9, 1.2, -1.8], rua: [4.6, 0.7, -1.7] },
  shots: {
    wide: { from: [-3.4, 2.0, -3.9], to: [0.5, 1.6, 1.0], fov: 52, push: 0.05 },
    vael: { from: [0.35, 2.1, -1.3], to: [1.35, 2.0, 0.35], fov: 38, push: 0.05 },
    you: { from: [1.75, 2.12, -0.85], to: [0, 2.04, 0], fov: 38, push: 0.05 },
    marks: { from: [-1.2, 1.9, 0.1], to: [0.9, 2.35, 2.1], fov: 46, push: 0.08 },
    book: { from: [0.55, 2.0, -0.15], to: [0.75, 0.95, 0.95], fov: 38, push: 0.06 },
    harl: { from: [1.5, 1.7, -0.9], to: [3.9, 1.1, 1.2], fov: 42, push: 0.05 },
    far: { from: [-6.5, 2.4, -7.5], to: [0.6, 2.4, 2], fov: 46, push: 0.1 },
  },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'vael', ...say(VAEL, 'You buried him here.') },
    { shot: 'you', ...say(YOU, 'It\'s the last place where he was waiting for somebody.', { gap: 1.2 }) },
    { shot: 'marks', ...say(VAEL, 'And you\'ve left these up.') },
    { shot: 'you', ...say(YOU, 'He counted right.', { gap: 1.4 }) },
    { shot: 'vael', ...say(VAEL, 'I\'ve brought something. I\'ve written them all out again. I had most of them by heart.') },
    { shot: 'book', ...say(YOU, 'There\'s a line through that one.') },
    { shot: 'vael', ...say(VAEL, 'There was a line through it in the old one, so I put it in.', { gap: 0.8 }) },
    { shot: 'vael', ...say(VAEL, 'I saw an empty house, and I crossed you out. It was easier than looking.', { gap: 1.4 }) },
    { shot: 'you', ...say(YOU, 'You can\'t take a line out again.') },
    { shot: 'vael', ...say(VAEL, 'No. You write it again, underneath.', { gap: 1.0 }) },
    { shot: 'you', ...say(YOU, 'Don\'t write that one.') },
    { shot: 'vael', ...say(VAEL, 'It\'s your name.') },
    { shot: 'you', ...say(YOU, 'It\'s who you left here. Write Six.') },
    { shot: 'vael', ...say(VAEL, 'That\'s only a number.') },
    { shot: 'you', ...say(YOU, 'It\'s what they shout when they\'re looking for me.', { gap: 1.6 }) },
    { shot: 'book', act: 'write', for: 2.6 },
    { shot: 'harl', ...say('HARL', 'Six! Are you coming in?') },
    { shot: 'you', ...say(YOU, 'I\'m coming now.', { gap: 1.0 }) },
    { shot: 'far', for: 4.0 },
  ],
};

const farm = { arena: 56, floor: 0x5c5a40, fog: 0x2c4258, sky: 0x203a60, layout: 'farmhouse', later: true, waves: [], hazards: {}, quiet: true, bare: true, story: true, finds: false };
const mission = (key, m) => ({ id: END_IDS[key], heroes: ['jedi'], story: 'crossed', rank: 3, campaignOnly: true, routes: false, kit: 7, ...m });
export const END_MISSIONS = [
  mission('vael', { title: 'THIRTY NIGHTS', order: 19, blurb: 'you light a lamp for the man who once let you wait', start: [0, -17, Math.PI],
    level: { ...farm, name: 'CROSSED OUT — THIRTY NIGHTS', sub: 'A cell under the temple, Jedha. The thirtieth night.' },
    objectives: [{ kind: 'cellnight', title: 'THE THIRTIETH NIGHT', music: 'calm', task: 'Light the lamp, and sit down' }], done: 'The lamp is his.' }),
  mission('ended', { title: 'THE OTHER SIDE OF THE WALL', order: 20, blurb: 'somebody has written your name down again', start: [MARKS[0] - 2.5, MARKS[2] - 7.5, 0],
    level: { ...farm, name: 'CROSSED OUT — THE OTHER SIDE OF THE WALL', sub: 'A farmhouse, on an empty road. Some weeks later.' },
    objectives: [{ kind: 'wallname', title: 'THE OTHER SIDE OF THE WALL', music: 'calm', task: 'Go round the back' }], done: 'It is written down, and nobody has crossed it out.' }),
];
/* the last page, by how it ended */
export const END_PAGE = {
  vael: ['He knows which night', 'Darth Vexis is behind a door under the temple. Vael sits outside it every evening, and Six comes when Six has said so. Nine children are learning to be loud. Nobody has told them that it is over, because nobody is sure.'],
  ended: ['It is written down', 'There are two rows of marks on one wall, and a grave on the outside of it. There is a book with a line in it that can\'t be taken out, and a name written again underneath. Somebody in the house is shouting for Six.'],
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LEDGER OF NAMES, OPEN: what is written in it, and the half minute you spend with it on the terrace before you have to say
// what becomes of it (game/pages.js; the book itself is world/ledger-book.js). The names come back: Pell Andry in the pens on
// Tessaril (data/roll-call.js), Joss Tarrin in the stands on Exegol, Tavi if you go back for them (data/side-quests.js), and
// Ilsa, who was the first. Edit the words freely; the shots are in the book's own frame (+z toward you, over it).

const VAEL = 'MASTER VAEL', HERO = 'YOU';
// a page: name, the age they came at, where from, and what whoever wrote it thought you should know
export const PAGES = {
  pell: { name: 'Pell Andry', age: 'Six years old', from: 'Garel, the flower market', note: 'Hums when she is frightened.' },
  joss: { name: 'Joss Tarrin', age: 'Nine years old', from: 'Corvath, above the glassworks', note: 'Will not be told he cannot.' },
  tavi: { name: 'Tavi', age: 'Eight. No other name', from: 'Left at the gate at Bracca', note: 'Asks what everybody else is called.' },
  blank: null,
  front: { title: ['The Ledger', 'of Names'], note: 'So that somebody knows.', sign: 'O. Vael' },
  ilsa: { name: 'Ilsa Venn', age: 'Four years old', from: 'Jedha, the pilgrim steps', note: 'Counts everything.' },
};
export const OPEN = {
  at: [0, 0.34, 0], you: [0, null, 1.3, Math.PI], party: [[-1.5, null, 1.5], [1.6, null, 1.4], [0.7, null, 2.4]],
  vael: [[-3.2, -0.5], [-2.1, 0.3], [2.1, -0.9]],   // where he stands by, the first of them with a floor
  spreads: [['pell', 'joss'], ['tavi', 'blank'], ['front', 'ilsa']],
  gap: 0.35,
  shots: {
    wide: { from: [2.3, 1.75, 1.3], to: [0, 1.0, 0.8], fov: 50, push: 0.1 },
    book: { from: [0.0, 1.32, 0.52], to: [0, 0.4, 0.0], fov: 38, push: 0.06 },
    hers: { from: [0.1, 1.12, 0.5], to: [0.17, 0.4, 0.0], fov: 34, push: 0.12 },
    face: { from: [-0.5, 0.95, -0.42], to: [0.02, 1.52, 1.2], fov: 27, push: 0.06 },
  },
  beats: [
    { shot: 'wide', act: 'kneel', for: 1.7 },
    { shot: 'book', for: 1.2 },
    { ask: 'page', for: 12 },
    { act: 'turn', for: 1.3 },
    { shot: 'face', who: HERO, say: 'They are only children.', for: 1.8 },
    { shot: 'book', ask: 'front', for: 10 },
    { act: 'turn', for: 1.2 },
    { shot: 'hers', for: 2.4 },
    { shot: 'face', who: HERO, say: 'Ilsa is the first one in it.' },
    { who: VAEL, from: 'here', say: 'I found her on the pilgrim steps. She was counting them.' },
    { shot: 'book', act: 'burn', for: 1.6 },
  ],
  // the fire: how far in from its edges the paper has gone, at each spread, and in the end
  burn: [0.05, 0.075, 0.1, 0.16],
};

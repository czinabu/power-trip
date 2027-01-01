// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VAEL'S CHAINS, FOR SOMEBODY WHO WALKED AWAY: chapter 15 of CROSSED OUT for a Six who left Vexis (data/campaign-six.js). The Jedi's own chapter in
// the Citadel (data/missions.js chains) with two parts of its own in it (game/crossed.js):
//
//   THE LAST CHAIN    he can stand, nearly. He knows how many marks there are on the wall, and he knows who else has asked him something
//   THE NINE          at the gate, once everybody is out. Six left them in that house without a word, and they have been counting
//
// Must stay true: Vael got as far as the yard and saw the outside of the wall (chapter 11), so did Vexis; it has been nineteen nights since Six
// walked away; nobody forgives anybody, not Six Vael, not the nine Six. What becomes of the blade (`blade`, chapter 14) is seen by the nine.
// Nobody says he or she of Six, of the Knight or of a child.

export const CHAINS_SIX = 'chains-six';
const YOU = 'YOU', KNIGHT = 'THE KNIGHT', ILSA = 'ILSA VENN', VAEL = 'MASTER VAEL', say = (who, line, o) => ({ who, say: line, ...o });
export const NIGHTS = 'Nineteen';

/* THE LAST CHAIN. Its frame: under the steps of the throne, +z on toward it */
export const FREED = {
  hud: 'GO TO MASTER VAEL',
  at: { x: 0, y: 0, z: -13, yaw: Math.PI }, near: 4, you: [0, null, 0, 0], party: [[1.6, null, -3.2], [4, null, -0.4], [4.4, null, 1.6]], out: [0, -1.4, 0], gap: 0.6,
  who: { vael: [VAEL, 0.35, 2.0, Math.PI, false], knight: [KNIGHT, -1.75, 1.5, 2.2], ilsa: [ILSA, 2.3, 0.7, -1.9] },
  shots: {
    wide: { from: [3.8, 2.1, -3.0], to: [0, 1.7, 1.2], fov: 50, push: 0.07 },
    vael: { from: [-0.55, 2.1, 0.25], to: [0.35, 2.0, 2.0], fov: 36, push: 0.05 },
    you: { from: [0.95, 2.12, 1.95], to: [0, 2.06, 0], fov: 36, push: 0.05 },
    knight: { from: [-0.1, 2.12, 0.2], to: [-1.75, 2.05, 1.5], fov: 38, push: 0.05 },
    close: { from: [-0.35, 2.12, 0.55], to: [0.35, 2.2, 2.0], fov: 34, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.6 },
    { shot: 'vael', ...say(VAEL, 'I told all of you not to come for me.') },
    { shot: 'knight', ...say(KNIGHT, 'We heard you.', { gap: 0.9 }) },
    { shot: 'vael', ...say(VAEL, 'And you. Did you go and look at it?') },
    { shot: 'you', ...say(YOU, 'Twenty-seven.', { gap: 1.1 }) },
    { shot: 'close', ...say(VAEL, 'I\'d hoped that I had counted wrong.', { gap: 1.3 }) },
    { shot: 'you', ...say(YOU, 'I walked out. I left nine of them in his house.') },
    { shot: 'vael', ...say(VAEL, 'I know. One of them has brought me water every night.') },
    { shot: 'you', ...say(YOU, 'Harl.') },
    { shot: 'vael', ...say(VAEL, 'I was asked how long somebody can be gone and still be coming. I said that I was the wrong person to ask.', { gap: 0.8 }) },
    { shot: 'you', ...say(YOU, 'What did Harl say?') },
    { shot: 'close', ...say(VAEL, '"That\'s why I\'m asking you."', { gap: 1.8 }) },
    { shot: 'knight', ...say(KNIGHT, 'They\'re coming down out of the stands. We have to go.') },
    { shot: 'vael', ...say(VAEL, 'Then I\'ll go last.') },
    { shot: 'you', ...say(YOU, 'You can hardly stand up.') },
    { shot: 'close', ...say(VAEL, 'I\'ve tried going first.', { gap: 1.4 }) },
  ],
};

/* THE NINE. Its frame: inside the south gate, +z out toward it, and all of them in a row across it */
const red = (S) => S.blade !== 'white';
export const COUNTED = {
  hud: 'GO TO THE GATE',
  at: { x: 0, y: 0, z: 11, yaw: 0 }, near: 4, you: [0, null, 0, 0], party: [[-4.8, null, 2], [5.2, null, -2], [2, null, -2.4]], out: [0, -1.2, Math.PI], gap: 0.6, kids: {
    harl: [0.1, 2.0], rua: [-0.75, 2.35], bex: [0.95, 2.2], ona: [1.7, 2.75], ivo: [-1.55, 2.5], sefa: [0.45, 3.05], dov: [-2.25, 2.95], toma: [2.4, 3.1], wen: [-0.5, 3.25] },
  who: { ilsa: [ILSA, -3.0, 1.0, 1.4], vael: [VAEL, 3.2, 1.7, -2.0, false] },
  shots: {
    wide: { from: [-3.4, 2.1, -3.2], to: [0.2, 1.2, 2.2], fov: 52, push: 0.07 },
    harl: { from: [-0.6, 1.62, 0.35], to: [0.1, 1.05, 2.0], fov: 38, push: 0.05 },
    you: { from: [0.75, 1.75, 1.85], to: [0, 1.98, 0], fov: 38, push: 0.05 },
    row: { from: [0.3, 1.9, -0.7], to: [0.1, 1.0, 2.6], fov: 54, push: 0.06 },
    bex: { from: [0.1, 1.55, 0.6], to: [0.95, 1.05, 2.2], fov: 38, push: 0.05 },
    gate: { from: [1.7, 1.5, 4.6], to: [-0.1, 1.9, -1], fov: 50, push: 0.08 },
  },
  beatsFor: (S) => [
    { shot: 'wide', for: 1.8 },
    { shot: 'row', ...say('RUA', 'Nine.', { gap: 1.6 }) },
    ...(red(S) ? [{ shot: 'harl', ...say('HARL', 'We saw it from the window. The red one.', { gap: 0.8 }) }, { shot: 'you', ...say(YOU, 'I thought that you might.', { gap: 1.0 }) }]
      : [{ shot: 'harl', ...say('HARL', 'It\'s the wrong colour.', { gap: 0.8 }) }, { shot: 'you', ...say(YOU, 'I know. It\'s still me.', { gap: 1.0 }) }]),
    { shot: 'harl', ...say('HARL', 'You didn\'t say. You always say how many nights.') },
    { shot: 'you', ...say(YOU, 'I didn\'t know how many.', { gap: 1.0 }) },
    { shot: 'harl', ...say('HARL', 'It was ' + NIGHTS.toLowerCase() + '.') },
    { shot: 'you', ...say(YOU, 'I know. I counted them.') },
    { shot: 'harl', ...say('HARL', 'Where?') },
    { shot: 'you', ...say(YOU, 'Outside.', { gap: 1.8 }) },
    { shot: 'bex', ...say('BEX', 'He did it too. He told us. He said that he stood outside, and that he was sorry, and that it was what you do.', { gap: 1.2 }) },
    { shot: 'you', ...say(YOU, 'It isn\'t what you do.') },
    { shot: 'harl', ...say('HARL', 'But you did it.') },
    { shot: 'you', ...say(YOU, 'Yes.', { gap: 1.8 }) },
    { shot: 'row', ...say('IVO', 'He let us keep the lamp. He carried the oil up himself.', { gap: 0.8 }) },
    { shot: 'row', ...say('SEFA', 'Are you going to hurt him?', { gap: 1.0 }) },
    { shot: 'you', ...say(YOU, 'I don\'t know. I\'m going up there. You can see the door from here.') },
    { shot: 'harl', ...say('HARL', 'How many nights?') },
    { shot: 'you', ...say(YOU, 'None. It\'ll still be today.', { gap: 0.8 }) },
    { shot: 'harl', ...say('HARL', 'We\'re going to stand here, then. Where you can see us.', { gap: 1.6 }) },
    { shot: 'gate', for: 2.6 },
  ],
};

export function chainsSix(MISSIONS){
  const J = MISSIONS.chains, [chain, hold, duel] = J.objectives;
  return { ...J, id: CHAINS_SIX, story: 'crossed', order: 15, rank: 2, squadFrom: 0, grant: {},
    blurb: 'free the man who left you in a farmhouse, and get nine children past you',
    level: { ...J.level, name: 'CROSSED OUT — VAEL\'S CHAINS', sub: 'Vael is chained before the throne. The nine are somewhere in the stands.' },
    objectives: [
      { ...chain, say: 'I had the keys to these once. I\'ll take the left one. Stand at the other two until they give.' },
      { kind: 'chainsfreed', start: [0, -6, Math.PI], title: 'THE LAST CHAIN', music: 'calm', task: 'Go to Master Vael' },
      { ...hold, say: 'There are thirty of them, and nine. They\'re coming straight down the middle. Stay with them until the last one is through.' },
      { ...duel, say: 'That\'s the one who taught me to write names down. Don\'t listen to it.', line: 'You are in my book twice, Six. Once for them, and once for him.' },
      { kind: 'chainscounted', start: [0, 3, 0], title: 'THE NINE', music: 'calm', task: 'Go to the gate' },
    ],
    done: 'Vael is free, and all nine of them are standing where you can see them.' };
}

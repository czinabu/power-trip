// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// RETURN TO JEDHA, FOR SOMEBODY WHO WALKED AWAY: chapter 13 of CROSSED OUT for a Six who left Vexis (`wall: away`, data/campaign-six.js). The
// Jedi's own night at the burned temple (data/missions.js jedha-night) with two parts of its own round it (game/jedha-six.js):
//
//   THE STEPS     Ilsa is waiting on them. Both of them left nine children behind, and she says it first
//   ...           the seals and the dais, as they are, with her and the Knight beside you
//   NINE LAMPS    what the gate shows Six: a lamp for each of them, and something that puts them out (game/twists/ninelamps.js)
//   THE WINDOW    the gate is open, and somebody on the other side has left a light on
//
// Must stay true: Ilsa left the academy the morning of the dock and had told Harl she would be back; nobody forgives anybody; the nine are on
// Exegol by now, and don't know that Six is coming; Exegol is on no chart, so nobody says where it is.

export const JEDHA_ID = 'jedha-six', ILSA = 'ILSA VENN', KNIGHT = 'THE KNIGHT', ECHO = 'THE ECHO';
const YOU = 'YOU', say = (who, line, o) => ({ who, say: line, ...o });

export const HUD = { steps: 'GO UP TO HER', window: 'GO UP TO THE GATE' };
export const STEPS = { start: [0, 29, Math.PI], near: 2.9, begin: [say(YOU, 'She\'s early. She was always early.')] };

/* ON THE STEPS. Its frame: where you stop, +z on up to her and the dais */
export const AGAIN = {
  at: { x: 0, y: 0, z: 20.5, yaw: Math.PI }, you: [0, null, 0, 0], party: [[4.4, null, -2.8], [2.8, null, -0.8], [2, null, -3.2]], out: [0, 0, 0], gap: 0.6,
  her: { from: [0.55, 1.75, 0], beside: [1.05, 0.12, 0] },
  shots: {
    wide: { from: [-4.2, 2.0, -3.4], to: [0.3, 1.75, 1.2], fov: 46, push: 0.07 },
    her: { from: [-0.75, 2.05, 0.15], to: [0.5, 2.1, 1.75], fov: 36, push: 0.05 },
    you: { from: [-0.45, 2.1, 1.85], to: [0, 2.06, 0], fov: 36, push: 0.05 },
    close: { from: [-0.5, 2.08, 0.5], to: [0.52, 2.16, 1.75], fov: 32, push: 0.04 },
    both: { from: [3.5, 2.0, 1.7], to: [0.4, 1.8, 0.9], fov: 42, push: 0.05 },
    dais: { from: [0.5, 2.6, -3.0], to: [0.5, 2.6, 12], fov: 46, push: 0.06 },
  },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'you', ...say(YOU, 'Seven.', { gap: 1.1 }) },
    { shot: 'her', act: 'turn', for: 1.2 },
    { shot: 'her', ...say(ILSA, 'It\'s Ilsa. It took me a month to turn round when they said it.') },
    { shot: 'you', ...say(YOU, 'Does it get quicker?') },
    { shot: 'her', ...say(ILSA, 'You just saw.', { gap: 1.0 }) },
    { shot: 'close', ...say(ILSA, 'Is Toma still cold at night?') },
    { shot: 'you', ...say(YOU, 'There were two blankets on that bed when I left.', { gap: 1.3 }) },
    { shot: 'close', ...say(ILSA, 'What did you tell them?') },
    { shot: 'you', ...say(YOU, 'That I was going to look at a house.', { gap: 1.4 }) },
    { shot: 'close', ...say(ILSA, 'I told Harl that I\'d be back for supper.') },
    { shot: 'you', ...say(YOU, 'Harl kept you a plate. For a week.', { gap: 2.0 }) },
    { shot: 'wide', ...say(ILSA, 'Nobody here will tell you that it was all right to leave them.') },
    { shot: 'you', ...say(YOU, 'Good.', { gap: 1.0 }) },
    { shot: 'her', ...say(ILSA, 'You taught me where to put my feet. Then he pointed me at people, and I knew where to put them.') },
    { shot: 'you', ...say(YOU, 'I know.') },
    { shot: 'close', ...say(ILSA, 'I\'m not telling you so that you\'ll be sorry. I\'m telling you because I never said it to anybody.', { gap: 1.2 }) },
    { shot: 'both', ask: 'standby' },
    { shot: 'both', act: 'beside', for: 2.2 },
    { shot: 'dais', ...say(ILSA, 'Three seals. I stood watch over them, the night I let him in here.') },
    { shot: 'both', ...say(YOU, 'How long is the patrol?') },
    { shot: 'both', ...say(ILSA, 'One, two, wait. The same as everything.', { gap: 1.2 }) },
  ],
};

export const SAYS = {
  seals: 'There\'s a garrison walking the courtyard, and three seals on the gate. They haven\'t seen us. Break the seals before they do. We\'ll be on the steps.',
  dais: 'I can read it, but it takes as long as it takes. Hold the dais until I have it open, and keep off the summit while it burns.',
  echo: 'Whatever it shows you, it isn\'t there. It hits as if it is.',
};
export const LAMPS = { kind: 'ninelamps', at: [0, 0], ring: 10.5, reach: [4.5, 13], every: 6.5, pull: 3.0, near: 2.3, light: 0.55, open: 3.2, dark: 0.35, named: 'NINE LAMPS', kicker: 'THE GATE',
  line: 'It puts them out one at a time. Stand at the one it is reaching for, and it has nothing to hold on to. Any that are out, light again.' };

/* THE WINDOW. Its frame: at the foot of the dais, +z to the light */
export const WINDOW = {
  at: { x: 0, y: 0, z: 9.2, yaw: Math.PI }, near: 3.4, you: [0, null, 0, 0], party: [[-3.2, null, 0.4], [0.4, null, -3.6], [3.6, null, 0.4]], out: [0, -1.2, Math.PI], gap: 0.6,
  who: { her: [1.35, -0.25], knight: [-1.4, -0.35] }, light: [1.1, 13.5, 9.2],
  shots: {
    wide: { from: [3.6, 1.5, -4.6], to: [0, 3.2, 4], fov: 54, push: 0.07 },
    up: { from: [-0.5, 1.7, -2.4], to: [0.7, 9.4, 8.6], fov: 48, push: 0.09 },
    you: { from: [0.85, 2.05, 1.85], to: [0, 2.08, 0], fov: 36, push: 0.05 },
    her: { from: [-0.1, 2.05, 1.6], to: [1.4, 1.98, -0.25], fov: 36, push: 0.05 },
    knight: { from: [0.1, 2.1, 1.6], to: [-1.4, 2.06, -0.35], fov: 36, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'knight', ...say(KNIGHT, 'What did it show you?') },
    { shot: 'you', ...say(YOU, 'What I did.', { gap: 1.2 }) },
    { shot: 'up', act: 'light', for: 2.0 },
    { shot: 'you', ...say(YOU, 'There\'s a window.') },
    { shot: 'knight', ...say(KNIGHT, 'I can\'t see anything.') },
    { shot: 'up', ...say(YOU, 'High up, on the right. Somebody has left a lamp on.', { gap: 1.0 }) },
    { shot: 'her', ...say(ILSA, 'Sefa.', { gap: 1.0 }) },
    { shot: 'knight', ...say(KNIGHT, 'Do they know that you\'re coming?') },
    { shot: 'you', ...say(YOU, 'No. It isn\'t for me. It\'s for whoever\'s late.', { gap: 1.6 }) },
    { shot: 'her', ...say(ILSA, 'Then it\'s for us.', { gap: 1.0 }) },
    { shot: 'knight', ...say(KNIGHT, 'He\'ll know that it\'s open.') },
    { shot: 'you', ...say(YOU, 'He\'ll come down to meet you. He won\'t let it get as far as their door.') },
    { shot: 'knight', ...say(KNIGHT, 'You sound very sure of him.') },
    { shot: 'you', ...say(YOU, 'Of that.', { gap: 1.4 }) },
    { shot: 'up', for: 2.6 },
  ],
};

export function jedhaSix(MISSIONS){
  const J = MISSIONS['jedha-night'], [seals, dais, duel] = J.objectives;
  return { ...J, id: JEDHA_ID, title: 'RETURN TO JEDHA', story: 'crossed', order: 13, rank: 2, squadFrom: 1, start: STEPS.start,
    blurb: 'open the gate that you told the Jedi about, and see what it shows you',
    level: { ...J.level, name: 'CROSSED OUT — RETURN TO JEDHA' },
    objectives: [
      { kind: 'jedhasteps', start: STEPS.start, title: 'THE STEPS', music: 'calm', task: 'Go up to Ilsa' },
      { ...seals, start: [0, 18, Math.PI], say: SAYS.seals }, { ...dais, start: [0, 18, Math.PI], say: SAYS.dais, doneSub: 'Something steps out of it.' },
      { ...duel, start: [0, 18, Math.PI], title: 'NINE LAMPS', say: SAYS.echo, line: 'Nine lamps, and nobody up to mind them.', twist: LAMPS, trickle: null },
      { kind: 'jedhawindow', start: [0, 14, Math.PI], title: 'THE WINDOW', music: 'calm', task: 'Go up to the gate' },
    ],
    done: 'The gate is open, and there is a light on, on the other side of it.' };
}

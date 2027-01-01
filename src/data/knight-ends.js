// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW IT ENDS FOR A KNIGHT WHO WENT TO VEXIS (data/knight-road.js), by what was done with the chair (`chair`, data/knight-chair.js). Two short places,
// each a walk up to somebody (game/crossed.js):
//
//   sat     the Citadel, some weeks later. Ilsa's count is taught there now, and Vael has come in at the open door, and doesn't look at you
//   broke   the temple steps on Jedha. Tarn Odo is sitting on them, and asks which side of the door you stand on
//
// Must stay true: neither is the good one, and nobody forgives anybody. Six taught Ilsa the wait in her count. Nobody knows whose voice is in the
// Citadel, and nobody knows if Darth Vexis is dead.

import { SIX, GUARD } from './knight-road.js';

const YOU = 'YOU', VAEL = 'MASTER VAEL', ONE = 'THE FIRST BLADE', TARN = 'TARN ODO', VOICE = 'A VOICE', PI = Math.PI, say = (who, line, o) => ({ who, say: line, ...o });
export const KNIGHT_ENDS = { sat: 'knight-hall', broke: 'knight-steps' };

/* THE COUNT. Its frame: on the floor before the door, +z to it. The nine are in two rows with Six, and he has stopped just inside */
export const HALL = {
  hud: 'SOMEBODY HAS COME IN', first: [say(SIX, 'One. Two. Wait.'), say('TOMA', 'Why do we wait?'), say(SIX, 'Because somebody might not be ready.')],
  at: { x: 0, y: 0, z: 22, yaw: 0 }, near: 3, you: [0, null, 0, 0], party: [[1.6, null, -4.4], [5.2, null, 0], [2.4, null, 0]], out: [0, -1.4, PI], gap: 0.6,
  who: { vael: [VAEL, 0.3, 2.5, PI - 0.5, false], six: [SIX, -4.4, 2.7, PI, false], one: [ONE, 3.9, 3.9, PI, false] },
  kids: { harl: [-3.0, 1.1], sefa: [-3.9, 0.7], toma: [-4.9, 0.9], rua: [-5.8, 1.3], bex: [-3.3, -0.3], dov: [-4.3, -0.5], ivo: [-5.3, -0.4] },
  lamp: [2.5, 0.02, 27.2],
  shots: {
    wide: { from: [4.6, 2.5, -4.4], to: [-1.0, 1.5, 2.2], fov: 52, push: 0.06 },
    vael: { from: [-0.9, 2.05, 0.3], to: [0.3, 2.02, 2.5], fov: 38, push: 0.05 },
    you: { from: [1.15, 2.05, 1.75], to: [0, 2.05, 0], fov: 38, push: 0.05 },
    six: { from: [-2.6, 1.95, -1.9], to: [-4.3, 1.5, 2.2], fov: 48, push: 0.05 },
    harl: { from: [-1.7, 1.6, -0.5], to: [-3.0, 1.15, 1.1], fov: 40, push: 0.05 },
    two: { from: [3.3, 1.95, 1.1], to: [0.1, 1.85, 1.2], fov: 42, push: 0.05 },
    door: { from: [-1.0, 1.9, -1.0], to: [0.4, 1.8, 7.5], fov: 46, push: 0.08 },
  },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'vael', ...say(VAEL, 'That\'s Ilsa\'s count.') },
    { shot: 'six', ...say(SIX, 'I taught it to her.', { gap: 1.0 }) },
    { shot: 'you', ...say(YOU, 'Nobody stopped you at the door.') },
    { shot: 'vael', ...say(VAEL, 'No. It was open.', { gap: 1.2 }) },
    { by: 'tarn', struck: { by: 'general', struck: { shot: 'vael', ...say(VAEL, 'The clones cut me down, and told me that you had gone in so that I would live. I would never have asked you for it.') }, else: { shot: 'vael', ...say(VAEL, 'Kast cut me down, and told me that you had gone in so that I would live. I would never have asked you for it.') } }, else: { shot: 'vael', ...say(VAEL, 'Tarn cut me down. He said that you had gone in so that I would live. I would never have asked you for it.') } },
    { shot: 'you', ...say(YOU, 'I know you wouldn\'t.') },
    { shot: 'vael', ...say(VAEL, 'Then why?', { gap: 0.9 }) },
    { shot: 'you', ...say(YOU, 'I couldn\'t let go of you.', { gap: 1.4 }) },
    { shot: 'vael', ...say(VAEL, 'No. He couldn\'t, either. It\'s how all of this began.', { gap: 1.6 }) },
    { shot: 'you', ...say(YOU, 'You can look at me.', { gap: 2.0 }) },
    { shot: 'two', ...say(VAEL, 'I came to ask if any of them want to come home with me.') },
    { shot: 'you', ...say(YOU, 'Ask them.', { gap: 0.8 }) },
    { shot: 'harl', ...say('HARL', 'Is there a lamp there?') },
    { shot: 'vael', ...say(VAEL, 'There could be.') },
    { shot: 'harl', ...say('HARL', 'We\'ve got one.', { gap: 1.8 }) },
    { shot: 'two', ...say(VAEL, 'I\'ll come again. I won\'t tell them a night.') },
    { shot: 'you', ...say(YOU, 'They\'ll be here.', { gap: 1.0 }) },
    { shot: 'door', act: 'leave', for: 3.0 },
    { shot: 'you', ...say(VOICE, 'He will be back. He left something here.', { gap: 1.4 }) },
    { shot: 'six', ...say(SIX, 'Again. One. Two.', { gap: 2.2 }) },
    { shot: 'wide', for: 3.0 },
  ],
};

// (with Tarn struck down it is General Kast, or the clones without her, who sits on the steps, and says what he would have said; `words` is game/choices.js storyWords)
export const withoutTarn = (D, dead, words) => {
  const who = words(GUARD), to = (w) => dead && w === TARN ? who : w;
  return { ...D, who: Object.fromEntries(Object.entries(D.who).map(([k, [w, ...at]]) => [k, [to(w), ...at]])), beats: words(D.beats).map(b => b.who ? { ...b, who: to(b.who) } : b) };
};

/* THE STEPS. Its frame: where you stop, +z on up to him and the burned door. Six and two of the nine have stopped at the bottom */
export const STEPS = {
  hud: 'GO UP TO HIM', first: [say('SEFA', 'Is that him?'), say(YOU, 'Yes. Wait here, till somebody says.')],
  at: { x: 0, y: 0, z: 20.5, yaw: PI }, near: 2.9, you: [0, null, 0, 0], party: [[5.6, null, -3.6], [2, null, -0.4], [3.6, null, -4.4]], out: [0, 0.4, 0], gap: 0.6,
  who: { tarn: [TARN, 0.55, 1.9, PI + 0.2, false], six: [SIX, -2.2, -4.6, 0, false] }, kids: { sefa: [-1.1, -4.3, 0], harl: [-3.2, -4.2, 0] },
  shots: {
    wide: { from: [-4.4, 2.1, -3.0], to: [0.3, 1.8, 1.2], fov: 48, push: 0.06 },
    tarn: { from: [-0.8, 2.1, 0.1], to: [0.5, 2.24, 1.9], fov: 36, push: 0.05 },
    close: { from: [-0.6, 2.15, 0.35], to: [0.53, 2.3, 1.9], fov: 32, push: 0.04 },
    you: { from: [-0.5, 2.1, 1.85], to: [0, 2.06, 0], fov: 36, push: 0.05 },
    both: { from: [3.5, 2.0, 1.7], to: [0.4, 1.85, 0.9], fov: 42, push: 0.05 },
    foot: { from: [0.9, 2.5, 1.2], to: [-2.0, 1.0, -4.4], fov: 44, push: 0.07 },
    far: { from: [-0.4, 2.2, -8.5], to: [0.3, 2.6, 8], fov: 46, push: 0.08 },
  },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'tarn', ...say(TARN, 'That\'s far enough.', { gap: 0.9 }) },
    { by: 'tarn', struck: { shot: 'tarn', ...say(TARN, 'Tarn used to sit out here at night, in case somebody came. I do it now.') }, else: { shot: 'tarn', ...say(TARN, 'I called your name up those stairs until I had no voice.') } },
    { by: 'tarn', struck: { shot: 'you', ...say(YOU, 'I know why you have to.', { gap: 1.2 }) }, else: { shot: 'you', ...say(YOU, 'I heard you. On the road.') } },
    { by: 'tarn', struck: { shot: 'close', ...say(TARN, 'I offered you a place on my ship, and you kept walking.') }, else: { shot: 'close', ...say(TARN, 'And you kept walking.') } },
    { shot: 'you', ...say(YOU, 'There were nine of them.', { gap: 1.6 }) },
    { shot: 'you', ...say(YOU, 'How is he?') },
    { shot: 'tarn', ...say(TARN, 'He eats. He\'s asked me what you did, and I\'ve told him. He asked me why, and I said that he had better ask you.', { gap: 1.2 }) },
    { shot: 'close', ...say(TARN, 'So. Which side of this door do you stand on?', { gap: 1.8 }) },
    { shot: 'you', ...say(YOU, 'I\'ve stood on both. There were children on both.', { gap: 1.0 }) },
    { shot: 'close', ...say(TARN, 'That isn\'t an answer.') },
    { shot: 'you', ...say(YOU, 'No.', { gap: 2.0 }) },
    { shot: 'foot', ...say(TARN, 'Who\'s that, with the lamp?') },
    { shot: 'you', ...say(YOU, 'That\'s Sefa. And Six. There are eight more in the ship. They won\'t come up until somebody says.') },
    { shot: 'tarn', ...say(TARN, 'Says what?') },
    { shot: 'you', ...say(YOU, 'That it isn\'t locked.', { gap: 1.8 }) },
    { shot: 'both', ...say(TARN, 'It burned down. There\'s nothing on it to lock.', { gap: 1.4 }) },
    { shot: 'close', ...say(TARN, 'I\'m not telling you that it\'s all right.') },
    { shot: 'you', ...say(YOU, 'I know.', { gap: 1.0 }) },
    { shot: 'tarn', ...say(TARN, 'Tell them to mind the third step.', { gap: 1.4 }) },
    { shot: 'foot', act: 'up', ...say('SEFA', 'Shall I put it out now?') },
    { shot: 'both', ...say(YOU, 'No. Leave it.', { gap: 1.0 }) },
    { shot: 'far', for: 4.0 },
  ],
};

export function knightEnds(MISSIONS){
  const J = MISSIONS['jedha-night'], own = { heroes: ['jedi'], story: 'crossed', rank: 2, campaignOnly: true, routes: false, kit: 7 };
  return [
    { ...own, id: KNIGHT_ENDS.sat, title: 'ONE, TWO, WAIT', order: 21, blurb: 'somebody has walked in at the door that you left open', start: [0, 12, 0],
      level: { name: 'ONE, TWO, WAIT', sub: 'The Citadel, Exegol. Some weeks later.', arena: 64, floor: 0x3b3f4a, fog: 0x2a3448, sky: 0x0e1420, layout: 'sith', cut: 'twenty-seven-nights', finds: false, quiet: true, waves: [], hazards: {} },
      objectives: [{ kind: 'knighthall', title: 'ONE, TWO, WAIT', music: 'calm', task: 'Go over to whoever has come in' }], done: 'The door stays open, and so far he hasn\'t come back.' },
    { ...own, id: KNIGHT_ENDS.broke, title: 'THE THIRD STEP', order: 22, blurb: 'you walk back up the temple steps', start: [0, 29, PI],
      level: { ...J.level, name: 'THE THIRD STEP', sub: 'The temple, Jedha. Some weeks later.', quiet: true, finds: false, waves: [], hazards: {} },
      objectives: [{ kind: 'knightsteps', title: 'THE THIRD STEP', music: 'calm', task: 'Go up to him' }], done: 'Nobody has said that it is all right. The door isn\'t locked.' },
  ];
}
/* the last card (data/campaign-jedi.js JEDI_ENDINGS has the ones for a Knight who stayed) */
export const WENT_ENDINGS = {
  'went-sat': { title: 'ENOUGH HANDS', world: 'THE CITADEL, EXEGOL',
    lines: ['Vael is free, and he comes when he can, and he doesn\'t look at you. Nobody is ever left at the Citadel. Ilsa\'s count is taught there now, with the wait in it.',
            'Your blade is still blue. People come a long way to see that.', 'Something under the floor is very pleased with you. It asks after him sometimes.'] },
  'went-broke': { title: 'THE THIRD STEP', world: 'JEDHA, THE TEMPLE',
    lines: ['There are nine beds in the east wing that weren\'t there before, and a lamp by the door that nobody will put out.', { by: 'tarn', else: 'Six sleeps in the passage. Tarn has stopped asking why.', struck: { by: 'general', struck: 'Six sleeps in the passage. Nobody asks why.', else: 'Six sleeps in the passage. Kast has stopped asking why.' } },
            'Vael came down on the fourth morning and sat across from you, and neither of you said anything. He came down again on the fifth.',
            'And under the temple, the old Sith gate has not gone quiet since Exegol. You know that voice now. You never found out whose it was.'] },
};

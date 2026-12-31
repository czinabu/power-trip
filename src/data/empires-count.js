// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE EMPIRE'S COUNT: chapter 9 of CROSSED OUT (data/campaign-six.js). The Empire comes to count what is in the mountain, and nine children
// and Six have to be nobody for an hour. Played by game/empires-count.js in the rooms of data/seven.js, by day, with a few things more in
// them (world/arenas/recuts/seven.js; the places are CUT_SPOTS.count). The duel's twist is game/twists/hercount.js.
//
// It is about being counted. A child who is counted is taken; a child who is not doesn't exist. Six hides them as numbers, and calls them
// back out by name. And it works too well: the house looks empty, and the Empire does not keep beds empty. Thirty children are sent to
// fill them, in cells, with overseers. That is what the Jedi will find here (data/missions-jedi.js academy-vael).
//
// Ilsa's wait saves them: Vexis had wanted it out of her count (data/seven.js), and the Empire knows her by it.
// Vexis is asked if he wants the thirty, and says yes. Nobody excuses it. Nobody says who hid Six; he may only say that he knew a man.

import { CUT_SPOTS } from './recuts.js';

export const COUNT_ID = 'empires-count';
const P = CUT_SPOTS.count, VEXIS = 'DARTH VEXIS', YOU = 'YOU', AUDITOR = 'THE AUDITOR', EXAMINER = 'THE EXAMINER';
const say = (who, line, o) => ({ who, say: line, ...o });

/* PUT THE HOUSE AWAY. The nine by the cell they came out of (data/the-nine.js `block`), and the three places there are. Every three have
   something that gives them away, and one of the places hides it (`best`). Put them anywhere: wherever is wrong, somebody will need you */
export const THREES = [
  { lead: 'bex', at: [-2.6, 22.6], best: 'irons', tell: [say('BEX', 'I count when I\'m frightened. Out loud. I don\'t know that I\'m doing it.')],
    good: [say('BEX', 'It\'s so loud in here.'), say(YOU, 'That\'s why.')], bad: [say('BEX', 'I\'ll try not to. I always try not to.')],
    slip: say('BEX', 'Four. Five. Six.'), hush: say(YOU, 'In your head, Bex.') },
  { lead: 'toma', at: [2.6, 20.6], best: 'cloth', tell: [say('TOMA', 'If I lie down I\'ll be asleep. Then I kick.')],
    good: [say('TOMA', 'There isn\'t room to fall over.'), say(YOU, 'Good.')], bad: [say('TOMA', 'It\'s warm. I\'m only going to shut my eyes.')],
    slip: say('IVO', 'Toma\'s asleep. Toma\'s kicking.'), hush: say(YOU, 'Hold on to both feet, Ivo.') },
  { lead: 'sefa', at: [-2.6, 18.2], best: 'beds', tell: [say('SEFA', 'Can you see the lamp from there? I don\'t mind if I can see the lamp.')],
    good: [say('SEFA', 'I can see it.'), say(YOU, 'Then look at it, and don\'t look at anything else.')], bad: [say('SEFA', 'I can\'t see it from here.')],
    slip: say('SEFA', 'I only want to see if it\'s on.'), hush: say(YOU, 'It\'s on. Get back in.') },
];
export const HIDES = {
  irons: { name: 'UNDER THE IRONS', what: 'HOT, AND LOUD' }, cloth: { name: 'BEHIND THE CLOTH', what: 'STANDING ROOM ONLY' }, beds: { name: 'UNDER THE SPARE BEDS', what: 'YOU CAN SEE THE LAMP' },
};
export const HUD = {
  hide: 'HIDE THEM, THREE AT A TIME', take: 'SEE WHAT GIVES THEM AWAY', put: 'FIND THEM A PLACE',
  walk: 'STAY OUT OF THE RED LIGHT', ahead: 'STAY AHEAD OF THEM', cups: 'NINE CUPS ON THE TABLE', shoes: 'NINE PAIRS OF SHOES AT THE DOOR', slip: 'SOMEBODY IS GIVING THEMSELVES AWAY', mask: 'PUT ON HER MASK', ring: 'GO TO THE CIRCLE',
  call: 'CALL THEM OUT BY NAME', rua: 'ONE IS MISSING',
};
export const WORDS = {
  start: [say(VEXIS, 'They are on the road, Six. An Auditor, two guards, and a thing that sees.'), say(VEXIS, 'Put the house away. Three at a time. Ask what frightens them before you choose where.')],
  home: { tove: say('TOVE', 'I\'ll be on the roof. Nobody is better than me at not being here.'), clerk: say('THE CLERK', 'I know that Auditor. She checked my sums twice a year. I shall be in the coal.') },
  away: [say('RUA', 'So if they count, it\'s nought.'), say(YOU, 'It\'s nought.'), say(VEXIS, 'The gate, Six. Don\'t be seen.')],
  cups: [say(YOU, 'Nine cups. Rua.')], shoes: [say(YOU, 'Who puts their shoes in a row?')],
  mask: [say(YOU, 'It smells of her.')],
};
/* THE COUNT: where the party goes, how long it stands there and what is said. `due`: what must be gone by then */
export const ROUND = [
  { id: 'gate', at: P.gate, wait: 6.5, lines: [say(AUDITOR, 'Lord Vexis. I shall be an hour.'), say(VEXIS, 'You will be as long as you like. There is nothing here.')] },
  { id: 'ring', at: [0, -7.5], wait: 3.6, lines: [say(AUDITOR, 'This floor is worn.'), say(VEXIS, 'I walk up and down.')] },
  { id: 'table', at: [5.6, -15.2], wait: 4, due: 'cups', lines: [say(AUDITOR, 'One table. Cold.')], found: [say(AUDITOR, 'Nine cups.'), say(VEXIS, 'I throw them at the wall when I am bored.')] },
  { id: 'irons', at: [9.4, 3.4], wait: 4.4, due: 'irons', lines: [say(AUDITOR, 'What is under the irons?'), say(VEXIS, 'Fire. Put your hand in, if you have to write it down.')] },
  { id: 'cloth', at: [-10.4, 8.6], wait: 4, due: 'cloth', lines: [say(AUDITOR, 'And behind that?'), say(VEXIS, 'A wall.')] },
  { id: 'door', at: [0, 10.4], wait: 0, due: 'shoes', found: [say(AUDITOR, 'Small shoes.'), say(VEXIS, 'They were here when I came.')] },
  { id: 'beds', at: [1.4, 17.6], wait: 4.4, due: 'beds', lines: [say(AUDITOR, 'Thirteen beds.'), say(VEXIS, 'They came with the house.')] },
  { id: 'lamp', at: [1.4, 27.4], wait: 7, lines: [say(AUDITOR, 'You can see this from the road.'), say(VEXIS, 'Then you had no trouble finding us.')] },
  { id: 'turn', at: [-2.0, 27.0], wait: 0 }, { id: 'back', at: [-2.0, 18.6], wait: 0 }, { id: 'out', at: [0, 10.4], wait: 0 }, { id: 'wait', at: [-1.6, -1.4], wait: 1e9 },
];
/* WHAT GOES WRONG AND WHEN: from the moment they get to `from`, until they get to where it is `due` */
export const TROUBLE = { cups: 'gate', shoes: 'irons', irons: 'table', cloth: 'irons', beds: 'cloth' };
export const PARTY = { speed: 1.75, eye: { range: 9.5, fov: 0.44, sweep: 0.8, near: 3.0 }, fill: 1.15, fade: 0.4, blind: 5 };   // m/s · how far and how wide the thing sees, how far it turns, and how near anybody has to be to hear you · how fast you are seen, and forgotten · s they look the other way
/* SEEN: he covers for you, and the second time it costs somebody */
export const COVERS = [
  [say(AUDITOR, 'What was that?'), say(VEXIS, 'The mountain. It is not a well mountain.')],
  [say(VEXIS, 'Your man was looking at me.'), say(AUDITOR, 'That was a guard of the Empire, my lord.'), say(VEXIS, 'Then count him.')],
  [say(VEXIS, 'Auditor. You have dropped your pen.')],
  [say(VEXIS, 'I would keep my eyes on the floor. People fall.')],
];

/* IN THE CIRCLE, in her mask. Its frame: the middle of it, +z back toward the long room */
const R = { x: P.ring[0], y: 0, z: P.ring[1], yaw: 0 };
export const CALLED = {
  at: R, you: [0.1, null, 3.0, Math.PI], party: [[2.6, null, 4], [-2.6, null, 4], [0, null, 5.2]], out: [0.1, 3.6, Math.PI], gap: 0.5,
  examiner: [0, -2.6, 0], auditor: [-4.4, -0.9, 1.5], vexis: [4.9, -1.5, -1.4], guards: [[-6.2, -2.6, 1.2], [-6.6, 0.6, 1.7]],
  shots: {
    wide: { from: [2.2, 2.7, 8.8], to: [0.1, 1.6, -1.2], fov: 50, push: 0.06 },
    aud: { from: [-2.3, 2.0, 0.6], to: [-4.4, 1.85, -0.9], fov: 38, push: 0.05 },
    vexis: { from: [2.2, 2.1, 0.8], to: [4.9, 2.35, -1.5], fov: 42, push: 0.05 },
    you: { from: [-0.9, 2.0, 0.9], to: [0.1, 1.92, 3.0], fov: 36, push: 0.07 },
    ex: { from: [0.95, 2.1, 0.3], to: [0, 2.0, -2.6], fov: 36, push: 0.07 },
    two: { from: [4.6, 1.9, 1.0], to: [0, 1.7, 0.2], fov: 46, push: 0.06 },
  },
  beats: [
    { shot: 'wide', for: 1.6 },
    { shot: 'aud', who: AUDITOR, say: 'One lord. Thirteen beds. And one apprentice on the books, whom I had not seen.' },
    { shot: 'vexis', who: VEXIS, say: 'She was dressing.' },
    { shot: 'aud', who: AUDITOR, say: 'Seven. The file says that she opened the temple on Jedha. It does not say who taught her.' },
    { shot: 'vexis', who: VEXIS, say: 'I did.', gap: 0.7 },
    { shot: 'aud', who: AUDITOR, say: 'Then you won\'t mind if my Examiner looks at the work.' },
    { shot: 'ex', who: EXAMINER, say: 'There is a habit in the file. One, two. Then she waits. Then three.', gap: 0.5 },
    { shot: 'you', for: 1.8 },
    { shot: 'ex', who: EXAMINER, say: 'Is that right?' },
    { shot: 'you', for: 1.5 },
    { shot: 'vexis', who: VEXIS, say: 'She doesn\'t talk.', gap: 0.8 },
    { shot: 'two', who: EXAMINER, say: 'Then show me.', gap: 0.5 },
  ],
};
/* AND AFTER IT, the same frame: what an empty house is for */
export const TOLD = {
  at: R, you: [0.2, null, 1.9, Math.PI], party: CALLED.party, out: [0.6, 4.2, 0], gap: 0.55,
  examiner: [0, 0, 0], auditor: [-3.4, 0.6, 1.4], vexis: [3.6, -0.6, -1.4], guards: CALLED.guards, go: [-15.6, 1.4],
  shots: {
    wide: { from: [-2.6, 2.5, 6.6], to: [0.3, 1.5, 0], fov: 50, push: 0.06 },
    ex: { from: [0.95, 1.6, 1.4], to: [0, 1.25, 0], fov: 36, push: 0.06 },
    aud: { from: [-0.9, 2.1, 2.0], to: [-3.4, 2.0, 0.6], fov: 38, push: 0.05 },
    near: { from: [-1.45, 2.1, 1.65], to: [-3.4, 2.06, 0.6], fov: 34, push: 0.07 },
    vexis: { from: [0.5, 2.15, 1.3], to: [3.6, 2.55, -0.6], fov: 42, push: 0.05 },
    you: { from: [-1.0, 2.05, -0.1], to: [0.2, 2.0, 1.9], fov: 38, push: 0.05 },
    two: { from: [2.2, 2.7, 5.2], to: [-7, 1.3, 0.6], fov: 50, push: 0.05 },
  },
  beats: [
    { shot: 'wide', for: 1.5 },
    { shot: 'ex', who: EXAMINER, say: 'That is her.', gap: 0.6 },
    { shot: 'aud', who: AUDITOR, say: 'One lord. One apprentice. Twelve beds with nobody in them.' },
    { shot: 'vexis', who: VEXIS, say: 'Then you have what you came for.' },
    { shot: 'aud', who: AUDITOR, say: 'Not quite. There is a ship over Sullust with thirty children on it, and nowhere to put them down.', gap: 0.9 },
    { shot: 'you', for: 1.4 },
    { shot: 'vexis', who: VEXIS, say: 'This is a school. It is not a pen.' },
    { shot: 'near', who: AUDITOR, say: 'It has room. I have counted it.', gap: 0.9 },
    { shot: 'near', who: AUDITOR, say: 'They will be here tomorrow, with cells and overseers. You won\'t have to lift a finger.' },
    { shot: 'vexis', who: VEXIS, say: 'And if I say no?' },
    { shot: 'near', who: AUDITOR, say: 'Then I should have to ask you what the beds are for.', gap: 1.6 },
    { shot: 'two', act: 'go', for: 2.6 },
  ],
};
/* CALLED OUT AGAIN */
export const CALLS = {
  names: [say(YOU, 'Harl. Ona. Bex. Come out.'), say(YOU, 'Ivo. Toma. Rua. It\'s over.'), say(YOU, 'Wen. Sefa. Dov. You can come out.')],
  gone: [say('IVO', 'Rua went. Rua said that there were too many of us.')],
  back: [say('HARL', 'We never breathed. Not once.'), null, say('WEN', 'Were they looking for us, or just for anybody?')],
  rua: [say(YOU, 'Rua.'), say('RUA', 'I thought if I went somewhere else, and they found the others, there\'d be eight. And they wouldn\'t look for nine.'), say(YOU, 'There are nine.'), say('RUA', 'The lady stood right there. I could see her boots.'), say(YOU, 'There are nine, Rua. Come out.')],
};
/* BY THE LAMP, with all of them. Its frame: the window, +z into the room */
export const AFTER = {
  at: { x: 0, y: 0, z: 31.2, yaw: Math.PI }, you: [0.9, null, 3.0, -0.5], party: [[2.6, null, 4.4], [-3.6, null, 3.4], [0, null, 7]], out: [0.9, 4.2, 0], gap: 0.6,
  vexis: { from: [-0.6, 15], to: [-1.7, 5.2], yaw: 2.4 }, kids: [[3.0, 3.0], [3.7, 2.0], [2.5, 1.5], [-2.4, 2.2], [1.5, 0.95], [-3.4, 2.9], [-3.4, 1.4], [-0.2, 0.9], [-1.5, 1.1]],   // (in the order of data/the-nine.js)
  shots: {
    wide: { from: [3.0, 2.7, 7.6], to: [-0.5, 1.5, 2.2], fov: 52, push: 0.06 },
    vexis: { from: [0.5, 1.95, 2.9], to: [-1.7, 2.45, 5.2], fov: 42, push: 0.05 },
    near: { from: [0.35, 2.25, 3.1], to: [-1.7, 2.72, 5.2], fov: 34, push: 0.06 },
    you: { from: [-0.75, 2.1, 4.3], to: [0.9, 1.92, 3.0], fov: 38, push: 0.05 },
    kids: { from: [-0.4, 1.6, 4.0], to: [1.7, 1.05, 1.4], fov: 48, push: 0.05 },
    rua: { from: [0.8, 1.4, 2.7], to: [1.5, 1.15, 0.95], fov: 36, push: 0.05 },
    harl: { from: [1.6, 1.5, 3.9], to: [3.0, 1.2, 3.0], fov: 40, push: 0.05 },
    lamp: { from: [0.35, 1.5, 2.7], to: [-0.1, 1.45, 0.1], fov: 46, push: 0.06 },
  },
  open: [
    { shot: 'wide', for: 1.4, act: 'come' },
    { shot: 'vexis', who: VEXIS, say: 'Nine?' },
    { shot: 'rua', who: 'RUA', say: 'Nine. I counted.', gap: 0.6 },
    { shot: 'near', who: VEXIS, say: 'You did it too well, Six. They saw an empty house. The Empire can\'t bear an empty house.' },
    { shot: 'you', who: YOU, say: 'Thirty.' },
    { shot: 'near', who: VEXIS, say: 'Tomorrow. In cells.', gap: 0.8 },
  ],
  paid: [ { shot: 'near', who: VEXIS, say: 'And one of their guards is dead, because he was the nearest when that thing saw your sleeve. I thought that you should know what it came to.', gap: 1.0 } ],
  close: [
    { shot: 'you', who: YOU, say: 'You could have said no.' },
    { shot: 'near', who: VEXIS, say: 'And then she asks about the beds.', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'You want them.', gap: 1.5 },
    { shot: 'near', who: VEXIS, say: 'I want them off that ship.', gap: 1.2 },
    { shot: 'near', who: VEXIS, say: 'Yes. I want them.', gap: 1.4 },
    { shot: 'you', who: YOU, say: 'I left the wait in. In her count.' },
    { shot: 'vexis', who: VEXIS, say: 'I heard. I told you to have it out of her, and it is the only reason that anybody here is alive.', gap: 1.0 },
    { shot: 'harl', who: 'HARL', say: 'Will somebody come for them? The thirty?' },
    { shot: 'near', who: VEXIS, say: 'I should think so. I used to know a man who could never leave a house full of children alone.', gap: 0.8 },
    { shot: 'you', who: YOU, say: 'What happened to him?' },
    { shot: 'near', who: VEXIS, say: 'He is late. He is generally late.', gap: 1.4 },
    { shot: 'lamp', who: 'SEFA', say: 'Is it still on?' },
    { shot: 'lamp', who: YOU, say: 'It\'s still on.', gap: 1.6 },
  ],
};

export const COUNT_MISSION = {
  id: COUNT_ID, title: 'THE EMPIRE\'S COUNT', heroes: ['jedi'], story: 'crossed', order: 9, rank: 2, campaignOnly: true, routes: false,
  blurb: 'nine children to hide, a red light to stay out of, and a duel you have to fight as somebody else',
  level: { name: 'CROSSED OUT — THE EMPIRE\'S COUNT', sub: 'The academy, Mustafar. There is a ship on the road.', arena: 72, floor: 0x5c5064, fog: 0x3a2a3a, sky: 0x1c1420, layout: 'foundry', cut: COUNT_ID, finds: false, waves: [], hazards: {} },
  start: P.start, kit: 5,
  objectives: [
    { kind: 'counthide', title: 'PUT THE HOUSE AWAY', music: 'calm', task: 'Hide the nine, three at a time' },
    { kind: 'countround', start: [6.4, 9.2, Math.PI], title: 'THE COUNT', music: 'calm', task: 'Stay out of the red light, and ahead of them' },
    { kind: 'duel', start: [P.ring[0], P.ring[1] + 3.4, Math.PI], title: 'FIGHT AS SEVEN', music: 'duel', task: 'One, two, wait, three',
      foe: 'acolyte', name: EXAMINER, form: 'makashi', kicker: 'WHO READS THE FILES', line: 'One. Two. Go on.', hp: 3.0, dmg: 0.95, scale: 1.04, tint: 0x8a8e98, at: [P.ring[0], P.ring[1] - 2.4],
      duel: { block: 0.84, posture: 165, feint: 0.15, chain: 2, counter: 0.45 }, rage: 0.35, rageDuel: { chain: 3, counter: 0.6 }, yields: 'counttold',
      twist: { kind: 'hercount', wait: 0.7, late: 2.6, ward: 0.3, open: 3.4, named: 'FIGHT AS SHE DOES', kicker: 'ONE, TWO, WAIT, THREE', line: { jedi: 'Two cuts. Hold your blade for a breath. Then the third.' } } },
    { kind: 'countcall', start: [0, 3, 0], title: 'CALL THEM OUT', music: 'calm', task: 'They won\'t come until they hear their names' },
  ],
  done: 'Nine cups went back on the table. Rua asked for thirty more.',
};

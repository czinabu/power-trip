// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE KNIGHT'S ROAD THROUGH THE CITADEL: the Jedi's story for a Knight who went to Vexis on the dock in Ilsa's place (`cross: went`), so that Vael
// would live. From there it is the Sith's half of it (data/campaign-six.js `wall: back`), with Six standing beside you instead of the
// other way about. Each chapter is one of Six's own, on the same ground and played by the same file, told to somebody else:
//
//   data/knight-stays.js and on   the words, the places and the lenses that are the Knight's; whatever they leave out is Six's
//   told(own, theirs, on)         the two laid over each other (game/whoever-stays.js and on ask for it as the mission begins)
//
// `tells` on a mission names the one whose game file plays it. Must stay true all the way down: the Knight turned on nobody and is not turned in
// a night. The blade is blue and stays so. They wouldn't let go of somebody, for the second time. Nobody says he or she of the Knight or of Six.

export const SIX = 'SIX';
// who speaks for the Order out there: General Kast, or, for a Knight who struck her down at her trial, the clones who came out of Longwater
export const CLONE = { by: 'sexton', lost: 'HINGE', else: 'COMMANDER SEXTON' }, GUARD = { by: 'general', struck: CLONE, else: 'GENERAL KAST' };
export const SIX_FIGHTS = { name: SIX, role: 'jedi', hero: 'jedi', cast: SIX, stance: 'juyo', blade: 0xff2a3c, model: 'acolyte', color: 0x17161b, eye: 0xff2a3c, cloth: 0x171518 };

const lay = (a, b) => a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)
  ? { ...a, ...Object.fromEntries(Object.keys(b).map(k => [k, lay(a[k], b[k])])) } : b;
const spoken = (v, k, words) => !words ? v : k === 'WORDS' ? words(v) : v && v.beats ? { ...v, beats: words(v.beats) } : v;
// a chapter's data as it is told here: lists are swapped whole, everything else is laid over what Six has
// (`words` fills in what goes by an answer, such as who speaks if you struck Tarn down: storyWords in game/choices.js, for lines only, not for places)
export const told = (own, theirs, on, words) => on ? { ...own, ...Object.fromEntries(Object.keys(theirs).map(k => [k, spoken(lay(own[k], theirs[k]), k, words)])) } : own;

export const KNIGHT_CHAPTERS = [
  { id: 'knight-stays', act: 2, kind: 'mission', mission: 'knight-stays', world: 'THE ACADEMY, MUSTAFAR',
    title: 'WHOEVER STAYS', voice: 'DARTH VEXIS',
    brief: ['You came in on her ship, in her place, and nobody has put you in chains. He only asked if you were cold.', 'There are children here. You took thirty out of this house once, and nobody told you that there were nine more.'],
    lines: { chapter: [], clear: [] } },
  { id: 'knight-ships', act: 2, kind: 'mission', mission: 'knight-ships', world: 'THE ACADEMY GATE, MUSTAFAR',
    title: 'THE BLACK SHIPS', voice: 'DARTH VEXIS', guests: [SIX_FIGHTS],
    brief: ['It is the second night. Six has the bed by the door, and you have the floor in front of it, and neither of you is asleep.', 'The Empire paid for this house and counted two people in it. It has thought about that, and it is coming back.'],
    talk: { lines: [['HARL', 'Are you a prisoner?'], ['YOU', 'I don\'t know. Nobody has said.'], ['HARL', 'If you were, we\'d have been told to watch you.'], ['YOU', 'Were you?'], ['HARL', 'Yes.']] },
    lines: { chapter: [], clear: [] } },
  { id: 'knight-nights', act: 2, kind: 'mission', mission: 'knight-nights', world: 'THE CITADEL, EXEGOL',
    title: 'TWENTY-SEVEN NIGHTS', voice: 'DARTH VEXIS',
    brief: ['You have been looking for this place for a year, and they brought you in by the front door and asked if you were hungry.', 'Six was left in a farmhouse when Six was twelve, and waited there for thirty nights. On twenty-seven of them, somebody was outside.'],
    talk: { lines: [[SIX, 'He had a reason for all of them. He\'ll tell you, if you ask.'], ['YOU', 'Have you asked?'], [SIX, 'I\'ve asked him if it was time for bed. I\'ve asked him to pass the salt.'], ['YOU', 'Do you want me there?'], [SIX, 'Yes.']] },
    lines: { chapter: [], clear: [] } },
  { id: 'knight-middle', act: 2, kind: 'mission', mission: 'knight-middle', world: 'BEHIND THE CITADEL, EXEGOL',
    title: 'THE MIDDLE OF THE ROAD', voice: 'DARTH VEXIS',
    brief: ['The Jedi are on the front stairs, and he has gone down to them. You and Six are to take all nine out by the back.', 'The people on one side of that road came here to find you. They have been told whose ship you walked onto.'],
    talk: { lines: [['WEN', 'Are those your friends, on the stairs?'], ['YOU', 'Yes.'], ['WEN', 'Are they going to be cross?'], ['YOU', 'I think so.']] },
    lines: { chapter: [], clear: [] } },
  { id: 'knight-chair', act: 2, kind: 'mission', mission: 'knight-chair', world: 'THE CITADEL, EXEGOL',
    title: 'THE EMPTY CHAIR', voice: 'THE FIRST BLADE',
    brief: ['The storm has stopped, and there is morning over the Citadel. Nobody here has seen one before.', 'One is somewhere inside, on the way to the chair. You told Six that you were coming back.'],
    talk: { lines: [['SEFA', 'If I turn it right down, it lasts longer. But then you can\'t see it from up there.'], ['YOU', 'Leave it up.'], ['SEFA', 'Then you\'ll have to be quick.'], ['YOU', 'I know.']] },
    lines: { chapter: [], clear: [] } },
  // and how it ends, by what you did with the chair (data/knight-ends.js)
  { id: 'knight-hall', act: 2, when: { chair: 'sat' }, kind: 'mission', mission: 'knight-hall', world: 'THE CITADEL, EXEGOL',
    title: 'ONE, TWO, WAIT', voice: 'THE FIRST BLADE', brief: ['Nobody is left outside now. The door is open in the daytime and at night, and there is oil for the lamp.', 'Six has the nine out on the floor in the mornings. They are learning to count.'], lines: { chapter: [], clear: [] } },
  { id: 'knight-steps', act: 2, when: { chair: 'broke' }, kind: 'mission', mission: 'knight-steps', world: 'JEDHA, THE TEMPLE STEPS',
    title: 'THE THIRD STEP', voice: GUARD, brief: ['You were back before the oil went. Nobody knew where to go after that, and then Sefa asked you where you used to live.', { by: 'tarn', else: 'Tarn Odo has been sitting on those steps every night since Exegol. He hasn\'t told anybody what for.', struck: { by: 'general', struck: 'Somebody has to sit on those steps at night, where Tarn Odo used to. The clones have been taking it in turns.', else: 'General Kast has been sitting on those steps every night since Exegol, where Tarn Odo used to.' } }], lines: { chapter: [], clear: [] } },
];

/* WHAT IT TEACHES, AND WHEN: which of these stands for each of the Jedi's chapters it replaces (data/store.js names those) */
const STANDS = { 'return': 'knight-stays', spearhead: 'knight-ships', chains: 'knight-nights' };
export const knightCloses = (id) => STANDS[id] || id;

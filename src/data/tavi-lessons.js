// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT YOU TEACH TAVI: six lessons, played at the temple with your own hands (game/lesson.js), and each of them something
// Tavi then does by themselves in a fight, when it counts (allies/tavi-lessons.js). Edit the words and numbers freely.
//
// THE RULES
//   · One lesson for each stage Tavi reaches: a Youngling can be taught one, a Padawan two, with their own saber three. The
//     first three are the ones you chose, so which three they are is the first thing about Tavi that is yours. Once Tavi is a
//     Knight the rest can be taught too: nothing is ever locked away.
//   · A lesson is learned the moment the drill is done, and kept for good.
//   · In the fight each one has a rest of its own (`rest`, s). Holding on is once a level, or once every `waves` waves.
//   · Against a boss or anyone with a name they help, and never win it for you (HELP).
//
// One lesson: id · path: the way of the Order it belongs to (guardian: stands in front · consular: lifts, mends, lets go ·
// sentinel: where nobody is looking). drill: how it is played, need: how many times · ask, how: what the panel and the drill
// say · does: what Tavi does with it · call: what Tavi shouts as they do it · tag: over their head · recall: what Tavi says
// to themselves at the trial, with nobody there to say it (data/tavi-trial.js)

import { PATHS, PATH_IDS } from './jedi-paths.js';

const TAVI = 'TAVI', YOU = 'YOU';

export const LESSONS = [
  { id: 'back', path: 'guardian', name: 'AT YOUR BACK', drill: 'guard', need: 3, rest: 13, reach: 11,
    how: 'BLOCK TAVI\'S CUTS', key: 'HOLD RIGHT MOUSE as the cut comes', does: 'steps in behind you and stops a blow you can\'t see',
    open: [[YOU, 'Come at me. As hard as you like.'], [TAVI, 'What if I hit you?'], [YOU, 'Then I was standing in the wrong place.']],
    good: ['Again.', 'You didn\'t even move your feet!', 'One more.'], bad: 'Guard up. Meet it.',
    close: [[YOU, 'That is all a guard is. You stand where it is going to land.'], [TAVI, 'Even if it isn\'t for you?'], [YOU, 'Mostly then.']],
    call: ['BEHIND YOU!', 'I HAVE YOUR BACK!', 'NOT TODAY!'], tag: 'AT YOUR BACK', recall: 'Stand where it is going to land. Mostly when it isn\'t for you.' },
  { id: 'both', path: 'guardian', name: 'BOTH BLADES', drill: 'both', need: 3, rest: 9, reach: 12, hit: 2.2,
    how: 'CUT THE POST WHEN TAVI CUTS', key: 'LEFT MOUSE when Tavi says NOW', does: 'cuts with you when a foe\'s guard breaks',
    open: [[YOU, 'Two blades, one cut. You call it.'], [TAVI, 'Me? I call it?']],
    good: ['Together!', 'That was the same second!', 'Now!'], bad: 'Too far apart. Listen for me.',
    close: [[TAVI, 'It sounds different when it\'s both of us.'], [YOU, 'It should.']],
    call: ['NOW!', 'TOGETHER!'], tag: 'BOTH BLADES', recall: 'It sounds different on your own. So make it loud.' },
  { id: 'hold', path: 'consular', name: 'HOLD ON', drill: 'lift', need: 3, rest: 0, waves: 5, reach: 40, back: 0.35, throw: 9,
    how: 'LIFT THE STONES TOGETHER', key: 'HOLD F until it is up', does: 'pulls you back up when a blow would have finished you, once a level',
    open: [[TAVI, 'It\'s too big for me.'], [YOU, 'It is too big for me. Take the other side of it.']],
    good: ['It moved!', 'I can feel you on the other end of it.', 'Don\'t let go. Don\'t let go.'], bad: 'It slipped. Again, slower.',
    close: [[TAVI, 'I almost dropped it.'], [YOU, 'So did I.'], [TAVI, 'You did not.'], [YOU, 'That is why there are two of us.']],
    call: ['HOLD ON!', 'I\'VE GOT YOU! HOLD ON!'], tag: 'HOLD ON', recall: 'It is too big for me. So hold on, and lift anyway.' },
  { id: 'mercy', path: 'consular', name: 'LET THEM GO', drill: 'still', need: 3, rest: 15, reach: 10, under: 0.34,
    how: 'BLADE OUT, STAND STILL', key: 'PRESS Z to put your blade out, then do not move', does: 'talks a beaten soldier into throwing the weapon down',
    open: [[YOU, 'Put yours to my neck. I will not stop you.'], [TAVI, 'Why would I do that?'], [YOU, 'To find out if you can stop.']],
    good: ['I stopped. I stopped!', 'You didn\'t blink.', 'It\'s harder than hitting.'], bad: 'Blade out, and stand still. It is Tavi who has to stop.',
    close: [[TAVI, 'It\'s much harder than hitting.'], [YOU, 'Yes. Remember that, when somebody drops theirs.']],
    call: ['IT\'S OVER. PUT IT DOWN.', 'YOU CAN GO HOME. GO ON.', 'YOU DON\'T HAVE TO DO THIS.'], quit: ['I\'M DONE! I\'M DONE!', 'ALL RIGHT! ALL RIGHT!', 'I QUIT!'], tag: 'LET THEM GO', recall: 'Stopping is harder than hitting. I can do the hard one.' },
  { id: 'slip', path: 'sentinel', name: 'NOT WHERE YOU WERE', drill: 'dodge', need: 3, rest: 8, reach: 13, hit: 2,
    how: 'DODGE TAVI\'S CUTS', key: 'SHIFT as the cut comes', does: 'strikes whoever just missed you',
    open: [[TAVI, 'You said I\'m not allowed to hit you.'], [YOU, 'I said you would not be able to.']],
    good: ['Hey!', 'That isn\'t fair!', 'Where did you go?'], bad: 'Don\'t stand there. Go.',
    close: [[YOU, 'What did you see, when you missed?'], [TAVI, 'The floor.'], [YOU, 'So does everybody. That is when to strike.']],
    call: ['YOU MISSED!', 'OVER HERE!'], tag: 'NOT WHERE YOU WERE', recall: 'When they miss, they look at the floor.' },
  { id: 'shadow', path: 'sentinel', name: 'OUT OF SIGHT', drill: 'tag', need: 3, rest: 17, reach: 26, far: 11, hit: 3,
    how: 'CATCH TAVI', key: 'Run them down', does: 'turns up behind a shooter who is aiming at you',
    open: [[TAVI, 'If you catch me three times I\'ll do the floors.'], [YOU, 'And if I don\'t?'], [TAVI, 'You do the floors.']],
    good: ['That was luck!', 'You can\'t see me now. ...Can you?', 'All right! All right!'], bad: 'Too slow!',
    close: [[YOU, 'You are small, you are quick, and nobody looks down. Use it.'], [TAVI, 'I still think you should do the floors.']],
    call: ['BOO.', 'LOOK DOWN.', 'YOU DIDN\'T COUNT ME.'], tag: 'OUT OF SIGHT', recall: 'Small, quick, and nobody looks down.' },
];
export const LESSON = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export const PATH_NAME = Object.fromEntries(PATH_IDS.map(id => [id, PATHS[id].nm]));
/* TAVI'S OWN PATH (data/jedi-paths.js has the Order's three): the one you walked the day you took them on, until two of the
   lessons you taught them belong to another. Then it is theirs (allies/tavi-lessons.js taviPath). It shows on the hem of
   their robe, and it is a small thing in a fight, as yours is: dmg, deflect (added), cd (between powers) */
export const TAVI_PATH = { turn: 2, guardian: { deflect: 0.06 }, consular: { cd: 0.9 }, sentinel: { dmg: 1.06 } };

export const HELP = { most: 0.03, keep: 0.15 };   // on a boss or anyone with a name: the most one of these takes off them (share of their health), and where Tavi stops
export const TRIAL_LESSONS = 3;                   // how many Tavi has to know before the trial

/* THE DRILL: at: the middle of the mat (world/arenas training wing), r: how far you can wander before the lesson is off, and slack: always at least this
   much further than where you started it (Tavi's post is near the mat's edge) ·
   near: how close Tavi comes for a cut · stops: where a cut that isn't meant to land is made from · tell: s from TAVI's
   shout to the cut · rest: s between two · beat: s your cut may be off Tavi's · still: m you may move · lifts: s each stone
   takes · run: Tavi's pace in the tag game (yours at a sprint is 8.3), catch: m */
export const DRILL = { at: [-6, -18], r: 13, slack: 4, near: 1.55, stops: 2.35, pace: 4.2, tell: 0.75, rest: 0.9, beat: 0.45, still: 0.5, lifts: [1.5, 2.1, 2.8], run: 6.3, catch: 1.75, dmg: 3 };
export const DRILL_WORDS = { kicker: 'A LESSON FOR TAVI', off: 'THE LESSON CAN WAIT', offSub: 'Walk up to Tavi to start it again.', shout: ['HA!', 'HYAH!', 'READY?'], now: 'NOW!' };

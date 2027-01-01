// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE EMPTY CHAIR, FOR THE KNIGHT (data/knight-road.js; Six's own: data/empty-chair.js, which has the hall, the sleepers and the duel). Six is on the
// field with the nine, and the Knight has come up alone. Somebody has cut Vael down and taken him home. What is under the chair has something
// kind to say about that as well.
//
// The same question (`chair`) and the same two ways, and neither is the good one. Must stay true: whose voice it is, nobody finds out; One is
// alive in both; the Knight did this because they couldn't let go of somebody, and One says, truly, that it helped him.

import { SIX } from './knight-road.js';

export const KNIGHT_CHAIR = 'knight-chair';
const YOU = 'YOU', ONE = 'THE FIRST BLADE', VOICE = 'A VOICE', say = (who, line, o) => ({ who, say: line, ...o }), comm = (line, o, who = 'SEFA') => ({ who, say: line, ...o });

export const WORDS = {
  start: [say('SEFA', 'Jedi? It\'s Sefa. There\'s three quarters left.'), say(YOU, 'Good. Keep the wick down.')],
  chains: [{ by: 'tarn', struck: { by: 'general', struck: say(YOU, 'They\'ve been cut. The clones came for him.'), else: say(YOU, 'They\'ve been cut. Kast came for him.') }, else: say(YOU, 'They\'ve been cut. Tarn came for him.') }],
  hush: [say(VOICE, 'They came all this way, and took him home, and left you here. Sit down.'), say(YOU, 'Who\'s there?')],
  oil: [say(SIX, 'It\'s half. Toma says to tell you it\'s half.')],
};
export const MEET = {
  beats: [
    { shot: 'wide', act: 'come', who: ONE, say: 'I thought that it would be Six.', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'Six is with the children.' },
    { shot: 'one', who: ONE, say: 'It has been talking since he got up. Have you heard it?' },
    { shot: 'you', who: YOU, say: 'All the way in.' },
    { shot: 'one', who: ONE, say: 'It says that nobody need ever be left again.', gap: 1.0 },
    { shot: 'chair', who: ONE, say: 'There are sixty of us on this rock. Your people are on one side of it, and the Empire is on its way to the other. When nobody is sitting there, everybody is by themselves.' },
    { shot: 'you', who: YOU, say: 'He sat there. He still left Six in that house for thirty nights.' },
    { shot: 'one', who: ONE, say: 'He waited. I would have knocked.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'I believe you.', gap: 0.9 },
    { shot: 'side', who: ONE, say: 'There were two of us, when he found me. He had two hands, and the lamp was in one of them.', gap: 1.8 },
    { shot: 'one', who: ONE, say: 'I have thought about it every night since. If I sit in that, there will be enough hands.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'I came here because I couldn\'t let go of somebody. They\'ve carried him out, and he won\'t know why I did it.' },
    { shot: 'one', who: ONE, say: 'Is he alive?' },
    { shot: 'you', who: YOU, say: 'Yes.' },
    { shot: 'one', who: ONE, say: 'Then it helped.', gap: 1.4 },
    { shot: 'you', who: YOU, say: 'And if somebody in here wants to be let go?' },
    { shot: 'one', act: 'draw', who: ONE, say: 'Then I shall hold on harder. Get out of the way.', gap: 0.6 },
  ],
};
export const ASK = {
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'one', who: ONE, say: 'Go on, then. One of us has to.', gap: 0.8 },
    { shot: 'you', who: YOU, say: 'Did he ever tell you that it talked?' },
    { shot: 'one', who: ONE, say: 'He never told me why he slept on the steps. I thought that he was being modest.', gap: 1.4 },
    { shot: 'chair', who: VOICE, say: 'You gave up everything you had, so that he could live. Nobody has thanked you for it.', gap: 0.9 },
    { shot: 'close', who: YOU, say: 'Who are you?' },
    { shot: 'chair', who: VOICE, say: 'Somebody else who was left.', gap: 1.6 },
    { shot: 'one', who: ONE, say: 'What did it say to you?' },
    { shot: 'you', who: YOU, say: 'That it was left as well.' },
    { shot: 'one', who: ONE, say: 'It told me that it never would.', gap: 1.6 },
    { shot: 'chair', act: 'ask', wait: 'answer', for: 0.4 },
  ],
  then: {
    sat: [
      { shot: 'you', who: YOU, say: 'I\'ve nowhere else to be. It can talk to me.', gap: 0.7 },
      { shot: 'before', act: 'up', for: 1.5 },
      { shot: 'sat', act: 'sit', for: 2.2 },
      { shot: 'satclose', who: VOICE, say: 'There you are.', gap: 1.6 },
      { shot: 'hall', act: 'kneel', for: 2.4 },
      { shot: 'hall', who: ONE, say: 'They are kneeling to a Jedi. I have never seen that before.', gap: 0.7 },
      { shot: 'satclose', who: YOU, say: 'Get up, One. Nobody waits any more. If somebody\'s at a door, you open it.' },
      { shot: 'hall', who: ONE, say: 'And if somebody wants to go out of it?', gap: 1.2 },
      { shot: 'satclose', who: YOU, say: 'Then I want to be told.', gap: 1.4 },
      { shot: 'sat', ...comm('Jedi? There\'s still a bit left.', { gap: 0.6 }) },
      { shot: 'satclose', ...comm('You said that you were coming back.', { gap: 1.4 }, SIX) },
      { shot: 'satclose', who: YOU, say: 'Bring them up, Six. It\'s warm.', gap: 1.8 },
      { shot: 'far', for: 3.4 },
    ],
    broke: [
      { shot: 'you', who: YOU, say: 'So was everybody I\'ve met this year.', gap: 0.8 },
      { shot: 'before', act: 'up', for: 1.0 },
      { shot: 'before', who: VOICE, say: 'Then they will all be alone.', gap: 0.2 },
      { shot: 'before', act: 'cut', for: 2.6 },
      { shot: 'onestand', act: 'stood', who: ONE, say: 'Do you know what you\'ve done? None of them has ever been anywhere without being sent.' },
      { shot: 'down', act: 'down', who: YOU, say: 'I was never anywhere without being sent, either. Until this.', gap: 0.8 },
      { shot: 'onestand', who: ONE, say: 'Some of them won\'t get as far as the next world.' },
      { shot: 'down', who: YOU, say: 'No.', gap: 1.4 },
      { shot: 'onestand', who: ONE, say: 'Then what do I tell them?' },
      { shot: 'down', who: YOU, say: 'That nobody\'s coming. And that there are some people with a lamp, and the door won\'t be locked.', gap: 1.0 },
      { shot: 'going', act: 'leave', for: 2.6 },
      { shot: 'down', who: YOU, say: 'What\'s your name?', gap: 1.4 },
      { shot: 'onestand', who: ONE, say: 'I would have to think.', gap: 1.0 },
      { shot: 'mask', act: 'mask', for: 2.6 },
      { shot: 'down', ...comm('Jedi? It\'s nearly gone.', { gap: 0.6 }) },
      { shot: 'down', who: YOU, say: 'I\'m coming down.', gap: 1.6 },
      { shot: 'far', for: 2.8 },
    ],
  },
};

export function knightChair(MISSIONS){
  const C = MISSIONS['empty-chair'], [hall, wake, duel] = C.objectives;
  return { ...C, id: KNIGHT_CHAIR, tells: C.id, story: 'crossed', rank: 2, blurb: 'they came for him and took him home, and something is talking to you',
    level: { ...C.level, name: 'THE EMPTY CHAIR' }, objectives: [hall, wake, { ...duel, line: 'Somebody has to, Jedi. It may as well be somebody who has practised.' }] };
}

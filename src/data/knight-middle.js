// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MIDDLE OF THE ROAD, FOR THE KNIGHT (data/knight-road.js; Six's own: data/middle-road.js, which has the road, the shooting and the lamp). Six
// walks in front of the nine, because they know how to follow Six, and the Knight has the two ditches. One of them is the Knight's own side.
//
// Must stay true: Kast's people shoot because they know that blade and have been told where it went. Kast lets all of them by and has to tell Tarn. With
// General Kast dead it is the clones in that ditch (`general`), and they know who did it.
// The Knight is offered the way home and doesn't take it. Nobody down there knows if Vexis is dead. Six stays with the nine, and it is the Knight who
// goes back up, and says "before the oil goes".

import { SIX, GUARD, CLONE } from './knight-road.js';

export const KNIGHT_MIDDLE = 'knight-middle';
const YOU = 'YOU', ONE = 'THE FIRST BLADE', KAST = 'GENERAL KAST', TARN = 'TARN ODO', say = (who, line, o) => ({ who, say: line, ...o });

export const WORDS = {
  start: [say('HARL', 'Where\'s he gone?'), say(SIX, 'Down the front stairs. We\'re going down the back.'), say('RUA', 'Nine. Eleven, with you.')],
  ready: [say(SIX, 'Two and two, and hold on to me. When the Jedi says, we walk. We don\'t run.')],
  first: [say('IVO', 'Which ones are the bad ones?'), say(YOU, 'The ones on the left are mine.'), say('IVO', 'They\'re shooting.'), say(YOU, 'Yes.')],
  plate: [say(YOU, 'Stay in close.')],
  at: [
    [say('RUA', 'Nine.'), say(ONE, 'Six. Bring them inside.'), say(SIX, 'He said that we could go.'), say(ONE, 'He isn\'t here to say it twice.')],
    [say('RUA', 'Nine.'), { by: 'tarn', struck: say(GUARD, 'To whoever is carrying that blade. Put it out, and come over to us.'), else: say(TARN, 'To whoever is carrying that blade. I taught somebody who held it like that.') }, say('HARL', 'Is that for you?'), say(YOU, 'They can\'t hear me from here.')],
    [say('RUA', 'Nine.'), say('IVO', 'If they\'re yours, why are they shooting at you?'), say(YOU, 'Because of who I\'m walking with.'), say(SIX, 'Mine too.')],
    [say('RUA', 'Nine. There aren\'t any more wrecks.')],
  ],
  one: [say(ONE, 'Pick it up, Jedi. They will cut you down.'), say(YOU, 'Then you\'ll all have to watch.')],
  lit: [say('HARL', 'Put it out! They can see it!')],
  field: [say(ONE, 'I could have given the word, on that road. I would like you to remember that I didn\'t, Six.'), say(SIX, 'Which word?')],
};
/* GENERAL KAST, in the middle of the road */
// (and for a Knight who struck her down, the clone who has her people now)
const CLONES = [
  { shot: 'wide', act: 'come', who: CLONE, say: 'That\'s near enough, sir.', gap: 0.8 },
  { by: 'sexton', lost: { shot: 'you', who: YOU, say: 'Hinge. It\'s me.' }, else: { shot: 'you', who: YOU, say: 'Commander. It\'s me.' } },
  { shot: 'kast', who: CLONE, say: 'I know who it is, sir. The whole ditch knew, when they saw the colour.', gap: 1.0 },
  { shot: 'you', who: YOU, say: 'They were shooting at children.' },
  { shot: 'kast', who: CLONE, say: 'They were shooting at whoever killed General Kast. And you came out of the Citadel with one of them.', gap: 1.1 },
  { shot: 'six', who: SIX, say: 'That\'s me.', gap: 1.1 },
  { shot: 'kast', who: CLONE, say: 'The orders are that nobody leaves that rock.' },
  { shot: 'you', who: YOU, say: 'Who gave them?' },
  { shot: 'kast', who: CLONE, say: 'I did. There was nobody left over me to do it.', gap: 1.4 },
  { shot: 'rua', who: 'RUA', say: 'Are you going to count us?' },
  { shot: 'kast', who: CLONE, say: 'No, little one. I was going to ask if anybody was hurt.', gap: 0.7 },
  { shot: 'dov', who: 'DOV', say: 'Everybody is a bit.', gap: 1.3 },
  { shot: 'side', who: CLONE, say: 'There\'s room on my ship. I would have to put you in the back, with a man on the door.' },
  { shot: 'you', who: YOU, say: 'And them?' },
  { shot: 'kast', who: CLONE, say: 'Beds. A temple, for anybody who wants one.' },
  { shot: 'six', who: SIX, say: 'And me?', gap: 1.2 },
  { shot: 'kast', who: CLONE, say: 'The same door, I should think.', gap: 1.0 },
  { shot: 'you', who: YOU, say: 'Then we\'re going to the field.', gap: 1.0 },
  { shot: 'kast', who: CLONE, say: 'I\'ll have to tell them that I saw you, and that I let you by.' },
  { shot: 'you', who: YOU, say: 'Master Vael\'s in front of the chair. That\'s what I went for. Go and get him.', gap: 0.9 },
  { shot: 'kast', act: 'turn', who: CLONE, say: 'Hold your fire! Both ditches! Pass it down!', gap: 1.0 },
  { shot: 'side', who: CLONE, say: 'That was for the children, sir. It wasn\'t for you.' },
  { shot: 'you', who: YOU, say: 'I know.', gap: 0.9 },
  { shot: 'all', act: 'aside', who: CLONE, say: 'Nine, and a lamp.', gap: 1.8 },
];
export const MEET = {
  who: GUARD,
  six: [-2.6, 0.1, 0],
  shots: { six: { from: [-1.3, 1.95, 2.3], to: [-2.6, 1.98, 0.1], fov: 38, push: 0.05 } },
  beats: { by: 'general', struck: CLONES, else: [
    { shot: 'wide', act: 'come', who: KAST, say: 'That\'s near enough.', gap: 0.8 },
    { shot: 'you', who: YOU, say: 'General. It\'s me.' },
    { shot: 'kast', who: KAST, say: 'I know who it is. I knew when I saw the colour. So did everybody in that ditch.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'They were shooting at children.' },
    { shot: 'kast', who: KAST, say: 'They were shooting at a Jedi who walked onto a black ship, and came out of the Citadel with one of them.', gap: 0.9 },
    { shot: 'six', who: SIX, say: 'That\'s me.', gap: 1.1 },
    { shot: 'kast', who: KAST, say: 'My orders are that nobody leaves that rock.' },
    { shot: 'you', who: YOU, say: 'Who gave them?' },
    { shot: 'kast', who: KAST, say: 'I did.', gap: 1.2 },
    { shot: 'rua', who: 'RUA', say: 'Are you going to count us?' },
    { shot: 'kast', who: KAST, say: 'No. I was going to ask if anybody was hurt.', gap: 0.7 },
    { shot: 'dov', who: 'DOV', say: 'Everybody is a bit.', gap: 1.3 },
    { by: 'tarn', struck: { shot: 'side', who: KAST, say: 'I have had your name called up those stairs since it got light. There\'s a place on my ship. You could be home tonight.' }, else: { shot: 'side', who: KAST, say: 'Tarn Odo has been calling your name up those stairs since it got light. There\'s a place on my ship. You could be home tonight.' } },
    { shot: 'you', who: YOU, say: 'And them?' },
    { shot: 'kast', who: KAST, say: 'Beds. A temple, for anybody who wants one.' },
    { shot: 'six', who: SIX, say: 'And me?', gap: 1.2 },
    { shot: 'kast', who: KAST, say: 'You, I would have to ask about.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'Then we\'re going to the field.', gap: 1.0 },
    { by: 'tarn', struck: { shot: 'kast', who: KAST, say: 'I\'ll have to tell all of them that I saw you, and what you said.' }, else: { shot: 'kast', who: KAST, say: 'I\'ll have to tell him that I saw you, and what you said.' } },
    { by: 'tarn', struck: { shot: 'you', who: YOU, say: 'Master Vael\'s in front of the chair. That\'s what I went for. Go and get him.', gap: 0.9 }, else: { shot: 'you', who: YOU, say: 'Tell him Master Vael\'s in front of the chair. That\'s what I went for. Tell him to go and get him.', gap: 0.9 } },
    { shot: 'kast', act: 'turn', who: KAST, say: 'Hold your fire! Both ditches! Pass it down!', gap: 1.0 },
    { by: 'tarn', struck: { shot: 'side', who: KAST, say: 'I won\'t be able to come up those stairs for you twice.' }, else: { shot: 'side', who: KAST, say: 'He won\'t come up those stairs for you twice.' } },
    { shot: 'you', who: YOU, say: 'I know.', gap: 0.9 },
    { shot: 'all', act: 'aside', who: KAST, say: 'Nine, and a lamp.', gap: 1.8 },
  ] },
};
/* AT THE SHIP */
export const END = {
  six: [-2.4, -0.7, 0.3],
  shots: { six: { from: [-0.9, 1.95, 1.0], to: [-2.4, 1.98, -0.7], fov: 38, push: 0.05 } },
  beats: [
    { shot: 'wide', for: 1.8 },
    { shot: 'kids', who: 'TOMA', say: 'The seats have got names on.', gap: 0.6 },
    { shot: 'kids', who: 'RUA', say: 'Eleven.', gap: 1.0 },
    { shot: 'six', who: SIX, say: 'One of them says JEDI.' },
    { shot: 'you', who: YOU, say: 'He didn\'t put one on for himself.' },
    { shot: 'harl', who: 'HARL', say: 'He said not to wait for him.' },
    { shot: 'six', who: SIX, say: 'Yes.', gap: 0.9 },
    { shot: 'harl', who: 'HARL', say: 'Are we going to?', gap: 1.0 },
    { shot: 'sky', act: 'still', for: 2.6 },
    { shot: 'sky', who: 'WEN', say: 'It\'s stopped.' },
    { shot: 'kids', who: 'IVO', say: 'What has?' },
    { shot: 'kids', who: 'WEN', say: 'The sky.', gap: 1.6 },
    { shot: 'kids', who: 'BEX', say: 'Is he dead?' },
    { shot: 'six', who: SIX, say: 'I don\'t know.', gap: 1.8 },
    { shot: 'sky', who: ONE, say: 'Six. The chair is empty.', gap: 1.0 },
    { shot: 'six', who: SIX, say: 'Did you see him?' },
    { shot: 'sky', who: ONE, say: 'I saw that it was empty. Somebody has to sit in it. And when I have, I am going to send for the nine.', gap: 1.2 },
    { shot: 'six', who: SIX, say: 'I\'ll go.' },
    { shot: 'you', who: YOU, say: 'No. They\'ve been left enough. I\'ll go.' },
    { shot: 'six', who: SIX, say: 'So have you.', gap: 1.3 },
    { shot: 'you', who: YOU, say: 'I\'m coming back.' },
    { shot: 'six', who: SIX, say: 'Everybody says that.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'Put the lamp where I can see it. I\'ll be back before the oil goes.', gap: 0.8 },
    { shot: 'sefa', who: 'SEFA', say: 'I\'ll do the oil.', gap: 1.4 },
    { shot: 'lamp', for: 2.6 },
  ],
};

export function knightMiddle(MISSIONS){
  const R = MISSIONS['middle-road'], [fire, lamp, field] = R.objectives;
  return { ...R, id: KNIGHT_MIDDLE, tells: R.id, story: 'crossed', rank: 2, blurb: 'nine children, one road, and your own side shooting at it',
    level: { ...R.level, name: 'THE MIDDLE OF THE ROAD' },
    objectives: [{ ...fire, task: 'Six has the children. Stand on the side that is firing' }, lamp, field],
    done: 'There are ten of them in it, and a lamp in the window. You went back up.' };
}

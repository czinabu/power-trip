// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHOEVER STAYS, FOR THE KNIGHT (data/knight-road.js; Six's own: data/whoever-stays.js, which has the places, the trials and the duel).
//
// Ilsa was to have come home on that ship. The Knight got off it, and Vael is alive because of that. There are nine seats to Exegol, and now
// the Knight has one of them. One asks the same three things of the children, who have never met a Jedi; the only thing they know of this one is
// that it came here once and took everybody else.
//
// Must stay true: Six gave up a seat before the Knight got here; the nine were hidden, so the Knight can't have known; Vexis keeps
// his word about Vael; the two who stay are not friends yet. Everything else is as it is for Six.

import { SIX } from './knight-road.js';

export const KNIGHT_STAYS = 'knight-stays';
const VEXIS = 'DARTH VEXIS', YOU = 'YOU', ONE = 'THE FIRST BLADE', VAEL = 'MASTER VAEL', TOVE = 'TOVE', say = (who, line, o) => ({ who, say: line, ...o });

export const WORDS = {
  start: [say('BEX', 'You\'re the one who came for the others.'), say(YOU, 'I didn\'t know that you were here.'), say('HARL', 'We know. We were being quiet.')],
  stone: [say(ONE, 'Toma. Hold that up until I say.'), say('TOMA', 'It\'s heavy.'), say(YOU, 'I\'ve got a corner of it. Don\'t look round.')],
  hands: [[say(ONE, 'Hands, Jedi.')], [say(ONE, 'I can feel you doing that.')], [say(ONE, 'Do you all cheat, where you come from?')]],
  see: [say(ONE, 'Sefa. Stand there. Don\'t move, whatever I do.'), say('SEFA', 'Where will Six be?'), say(SIX, 'I\'m not allowed. Look at the Jedi.'), say(YOU, 'I\'ll be wherever you\'re looking.')],
  lost: [[say('SEFA', 'Where did you go?')], [say('SEFA', 'I can\'t see the Jedi.')]],
  stood: [say(ONE, 'You didn\'t blink.'), say('SEFA', 'I wasn\'t looking at you.')],
  nod: [say(ONE, 'Dov. I swing three times. Be somewhere else for the third.'), say('DOV', 'How will I know when?'), say(YOU, 'I\'ll nod.')],
  home: [say('RUA', 'It\'s gone behind the smoke. I can\'t hear it any more.')],
  chalk: [say('RUA', 'Three nights. I can do the marks. I\'ve got the chalk.'), say(YOU, 'What marks?'), say('RUA', 'For how long it\'s been. Six doesn\'t like them.'), say(SIX, 'You ask me, Rua. I\'ll be here.')],
};

/* ONE COMES HOME */
export const MEET = {
  six: [2.35, 3.0, Math.PI],
  shots: { six: { from: [1.0, 2.05, 0.9], to: [2.35, 1.96, 3.0], fov: 38, push: 0.05 } },
  open: [
    { shot: 'wide', for: 1.8 },
    { shot: 'one', who: ONE, say: 'You said that Seven would be on that ship.' },
    { shot: 'vexis', who: VEXIS, say: 'I was offered a trade.', gap: 0.8 },
    { shot: 'rua', who: 'RUA', say: 'Who\'s that?' },
    { shot: 'six', who: SIX, say: 'That\'s One.' },
    { shot: 'rua', who: 'RUA', say: 'One what?', gap: 0.7 },
    { shot: 'one', act: 'walk', who: ONE, say: 'The first one. He found me before he had a house to put me in.', gap: 0.6 },
    { shot: 'near', who: ONE, say: 'And you have still got your blade.' },
    { shot: 'you', who: YOU, say: 'Nobody asked me for it.' },
    { shot: 'vexis', who: VEXIS, say: 'I didn\'t need to. You came for Oren, and you won\'t leave without him.', gap: 1.0 },
  ],
  close: [
    { shot: 'vexis', who: VEXIS, say: 'There is one ship that can make the road to Exegol. It has nine seats.' },
    { shot: 'rua', who: 'RUA', say: 'There\'s nine of us.' },
    { shot: 'near', who: ONE, say: 'Four of them are taken.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'By who?' },
    { shot: 'vexis', who: VEXIS, say: 'Myself. One. Oren.', gap: 0.8 },
    { shot: 'vexis', who: VEXIS, say: 'And you.', gap: 1.1 },
    { shot: 'you', who: YOU, say: 'Where does Six sit?' },
    { shot: 'six', who: SIX, say: 'I gave mine back. This morning.', gap: 0.9 },
    { shot: 'vexis', who: VEXIS, say: 'I have asked One to choose the other five. I find that I can\'t.', gap: 0.9 },
    { shot: 'row', act: 'leave', who: ONE, say: 'It isn\'t hard. We\'ll see who can stand up by themselves. Keep back, both of you. And keep your hands to yourselves.' },
  ],
};
/* AND WHO THAT LEAVES */
export const LIST = {
  six: [1.75, 2.2, Math.PI],
  open: [
    { shot: 'wide', for: 1.4 },
    { shot: 'one', who: ONE, say: 'Toma held it for four. The rest of it was you.' },
    { shot: 'one', who: ONE, say: 'Sefa isn\'t brave. Sefa was looking at you. And Dov went when you nodded.', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'They only met me this morning.' },
    { shot: 'one', who: ONE, say: 'Yes. They\'d do it for anybody. I asked who can do it alone.', gap: 0.8 },
    { shot: 'row', who: ONE, say: 'Harl. Ona. Bex. Ivo. Wen. There are five seats, and those are yours.' },
    { shot: 'rua', who: 'RUA', say: 'You never even asked me to do one.' },
    { shot: 'near', who: ONE, say: 'He wrote to me about you. You go off by yourself, to make the sum come out. One day somebody will go back for you.', gap: 0.9 },
  ],
  close: [
    { shot: 'sefa', who: 'SEFA', say: 'Where do we stay?' },
    { shot: 'near', who: ONE, say: 'Here. The Empire will be up that road in a few days.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'You can\'t just leave them.' },
    { shot: 'near', who: ONE, say: 'You did. You walked thirty of them out of that gate, and you never looked to see if there were any more.', gap: 1.1 },
    { shot: 'you', who: YOU, say: 'Nobody told me.' },
    { shot: 'near', who: ONE, say: 'Nobody ever does. Everybody I knew was left by somebody kind. I\'m only doing it where they can see my face.', gap: 0.7 },
    { shot: 'you', who: YOU, say: 'You\'re wearing a mask.', gap: 1.4 },
    { shot: 'near', act: 'draw', who: ONE, say: 'Then show me. Show me how a Jedi holds on to nine.', gap: 0.6 },
  ],
};
/* AFTER THE DUEL. The nine have got up, and stood behind you, and so has Six */
export const TOLD = {
  six: [1.6, 1.7, Math.PI],
  shots: { six: { from: [0.35, 2.05, -0.3], to: [1.6, 1.94, 1.7], fov: 38, push: 0.05 } },
  open: [
    { shot: 'one', who: ONE, say: 'I wouldn\'t have touched them. Six knew that.' },
    { shot: 'you', who: YOU, say: 'They didn\'t.', gap: 1.1 },
    { shot: 'one', who: ONE, say: 'You can\'t do that for nine. Ask him what happened to Two.', gap: 0.7 },
    { shot: 'wide', act: 'come', who: VEXIS, say: 'Two was slow at the river. I had two arms, and they were both full of One.', gap: 1.5 },
    { shot: 'vexis', who: VEXIS, say: 'Is it settled?' },
    { shot: 'you', who: YOU, say: 'They can have my seat.' },
    { shot: 'one', who: ONE, say: 'Then it\'s six. Which three, Jedi? Go on. Say a name.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'I don\'t know all of their names yet.', gap: 0.9 },
    { shot: 'harl', who: 'HARL', say: 'I\'m Harl. I\'m the oldest. I go last.' },
    { shot: 'kids', who: 'WEN', say: 'I\'m Wen. I\'m after Harl.' },
    { shot: 'kids', who: 'RUA', say: 'So that\'s nine staying.', gap: 0.7 },
    { shot: 'vexis', who: VEXIS, say: 'Six of you have seats. The Empire is coming to this house. Do you understand me?' },
    { shot: 'harl', who: 'HARL', say: 'Is Six staying?', gap: 0.8 },
    { shot: 'six', who: SIX, say: 'Yes.', gap: 0.5 },
    { shot: 'harl', who: 'HARL', say: 'Then so are we.', gap: 1.3 },
    { shot: 'vexis', who: VEXIS, say: 'You gave me your word, Jedi. Yourself, for Oren.' },
    { shot: 'you', who: YOU, say: 'You\'ve got it. I\'ll be here when you come back.', gap: 1.0 },
    { shot: 'one', who: ONE, say: 'That\'s what he did, the old man. He put them in a house, and told them that somebody was coming.' },
    { shot: 'six', who: SIX, say: 'And then he went.', gap: 0.7 },
    { shot: 'you', who: YOU, say: 'I\'m not going.', gap: 1.4 },
  ],
  close: [
    { shot: 'vexis', who: VEXIS, say: 'Then I shall have six of them empty.' },
    { shot: 'six', who: SIX, say: 'Come back and fill them.', gap: 1.0 },
    { shot: 'vexis', who: VEXIS, say: 'Three nights.' },
    { shot: 'six', who: SIX, say: 'Don\'t tell me. Tell them.', gap: 0.9 },
    { shot: 'vexis', who: VEXIS, say: 'Three nights. I will come back for you.', gap: 0.6 },
    { shot: 'kids', who: 'RUA', say: 'We\'ll count.', gap: 1.2 },
    { shot: 'vexis', who: VEXIS, say: 'Yes. I expect that you will.', gap: 1.0 },
    { shot: 'vael', act: 'vael', for: 1.4 },
    { shot: 'vael', who: VAEL, say: 'I told you not to come for me.' },
    { shot: 'you', who: YOU, say: 'You did. Twice.', gap: 1.2 },
    { shot: 'vael', who: VAEL, say: 'Is there oil?' },
    { shot: 'six', who: SIX, say: 'There\'s oil.' },
    { shot: 'vael', who: VAEL, say: 'Then you only have to do the part that I didn\'t. Both of you.', gap: 1.4 },
    { shot: 'one', who: ONE, say: 'I hope you\'re right. I have never seen it done.', gap: 0.9 },
    { shot: 'off', act: 'go', for: 4.0 },
  ],
};
/* BY THE LAMP, that night, all eleven */
export const NIGHT = {
  six: [-1.75, 0.2, 0.9],
  shots: { six: { from: [0.1, 1.9, 1.7], to: [-1.75, 1.92, 0.2], fov: 40, push: 0.05 } },
  open: [
    { shot: 'wide', for: 1.8 },
    { shot: 'sefa', who: 'SEFA', say: 'Is somebody coming?' },
    { shot: 'six', who: SIX, say: 'He said so.' },
    { shot: 'sefa', who: 'SEFA', say: 'But are they?', gap: 0.9 },
    { shot: 'six', who: SIX, say: 'I don\'t know.', gap: 1.0 },
    { shot: 'sefa', who: 'SEFA', say: 'Then what\'s it on for?', gap: 0.6 },
    { shot: 'lamp', who: SIX, say: 'So that they can see there\'s somebody in.', gap: 1.3 },
    { shot: 'you', who: YOU, say: 'He never told me about you. Master Vael.' },
    { shot: 'six', who: SIX, say: 'No. I don\'t suppose that he tells anybody.', gap: 1.2 },
  ],
  tovesays: [ say(TOVE, 'I went as far as the gate. I was going to keep walking.', { shot: 'tove' }), say(SIX, 'It isn\'t locked.', { shot: 'six' }), say(TOVE, 'I know. I left it on the latch, for when he comes back.', { shot: 'tove', gap: 1.0 }) ],
  close: [
    { shot: 'harl', who: 'HARL', say: 'Which bed do you want?' },
    { shot: 'you', who: YOU, say: 'Which ones are free?' },
    { shot: 'harl', who: 'HARL', say: 'Thirty of them. That was you.', gap: 1.4 },
    { shot: 'lamp', for: 2.6 },
  ],
};

export function knightStays(MISSIONS){
  const S = MISSIONS['whoever-stays'], [trials, duel, lamp] = S.objectives;
  return { ...S, id: KNIGHT_STAYS, tells: S.id, story: 'crossed', rank: 2,
    blurb: 'nine children you never knew about, five seats, and the oldest of his students has come home to choose',
    level: { ...S.level, name: 'WHOEVER STAYS', sub: 'The academy, Mustafar. You came here once and took thirty. There were nine more.' },
    objectives: [ trials, { ...duel, line: 'I was here before there was a house, Jedi.' }, { ...lamp, title: 'THE TWO OF YOU' } ] };
}

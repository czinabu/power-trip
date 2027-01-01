// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BLACK SHIPS, FOR THE KNIGHT (data/knight-road.js; Six's own: data/black-ships.js, which has the gate, the ship and the yard). Two of you
// hold it this time, and it is still too big. Vexis comes back a night early, and asks the only question that he wants to know the answer to:
// the gate was open, so why is there still a Jedi in his yard?
//
// Must stay true: the Knight could have gone, and it wasn't Vael that they stayed for; there were people in that ship, and all of you had hold of it.

import { SIX } from './knight-road.js';

export const KNIGHT_SHIPS = 'knight-ships';
const VEXIS = 'DARTH VEXIS', YOU = 'YOU', SHIP = 'THE BLACK SHIP', say = (who, line, o) => ({ who, say: line, ...o });

export const WORDS = {
  sink: [
    [say('HARL', 'That\'s the one I stood on.')],
    { taught: [say('BEX', 'I walked over that one. By myself.')], carried: [say('BEX', 'That\'s the one Six carried me off.')] },
    [say(SIX, 'They can find their own way across.')],
  ],
  lamp: [say('SEFA', 'Should I put the lamp out?'), say(SIX, 'No. Leave it on.'), say('SEFA', 'But they\'ll see it.'), say(SIX, 'So will he.')],
  hold: [say(SIX, 'Get inside. All of you, hands on the gate. Don\'t let go of it until one of us says.')],
  aid: { carried: [say('DOV', 'Hold still. I know how it goes.')], taught: [say('DOV', 'Hold still. I watched how Six did mine.')] },
  out: [
    [say('HARL', 'It\'s too big for two.'), say(SIX, 'Get back inside!'), say('HARL', 'No.')],
    [say('WEN', 'It\'s only a bigger stone.'), say('TOMA', 'I can do six.')],
    [say('RUA', 'That\'s all nine. I counted.'), say(YOU, 'Then don\'t let go.')],
  ],
};
/* AT THE RIVER */
export const MEET = {
  six: [-1.6, -0.5, 0],
  shots: { six: { from: [-0.2, 1.95, 1.9], to: [-1.6, 1.96, -0.5], fov: 40, push: 0.05 } },
  beats: [
    { shot: 'wide', act: 'come', for: 2.6 },
    { shot: 'ship', who: SHIP, say: 'Academy. Eleven of our men went down your stairs, and none of them has come up.' },
    { shot: 'six', who: SIX, say: 'He isn\'t here.', gap: 0.8 },
    { shot: 'ship', who: SHIP, say: 'We were told of two people in this house, and shown thirteen beds. Somebody should have asked about that.', gap: 0.8 },
    { shot: 'ship', who: SHIP, say: 'Send out the children, and you can keep the house.' },
    { shot: 'gate', who: 'DOV', say: 'That\'s what the last ones said.', gap: 1.0 },
    { shot: 'ship', who: SHIP, say: 'You there. That is a Jedi\'s blade. You are at the wrong gate.', gap: 0.7 },
    { shot: 'you', who: YOU, say: 'No.', gap: 0.9 },
    { shot: 'ship', who: SHIP, say: 'There are two of you.' },
    { shot: 'gate', who: 'RUA', say: 'Eleven.', gap: 1.0 },
  ],
};
/* AFTERWARDS */
export const AFTER = {
  six: [-3.1, 1.0, 0.35],
  shots: { six: { from: [-1.5, 2.0, 2.6], to: [-3.1, 1.95, 1.0], fov: 40, push: 0.05 } },
  open: [
    { shot: 'wide', for: 2.4 },
    { shot: 'kids', who: 'TOMA', say: 'We did it! Did you see?', gap: 1.0 },
    { shot: 'sefa', who: 'SEFA', say: 'Were there people in it?', gap: 1.3 },
    { shot: 'you', who: YOU, say: 'Yes.', gap: 1.2 },
    { shot: 'kids', who: 'DOV', say: 'How many?' },
    { shot: 'you', who: YOU, say: 'I don\'t know.', gap: 0.6 },
    { shot: 'kids', who: 'RUA', say: 'I didn\'t count them. I was counting us.', gap: 1.0 },
    { shot: 'six', who: SIX, say: 'That was us. We pulled it down. Not you.' },
    { shot: 'harl', who: 'HARL', say: 'We all had hold of it, Six.', gap: 1.4 },
  ],
  close: [
    { shot: 'dark', act: 'come', who: 'SEFA', say: 'There\'s somebody coming.' },
    { shot: 'you', who: YOU, say: 'Get behind me.', gap: 1.4 },
    { shot: 'vexis', who: VEXIS, say: 'Put it away, Jedi. It\'s only me.', gap: 0.9 },
    { shot: 'kids', who: 'RUA', say: 'It\'s only been two nights.' },
    { shot: 'vexis', who: VEXIS, say: 'Yes. I know.', gap: 0.7 },
    { shot: 'six', who: SIX, say: 'You said three.' },
    { shot: 'vexis', who: VEXIS, say: 'I got as far as two.', gap: 1.4 },
    { shot: 'river', who: VEXIS, say: 'Who showed them how to do that?' },
    { shot: 'six', who: SIX, say: 'Nobody. We told them to stay inside.', gap: 0.7 },
    { shot: 'vexis', who: VEXIS, say: 'All nine.', gap: 0.9 },
    { shot: 'you', who: YOU, say: 'Don\'t look at them like that.' },
    { shot: 'vexis', who: VEXIS, say: 'Like what?' },
    { shot: 'you', who: YOU, say: 'Like it\'s a good thing.', gap: 0.9 },
    { shot: 'two', who: VEXIS, say: 'It\'s a terrible thing. I am only glad that they are still here to have done it.', gap: 1.3 },
    { shot: 'vexis', who: VEXIS, say: 'Nobody locked that gate. You could have been across the river two nights ago.' },
    { shot: 'you', who: YOU, say: 'You\'ve got Master Vael.' },
    { shot: 'vexis', who: VEXIS, say: 'Is that why you stayed?', gap: 1.5 },
    { shot: 'you', who: YOU, say: 'No.', gap: 1.3 },
    { shot: 'vexis', who: VEXIS, say: 'I have a ship in the ash with nine seats, and I am in one of them.' },
    { shot: 'kids', who: 'RUA', say: 'We\'re small. We can go two to a seat.', gap: 1.6 },
    { shot: 'vexis', who: VEXIS, say: 'Did you say that to One?' },
    { shot: 'kids', who: 'RUA', say: 'Nobody asked me.', gap: 1.8 },
    { shot: 'sefa', who: 'SEFA', say: 'Who\'s going to do the lamp?' },
    { shot: 'lamp', who: SIX, say: 'We\'ll leave it on.', gap: 2.4 },
  ],
};

export function knightShips(MISSIONS){
  const S = MISSIONS['black-ships'];
  return { ...S, id: KNIGHT_SHIPS, tells: S.id, story: 'crossed', rank: 2, blurb: 'the second night of three, one gate, and two of you in front of it',
    level: { ...S.level, name: 'THE BLACK SHIPS', sub: 'The academy gate, Mustafar. The second night.' } };
}

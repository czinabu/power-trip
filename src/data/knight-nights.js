// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TWENTY-SEVEN NIGHTS, FOR THE KNIGHT (data/knight-road.js; Six's own: data/twenty-seven.js, which has the floor, the chalk and the duel). Six
// has told you what was on the farmhouse wall, and can't draw it. So you do. When he comes down, Six asks him why, and it is you who asks the
// rest, because Six has been asking for eight years.
//
// Must stay true: nobody forgives anybody, and the Knight doesn't do it for Six either. He says that the Knight could always have left.
// The Jedi who have found the road have Tarn Odo with them. Vael is chained before the throne to keep them from the children's door.

import { SIX } from './knight-road.js';

export const KNIGHT_NIGHTS = 'knight-nights';
const VEXIS = 'DARTH VEXIS', YOU = 'YOU', ONE = 'THE FIRST BLADE', say = (who, line, o) => ({ who, say: line, ...o });

export const HUD = { chalk: 'DRAW WHAT SIX SAW ON THE WALL' };
export const WORDS = {
  start: [say('SEFA', 'Are you two going to be long?'), say(SIX, 'No. Go to sleep.')],
  lamp: [say(YOU, 'What did they look like?'), say(SIX, 'Like somebody counting. You do it. My hand won\'t.')],
  marks: [
    [say(SIX, 'He started on the third night. So that\'s the third.')],
    [say(SIX, 'That\'s the eighth. I had the last of the bread.'), say(YOU, 'Do you want me to stop?'), say(SIX, 'No.')],
    [say(SIX, 'I\'d stopped looking, by that one.')],
  ],
};
// (you ask, and he tells you: Six is by the children's door)
export const ASKED = {
  found: [
    [say(YOU, 'Six had a lamp up. Did you see it?'), say(VEXIS, 'Every night. And a hand flat on the glass, before it went out.')],
    [say(YOU, 'You had food with you.'), say(VEXIS, 'I had bread in my coat. On the eighth night I ate it, so that I would not have to think about it.')],
    [say(YOU, 'And me? What are you waiting for, with me?'), say(VEXIS, 'For you to ask if you can go.'), say(YOU, 'Can I?'), say(VEXIS, 'Yes. You always could.')],
  ],
  missed: [say(VEXIS, 'You are not used to it. Six could sit there until morning.')],
};
/* THE ASKING */
export const ASK = {
  six: [1.9, 0.5, Math.PI],
  shots: { six: { from: [0.75, 1.9, -1.9], to: [1.9, 1.86, 0.5], fov: 38, push: 0.05 } },
  beats: [
    { shot: 'wide', act: 'come', who: VEXIS, say: 'You ought to be asleep. Both of you.', gap: 0.7 },
    { shot: 'six', who: SIX, say: 'Count them.', gap: 1.3 },
    { shot: 'marks', for: 1.8 },
    { shot: 'vexis', who: VEXIS, say: 'Twenty-seven.', gap: 0.6 },
    { shot: 'you', who: YOU, say: 'You didn\'t count them.' },
    { shot: 'vexis', who: VEXIS, say: 'No.', gap: 1.4 },
    { shot: 'six', who: SIX, say: 'The third night. Something moved, out by the gate.' },
    { shot: 'his', who: VEXIS, say: 'You held up the lamp. I thought that you had seen me.', gap: 0.6 },
    { shot: 'six', who: SIX, say: 'I said that it was nobody.' },
    { shot: 'his', who: VEXIS, say: 'I heard you.', gap: 1.5 },
    { shot: 'six', who: SIX, say: 'Why didn\'t you knock?', gap: 1.2 },
    { shot: 'vexis', who: VEXIS, say: 'Because you would have let me in, and given me half of what you had, and gone back to the window to look for him.' },
    { shot: 'his', who: VEXIS, say: 'He had told you that somebody would come. There was no room in there for anybody else.' },
    { shot: 'close', who: YOU, say: 'So you waited until there was.' },
    { shot: 'his', who: VEXIS, say: 'Yes.', gap: 1.4 },
    { shot: 'six', who: SIX, say: 'I thought that I was going to die in there.' },
    { shot: 'vexis', who: VEXIS, say: 'I would never have let you.' },
    { shot: 'six', who: SIX, say: 'I didn\'t know that!', gap: 0.9 },
    { shot: 'his', who: VEXIS, say: 'No. That was the part that worked.', gap: 2.0 },
    { shot: 'close', who: YOU, say: 'On your ship, you asked me if I was cold.' },
    { shot: 'vexis', who: VEXIS, say: 'You were.' },
    { shot: 'close', who: YOU, say: 'So was Six.', gap: 1.6 },
    { shot: 'six', who: SIX, say: 'There\'s more. I can\'t ask it.' },
    { shot: 'close', who: YOU, say: 'Go and stand by their door. I\'ll ask it.', gap: 0.7 },
    { shot: 'side', act: 'draw', for: 1.3 },
    { shot: 'vexis', who: VEXIS, say: 'Jedi. They\'re asleep.' },
    { shot: 'close', who: YOU, say: 'Then be quiet.', gap: 0.8 },
  ],
};
/* AFTER IT: Six has come back from the door */
export const AFTER = {
  six: [1.7, 0.9, Math.PI], aside: [3.4, 4.6, 0], post: [1.9, -1.9, Math.PI],
  shots: { six: { from: [2.25, 1.9, -1.5], to: [1.7, 1.86, 0.9], fov: 38, push: 0.05 } },
  beats: [
    { shot: 'wide', for: 2.0 },
    { shot: 'vexis', who: VEXIS, say: 'Go on. It would not even be wrong.', gap: 1.0 },
    { shot: 'you', who: YOU, say: 'Would you do it again?', gap: 1.4 },
    { shot: 'vexis', who: VEXIS, say: 'Yes.', gap: 1.2 },
    { shot: 'six', who: SIX, say: 'You could say that you\'re sorry.' },
    { shot: 'vexis', who: VEXIS, say: 'I have been sorry since the third night, Six. It never once made me knock.', gap: 1.2 },
    { shot: 'you', who: YOU, say: 'Master Vael is sorry too. He\'s had eight years of it.' },
    { shot: 'vexis', who: VEXIS, say: 'And what has it done for anybody?', gap: 1.3 },
    { shot: 'six', who: SIX, say: 'I didn\'t come back for you. I came back for them.', gap: 0.9 },
    { shot: 'vexis', who: VEXIS, say: 'I know. I was glad of it anyway.', gap: 1.0 },
    { shot: 'you', act: 'lower', for: 1.5 },
    { shot: 'three', act: 'come', who: ONE, say: 'They have found the road.', gap: 0.5 },
    { by: 'tarn', struck: { by: 'general', struck: { shot: 'one', who: ONE, say: 'One ship over the storm, and a fleet behind it. They will be on the stairs by morning. It is mostly clones.' }, else: { shot: 'one', who: ONE, say: 'One ship over the storm, and a fleet behind it. The Jedi will be on the stairs by morning. General Kast is with them.' } }, else: { shot: 'one', who: ONE, say: 'One ship over the storm, and a fleet behind it. The Jedi will be on the stairs by morning. Tarn Odo is with them.' } },
    { by: 'tarn', struck: { by: 'general', struck: { shot: 'you', who: YOU, say: 'They still came.', gap: 1.0 }, else: { shot: 'you', who: YOU, say: 'Kast?', gap: 1.0 } }, else: { shot: 'you', who: YOU, say: 'Tarn?', gap: 1.0 } },
    { shot: 'up', act: 'rise', for: 1.6 },
    { shot: 'up', who: VEXIS, say: 'Then I shall go down and meet them. Have Oren brought up, and chain him before the throne, where they can see him.' },
    { shot: 'you', who: YOU, say: 'You said that he would live.' },
    { shot: 'up', who: VEXIS, say: 'He will. They\'ll come to him, and to me. They will not come to that door.', gap: 1.0 },
    { shot: 'three', who: VEXIS, say: 'There is a road behind the Citadel, down to an old landing field. Take them, Six. All nine.' },
    { shot: 'up', who: VEXIS, say: 'And you, Jedi. You could stand on those stairs and wait. They are your people.' },
    { shot: 'you', who: YOU, say: 'How many can Six carry?', gap: 1.4 },
    { shot: 'up', who: VEXIS, say: 'Two.', gap: 1.2 },
    { shot: 'six', who: SIX, say: 'And then we wait for you.', gap: 0.6 },
    { shot: 'up', who: VEXIS, say: 'No. Don\'t wait for me. Not for one night.', gap: 2.0 },
    { shot: 'three', who: ONE, say: 'I will wake them.' },
    { shot: 'up', who: VEXIS, say: 'No. I\'ll do it.', gap: 0.6 },
    { shot: 'door', act: 'door', for: 2.0 },
    { shot: 'door', act: 'knock', for: 1.5 },
    { shot: 'door', who: 'HARL', say: 'Who is it?' },
    { shot: 'door', who: VEXIS, say: 'It\'s only me.', gap: 1.4 },
    { shot: 'six', who: SIX, say: 'Now he knocks.', gap: 1.6 },
    { shot: 'lamp', act: 'aside', for: 2.4 },
  ],
};

export function knightNights(MISSIONS){
  const N = MISSIONS['twenty-seven-nights'], [marks, duel] = N.objectives;
  return { ...N, id: KNIGHT_NIGHTS, tells: N.id, story: 'crossed', rank: 2, blurb: 'Six has a piece of chalk, and can\'t use it',
    level: { ...N.level, name: 'TWENTY-SEVEN NIGHTS' },
    objectives: [{ ...marks, title: 'SIX CAN\'T SLEEP', task: 'Light the lamp, and draw what Six saw on the wall' }, { ...duel, line: 'You have only to get close enough to ask.' }] };
}

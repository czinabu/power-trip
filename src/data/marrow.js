// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* AUDITOR MARROW, and the war she is the only one to have noticed (docs/level-design.md, "The war, and who is counting it"). Edit the words freely.
   Eight worlds are taken away from the Empire one at a time, and each of them ends with something it is happy to believe. Marrow is not happy to
   believe things. She checks the books. After you leave a freed world she comes to look at it, she is told the story, she finds the one thing that
   does not add up, and she writes down how it was done. The worlds that are left are then set up for you, in one way at a time, and you can read
   which on the galaxy map before you land. She is the same Auditor who counted the beds in the academy (data/empires-count.js).
     game/war.js     the one war all the heroes in a save share: what is free, her file, what she changed
     game/marrow.js  her visits, as you leave
     ui/war-file.js  the war on the galaxy map */

export const MARROW = 'AUDITOR MARROW';

/* THE WORLDS. id: its zone (data/zones.js) · end: the quest that frees it · by: who she talks to, one of the zone's own (`dress`: what they wear,
   game/zone-quests.js BODY) · believes: what the Empire wrote down · doubt: what she did · visit: what is said, in turn */
export const WAR = [
  { id: 'orvane', end: 'crust', by: 'THE BELL KEEPER', giver: 'crust',
    believes: 'The pirates ran off with the money.', doubt: 'There is a hole in the flats the size of a fleet. Somebody has put a rope round it.',
    visit: [['by', 'They ran off with your money. I saw them go. It was very sad.'],
      ['her', 'They drew no fuel, and no port has seen them. There is a hole in your flats the size of a fleet.'],
      ['by', 'That is an old hole.'],
      ['her', 'There is a new rope round it.']] },
  { id: 'kesh', end: 'quiet', by: 'THE NIGHT WATCH', clone: true,
    believes: 'All quiet, nothing to report.', doubt: 'Two thousand men light a thousand fires. The kindling is stacked by somebody who comes up to my elbow.',
    visit: [['by', 'Kesh garrison. All quiet, nothing to report.'],
      ['her', 'A thousand fires, lit on the hour. Who stacks the kindling?'],
      ['by', 'We take it in turns, ma\'am.'],
      ['her', 'It is stacked by somebody who comes up to my elbow.'],
      ['by', '...We are a very short garrison, ma\'am.']] },
  { id: 'kheldar', end: 'fall', by: 'THE WOMAN WITH THE KEYS', dress: 'keeper',
    believes: 'The governor was a thief.', doubt: 'She kept that book behind four locks. It was found in the one place where everybody would see it.',
    visit: [['by', 'She was a thief. It was in her own hand. We were all very shocked.'],
      ['her', 'The book is hers. The theft is hers. But she kept that book behind four locks, and it was found where everybody could see it.'],
      ['by', 'Perhaps she was proud of it.'],
      ['her', 'You have a great many keys.']] },
  { id: 'thane', end: 'worth', by: 'THE WOMAN WHO COUNTS', dress: 'thane:elder',
    believes: 'There is a fever in the wood.', doubt: 'Nineteen men came home from a fever, and not one of them was warm.',
    visit: [['by', 'It is a fever. It is in the wood itself. I should not stand so near that tree.'],
      ['her', 'Nineteen men came home from it, and not one of them was warm.'],
      ['by', 'It is a cold sort of fever.'],
      ['her', 'They were afraid to look up. So I have looked up. Somebody has oiled those ropes.']] },
  { id: 'tessaril', end: 'full', by: 'THE COOK', dress: 'tessaril:cook',
    believes: 'The prison is full.', doubt: 'Two thousand and eleven bowls come back empty every night. I have tasted the soup.',
    visit: [['by', 'Two thousand and eleven. All in, and all very quiet.'],
      ['her', 'And they finish every bowl.'],
      ['by', 'It is very good soup.'],
      ['her', 'I have tasted the soup.']] },
  { id: 'vell', end: 'over', by: 'THE WEATHER OFFICER', dress: 'vell:glass',
    believes: 'Lost with all hands.', doubt: 'Eleven hundred and four people went into the sea, and it has not given back one shoe.',
    visit: [['by', 'Fair, with sunshine. And then there was one wave.'],
      ['her', 'Eleven hundred and four people. What came ashore was a hatch, a lifebelt and the soup.'],
      ['by', 'The sea keeps what it likes.'],
      ['her', 'It has not given back one shoe. Eleven hundred people, and not one shoe.']] },
  { id: 'vorran', end: 'weigh', by: 'THE TALLY CLERK', dress: 'vorran:tally',
    believes: 'It was bad steel.', doubt: 'Bad steel breaks where it is thin. This broke along a chalk line.',
    visit: [['by', 'One cruiser, front half. Out. It is all in the book. It was the steel.'],
      ['her', 'Bad steel breaks where it is thin. This broke in a straight line.'],
      ['by', 'We are a tidy yard.'],
      ['her', 'I can see that. Somebody has tried to rub out the chalk.']] },
  { id: 'jakku', end: 'light', by: 'THE OLD GUNNER', dress: 'jakku:clone',
    believes: 'Keep out for a hundred years.', doubt: 'Nobody can live there for a hundred years. I could smell onions.',
    visit: [['by', 'I would not come any closer. It might be tonight. It might be a hundred years.'],
      ['her', 'So I have read. And nobody lives here.'],
      ['by', 'Nobody could.'],
      ['her', 'I can smell onions.']] },
];
export const WAR_BY = Object.fromEntries(WAR.map(w => [w.id, w]));

/* HOW YOU WIN, as she writes it down, and what she does about it. One of these is in force at a time, on every world that is still held. None of
   them touches what you can do: each shuts one way and leaves another open (game/war.js has what each does to a patrol).
     note, order: what she says to her guard · name, shut, open: the galaxy map, before you land */
export const HABITS = {
  near:  { note: 'They like to be close. Every man here went down at arm\'s length.', order: 'Give the rest of them rifles, and tell them to stand back.',
    name: 'STAND BACK', shut: 'Every man in a patrol has a rifle, and keeps his distance.', open: 'Nobody carries a shield or a blade. Get in among them and they have nothing.' },
  far:   { note: 'Nobody got near them. Most of these men never saw who it was.', order: 'Put shields in front, then. Let them shoot at those.',
    name: 'SHIELDS IN FRONT', shut: 'Every patrol walks behind shields.', open: 'They have left most of the rifles behind to carry them, and the shields only face one way.' },
  power: { note: 'They were thrown. All of them together, like washing.', order: 'Tell the others to walk further apart.',
    name: 'WALK APART', shut: 'They walk too far apart for one push to catch two.', open: 'So each of them is on his own when you get to him.' },
  above: { note: 'It came from over their heads. Nobody ever looks up. I have it in eleven reports.', order: 'A long rifle in every patrol. And everybody is to look up.',
    name: 'LOOK UP', shut: 'Every patrol has a long rifle in it, and their eyes are on the roofs.', open: 'Nobody is watching the ground. They are slow to see you there, and slow to come.' },
  quiet: { note: 'No shots. No shouting. One of them was still holding his cup.', order: 'Nobody walks alone. One more man in every patrol, and I do not care where you get him.',
    name: 'NOBODY WALKS ALONE', shut: 'Every patrol is one man bigger.', open: 'There are only so many men. The roads are empty for longer in between.' },
  away:  { note: 'They walked straight past. These men are not hurt, they are embarrassed.', order: 'Smaller patrols, and quicker. If they will not stop for you, be there first.',
    name: 'BE THERE FIRST', shut: 'Patrols come much sooner.', open: 'They are smaller, too. There was no time to find more men.' },
};
/* what each hero is likely to have done, when nobody was there to see it (a world freed before she started counting) */
export const LIKELY = { jedi: ['near', 'power', 'quiet'], mando: ['above', 'near', 'power'], trooper: ['far', 'quiet', 'power'], six: ['power', 'near', 'away'] };

/* what she says at the end of each visit, by how many worlds that makes */
export const COUNT = [
  'Put it down as true, for now. It is only one world.',
  'That is two. I do not like two.',
  'Three worlds, and three good stories. Real trouble is never told this well.',
  'Four. It is the same hand.',
  'Five. They are not hiding it from the Empire. They are hiding it from me.',
  'Six. I have stopped sending these upstairs. They enjoy the stories.',
  'Seven. Bring me every book there is on the last one.',
  'Eight. That is all of them. Take me back to my ship. I have a page to finish.',
];
/* said once, the first time a world is freed by a different hero than the last one was */
export const HANDS = 'And there is more than one of them.';

export const WORDS = {
  later: ['THREE DAYS LATER', 'THE NEXT MORNING', 'FIVE DAYS LATER', 'TWO DAYS LATER'],
  arrive: 'MARROW IS EXPECTING YOU', again: ['THE WAY IT WAS', 'You are playing this again, from before it was free. In the war it stays free.'],
};

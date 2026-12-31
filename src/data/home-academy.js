// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO IS HOME AT THE ACADEMY (data/home-folk.js PLACES.academy has the same shape, and says what each field means): Darth Vexis, the
// nine off the quiet ship, Ilsa for as long as she is there, and what Six chose to bring back.
//
// What must stay true: nobody is he or she who is Six or one of the children. Nobody says yet who hid Six, or how long Vexis stood
// outside the farmhouse. Taking children is never excused, and the ones who were taken may say so. Ilsa is there from the night
// Jedha burned (chapter 2) until the morning she goes out behind a mask (chapter 4), and nobody calls her Ilsa but Six and herself.

const YOU = 'YOU', VEXIS = 'DARTH VEXIS', ILSA = 'ILSA VENN', CLERK = 'THE CLERK';
const child = (nine, name, at, face, stages, more = {}) => ({ id: nine, kind: 'nine', nine, name, wing: 'longroom', at, face, ...more, stages });
const HOME = 'ash-road';   // (the chapter that brings them up the road)

export const ACADEMY_PLACES = [
  { id: 'vexis', who: VEXIS, wing: 'hall', at: [-3.4, -10.6], face: [0, 4],
    stages: [
      { say: ['You slept. Good. Sit, or stand, but do not hover.', [[VEXIS, 'What do you hear?'], [YOU, 'Nothing.'], [VEXIS, 'Then nobody is lost near enough to hear. Go further out.']]] },
      { after: 'quiet-ship', say: ['Nine. The Empire had a number for each of them. I have asked for their names.', [[VEXIS, 'They will be frightened of you for a while.'], [YOU, 'For how long?'], [VEXIS, 'You were eleven days.']]] },
      { after: 'other-door', say: ['Seven does not sleep yet. Leave her be. You did not either.', [[YOU, 'She keeps asking who else got out.'], [VEXIS, 'And what do you tell her?'], [YOU, 'That I don\'t know.'], [VEXIS, 'Good. It is even true.']]] },
      { after: HOME, say: ['They eat like soldiers. I had forgotten how much bread that is.', [[YOU, 'Dov asked when they can go home.'], [VEXIS, 'What did you say?'], [YOU, 'I said to finish the soup.'], [VEXIS, 'I have never found a better answer.']]] },
      { after: 'seven', say: ['The house is quieter without her. I notice that you notice.', [[VEXIS, 'You would tell me, if there were something still in her hands.'], [YOU, 'Yes, Master.']]],
        news: { task: 'Speak with Vexis', say: 'She is gone, and there is a chair nobody has moved. Come and find me in the hall.' } },
      { after: 'wardens-clerk', if: { clerk: 'dragged' }, say: ['He writes a beautiful hand. He does not look up when I come in. Give it time.', [[YOU, 'The children on that moon have nobody at the desk now.'], [VEXIS, 'No. They have us.']]],
        news: { task: 'Hear what Vexis makes of the clerk', say: 'Our new hand is settling in. Come and tell me what you make of him.' } },
      { after: 'wardens-clerk', if: { clerk: 'left' }, say: ['You left him there. I have been trying to be angry about it since you came home.', [[VEXIS, 'He wrote you down as in.'], [YOU, 'Yes.'], [VEXIS, 'Then somebody in the galaxy thinks you are safely where you should be. That is worth something.']]],
        news: { task: 'Hear what Vexis has to say', say: 'You came home without him. Come and say why to my face.' } },
    ] },

  { id: 'ilsa', who: ILSA, wing: 'floor', at: [8.6, -4.2], face: [12, 0], empty: true,
    stages: [
      { after: 'other-door', until: 'seven', say: ['I know every stone in that temple, and I opened the gate anyway. Don\'t be nice to me about it.', [[ILSA, 'One. Two.'], [YOU, 'Wait.'], [ILSA, 'Three. Is it always that long?'], [YOU, 'It\'s as long as you need.']]],
        news: { task: 'Find Seven on the practice floor', say: 'She will not eat, and she will not sit. She is on the practice floor. You may have better luck than I did.' } },
      { after: 'seven', gone: true, look: 'WHERE ILSA STOOD', say: ['One. Two.', 'Three.', 'There is a mark on the stone where she turned. Nobody has swept it.'],
        news: { task: 'Stand where Ilsa stood', say: 'The practice floor is empty in the mornings now. I expect you would like a word with it.' } },
    ] },

  { id: 'lamp', wing: 'longroom', at: [0, 19.4], face: [0, 14], r: 3,
    stages: [
      { gone: true, look: 'THE LAMP', say: ['It isn\'t the one from the farmhouse. He finds a new one every time.', 'If somebody is coming up the road, they ought to be able to see the house.'] },
      { after: HOME, gone: true, look: 'THE LAMP', say: ['Sefa asks if it is still on. Every night. So it is still on.', 'I used to fill one just like this. I was the only one who did.'] },
      { after: 'seven', gone: true, look: 'THE LAMP', say: ['You can see the whole road from here. She didn\'t look back.', 'I left it lit the morning she went. I don\'t know who for.'] },
    ] },

  // the daybook out of the fire under Jedha: every child the Order lost, in Vael's own hand (data/other-door.js)
  { id: 'daybook', wing: 'study', at: [12, 9], face: [9, 6], props: [],
    stages: [
      { after: 'other-door', if: { daybook: 'took' }, gone: true, look: 'THE DAYBOOK', props: [['lectern', 12, 9, -2.36, { book: 'new', n: 4 }]],
        say: ['Corin. Lio. Yuna. Perrin. He reads them out loud when he thinks nobody is in here.', 'There is one name near the front that somebody crossed out until the pen went through.'],
        news: { task: 'Look at the daybook', say: 'I have put your book where I can see it. Four names, Six. I have people asking already.' } },
      { after: 'other-door', if: { daybook: 'burned' }, gone: true, look: 'AN EMPTY LECTERN', props: [['lectern', 12, 9, -2.36, {}]],
        say: ['He had it brought in the day before. He was that sure I would come back with something.', 'Four names. I can still say them. I haven\'t told him that.'] },
    ] },

  { id: 'clerk', who: CLERK, wing: 'study', at: [-17.6, 14.6], face: [-14, 14.6], does: 'write', hand: 1.12, props: [['desk', -16.4, 14.6, Math.PI / 2]],
    stages: [
      { after: 'wardens-clerk', if: { clerk: 'dragged' }, say: ['Two hundred and six names, and he wants them in order of who was looked for the longest. I have never been asked that before.', [[YOU, 'Are they feeding you?'], [CLERK, 'The children bring it. The one called Rua counts the spoons.']], 'There were three of them due out on the fourth. I think about the fourth a good deal.'],
        news: { task: 'See the clerk in the study', say: 'He is in the study, with better light than he had. Go and see that he has ink.' } },
    ] },

  /* ---- the nine ---- */
  child('harl', 'HARL', [-3.2, -5.2], [0, -4], [{ after: HOME, say: ['I\'m the oldest. I counted. So I go last on the soup.', 'The ones at the end are still made up. I straightened them.'] }]),
  child('ona', 'ONA', [3.1, -3.6], [0, -3], [{ after: HOME, say: ['Do you live here as well? In the bed by the door?', 'It\'s warm. The ship was never warm.'] }]),
  child('bex', 'BEX', [4.6, 9.4], [2, 16], [
    { after: HOME, if: { bex: 'taught' }, mark: 'eyes', say: ['It doesn\'t hurt any more. I just think about it, and it doesn\'t hurt.', 'I went back and looked at the river. It isn\'t even that wide.'] },
    { after: HOME, if: { bex: 'carried' }, say: ['I would have got across. In a bit.', 'Dov let me do the bandages. I did them too tight.'] } ]),
  child('ivo', 'IVO', [-9.0, 5.0], [-12.6, 5], [{ after: HOME, say: ['My mother\'s a pilot. She\'ll see the lamp from up there. That\'s right, isn\'t it?', 'You can see it from the road. I checked.'] }]),
  child('rua', 'RUA', [-2.7, 0.2], [0, -1], [{ after: HOME, say: ['There were nine cups. Now there are nine cups and one with a chip.', 'I count them. Somebody should.'] }]),
  child('toma', 'TOMA', [9.2, 13.0], [6, 12], [{ after: HOME, say: ['Is it morning? It\'s always the same colour here.', 'I kick my blanket off. I don\'t know I\'m doing it.'] }]),
  child('wen', 'WEN', [-4.8, 12.6], [0, 19], [{ after: HOME, say: ['He came and stood at the door last night. He didn\'t say anything. He was counting us.', 'Were you ever small?'] }]),
  child('sefa', 'SEFA', [2.4, 17.2], [0, 20.8], [{ after: HOME, say: ['It\'s still on. I looked.', 'Harl says somebody has to be coming, or why would you leave it on?'],
    news: { task: 'Look in on the long room', say: 'They are in the long room, all nine. One of them has asked me twice whether the lamp is still on. Go and tell them that it is.' } }]),
  child('dov', 'DOV', [9.6, -4.4], [6, -6], [
    { after: HOME, if: { bex: 'carried' }, mark: 'hands', say: ['They\'re only hot at night now.', 'I held the others back. You said to. So I did.'] },
    { after: HOME, if: { bex: 'taught' }, say: ['Bex won\'t play any more. Bex says it\'s for little ones.', 'When can we go home? You said to finish the soup. I finished it.'] } ]),
];

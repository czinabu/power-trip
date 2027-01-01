// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO IS HOME AT THE ACADEMY (data/home-folk.js PLACES.academy has the same shape, and says what each field means): Darth Vexis, the
// nine off the quiet ship, Ilsa for as long as she is there, and what Six chose to bring back.
//
// What must stay true: nobody is he or she who is Six or one of the children. Nobody says yet who hid Six, or how long Vexis stood
// outside the farmhouse. Taking children is never excused, and the ones who were taken may say so. Ilsa is there from the night
// Jedha burned (chapter 2) until the morning she goes out behind a mask (chapter 4), and nobody calls her Ilsa but Six and herself.

const YOU = 'YOU', VEXIS = 'DARTH VEXIS', ILSA = 'ILSA VENN', CLERK = 'THE CLERK', TOVE = 'TOVE';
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
      { after: 'tove', if: { tove: 'back' }, say: ['She ate standing up. She used to do that when she first came. I had forgotten.', [[YOU, 'She sits where she can see the gate.'], [VEXIS, 'It isn\'t locked.'], [YOU, 'She knows.']]],
        news: { task: 'Speak with Vexis about Tove', say: 'She is home. I find that I don\'t know what to say to her. Come and tell me what you said.' } },
      { after: 'tove', if: { tove: 'run' }, say: ['There was a light in that wreck for three nights, my people say. The Empire had forty men round it.', [[VEXIS, 'You left it lit for her.'], [YOU, 'Yes, Master.'], [VEXIS, 'I would have done the same. I would also have brought her home.']]],
        news: { task: 'Speak with Vexis about Tove', say: 'You have not told me everything about Jakku. I would like you to want to.' } },
      // (Tove first, and then the clerk: he is the news)
      { after: ['tove', 'wardens-clerk'], if: { actTwo: 'hoth', clerk: 'dragged' }, say: ['He writes a beautiful hand. He does not look up when I come in. Give it time.', [[YOU, 'The children on that moon have nobody at the desk now.'], [VEXIS, 'No. They have us.']]],
        news: { task: 'Hear what Vexis makes of the clerk', say: 'Our new hand is settling in. Come and tell me what you make of him.' } },
      { after: ['tove', 'wardens-clerk'], if: { actTwo: 'hoth', clerk: 'left' }, say: ['You left him there. I have been trying to be angry about it since you came home.', [[VEXIS, 'He wrote you down as in.'], [YOU, 'Yes.'], [VEXIS, 'Then somebody in the galaxy thinks you are safely where you should be. That is worth something.']]],
        news: { task: 'Hear what Vexis has to say', say: 'You came home without him. Come and say why to my face.' } },
      { after: 'quiet-house', say: ['They will not take the nine. I never thought that they would. I wanted you to have asked.', [[YOU, 'You could have told me about the village.'], [VEXIS, 'Would you have believed that it was done by kind people?'], [YOU, 'No.']], 'She is still standing in that gate. She has sent word that she will wait for you.'],
        news: { task: 'Speak with Vexis about the House', say: 'You broke a very old gate. Come and tell me how it felt, before you decide how it ought to have.' } },
      { after: 'keeper', say: ['Thirty people, walking over a mountain with their pots on their backs. You made them choose. I never could.', [[YOU, 'They would have had the nine.'], [VEXIS, 'So she writes. I was quite sure that they wouldn\'t. That is twice that I have been wrong about them.'], [YOU, 'And now there is nowhere.'], [VEXIS, 'No. Now there is here.']]],
        news: { task: 'Speak with Vexis about the Keeper', say: 'Miren has written to us. She has a very careful hand. Come and read it with me.' } },
      { after: 'empires-count', say: ['They are building downstairs. I can hear it from here. I have asked them to leave the doors wide, and they have asked me what for.', [[YOU, 'We could send the nine away before the thirty come.'], [VEXIS, 'To whom?'], [YOU, 'I don\'t know.'], [VEXIS, 'No. I have been lying awake over that one for longer than you have.']]],
        news: { task: 'Speak with Vexis about the thirty', say: 'There are men in the house with hammers. Keep the nine in the long room, and come and find me.' } },
      { after: 'night-vael-came', say: ['He has asked for nothing. Not water, not a blanket. He asked whether you had eaten.', [[YOU, 'You let the thirty go.'], [VEXIS, 'I did.'], [YOU, 'You wanted them.'], [VEXIS, 'I wanted him more. I am telling you so that you never have to find it out.']]],
        news: { task: 'Speak with Vexis about the old man', say: 'He is downstairs, in one of the rooms that they built for the thirty. Come and see me before you go to him.' } },
      { after: 'thirtieth-night', if: { wall: 'back' }, say: ['You have chalk on your sleeve.', [[YOU, 'It was on the wall.'], [VEXIS, 'Yes. It brushes off, once it is dry.'], [VEXIS, 'You were gone all night, Six. I counted.']]],
        news: { task: 'Tell Vexis that you are home', say: 'The lamp can come out of the window now. Come and find me, when you have slept.' } },
      { after: 'thirtieth-night', if: { wall: 'away' }, say: ['You have come as far as the hall. You need not come any further.', [[YOU, 'I came to see that they were asleep.'], [VEXIS, 'They are. I have not told them anything.'], [YOU, 'No. You\'d let them count.']]] },
      // (on Exegol, with One and the old man: data/whoever-stays.js. HARL has the house, data/hub-welcome.js standIn, and gives this news)
      { after: 'whoever-stays', if: { wall: 'back' }, gone: true, look: 'HIS FIRE', say: ['He banked it before he went. He does it the same way every night.', 'Three nights, he said. He said it to them this time, and not only to me.'],
        news: { task: 'See to the fire in the hall', say: 'He left his fire going. We didn\'t like to touch it. Will you look?' } },
      // (THE BLACK SHIPS: everybody has gone to Exegol, and the lamp is still lit. What is left of each of them is a thing)
      { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'HIS FIRE', say: ['It\'s gone out.', 'He left it for us to bank, and there wasn\'t time.'] },
      // (the other road: Six walked out, and nobody was left who would say where they all went)
      { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'HIS FIRE', say: ['It\'s out, and it\'s been swept. He did that before he went.', 'There\'s a cup here. He\'d poured it, and he hadn\'t drunk it.'],
        news: { task: 'See to the fire in the hall', say: 'I\'d got used to somebody being up. There\'s no light in the hall.' } },
    ] },

  // the one who ran (data/tove.js): standing by the way in, facing the gate, or a bed at the end of the row
  { id: 'tove', who: TOVE, wing: 'hall', at: [10.6, 8.8], face: [0, 15], empty: true,
    stages: [
      { after: 'tove', if: { tove: 'back' }, say: ['He has given me my old bed. The blanket is the same one. He kept it.', [[TOVE, 'Rua counted me this morning. I said I was only visiting.'], [YOU, 'What did Rua say?'], [TOVE, 'Rua said that everybody says that.']], 'I walked as far as the gate last night. I stood there for an hour. It still isn\'t locked.'],
        news: { task: 'Find Tove in the hall', say: 'Three is in the hall, where she can see the way out. Sit with her. She will not have me near.' } },
      { after: 'empires-count', if: { tove: 'back' }, say: ['I was on the roof for the whole of it. I could have been over the ridge before she got to the beds.', [[YOU, 'Why weren\'t you?'], [TOVE, 'I had nine cups down my shirt. They\'d have rattled.']]] },
      { after: 'whoever-stays', if: { wall: 'back', tove: 'back' }, say: ['I swept the road this morning. Then I thought, they know where we are. I felt a bit silly.', [[YOU, 'You could still go.'], [TOVE, 'I could. Rua has put me down for the washing-up.']]] },
      { after: 'black-ships', if: { wall: 'back', tove: 'back' }, gone: true, look: 'THE WAY OUT', say: ['The road\'s been swept, right up to the river.', 'She did it while we were getting them into the ship.'] },
      { after: 'open-door-six', if: { wall: 'away', tove: 'back' }, gone: true, look: 'THE WAY OUT', say: ['She\'s the one who always knew how to leave.', 'She went with them. She\'ll have been counting.'] },
      { after: 'tove', if: { tove: 'run' }, gone: true, wing: 'longroom', at: [9.8, -12.5], face: [12.6, -12.5], look: 'THE LAST BED', say: ['This one was hers. He still makes it up himself, every morning.', 'Harl asked who it was for. I said she was out.'] },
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
      { after: 'whoever-stays', if: { wall: 'back' }, gone: true, look: 'THE LAMP', say: ['It says that somebody\'s in. So somebody has to be.', 'I filled it to the top. I didn\'t count how many nights that is.'] },
      { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'THE LAMP', say: ['Still on. I come back to do the oil.', 'There\'s nobody in. But whoever it is won\'t know that until they\'ve knocked.'] },
      { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'THE LAMP', say: ['It was still on when I got here. It was nearly dry.', 'Somebody filled it up, the morning they went. I think that was for me.'] },
      { after: 'throne-six', if: { wall: 'away' }, gone: true, look: 'THE LAMP', say: ['Nobody lives here now. I still do the oil.', 'Somebody might only know the way to this one.'] },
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
      { after: 'empires-count', if: { clerk: 'dragged' }, say: ['I had to write the thirty down. He asked for their names. The Empire had only sent the numbers.', [[CLERK, 'I left the column empty. I ruled it wide enough.'], [YOU, 'We\'ll ask them.'], [CLERK, 'Yes. I thought that somebody would.']]] },
      { after: 'night-vael-came', if: { clerk: 'dragged' }, say: ['Thirty, all out. I have written it in the good ink.', [[YOU, 'One of them is called Kit.'], [CLERK, 'Is that so? Then I shall start with Kit.']]] },
      { after: 'whoever-stays', if: { wall: 'back', clerk: 'dragged' }, say: ['I was asked to write down who stays. I said no. And then I thought about it, and I have written it after all.', [[YOU, 'Let me see.'], [CLERK, 'You are at the top. I am at the bottom. I was very neat about it.']]] },
      { after: 'black-ships', if: { wall: 'back', clerk: 'dragged' }, gone: true, look: 'THE CLERK\'S DESK', say: ['The ink\'s stopped up, and the pens are in a row.', 'He took the list with him.'] },
      { after: 'open-door-six', if: { wall: 'away', clerk: 'dragged' }, gone: true, look: 'THE CLERK\'S DESK', say: ['He left the book open at the last page. Nine names, and where they were going.', 'He\'s crossed out where. He left the names.'] },
    ] },

  /* ---- the nine ---- */
  child('harl', 'HARL', [-3.2, -5.2], [0, -4], [{ after: HOME, say: ['I\'m the oldest. I counted. So I go last on the soup.', 'The ones at the end are still made up. I straightened them.'] },
    { after: 'quiet-house', say: ['You smell of smoke. Old smoke.', 'If somebody knocks here, do we open it? I told the others we do.'] },
    { after: 'keeper', say: ['We\'re practising being nobody. I\'m the best at it.', 'You go flat, and you don\'t breathe, and you don\'t count out loud. Bex always counts out loud.'] },
    { after: 'empires-count', say: ['There were thirteen beds and nobody in them, and that\'s why there\'s thirty coming. So it\'s because of us.', 'I was the best at it. I wish I hadn\'t been.'] },
    { after: 'night-vael-came', say: ['Somebody did come, then. For the thirty.', 'I\'m not cross. I only wondered if they knew that we were up here.'] },
    { after: 'whoever-stays', if: { wall: 'back' }, say: ['I had a seat. I keep thinking about how it would be, sitting in it.', 'Then I think about who\'d be doing the soup.'] },
    { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'THE SOUP POT', say: ['It\'s been washed. Harl did it before we went.'] },
    { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'THE SOUP POT', say: ['There\'s one plate out, with another one turned over on top of it.', 'Harl kept it for me.'] }]),
  child('ona', 'ONA', [3.1, -3.6], [0, -3], [{ after: HOME, say: ['Do you live here as well? In the bed by the door?', 'It\'s warm. The ship was never warm.'] },
    { after: 'whoever-stays', if: { wall: 'back' }, say: ['One said that I had a seat. I never had one before.', 'I didn\'t want to go. I only wanted to see which one it was.'] },
    { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'A BLANKET', say: ['Folded. Nobody told Ona to.'] },
    { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'A BLANKET', say: ['It\'s in a heap. Somebody told Ona to hurry.'] }]),
  child('bex', 'BEX', [4.6, 9.4], [2, 16], [
    { after: HOME, if: { bex: 'taught' }, mark: 'eyes', say: ['It doesn\'t hurt any more. I just think about it, and it doesn\'t hurt.', 'I went back and looked at the river. It isn\'t even that wide.'] },
    { after: HOME, if: { bex: 'carried' }, say: ['I would have got across. In a bit.', 'Dov let me do the bandages. I did them too tight.'] },
    { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'THE GATE', say: ['This is where Bex was holding it. You can see where the fingers were.'] },
    { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'A CHAIR BY THE DOOR', say: ['Bex has been sitting here. You can see out as far as the bend.'] } ]),
  child('ivo', 'IVO', [-9.0, 5.0], [-12.6, 5], [{ after: HOME, say: ['My mother\'s a pilot. She\'ll see the lamp from up there. That\'s right, isn\'t it?', 'You can see it from the road. I checked.'] },
    { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'THE HIGH WINDOW', say: ['You can\'t see any pilots from here. Ivo looked every day.'] },
    { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'THE HIGH WINDOW', say: ['Ivo was going to see me from up here. I went out the other way.'] }]),
  child('rua', 'RUA', [-2.7, 0.2], [0, -1], [{ after: HOME, say: ['There were nine cups. Now there are nine cups and one with a chip.', 'I count them. Somebody should.'] },
    { after: 'quiet-house', say: ['He says there\'s people with a garden who won\'t have us. Is it because there\'s nine?', 'I could tell them there\'s eight. I\'d go last.'] },
    { after: 'keeper', say: ['So we\'re staying. Good. I\'d only just got the cups right.', 'What happens if somebody counts us?'] },
    { after: 'empires-count', say: ['Thirty and nine is thirty-nine. We haven\'t got thirty-nine cups. I\'ve told him.', 'He wrote it down. He didn\'t say it was silly.'] },
    { after: 'night-vael-came', say: ['We\'re nine again. And one downstairs. That\'s ten cups, so I took him the one with the chip.', 'He said thank you. He asked what my name was, and I told him, and he said it back.'] },
    { after: 'thirtieth-night', if: { wall: 'back' }, say: ['Bex did the count last night, because you weren\'t here.', 'We got to nine. Then Bex said ten, and we left the door open.'] },
    { after: 'thirtieth-night', if: { wall: 'away' }, say: ['Are you coming in? Bex left the door open for you.', 'It\'s all right. I can say that I didn\'t see you.'] },
    { after: 'whoever-stays', if: { wall: 'back' }, say: ['No marks. So I ask you instead. How many nights is it?', 'It doesn\'t matter if you get it wrong. You only have to be here.'] },
    { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'NINE CUPS', say: ['Nine, and the one with a chip. Rua put them away in order.'] },
    { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'TEN CUPS', say: ['Nine, washed, and the one with a chip.', 'The one with a chip is the only one that\'s full.'] }]),
  child('toma', 'TOMA', [9.2, 13.0], [6, 12], [{ after: HOME, say: ['Is it morning? It\'s always the same colour here.', 'I kick my blanket off. I don\'t know I\'m doing it.'] },
    { after: 'whoever-stays', if: { wall: 'back' }, say: ['It wasn\'t all you, with the stone. Some of it was me.', 'One said four. I can do six now. I\'ve been practising with a loaf.'] },
    { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'A VERY OLD LOAF', say: ['It\'s about the right weight.'] },
    { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'A VERY OLD LOAF', say: ['Nobody\'s moved it. Toma was getting good at that.'] }]),
  child('wen', 'WEN', [-4.8, 12.6], [0, 19], [{ after: HOME, say: ['He came and stood at the door last night. He didn\'t say anything. He was counting us.', 'Were you ever small?'] },
    { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'WEN\'S BED', say: ['Made, with the corners in.'] },
    { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'WEN\'S BED', say: ['It isn\'t made. Wen always does the corners.'] }]),
  child('sefa', 'SEFA', [2.4, 17.2], [0, 20.8], [{ after: HOME, say: ['It\'s still on. I looked.', 'Harl says somebody has to be coming, or why would you leave it on?'],
    news: { task: 'Look in on the long room', say: 'They are in the long room, all nine. One of them has asked me twice whether the lamp is still on. Go and tell them that it is.' } },
    { after: 'empires-count', say: ['Will the thirty be able to see it? From where they\'re putting them?', 'I went down and looked. You can\'t. There aren\'t any windows.'] },
    { after: 'night-vael-came', say: ['I waved. They were all in the ship and I waved from the window.', 'I don\'t think they saw. But the lamp was on.'] },
    { after: 'whoever-stays', if: { wall: 'back' }, say: ['I can reach it by myself now, if I stand on the bench.', 'I don\'t want to. You do it.'] },
    { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'THE BENCH', say: ['It\'s still pushed up to the window, so that somebody small could reach.'] },
    { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'THE BENCH', say: ['It\'s been pushed up to the window. So it was Sefa who did the oil.'] }]),
  child('dov', 'DOV', [9.6, -4.4], [6, -6], [
    { after: HOME, if: { bex: 'carried' }, mark: 'hands', say: ['They\'re only hot at night now.', 'I held the others back. You said to. So I did.'] },
    { after: HOME, if: { bex: 'taught' }, say: ['Bex won\'t play any more. Bex says it\'s for little ones.', 'When can we go home? You said to finish the soup. I finished it.'] },
    { after: 'whoever-stays', if: { wall: 'back', bex: 'carried' }, mark: 'hands', say: ['It never touched me! Did you see? I was somewhere else.', 'Can we do it again? You can be One.'] },
    { after: 'whoever-stays', if: { wall: 'back', bex: 'taught' }, say: ['It never touched me! Did you see? I was somewhere else.', 'Bex says I only went when you nodded. I say that still counts.'] },
    { after: 'black-ships', if: { wall: 'back' }, gone: true, look: 'A ROLL OF BANDAGE', say: ['Dov left it out, in case I came back hurt.'] },
    { after: 'open-door-six', if: { wall: 'away' }, gone: true, look: 'A ROLL OF BANDAGE', say: ['Dov\'s left me one. It\'s been rolled up very tight.'] } ]),
];

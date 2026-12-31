// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* HER OWN WEIGHT (docs/level-design.md, "The shipyard of Vorran"). At the end of the shift the gantries are going to let go of her for the first
   time, with an admiral looking. Nobody can blow her up: four hundred people would pay for it. But if she broke her own back, in front of an
   admiral, with nobody near her, that would not be anybody's doing. That would be bad steel.
   Three things hold her together: her seams, the cranes that would be there to catch her, and the steel itself. Any two will do. What is only done
   here: a cut that has to be let cool, a load you drop from under your own feet, and half a cruiser going down the slip by itself
   (game/vorran-launch.js). */
import { CRANES, CUT, DECK, FOLK, VORRAN_LIFE } from './zone-vorran.js';

export const ADMIRAL = 'ADMIRAL VESH', ASSAYER = 'THE ASSAYER', SPEAKER = 'THE YARD SPEAKER';

/* THE SEAMS: where on each deck she comes apart. time: seconds of cutting in one, heat: s until it goes white, cool: s for all of that to go again */
export const SEAMS = [['a', 12, -37.4], ['b', 5, -38], ['c', -20, -38], ['t', 13, -38.4]].map(([deck, x, z]) => ({ deck, x, z, y: DECK[deck].y }));
export const CUTTING = { time: 8, heat: 3.6, cool: 2.4, reach: 2.8, leave: 3.4, burst: 0.14 };
/* THE LOADS: how high one has to be before its pin is worth knocking out, and how far round; g: how it falls; hit: how far from it is too near */
export const DROP = { low: 24, k0: 0.4, k1: 0.93, g: 20, hit: 7, ids: CRANES.map(c => c.id) };
/* THE SALT: three ladles, each with its lid up for a while on the yard's own clock (every: s round, up: s open, off: how far behind the first) */
export const LADLES = { at: [[128, -31], [128, -57], [140, -30]], reach: 3.9, every: 13, up: 6, off: 4.4 };
export const lidAt = (i, t) => { const u = ((t - i * LADLES.off) % LADLES.every + LADLES.every) % LADLES.every; return u < LADLES.up ? Math.min(1, u * 1.6, (LADLES.up - u) * 1.6) : 0; };   // (0 shut … 1 up)

/* THE WEIGHING. pins: where the last cuts are, on her back; first: how many of them there are if her seams have been seen to. wave: who comes up
   to stop you if there is nobody sent to look at the cranes. The bow's way down is BOWS: [s after she parts, how far north, how far up, nose up, heel, slew] */
export const WEIGH = { pins: [[13, -38.4], [-18, -38.4], [-9, -38.4]].map(([x, z]) => ({ deck: 't', x, z, y: DECK.t.y })), time: 6, wave: { n: 2, every: 16 }, hush: 2.2, end: 21.5, hop: CUT + 4.4 };
export const BOWS = [
  [0, 0, 0, 0, 0, 0], [0.9, 0, -0.5, 0.01, 0.004, 0], [1.5, 0, -0.7, 0.012, -0.004, 0], [2.5, 0, -1.9, 0.032, 0.01, 0], [4.5, 0, -12.1, 0.19, 0.03, 0.004], [4.8, 0.5, -11.3, 0.176, 0.03, 0.006], [5.4, 1.6, -12.2, 0.186, 0.034, 0.008],
  [7.1, 9, -26.2, 0.006, 0.02, 0.014], [8.6, 34, -26.2, 0, 0.01, 0.014], [10.2, 78, -26.2, 0, 0.012, 0.02], [11.8, 132, -25.6, -0.05, 0.03, 0.03], [13.2, 176, -23, -0.27, 0.07, 0.05], [14.8, 212, -20, -0.52, 0.12, 0.08], [16.8, 232, -19, -0.67, 0.18, 0.11], [18.6, 234, -15, -0.58, 0.2, 0.12], [20.4, 236, -17, -0.61, 0.2, 0.12],
];
export const REST = BOWS[BOWS.length - 1];

export const SAID = {
  start: [ADMIRAL, 'So this is her. Good. I have a dinner. Take the weight off the gantries, and let us see her stand up by herself.'],
  alone: [SPEAKER, 'Wardens to her back. There is somebody on her back.'],
  busy: [SPEAKER, 'Wardens to the cranes. All of you. That is three loads in one shift, and I want a name for it.'],
  let: [SPEAKER, 'All hands clear of the slip. All hands are clear of the slip. ...That is odd. They are never clear of the slip.'],
};
/* what is said on the platform afterwards. salted: with the steel seen to, it is the steel; without, somebody has to think of that for himself */
export const LOST = {
  salted: [
    [1.5, ADMIRAL, 'What was that?'],
    [5.4, ASSAYER, 'It was the front of her, sir. It is in the sea now.'],
    [10.6, ADMIRAL, 'I can see that it is in the sea.'],
    [15, ASSAYER, 'I had a test piece in my hand this morning, sir, and it broke. I did not like to say. It is the steel. It is all the same steel.'],
    [23, ADMIRAL, 'How many ships have we built out of it?'], [27, ASSAYER, 'Nine, sir.'], [31, ADMIRAL, 'Call them back. All of them. Ground them. And shut this place, before somebody asks me who chose it.'],
  ],
  plain: [
    [1.5, ADMIRAL, 'What was that?'],
    [5.4, ASSAYER, 'It was the front of her, sir. It is in the sea now.'],
    [10.6, ADMIRAL, 'Who welded it?'],
    [14, ASSAYER, 'Nobody was near her, sir. The gantries let go, and she broke. It would have to be the steel. We cut up old ships for it, you see. Very old ones.'],
    [23, ADMIRAL, 'And what else is made out of old ships?'], [27, ASSAYER, 'Nine cruisers, sir. That we know of.'], [31, ADMIRAL, 'Ground them. And shut this place, before somebody asks me who chose it.'],
  ],
};
export const NOTICE = ['UNFIT FOR SERVICE', 'Nine cruisers go home, and stay there. It says on the form that the steel is bad. It is very good steel.'];

const who = Object.fromEntries(FOLK.map(m => [m.id, m]));
const LATER = {
  brack: ['Thirty years I have built things that go away. This is the first one that anybody ever moved into.', 'I shouted this morning, and somebody heard me, and asked me what was the matter.'],
  rider: ['It still goes up and down. It has got somebody\'s stove on it now. I get off at the third floor.', 'They put a rail round the plate. For the children. I told them that it was a disgrace.'],
  cutter: ['I put her name back together. All of the letters. It is up on the wall where they eat. It took me a week to find the last one.', 'I do not start every day with my hand flat on something, any more. Some days I forget to.'],
  tally: ['Nothing in, nothing out. I still write it down. It is the best page in the book.', 'A man came for the steel. I showed him the form. UNFIT. He asked me whether he could have it cheap.'],
};
const ask = (id, q, more = {}) => { const m = who[id], g = { name: m.who, at: m.at, y: m.y || 0, face: m.face, body: 'vorran:' + m.id, small: m.say, later: { quest: 'weigh', say: LATER[id] }, ...more }, own = {}; for (const h of ['jedi', 'mando', 'trooper']) if (m[h]) own[h] = { giver: { ...g, small: [m[h], ...m.say] } }; return { ...q, giver: g, byHero: own }; };
export const VORRAN_QUESTS = [
  ask('brack', { id: 'seams', title: 'WHERE SHE BENDS', kicker: 'THE SLIP',
    ask: 'Listen. I built her. So I know where she would go, if she went: straight across, just behind the well. There are four seams that matter, one on every deck, and I have put a chalk mark by each. Cut them, and nobody will ever see it, until somebody lets go of her. Go slowly. If you let it go white she will scream, and the deck you are on is the only one that can hear.',
    done: 'Four? All the way through? ...I have just told somebody how to break the best thing that I ever made. Do not say anything nice to me. I am going to go and shout at a man about a ladder.',
    steps: [{ kind: 'seams', task: 'Cut the four seams across her, one on each deck, and let each one cool before it goes white' }, { kind: 'back', task: 'Tell the forewoman' }] }),
  ask('rider', { id: 'loads', title: 'THREE ACCIDENTS', kicker: 'THE PLATE YARD',
    ask: 'If she is going to come down, they will try to catch her with the cranes. So let us make them afraid of the cranes. There is one pin in every hook. Ride a plate, wait until you are well up, and knock it out. Then the plate goes down and you do not, because by then you have hold of the hook. By then, I said. Not a bit after.',
    done: 'Three! In one shift! They have got every warden in the yard standing under a crane, looking up. They will be there until the spring. Did you hear the west one? I felt that in my teeth.',
    steps: [{ kind: 'loads', task: 'Ride a load up from each of the three cranes, and knock out its pin when it is high' }, { kind: 'back', task: 'Tell the plate rider' }] }),
  ask('cutter', { id: 'salt', title: 'A PINCH OF SALT', kicker: 'THE BREAKING GROUND',
    ask: 'Good steel has a taste. I mean that. The melter puts his thumb on it and licks it. There are sacks of salt on the sea quay, for the ice. Three of those in three ladles, and what comes out will look like steel, and ring like steel, and it will hold up nothing at all. She was a good ship. I would sooner that they did not get any use out of her.',
    done: 'I broke a piece of it over my knee. I am sixty-one. I have put the rest back on the pile, with a stamp on it that says it is the best they have ever made.',
    steps: [{ kind: 'take', name: 'SALT', verb: 'TAKE THE SACK', at: [[118, -206], [82, -204], [48, -206]], says: ['For the ice, it says. Forty pounds, and it has got damp.', 'This one has a hole in it. There is a white line across the quay behind you.', 'That is all three. You are going to be thirsty for a week.'], task: 'Take three sacks of salt from the sea quay' }, { kind: 'salt', task: 'Tip the salt into three ladles at the melt shop, while their lids are up' }, { kind: 'back', task: 'Tell the cutter' }] }),
  // THE ENDING. Any two of the three will open it
  ask('tally', { id: 'weigh', title: 'HER OWN WEIGHT', kicker: 'THE FREIGHT APRON',
    needs: { of: ['seams', 'loads', 'salt'], n: 2, until: 'Everybody down here can do the same sum. Half of her in eleven months, and the other half in the spring. And then she goes somewhere, and stops over somebody\'s house. The forewoman, the plate rider and the cutter have each got an idea about that. See to two of them, and then come back. I have the book. It all has to go in the book.' },
    ask: 'There is an admiral here. At the end of the shift they are going to take the weight off her for the first time, and she is going to hang there by herself, for him to look at. So this is what goes in the book: she was let go of, and she broke, and nobody was near her. I need that last part to be true. Ring the bell on three of her decks, and get my people off. Then go up on her back, to the chalk line, and finish it. Stand on the side with the open end. Please do get that the right way round.',
    done: 'Date. Time. ONE CRUISER, FRONT HALF. Out. ...Eleven months I have been waiting to write that. And look. Look at the slip. There is sun in it.',
    steps: [
      { kind: 'work', at: [{ x: -14, z: 36, y: DECK.b.y, r: 2.2, what: 'shiftbell', time: 1.6 }, { x: 10, z: 28, y: DECK.c.y, r: 2.2, what: 'shiftbell', time: 1.6 }, { x: 10, z: 22, y: DECK.t.y, r: 2.2, what: 'shiftbell', time: 1.6 }], task: 'Ring the shift bell on three of her decks, to get everybody off her' },
      { kind: 'weigh', task: 'Go up on her back, to the chalk line, and finish the cut' },
      { kind: 'back', task: 'Tell the tally clerk' },
    ],
    choice: { title: 'WHO PASSED THE STEEL', lines: ['There is a name on every page. It is the assayer\'s. He is nineteen. He signed whatever I put in front of him, and then he said thank you.', 'They will want somebody for this. It could be him. Or I could spill something on the book.'],
      options: [ { key: 'spill', side: 'light', label: 'SPILL SOMETHING ON IT', line: 'It takes the whole pot. They will send a man to ask about it, and he will have to ask four hundred people, and not one of them will have seen it.' },
                 { key: 'leave', side: 'dark', label: 'LEAVE HIS NAME IN IT', line: 'They come for him before supper. After that nobody asks the yard anything at all.' } ] } }),
];

/* afterwards: the bow stands in the sea with the others, there is sun in the slip, and what is left of her has people in it */
export const AFTER = {
  threat: { ...VORRAN_LIFE.threat, slip: { tier: 0 }, plates: { tier: 0 }, breaking: { tier: 0 }, forge: { tier: 0 }, quay: { tier: 0 }, block: { tier: 2, n: 3, foes: ['blaster', 'grunt', 'officer'], first: 12, rest: 70 } },   // (nobody has told the last of them)
  lines: {   // (what a district says of itself the first time you come to it)
    slip: 'Half of her, hung up like washing, with washing on it. There is sun down here now.',
    quay: 'She went out this way. She is standing in the water with the others, watching.',
    plates: 'Her skin, in squares. People come and choose one for a table.',
    breaking: 'Nothing has come in by sea since she went out by it.',
    forge: 'They let it go out, for the first time in thirty years. Then they lit it again, for bread.',
  },
  say: {
    cook: ['I have got two kitchens now. This one, and one up on her third deck, with a view. Nobody can agree which is better, so they eat in both.', 'Nobody comes in off the transports any more. I still cook for six too many. Somebody always turns up.'],
    rivet: ['We took all of her edges, and we put rails on them. Well. Most of them.', 'We have stopped painting out the names. We are going over them again, in red. I had kept a list.'],
    driver: ['I bring up beds. I bring up stoves. Yesterday I brought up a tree. It is still only something a child is making, but now I know the child.', 'I stopped them all for an hour the first night, so that people could sleep. Then somebody came up and asked me to start them again. Too quiet, they said.'],
    block: ['They have stopped changing the numbers. I am putting names on the doors instead. I am very slow. I have to ask everybody.', 'There are a few of them left in there with the blinds down. Nobody has told them. I leave them a bucket.'],
  },
  sights: {
    plate: 'Somebody has scrubbed the grey off, and gone over the red again. HER HONOUR THE. They never did find the rest of it. Somebody has written underneath, in chalk: WHAT?',
    bunks: { at: [-22.6, -26], y: 47, line: 'Most of the beds went into the sea with the front of her. There are forty left, and there is somebody asleep in thirty-one of them. They have turned the tags over, and written on the back.' },
    chair: { at: [-140.6, 187.6], y: 0, line: 'It was the only thing on the bridge that floated. It is at the head of the long table now, and it still has some of its wrapping on. You take turns.' },
    cab: 'She stops short, now, half way along, and after that there is only sky, and then the sea. There is washing out on every deck.',
    kill: 'The bolt is off. Somebody has carried the doors and the windows out of it, and put them on their own houses.',
    bell: 'There are four hundred names in there now, and one of them is an assayer\'s.',
  },
};

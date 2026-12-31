// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TAKING THE GALLOWS (docs/level-design.md, "The storm sea of Vell"). Eleven hundred people are locked in a ship that has not moved in eleven years.
   Somebody opened the doors once, and there was nothing on the other side of the rail but sea. So this time nobody gets off: the ship leaves, with
   all of them in it, over a bar of sand that only the great wave is deep enough to carry her across, into a place that is on nobody's chart.
   Three things hold her: her chains, the cutters' lamps and the storm glass. Any two will do. What is only done here: a chain that can only be
   slipped in the breath when it is slack, a channel you move by moving its lights, and a wheel (game/vell-ship.js). */
import { FOLK, SHIP, VELL_LIFE, dryY } from './zone-vell.js';

export const TULL = 'HESPER TULL', VOICE = 'THE VOICE IN BLOCK B';

/* THE CHAINS: a capstan each on her bow, three pins to a chain. slack: how low the pull has to be before a pin will move */
export const SLIP = { at: [[-5.6, -86], [5.6, -86]], y: SHIP.deck, reach: 3.6, pins: 3, slack: -0.45, loud: 40 };
export const pullAt = (t) => (Math.sin(t * 0.86) + 0.35 * Math.sin(t * 1.93 + 1)) / 1.2;   // (how hard they pull, -1 to 1: she lifts and she drops)

/* THE LAMP BUOYS: where the Empire has them, and where they would do some good. She is brought in between the first two; the third is the turn */
export const BUOYS = { from: [[-104, -40], [96, 76], [150, -212]], to: [[208, 26], [272, 26], [272, -124]], hook: 6.5, drop: 11, rope: 6, drag: 0.72 };

/* THE GLASS: how long he has to be held back, how fast the light creeps when nobody has hold of it, and how fast it is turned back; then who is out there */
export const HUSH = { at: [315, -277.4], y: 28, reach: 3.4, leave: 4.6, hold: 24, creep: 7, back: 3.2, away: 150, watch: 13,
  cutters: [[262, -196], [236, -176], [282, -168], [208, -204]] };

/* THE VOYAGE. x and z are where her middle is, yaw is where her bow points (0 is south, as for any boat) */
export const VOYAGE = { mid: [0, -40], start: [0, -40, Math.PI], end: [240, 164, 0], v: 12, idle: 5, back: -4, push: 1.5, turn: 0.21, ease: 0.7,
  // …the water where she can be picked up: heading for the gap, and near enough to it
  lane: { x0: 200, x1: 280, z0: -84, z1: 4, true: 0.93 }, behind: 104, lift: 18, surf: 21, spin: 2.4,
  hull: [[0, 71], [9, 58], [-9, 58], [16, 34], [-16, 34], [17.5, 0], [-17.5, 0], [17, -36], [-17, -36], [16, -57], [-16, -57]],   // (abeam, ahead)
  gates: [[96, -112], [196, -104], [240, -56]], strain: 5.5, in: 11, off: 5, back0: 3.4, wheel: 3.2,
  seats: [[-2, 6.4], [-5.4, 4.2], [1.6, 4.2], [-8.6, 4.6]] };
export const ORDERS = {
  start: ['I have her. No, you have her. I am too short for this wheel and I always was. Bring her round to the right, slowly, and keep her off the wall.'],
  chain: ['They have her by the other chain. Hold on to something. She has been wanting to do this for eleven years.'],
  gate: ['That is it. She answers. Listen to her, she is humming. Now between the end of the wall and those rocks.', 'Lovely. Now hard over, to the right, and look for a gap in the cliffs. That is the bar. You cannot see it. Nobody can.', 'Straight at it. I know what it looks like. I am going to stop talking now, because he is behind us.'],
  lights: 'Somebody has put lamps out for me. Two for the gap and one for the turn. In eleven years nobody has put a lamp out for me.',
  dark: 'No lamps on it. All right. I brought her in here without any, and I had less to come back for.',
  scrape: ['That was the wall. It will have been the wall that was hurt.', 'Rock. She has a thick skin. Bring her off, and round.', 'I heard that. So did eleven hundred others. Back her off, and try it again.'],
  wait: 'Keep her straight. Keep her straight. He will be under us in a moment, and then it is only a hill.',
  ride: 'NOW. Up. Up! Oh, look at it. Look at her go!',
  in: 'There. Four fathoms and flat as a floor. ...I brought them in, you know. So I had to be the one that brought them out.',
};
export const LOST = [
  [2.2, 'THE BREAKWATER', 'All cutters, this is the wall. Has anybody got a light on the Gallows? Anybody?'],
  [7.4, 'A CUTTER', 'There is a hatch cover here, sir. There is a lifebelt with her name on it. There is a great deal of soup.'],
  [13, 'THE BREAKWATER', 'He took her. I saw her go up, and I did not see her come down. Write it as lost, with all hands. Then somebody make me a cup of tea.'],
];
export const NOTICE = ['LOST WITH ALL HANDS', 'Eleven hundred and four, and the ship. It will be in the report by the morning, and nobody will ever look for them again.'];

const who = Object.fromEntries(FOLK.map(m => [m.id, m]));
const LATER = {
  block: ['I know all of you by your hands. You are the one who hits things.', 'We have a vote about what to call her. It is between nine names, and none of them is the old one.'],
  keeper: ['Unauthorised signalling. I am seventy-four years old, and I have never enjoyed anything so much.', 'There were six boats out last night. I counted them out, and I counted them back in.'],
  glass: ['I have been commended. For the accuracy of the forecast. I said there would be a big wave, and there was one.', 'The glass and the order disagree again today. I have written down the order. I am looking at the glass.'],
  tull: ['I took nine boats out this morning, for the fish. I had forgotten that my hands know how.', 'They have asked me to say how it is done, going over on him. I told them. Point your nose at him, and do not turn your back on anybody.'],
};
const ask = (id, q, more = {}) => { const m = who[id], g = { name: m.who, at: m.at, y: m.y ?? dryY(...m.at), face: m.face, voice: m.voice, body: 'vell:' + m.id, small: m.say, later: { quest: 'over', say: LATER[id] }, ...more }, own = {}; for (const h of ['jedi', 'mando', 'trooper']) if (m[h]) own[h] = { giver: { ...g, small: [m[h], ...m.say] } }; return { ...q, giver: g, byHero: own }; };
export const VELL_QUESTS = [
  ask('block', { id: 'chains', title: 'ONE LINK', kicker: 'THE GALLOWS',
    ask: 'You want to be useful? I have been listening to those chains for eleven years. They sing when they are tight. And then she drops, and for one breath they lie there and do not say anything at all. You could knock the pins out of a capstan in that breath. Not all of it. Leave her hanging by one link, and do not tell her.',
    done: 'I heard it. Both sides. Three and three. She is only standing there out of habit now. ...Is somebody going to come and take hold of her?',
    steps: [{ kind: 'slip', task: 'Knock the pins out of both capstans on her bow, while the chains are slack' }, { kind: 'back', task: 'Tell the voice in Block B' }] }),
  ask('keeper', { id: 'lamps', title: 'UNAUTHORISED SIGNALLING', kicker: 'THE DARK LIGHT',
    ask: 'They put out my light, and then they put out lamps of their own. Three of them, on floats, for the cutters to steer by. I row out and look at them sometimes. They are good lamps. They are only in the wrong place. There is a gap in the cliffs over there in the east that nobody has marked since the pilots went. If you were to get a rope on them.',
    done: 'I can see them from here. Two for the gap, and one for the turn. I have not seen that channel lit since I was a boy. The cutters are going round and round out there like ducks. I am going to go and clean the glass again.',
    steps: [{ kind: 'lamps', task: 'Tow the three lamp buoys to the gap in the eastern cliffs' }, { kind: 'back', task: 'Tell the keeper of the light' }] }),
  ask('glass', { id: 'glass', title: 'FAIR, WITH SUNSHINE', kicker: 'THE GLASS',
    ask: 'I have worked something out, and I wish that I had not. The horn does not listen to the sea. It listens to that ball. If somebody stood there and kept turning it back, he would come, and nobody would say so. And all four cutters are out on the water today. The crews have jackets. I checked the jackets. I checked them twice. I am going to go and stand over there and look at my mug.',
    done: 'They can swim. I told you. I counted all of the heads. But it will be a month before there is a cutter on Vell that floats. ...I have put it down as fair, with sunshine. It is the first forecast that I ever got wrong on purpose.',
    steps: [{ kind: 'hush', task: 'Take hold of the glass, and keep turning the storm back' }, { kind: 'back', task: 'Tell the weather officer' }] }),
  // THE ENDING. Any two of the three will open it
  ask('tull', { id: 'over', title: 'OVER THE BAR', kicker: 'TULL\'S LANDING',
    needs: { of: ['chains', 'lamps', 'glass'], n: 2, until: 'You want to take the ship. All of her. I thought about it once a night for eleven years, so I know what is in the way. Her chains, and their lamps, and that glass that tells them everything. See to two of the three, and I will come and talk about the wheel.' },
    ask: 'There is a hole in the cliffs over there with thirty-one pilots in it. It has a bar across it that would take the bottom out of her on any day of the year. But when he goes over it, there are five fathoms, for about as long as it takes to say so. I will take my own boat round to her blind side. You take the bars off the two blocks, and then come up to the wheel.',
    done: 'Eleven hundred and four. I went down and I asked them their names. It took me all night. I never asked, before. That was the whole trouble with it.',
    steps: [
      { kind: 'work', quiet: true, at: [{ x: -5.1, z: -52, y: SHIP.deck, r: 2.2, what: 'cellbar', time: 2.8 }, { x: 5.1, z: -30, y: SHIP.deck, r: 2.2, what: 'cellbar', time: 2.8 }], task: 'Take the bar off both cell blocks, with nobody after you' },
      { kind: 'voyage', task: 'Take the wheel of the Gallows, aft, below the bridge' },
      { kind: 'back', task: 'Talk to Hesper Tull' },
    ],
    choice: { title: 'WHO BROUGHT THEM IN', lines: ['They keep asking who the pilot was. They want to thank her. One of them wants to name the ship after her.', 'She was the pilot the other time too. She has not said so. She is looking at you to see whether you will.'],
      options: [ { key: 'tell', side: 'light', label: 'LET HER TELL THEM', line: 'She says it standing up. Nobody speaks for a long time. Then somebody moves over on the bench.' },
                 { key: 'keep', side: 'dark', label: 'TELL HER TO KEEP IT', line: 'They cheer her. She holds on to the rail with both hands, and she thanks them.' } ] } }),
];

/* afterwards: the ship lies in the Crown, the light is lit, and the boats are out */
export const AFTER = {
  threat: { ...VELL_LIFE.threat, gallows: { tier: 0 } },
  beats: [6, 8, 10, 12],   // (who still walks a round: what they were guarding is not there)
  say: {
    bell: ['When the horn goes I ring this, and everybody comes up off the quay. There are more of us to come up now. You would be surprised who has got a cousin staying.', 'You can see the light from here again. I rang the bell for it, the first night. I was not supposed to.'],
    nets: ['I have not got a net left. They are all out there being used. I do not know what to do with my hands.', 'Nobody stops the boats. They are all still out looking for hatch covers.'],
    wrecker: ['Half the wall was out here in the week, looking for the Gallows. I sold them some of her.', 'I took the last lamp off the Honour, and rowed it over to the keeper. It seemed to be the way round it ought to go.'],
    drowned: ['There are eleven hundred of us drowned now. It is getting to be quite a town.', 'They came and read the stones with me, all of them, in a line. Then they asked me which one was hers, and I said, not yet.'],
  },
  sights: {
    helm: 'It is warm. Somebody has been teaching the children to steer, and somebody has tied a red rag to the top spoke, so that they know which way is home.',
    tally: 'The doors are off. They are using them as tables. The marks go all the way along the ceiling, and stop.',
    chain: 'Two chains go out through the wall and straight down. Every so often somebody comes out, and pulls on one of them, and goes back in.',
    lens: 'Too bright to look at. He has built it out of ships\' lamps, two hundred of them, and it goes right out over the wall and a long way past it.',
    log: 'The last line is not eleven years old any more. NAME: she has left it empty. DRAUGHT: four fathoms. TIDE: him.',
    globe: 'Somebody has put a small paper sun on top of it.',
    pilots: 'Thirty-one stones, and the one with TULL on the back of it has been turned round, so that nobody has to look at it yet.',
  },
  stand: { at: [241.5, 256], face: 2.9 },   // (where she is to be found)
};

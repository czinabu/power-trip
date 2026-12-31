// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* ONE MORE TIME (docs/level-design.md, "Jakku, the graveyard of ships"). Somebody a long way off wants everybody to stop looking at Jakku, so the
   crews are going to lay the Steadfast on her side at the end of the month, and there goes the shade, and the town with it. Nobody can keep the
   Empire away from her. But an old reactor could: one that is lit, and open to the sky, and might go tomorrow, or in a hundred years.
   Three things are wanted: the bombs out of her, fuel in her, and four thousand and six pairs of hands. Any two will do. What is only done here:
   a bomb that you run to a hole in the wall with, a sled with a sail that goes when the storm does, and a room full of droids who wake if they
   see you move (game/jakku-torch.js). */
import { CORE, FLOOR, FOLK, HER, HOLD, JAKKU_LIFE, midX, wide, deep } from './zone-jakku.js';

export const SURVEY = 'SURVEY OFFICER', CREWMAN = 'A MAN WITH A METER', DROIDS = 'FOUR THOUSAND, ONE HUNDRED AND SIX', HELM = 'THE HELMSWOMAN';
const on = (f, u, v) => { const y = FLOOR[f].y; return { floor: f, x: midX(y) + u, z: HER.z + v, y }; };

/* THE BOMBS: where each is on the wall, and the hole to put it out of ([x, z], which way out). fuse: s from the moment it comes off the wall */
export const BOMBS = [
  { id: 'bunks', ...on('bunks', 26.6, 8), hole: { x: midX(56) - wide(56) + 2, z: HER.z - 1.5, out: [-1, 0] } },
  { id: 'maps', ...on('maps', -34.6, 4), hole: { x: midX(98) + wide(98) - 2, z: HER.z, out: [1, 0] } },
  { id: 'sick', ...on('sick', -37, -4), hole: { x: midX(112) + 16, z: HER.z - deep(112) + 2.4, out: [0, -1] } },
];
export const FUSE = { time: 20, reach: 2.6, throw: 5.4, hurt: 34, again: 3 };

/* THE SLED: where it stands, the poles it goes between, and where it is wanted. v: m/s with the storm full behind it, push: with none */
export const SLED = { at: [-222, 156], yaw: 1.7, drums: 4, lane: [[-222, 156], [-174, 172], [-126, 150], [-90, 104], [-50, 60], [-3, 36]], end: [-3, 36], r: 11, half: 9, v: 17.5, push: 4.6, turn: 1.7, lead: 16, bump: 0.7 };
/* plates standing at the edge of it, first on one side and then on the other: [x, z, yaw] */
export const FINS = [[1, 0.5, -6.6], [2, 0.55, 6.6], [3, 0.5, -6.6], [4, 0.5, 6.6], [5, 0.45, -6.6]].map(([i, t, o]) => { const [a, b] = SLED.lane[i - 1], [c, d] = SLED.lane[i], l = Math.hypot(c - a, d - b); return [a + (c - a) * t + (d - b) / l * o, b + (d - b) * t - (c - a) / l * o, Math.atan2(c - a, d - b) + (o > 0 ? 0.5 : -0.5)]; });
/* THE EYES: one round of them, s: dark, then the hum, then lit. still: m/s that counts as not moving */
export const EYES = { every: 8.4, hum: 4.8, lit: 5.8, grace: 0.3, still: 0.8, n: 2, cool: 5 };
export const eyesAt = (t) => { const u = ((t % EYES.every) + EYES.every) % EYES.every; return u < EYES.hum ? 0 : u < EYES.lit ? 0.3 * (u - EYES.hum) / (EYES.lit - EYES.hum) : Math.min(1, 0.3 + (u - EYES.lit) * 6, (EYES.every - u) * 5); };   // (0 dark, 0.3 the end of the hum, 1 lit)
export const eyesLit = (t) => { const u = ((t % EYES.every) + EYES.every) % EYES.every; return u > EYES.lit + EYES.grace && u < EYES.every - 0.15; };
/* what they are woken by: three desks on the floor of the hall, and one up on the walk round it */
export const DESKS = [[1.25, 19.4, 0], [2.95, 19, 0], [-2.1, 19.4, 0], [4.36, 20.4, CORE.ring.y]].map(([a, r, y]) => ({ x: CORE.x + Math.sin(a) * r, z: CORE.z + Math.cos(a) * r, y, a }));
export const DESK = { reach: 2.7 };

/* THE TORCH. pilots: one in the foot of each of her engines. wave: who comes up if there are bombs of theirs to set off; clear: s to get off her engines */
export const TORCH = { pilots: [[-39, -1], [-17, -8], [17, -4], [39, 1]].map(([u, v]) => ({ x: midX(152) + u, z: HER.z + v, y: 152 })), one: 2, reach: 3.6, wave: { n: 2, every: 15 }, clear: 10, end: 27, stand: [midX(152) - 3.4, HER.z + 26.6] };
export const FEEDS = [{ x: midX(126) + 13, z: HER.z + 12, y: 126 }, { x: midX(126) - 15, z: HER.z - 11, y: 126 }, { x: midX(139) - 37, z: HER.z + 2, y: 139 }];
/* where she stands when she has gone back up, and where the horn is */
export const WHEEL = { x: midX(152) - 6.4, z: HER.z + 25.4, y: 152, face: 0.7 };
/* has she gone back up? (game/jakku-torch.js) */
export const STAGE = { up: false, was: false };
const helmAt = () => STAGE.up ? (STAGE.was = true, WHEEL) : STAGE.was ? { x: who.helm.at[0], y: 0, z: who.helm.at[1], face: who.helm.face } : null;
export const HORN_AT = { x: -90.4, z: -110.4 };

export const SAID = {
  up: [HELM, 'I said that I get as far as the hangar. Well. I was passing the hangar. ...Do not say anything. Give me a minute with it.'],
  ready: [HELM, 'She pushes from the top, now, so she will not be going anywhere. She will only be loud. Go and light her, and then come back in here and stand by me.'],
  alone: [HELM, 'There are people on the planks. They have still got those boxes to set off, and they are not going to be careful about it.'],
  lit: [HELM, 'That is all of them! Get in here! Get in here, she is going to go!'],
  seen: [DROIDS, 'GOOD MORNING. PLEASE DO NOT MOVE.'],
  awake: [DROIDS, 'GOOD MORNING.'],
  walk: [DROIDS, 'WE HAVE BEEN ASKED TO HELP PEOPLE DOWN THE STAIRS.'],
};
/* what is said over the air. drums: with fuel in her she burns like a city; without, for as long as a kettle takes. It is enough */
export const OVER = {
  full: [
    [1, SURVEY, 'What is that? What is that light?'], [5.4, CREWMAN, 'It is her reactor, sir. It is open. It is burning straight up, and I can see my own bones.'],
    [12, HELM, 'Steadfast, to anybody. My core is open. Do not come near me. I say again, do not come near me.'],
    [19, SURVEY, 'When does it go off?'], [23, CREWMAN, 'That is the thing, sir. It might be tonight. It might be a hundred years.'], [30, SURVEY, 'Then draw a line round it. Get everyone out, today, and nobody is to look at that sand again until I have been dead for eighty of them.'],
  ],
  thin: [
    [1, SURVEY, 'What was that? There was a light.'], [5.4, CREWMAN, 'Her reactor, sir. It opened, and it went out again. That is worse. It is the ones that go out that you do not walk away from.'],
    [14, HELM, 'Steadfast, to anybody. That was a small one. The next one will not be. Do not come near me.'],
    [21, SURVEY, 'When is the next one?'], [25, CREWMAN, 'It might be tonight, sir. It might be a hundred years.'], [31, SURVEY, 'Then draw a line round it. Get everyone out, today, and nobody is to look at that sand again until I have been dead for eighty of them.'],
  ],
};
export const NOTICE = ['KEEP OUT FOR A HUNDRED YEARS', 'It is on every chart the Empire has. There is a kettle on inside it.'];

const who = Object.fromEntries(FOLK.map(m => [m.id, m]));
const LATER = {
  climber: ['Thirty-one ropes, now, all the way down. I can get from her engines to breakfast in four seconds.', 'They are putting a floor in where the well was. Half a floor. I said that I would leave if they did all of it.'],
  clone: ['I moved in upstairs. Third bunk on the left. It is on the wall, so I have hung a hammock from it. It is the best night\'s sleep I have had since I was ten.', 'They asked me whether I wanted to paint out the number on the walker. I said, put a pot of flowers on it.'],
  counter: ['Four thousand, one hundred and six. Every morning. Now they count me back.', 'They wanted to know what they were for. I said that I did not know what I was for, either, and that it had never stopped me having breakfast.'],
  helm: ['I had the chair moved. It took nine of them. It is the right way up now, for the first time in eight years, and so am I.', 'People ask me how anybody lands a ship like that. I say, you do not. You stand her on her nose, and you wait.'],
};
const ask = (id, q, more = {}) => { const m = who[id], g = { name: m.who, at: m.at, y: m.y || 0, face: m.face, body: 'jakku:' + m.id, small: m.say, later: { quest: 'light', say: LATER[id] }, ...more }, own = {}; for (const h of ['jedi', 'mando', 'trooper']) if (m[h]) own[h] = { giver: { ...g, small: [m[h], ...m.say] } }; return { ...q, giver: g, byHero: own }; };
export const JAKKU_QUESTS = [
  ask('climber', { id: 'bombs', title: 'THREE THINGS SHE DOES NOT NEED', kicker: 'THE HANGAR',
    ask: 'They have put boxes in her. Three. Grey, with a red light, about as big as I am. The bunks, the chart room, the sick bay. It is to lie her down. If you pull one off the wall it starts to beep, and then you have got twenty seconds, I counted, there was a man who did it by mistake. There is a hole in her side on every one of those floors. So: pull it off, run, and put it out of the hole.',
    done: 'I heard all three of them! I was holding on to a rope and it hummed! ...She did not even move. She has had worse than that. She has had us.',
    steps: [{ kind: 'bombs', task: 'Pull the three bombs off her walls, and get each one out through a hole in her side before it goes off' }, { kind: 'back', task: 'Tell the girl with a rope' }] }),
  ask('clone', { id: 'sail', title: 'SOMETHING WITH A SAIL', kicker: 'THE OLD WALKER',
    ask: 'Fuel? There is fuel in the long hold. Four drums, and nobody has touched them, because they weigh what a man weighs, and it is three hundred metres of soft sand. I made a sled for it once. It has got a sail. It does not go. Well, it goes when the storm does, and I never met anybody who would stand on it to find out. You have got that look, though.',
    done: 'You sailed it. In that. I could hear you shouting from here, over the wind. I do not think that they were words. ...I would like to have a go of it, if there is any of it left.',
    steps: [{ kind: 'take', name: 'FUEL', verb: 'ROLL IT OUT', at: [[-232, 126], [-206, 116], [-184, 124]], says: ['REPUBLIC, it says. PROPERTY OF. It is very full.', 'That is two. Mind your toes.', 'And the fourth one was behind it. They are on the sled.'], task: 'Get the drums of fuel in the long hold' }, { kind: 'sail', task: 'Sail the sled through the storm to the foot of the Steadfast' }, { kind: 'back', task: 'Tell the old gunner' }] }),
  ask('counter', { id: 'wake', title: 'GOOD MORNING', kicker: 'THE CORE',
    ask: 'You want to wake them. ...No, I have thought about it as well. Every day. There are four desks, three down here and one up on the walk, and if they are all switched on, somebody can say good morning. But they look, first. Their eyes come on, all together, and anybody who is moving gets up. They were told that eight years ago, and nobody has told them to stop. So when it hums, stand still. That is all. Stand very still.',
    done: 'They said it back. All of them. I have been whispering in here for eight years, and they said it back to me at the top of their voices. ...What do I do with my mornings?',
    steps: [{ kind: 'wake', task: 'Switch on the four desks in the core, and stand still whenever their eyes come on' }, { kind: 'back', task: 'Tell the man who counts' }] }),
  // THE ENDING. Any two of the three will open it
  ask('helm', { id: 'light', title: 'ONE MORE TIME', kicker: 'THE STEADFAST',
    needs: { of: ['bombs', 'sail', 'wake'], n: 2, until: 'They are going to lay her down at the end of the month. Then there is no shade, and then there is no town. I had an idea about it, and I need two things that I have not got. The girl in the hangar knows about the boxes. The old gunner knows about fuel. And there is a man in the core who counts. See to two of them for me. I would go myself. I get as far as the hangar.' },
    ask: 'Nobody can stop them taking a dead ship to pieces. But nobody will go near a live one. So we are going to light her. All four engines, straight up, where every ship in the sky can see it, and then I am going to get on the radio and tell them that it cannot be put out. Get my people clear of her, open the three feeds on your way up, and go to the bridge. I will not be there. I get as far as the hangar. You will have to do it by yourself.',
    done: 'Look at that. Look. That is the first time that anybody has ever asked this ship to stay where she is. ...I missed the village, you know. I never told you that part. I missed it by forty metres.',
    steps: [
      { kind: 'warn', task: 'Blow the storm horn in the Shade, so that everybody gets away from her' },
      { kind: 'work', at: FEEDS.map(f => ({ ...f, r: 2.4, what: 'fuelfeed', time: 1.8 })), task: 'Open the three feeds, two on the floor round her heart and one on the walk above it' },
      { kind: 'helm', task: 'Go on up to the bridge' },
      { kind: 'light', task: 'Light her engines' },
      { kind: 'back', task: 'Talk to the helmswoman' },
    ],
    choice: { title: 'THE BOY WITH THE CREW', lines: ['Everybody ran, except one. He is about fifteen. He was behind the pumps the whole time, and he saw that there is nothing wrong with her at all.', 'They pay him by the day. They would pay him a good deal more than that for this.'],
      options: [ { key: 'stay', side: 'light', label: 'ASK HIM TO STAY', line: 'He thinks about it for as long as it takes to look up at her. By supper he is on the ropes.' },
                 { key: 'scare', side: 'dark', label: 'TELL HIM WHAT YOU DO TO PEOPLE WHO TALK', line: 'He goes. He does not look back, and he does not say a word about it to anybody, for the rest of his life.' } ] } }, { where: helmAt }),
];

/* afterwards: four small blue flames up there that never go out, lamps all the way down her, people on every floor, and somebody else carrying the houses */
export const AFTER = {
  threat: { ...JAKKU_LIFE.threat, hold: { tier: 0 }, core: { tier: 0 }, ribs: { tier: 0 }, red: { tier: 0 }, sands: { tier: 0 } },   // (whoever keeps the door in the rock did not get the message from her)
  lines: {   // (what a district says of itself the first time you come to it)
    stead: 'She is lit from her nose to her engines, and there is washing out of the gun ports.',
    shade: 'It still walks, four times a day. Nobody is in a hurry about it any more.',
    core: 'It is as quiet as it ever was. Somebody has left a broom.',
    ribs: 'They left in such a hurry that the fires are still going.',
    hold: 'Somebody has swept the sand out of it, and put it back, and swept it out again.',
  },
  say: {
    mover: ['Half of them have moved in upstairs. The rest of us like to see where we are going.', 'We could live anywhere, you know. We live in the shade of her. It is manners.'],
    trader: ['Chairs! Everybody wants a chair! I have been waiting for this for eight years!', 'There is a line on the map, and we are inside it. Nobody comes, nobody goes, nobody pays me. I have never been so busy.'],
    hermit: ['We can see her from here, at night. Four small lights. Some of us have started to say good night to them.', 'She had stood there in the dark for eight years, and it turns out that all that anybody had to do was ask.'],
    pilgrim: ['I had got as far as the edge of it. Then I saw a light on, so I came back.', 'KEEP OUT, it says on the chart. So I thought, that will be somewhere worth seeing.'],
  },
  sights: {
    glass: 'Her bridge. There is a rug on the front window now, because it makes people\'s knees go. The captain\'s chair is the right way up. Nobody but her sits in it.',
    cup: 'Forty tables, on the floor. One of them is still up on the wall, with one cup on it. They voted about it.',
    top: 'Four blue flames, no taller than a house, that will burn for as long as anybody remembers to feed them. The town is down there, walking.',
  },
  // ...and if they are awake
  woke: { say: { mover: ['They pick up the houses. They will not let me help. I walk along behind and tell them to mind the corners, and they say, ROGER, ROGER.', 'We could live anywhere, you know. We live in the shade of her. It is manners.'] },
    sights: { top: 'Four blue flames, no taller than a house, that will burn for as long as anybody remembers to feed them. The town is down there, walking, and there is a long line of somebody else carrying it.', count: 'They are all out. There is a note on the wall, in very square letters: BACK FOR SUPPER.' } },
};
/* where people are inside her then: [x, z, y] */
export const HOMES = [['hangar', 18, -6], ['hangar', -20, 0], ['bunks', -4, -9], ['bunks', 22, 0], ['mess', 4, -9.4], ['mess', -20, 3], ['cells', 0, -10], ['maps', 24, 2], ['stores', 0, 6], ['guns', 10, 0]].map(([f, u, v]) => { const q = on(f, u, v); return [q.x, q.z, q.y]; });

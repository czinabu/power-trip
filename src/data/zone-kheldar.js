// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// KHEL DAR BY NIGHT AS A CITY YOU CAN WALK (data/zones.js ZONES.kheldar): where everything stands, in metres, north −z. One avenue runs from
// the landing in the south, over a humpback bridge, down to a night market in the middle, and out the other side to the governor's tower. A
// Star Destroyer has hung over the city for eleven months. Six quarters stand round it, a ring line runs over all of them, and the city
// goes on past the edge in every direction for as far as the rain lets you see.
// Drawn from Star Wars' Daiyu, the neon port of Obi-Wan Kenobi where half the galaxy goes to not be found, and from real ones: Hong Kong's
// Mong Kok at two in the morning, the wet lanes of Shinjuku, Kowloon stacked on itself. It stays our own world, so it can be won.

export const SIZE = 480;

export const MARKET = { x: 0, z: -4, a: 60, b: 42 };              // the night market, open ground under the ship
export const SHIP = { x: -46, y: 262, z: -420, len: 1600, yaw: 0.1 };    // the ship over it, a mile of her, nose to the south: she is the sky
export const TOWER = { x: 0, z: -208, hx: 21, hz: 17, h: 168 };   // the governor's: the only straight black thing in the city
export const ODDS = { x: 172, z: -172, r: 25, h: 19 };            // the Long Odds, a gambling house with a crown of lights
export const BAYS = [[168, -58, 21], [168, 46, 21], [214, -6, 17]];   // landing bays: [x, z, r]
export const PUMP = { x: -182, z: -34, r: 9, h: 15 };             // the pump house in the low town, switched off
export const WATER = { x0: -240, z0: -98, x1: -124, z1: 98 };     // the low town: ankle deep since the pumps stopped
export const CANAL = { z: 146, w: 8 };                            // …and the canal under the bridge
export const HILLS = [[0, 146, 27, 32, 8.5]];                     // the humpback bridge: you see it all from the top of it
export function landY(x, z){ let y = 0; for (const [hx, hz, a, b, h] of HILLS){ const q = ((x - hx) / a) ** 2 + ((z - hz) / b) ** 2; if (q < 1) y = Math.max(y, h * (1 - q) ** 2); } return y; }

/* THE STREETS: [points, half width]. Everything between them is built on */
export const ROADS = [
  [[[0, 212], [0, 38]], 9],                          // the avenue
  [[[0, -46], [0, -178]], 9.5],                      // …and on to the tower
  [[[-228, -6], [-58, -6]], 6], [[[58, -6], [150, -6]], 6.5],
  [[[-118, 222], [-118, -222]], 5.5], [[[118, 222], [118, -222]], 5.5],
  [[[-222, 104], [222, 104]], 6], [[[-222, -112], [222, -112]], 6],
  [[[-58, 178], [-58, 104]], 4], [[[60, 178], [60, 104]], 4], [[[-58, -112], [-58, -206]], 4], [[[62, -112], [62, -206]], 4],
  [[[-222, 178], [222, 178]], 5], [[[-222, -178], [140, -178]], 5],
  [[[-182, 98], [-182, -98]], 4.5], [[[-222, 52], [-124, 52]], 3.5], [[[-222, -62], [-124, -62]], 3.5], [[[-182, 222], [-182, 104]], 3.5],
  [[[182, 222], [182, 104]], 4], [[[-176, -118], [-176, -222]], 4],
];
/* THE LINE: a train on a viaduct, right round the middle of the city, sixteen metres up. Its street runs under it */
export const LINE = { x: 90, z0: -82, z1: 74, r: 14, y: 15.5, w: 2.7, speed: 19 };

/* PEOPLE with something to say and nothing to ask, for now. `jedi`, `mando`, `trooper`: what they say to that hero first. look: a townsfolk
   look (enemies/civilian.js), or `foe` */
export const FOLK = [
  { id: 'clerk', who: 'THE BERTH CLERK', at: [8.4, 190], face: -1.6, look: 1,
    say: ['Berth is paid. Name on the sheet says NOBODY, and you would be amazed how many of him land here. Listen: walk. Do not run. They only ever look at people who run.', 'Troopers are on every corner and not one of them wants to be. Keep your hands empty and they will look straight through you.'],
    jedi: 'I am going to say this once, about nothing in particular. If a man had a certain kind of lamp on his belt, he would want to leave it switched off until he was home.' },
  { id: 'cook', who: 'THE BROTH SELLER', at: [-17, 9], face: 0.6, look: 3,
    say: ['Best pitch in the market, right under her lift. The heat of it dries the rain before it lands. Eleven months, not a drop.', 'You want to know what the governor is afraid of? Sit here long enough. It is always whoever came down from up there that morning.'],
    trooper: 'You walk like one of the old ones. No, no, sit. My sister was on Christophsis. Yours is on the house.' },
  { id: 'pumps', who: 'THE PUMP KEEPER', at: [-168, -28], face: 1.4, look: 5,
    say: ['The pumps are not broken. I could have them running in an hour. There is a signed order that says I may not.', 'Eleven streets under water so that one woman in one tower can say she is spending less than the last one did.'] },
  { id: 'hunter', who: 'A HUNTER, OFF THE CLOCK', at: [142, 160], face: -2.4, look: 7,
    say: ['Relax. I do not work in here. Nobody works in here. That is the only law on Khel Dar anybody keeps.', 'The Empire pays late and it pays in its own money. We are all very loyal, right up to the day somebody pays on time.'],
    mando: 'Mandalorian. There are four of us on the wall tonight and you are worth more than all of the others put together. I would take that as a compliment.' },
  { id: 'keeper', who: 'THE WOMAN WITH THE KEYS', at: [-152, -158], face: 0.9, look: 2,
    say: ['This part was here first. It has thick walls and very bad doors, and nobody has ever counted the rooms.', 'If anybody asks, there is nothing behind the third house. If nobody asks, knock twice.'],
    jedi: 'You are the second one this year. The first was nine years old. She is somewhere with trees now. That is all I will ever tell you.' },
  { id: 'dealer', who: 'THE DEALER', at: [140, -154], face: -0.8, look: 4,
    say: ['The governor has her own table, upstairs, at the back. She has her own way of playing too. She loses, and then she signs something.', 'I have seen people lose a ship in there. I have only ever seen one person lose a city.'] },
];

/* PLACES WORTH FINDING: [x, z], what F says there, and what it tells you. `byHero`: the one line that is this hero's own */
export const SIGHTS = [
  { id: 'dry', at: [0, -22], label: 'LOOK UP', title: 'THE DRY PLACE', line: 'It is raining everywhere on Khel Dar except here. The heat of her lift takes it out of the air, and you can hear her engines in your teeth.',
    byHero: { jedi: 'Thirty-seven thousand people over your head, and every one of them bored.', mando: 'You have never been this close to one without somebody shooting at you.', trooper: 'You used to feel safe, stood under one of these.' } },
  { id: 'pumps', at: [-182, -21], label: 'READ THE NOTICE', title: 'THE DEAD PUMPS', line: 'OFF BY ORDER, and a signature a hand wide. Somebody has been leaving candles under it, one for each street.' },
  { id: 'wall', at: [-182.4, -150], label: 'TOUCH THE MARKS', title: 'THE THIRD HOUSE', line: 'Small marks cut in the plaster by people who were only here for a night. There are more every week.',
    byHero: { jedi: 'One of them is the old sign of the Order, cut very small, at about the height of a child.' } },
  { id: 'berth', at: [156, 46], label: 'LOOK HER OVER', title: 'THE BERTH THAT IS PAID FOR', line: 'Fuelled, loaded, and not one entry in her log. She has the governor\'s own seal on her hatch, and she is not on any list.' },
  { id: 'board', at: [152, 178], label: 'READ THE BOARD', title: 'THE BOARD', line: 'Two hundred faces, and a price under each. About half have been taken down by somebody who drew a moustache on them first.',
    byHero: { mando: 'Yours is here. It is an old picture and it does not do you justice, and neither does the price.', jedi: 'Yours is here, under a hood. ALIVE, it says, underlined twice.', trooper: 'Yours is here. It is a picture of any clone. They did not know which one to use.' } },
  { id: 'map', at: [-206, 206], label: 'LOOK AT THE DOORS', title: 'THE STACKS', line: 'Nine families to a stack, all of them in boxes that came off freighters. The children have painted every door with the world they are from.' },
  { id: 'gate', at: [0, -180], label: 'READ THE GATE', title: 'THE GOVERNOR\'S GATE', line: 'ORDER IS A GIFT. Under it, in chalk, washed off every morning and back every night: SO GIVE IT BACK.' },
];

/* WHO IS OUT THERE. Soldiers walk their beats and leave you be until you give yourself away (game/kheldar-watch.js): until then a district sends
   nobody. `calm`: that rule. Give yourself away and its patrols come as they do anywhere (data/zone-jedha.js has what every field means) */
export const KHELDAR_LIFE = {
  threat: {
    landing: { tier: 0 }, market: { tier: 1, n: 3, foes: ['blaster', 'grunt', 'blaster'], first: 4, rest: 26, calm: true },
    avenue: { tier: 1, n: 3, foes: ['blaster', 'grunt', 'blaster'], first: 4, rest: 26, calm: true },
    sinks:  { tier: 1, n: 3, foes: ['blaster', 'blaster', 'grunt'], first: 5, rest: 30, calm: true },
    docks:  { tier: 2, n: 4, foes: ['blaster', 'officer', 'grunt', 'blaster'], first: 4, rest: 26, calm: true },
    old:    { tier: 1, n: 2, foes: ['blaster', 'grunt'], first: 6, rest: 36, calm: true },
    stacks: { tier: 2, n: 3, foes: ['blaster', 'grunt', 'blaster'], first: 5, rest: 30, calm: true },
    guild:  { tier: 2, n: 3, foes: ['blaster', 'sniper', 'blaster'], first: 5, rest: 30, calm: true },
    odds:   { tier: 2, n: 4, foes: ['blaster', 'officer', 'grunt', 'blaster'], first: 5, rest: 28, calm: true },
    seat:   { tier: 3, n: 5, foes: ['blaster', 'officer', 'grunt', 'sniper', 'blaster'], first: 3, rest: 20, calm: true },
  },
  cap: { low: 7, medium: 9, high: 11 },
  quests: [],
  secrets: [ { id: 'kheldar-old', kind: 'meditate', at: [-206, -200] }, { id: 'kheldar-dock', kind: 'meditate', at: [226, 84] } ],
};

/* THE BEATS: the same streets, every night. [who walks it, the corners]. They go to the end, stand a while, and come back */
const T = 'blaster', G = 'grunt', O = 'officer';
export const BEATS = [
  { foes: [T, T], path: [[-5, 126], [-5, 52]] }, { foes: [T, G], path: [[5, 60], [5, 112]] },
  { foes: [T, T, O], path: [[-40, 14], [-20, 30], [22, 30], [42, 12]] }, { foes: [T, G], path: [[38, -26], [0, -38], [-38, -24]] },
  { foes: [T, T], path: [[-6, -62], [-6, -140]] }, { foes: [T, O, T], path: [[7, -166], [7, -84]] }, { foes: [G, G], path: [[-14, -180], [14, -180]] },
  { foes: [T, T], path: [[-104, -6], [-150, -6], [-176, -6]] }, { foes: [T, G], path: [[-182, 40], [-182, 84]] },
  { foes: [T, T], path: [[118, 8], [118, 92]] }, { foes: [T, O, T], path: [[118, -20], [118, -98]] },
  { foes: [T, T], path: [[118, 116], [118, 168]] }, { foes: [T, T], path: [[132, 178], [204, 178]] }, { foes: [T, G], path: [[-118, 168], [-118, 114]] },
  { foes: [T, T], path: [[-140, -112], [-206, -112]] }, { foes: [T, O], path: [[76, -112], [146, -112]] }, { foes: [T, T], path: [[118, -130], [118, -204]] },
];
/* what gives you away, a second, to a soldier who can see you: `run` running (or a dash), `blade` a lit lightsaber, `air` off the ground, `loud` a shot
   or a blow (heard, not seen), `near` stood in his way (`close` m). A full one and he shouts: his patrol and every other within `call` m turn on you.
   It drains out of sight. `range`, `fov`: what a soldier on his beat takes in. `cool`: s with nobody in sight of you before they give up, and for the first `word` of them the
   district goes on sending more */
export const WATCH = { range: 18, fov: 0.95, run: 0.55, blade: 1.1, hands: 0.85, air: 0.6, loud: 2.4, near: 0.2, close: 2.6, drain: 0.16, call: 34, cool: 13, word: 4, hunt: 30, reach: 62, clear: 26, drop: 92, rest: 70, cap: { low: 8, medium: 11, high: 14 } };

/* how many of them are drawn round you, the m between one and the next along a street, and how far off you see them */
export const CROWD = { low: 60, medium: 110, high: 160, every: 5.2, show: { low: 60, medium: 80, high: 100 } };

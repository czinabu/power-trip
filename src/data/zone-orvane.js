// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SALT FLATS OF ORVANE AS OPEN COUNTRY (data/zones.js ZONES.orvane): where everything stands, in metres, north −z. Salt Hollow
// itself is in the middle, the very town of the Mandalorian's story (world/arenas/outpost.js), and the freighter of his prologue
// lies out to the north-east (world/arenas/saltflats.js). World/zones/orvane-plan.js lays the pieces out from this.
// Drawn from Crait (a white crust over red mineral), Mos Eisley and Mos Pelgo, and real salt country: Uyuni's mirror, Maras, Trapani.

export const SIZE = 960, TOWN = 40;   // (TOWN: half the town's own width. The land past it runs on as it does past the edge of its mission)

// roads out of town: [points, half width]
export const ROADS = [
  [[[-34, 0], [-150, 0], [-214, 6]], 3],
  [[[-214, 6], [-243, 1], [-254, -44], [-262, -70], [-296, -160], [-330, -232]], 2.6],
  [[[34, 0], [128, 0], [176, 14], [262, 40], [306, 100], [322, 200]], 3],
  [[[128, 0], [162, -66], [206, -132], [250, -190]], 2.6],
  [[[0, -34], [0, -128], [-4, -190], [10, -262], [28, -318]], 2.6],
  [[[0, 34], [0, 124], [10, 170], [18, 250]], 2.6],
  [[[0, 124], [-80, 160], [-166, 208], [-246, 276]], 2.4],
];

/* THE BUILT PLACES set down whole: the builder's own middle goes to `at` (world/zones/orvane-sets.js) */
export const WRECK = { at: [262, -240], half: 42 };
/* THE SALT WORKS: brine ponds in rows either side of the west road, running on from the ones the town looks out over; [z, metres out from the
   town, how big] for the windmills */
export const WORKS = { cols: 7, rows: 3, mills: [[72, 88, 1.25], [62, 156, 1.05], [-74, 110, 1.15], [-66, 48, 1]], sheds: [[-58, 78], [58, 118]] };
/* THE MIRROR: a hand of brine over half the southern flats. Ride across it and you ride across the sky */
export const MIRROR = { x: 30, z: 332, a: 118, b: 66 };
/* THE THIN SALT: the old mine runs under here and the crust over it is a hand deep. A speeder can cross it. A laden skiff cannot: `pits` is where
   each of the pirates' goes through, [x, z, how wide] (game/salt-crust.js, world/zones/thin-salt.js) */
export const CRUST = { x: 213, z: 328, a: 47, b: 42, pits: [[196, 319, 12], [229, 316, 11.4], [213, 347, 12.4]] };
export const onThinSalt = (x, z, pad = 0) => ((x - CRUST.x) / (CRUST.a + pad)) ** 2 + ((z - CRUST.z) / (CRUST.b + pad)) ** 2 < 1;
/* THE LONG BONES: something that crossed the flats when they were a sea, lying across the north road. The ribs are far enough apart to ride between */
export const BONES = { x: 6, z: -346, len: 260, h: 54, seed: 3, turn: 0.12 };

// tables of red rock: [x, z, half width, height]
export const MESAS = [
  [345, 272, 44, 104], [262, 272, 26, 62], [396, 196, 22, 48],                       // the old mine's
  [-338, 330, 46, 118], [-262, 372, 30, 78], [-356, 232, 26, 66], [-190, 334, 17, 40],   // round the covert's canyon
  [-400, -296, 34, 86], [-350, -360, 22, 54],                                         // behind the skiff yard
  [404, -376, 40, 96], [338, -404, 22, 50], [420, -60, 30, 74], [196, -424, 24, 58],
  [-420, 40, 36, 92], [-190, -290, 20, 46], [-216, -420, 34, 84], [184, 424, 28, 70], [-76, 440, 22, 48], [424, 400, 34, 88], [-430, 440, 26, 76],
  [214, 130, 13, 30], [-116, -160, 12, 27], [120, 214, 11, 25],
];
/* rock ARCHES to ride through: [x, z, half the gap, height, turned (the way through, rad from +z)] */
export const ARCHES = [[176, 14, 12, 34, Math.PI / 2 - 0.28], [-262, -70, 10, 27, 0.45]];
/* SWELLS of drifted salt: take one at speed and you leave the ground. [x, z, half width, half depth, height] */
export const HILLS = [
  [66, 104, 26, 18, 3.4], [-60, 236, 30, 20, 4], [112, -120, 24, 18, 3.4], [-110, -120, 28, 18, 3.8], [206, 206, 30, 22, 4.2], [-300, 90, 32, 24, 4.6], [344, 46, 30, 20, 4],
  [70, -200, 26, 22, 3.8], [-70, -250, 34, 22, 4.6], [-250, -250, 24, 20, 4.2], [330, -120, 34, 22, 4.6], [300, 380, 30, 20, 4], [-130, 390, 34, 24, 4.6], [-390, 150, 26, 22, 4], [-200, 130, 24, 18, 3.4], [400, 310, 26, 20, 3.8],
];
// how high the salt stands at (x, z): the flats are flat, but for the swells
export function saltY(x, z){ let y = 0; for (const [hx, hz, a, b, h] of HILLS){ const q = ((x - hx) / a) ** 2 + ((z - hz) / b) ** 2; if (q < 1) y = Math.max(y, h * (1 - q) ** 2); } return y; }

/* WHO IS OUT THERE. The pirates (data/factions.js PIRATES) took the flats when somebody began paying them to: on foot where they keep things,
   and on speeders everywhere between (`ride`: bands of data/raiders.js roles, in turn; game/zone-fights.js). The town, the covert and the
   mirror are left alone: somewhere has to be quiet. data/zone-jedha.js has what every field means; a `trail` step is game/salt-trail.js's:
     wipe   { line, task }                    somebody's own trail, brushed out before it leads anyone to them. `riders`: who comes looking half way
     lay    { from, to, r, task, back }       a trail of your own, with a loaded sled: from one place to another by any way you like
     spring { at, fleet, fewer, task }        the pirates' skiffs run down that trail and out onto the thin salt after you (game/salt-crust.js)
   A quest with `needs` waits till so many of the others are done.
     trail  { line: [[x, z]…], others: [{ line, says }…], task, lost }   follow the deep one to its end. The others leave it on the way */
const look = (robe, tunic, skin, hair, parts = {}) => ({ parts: { robe: 'outer', hair: 'short', ...parts }, palette: { skin, hair, robe, tabard: robe, tunic } });
export const ORVANE_LIFE = {
  threat: {
    hollow: { tier: 0 }, covert: { tier: 0 }, mirror: { tier: 0 },
    works:  { tier: 1, first: 14, rest: 75, ride: [['ram', 'gun']] },
    yard:   { tier: 3, n: 5, foes: ['grunt', 'blaster', 'officer', 'grunt', 'brute'], rest: 60 },
    bones:  { tier: 2, first: 12, rest: 80, ride: [['gun', 'gun', 'ram'], ['skiff', 'gun'], ['ram', 'boss']] },
    wreck:  { tier: 2, n: 4, foes: ['blaster', 'grunt', 'sniper', 'grunt'], rest: 60 },
    mine:   { tier: 3, n: 5, foes: ['grunt', 'grenadier', 'blaster', 'grunt', 'officer'], rest: 60 },
    flats:  { tier: 2, first: 16, rest: 70, ride: [['gun', 'ram'], ['skiff'], ['gun', 'gun', 'ram'], ['skiff', 'ram'], ['ram', 'boss', 'ram']] },
  },
  // the skiffs are grounded for good once `quest` is done: a speeder rides in their place. And with the fleet under the salt, only stragglers are left
  noSkiffs: 'chains',
  after: { quest: 'crust', threat: { flats: { tier: 1, first: 45, rest: 260, ride: [['gun'], ['ram', 'gun']] } } },
  cap: { low: 6, medium: 8, high: 9 },
  lookout: { quest: 'lamp', title: 'THE LAMPS ON THE WRECK', kicker: 'THE SALT PICKERS SEE THEM' },

  quests: [
    { id: 'widow', title: 'THE WIDOW\'S STRONGBOX', kicker: 'THE SALT WORKS',
      giver: { name: 'THE WIDOW', at: [-221, -6.4], face: 0.3, look: look(0x3a3a4a, 0xc8b89a, 0xb88a6a, 0x7c7a76, { hair: 'topknot' }) },
      ask: 'I stopped paying them. So they came and took the box. Two empty speeders to lead you wrong, and one with my iron box on the back of it. A loaded one cuts deep. Follow the deep one.',
      done: 'That is my box. The money on top is not mine, and I have never seen credits that new.',
      steps: [
        { kind: 'trail', task: 'Follow the deepest trail', lost: 'BACK TO WHERE THE TRAIL WAS DEEP',
          line: [[-236, 30], [-284, 22], [-324, -34], [-342, -104], [-316, -164], [-322, -196]],
          others: [ { line: [[-324, -34], [-384, -64], [-430, -140]], says: 'It stops here. No box, no weight in it. This one was sent to be followed.' },
                    { line: [[-342, -104], [-286, -126], [-214, -186]], says: 'Hardly a scratch, and then nothing. Whoever rode this carried only themselves.' } ] },
        { kind: 'clear', at: [-336, -226], foes: ['grunt', 'blaster', 'officer', 'grunt', 'brute'], task: 'Take the skiff yard from the pirates' },
        { kind: 'take', at: [[-336, -226]], name: 'STRONGBOX', verb: 'TAKE THE STRONGBOX', task: 'Take the widow\'s strongbox' },
        { kind: 'back', task: 'Back to the widow' },
      ],
      choice: { title: 'NEW MONEY', lines: ['On top of what they took is what they were paid. Imperial credits, in a row, straight from the mint.', 'The Empire is buying this town\'s trouble. The widow pushes the pile across to you.'],
        options: [ { key: 'town', side: 'light', label: 'IT BELONGS TO THE TOWN', line: 'It goes round Salt Hollow, door by door. Nobody asks where it came from.' },
                   { key: 'keep', side: 'dark', label: 'KEEP THE PIRATES\' PAY', line: 'Nobody here could spend it anyway. You can.' } ] } },
    { id: 'lamp', title: 'THE LAMPS ON THE WRECK', kicker: 'THE FREIGHTER',
      giver: { name: 'A SALT PICKER', at: [264, -184], face: 0.4, look: look(0x8a5a3a, 0xb8a888, 0x82604a, 0x120c08, { head: 'hood' }) },
      ask: 'We live up in the hull. From the top you can see a speeder at half a day. We used to light lamps when riders came, till the riders came for the lamps. See them off and we will light them again.',
      done: 'There. Every one burning. When they ride at you out there, we will tell you which way.',
      steps: [
        { kind: 'clear', at: [262, -146], wake: 80, foes: ['ride:gun', 'ride:ram', 'ride:gun'], task: 'Drive off the riders circling the wreck' },
        { kind: 'take', at: [[212, -206], [312, -196], [262, -304]], name: 'LOOKOUT LAMP', verb: 'LIGHT THE LAMP', task: 'Light the lookout lamps round the wreck' },
        { kind: 'back', task: 'Back to the salt picker' },
      ] },
    { id: 'store', title: 'WHAT THEY KEEP DOWN THERE', kicker: 'SALT HOLLOW',
      giver: { name: 'A TINKER', at: [22, 33], face: -2.4, look: look(0x5a6a62, 0xc9a070, 0xcfa282, 0x6a4a2c, { robe: 'none', beard: 'full' }) },
      ask: 'My tools, the baker\'s oven door, a bell. They take what they can carry, and it all goes somewhere. A heavy sled left east of town before light. Follow it, before the wind does.',
      done: 'Even the bell. Listen to that. I had forgotten what it was like.',
      steps: [
        { kind: 'trail', task: 'Follow the sled\'s trail', lost: 'BACK TO WHERE THE TRAIL WAS DEEP',
          line: [[112, 24], [152, 70], [190, 92], [250, 112], [288, 150], [316, 180]],
          others: [ { line: [[190, 92], [168, 158], [156, 250]], says: 'It goes round in a ring and stops. Somebody was told to make this one.' } ] },
        { kind: 'clear', at: [326, 196], foes: ['grunt', 'grenadier', 'blaster', 'grunt', 'brute', 'blaster'], task: 'Clear the pirates out of the mine head' },
        { kind: 'take', at: [[320, 206], [341, 188], [322, 184]], name: 'STOLEN GOODS', verb: 'LOAD IT UP', task: 'Take back what they stole' },
        { kind: 'back', task: 'Back to the tinker in Salt Hollow' },
      ] },
    { id: 'chains', title: 'NOTHING OVERHEAD', kicker: 'SALT HOLLOW',
      giver: { name: 'THE BOAT BUILDER', at: [-11.4, -27], face: 0.5, look: look(0x4a5a6a, 0xb8a888, 0x8a5e46, 0x2a2420, { hair: 'topknot', beard: 'short' }) },
      ask: 'I built hulls for salt. They hung guns on them. My two apprentices ran from the yard last night with a stolen sled, and it has cut a line across the flats right to my back door. Brush it out before somebody reads it.',
      done: 'No coils, no lift. Those are sheds with a rail now. Look up. When did you last hear it that quiet?',
      steps: [
        { kind: 'wipe', tow: 'brush', task: 'Brush out the apprentices\' trail', riders: ['gun', 'ram'],
          line: [[-26, -88], [-34, -106], [-52, -150], [-92, -198], [-150, -232], [-196, -238]] },
        { kind: 'clear', at: [-336, -226], foes: ['grunt', 'officer', 'blaster', 'brute', 'grunt', 'blaster'], task: 'Clear the pirates out of the skiff yard' },
        { kind: 'take', at: [[-352, -226], [-342, -227], [-331, -226]], name: 'LIFT COIL', verb: 'PULL THE LIFT COIL', task: 'Pull the lift coils out of the war skiffs' },
        { kind: 'back', task: 'Back to the boat builder in Salt Hollow' },
      ] },
    // THE ENDING. Any two of the three things that hold the town will open it; the skiffs, if they were seen to, are fewer
    { id: 'crust', title: 'THE LAST TRAIL', kicker: 'SALT HOLLOW',
      needs: { of: ['widow', 'store', 'chains'], n: 2, until: 'Nothing, stranger. A bell keeper with no bell to ring. Ask me again when that lot have had two bad days running.' },
      giver: { name: 'THE BELL KEEPER', at: [31.5, -12.5], face: -1.4, look: look(0x7a3a32, 0xd8c8a8, 0x9c7a62, 0xa8a49c, { head: 'hood' }) },
      ask: 'They read trails, same as you. So give them one. Load a sled till it cuts deep, and they will think it is all we own. East of the mirror the old mine runs under the flats and the salt is a hand thick. It will carry you. It will not carry them.',
      done: 'I rang it till my arms gave out. The Empire sent a man this morning. He looked at the empty flats, wrote down that the pirates had run off with its money, and left. They will buy their salt from somebody else.',
      steps: [
        { kind: 'lay', tow: 'sled', from: [22, 118], to: [CRUST.x, CRUST.z], r: 30, task: 'Tow the loaded sled out to the thin salt', start: 'Ride the loaded sled out along the south road' },
        { kind: 'spring', at: [CRUST.x, CRUST.z], fleet: 3, fewer: ['chains', 2], task: 'Lead their skiffs out over the thin salt', wait: 'They have found the trail. Wait on the thin salt' },
        { kind: 'clear', at: [167, 296], wake: 60, foes: ['officer', 'grunt', 'brute', 'blaster', 'grunt'], task: 'Finish the captain and whoever is left' },
        { kind: 'back', task: 'Back to the bell keeper in Salt Hollow' },
      ],
      choice: { title: 'THE CAPTAIN\'S BOOK', lines: ['It was in the captain\'s coat. Every payment, every date, and the names of six other towns the Empire paid to have robbed.', 'If it is ever found, somebody will know the pirates did not simply leave.'],
        options: [ { key: 'bury', side: 'light', label: 'BURY IT WITH THE SKIFFS', line: 'You learn the six names first. Then it goes down into the red with the rest.' },
                   { key: 'sell', side: 'dark', label: 'SELL IT', line: 'There is always a buyer for that kind of thing. You do not ask what they want it for.' } ] } },
    // A MOMENT, and a different one for each hero: whoever sweeps the salt off the clan's stones
    { id: 'names', title: 'THE STONES', kicker: 'THE BURNED COVERT', moment: true,
      giver: { name: 'THE ONE WHO SWEEPS', at: [-297.7, 288.3], face: -0.77, look: look(0x6a5a4c, 0xd8c8a8, 0x9c7a62, 0xd8d4cc, { head: 'hood', beard: 'full' }) },
      ask: 'The salt covers them every night, and every morning I sweep it off. Somebody should.',
      choice: null,
      byHero: {
        jedi: { ask: 'They kept one of your swords here, from some old war between your people and theirs. They were proud of it. The pirates offered me a year of water for it.',
          choice: { title: 'THE OLD SWORD', lines: ['A lightsaber hilt, older than the Temple\'s records, set into the last stone. It has not been lit for a thousand years.', 'It was taken from a Jedi. It was also kept, and polished, and never sold.'],
            options: [ { key: 'leave', side: 'light', label: 'LEAVE IT WITH THEM', line: 'You press the salt back round it. They earned the keeping of it.' },
                       { key: 'take', side: 'dark', label: 'IT WAS NEVER THEIRS', line: 'It comes out of the stone with a crack. The sweeper does not look up again.' } ] } },
        mando: { ask: 'You walk like they did. Nine stones, and I was only ever told eight names. I have been sweeping the ninth one all the same.',
          choice: { title: 'THE NINTH STONE', lines: ['You know whose it is. You carried them out of the smoke yourself.', 'The sweeper holds out the chisel.'],
            options: [ { key: 'name', side: 'light', label: 'CUT THE NAME', line: 'It takes until the light goes. The sweeper reads it aloud, once, and gets it right.' },
                       { key: 'blank', side: 'dark', label: 'LEAVE IT BLANK', line: 'You say you never knew anybody here. The sweeper nods, and goes on sweeping.' } ] } },
        trooper: { ask: 'I have seen your kind of armour. Men in white stood along that ridge and watched this place burn. Were you one of them?',
          choice: { title: 'THE RIDGE', lines: ['You were not there. Your brothers were, or men who wear what your brothers wore.', 'The sweeper is still waiting for an answer.'],
            options: [ { key: 'stay', side: 'light', label: 'TAKE THE BROOM', line: 'You do the last four stones yourself. Neither of you says anything else.' },
                       { key: 'go', side: 'dark', label: 'THOSE WERE ORDERS', line: 'The sweeper has heard that before. The broom starts up again behind you.' } ] } },
      } },
  ],
  secrets: [],
};

/* YOUR SPEEDER, where it waits as you land: [x, z, yaw] */
export const SPEEDER_AT = [12.4, 17, Math.PI];

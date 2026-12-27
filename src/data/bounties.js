// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BOUNTY HUNTS of the open zones (game/bounty.js runs them): somebody is hiding in the old streets, and all you have is
// a name. Take one off the board by the zone's gate, follow their tracks from clue to clue, pick them out of a crowd by
// what you learned, then run them down or fight, and bring them in: alive, or not. Edit the words freely.
//
// A HUNT IS DEALT AFRESH EACH TIME: where the clues lie, where they hide and what they look like (TRAITS) are rolled from
// its own number, so the same name can be hunted again and it is a new hunt. Where: data/bounty-spots.js.
//
// TARGETS: { id, zone, name, wanted (what for, on the board), foe (the kind of fighter they are: data/enemies.js), tough
//   (× that kind's health), nerve: 'run' (they bolt when they're found) | 'fight' (they draw), guards (who is waiting where
//   they run to: nobody, if you catch them on the way), friends (who comes for them as you walk them in), found (what they
//   say when you pick them out), slip (…when you pick somebody else), bound (…as the binders close), alive · dead (what is
//   said at the end) }
// TRAITS: three things a witness can tell you. Each value has its short word (`nm`, on the HUD), `say` (a witness) and
//   `find` (what is lying about where they slept).

export const HUNT_TUNE = {
  crowd: 5,           // people standing about where the target hides, the target among them
  search: 3,          // things to turn over at a search (one has the clue)
  reach: 2.5,         // m: close enough to talk to somebody, turn something over, or pick somebody out
  leg: [42, 132],     // m, on foot: how far apart the stops of a trail lie
  first: [42, 170],   // m: ...and the first of them from the board
  mark: 20,           // m: a stop shows on the compass once you are this near it (the first always does)
  run: [70, 150],     // m: how long the escape is
  // [gap to the nearest hero (m), the target's speed (m/s)]: flat out when you are on its heels, a shade faster than you can
  // run. Hits, leaps and corners bring it down, and it can't keep that up (its wind: data/chases.js)
  pace: [[7, 9.8], [14, 8.9], [24, 7.8], [40, 6], [999, 4.6]],
  lead: { cold: 1.9, warm: 3.2 },   // s the target has on you: picked out first time · after a wrong guess
  catch: 2.5,         // m: this close and you have them by the collar
  hurt: 0.62,         // shot down to this share of their health on the run, they turn and fight
  sight: 46,          // m: further than this from every hero they're out of sight, and only their tracks say where they went
  den: 17,            // m: how close you come to where they went to ground before they turn on you
  cold: 2.4,          // s a target picked out first time stands there open-mouthed
  yieldAt: 0.26,      // they give up under this share of their health (they can't be killed outright before that)
  kneel: 11,          // s they stay on their knees before they think better of it
  again: 0.42,        // …and the share of their health they get up with
  grace: 0.9,         // s after they kneel that a blow already on its way does nothing
  walk: { near: 1.7, speed: 7.6, wait: 30, least: 26, most: 95 },   // bringing them in: how close they follow, their pace (m/s), how far you can
                      // get ahead before they stop (m), and how far the waystone they're taken to may be on foot (m)
  friendsAt: 0.45,    // how far along that walk their friends come
  hand: 5.5,          // m from the waystone where they are handed over
  lost: 14,           // s well off the trail before the compass points back to it
};

// what the board calls it, for each hero, and how each of them sees a trail
export const HUNT_WORDS = {
  jedi:    { board: 'TEMPLE WARRANTS', kick: 'WARRANT', from: 'THE TEMPLE', pick: 'The temple has asked for these people. It would like to talk to them.', track: 'The Force remembers where they walked', tint: 0x8ad8ff,
             bind: 'BIND THEM', hand: 'The temple guard takes it from here.' },
  mando:   { board: 'GUILD BOARD', kick: 'BOUNTY', from: 'THE GUILD', pick: 'Three names. The guild pays more for the ones still breathing.', track: 'Their steps are still warm in your visor', tint: 0xff8a3a,
             bind: 'CUFF THEM', hand: 'Into the carbonite. Warm, not cold.' },
  trooper: { board: 'WANTED ORDERS', kick: 'WANTED', from: 'COMMAND', pick: 'Three names from command. Alive is an order. Dead is a report.', track: 'Your scanner has their boot prints', tint: 0x7bffae,
             bind: 'CUFF THEM', hand: 'The next gunship has a cell with their name on it.' },
};

export const TRAITS = {
  coat: {
    red:    { nm: 'RED COAT', c: 0x9c2a1c, t: 0x5a1a14, say: 'A red coat. Red as a warning light. You would think someone hiding would own another.', find: 'A tuft of red wool, caught on a nail.' },
    yellow: { nm: 'YELLOW COAT', c: 0xd8a01e, t: 0x7a5a1a, say: 'Yellow coat. Yellow! In this dust! I nearly asked where they had it cleaned.', find: 'A button, still on its scrap of yellow cloth.' },
    blue:   { nm: 'BLUE COAT', c: 0x24509a, t: 0x1a2a4a, say: 'It was a blue coat, dark blue, the kind that costs more than my stall.', find: 'A receipt for one coat, blue. Not paid.' },
    white:  { nm: 'WHITE COAT', c: 0xe8e2d2, t: 0xa8a090, say: 'White coat, clean as a plate. I remember thinking, not for long.', find: 'A white sleeve, torn off at the shoulder.' },
    black:  { nm: 'BLACK COAT', c: 0x1c1a20, t: 0x3a3640, say: 'Black coat, right down to the boots. Very serious. Very hot, I should think.', find: 'Black thread, a needle, and a very bad repair.' },
  },
  head: {
    hood:   { nm: 'HOOD UP', parts: { head: 'hood', hair: 'short' }, say: 'I never saw the face. They keep their hood up, even to eat.', find: 'A clasp for a hood, worn bright from being held shut.' },
    bald:   { nm: 'BALD', parts: { head: 'bald', hair: 'bald' }, say: 'Not a hair on that head. The sun was coming off it.', find: 'A razor, and the soap still wet.' },
    long:   { nm: 'LONG HAIR', parts: { head: 'bald', hair: 'long' }, say: 'Long hair, all down the back. They kept having to spit it out in the wind.', find: 'A comb, full of very long hairs.' },
    knot:   { nm: 'HAIR TIED UP', parts: { head: 'bald', hair: 'topknot' }, say: 'Hair tied up on top, like a little fountain. I liked it.', find: 'Three broken hair ties and a fourth on order.' },
  },
  build: {
    tall:   { nm: 'TALL', at: [1.16, 1.16], say: 'Tall. They hit their head on my awning, and then on the next one.', find: 'A cot, with a crate pushed up to the end of it for the feet.' },
    small:  { nm: 'SMALL', at: [0.82, 0.82], say: 'Small. I took them for a child until they started swearing.', find: 'A window, broken from the inside. No grown person would fit. One did.' },
    broad:  { nm: 'BROAD', at: [1.0, 1.32], say: 'Wide as a door. They had to come at mine sideways.', find: 'What used to be a chair.' },
  },
};
// the wrong crate, basket or bedroll
export const NOTHING = ['Onions. Only onions.', 'Somebody else\'s washing.', 'A sleeping womp rat. You put the lid back.', 'Empty, and it has been for years.', 'Sand. Well packed, but sand.'];
// somebody in the crowd who was not who you wanted
export const NOT_ME = ['Me? I sell buttons!', 'I have a very ordinary face. It keeps happening.', 'You have the wrong one, friend. Though thank you for asking.', 'Do I look like I could afford to be wanted?'];

export const TARGETS = [
  /* ---------- the old city of Jedha ---------- */
  { id: 'tollman', zone: 'jedha', name: 'THE TOLLMAN', wanted: 'Charged pilgrims to use a road that was free. Then charged them to leave it.',
    foe: 'officer', tough: 3.2, nerve: 'run', guards: ['grunt', 'blaster', 'grunt'], friends: ['grunt', 'blaster'],
    found: 'There is a fee for looking at me like that!', slip: 'Ha! That will cost you. Everything costs you!', bound: 'I want a receipt for these.',
    alive: 'Every coin goes back on the road it came from.', dead: 'The road is free again. Nobody asks how.' },
  { id: 'lampthief', zone: 'jedha', name: 'THE LAMP THIEF', wanted: 'Took nine hundred pilgrims\' lamps off nine hundred graves, and sold them as antiques.',
    foe: 'duelist', tough: 1.7, nerve: 'run', guards: ['blaster', 'grunt', 'blaster'], friends: ['duelist', 'grunt'],
    found: 'They were just sitting there! In the dark!', slip: 'Good eyes. Wrong eyes. Goodbye!', bound: 'All right. All right! They are in the cistern. Most of them.',
    alive: 'Nine hundred lamps, and somebody to put them back.', dead: 'The lamps turn up in a ditch by the wall. Some of them.' },
  { id: 'chaplain', zone: 'jedha', name: 'THE FALSE CHAPLAIN', wanted: 'Hears confessions for nothing. Sells them to the garrison by the page.',
    foe: 'phalanx', tough: 1.8, nerve: 'fight', guards: ['blaster', 'officer', 'blaster'], friends: ['blaster', 'officer', 'grunt'],
    found: 'Kneel, child, and tell me what troubles you.', slip: 'Bless you for your trouble. I must be going.', bound: 'I suppose you will want to hear mine.',
    alive: 'There is a line of people outside the cell. They would all like a word.', dead: 'The book of confessions burns for an hour.' },
  { id: 'warden', zone: 'jedha', name: 'THE WARDEN OF CELL NINE', wanted: 'Ran the garrison\'s ninth cell. Nobody who went into it is on any list.',
    foe: 'acolyte', tough: 1.7, nerve: 'fight', guards: ['phalanx', 'blaster', 'grunt'], friends: ['duelist', 'blaster', 'blaster'],
    found: 'I wondered which of you it would be.', slip: 'You will want to remember that mistake.', bound: 'Ask me for the names. I remember all of them.',
    alive: 'All of the names, in a steady voice, for two days. Forty families know now.', dead: 'Cell nine is empty. So is the list.' },
  /* ---------- the ruins of the Sith gate ---------- */
  { id: 'robber', zone: 'ruins', name: 'THE GRAVE BROKER', wanted: 'Digs up dead Jedi and sells them by the finger.',
    foe: 'grenadier', tough: 3.0, nerve: 'run', guards: ['grunt', 'blaster', 'brute'], friends: ['grunt', 'blaster', 'grunt'],
    found: 'They were not using them!', slip: 'Too slow, and too honest. Goodbye!', bound: 'Careful. Careful! Some of those are in my pockets.',
    alive: 'Everything out of the pockets, and everyone back in the ground.', dead: 'They bury the broker a good way off from the others.' },
  { id: 'deserter', zone: 'ruins', name: 'KAST\'S QUARTERMASTER', wanted: 'Sold the camp\'s medicine to the people shooting at it.',
    foe: 'officer', tough: 3.4, nerve: 'run', guards: ['blaster', 'duelist', 'blaster'], friends: ['blaster', 'officer', 'blaster'],
    found: 'It was going to go off anyway! There is a date on the box!', slip: 'Not me! Never me! It is never me!', bound: 'How many of them died? No. Do not tell me.',
    alive: 'The general reads out the names. The quartermaster is made to stand for all of them.', dead: 'The general signs the form and does not look up.' },
  { id: 'cantor', zone: 'ruins', name: 'THE LAST CANTOR', wanted: 'Knows the last verse of the Choir\'s hymn. If it is ever sung, he wakes.',
    foe: 'duelist', tough: 2.1, nerve: 'fight', guards: ['acolyte', 'grunt', 'grunt'], friends: ['acolyte', 'blaster', 'grunt'],
    found: 'Listen. You can almost hear the end of it.', slip: 'You do not know the words. How would you know my face?', bound: 'You could have had silence. You will wish you had.',
    alive: 'Kast\'s archivists write the verse down, and lock it up a page at a time in nine different rooms.', dead: 'The last verse goes with them. Something under the tomb turns over, and sleeps.' },
  { id: 'inquisitor', zone: 'ruins', name: 'THE MASKLESS ONE', wanted: 'Left the Inquisitors with one of their blades and none of their orders. Hunts for sport now.',
    foe: 'acolyte', tough: 2.0, nerve: 'fight', guards: ['duelist', 'lancer', 'blaster'], friends: ['acolyte', 'duelist'],
    found: 'Finally. I have been standing in this coat for a week.', slip: 'You were so close. I will give you a head start, as you gave me one.', bound: 'Well. Now you will have to decide what to do with me every single day.',
    alive: 'There is a cell for this, built a long time ago by people who hoped not to need it.', dead: 'The blade is broken in two and buried in two places.' },
];
export const targetById = (id) => TARGETS.find(t => t.id === id) || null;

/* ---------- the prizes for bringing them in: two finishes, for every hero (player/model/finish.js draws them; `jedi`: his own, as in data/places.js) ---------- */
export const HUNT_FINISH = [
  { id: 'tally', name: 'Tally marks', earn: { bounties: 3 }, line: 'A stroke for everyone you went looking for and found. There is room for more.',
    jedi: { name: 'Temple Guard', line: 'They gave up their names to guard the temple and the prisoners in it. You have brought in three.' } },
  { id: 'carbonite', name: 'Carbonite', earn: { alive: 6 }, line: 'It gets on you when you load them. It has been six of them now, all breathing.',
    jedi: { name: 'Uneti tree', line: 'It grew in the temple, and the Force grew in it. Six of them brought in, and every one still breathing.' } },
];

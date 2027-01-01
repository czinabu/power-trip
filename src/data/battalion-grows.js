// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BATTALION GROWS: who joins the Doorkeepers (data/after-you.js) in the Jedi's later chapters, what they wear, and the yard they
// keep at home. Played by game/battalion-grows.js (the pens, Jakku) and game/clone-yard.js (the valley on Tython). The words between
// Sera and the Commander are data/quiet.js trial-acrobat's.
//
//   THE PENS   a locked block of clones who were told to guard children, and said no
//   HOTH       General Kast's company comes with her (data/campaign-jedi.js hoth, trial-knight; the trench is data/front.js icefront)
//   JAKKU      the armour and the banner of the battalion Sexton had before the order
//
// Act II's two worlds go in either order, and whichever is left for second has fewer men left to join: [first, second].
// Edit freely.

import { YARD } from './zone-tython.js';

const HERO = 'YOU', SEX = 'COMMANDER SEXTON', TALLY = 'TALLY', HINGE = 'HINGE', CAPT = 'THE CAPTAIN';

export const MEN = { door: 12, lothal: [30, 18], hoth: [60, 40] };

/* ---------- WHAT THEY WEAR ---------- */
// until Jakku every man keeps the paint of the legion he left; after it they match, in the first of each of these until you choose
export const PAINTS = [
  { name: 'DOOR GREY', cloth: 0x8f9296 }, { name: 'DEEP BLUE', cloth: 0x2f4f9a }, { name: 'TEMPLE GREEN', cloth: 0x3f7350 }, { name: 'EMBER RED', cloth: 0xa63a2a },
  { name: 'DUSK PURPLE', cloth: 0x6a4286 }, { name: 'JEDHA SAND', cloth: 0xb08a54 }, { name: 'SEA GLASS', cloth: 0x3f8a8c }, { name: 'NIGHT', cloth: 0x2a2e38 },
];
export const LINES = [
  { name: 'LAMPLIGHT', line: 0xf4c02c }, { name: 'WHITE', line: 0xf2f4f8 }, { name: 'BLADE BLUE', line: 0x5ac8ff }, { name: 'BLADE GREEN', line: 0x6aff8c }, { name: 'EMBER', line: 0xff6a3a },
];

/* ---------- THE PENS (data/missions.js pens) ---------- */
export const BLOCK = {
  on: 'pens', i: 1, k: 1,                    // which mission, which of its objectives, and which of that one's panels
  // m from the panel: the door they come out of, and where each of them stops
  door: [0, -1.4], spots: [[-2.3, 2.5], [2.4, 2.3], [-4.2, 1.2], [4.3, 1.0], [-3.4, 4.3], [3.6, 4.1]], every: 0.5,
  // the first two take a rifle and stay with you; the rest walk the children out
  stay: 2, armed: 3, last: 45, walk: [1, 5, 8, 12], beside: 0.62,
  banner: (n) => [n + ' MEN WHO SAID NO', 'They have joined the Doorkeepers. Two of them stay with you.'],
  lines: { by: 'actTwo',
    lothal: [[TALLY, 'Do not shoot, General. They never gave us anything to shoot back with.'], [HERO, 'What did you do?'], [TALLY, 'They told us to guard the children. We said no. So they locked us in next to them, to listen.'], [HERO, 'Can you walk them out?'], [TALLY, 'We know every one of their voices. Let us carry the small ones.']],
    hoth: [[TALLY, 'Do not shoot, General. There were thirty of us, until that ship came.'], [HERO, 'What did you do?'], [TALLY, 'They told us to guard the children. We said no. So they took twelve of us with them, and left the rest to listen.'], [HERO, 'Can you walk them out?'], [TALLY, 'We know every one of their voices. Let us carry the small ones.']] },
};
const freed = (name, o) => ({ name, role: 'rifle', model: 'clone', color: 0x70757c, eye: 0x5ab8ff, cloth: 0x3a3f46, ...o });
// the two who fight beside you for the rest of it (in the prison's own grey: nobody has painted them yet)
export const FREED = [freed(TALLY, { variant: 1 }), freed('LINTEL', { variant: 0 })];

/* ---------- JAKKU (data/missions.js graveyard) ---------- */
export const CRATE = {
  on: 'graveyard', i: 0, k: 2,               // the Republic cruiser's own core
  off: [4.2, 2.6], r: 3.2, wait: 4.5,        // m from its panel · to open it from · s after the core before anybody says so
  last: 26,                                  // s into the way home with it still shut, and the crew have opened it for you
  seen: [[HERO, 'Commander, there is white armour in this wreck. Crates of it, never worn.'], [SEX, 'What is the number on the hull?'], [HERO, 'Three one eight.']],
  open: [[SEX, 'Then that was my General\'s ship. Those were for us.'], [HERO, 'Your banner is in here too.'], [SEX, 'Bring it home. We will put our own line on it.']],
  banner: ['THEIR OLD ARMOUR', 'From here on, every man you lead wears it.'], label: 'A SEALED CRATE',
};

/* ---------- THE YARD AT HOME (the flat ground by the stair: data/zone-tython.js YARD) ---------- */
// needs: how far along the battalion is (game/battalion-grows.js stage): 1 After You · 2 the pens · 3 Hoth · 4 Jakku. 2 and 3 are each their own.
// hers, alone: Hoth, with General Kast alive or killed by you (hersOpen, aloneOpen: and Longwater behind them: allies/kit.js rollOf)
export const CAMP = {
  fire: [-2.5, -0.5],
  tents: [[1, -9.5, 7.9, 0.2], [1, -3.1, 8.9, 0], [1, 3.3, 8.1, -0.2], ['pens', 11.1, 5.9, -0.9], ['pens', 12.1, -0.1, -1.4], ['hoth', 11.3, -6.3, -1.8], ['hoth', 5.5, -8.9, -2.7]],
  crates: [[1, -6.3, 4.9, 0.4], [1, 6.4, 5.5, -0.5], ['pens', 8.5, 2.7, 0.8], ['kit', 0.7, -6.3, 0.2], ['kit', 2.5, -5.7, -0.3]],
  // who you can talk to. sit: on a log by the fire. say: by how far things have come, the last that holds (a third word: only if that one didn't come home) · key: who stays away then
  people: [
    { who: SEX, key: 'sexton', need: 1, at: [-5.1, 2.1], face: -2.5, say: [
      [1, 'Twelve of us and a fire, General. It is more than we have had in eight years.'],
      ['pens', 'They still sleep facing the door. Give them a month.'],
      ['hers', 'Her men keep a tidier camp than mine. I have told her so. She was unbearable about it.'],
      ['alone', 'Her men keep a tidier camp than mine. They wash the snow off their boots, every night. There is no snow here, General.'],
      ['kit', 'I had forgotten what it is to look down a line and see one colour.'],
      ['heard', 'We were on a list, once. A voice came over an open channel and read out our numbers and told us to run. A stranger. I still have the recording.'],
      ['open', 'Nobody will write down what they did at Longwater, General. So we painted it on a door.']] },
    { who: HINGE, need: 1, at: [0.1, 0.7], face: -1.9, say: [
      [1, 'The little one with the tooka comes down every evening. She says she is inspecting us.'],
      ['pens', 'One of the new lads knows forty lullabies. Learned them through a wall.'],
      ['kit', 'It fits. Eight years in a crate, and it fits better than the one I ran in.'],
      ['open', 'Somebody has to hang a door before anybody can leave it open. That was always going to be me.'],
      ['open', 'He left me the whole company, General. I went to give it back to him this morning, and remembered.', 'sexton']] },
    { who: 'WICK', key: 'wick', need: 1, at: [-8.3, -1.9], face: 1.2, say: [
      [1, 'I sleep in the end tent, General. The one that ties from the outside. I asked for it.'],
      ['hoth', 'Needle says I am next on her list. She has been saying it a while. It is all right.'],
      ['open', 'It is out, General. I slept with the tent open. I heard the rain all night.'],
      ['open', 'She had shown Tally how. It took him nine hours. It is out, General. I slept with the tent open.', 'needle']] },
    { who: 'NEEDLE', key: 'needle', need: 1, at: [4.9, 4.1], face: -2.4, say: [
      [1, 'Two a day, and no more. My hands are the only ones we have.'],
      ['pens', 'Every one of them from that prison still had a chip in. Every one of them said no anyway. I do not have a word for that.'],
      ['open', 'Wick was the last name on my list. I have torn up the list.'],
      ['open', 'I kept his place on my list. I know he is not coming. Leave it.', 'wick']] },
    // THE CAPTAIN of the ARC trooper's own story, once this save has finished it: nobody ever switched his chip off, and he says no to it every night
    // (data/lift-door.js). duo: what the two of them say the first time you walk up, by how things stand; the first that holds
    { who: CAPT, need: 'captain', at: [-10.2, -0.5], face: 2.4, duo: [
        ['wick', [[CAPT, 'I am too late for him. I would have liked to tell him he was not the only one.'], [HERO, 'He knew somebody was up there, Captain.'], [CAPT, 'He should have known who.']]],
        ['open', [['WICK', 'It is out, Captain. You do not have to keep coming.'], [CAPT, 'Mine is still in there, lad. I come because it is easier with two.'], ['WICK', 'Then sit down. Same as always.'], [CAPT, 'It asks.'], ['WICK', 'And you say?'], [CAPT, 'No. Not tonight either.']]],
        [1, [['WICK', 'Mine still talks to me at night, sir.'], [CAPT, 'So does mine. Eight years. Nobody ever switched it off.'], ['WICK', 'Then how do you sleep, with nobody tying the door?'], [CAPT, 'It asks. I say no. Then I go to sleep. That is all there is to it.'], ['WICK', 'Every night?'], [CAPT, 'Every night. Tonight we will say it together.']]] ],
      say: [
        [1, 'You only ever have to say no once, General. It is only that it is always tonight.'],
        ['open', 'He does not need me here any more. Best thing anybody has said to me in eight years.'],
        ['open', 'There is a lamp by his tent. I trim it when I come.', 'wick']] },
    { who: TALLY, need: 'pens', at: [8.1, -1.1], face: -1.6, say: [
      ['pens', 'They named me Tally because I kept count. Thirty-one children in that yard. All of them out.'],
      ['kit', 'Nobody here has asked for my number. Not once.'],
      ['open', 'Four hundred and six, on three ships. I counted them on, and I counted them off again.']] },
    { who: 'SGT. HOLLIS', key: 'hollis', need: 'hoth', at: [3.9, -5.5], face: -0.6, say: [
      ['hers', 'The General said where she goes, we go. Then she said it was your yard and to wipe our boots.'],
      ['hersOpen', 'The General asked where your wall was. She stood in front of it a long while. She did not say who for.'],
      // (you killed her at her own trial)
      ['alone', 'We carried her out ourselves. I would rather you did not come to this end of the yard.'],
      ['aloneOpen', 'There is a space at the top of your wall. We left it for her name. You can be the one to paint it.']] },
  ],
  // men with something to do: rows of them, drawn as a crowd
  rows: [
    { need: 1, look: 'door', clip: 'stand', at: [[-11.1, 1.9, 1.6], [-10.3, 4.3, 2], [1.3, 5.3, 3.1]] },
    { need: 'pens', look: 'freed', clip: 'stand', at: [[7.1, 1.3, -2], [9.9, -3.1, -1.2], [8.9, 4.9, -2.6], [12.5, 2.9, -1.8]] },
    { need: 'hoth', look: 'legion', clip: 'stand', at: [[-9.5, -6.5, 0], [-7.5, -6.5, 0], [-5.5, -6.5, 0], [-3.5, -6.5, 0], [-9.5, -8.5, 0], [-7.5, -8.5, 0], [-5.5, -8.5, 0], [-3.5, -8.5, 0]] },
  ],
  // THE WALL: a door on its own, with a name on it for every man lost. Latch and Index (data/finds.js) are on it from the first day
  wall: { at: [-12.4, -2.4], yaw: 1.35, read: 'READ THE NAMES', title: 'EVERY ONE OF THEM', kicker: 'THE WALL' },
  shut: 0,   // (the tent Wick ties from the outside, until the thing in his head is out: which of `tents`)
  banner: [-0.5, -3.5], pots: [[-1.9, -4.3], [0.9, -4.3]],
  words: { paint: 'CHANGE THEIR COLOUR', line: 'CHANGE THE LINE', talk: 'TALK', mark: 'THE DOORKEEPERS\' YARD', kicker: 'THE BATTALION', painted: 'Every one of them wears it, wherever you call them.' },
  r: 2.3, show: 46,
};
// (written from the middle of the yard, played where the valley has it)
{
  const [x0, z0, x1, z1] = YARD, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, put = (p, i = 0) => { p[i] += cx; p[i + 1] += cz; };
  put(CAMP.fire); put(CAMP.banner); put(CAMP.wall.at); CAMP.pots.forEach(p => put(p)); CAMP.people.forEach(p => put(p.at)); CAMP.rows.forEach(r => r.at.forEach(p => put(p))); for (const L of [CAMP.tents, CAMP.crates]) L.forEach(p => put(p, 1));
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CHOICES THAT COME BACK (game/returns.js): what each of a story's choices puts on the field in a later chapter. Whichever way you
// answered, something is there, and the two are worth about the same in the fight. Edit freely.
//
//   the Jedi              the Ledger   the children running out of the pens, and out of the Citadel      names, or only numbers
//   the Mandalorian       Ossik        the iron road                                                    he lands for you, or pays from the air
//                         the smiths   the Iron Guard in the throne room                                chalk on the thin places, or half-made armour
//   the ARC trooper       Vorn         holding the Marshal's gate                                       he turns its guns, or he comes back for you
//   Act IV (the host's    Vexis        the stones under the throne                                      he silences his own, or an echo of him keeps it
//   finished stories)     Magistrate   the Buyer's moulds                                               he opens one, or his last guards hold it
//                         Marshal      the sealed archive                                               he is at the door, or three of his company are
//
// Ilsa, the Halcyon's list and the trooper's own road have come back since before this file (game/friend-opens.js, the-list.js, the-word.js).
//
// A ROW, by mission id (`throne` is the one that is no mission):
//   choice   whose answer it goes by (the stories' CHOICES) · hero: the story it is asked in. No hero: another story's, so only if
//            the host has finished that one
//   i        the objective it comes in · from: how far through it (0..1)
//   ways     by the answer: { play, …the numbers that play takes }: game/returns/, one file to a play
//   Lines are [who, says] (looks of their own: data/named-looks.js and data/saber-cast.js). `call` as it begins, the others as each play says.
import { MARSHAL, BROTHER } from './allies.js';

const HERO = 'YOU', VAEL = 'MASTER VAEL', OSSIK = 'OSSIK VANE', BRAKKA = 'BRAKKA', VORN = 'CAPTAIN VORN', CAPT = 'THE CAPTAIN', VANT = 'SGT. VANT', VEX = 'DARTH VEXIS';
const ARMORER = 'THE ARMORER', KAEL = 'KAEL VARR', MAG = 'THE IRON MAGISTRATE', MARS = 'THE MARSHAL', FLINT = 'FLINT';

/* ---------- the Jedi: THE LEDGER. fourteen children out of the pens, and fourteen more from under the throne ---------- */
// (Pell, Joss, Tavi and Ilsa have moments of their own, and are not in these lines)
const PENS = ['WEN ORRO', 'TAM ORRO', 'ISKA DREL', 'BO', 'NIMA SAAR', 'COLL', 'ESHE VANTO', 'RIK', 'LIO MARRE', 'DANN', 'SUVI', 'OTTO KEL', 'MARA IX', 'HOB'];
const STANDS = ['ARLO TESH', 'KIT', 'JUNE SABLE', 'PERRIN', 'OONA', 'FEN DARO', 'MIRI', 'TOBIN VOSS', 'LARK', 'ZEB', 'NELLI ROON', 'IVO', 'SASHA QUEL', 'DOVE'];
const child = { saved: { ink: '#fff1c8', bar: '#ffd27a' }, number: { ink: '#9aa4b4', bar: '#5a6270' } };
const LEDGER = (names, first, saved, burned) => ({ hero: 'jedi', choice: 'ledger', from: 0.04, ways: {
  saved: { play: 'names', names, look: child, known: true, far: 26, ...saved },
  // near: m a child tells you their name from · first: the number the first of them was given
  burned: { play: 'names', names, look: child, known: false, far: 26, near: 3.4, first, ...burned },
} });

/* ---------- somebody the hero spared, brought in cuffs to undo a thing they know (game/returns/cuffs.js) ----------
   who, by: the one in cuffs, and whoever has hold of them · path: the way they walk in, to where they stop · gap: m the other is
   behind · pace: m/s · con: which of the objective's consoles is theirs · secs: s they need at it · keep: m a foe has to be
   from it for them to work · look: the colour in their hands while they do */

export const RETURNS = {
  pens: { i: 2, ...LEDGER(PENS, 3,
    { call: [[VAEL, 'The Ledger is open in my hands. Look at them, Knight. Every one of them has a name.']],
      said: [[HERO, 'Fourteen names. Fourteen children.'], [VAEL, 'Then that page is finished.']] },
    { call: [[HERO, 'They only know their numbers.'], [VAEL, 'We burned the names. So walk with them, and ask.']],
      said: [[VAEL, 'That was all of them. I will write them down again tonight.'], [HERO, 'No. Not in one book.']],
      some: [[HERO, 'Not all of them told me.'], [VAEL, 'They will. It is a long flight.']] }) },
  chains: { i: 1, ...LEDGER(STANDS, 31,
    { said: [[HERO, 'I read every one of them on the way here.'], [VAEL, 'So did I. Every night for twenty years.']] },
    { call: [[HERO, 'Numbers again.'], [VAEL, 'Then ask again.']],
      said: [[VAEL, 'All of them. You did not need the book.']],
      some: [[HERO, 'I did not hear them all.'], [VAEL, 'They heard you ask.']] }) },

  /* ---------- the Mandalorian ---------- */
  'iron-road': { hero: 'mando', i: 0, choice: 'ossik', ways: {
    // at: where he puts down · near: how close you have to be to that for him to come · heal: hp he patches in you, and within what
    // of his ramp · gun: what the dropship's own does to them while he is there
    trusted: { play: 'lift', at: [17.5, 7.5], near: 22, stay: 10, look: { hull: 0x7a6a50, dark: 0x3a3630, stripe: 0xd98a3a, door: 0xffc27a }, who: OSSIK, heal: 60, r: 6,
      gun: { every: 0.16, dmg: 7, r: 30 },
      call: [[OSSIK, 'I see you! I see all of you! Hold on, I\'m coming down!'], [BRAKKA, 'He is landing in THAT?']],
      said: [[OSSIK, 'You went back for Nell. Get over here and hold still.']] },
    // line: where he flies from, and to · few: how many of them have to be under it (from `late` through the objective, one will do) · walk: the bombs along it, m apart · dmg, r: what each does
    marked: { play: 'pass', line: [[18, 60], [4, -70]], over: [6, 0], few: 3, late: 0.5, high: 12, spd: 30, near: 24, bombs: 7, walk: 3.4, dmg: 90, r: 4.2, look: { hull: 0x7a6a50, dark: 0x3a3630, mark: 0xd8261c },
      call: [[OSSIK, 'It\'s Ossik. I know I\'m on your list. Keep your heads down.']],
      said: [[OSSIK, 'They hit me. She\'ll fly. Take that off what I owe.'], [BRAKKA, 'He still owes.']] },
  } },
  // the Iron Guard, all through the fight for the room (data/campaign-mando.js `exegol`: waves, not a mission). hurt: what a hit on
  // them is worth · hp: the share of their own they have left
  throne: { hero: 'mando', choice: 'smiths', ways: {
    freed: { play: 'guard', chalk: true, hurt: 1.25,
      call: [[BRAKKA, 'Look at their plates. Chalk! Our smiths marked them before they left.'], [HERO, 'Where it is thin.'], [BRAKKA, 'Hit the crosses!']] },
    buried: { play: 'guard', raw: { color: 0x8c8781, cloth: 0x5a5550 }, hp: 0.8,
      call: [[BRAKKA, 'That armour is straight out of the mould. No edges, no paint.'], [HERO, 'There is nobody left to finish it.']] },
  } },

  /* ---------- the ARC trooper ---------- */
  warcamp: { hero: 'trooper', i: 1, choice: 'vorn', ways: {
    // at: his panel inside the gate · guns: up on the two gate towers · burst: s they fire for, rest: s between ("every twelve seconds")
    took: { play: 'guns', from: 0.12, who: VORN, at: [-3.7, -8.2, 2.2], guns: [[-6.4, 5.0, -10], [6.4, 5.0, -10]], burst: 4.5, rest: 7.5, every: 0.11, dmg: 8, r: 30,
      call: [[VORN, 'You took my cuffs off. Then give me the gate panel.'], [VANT, 'Captain, the gate guns are turning round!'], [VORN, 'They cycle every twelve seconds. I told you.']],
      said: [[VORN, 'I built that gate for him.'], [HERO, 'Now it is ours.']] },
    // foe: what he fights as (game/mission.js spawnInquisitor) · by: m from the gate, on the side they come from
    left: { play: 'foe', from: 0.36, at: [15, -5], foe: { foe: 'officer', name: 'VORN, BURNED', kicker: 'YOU LEFT HIM IN THE FIRE', line: 'The roof came down on me too. I walked.', hp: 2.4, dmg: 1.05, scale: 1.1, tint: 0x8a1a1a },
      call: [[VORN, 'You took the list out of my hand. Remember?']],
      said: [[VANT, 'That was Vorn.'], [HERO, 'I know who it was.']] },
  } },

  /* ---------- Act IV: the endings the host's stories came to ---------- */
  'gate-vault': { i: 0, choice: 'vexis', ways: {
    vael: { play: 'cuffs', patient: true, who: VEX, by: VAEL, con: 1, path: [[1.5, 13], [1.5, -14], [0.6, -23], [0.6, -28.6]], gap: 1.7, pace: 3.4, secs: 9, keep: 4.5, look: 0xb46bff,
      call: [[VAEL, 'Hold your fire! He is with me.'], [VEX, 'The one on the throne\'s step is mine, Oren. I listened to it for years.']],
      work: [[VEX, 'Be silent. I am not yours any more.']],
      said: [[VAEL, 'It stopped.'], [VEX, 'It never answered me before.']] },
    // what is left of him, on the step in front of his own throne. near: m you have to come to it
    ended: { play: 'echo', con: 1, at: [0, -27.4], near: 13, foe: { foe: 'acolyte', name: 'AN ECHO OF VEXIS', kicker: 'WHAT THE STONE KEPT', line: 'You ended me here. I never left.', hp: 1.7, dmg: 0.9, scale: 1.2, tint: 0xb46bff, form: null },
      call: [[VEX, 'You know this step. You killed me on it.'], [HERO, 'You are not him.']],
      said: [[HERO, 'Now it is over.']] },
  } },
  'gate-yard': { i: 1, choice: 'magistrate', ways: {
    judged: { play: 'cuffs', patient: true, who: MAG, by: KAEL, con: 2, path: [[8, -14], [12, -6], [15, 6], [12.5, 14], [10.6, 17.6]], gap: 1.8, pace: 3.4, secs: 8, keep: 4.5, look: 0xffa040,
      call: [[KAEL, 'Clear a way! The prisoner walks with me.'], [MAG, 'I sold them the beskar. I know how the moulds open.']],
      work: [[KAEL, 'Every clan is watching you do this.'], [MAG, 'Good. Let them.']],
      said: [[MAG, 'That one was cut to my own measure.'], [KAEL, 'Walk.']] },
    ended: { play: 'post', con: 2, at: [10, 19], as: ['blaster', 'grunt', 'blaster', 'grunt'], name: 'THE LAST OF THE IRON GUARD',
      call: [[ARMORER, 'The ones by the dock line are not the Choir. That is Iron Guard. He fell, and they sold themselves with the beskar.']],
      said: [[ARMORER, 'That was the last of his guard. The mould they kept is yours.']] },
  } },
  'gate-order': { i: 0, choice: 'marshal', from: 0, ways: {
    // men: squadmates from here to the end of the mission (allies/company.js) · at: where each is waiting
    home: { play: 'mates', men: [{ name: MARS, role: 'heavy', scale: 1.12, ...BROTHER, cloth: 0xc9a040, own: true }], at: [[2.6, 9.6]],
      call: [[MARS, 'You left the door for me. That is kind.'], [CAPT, 'How is the head?'], [MARS, 'Quiet. First time in eight years. Stack up, brother.']] },
    ended: { play: 'mates', men: [{ name: FLINT, role: 'rifle', ...MARSHAL, model: 'clone', color: 0x2c2e34, eye: 0x5ab8ff }, { name: 'CASS', role: 'rifle', model: 'clone', color: 0x2c2e34, eye: 0x5ab8ff, cloth: 0xc9a040, variant: 2 }], at: [[2.6, 9.6], [-2.8, 9.2]],
      call: [[FLINT, 'Easy! We were his company. When he fell, it stopped. All at once, for all of us.'], [CAPT, 'And you came here?'], [FLINT, 'We want to know who was talking.']] },
  } },
};
RETURNS['chains-alone'] = RETURNS.chains;

// wait: how long one that is `patient` lets somebody else finish talking first, in s · tell: s between two words to the other screen of it
export const RETURN = { wait: 16, tell: 0.8 };

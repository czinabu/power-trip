// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHERE A BOUNTY HUNT CAN GO, by open zone (data/bounties.js has the hunts, game/bounty-deal.js picks from these). Each at is
// [x, z]; whoever or whatever it is stands on the nearest open ground.
//   board   the board by the gate, and which way it faces
//   clues   ask: somebody who saw them (who, look) · search: a few things to turn over, one with the clue (what, verb, shape)
//   hides   where they stand about in a crowd (who: what the crowd is). An escape runs from one toward another
// Add a place: a row. A trail never goes twice to one district in a row.

const robe = (robe, tunic, skin, hair, parts = {}) => ({ parts: { robe: 'outer', hair: 'short', ...parts }, palette: { skin, hair, robe, tabard: robe, tunic } });
const kast = (tunic, skin, hair, parts = {}) => robe(0x4a5040, tunic, skin, hair, { robe: 'none', ...parts });

export const HUNT_SPOTS = {
  jedha: {
    board: { at: [-10, 87], face: 1.5 },
    clues: [
      { kind: 'ask', at: [-21, 82], who: 'A CARAVAN DRIVER', look: robe(0x6a5236, 0xb8a078, 0x8a5536, 0x120c08, { beard: 'full' }) },
      { kind: 'ask', at: [21, -19], who: 'A WATER SELLER', look: robe(0x3f6a74, 0xd8c8a8, 0xc58c64, 0x2a1a10, { hair: 'long' }) },
      { kind: 'search', at: [-19, 21], what: 'THE HANDCARTS', verb: 'LOOK UNDER THE SHEET', shape: 'crate' },
      { kind: 'ask', at: [-66, -16.5], who: 'A CLOTH SELLER', look: robe(0x7a2f4a, 0xe0b070, 0xe0ac86, 0x3a2414, { hair: 'topknot' }) },
      { kind: 'search', at: [-101, 1], what: 'THE BACK OF THE MARKET', verb: 'OPEN IT', shape: 'basket' },
      { kind: 'ask', at: [-71, 87], who: 'SOMEBODY STILL LIVING HERE', look: robe(0x4a4a52, 0x8a8a90, 0xf1c9a5, 0xd8d4cc, { head: 'hood' }) },
      { kind: 'search', at: [54, 74], what: 'THE CAMP BY THE WATER STAIR', verb: 'TURN IT OVER', shape: 'crate' },
      { kind: 'ask', at: [19, -47], who: 'A PILGRIM ON THE STEPS', look: robe(0x8c7656, 0xe6e2d8, 0x5a3826, 0x140e0a) },
      { kind: 'search', at: [-63, -77], what: 'THE EMPTY DIG CAMP', verb: 'OPEN IT', shape: 'crate' },
      { kind: 'ask', at: [71, -73], who: 'THE SHRINE KEEPER', look: robe(0x5d6a4a, 0xd2c4a2, 0xa86b45, 0x85817c, { hair: 'bald', beard: 'full' }) },
    ],
    hides: [
      { at: [54, 92], who: 'WAITING FOR WATER' }, { at: [-94, 86], who: 'LIVING IN THE EMPTY STREETS' }, { at: [84, -66], who: 'AT THE SHRINES' },
      { at: [-15, -50], who: 'ON THE TEMPLE STEPS' }, { at: [-88, -28], who: 'BEHIND THE STALLS' }, { at: [17, 22], who: 'IN THE SQUARE' },
    ],
  },
  ruins: {
    board: { at: [-10, 87], face: 1.5 },
    clues: [
      { kind: 'ask', at: [-21, 86], who: 'KAST\'S COOK', look: kast(0x8a8c7a, 0xc58c64, 0x2a1a10, { beard: 'full' }) },
      { kind: 'search', at: [20, -19], what: 'THE DROPPED PACKS', verb: 'OPEN THE PACK', shape: 'pack' },
      { kind: 'ask', at: [-72, -5], who: 'A CHORISTER WHO STOPPED SINGING', look: robe(0x2a2230, 0x4a3a52, 0xe2bea0, 0x6a4a2c, { hair: 'bald' }) },
      { kind: 'search', at: [-101, 1], what: 'THE CHOIR\'S CELLS', verb: 'TURN IT OVER', shape: 'crate' },
      { kind: 'ask', at: [-59, 78], who: 'A GRAVE DIGGER', look: robe(0x4a3a2a, 0x8c7656, 0x8a5536, 0x85817c, { beard: 'full' }) },
      { kind: 'search', at: [54, 74], what: 'THE CAMP BY THE BLACK WATER', verb: 'OPEN IT', shape: 'pack' },
      { kind: 'ask', at: [19, -47], who: 'SOMEBODY DRAWING THE TOMB', look: robe(0x6a6458, 0xd8d0c0, 0xf1c9a5, 0x6a2c16, { hair: 'long' }) },
      { kind: 'search', at: [-63, -77], what: 'THE EMPTY DIG CAMP', verb: 'OPEN IT', shape: 'crate' },
      { kind: 'ask', at: [71, -73], who: 'A MASK CARVER', look: robe(0x5a3a6a, 0xb8a888, 0xa86b45, 0x140e0a, { hair: 'topknot' }) },
    ],
    hides: [
      { at: [54, 92], who: 'SALVAGERS BY THE WATER' }, { at: [-86, 92], who: 'DIGGERS IN THE BARROWS' }, { at: [84, -66], who: 'MOURNERS AT THE MASKS' },
      { at: [-15, -50], who: 'SKETCHING THE TOMB' }, { at: [-84, 8], who: 'IN THE CLOISTER COURT' }, { at: [17, 22], who: 'TRADERS IN THE PLAZA' },
    ],
  },
};

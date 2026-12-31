// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SIX: who you play in CROSSED OUT, the story from the Sith side. A child the Jedi left behind, on the Jedi's own body. A level
// says so with `as: 'six'` (game/tavi-trial.js dressAs), and this is what they look like at each age. Nobody ever says he or she
// of Six: it is yours to decide.
//   scale   the whole body's size against a grown hero's · look: as in the customizer (player/model/appearance.js)

export const SIX = {
  twelve: {
    scale: 0.78,
    look: { jedi: { wear: 0.35, parts: { hair: 'short', robe: 'none', waist: 'panels' }, build: { child: true, head: 1.04, bulk: 0.86, shoulders: 0.86 },
      palette: { skin: 0xb98560, hair: 0x2a1c14, eyes: 0x4a5a4a, tunic: 0xa39a86, tabard: 0x5c5f58, trim: 0x4a4238, leather: 0x3a2c20, boot: 0x2c221a } } },
  },
  /* GROWN, eight years on: Vexis's student for all of them. Close to the Jedi they would have been, in black gone brown at the hems, no
     hood and nothing that shines but the blade. Six's wardrobe starts from this (data/customize-six.js): change both */
  grown: {
    scale: 1,
    look: { jedi: { wear: 0.55, saber: 0xff2a3c, parts: { hair: 'short', robe: 'none', waist: 'panels' }, build: {},
      palette: { skin: 0xb98560, hair: 0x1e1410, eyes: 0x4a5a4a, tunic: 0x2b2729, tabard: 0x171518, trim: 0x5a1a1c, leather: 0x241a16, boot: 0x15110f } } },
  },
};

/* WHAT A POWER COSTS SIX (player/jedi/blood.js): with too little of the Force, the rest is paid in health */
export const BLOOD = {
  per: 0.005,    // of max health for each point of Force that is missing (a Push from nothing: a tenth)
  floor: 0.25,   // it never takes them under this share of their health: the power just doesn't come
  rage: 0.35,    // how much harder powers hit at that floor…
  from: 0.9,     // …growing from this share of health down
};

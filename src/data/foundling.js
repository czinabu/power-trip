// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FOUNDLING'S CLOTHES. They are Mandalorians in the making, and must never be taken for a youngling of the temple: no
// tunic, tabard, sash of robes or hood. A flight suit cut down to size, boots, gloves and a belt of pouches, with what plate
// the clan could spare: a painted breastplate and shoulders, and a helmet for those who have earned one. Edit freely.
//
// FOUNDLINGS: the hero-model figures (data/temple-folk.js: the covert, and the forge at the story's end), each either
//   bare      helmet off: `jedi` is only the head (skin, hair, the child's build), `mando` the suit and the plate
//   or not    the helmet on: `mando` alone, build.small (a child's big head and narrow shoulders: player/model/index.js)
// OFF: the pieces no child wears · SOFT: plates the suit has no cloth under, so they are made of something else: quilting at
// the thighs, knees and waist, leather to the knee over the boots (player/model/index.js look.mando.off, .soft).
// The people a mission walks out (enemies/civilian.js CIV_LOOKS foundling) are dressed the same way from the crowd's outfits.

export const OFF = ['cuisseridge', 'holster', 'holsterlip', 'drop', 'tie', 'bando', 'charge', 'heart', 'screen', 'key', 'read', 'nozzle', 'tube', 'tube-', 'fine5film', 'fine17film', 'fine18'];
export const SOFT = { cuisse: 'suit', cop: 'suit', belly: 'suit', kidney: 'suit', lumbar: 'suit', greave: 'strap' };
const KID = { bulk: 0.9, shoulders: 0.9 };
const plate = (o = {}) => ({ helmet: 'clean', cape: 'none', jetpack: 'none', arms: 'pauldrons', ...o });

const bare = (skin, hair, style, palette, parts) => ({ bare: true,
  jedi: { parts: { hair: style }, palette: { skin, hair }, build: { child: true, head: 1.2, ...KID } },
  mando: { parts: plate(parts), palette, build: KID, off: OFF, soft: SOFT, seams: false } });
const helm = (palette, parts) => ({ mando: { parts: plate(parts), palette, build: { ...KID, small: true }, off: OFF, soft: SOFT, seams: false } });

export const FOUNDLINGS = [
  bare(0xe0ac86, 0x6a4a2c, 'short', { beskar: 0x3e5f8a, beskar2: 0x7c8894, suit: 0x2b3340, accent: 0xc9a24a, strap: 0x4d3623 }),
  helm({ beskar: 0x8a2a26, beskar2: 0x9aa7b5, suit: 0x33302e, accent: 0xd8dde2, strap: 0x3a2a1e }),
  bare(0x8a5536, 0x140e0a, 'coils', { beskar: 0x5f6e45, beskar2: 0x7e4428, suit: 0x353a30, accent: 0xb84327, strap: 0x4d3623 }, { arms: 'bare' }),
  helm({ beskar: 0x9aa7b5, beskar2: 0x2e5a6a, suit: 0x2e343d, accent: 0xb84327, strap: 0x4d3623 }, { arms: 'bare' }),
];

// ROOK (data/cast.js), before there is any plate of his own: the suit, the leather and the clan's sash. He wants a helmet
export const ROOK_LOOK = {
  jedi: { parts: { hair: 'short' }, palette: { skin: 0xa86b45, hair: 0x3a2414 }, build: { child: true, head: 1.2, bulk: 0.88, shoulders: 0.88 } },
  mando: { parts: plate({ arms: 'bare', chest: 'sash' }), palette: { beskar: 0x7c8894, beskar2: 0x4a4f58, suit: 0x3a4650, cloth: 0xa8502a, accent: 0xc9a24a, strap: 0x5a3e2a },
           build: { bulk: 0.88, shoulders: 0.88 }, seams: false,
           off: [...OFF, 'lip', 'panel', 'spine', 'gplate', 'knuckle', 'stud', 'fine0film', 'fine1film', 'fine14film', 'fine15film'],
           soft: { ...SOFT, pec: 'suit', back: 'suit', gauntlet: 'strap' } },
};

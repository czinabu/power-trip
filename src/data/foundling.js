// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FOUNDLING'S CLOTHES. They are Mandalorians in the making, and must never be taken for a youngling of the temple: no
// tunic, tabard, sash of robes or hood. Nor for a grown warrior: NO CHILD WEARS A CHEST PIECE OR SHOULDER ARMOUR. A plain
// flight suit cut down to size, boots, gloves and a belt of pouches, and at most a helmet or a gauntlet handed down. Edit freely.
//
// GAUNTLETS: the one piece of plate a look can `wear` besides the helmet, by side: without it that forearm is in leather.
// NEVER is every other piece of the clan's outfit (hero-mando.glb): left off, over a plain suit (player/model/index.js
// look.mando.off, .soft, .plain). wearing(...pieces) gives both lists.
//
// FOUNDLINGS: the hero-model figures (data/temple-folk.js: the covert, and the forge at the story's end), each either
//   bare      helmet off: `jedi` is only the head (skin, hair, the child's build), `mando` the suit and the plate
//   or not    the helmet on: `mando` alone, build.small (a child's big head and narrow shoulders: player/model/index.js)
// The people a mission walks out (enemies/civilian.js CIV_LOOKS foundling) wear the same pieces from the crowd's outfit.
// RIN (data/apprentices.js) comes by it all a piece at a time, a stage at a time: RIN_LOOKS.

const NEVER = [
  'pec', 'lip', 'stud', 'back', 'spine', 'panel', 'heart', 'belly', 'kidney', 'lumbar', 'bell', 'bellrim', 'bellkeel', 'pad', 'shoulder',   // the chest, the back and the shoulders
  'cuisse', 'cuisseridge', 'cop', 'holster', 'holsterlip', 'drop', 'tie', 'bando', 'charge',   // the legs
  'screen', 'key', 'read', 'nozzle', 'tube', 'tube-', 'armbuckle',   // the vambraces' gadgets
  'body', 'fine0film', 'fine1film', 'fine2film', 'fine3film', 'fine5film', 'fine6film', 'fine10film', 'fine11film', 'fine12', 'fine13', 'fine14film', 'fine15film', 'fine16film', 'fine17film', 'fine18', 'fine21', 'fine22', 'fine23film',   // the suit moulded to the plate, and the fine work on it all
];
const GAUNTLETS = { gauntletL: ['gplateL', 'knuckleL'], gauntletR: ['gplateR', 'knuckleR'] };
export function wearing(...pieces){
  const off = [...NEVER], soft = { greave: 'strap' };   // (leather to the knee, over the boots)
  for (const [id, with_] of Object.entries(GAUNTLETS)) if (!pieces.includes(id)){ off.push(...with_); soft[id] = 'strap'; }
  return { off, soft };
}
const KID = { bulk: 0.9, shoulders: 0.9 };
const suited = (palette, pieces, build, parts = {}) => { const { off, soft } = wearing(...pieces);
  return { parts: { helmet: 'clean', cape: 'none', jetpack: 'none', arms: 'bare', ...parts }, palette, build, off, soft, plain: true, seams: false }; };
const face = (skin, hair, style, build = KID) => ({ parts: { hair: style }, palette: { skin, hair }, build: { child: true, head: 1.2, ...build } });

const bare = (skin, hair, style, palette, pieces) => ({ bare: true, jedi: face(skin, hair, style), mando: suited(palette, pieces, KID) });
const helm = (palette, pieces) => ({ mando: suited(palette, pieces, { ...KID, small: true }) });

export const FOUNDLINGS = [
  bare(0xe0ac86, 0x6a4a2c, 'short', { beskar: 0x3e5f8a, beskar2: 0x7c8894, suit: 0x2b3340, accent: 0xc9a24a, strap: 0x4d3623 }, ['gauntletL']),
  helm({ beskar: 0x8a2a26, beskar2: 0x9aa7b5, suit: 0x33302e, accent: 0xd8dde2, strap: 0x3a2a1e }, []),
  bare(0x8a5536, 0x140e0a, 'coils', { beskar: 0x5f6e45, beskar2: 0x7e4428, suit: 0x353a30, accent: 0xb84327, strap: 0x4d3623 }, []),
  helm({ beskar: 0x9aa7b5, beskar2: 0x2e5a6a, suit: 0x2e343d, accent: 0xb84327, strap: 0x4d3623 }, ['gauntletL']),
];

// ROOK (data/cast.js), before there is any plate of his own: the suit, the leather and the clan's sash. He wants a helmet
const LITTLE = { bulk: 0.88, shoulders: 0.88 };
export const ROOK_LOOK = {
  jedi: face(0xa86b45, 0x3a2414, 'short', LITTLE),
  mando: suited({ beskar: 0x7c8894, beskar2: 0x4a4f58, suit: 0x3a4650, cloth: 0xa8502a, accent: 0xc9a24a, strap: 0x5a3e2a }, [], LITTLE, { chest: 'sash' }),
};

// RIN, by stage (data/apprentices.js mando.stages): the plain suit, then the gauntlets, then a real helmet, and a chest piece
// and shoulders only once they are a warrior of the clan. (The jetpack is there from the start: they keep up with you on it)
const RIN = (beskar) => ({ beskar, beskar2: 0x4a4f58, cloth: 0x2e5a6a, suit: 0x2e343d, strap: 0x4d3623 });
const PACK = { jetpack: 'standard' };
const rinFace = face(0xc58c64, 0x140e0a, 'short', { ...KID, head: 1.12 });
export const RIN_LOOKS = [
  { bare: true, jedi: rinFace, mando: suited(RIN(0x8a8f96), [], KID, PACK) },
  { bare: true, jedi: rinFace, mando: suited(RIN(0x7c8a96), ['gauntletL', 'gauntletR'], KID, PACK) },
  { mando: suited(RIN(0x6a8aa0), ['gauntletL', 'gauntletR'], { bulk: 0.95, shoulders: 0.95 }, PACK) },
  { mando: { parts: { helmet: 'clean', cape: 'none' }, palette: { beskar: 0x9aa4b0, beskar2: 0x4a4f58, cloth: 0x2e5a6a } } },
];

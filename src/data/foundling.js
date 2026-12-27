// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FOUNDLING'S CLOTHES. They are Mandalorians in the making, and must never be taken for a youngling of the temple: no
// tunic, tabard, sash of robes or hood. Nor for a grown warrior: no child has a full set of armour. A flight suit cut down to
// size, boots, gloves and a belt of pouches, with the one or two pieces of plate the clan could spare them. Edit freely.
//
// PLATE: the pieces there are, by the names a look `wears` them by. Every other is left off, or, where the suit has no cloth
// under it, made of quilting or leather (player/model/index.js look.mando.off, .soft). wearing(...pieces) gives both lists.
//
// FOUNDLINGS: the hero-model figures (data/temple-folk.js: the covert, and the forge at the story's end), each either
//   bare      helmet off: `jedi` is only the head (skin, hair, the child's build), `mando` the suit and the plate
//   or not    the helmet on: `mando` alone, build.small (a child's big head and narrow shoulders: player/model/index.js)
// The people a mission walks out (enemies/civilian.js CIV_LOOKS foundling) wear the same pieces from the crowd's outfit.
// RIN (data/apprentices.js) comes by it all a piece at a time, a stage at a time: RIN_LOOKS.

const NEVER = ['cuisseridge', 'holster', 'holsterlip', 'drop', 'tie', 'bando', 'charge', 'heart', 'screen', 'key', 'read', 'nozzle', 'tube', 'tube-', 'fine5film', 'fine17film', 'fine18'];
const ALWAYS = { cuisse: 'suit', cop: 'suit', belly: 'suit', kidney: 'suit', lumbar: 'suit', greave: 'strap' };
export const PLATE = {
  chest:     { off: ['lip', 'fine0film', 'fine1film', 'stud'], soft: { pec: 'suit' } },
  back:      { off: ['spine', 'panel'], soft: { back: 'suit' } },
  gauntletL: { off: ['gplateL', 'knuckleL'], soft: { gauntletL: 'strap' } },
  gauntletR: { off: ['gplateR', 'knuckleR'], soft: { gauntletR: 'strap' } },
  shoulderL: { off: ['bellL', 'bellrimL'], soft: {} },
  shoulderR: { off: ['bellR', 'bellrimR', 'bellkeelR'], soft: {} },
};
export function wearing(...pieces){
  const off = [...NEVER, 'fine6film', 'fine14film', 'fine15film', 'fine16film'], soft = { ...ALWAYS };
  for (const [id, P] of Object.entries(PLATE)) if (!pieces.includes(id)){ off.push(...P.off); Object.assign(soft, P.soft); }
  // (a shoulder with no plate has the leather pad)
  return { off, soft, arms: pieces.some(p => p.startsWith('shoulder')) ? 'pauldrons' : 'bare' };
}
const KID = { bulk: 0.9, shoulders: 0.9 };
const suited = (palette, pieces, build, parts = {}) => { const { off, soft, arms } = wearing(...pieces);
  return { parts: { helmet: 'clean', cape: 'none', jetpack: 'none', arms, ...parts }, palette, build, off, soft, seams: false }; };
const face = (skin, hair, style, build = KID) => ({ parts: { hair: style }, palette: { skin, hair }, build: { child: true, head: 1.2, ...build } });

const bare = (skin, hair, style, palette, pieces) => ({ bare: true, jedi: face(skin, hair, style), mando: suited(palette, pieces, KID) });
const helm = (palette, pieces) => ({ mando: suited(palette, pieces, { ...KID, small: true }) });

export const FOUNDLINGS = [
  bare(0xe0ac86, 0x6a4a2c, 'short', { beskar: 0x3e5f8a, beskar2: 0x7c8894, suit: 0x2b3340, accent: 0xc9a24a, strap: 0x4d3623 }, ['shoulderL']),
  helm({ beskar: 0x8a2a26, beskar2: 0x9aa7b5, suit: 0x33302e, accent: 0xd8dde2, strap: 0x3a2a1e }, []),
  bare(0x8a5536, 0x140e0a, 'coils', { beskar: 0x5f6e45, beskar2: 0x7e4428, suit: 0x353a30, accent: 0xb84327, strap: 0x4d3623 }, ['chest']),
  helm({ beskar: 0x9aa7b5, beskar2: 0x2e5a6a, suit: 0x2e343d, accent: 0xb84327, strap: 0x4d3623 }, ['gauntletL']),
];

// ROOK (data/cast.js), before there is any plate of his own: the suit, the leather and the clan's sash. He wants a helmet
const LITTLE = { bulk: 0.88, shoulders: 0.88 };
export const ROOK_LOOK = {
  jedi: face(0xa86b45, 0x3a2414, 'short', LITTLE),
  mando: suited({ beskar: 0x7c8894, beskar2: 0x4a4f58, suit: 0x3a4650, cloth: 0xa8502a, accent: 0xc9a24a, strap: 0x5a3e2a }, [], LITTLE, { chest: 'sash' }),
};

// RIN, by stage (data/apprentices.js mando.stages): one shoulder, then the gauntlets, then a real helmet, and the whole set
// only once they are a warrior of the clan. (The jetpack is there from the start: they keep up with you on it)
const RIN = (beskar) => ({ beskar, beskar2: 0x4a4f58, cloth: 0x2e5a6a, suit: 0x2e343d, strap: 0x4d3623 });
const PACK = { jetpack: 'standard' };
const rinFace = face(0xc58c64, 0x140e0a, 'short', { ...KID, head: 1.12 });
export const RIN_LOOKS = [
  { bare: true, jedi: rinFace, mando: suited(RIN(0x8a8f96), ['shoulderL'], KID, PACK) },
  { bare: true, jedi: rinFace, mando: suited(RIN(0x7c8a96), ['shoulderL', 'gauntletL', 'gauntletR'], KID, PACK) },
  { mando: suited(RIN(0x6a8aa0), ['shoulderL', 'shoulderR', 'gauntletL', 'gauntletR'], { bulk: 0.95, shoulders: 0.95 }, PACK) },
  { mando: { parts: { helmet: 'clean', cape: 'none' }, palette: { beskar: 0x9aa4b0, beskar2: 0x4a4f58, cloth: 0x2e5a6a } } },
];

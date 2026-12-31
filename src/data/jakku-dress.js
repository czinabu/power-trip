// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT PEOPLE WEAR ON JAKKU: the ones with something to say (data/zone-jakku.js FOLK), as figures for game/cast.js castFigure. Pale cloth against the
// sun, wrapped twice, and something from a ship on every one of them.
const plain = (hair, robe, tabard, tunic, skin, tone, o = {}) => ({ kind: 'hero', as: 'jedi', look: { jedi: { parts: { hair, robe: o.coat ? 'outer' : 'none', ...(o.beard ? { beard: o.beard } : {}) }, palette: { skin, hair: tone, robe, tabard, tunic }, build: { bulk: o.bulk || 0.92, shoulders: o.bulk || 0.94 } } }, scale: o.scale || 0.95 });
export const DRESS = {
  helm: plain('swept', 0x5a6472, 0x9a4638, 0xc8c0ac, 0xb8866a, 0xc8c4bc, { coat: true, scale: 0.96 }), mover: plain('long', 0xd8c49c, 0x3c8c94, 0xeadcc0, 0x7a4e34, 0x2c201a, { coat: true, scale: 0.94 }),
  climber: plain('topknot', 0xb8a07c, 0xe0a848, 0xd8ccb0, 0xc89470, 0x3a2418, { scale: 0.82, bulk: 0.8 }), clone: plain('buzz', 0xb4b0a4, 0x9a4638, 0x8c8a84, 0xb07850, 0xa8a49c, { coat: true, bulk: 1.04, scale: 1 }),
  counter: plain('bald', 0x8a7a64, 0x6a5c4c, 0xb8a888, 0xe0bc9e, 0xd8d4cc, { bulk: 0.84, scale: 0.92, beard: 'goatee' }), hermit: plain('waves', 0xe4d8bc, 0xc8b890, 0xf0e6d0, 0x5c3c28, 0xe0dcd4, { coat: true, scale: 0.94, beard: 'goatee' }),
  trader: plain('coils', 0x7a5a48, 0xb8503c, 0xd8c49c, 0x4a2e20, 0x120c08, { bulk: 1.12, scale: 0.94 }), pilgrim: plain('short', 0xc8b490, 0x8a7458, 0xeadcc0, 0xd8b090, 0x7a5a3c, { coat: true, scale: 0.97 }),
};

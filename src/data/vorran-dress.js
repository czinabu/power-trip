// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT PEOPLE WEAR ON VORRAN: the ones with something to say (data/zone-vorran.js FOLK), as figures for game/cast.js castFigure. Work coats
// with the colour washed out of them, and one bright thing each, so that a crane driver can tell who is standing where.
const plain = (hair, robe, tabard, tunic, skin, tone, o = {}) => ({ kind: 'hero', as: 'jedi', look: { jedi: { parts: { hair, robe: o.coat ? 'outer' : 'none', ...(o.beard ? { beard: o.beard } : {}) }, palette: { skin, hair: tone, robe, tabard, tunic }, build: { bulk: o.bulk || 0.92, shoulders: o.bulk || 0.94 } } }, scale: o.scale || 0.95 });
export const DRESS = {
  tally: plain('short', 0x5c6c74, 0xe0a030, 0x9a9488, 0xe0bc9e, 0xd8d4cc, { coat: true, scale: 0.93, beard: 'goatee' }), rider: plain('waves', 0x6a5a48, 0xd8562c, 0x7c8488, 0x7a4e34, 0x1c1410, { scale: 0.88, bulk: 0.84 }),
  brack: plain('long', 0x7a4a30, 0xe0a030, 0x5a5e60, 0x9a6a4a, 0xb8b4ac, { coat: true, bulk: 1.08, scale: 1 }), cutter: plain('buzz', 0x4a4038, 0x9a3a2c, 0x6a665c, 0x5c3c28, 0x8c8478, { coat: true, bulk: 1.1, scale: 0.98 }),
  cook: plain('topknot', 0xc8bca4, 0xb0502c, 0xd8d0bc, 0xc89a78, 0x4a3020, { bulk: 1.14, scale: 0.94 }), rivet: plain('coils', 0x566068, 0xe0a030, 0x84745c, 0x4a2e20, 0x120c08, { bulk: 1.02 }),
  driver: plain('swept', 0x46586a, 0x2c7c84, 0x8c9094, 0xd8b090, 0x8c5a34, { coat: true, scale: 0.92 }), block: plain('bald', 0x70706c, 0xb8b4a8, 0x888478, 0xcaa284, 0x8c8478, { bulk: 0.86, beard: 'goatee' }),
};

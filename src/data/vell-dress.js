// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT PEOPLE WEAR ON VELL: the ones with something to say (data/zone-vell.js FOLK), as figures for game/cast.js castFigure. Oilskins over wool, on
// everybody who works outdoors; the Empire's one weather man has a uniform and no rank worth the name.
const plain = (hair, robe, tabard, tunic, skin, tone, o = {}) => ({ kind: 'hero', as: 'jedi', look: { jedi: { parts: { hair, robe: o.coat ? 'outer' : 'none', ...(o.beard ? { beard: o.beard } : {}) }, palette: { skin, hair: tone, robe, tabard, tunic }, build: { bulk: o.bulk || 0.92, shoulders: o.bulk || 0.94 } } }, scale: o.scale || 0.95 });
export const DRESS = {
  tull: plain('waves', 0xc08a2a, 0x2c4a58, 0x8a8478, 0x9a6a4a, 0xd0ccc4, { coat: true, scale: 0.96 }), bell: plain('short', 0x6c8088, 0xa84434, 0xb0a890, 0xc89a78, 0x4a3020, { coat: true, scale: 0.86, bulk: 0.84 }),
  nets: plain('long', 0x4c5c50, 0x8a6a40, 0x9c9484, 0x7a4e34, 0x201814, { bulk: 1.02, beard: 'goatee' }), keeper: plain('short', 0x3a4650, 0x6a5a4a, 0x98948a, 0xe0bc9e, 0xe4e0d8, { coat: true, scale: 0.92, beard: 'goatee' }),
  glass: plain('short', 0x5a606c, 0x3a4048, 0x7c828e, 0xd8b090, 0x5a4634, { scale: 0.95 }), wrecker: plain('buzz', 0x5a4434, 0x9a4a2c, 0x6c6a60, 0x5c3c28, 0x120c08, { coat: true, bulk: 1.14, scale: 0.98 }),
  drowned: plain('long', 0x70747c, 0x70747c, 0x8c9098, 0xcaa284, 0x8c8478, { bulk: 0.86, beard: 'goatee' }),
};

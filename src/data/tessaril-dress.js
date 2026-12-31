// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT PEOPLE WEAR ON TESSARIL: the ones with something to say (data/zone-tessaril.js FOLK), as figures for game/cast.js castFigure.
// Prisoners wear the same washed-out grey, whoever they were; the families wear what they came in.
import { ENEMY_TYPES } from './enemies.js';
import { DRILL } from './factions.js';

const plain = (hair, robe, tabard, tunic, skin, tone, o = {}) => ({ kind: 'hero', as: 'jedi', look: { jedi: { parts: { hair, robe: o.coat ? 'outer' : 'none', ...(o.beard ? { beard: o.beard } : {}) }, palette: { skin, hair: tone, robe, tabard, tunic }, build: { bulk: o.bulk || 0.92, shoulders: o.bulk || 0.94 } } }, scale: o.scale || 0.95 });
export const DRESS = {
  parcel: plain('topknot', 0x4c3c50, 0x8c4a44, 0xb0a088, 0xb0805c, 0x6c6660, { coat: true, scale: 0.92 }), boat: plain('short', 0x2c4450, 0xa87c34, 0x5c6468, 0x8a5a3c, 0x9a948c, { coat: true, bulk: 1.08, beard: 'goatee' }),
  missing: plain('long', 0x6c7080, 0x6c7080, 0x8a8c98, 0xd8b498, 0x7a6c5c, { bulk: 0.8, beard: 'goatee' }), cook: plain('buzz', 0x5c5a60, 0xc8c4bc, 0x9a9ca4, 0x6a4630, 0x140e0a, { bulk: 1.14, scale: 0.98 }),
  keeper: plain('short', 0x3a3e4c, 0x24262e, 0x6a6e7c, 0xe2bea0, 0xd0ccc4, { coat: true, scale: 0.93 }),
  roll: { kind: 'foe', t: { ...ENEMY_TYPES.blaster, ...DRILL.blaster, color: 0xa8acb8 }, foe: false, scale: 0.96 },
};

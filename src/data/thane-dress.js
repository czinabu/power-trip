// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT PEOPLE WEAR ON THANE: the ones with something to say (data/zone-thane.js FOLK), as figures for game/cast.js castFigure.

const plain = (hair, robe, tabard, tunic, skin, tone, o = {}) => ({ kind: 'hero', as: 'jedi', look: { jedi: { parts: { hair, robe: o.coat ? 'outer' : 'none', ...(o.beard ? { beard: o.beard } : {}) }, palette: { skin, hair: tone, robe, tabard, tunic }, build: { bulk: o.bulk || 0.92, shoulders: o.bulk || 0.94 } } }, scale: o.scale || 0.95 });
import { ENEMY_TYPES } from './enemies.js';
import { TRAPPERS } from './factions.js';
export const trapperDress = (type) => ({ kind: 'foe', t: { ...(ENEMY_TYPES[type] || ENEMY_TYPES.blaster), ...(TRAPPERS[type] || TRAPPERS.any), sided: true }, foe: true, scale: 1 });
export const DRESS = {
  tille: plain('short', 0x3a3e44, 0x24282e, 0x6a6e74, 0xd8b498, 0x5a5248, { coat: true, scale: 0.96 }),
  warden: plain('topknot', 0x4a5a34, 0x9a7440, 0xc8b890, 0x7a4a32, 0x9a948c, { coat: true }), rope: plain('buzz', 0x7a4a30, 0xc8b088, 0xa89470, 0xb87e58, 0x3a2418, { bulk: 1.08, beard: 'goatee' }),
  elder: plain('long', 0x5a3c34, 0x3c7c74, 0xd8ccb0, 0x8a5a3c, 0xe0dcd4, { coat: true, scale: 0.9 }), boy: plain('short', 0x3c7c74, 0xd8a040, 0xdcd0b0, 0xa86b45, 0x1c120c, { bulk: 0.8, scale: 0.72 }),
  look: plain('topknot', 0x33402c, 0x5c4a34, 0x8a8a68, 0x5c3a28, 0x140e0a, { coat: true }), smith: plain('short', 0x5a4030, 0x44582c, 0x7c5c3c, 0xd0a080, 0x6a5a48, { bulk: 1.12, scale: 1, beard: 'goatee' }),
};

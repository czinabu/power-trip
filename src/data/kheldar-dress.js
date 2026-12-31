// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT PEOPLE WEAR IN KHEL DAR: the ones with something to say (data/zone-kheldar.js FOLK) and the ones in the con (data/kheldar-quests.js),
// as figures for game/cast.js castFigure.
import { ENEMY_TYPES } from './enemies.js';

const plain = (hair, robe, tabard, tunic, skin, tone, o = {}) => ({ kind: 'hero', as: 'jedi', look: { jedi: { parts: { hair, robe: o.coat ? 'outer' : 'none', ...(o.beard ? { beard: o.beard } : {}) }, palette: { skin, hair: tone, robe, tabard, tunic }, build: { bulk: o.bulk || 0.92, shoulders: o.bulk || 0.94 } } }, scale: o.scale || 0.95 });
export const DRESS = {
  clerk: plain('short', 0x2c4a52, 0x2c4a52, 0xb8ac90, 0xc58c64, 0x85817c, { coat: true }), cook: plain('buzz', 0x9a3c30, 0xb8482c, 0xd8ccb0, 0x8a5536, 0x140e0a, { bulk: 1.1, beard: 'goatee' }), pumps: plain('swept', 0x4a5a58, 0xc88a34, 0x6e6a66, 0x7a4a32, 0xc8c4bc),
  hunter: plain('topknot', 0x3a2f3a, 0x6a3a34, 0x4a4650, 0xa86b45, 0x2a2220, { coat: true, bulk: 1.04 }), keeper: plain('long', 0x5a4038, 0x8a6a4c, 0xb8a080, 0x6e4a36, 0xd8d4cc, { coat: true, scale: 0.92 }), dealer: plain('short', 0x1c2228, 0xa8842c, 0xe6dcc8, 0xe2bea0, 0x120c08, { scale: 0.97 }),
  // …the con's
  bursar: plain('short', 0x4a4e58, 0x7a2c2c, 0xb0b4b8, 0xd8a888, 0x6a5a48, { coat: true, scale: 0.93 }), doorman: plain('buzz', 0x16181e, 0xb8902c, 0x24262e, 0x6a4630, 0x0c0a08, { bulk: 1.18, scale: 1.04 }),
  governor: plain('swept', 0xd8dce0, 0x7a8890, 0x4c565e, 0xe6c4a8, 0xb8bcc4, { coat: true }), inspector: plain('short', 0x14161a, 0x14161a, 0x2a2e34, 0xb88a68, 0x3a3634, { coat: true, scale: 0.98 }),
  trooper: { kind: 'foe', t: ENEMY_TYPES.blaster, foe: true, scale: 1 },
};

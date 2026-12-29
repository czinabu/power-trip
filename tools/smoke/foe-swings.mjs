// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOE SWINGS SMOKE TEST: every melee foe draws back on the side its blow comes from, and the weapon is on you as it lands
// (enemies/cut-lay.js). The measuring itself is tools/shots/foe-swings.mjs, which also films it.   npm run build && npm run smoke:foe-swings
process.env.CHECK = '1';
await import('../shots/foe-swings.mjs');

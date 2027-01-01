// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Where the war (game/war.js) is told what happens: it fills these in, and whoever does the thing calls them. It imports nothing, so anybody can ask.
//   kill(e, { power })  somebody of the zone's own is beaten (enemies/damage.js) · first(e) one who had seen nobody is hit
//   freed(zid, hero)    a world's last quest is done (game/profile.js noteZone)
export const WATCHED = { kill: null, first: null, freed: null };

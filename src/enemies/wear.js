// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT A NAMED FOE WEARS OVER ITS MODEL (the Breaker's plates: game/twists/plates.js), hung on whichever body is standing in
// for it: the real one, or the stand-in that walks up in its entrance (game/cutscene.js).
const WEARS = {};
export const bindWear = (name, hang) => { WEARS[name] = hang; };
export const wear = (name, group) => { if (name && WEARS[name]) WEARS[name](group); };

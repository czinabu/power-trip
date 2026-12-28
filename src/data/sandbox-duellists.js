// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE INQUISITORS the sandbox and the battle simulator can call in, easiest first: the steps between a Sith acolyte and
// Darth Vexis. Each is a story duel, read from the mission that has it (its health, damage, profile and rage live in
// data/missions.js, so tuning the story tunes the sandbox too). A row opens once the story has shown that foe
// (game/sandbox-unlocks.js); game/sandbox-duel.js calls it in.
//   mission, name   which duel · line   what it says as it steps in, where the mission's own words only fit the story

import { MISSIONS } from './missions.js';

export const SANDBOX_DUELLISTS = {
  warden:     { nm: 'THE WARDEN',       mission: 'pens',   name: 'THE WARDEN',           line: 'You will make a fine addition to my list.' },
  inquisitor: { nm: 'THE INQUISITOR',   mission: 'refuge', name: 'THE INQUISITOR',       line: 'I have hunted better than you.' },
  grandinq:   { nm: 'GRAND INQUISITOR', mission: 'chains', name: 'THE GRAND INQUISITOR', line: 'Every name in that Ledger was mine to collect.' },
};
export const isDuellist = (id) => Object.hasOwn(SANDBOX_DUELLISTS, id);

// the duel entry a mission has for a name, wherever in its objectives it sits
function find(m, name, depth = 0){
  if (!m || typeof m !== 'object' || depth > 8) return null;
  if (m.name === name && m.foe) return m;
  for (const v of Object.values(m)){ const f = find(v, name, depth + 1); if (f) return f; }
  return null;
}
export const duelEntry = (id) => { const d = SANDBOX_DUELLISTS[id]; return find(MISSIONS[d.mission].objectives, d.name); };

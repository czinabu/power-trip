// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE KNIGHT'S ROAD THROUGH THE CITADEL (data/knight-road.js): what its chapters share. Six stands beside you as Six looks in this save, and the
// Knight's half of each pair of powers is handed in for a Sith's the first time one of these chapters begins (game/side-trade.js).

import { shared } from '../state.js';
import { SIX_LOOK } from '../data/cast.js';
import { lookFromPicks, wornPicks } from '../data/customize.js';
import { KNIGHT_CHAPTERS, SIX } from '../data/knight-road.js';
import { allies } from '../allies/squad.js';
import { loadPicks } from '../player/mesh.js';
import { crossOver } from './side-trade.js';
import './knight-ends.js';

SIX_LOOK.of = () => { const P = loadPicks(); return { jedi: lookFromPicks({ as: 'six', six: wornPicks({ six: P.six || {} }).six }).jedi }; };
const OURS = new Set(KNIGHT_CHAPTERS.map(c => c.mission));
export const knightsOwn = (def) => !!def && OURS.has(def.id);
// (in a scene Six has a place of their own, so the one who fights beside you is out of the picture)
export const hideSix = (on) => { for (const a of allies) if (a.def.name === SIX) a.group.visible = !on; };
let on = null;
// once a frame of a mission (game/mission.js)
export function updateKnightRoad(def){ if (!knightsOwn(def)) { on = null; return; } if (on === def.id || shared.levelPhase === 'intro') return; on = def.id; crossOver('dark'); }

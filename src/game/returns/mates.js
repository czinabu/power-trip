// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ONES WAITING AT THE DOOR (data/returns.js gate-order; the engine: game/returns.js): the Marshal with his chip out, or two of
// the men who were his. They are the squad's from here to the end of the mission (allies/company.js), and no order can take them back.
import { bringMate, mate } from '../../allies/company.js';
import { nearHero } from '../objectives.js';

const GO = 3.4;   // s they stand and talk before they are yours
export const MATES = {
  begin(A, host){
    if (!host) return; const h = nearHero(...A.W.at[0]).pos;
    A.men = A.W.men.map((def, k) => { const [x, z] = A.W.at[k]; return bringMate(def, x, z, Math.atan2(h.x - x, h.z - z)); }).filter(Boolean);
    for (const a of A.men) a.hand = (m) => { const p = m.group.position, q = nearHero(p.x, p.z).pos; return { face: Math.atan2(q.x - p.x, q.z - p.z), still: true }; };
  },
  step(A, dt, host){
    if (!host || A.free) return; if (A.t < GO && !A.past) return;
    A.free = true; for (const a of A.men){ a.hand = null; a.story = false; }
  },
  end(A){ for (const a of A.men || []) if (mate(a.def.name)){ a.hand = null; a.story = false; } },
};

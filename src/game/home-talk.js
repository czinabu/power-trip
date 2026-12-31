// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A WORD AT HOME: everybody the story has brought back can be talked to (F, as anywhere: game/talk.js), and the place somebody left
// can be looked at. What there is to say is data/home-folk.js. The first time you come near after something has changed, they
// speak first, once.
//
// CO-OP: the hub is the host's, so its people know the host's hero. On a guest's screen the lines that are the hero's own come
// under that hero's name, not as the guest's (who may be playing another story altogether). Each screen's talk is its own.

import { G, recordOf } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { homePlaces } from '../world/arenas/tython-folk.js';
import { HOME_TUNE, YOU } from '../data/home-folk.js';
import { toldOnce } from './hub-growth.js';

const HERO = { jedi: 'THE JEDI', mando: 'THE MANDALORIAN', trooper: 'THE TROOPER', six: 'THE SITH' };
const heard = new Set();   // (a guest: who has spoken up on this visit to somebody else's home)

export function homeFigures(){
  const out = [];
  for (const q of homePlaces()){
    const P = q.P; if (P.quiet || !P.say) continue;
    const you = q.host || q.story && q.story !== recordOf() ? HERO[q.story] || YOU : YOU, name = P.gone ? P.look : P.name || P.who, first = P.gone ? you : name;
    const line = (who, say) => ({ who: who === YOU ? you : who, say, ...(P.rival && who !== YOU ? { rival: true } : {}) });
    out.push({ key: 'home:' + P.id, id: 'home:' + P.id + ':' + P.n, name, verb: P.gone ? 'LOOK' : 'TALK', reach: P.r || HOME_TUNE.reach, pos: q.F ? (q.origin ? q.F.g.getWorldPosition(q.F.g.position.clone()) : q.F.g.position) : { x: P.at[0] + (q.origin?.x || 0), y: 0, z: P.at[1] + (q.origin?.z || 0) }, place: q,
      lines: P.say.map(l => typeof l === 'string' ? line(first, l) : l.map(m => typeof m === 'string' ? line(first, m) : line(...m))) });
  }
  return out;
}
// whoever has something new to say to you and is near enough to say it, or null (it is said by the time this returns them)
export function homeHail(){
  const p = playerPos();
  for (const f of homeFigures()){
    if (Math.hypot(f.pos.x - p.x, f.pos.z - p.z) > HOME_TUNE.hail) continue;
    const id = 'h:' + f.place.P.id + ':' + f.place.P.n;
    if (f.place.host || f.place.story !== recordOf()){ if (heard.has(id)) continue; heard.add(id); return f; }
    if (toldOnce(G.hero, id)) return f;
  }
  return null;
}

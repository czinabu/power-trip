// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE DOORKEEPERS WEAR (data/battalion-grows.js PAINTS, LINES). A clone with the line on his helmet (`door` in his look) keeps the
// paint of his old legion until the crates on Jakku are opened; from then on they all wear one colour, the one chosen in the yard at home.
// Everything that builds one asks inKit() for his look first: the squad (allies/squad.js), a front's rows (game/front.js), a scene (game/cast.js).
//
// It is the Jedi's: told by the run while the Jedi's story is being played, by the Jedi's profile everywhere else. In a party it is the
// host's, on every screen.

import { LOSS } from '../data/open-door.js';
import { G } from '../state.js';
import { profileOf, saveProfile } from '../game/profile.js';
import { chapterOrder, storyHero } from '../data/campaign.js';
import { tell, onTold, follows } from '../game/story-wire.js';
import { connected } from '../net/session.js';
import { PAINTS, LINES, MEN } from '../data/battalion-grows.js';
import { taleOf } from '../game/keepsakes.js';
import { bindLived } from '../game/choices.js';

/* ---------- how far the battalion has come, off the Jedi's profile ---------- */
const FIRST_LOST = LOSS.first;
export function rollOf(){
  const p = profileOf('jedi'), c = p.cleared || {}, B = p.battalion || {}, kit = !!c.jakku || p.won > 0, pens = !!c.lothal || kit, hoth = !!c['trial-knight'] || kit, door = !!c['after-you'] || pens || hoth;
  const late = B.first === 'hoth' ? 'lothal' : 'hoth', n = (k) => MEN[k][k === late ? 1 : 0];
  // (open: the port held and the names called, game/open-door.js · gone: which of the ones you know didn't come home from it)
  const open = !!c['open-door'], wall = B.wall && B.wall.length ? B.wall : FIRST_LOST;
  // (what the ARC trooper of this save has done, on their own road: read the Halcyon's list out · finished it, so the Captain's secret is out)
  const T = profileOf('trooper'), heard = door && taleOf('trooper').picks.halcyon === 'warned', captain = door && T.won > 0;
  // (General Kast killed at her own trial: her men came all the same, and they have other things to say)
  const hers = hoth && taleOf('jedi').picks.general !== 'struck', alone = hoth && !hers;
  return { door, pens, hoth, hers, hersOpen: hers && open, alone, aloneOpen: alone && open, kit, heard, captain, open, wall, gone: B.gone || {}, men: door ? MEN.door + (pens ? n('lothal') : 0) + (hoth ? n('hoth') : 0) - (wall.length - FIRST_LOST.length) : 0 };
}
// what this player's Jedi did, for whatever belongs to no story (data/after-kast.js)
bindLived(id => id === 'general' ? taleOf('jedi').picks.general : id === 'sexton' && rollOf().gone.sexton ? 'lost' : null);
export const reached = (need, R = rollOf()) => need === 1 ? R.door : !!R[need];
// how many a world brings in the run being played (Act II's two go in either order)
export const joins = (id) => MEN[id][(G.actTwo || 'lothal') === id ? 0 : 1];

/* ---------- the colours ---------- */
const chosen = () => { const B = profileOf('jedi').battalion || {}; return [(B.paint || 0) % PAINTS.length, (B.line || 0) % LINES.length]; };
export const kitChosen = chosen;
export function chooseKit(what){ const p = profileOf('jedi'), B = p.battalion ||= {}, L = what === 'paint' ? PAINTS : LINES; B[what] = ((B[what] || 0) + 1) % L.length; saveProfile(); return L[B[what]]; }
let host = null, sayT = 0;
function own(){
  if (G.mode === 'play' && !G.hub && !G.zone && G.chapter >= 0 && storyHero() !== 'gate') return storyHero() === 'jedi' && G.chapter > chapterOrder(G.actTwo).findIndex(c => c.id === 'jakku') ? chosen() : null;
  return rollOf().kit ? chosen() : null;
}
export const kitNow = () => follows() && connected() ? host : own();
export const kitKey = () => { const k = kitNow(); return k ? k.join() : ''; };
// a look as it is worn now: anybody without the line is left as he is
export function inKit(t){ const k = t && t.door ? kitNow() : null; return k ? { ...t, cloth: PAINTS[k[0]].cloth, door: LINES[k[1]].line } : t; }
export const kitFlag = () => { const k = kitNow() || [0, 0]; return [k[0] ? PAINTS[k[0]].cloth : 0x3a4048, LINES[k[1]].line, 'door']; };

onTold('kit', (k) => { host = Array.isArray(k) && PAINTS[k[0]] && LINES[k[1]] ? k : null; });
export function updateKit(dt){ if (!follows() && (sayT -= dt) <= 0){ sayT = 1.5; tell('kit', own()); } }

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAR ON THE GALAXY MAP (ui/galaxy-ui.js draws the map; data/marrow.js has the words, game/war.js the war): which worlds are free, what the
// Empire believes about each, what Auditor Marrow has changed on the ones that are not, before you land there, and her file: a page for every
// world that is free. Nothing here is counted for the player. Nobody sees any of it until the worlds are open to them.

import { MARROW, WAR, WAR_BY, HABITS, WORDS } from '../data/marrow.js';
import { ZONES } from '../data/zones.js';
import { CARD, DOORS, GIFTS, KEY as SHIP, NEED, helpers } from '../data/remainder.js';
import { GALAXY } from '../data/hero-ships.js';
import { inWar, isFree, warOpen, warFile, pageOf, ordersOn, herWorld, freeWorlds, herShip, warEnd } from '../game/war.js';
import { isAgain } from '../game/profile.js';
import { zoneOpen, zoneAway } from '../game/zone-gate.js';
import { svgIcon } from './icons.js';

const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const zoneOf = (w) => (w.zones || (w.zone ? [w.zone] : [])).find(inWar) || null;
const placeOf = (zid) => (GALAXY.find(w => zoneOf(w) === zid) || ZONES[zid] || {}).name || '';
const SAID = { jedi: 'The Jedi', mando: 'The Mandalorian', trooper: 'The ARC trooper', six: 'Six' };

/* HER SHIP, out in deep space (data/remainder.js): '' (nobody has heard of it), 'near' (not enough worlds are free), 'ready', or how it ended */
const hersAt = (w) => (w.zones || []).includes(SHIP), shipNow = () => !warOpen() ? '' : warEnd() || (herShip() ? 'ready' : freeWorlds().length > NEED - 3 ? 'near' : '');
function shipCard(){
  const k = shipNow(); if (!k) return ''; const [h, p] = CARD[k], free = freeWorlds();
  const who = k !== 'ready' ? '' : DOORS.map(d => { const L = helpers(free, d); return '<p' + (L.length ? ' class="open"' : '') + '><em>' + esc(CARD.doors[d]) + '</em> ' + esc(L.length ? GIFTS[L[0]].card : CARD.alone) + '</p>'; }).join('');
  return '<div class="gx-war ship ' + (warEnd() ? 'free' : 'held') + '"><h4>' + esc(h) + '</h4><p>' + esc(p) + '</p>' + who + '</div>';
}
/* a world's mark on the map: '' (not one of them, or not open yet), 'free' or 'held' */
export const warMark = (w) => { if (hersAt(w)){ const k = shipNow(); return !k || k === 'near' ? '' : k === 'ready' ? 'held' : 'free'; } const z = zoneOf(w); return !z || !warOpen() ? '' : isFree(z) ? 'free' : zoneOpen(z) ? 'held' : ''; };
/* where she is: over the last world she wrote about, or aboard her ship with one page left. Once the war is over she is nobody's business */
export function herMark(){
  if (warEnd()) return ''; const z = warOpen() && herWorld(), w = z && GALAXY.find(herShip() ? hersAt : w => zoneOf(w) === z); if (!w) return '';
  return '<i class="gx-her' + (w.x > 74 ? ' lt' : '') + '" style="left:' + w.x + '%;top:' + w.y + '%" title="' + MARROW + '"><b>MARROW</b></i>';
}
/* on the picked world's card: what the war says about it */
export function warCard(w){
  if (hersAt(w)) return shipCard(); const z = zoneOf(w), m = warMark(w); if (!m) return '';
  if (m === 'free'){
    const W = WAR_BY[z];
    return '<div class="gx-war free"><h4>Free, and nobody knows</h4><p><em>The Empire believes</em> ' + esc(W.believes) + '</p>' + (pageOf(z) ? '<p><em>Marrow wrote</em> ' + esc(W.doubt) + '</p>' : '') + (isAgain(z) ? '<p>' + esc(WORDS.again[1]) + '</p>' : '') + '</div>';
  }
  const h = HABITS[ordersOn(z)];
  return h ? '<div class="gx-war held"><h4>Marrow is expecting you: ' + esc(h.name.toLowerCase()) + '</h4><p>' + esc(h.shut) + '</p><p class="open">' + esc(h.open) + '</p></div>'
    : '<div class="gx-war held"><h4>Held by the Empire</h4><p>' + (warFile().length ? 'You have started here already, so nothing has been changed.' : 'Nobody here is expecting you.') + '</p></div>';
}
/* the same, in one line, for a zone's button wherever a zone is listed */
export function warLine(zid, blurb){
  if (!inWar(zid) || !zoneOpen(zid)) return blurb;
  const h = HABITS[ordersOn(zid)];
  return isAgain(zid) ? WORDS.again[1] : isFree(zid) ? 'Free. ' + blurb : h ? 'Marrow is expecting you. ' + h.shut : blurb;
}
export const hasFile = () => warOpen() && warFile().length > 0 && warEnd() !== 'burn';   // (there is no copy)
export const lastSeen = () => { if (warEnd()) return CARD.kept; if (herShip()) return CARD.aboard; const z = herWorld(); return z ? 'Auditor Marrow was last seen on ' + placeOf(z).toLowerCase().replace(/\b\w/g, c => c.toUpperCase()) + '.' : ''; };

/* HER FILE: a page a world, the last one first */
export function fileHTML(){
  const pages = warFile().slice().reverse(), left = WAR.filter(w => !isFree(w.id) && !zoneAway(w.id) && zoneOpen(w.id));
  if (warEnd()) left.length = 0; return '<div class="wf-pages">' + pages.map((p, i) => {
    const W = WAR_BY[p.w], H = HABITS[p.h]; if (!W) return '';
    return '<article class="wf-page' + (i ? '' : ' last') + '"><h4>' + esc(placeOf(p.w)) + '</h4><p class="wf-lie">' + esc(W.believes) + '</p><p>' + esc(W.doubt) + '</p>' +
      (H ? '<p class="wf-how">' + esc(H.note) + '</p>' : '') + '<span>' + esc((SAID[p.by] || SAID.jedi) + ' did this.') + '</span></article>';
  }).join('') + '</div>' + (left.length ? '<p class="wf-left">' + svgIcon('lock') + 'Still held: ' + esc(left.map(w => placeOf(w.id).toLowerCase().replace(/\b\w/g, c => c.toUpperCase())).join(', ')) + '.</p>' : warEnd() ? '' : '<p class="wf-left">There is nothing left to add but a name.</p>');
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SABER BUILDER'S SHELF (game/ceremony.js): every part for one place of the saber as a row of pictures, the ones this
// Jedi has first and the ones still to earn dimmed after them. A crystal is its own stone, drawn by CSS in its colour
// (styles/heroes/ceremony.css); a grip, an emitter or a pommel is a picture of it on this Jedi's saber (ui/prize-shots.js),
// taken one at a time once the shelf is up and kept while the builder is open.
import { swatchOf } from '../data/customize.js';
import { STANCES } from '../data/stances.js';
import { crystalOf, offSaberOf } from '../data/saber-parts.js';
import { G } from '../state.js';
import { prizeShots } from './prize-shots.js';
import { svgIcon } from './icons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
// a crystal's stone (the form's own is the colour that form burns)
export const gem = (o) => { const b = crystalOf(o.id).burns; return '<i class="cy-gem' + (b ? ' ' + b : '') + '" style="--c:' + hex(o.id === 'form' ? (STANCES[G.stance] || {}).blade ?? 0x35c8ff : swatchOf(o)) + '"></i>'; };

// Jar'Kai's pair, side by side: the first saber, and the second as long as this one is
const pairOf = (o) => { const n = offSaberOf(o.id).len, bar = (x, k, w) => '<path d="M' + x + ' 62V54" stroke="#aab2bd" stroke-width="7"/><path d="M' + x + ' 50V' + (50 - 42 * k).toFixed(1) + '" stroke="var(--c)" stroke-width="5" opacity="' + w + '"/>';
  return '<svg class="cy-pair" viewBox="0 0 64 68" fill="none" stroke-linecap="round" style="--c:' + hex((STANCES.jarkai || {}).blade ?? 0x35c8ff) + '">' + bar(22, 1, 0.4) + bar(42, n, 1) + '</svg>'; };
const drawn = (row, o) => row === 'saber' ? gem(o) : row === 'offhand' ? pairOf(o) : '';

const album = new Map();   // 'row:id' → the picture's URL
let shelf = null, timer = 0;
const pic = (row, id) => { const u = album.get(row + ':' + id); return u ? '<img alt="" src="' + u + '">' : ''; };

// the shelf for a place. list: [{ o: the option, shut: still to earn, fresh: won and not looked at yet }]
export function newShelf(row, list){
  clearTimeout(timer);
  const el = document.createElement('div'); el.className = 'cy-shelf'; el.dataset.row = row;
  el.innerHTML = list.map(({ o, shut, fresh }) => '<button type="button" tabindex="-1" class="cy-tile' + (shut ? ' shut' : '') + '" data-part="' + o.id + '" aria-label="' + esc(o.name + (shut ? ', still to earn' : '')) + '">'
    + '<span class="cy-pic">' + (drawn(row, o) || pic(row, o.id)) + '</span>' + (shut ? svgIcon('lock', 'lk') : '') + (fresh ? '<em>NEW</em>' : '') + '</button>').join('');
  shelf = el;
  if (row !== 'saber' && row !== 'offhand') timer = setTimeout(shoot, 80);
  return el;
}
// which tile is in hand, and which is fitted (the same one, unless a part still to earn is being tried)
export function markShelf(el, inHand, fitted){
  for (const t of el.children){ t.classList.toggle('on', t.dataset.part === inHand); t.classList.toggle('fit', t.dataset.part === fitted); }
}
export function showTile(el, id){
  const t = [...el.children].find(x => x.dataset.part === id); if (!t) return;
  el.scrollLeft = t.offsetLeft - (el.clientWidth - t.offsetWidth) / 2;
}
// one picture at a time, the ones in sight first
function shoot(){
  timer = 0; if (!shelf || !shelf.isConnected) return;
  const row = shelf.dataset.row, L = shelf.scrollLeft, W = shelf.clientWidth, off = (t) => Math.max(0, L - t.offsetLeft, t.offsetLeft - L - W);
  const t = [...shelf.children].filter(x => !album.has(row + ':' + x.dataset.part)).sort((a, b) => off(a) - off(b))[0];
  if (!t) return;
  const key = row + ':' + t.dataset.part;
  album.set(key, prizeShots('jedi', [{ row, id: t.dataset.part }], [], { size: 160 }).get(key) || '');   // (one that can't be drawn keeps its name)
  t.querySelector('.cy-pic').innerHTML = pic(row, t.dataset.part) || esc(t.getAttribute('aria-label').split(',')[0]);
  timer = setTimeout(shoot, 40);
}
export function dropShelf(){ clearTimeout(timer); shelf = null; album.clear(); }

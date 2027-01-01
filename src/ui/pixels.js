// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DISPLAY MOVES BY WHOLE PIXELS. For every change the game writes to it, however small, the browser works out the styles, lays the page out and
// paints it again: about half a millisecond a frame for one bar or one recharging slot. Most of those changes moved an edge by a tenth of a pixel, and
// showed nothing. So whatever slides or rides along with the view goes through here. It is written only when it has moved on your screen, and as a
// transform, which the browser neither lays out nor paints again:
//   · fillBar(el, part, px, tall): a bar `px` long (its track's length in its stylesheet), full to `part` (0 to 1). The element is as long as its track
//     and is squeezed to its own end (transform-origin). It slides to where it should be, and has no transition in its stylesheet: one that is always
//     catching up (the Force coming back, stamina) never ends, and the browser works for it every frame
//   · shade(slot, part): the shade that drains off an ability slot as it recharges (styles/hud.css .cds)
//   · shift(el, x, y, more): something that rides with the view, x and y in px from where its stylesheet puts it
//   · uiPx(v): px of the screen in the px of a box that grows with it (--ui, styles/readable.css)

import { uiScale } from './readability.js';

const EASE = 0.035;   // s: a bar is there after .12 s, near enough
const SLOT = 62;      // px: the height of a slot (styles/readable.css .ab.slot)
const real = () => window.devicePixelRatio || 1;
export const dots = px => Math.max(1, Math.round(px * uiScale() * real()));   // so many pixels of the real screen
export const uiPx = v => v / uiScale();

const squeeze = (el, k, tall) => { if (el._k !== k){ el._k = k; el.style.transform = (tall ? 'scaleY(' : 'scaleX(') + +k.toFixed(4) + ')'; } };

export function fillBar(el, part, px, tall = false){
  const now = performance.now(), dt = (now - el._at) / 1000, want = part > 0 ? Math.min(1, part) : 0, n = dots(px);
  let p = el._part;
  if (!(dt < 0.25) || Math.abs(p - want) * n < 0.5) p = want;   // (there, or it wasn't up a moment ago: no sliding from what it was then)
  else p = want + (p - want) * Math.exp(-dt / EASE);
  el._at = now; el._part = p;
  squeeze(el, Math.round(p * n) / n, tall);
}

export function shade(slot, part){
  let el = slot._cds;
  if (!el){ el = slot._cds = document.createElement('i'); el.className = 'cds'; slot.appendChild(el); }
  const n = dots(SLOT);
  squeeze(el, part > 0 ? Math.max(1, Math.round(Math.min(1, part) * n)) / n : 0, true);
}

export function shift(el, x, y, more = ''){
  const k = 2 * real(), tf = 'translate(' + Math.round(x * k) / k + 'px,' + Math.round(y * k) / k + 'px)' + more;   // (to half a pixel: smooth in a slow turn)
  if (el._tf !== tf){ el._tf = tf; el.style.transform = tf; }
}

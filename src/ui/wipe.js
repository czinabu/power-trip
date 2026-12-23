// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WIPE: one place gives way to the next behind a soft edge crossing the screen, the way the films do it. Used between
// PLACES only (a chapter's road to the next: world/doorway.js, a run's loading screen: ui/loading.js), never inside a scene.
// Whatever is on top (the last picture of the old place, the black of a doorway, the loading screen) is masked away a frame
// at a time; what's under it is already the new place. Asking for reduced motion gets a short fade instead.

import { MUSIC } from '../audio/music.js';

export const WIPE = {
  time: 0.85, in: 0.42,   // (s) off the new place · on, over the old one (the loading screen coming up)
  soft: 9,                // the edge's width, in percent of the way across
  kinds: ['right', 'diagonal', 'left', 'clock', 'up', 'iris'],   // each in turn, so no two in a row are the same
};
let turn = Math.floor(Math.random() * WIPE.kinds.length);
const nextKind = () => WIPE.kinds[turn++ % WIPE.kinds.length];
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } };

// the mask at `u` of the way (0..1): what the edge has passed is a, what it hasn't is b
function mask(kind, u, a, b){
  const s = WIPE.soft, p = u * (100 + s), q = p - s;
  if (kind === 'clock'){ const d = u * 372; return 'conic-gradient(from 0deg,' + a + ' ' + Math.max(0, d - 12).toFixed(2) + 'deg,' + b + ' ' + d.toFixed(2) + 'deg)'; }
  if (kind === 'iris') return 'radial-gradient(circle farthest-corner at 50% 50%,' + a + ' ' + q.toFixed(2) + '%,' + b + ' ' + p.toFixed(2) + '%)';
  const way = { right: '90deg', left: '270deg', up: '0deg', diagonal: '115deg' }[kind] || '90deg';
  return 'linear-gradient(' + way + ',' + a + ' ' + q.toFixed(2) + '%,' + b + ' ' + p.toFixed(2) + '%)';
}
const setMask = (el, m) => { el.style.webkitMaskImage = m; el.style.maskImage = m; };

/* wipe `el` away (or, `on`, bring it on), then call `done`. `wait`: frames of the new place to draw first (its first few can
   take a while: the edge doesn't move until they're through, and a long frame never makes it jump) */
export function wipe(el, { on = false, kind = nextKind(), wait = 0, done } = {}){
  const id = el._wipe = (el._wipe || 0) + 1, time = on ? WIPE.in : WIPE.time, soft = calm();
  const over = () => { if (el._wipe !== id) return; el._wipe++; clearTimeout(late); setMask(el, ''); if (soft) el.style.opacity = ''; done && done(); };
  const late = setTimeout(over, 9000);   // (a hidden tab draws nothing: never leave the screen covered)
  let u = 0, last = 0, held = wait, sung = false;
  const show = (v) => { if (soft) el.style.opacity = String(on ? v : 1 - v); else setMask(el, on ? mask(kind, v, '#000', 'transparent') : mask(kind, v, 'transparent', '#000')); };
  show(0);
  requestAnimationFrame(function step(t){
    if (el._wipe !== id) return;
    if (held-- > 0){ last = t; return void requestAnimationFrame(step); }
    if (!on && !sung){ sung = true; MUSIC.wipe(time); }   // (the score runs up to it: audio/music.js)
    u += last ? Math.min(0.05, (t - last) / 1000) / time : 0; last = t;
    if (u >= 1){ over(); return; }
    show(u * u * (3 - 2 * u));
    requestAnimationFrame(step);
  });
}
// a wipe under way on `el` is dropped, the element left whole
export function stopWipe(el){ if (!el._wipe) return; el._wipe++; setMask(el, ''); }

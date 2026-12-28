// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Centre-screen banners.

import { popupYield, bannerAt } from './popups.js';


/* ============================================================
   UI
   ============================================================ */
let bannerTimeout = null;
// opts.twist: a mission twist's banner (game/twists/): a title and ONE short line (62 letters at most); the tag above is left out
// unless the screen is FULL (styles/quiet.css)
// opts.kicker: a small gold tag above the headline (e.g. NEW ABILITY) · opts.key: a key to show as a keycap in the subline
// co-op missions: while the host runs its mission, every banner it shows is also sent over (net/foefire.js sets fn)
export const bannerTap = { fn: null };
export function showBanner(main, sub, dur, opts){
  if (bannerTap.fn) bannerTap.fn(main, sub, dur, opts);
  const b = document.getElementById('banner');
  document.getElementById('bannerh').textContent = main;
  const p = document.getElementById('bannerp');
  p.textContent = sub;
  if (opts && opts.key){
    const kc = document.createElement('span'); kc.className = 'kc'; kc.textContent = opts.key;
    p.append(' ', kc);
  }
  document.getElementById('bannerk').textContent = (opts && opts.kicker) || '';
  b.classList.toggle('kick', !!(opts && opts.kicker));
  b.classList.toggle('tw', !!(opts && opts.twist));
  b.classList.toggle('obj', !!(opts && /^OBJECTIVE\b/.test(opts.kicker || '')));   // (the tracker's own words: ui/hud-show.js)
  b.classList.toggle('say', String(sub || '').length > 100);   // (a sentence or two: set in a column to be read, not across the whole screen)
  b.style.opacity = '1';
  bannerAt.t = performance.now(); popupYield();   // the banner is the one thing to read now (ui/popups.js)
  if (bannerTimeout) clearTimeout(bannerTimeout);
  if (dur < 100) bannerTimeout = setTimeout(()=>{ b.style.opacity = '0'; }, dur*1000);
}

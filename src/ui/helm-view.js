// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FROM INSIDE A HELMET: the picture as it goes over somebody's head, seen by whoever is under it (game/homecoming.js). It
// comes down from above, the way one does: its rim first, then the slot between the cheeks, and last the long slit of the
// visor, level with your eyes. Or, years before that, from inside a fire bucket with two holes in it (game/word.js). The look
// is in styles/helm-view.css.
//
//   helmView(k, what)   0 there is no helmet · 1 it is on (called every frame while there is one; null takes it off at once) ·
//                       what: 'helm' or 'bucket'

let el = null, was = -1, is = '';
// the visor's own opening, in a picture 1600 × 900: the slit, and the slot down from it to the mouth of the helmet
const VISOR = 'M280 300 Q236 302 230 344 L216 446 Q212 500 268 504 L652 508 Q704 510 708 562 L716 1210 L884 1210 L892 562 Q896 510 948 508 L1332 504 Q1388 500 1384 446 L1370 344 Q1364 302 1320 300 Q800 274 280 300 Z';
const STEEL = 'M-900 -1500 H2500 V1150 Q1760 1216 884 1236 L716 1236 Q-160 1216 -900 1150 Z';
// and a bucket's: cut out with a knife by somebody of eight, not level and not the same size
const hole = (x, y, r, seed) => { let d = ''; for (let i = 0; i < 26; i++){ const a = i / 26 * Math.PI * 2, q = r * (1 + 0.022 * Math.sin(i * 2.4 + seed) + 0.016 * Math.sin(i * 5.1 + seed * 3)); d += (i ? 'L' : 'M') + (x + Math.cos(a) * q * 1.04).toFixed(0) + ' ' + (y + Math.sin(a) * q).toFixed(0) + ' '; } return d + 'Z'; };
const HOLES = hole(556, 436, 338, 1) + ' ' + hole(1262, 398, 292, 4);
export function helmView(k, what = 'helm'){
  if (k == null || el && is !== what){ if (el){ el.remove(); el = null; } was = -1; if (k == null) return; }
  if (!el){
    el = document.createElement('div'); el.id = 'helmview'; el.className = is = what; const SLIT = what === 'bucket' ? HOLES : VISOR;
    el.innerHTML = '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>' +
      '<radialGradient id="hvg" gradientUnits="userSpaceOnUse" cx="800" cy="470" r="1050"><stop offset="0"/><stop offset=".42"/><stop offset="1"/></radialGradient></defs><g>' +
      '<path fill="url(#hvg)" fill-rule="evenodd" d="' + STEEL + ' ' + SLIT + '"/>' +
      '<path class="hv-wall" d="' + SLIT + '"/><path class="hv-lip" d="' + SLIT + '"/>' +
      '<path class="hv-rim" d="M2500 1150 Q1760 1216 884 1236 M716 1236 Q-160 1216 -900 1150"/></g></svg>';
    document.body.insertBefore(el, document.getElementById('hud'));   // (under the HUD: the words go over it)
  }
  if (k === was) return; was = k;
  el.querySelector('g').setAttribute('transform', 'translate(0 ' + ((k - 1) * 1290).toFixed(1) + ')');
}
export const helmOn = () => Math.max(0, was);

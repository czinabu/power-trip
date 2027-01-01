// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT YOU READ IN A FIGHT IN SPACE (flight/fight.js), on top of what flying shows (ui/flight-hud.js): your shield and hull as two arcs
   over the crosshair, the guns' heat as one close round it, a mark on each enemy (the one you are after wears its health and its distance),
   the ring to shoot at, an arrow by the crosshair for those out of view or behind your ship, and where a hit came from. */

import './flight-hud.js';

const host = document.getElementById('flight'), ring = host.querySelector('.fl-ring'), svg = ring.querySelector('svg'), NS = 'http://www.w3.org/2000/svg';
const pt = (r, d) => [100 + r * Math.cos(d * Math.PI / 180), 100 + r * Math.sin(d * Math.PI / 180)].map(v => v.toFixed(1)).join(' '), arc = (r, a, b) => 'M' + pt(r, a) + ' A' + r + ' ' + r + ' 0 0 ' + (b > a ? 1 : 0) + ' ' + pt(r, b);
const path = (cls, d) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'fi ' + cls); p.setAttribute('d', d); p.setAttribute('pathLength', '100'); svg.appendChild(p); return p; };
const SH = arc(74, 241, 299), HU = arc(82, 241, 299), HE = arc(30, 225, 315);
path('bk', SH); path('bk', HU); const sh = path('fi-sh', SH), hu = path('fi-hu', HU), he = path('fi-he', HE);
const el = document.createElement('div'); el.className = 'fi-all'; el.innerHTML = '<div class="fi-edge"></div><div class="fi-left"></div><div class="fi-line"></div><div class="fi-lead"></div>'; host.appendChild(el);
const $ = (c) => el.querySelector('.' + c), edge = $('fi-edge'), left = $('fi-left'), line = $('fi-line'), lead = $('fi-lead');
const pool = (n, cls, html = '') => Array.from({ length: n }, () => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; (cls === 'fi-foe' ? el : ring).appendChild(d); return d; });
const foes = pool(5, 'fi-foe', '<i></i><u><s></s></u><b></b>'), arrows = pool(5, 'fi-to', '<i></i>'), hits = pool(3, 'fi-from', '<i></i>'), tick = pool(1, 'fi-tick', '<i></i><i></i><i></i><i></i>')[0];

const was = new Map(), put = (k, v, f) => { if (was.get(k) !== v){ was.set(k, v); f(v); } };
const at = (e, x, y, more = '') => { e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' + more; };
const dash = (p, k) => { p.style.strokeDasharray = k + ' 200'; };
/* H: null (no fight), or { shield, hull, heat 0..1, lock, left: words, foes: [{ x, y, r (px), on, main, ace, hp 0..1, d, ang }], lead: null | { x, y, hot, fx, fy }, hits: [{ ang, t }], mark 0..1, kill, red, blue } */
export function drawFight(H){
  put('on', !!H, v => { host.classList.toggle('fight', v); }); if (!H) return;
  put('sh', Math.round(H.shield * 100), v => dash(sh, v)); put('hu', Math.round(H.hull * 100), v => { dash(hu, v); hu.classList.toggle('low', v < 35); }); put('he', Math.round(H.heat * 50) * 2, v => { dash(he, v); he.style.opacity = v ? 1 : 0; });
  put('hot', H.lock ? 2 : H.heat > 0.7 ? 1 : 0, v => { he.classList.toggle('hot', v === 1); he.classList.toggle('lock', v === 2); });
  put('left', H.left, v => { left.textContent = v; });
  put('red', Math.round(Math.max(H.red, H.blue * 0.6) * 20) / 20, v => { edge.style.opacity = v; }); put('redc', H.red > 0.05, v => edge.classList.toggle('hull', v));
  let a = 0;
  foes.forEach((e, i) => {
    const F = H.foes[i], on = F && F.on; put('f' + i, on ? (F.main ? 2 : 1) + (F.ace ? 2 : 0) : 0, v => { e.className = 'fi-foe' + (v ? ' on' : '') + (v === 2 || v === 4 ? ' main' : '') + (v > 2 ? ' ace' : ''); });
    if (on){ at(e, F.x, F.y); put('r' + i, Math.round(F.r), v => e.style.setProperty('--r', v + 'px')); if (F.main){ put('h' + i, Math.round(F.hp * 100), v => { e.querySelector('s').style.width = v + '%'; }); put('d' + i, Math.round(F.d / 10) * 10, v => { e.lastChild.textContent = v + ' m'; }); } }
    else if (F){ const w = arrows[a]; put('a' + a, F.main ? 2 : 1, v => { w.className = 'fi-to on' + (v === 2 ? ' main' : ''); }); w.style.transform = 'rotate(' + F.ang.toFixed(2) + 'rad)'; a++; }
  });
  for (; a < arrows.length; a++){ const w = arrows[a]; put('a' + a, 0, () => { w.className = 'fi-to'; }); }
  const L = H.lead; put('lead', !!L, v => { lead.classList.toggle('on', v); }); put('lhot', !!(L && L.hot), v => { lead.classList.toggle('hot', v); ring.classList.toggle('hot', v); });
  if (L){ at(lead, L.x, L.y); const dx = L.fx - L.x, dy = L.fy - L.y, n = Math.hypot(dx, dy), k = n - 13 - L.fr; put('ln', k > 8, v => { line.style.opacity = v ? '' : 0; }); if (k > 8) at(line, L.x + dx / n * 13, L.y + dy / n * 13, ' rotate(' + Math.atan2(dy, dx).toFixed(3) + 'rad) scaleX(' + k.toFixed(1) + ')'); } else put('ln', false, () => { line.style.opacity = 0; });
  hits.forEach((e, i) => { const h = H.hits[i]; e.style.opacity = h ? h.t.toFixed(2) : 0; if (h) e.style.transform = 'rotate(' + h.ang.toFixed(2) + 'rad)'; });
  tick.style.opacity = H.mark.toFixed(2); put('kill', !!H.kill, v => tick.classList.toggle('kill', v));
}

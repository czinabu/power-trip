// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHAT YOU READ WHILE FLYING (flight/flight.js): the crosshair where the nose points, with the speed and the boost as two
   arcs round it, the course (a ring on it, or an arrow at the screen's edge toward it), and one line at a time under them
   that says what the next key does. The fight's own HUD is put away meanwhile (body.flying, styles/flight.css). */

import { pad } from '../engine/gamepad.js';
import { PAD_GLYPHS } from '../data/gamepad.js';
import { keyText } from '../engine/rebind.js';
import { nice } from './hub-cards.js';

const el = document.createElement('div'); el.id = 'flight'; el.hidden = true;
const arc = (r, a, b) => { const p = (d) => [100 + r * Math.cos(d * Math.PI / 180), 100 + r * Math.sin(d * Math.PI / 180)].map(v => v.toFixed(1)).join(' '); return 'M' + p(a) + ' A' + r + ' ' + r + ' 0 0 ' + (b > a ? 1 : 0) + ' ' + p(b); };
const L = arc(74, 160, 232), R = arc(74, 20, -52);   // (nothing under the crosshair: that is where the ship is)
el.innerHTML = '<div class="fl-course"><i></i><b></b></div><div class="fl-arrow"><i></i><b></b></div>' +
  '<div class="fl-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><path class="bk" d="' + L + '"/><path class="bk" d="' + R + '"/><path class="fl-sp" pathLength="100" d="' + L + '"/><path class="fl-bo" pathLength="100" d="' + R + '"/>' +
    '<path class="fl-x" d="M100 86v8M100 106v8M86 100h8M106 100h8"/><circle class="fl-st" cx="100" cy="100" r="3.2"/></svg><span class="fl-v"></span></div>' +
  '<div class="fl-say" aria-live="polite"></div><div class="fl-name" aria-live="polite"></div><div class="fl-talk" aria-live="polite"><b></b><span></span></div><div class="fl-keys"></div><div class="fl-flash"></div>';
document.body.appendChild(el);
const veil = document.createElement('div'); veil.id = 'flightveil'; document.body.appendChild(veil);
const $ = (c) => el.querySelector('.' + c), E = { course: $('fl-course'), arrow: $('fl-arrow'), ring: $('fl-ring'), sp: $('fl-sp'), bo: $('fl-bo'), st: $('fl-st'), v: $('fl-v'), say: $('fl-say'), name: $('fl-name'), keys: $('fl-keys'), flash: $('fl-flash') };
E.cn = E.course.querySelector('b'); E.an = E.arrow.querySelector('b');

const was = {};
const put = (k, v, f) => { if (was[k] !== v){ was[k] = v; f(v); } };   // (the page is touched only when something changed)
// a key's name, as this player presses it: [the key, the controller's button]
const one = (t) => '<kbd>' + t + '</kbd>';
const cap = (k, p) => pad.active ? p.split(' ').map(q => one((PAD_GLYPHS[pad.family] || PAD_GLYPHS.xbox)[q] || q)).join('') : k.split(' ').map(q => one(keyText(q))).join('');
const KEYS = [['W S', 'LS', 'Throttle'], ['A D', 'LS', 'Slide'], ['SHIFT', 'RT', 'Boost'], ['X', 'X', 'Brake'], ['RMB', 'LT', 'Drift'], ['Q E', 'LB RB', 'Roll'], ['M', 'Y', 'Map'], ['G', 'B', 'Leave the helm']];
const TRIP_KEYS = [...KEYS.slice(0, 6), ['G', 'B', 'Skip to the landing']];   // (a flight the story asks for: its course is set)
const FIGHT_KEYS = [['LMB', 'RT', 'Fire'], ['W S', 'LS', 'Throttle'], ['SHIFT', 'A', 'Boost'], ['RMB', 'LT', 'Drift'], ['Q E', 'LB RB', 'Roll'], ['X', 'X', 'Brake'], ['R', 'Y', 'Pick a target'], ['G', 'B', 'Leave the helm']];

export const hudUp = (on) => { el.hidden = !on; document.body.classList.toggle('flying', on); for (const k in was) delete was[k]; E.name.className = 'fl-name'; if (on) E.keys.innerHTML = ''; };
export const veilUp = (on) => veil.classList.toggle('on', on);
/* k: how much of the screen it takes; col: a cloud's colour, not the jump's white */
export const flash = (k, col = '') => { put('flashc', col, v => { E.flash.style.background = v; }); put('flash', Math.round(k * 50) / 50, v => { E.flash.style.opacity = v; }); };
/* a world's name, on arriving over it */
export function showName(name){ E.name.textContent = nice(name); E.name.classList.remove('on'); void E.name.offsetWidth; E.name.classList.add('on'); }

/* somebody talking on the way: { who, say }, or null */
export function drawTalk(l){ const e = $('fl-talk'); if (l){ e.firstChild.textContent = nice(l.who); e.lastChild.textContent = l.say; } e.classList.toggle('on', !!l); }

/* s: { key, pad, t, or: a second of the same beside it } */
function sayLine(s){
  const dev = pad.active ? pad.family : 'keys';
  put('say', s ? (s.key || '') + s.t + (s.or ? s.or.t : '') + dev : '', () => { const all = s ? (s.or ? [s, s.or] : [s]) : []; E.say.innerHTML = all.map(o => (o.key ? cap(o.key, o.pad) : '') + '<span></span>').join(''); E.say.querySelectorAll('span').forEach((e, i) => { e.textContent = all[i].t; }); E.say.classList.toggle('on', !!s); });
}
/* H: { nose: {x, y} (px), stick, speed 0..1.8, ms, boost 0..1, spent, course: null | { x, y, on (in view), ang, name, col, ready, near 0..1 }, say: null | { key, pad, t }, quiet (nothing but the flash, and `say` if there is one), keys (show them all), corner (her wing is where the keys are: put them away), fight (the keys a fight needs, flight/fight.js) } */
export function drawHud(H){
  put('quiet', !!H.quiet, v => el.classList.toggle('quiet', v)); put('only', !!(H.quiet && H.say), v => el.classList.toggle('only', v)); if (H.quiet){ if (H.say) sayLine(H.say); return; }
  E.ring.style.transform = 'translate(' + H.nose.x.toFixed(1) + 'px,' + H.nose.y.toFixed(1) + 'px) scale(' + Math.max(0.7, Math.min(1.4, innerHeight / 900)).toFixed(3) + ')';
  put('sp', Math.round(Math.min(1, H.speed / 1.8) * 100), v => { E.sp.style.strokeDasharray = v + ' 200'; });
  put('bo', Math.round(H.boost * 100), v => { E.bo.style.strokeDasharray = v + ' 200'; });
  put('spent', H.spent, v => E.bo.classList.toggle('out', v));
  put('st', (100 + H.stick.x * 32).toFixed(1) + ' ' + (100 + H.stick.y * 32).toFixed(1), v => { const [x, y] = v.split(' '); E.st.setAttribute('cx', x); E.st.setAttribute('cy', y); });
  put('v', Math.round(H.ms), v => { E.v.textContent = v; });
  const C = H.course, seen = C && C.on, off = C && !C.on;
  put('seen', !!seen, v => E.course.classList.toggle('on', v)); put('off', !!off, v => E.arrow.classList.toggle('on', v));
  if (C){
    put('name', C.name, v => { E.cn.textContent = E.an.textContent = nice(v); }); put('col', C.col, v => el.style.setProperty('--gc', v));
    put('ready', C.ready, v => { E.course.classList.toggle('set', v); E.ring.classList.toggle('set', v); });
    if (seen) E.course.style.transform = 'translate(' + C.x.toFixed(1) + 'px,' + C.y.toFixed(1) + 'px)';
    else { E.arrow.style.transform = 'translate(' + C.x.toFixed(1) + 'px,' + C.y.toFixed(1) + 'px)'; E.arrow.firstChild.style.transform = 'rotate(' + C.ang.toFixed(2) + 'rad)'; }
  } else put('ready', false, () => { E.course.classList.remove('set'); E.ring.classList.remove('set'); });
  put('clear', !!H.corner, v => { E.keys.style.visibility = v ? 'hidden' : ''; });
  sayLine(H.say); const dev = pad.active ? pad.family : 'keys';
  put('keys', (H.keys ? 'all' : 'few') + dev + !!H.fight + !!H.trip, () => { E.keys.innerHTML = (H.fight ? FIGHT_KEYS : H.trip ? TRIP_KEYS : KEYS).slice(H.keys ? 0 : 6).map(([k, p, t]) => '<span>' + cap(k, p) + t + '</span>').join(''); });
}

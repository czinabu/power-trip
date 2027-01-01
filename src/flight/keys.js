// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HANDS ON THE STICK (flight/flight.js): the mouse, the keys and a controller while a ship is being flown. Its listeners
   sit on the window ahead of the fight's own (engine/input.js), right behind the player's own keys (engine/rebind.js: a moved
   key arrives here under the game's name for it), and keep everything they take to themselves. Pausing (Tab, Esc) and typing
   go by untouched. Main.js brings this in second of all, so it leans on nothing but the game's state; the controller is in
   flight/pad.js.
     hands   what is held right now: { thr, x, y, roll, boost, brake, drift } as flight/model.js wants it, and fire
     flown   { stick, canvas, live() (she can be flown this moment), act(name) (a press: map, go, leave, pick) }, set by flight/flight.js */

import { G, shared } from '../state.js';
import { FLY } from '../data/flight.js';
import { handMove } from '../engine/mouse-clean.js';

export const flown = { on: false, stick: null, canvas: null, live: () => false, act: () => {} };
const held = new Set();
export const padHeld = { on: false, thr: 0, x: 0, y: 0, roll: 0, boost: false, brake: false, drift: false, fire: false };
const KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e', 'c', 'x', ' ', 'shift']);
const ACTS = { m: 'map', f: 'go', g: 'leave', r: 'pick' };

export const hands = { thr: 0, x: 0, y: 0, roll: 0, boost: false, brake: false, drift: false, fire: false };
export function readHands(){
  const k = (a) => held.has(a) ? 1 : 0, P = padHeld;
  hands.thr = k('w') - k('s') || P.thr; hands.x = k('d') - k('a') || P.x; hands.y = k(' ') - k('c') || P.y; hands.roll = k('q') - k('e') || P.roll;
  hands.boost = held.has('shift') || P.boost; hands.brake = held.has('x') || P.brake; hands.drift = held.has('rmb') || P.drift; hands.fire = held.has('lmb') || P.fire;
  return hands;
}
export function dropHands(){ held.clear(); Object.assign(padHeld, { on: false, thr: 0, x: 0, y: 0, roll: 0, boost: false, brake: false, drift: false, fire: false }); }

const typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
const mine = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
window.addEventListener('keydown', (e) => {
  if (!flown.on || typing(e)) return;
  const k = e.key.toLowerCase();
  if (k === 'm' && !e.repeat && flown.act('unmap')){ mine(e); return; }   // (M again puts the map away)
  if (!flown.live() || k === 'escape' || k === 'tab' || /^f\d+$/.test(k) || e.metaKey || (e.ctrlKey && k !== 'control')) return;
  mine(e);
  if (KEYS.has(k)) held.add(k); else if (ACTS[k] && !e.repeat) flown.act(ACTS[k]);
}, true);
window.addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()), true);
window.addEventListener('blur', dropHands);
window.addEventListener('mousemove', (e) => {
  if (!flown.on || !flown.live()) return;
  e.stopImmediatePropagation();
  if (document.pointerLockElement !== flown.canvas && !shared.lockFallback) return;
  const S = flown.stick, k = G.mouseSens / FLY.mouse, m = handMove(e); S.x += m.x * k; S.y += m.y * k;
  const r = Math.hypot(S.x, S.y); if (r > 1){ S.x /= r; S.y /= r; }
}, true);
window.addEventListener('mousedown', (e) => {
  if (!flown.on || !flown.live() || (e.target && e.target.closest && e.target.closest('#hubpanel,#overlay'))) return;
  mine(e);
  if (document.pointerLockElement !== flown.canvas && !shared.lockFallback){ try { const p = flown.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch(x){} return; }
  if (e.button === 2) held.add('rmb'); else if (e.button === 0) held.add('lmb');
}, true);
window.addEventListener('mouseup', (e) => { if (e.button === 2) held.delete('rmb'); else if (e.button === 0) held.delete('lmb'); }, true);
window.addEventListener('wheel', (e) => { if (flown.on && flown.live()) e.stopImmediatePropagation(); }, { capture: true, passive: true });

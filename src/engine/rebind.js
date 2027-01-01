// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR OWN KEYS: Settings · KEYS AND BUTTONS (ui/binds-ui.js). The game keeps answering to its own keys (engine/input.js); a
// key you picked is turned into the one the game knows before anything else hears it, the way a controller's buttons are
// (engine/gamepad.js). So every mode and every listener follows, with no list to keep.
//   · Two actions never share a key: putting one on a key that is taken swaps the two.
//   · Only in play. Menus, text boxes and story scenes keep the keyboard as it is.
//   · A controller's buttons swap the same way, and what LB + the button does goes with it.
// Imported early by main.js: its listeners have to be the first on the window.

import { G } from '../state.js';
import { SHARED_KEYS, HERO_KEYS, FIXED_KEYS } from '../data/key-binds.js';

const HEROES = Object.keys(HERO_KEYS);
const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : {}; } catch(e){ return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} };

/* ---------- the tables: for each hero, the game's key → the one you press (only what was moved) ---------- */
export const actionsOf = (hero) => [...SHARED_KEYS, ...HERO_KEYS[hero]];
const isShared = (own) => SHARED_KEYS.some(a => a[0] === own);
function clean(raw, ok){   // (a saved table is kept only if no two entries share a key)
  const out = {};
  for (const h of HEROES){
    out[h] = {};
    const t = raw[h]; if (!t || typeof t !== 'object') continue;
    for (const k in t) if (ok(h, k) && typeof t[k] === 'string' && t[k] !== k) out[h][k] = t[k];
    if (new Set(Object.values(out[h])).size !== Object.keys(out[h]).length) out[h] = {};
  }
  return out;
}
let keysT = clean(read('sw_keybinds'), (h, k) => actionsOf(h).some(a => a[0] === k));
let padsT = clean(read('sw_padbinds'), () => true);
const pressedFor = (T, hero, own) => T[hero][own] || own;
// what a press means: the game's own name for it, or null for a key whose job has moved away
function meaning(T, hero, p){
  const t = T[hero];
  for (const own in t) if (t[own] === p) return own;
  return p in t ? null : p;
}
export const keyFor = (own, hero = G.hero) => pressedFor(keysT, hero, own);
export const padFor = (own, hero = G.hero) => pressedFor(padsT, hero, own);
export const keyMeans = (p, hero = G.hero) => meaning(keysT, hero, p);   // (a physical key or 'm0'.. → the game's key it stands for)
export const padMeans = (p, hero = G.hero) => meaning(padsT, hero, p);
export const keysMoved = (hero = G.hero) => Object.keys(keysT[hero]).length > 0;
function put(T, hero, own, p){
  const t = T[hero], was = pressedFor(T, hero, own), other = meaning(T, hero, p);
  const set = (k, v) => { if (v === k) delete t[k]; else t[k] = v; };
  set(own, p);
  if (other && other !== own && (T === padsT || actionsOf(hero).some(a => a[0] === other))) { set(other, was); return other; }
  return null;
}
export const keyTaken = (p) => FIXED_KEYS[p] || null;
// put an action on a key: the action it swapped with, if any
export function bindKey(hero, own, p){
  let swapped = null;
  for (const h of isShared(own) ? HEROES : [hero]){ const o = put(keysT, h, own, p); if (h === hero) swapped = o; }
  write('sw_keybinds', keysT); changed();
  return swapped;
}
export function bindPad(hero, own, p){ const o = put(padsT, hero, own, p); write('sw_padbinds', padsT); changed(); return o; }
export function resetBinds(){ keysT = clean({}, () => true); padsT = clean({}, () => true); write('sw_keybinds', keysT); write('sw_padbinds', padsT); changed(); }
const changed = () => window.dispatchEvent(new Event('binds-changed'));

/* ---------- names ---------- */
const NAMES = { ' ': 'SPACE', control: 'CTRL', m0: 'LMB', m1: 'MMB', m2: 'RMB', m3: 'MOUSE 4', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', capslock: 'CAPS', backspace: 'BKSP', delete: 'DEL', insert: 'INS', pageup: 'PGUP', pagedown: 'PGDN' };
export const keyName = (p) => NAMES[p] || p.toUpperCase();
const OWN = { space: ' ', lmb: 'm0', mmb: 'm1', rmb: 'm2', ctrl: 'control', 'l-ctrl': 'control' };
// a prompt written for the game's own keys ('W · SPACE', 'HOLD C', 'RMB+LMB'), said in yours
export function keyText(text, hero = G.hero){
  if (!keysMoved(hero)) return text;
  const one = (tok) => {
    if (tok.length > 1 && tok.includes('+')) return tok.split('+').map(one).join('+');
    const own = OWN[tok.toLowerCase()] || tok.toLowerCase();
    return keysT[hero][own] ? keyName(keysT[hero][own]) : tok;
  };
  return text.split(' ').map(one).join(' ');
}
// the same inside a sentence: only what reads as a key there (capitals, and never the word 'A' or a number)
export const keyProse = (text, hero = G.hero) => keysMoved(hero) ? text.replace(/\b(RMB|LMB|MMB|SHIFT|SPACE|ALT|[B-HJ-Z])\b(?!['’-])/g, (m) => keyText(m, hero)) : text;

/* ---------- listening ---------- */
let asking = null;   // the settings page is waiting for a key: it hears the next one and nobody else does
export function askKey(fn){ asking = fn; }
const down = new Map();   // what is held now → the game's key it stands for (null: nothing)
export const heldAs = (own) => { for (const v of down.values()) if (v === own) return true; return false; };

const isOpen = (id) => { const el = document.getElementById(id); return !!el && el.classList.contains('open'); };
const inPlay = () => G.mode === 'play' && !G.paused && !G.skillSelect && !G.cutscene && !G.cardUp && !G.sbPlan && !isOpen('sandbox') && !isOpen('zonemap');
const typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
const SENT = { shift: 'Shift', alt: 'Alt', control: 'Control' };
function send(own, on, repeat){
  const e = own.length === 2 && own[0] === 'm' ? new MouseEvent(on ? 'mousedown' : 'mouseup', { button: +own[1], bubbles: true, cancelable: true })
    : new KeyboardEvent(on ? 'keydown' : 'keyup', { key: SENT[own] || own, repeat: !!repeat, bubbles: true, cancelable: true });
  e.byHand = true;   // (a real press under another name, not a controller's: engine/input.js)
  document.dispatchEvent(e);
}
const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
function press(e, id, p){
  if (asking){ stop(e); if (!e.repeat){ const fn = asking; asking = null; fn(p); } return; }
  if (typing(e)) return;
  const map = isOpen('zonemap') && meaning(keysT, G.hero, p) === 'm';   // (the map's own key closes it, too)
  if (!down.has(id) && !((inPlay() || map) && keysMoved())) return;
  const own = down.has(id) ? down.get(id) : meaning(keysT, G.hero, p);
  if (own === p) return;
  stop(e); down.set(id, own);
  window.dispatchEvent(new Event('hands-on'));   // the keyboard and mouse are what's being played with (engine/gamepad.js)
  if (own) send(own, true, e.repeat);
}
function letGo(e, id){
  if (!down.has(id)) return;
  const own = down.get(id); down.delete(id);
  stop(e);
  if (own) send(own, false);
}
const mouseOf = (e) => 'm' + Math.min(3, e.button);
window.addEventListener('keydown', (e) => { if (e.isTrusted) press(e, e.code || e.key, e.key.toLowerCase()); }, true);
window.addEventListener('keyup', (e) => { if (e.isTrusted) letGo(e, e.code || e.key); }, true);
window.addEventListener('mousedown', (e) => { if (e.isTrusted) press(e, mouseOf(e), mouseOf(e)); }, true);
window.addEventListener('mouseup', (e) => { if (e.isTrusted) letGo(e, mouseOf(e)); }, true);
window.addEventListener('blur', () => down.clear());

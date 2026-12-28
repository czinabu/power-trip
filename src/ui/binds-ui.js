// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SETTINGS · KEYS AND BUTTONS: every action of a hero with the key (or controller button) it is on. Pick one, press the new key.
// What that does, and why two actions never share a key: engine/rebind.js. The list of actions: data/key-binds.js.
import { G } from '../state.js';
import { actionsOf, askKey, bindKey, bindPad, keyFor, keyName, keyTaken, padFor, resetBinds } from '../engine/rebind.js';
import { SHARED_KEYS, FIXED_PADS } from '../data/key-binds.js';
import { PAD_BINDS, PAD_BUTTONS, PAD_GLYPHS } from '../data/gamepad.js';
import { pad, padHooks } from '../engine/gamepad.js';
import { veil } from '../game/not-yet.js';
import { heroName } from '../game/wardrobe.js';
import { explain } from './settings-tabs.js';

const box = document.getElementById('binds'), panel = document.getElementById('settings');
let hero = 'jedi', dev = 'kb', asked = null;
const glyph = (b) => PAD_GLYPHS[pad.family][b];
const padRows = () => PAD_BUTTONS.filter(b => !FIXED_PADS.includes(b) && PAD_BINDS[hero].base[b])
  .map(b => { const lb = PAD_BINDS[hero].lb[b] && veil(PAD_BINDS[hero].lb[b].label); return [b, veil(PAD_BINDS[hero].base[b].label) + (lb ? ' · with ' + glyph('LB') + ': ' + lb : '')]; });
const rowsNow = () => dev === 'kb' ? actionsOf(hero).map(([k, n]) => [k, veil(n)]).filter(a => a[1]) : padRows();   // (no key for what the story hasn't shown yet: game/not-yet.js)
const nameOf = (own) => (rowsNow().find(a => a[0] === own) || [])[1] || '';
const on = (own) => dev === 'kb' ? keyName(keyFor(own, hero)) : glyph(padFor(own, hero));
const TIP = { kb: 'Pick this, then press the key or mouse button you want. If something else is on that key, the two swap. Esc cancels.',
  pad: 'Pick this, then press the button you want on the controller. The two buttons swap, with what they do while the left bumper is held. The menu button cancels.' };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export function renderBinds(){
  box.textContent = '';
  const seg = (list, at, key) => { const s = el('div', 'bd-seg'); for (const [v, n] of list){ const b = el('div', 'bd-t' + (v === at ? ' on' : ''), n); b.dataset[key] = v; s.appendChild(b); } return s; };
  const head = el('div', 'bd-head');
  head.append(seg([['jedi', 'JEDI'], ['mando', 'MANDALORIAN'], ['trooper', heroName('trooper')]], hero, 'bhero'), seg([['kb', 'KEYBOARD'], ['pad', 'CONTROLLER']], dev, 'bdev'));
  box.appendChild(head);
  const list = el('div', 'bd-list');
  for (const [own, name] of rowsNow()){
    const r = el('div', 'setpill bind' + (on(own) !== (dev === 'kb' ? keyName(own) : glyph(own)) ? ' moved' : ''), name);
    r.dataset.own = own; r.dataset.tip = TIP[dev] + (dev === 'kb' && SHARED_KEYS.some(a => a[0] === own) ? ' This one is the same for every hero.' : '');
    r.appendChild(el('kbd', '', on(own)));
    list.appendChild(r);
  }
  box.appendChild(list);
  const back = el('div', 'setpill bd-reset', 'Put every key and button back'); back.dataset.tip = 'Every hero, keyboard and controller, back to the keys the game came with. Nothing else changes.';
  box.appendChild(back);
}
function finish(words){
  const own = asked; if (!own) return;
  asked = null; askKey(null); if (padHooks.own === padAnswer) padHooks.own = null;
  renderBinds();
  const r = [...box.querySelectorAll('.bind')].find(x => x.dataset.own === own);
  if (r){ explain(r, words || r.dataset.tip); if (r.scrollIntoView) r.scrollIntoView({ block: 'nearest' }); if (pad.active) document.dispatchEvent(new CustomEvent('pad-focus', { detail: r })); }
}
const said = (own, other) => nameOf(own) + ' is now on ' + on(own) + '.' + (other && nameOf(other) ? ' ' + nameOf(other) + ' moved to ' + on(other) + '.' : '');
function ask(r){
  if (asked) finish();
  asked = r.dataset.own;
  r = [...box.querySelectorAll('.bind')].find(x => x.dataset.own === asked);
  r.classList.add('asking'); r.querySelector('kbd').textContent = dev === 'kb' ? 'PRESS A KEY' : 'PRESS A BUTTON';
  explain(r, TIP[dev]);
  if (dev === 'pad') padHooks.own = padAnswer;
  askKey(keyAnswer);
}
function keyAnswer(p){
  if (/^m\d$/.test(p)){ const eat = (e) => { e.stopImmediatePropagation(); e.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 350); }   // (the click that answers isn't one on the page)
  if (p === 'escape' || dev === 'pad') return finish();
  const own = asked;
  if (keyTaken(p)) return finish(keyName(p) + ' always stays on ' + keyTaken(p) + '. Pick another key.');
  const other = bindKey(hero, own, p);
  finish(said(own, other));
}
function padAnswer(btn, down){
  const i = PAD_BUTTONS.findIndex((_, n) => down(n));
  if (i < 0) return true;
  const b = PAD_BUTTONS[i], own = asked;
  if (b === 'MENU') finish();
  else if (FIXED_PADS.includes(b)) finish(glyph(b) + ' always opens the second set of powers. Pick another button.');
  else { const other = bindPad(hero, own, b); finish(said(own, other)); }
  return true;
}
box.addEventListener('click', (e) => {
  e.stopPropagation();
  const t = e.target.closest('.bd-t'), r = e.target.closest('.bind');
  if (t){ if (asked) finish(); if (t.dataset.bhero) hero = t.dataset.bhero; else dev = t.dataset.bdev; renderBinds(); explain(box.querySelector('.bind')); }
  else if (r) ask(r);
  else if (e.target.closest('.bd-reset')) resetBinds();
});
// closed or turned away from while it waits: it stops waiting
let wasOpen = false;
new MutationObserver(() => {
  const open = panel.classList.contains('open'); if (open === wasOpen) return; wasOpen = open;
  if (!open) finish(); else { hero = G.hero; dev = pad.active ? 'pad' : 'kb'; renderBinds(); }
}).observe(panel, { attributes: true, attributeFilter: ['class'] });
document.addEventListener('settings-tab', () => finish());
window.addEventListener('binds-changed', () => { if (!asked) renderBinds(); });

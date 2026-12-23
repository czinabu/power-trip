// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A SETTING THAT STEPS THROUGH CHOICES: a click on its row in Settings (id + 'ctl', its value in id + 'val') moves to the next
// one. Kept on this device under `save`, and in G[key] for the game to read. apply() runs on every change.
import { G } from '../state.js';

const rows = [];
export function choiceRow({ key, save, choices, dflt, id, apply }){
  const row = { key, choices, reset: () => set(dflt), set };
  function set(v, quiet){
    G[key] = choices.includes(v) ? v : dflt;
    if (!quiet) try { localStorage.setItem(save, G[key]); } catch(e){}
    for (const sv of document.querySelectorAll('#' + id + 'val,[data-choice="' + key + '"] .setval')) sv.textContent = G[key].toUpperCase();
    if (apply) apply(G[key]);
  }
  let v; try { v = localStorage.getItem(save); } catch(e){}
  set(v, true);
  const el = document.getElementById(id + 'ctl');
  if (el) el.addEventListener('click', (e) => { e.stopPropagation(); nextChoice(key); });
  rows.push(row);
  return row;
}
export function nextChoice(key){ const r = rows.find(x => x.key === key); r.set(r.choices[(r.choices.indexOf(G[key]) + 1) % r.choices.length]); }
export const resetChoices = () => rows.forEach(r => r.reset());

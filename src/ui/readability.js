// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// READABILITY: how big the words on screen are, what sits behind a subtitle, and how much of the HUD shows.
//
//  · THE HUD GROWS WITH THE SCREEN. Its boxes are laid out in the px of a 720p screen; --ui (styles/readable.css) scales them
//    up from there, so a label covers the same share of a 1080p, 1440p or 4K screen. SCREEN TEXT multiplies that.
//  · SUBTITLES have their own size (--sub) and backing (--sub-bg), in play (game/story.js) and in story scenes (game/cutscene.js).
//  · SCREEN ELEMENTS and BUTTON HINTS: ui/hud-show.js reads G.hudLevel and G.hints. DAMAGE NUMBERS: ui/quiet.js.
//
// The settings are the one panel every mode opens, so a change holds everywhere at once. Saved on this device.

import { G } from '../state.js';
import { choiceRow } from './choice-row.js';

export const READ = {
  base: [1370, 770],                                          // px: a screen this big or smaller draws the HUD at 1×
  room: [1000, 560],                                          // px per 1× a bigger SCREEN TEXT must leave: never past what the screen can hold
  text: { small: 0.85, medium: 1, large: 1.2, largest: 1.4 },
  sub: { small: 0.8, medium: 1, large: 1.25, largest: 1.5 },
  back: { off: 0, light: 0.72, solid: 0.94 },
};
const root = document.documentElement, $ = (id) => document.getElementById(id);
let ui = 1;
export const uiScale = () => ui;
export function measureUi(W = innerWidth, H = innerHeight){
  const base = Math.max(1, Math.min(W / READ.base[0], H / READ.base[1]));
  const most = Math.max(1, Math.min(W / READ.room[0], H / READ.room[1]));
  return Math.round(Math.min(most, base * READ.text[G.textSize || 'medium']) * 100) / 100;
}
export function applyReadability(){
  ui = measureUi();
  root.style.setProperty('--ui', ui);
  root.style.setProperty('--sub', READ.sub[G.subSize || 'medium']);
  root.style.setProperty('--sub-bg', READ.back[G.subBack || 'light']);
  document.body.dataset.subback = G.subBack || 'light';
  // a story scene's two rows and a name, against the 11% bar they sit in (styles/readable.css .cs-line): too big for it, they get a plate
  document.body.classList.toggle('sub-tall', Math.max(17, innerHeight * 0.029) * READ.sub[G.subSize || 'medium'] * 3.2 > innerHeight * 0.1);
}

const seen = (key) => (v) => { const p = $('readprev'); if (p) p.dataset[key.toLowerCase()] = v; applyReadability(); };
for (const [key, save, choices, dflt, id] of [
  ['subSize', 'sw_subsize', Object.keys(READ.sub), 'medium', 'subsize'],
  ['subBack', 'sw_subback', Object.keys(READ.back), 'light', 'subback'],
  ['textSize', 'sw_textsize', Object.keys(READ.text), 'medium', 'textsize'],
  ['hudLevel', 'sw_hudlevel', ['full', 'smart', 'minimal'], 'smart', 'hudlevel'],
  ['hints', 'sw_hints', ['auto', 'always', 'off'], 'auto', 'hints'],
  ['dmgNumbers', 'sw_dmgnumbers', ['auto', 'always', 'off'], 'auto', 'dmgnum'],   // (ui/quiet.js)
]) choiceRow({ key, save, choices, dflt, id, apply: seen(key) });
applyReadability();
addEventListener('resize', applyReadability);

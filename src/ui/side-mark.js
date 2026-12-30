// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHICH WAY THAT WENT: the moment a choice or a deed counts for light or dark, the screen says so. One word (LIGHT or DARK for
// the Jedi, HONOUR or RUTHLESS for the Mandalorian, MERCY or RUTHLESS for the trooper: data/alignment.js ALIGN_WORDS), and
// under it the profile's own meter, dark on the left, with the mark sliding from where you stood to where you stand now.
//   a CHOICE   the big one: the edges of the screen take the side's colour for a moment, and it is heard
//   a DEED     (a yielded foe spared or struck down) small and short, the fight goes on under it
// It comes the moment it is answered, and at the meter's end too, where the mark has nowhere left to go. It sits on
// the page itself and not in the HUD, so it shows over a scene, a card, the results and a kill cam alike. Every mode, each
// co-op player's own. game/alignment.js calls it; styles/heroes/side-mark.css draws it.

import { G, recordOf } from '../state.js';
import { ALIGN, ALIGN_WORDS } from '../data/alignment.js';
import { S } from '../audio/sfx.js';

// the two ends' names for a hero, as the story being told has them (CROSSED OUT has its own for the same body)
export const wordsFor = (h) => ALIGN_WORDS[recordOf(h)] || ALIGN_WORDS.jedi;
// BEFORE the answer: the same word on each option that would move the meter (the choice cards, the plates in a scene and over a
// beaten boss, the SPARE prompt). '' for one that moves nothing
export const sideTag = (side, hero = G.hero) => side ? '<em class="sm-tag ' + side + '" data-hero="' + hero + '">' + wordsFor(hero)[side] + '</em>' : '';

export const SIDE_MARK = {
  choice: 2.8,   // s a choice's stays up
  deed: 1.6,     // s a deed's does
  slide: 350,    // ms before the mark moves off from where you stood
};
let el = null, offT = 0, slideT = 0, bigEnd = 0;
const pct = (a) => (a + ALIGN.max) / (2 * ALIGN.max) * 100;

function build(){
  el = document.createElement('div');
  el.id = 'sidemark'; el.setAttribute('role', 'status');
  el.innerHTML = '<div class="sm-edge"></div><div class="sm-in"><b></b><div class="sm-bar"><i class="sm-mid"></i><i class="sm-way"></i><i class="sm-dot"></i></div></div>';
  document.body.appendChild(el);
}
// side: 'light' | 'dark' · from, to: the meter before and after (-100..100) · deed: the small one
export function sideMark(side, hero, from, to, deed = false){
  if (!el) build();
  const now = performance.now(), W = wordsFor(hero), small = deed && now > bigEnd;   // (a deed right on top of a choice doesn't cut it short)
  const s = small ? SIDE_MARK.deed : SIDE_MARK.choice, dot = el.querySelector('.sm-dot'), way = el.querySelector('.sm-way');
  if (!small) bigEnd = now + s * 1000;
  clearTimeout(offT); clearTimeout(slideT);
  el.dataset.hero = hero;
  el.className = side + (small ? ' small' : '');
  el.style.setProperty('--flash', Math.min(1, G.flashScale ?? 1));   // (Settings · FLASHES)
  el.querySelector('b').textContent = W[side];
  dot.style.left = pct(from) + '%';
  way.style.left = pct(from) + '%'; way.style.width = '0';
  void el.offsetWidth;   // (from here it animates, also when one was still up)
  el.classList.add('on');
  slideT = setTimeout(() => { dot.style.left = pct(to) + '%'; way.style.left = pct(Math.min(from, to)) + '%'; way.style.width = Math.abs(pct(to) - pct(from)) + '%'; }, SIDE_MARK.slide);
  offT = setTimeout(() => el.classList.remove('on'), s * 1000);
  if (S.side) S.side(side, small);
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHOSE POWERS, on the profile's OVERVIEW: for whoever has been on both sides (game/side-pick.js), which half of each pair they take into every
// mode but a story of their own. Nothing here before that, not even a lock: it would say how a story goes.

import { addHomeTile } from './profile-ui.js';
import { bothSides, sideOf, pickSide, sideFree } from '../game/side-pick.js';
import { saveProfiles } from '../game/profile.js';

const SETS = [['light', 'JEDI', 'Barrier, Mend, Judgement, and three in the air.'], ['dark', 'SITH', 'Dread, Drain, Lightning, and the Choke.']];
function tile(h){
  if (!bothSides(h)) return '';
  const on = sideOf(h), free = sideFree();
  return '<div class="pf-tile pf-side" data-of="' + h + '"><h4>WHOSE POWERS</h4><div class="pf-sides">' +
    SETS.map(([id, nm]) => '<span class="btn' + (id === on ? ' on' : '') + '" role="radio" tabindex="0" aria-checked="' + (id === on) + '" data-side="' + id + '">' + nm + '</span>').join('') +
    '</div><p class="pf-rline">' + SETS.find(s => s[0] === on)[2] + '</p><p class="pf-note">' + (free ? 'The same keys and the same mastery, in every mode but a story, which has its own.' : 'You can change this between runs, or at home.') + '</p></div>';
}
addHomeTile(tile);
const pick = (e) => {
  const b = e.target.closest && e.target.closest('[data-side]'), t = b && b.closest('.pf-side'); if (!t) return;
  e.preventDefault(); if (pickSide(t.dataset.of, b.dataset.side, saveProfiles)){ const id = b.dataset.side, up = t.parentNode; t.outerHTML = tile(t.dataset.of); const n = up.querySelector('.pf-side [data-side="' + id + '"]'); if (n) n.focus({ preventScroll: true }); }
};
const panel = document.getElementById('profile');
panel.addEventListener('click', pick); panel.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') pick(e); });

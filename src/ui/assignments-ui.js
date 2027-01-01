// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ASSIGNMENTS AND PLACES, shown (data/assignments.js, data/places.js; dealt in game/assignments.js):
//   assignShelf()     the head of the MISSIONS page: the one in hand with its three missions, or the three to pick from
//   stepTag, goalRows the tag on a mission's card, and the rows in its panel: what the assignment asks of it, how its place stands
//   chargeStrip()     the results screen: what this win did for the assignment in hand
//   placeStrip()      ...and, under the medals, how much nearer they brought the place's finish
//   chapterCharge()   a corner note when a campaign chapter's mission counted
// The look: styles/heroes/assignments.css, on the hero's --hx-* tokens.

import { G } from '../state.js';
import { WORTH } from '../data/payoff.js';
import { CALLED, ASKS } from '../data/assignments.js';
import { PLACES } from '../data/places.js';
import { partOf } from '../data/hero-benches.js';
import { missionById } from '../data/arcade.js';
import { missionTitle } from '../game/mission.js';
import { storyWords } from '../game/choices.js';
import { track } from '../game/profile.js';
import { payoff } from '../game/payoff.js';
import { heldAssignment, assignmentOffers, assignmentById, takeAssignment, dropAssignment, shuffleAssignments, assignmentsDone } from '../game/assignments.js';
import { placeAt, inPlace } from '../game/next-up.js';
import { upToast } from '../game/upgrades.js';
import { svgIcon } from './icons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nice = (id, hero) => missionTitle(id, hero).toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase());
const list = (names) => names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] || '';
const pct = (f) => (Math.max(0, Math.min(1, f)) * 100).toFixed(1) + '%';

/* ---------- the head of the Missions page ---------- */
const said = (a) => '<div class="as-from">' + esc(storyWords(a.from)) + '</div><h4>' + esc(a.title) + '</h4><p>' + esc(a.line) + '</p>';
const pays = () => '+' + WORTH.assignment + ' ' + track().unit;
let asking = false;   // HAND IT BACK pressed once, with something done: it asks again
export function assignShelf(open){
  const W = CALLED[G.hero], n = assignmentsDone(), h = heldAssignment();
  if (!h) asking = false;
  const offers = h ? [] : assignmentOffers(open);
  if (!h && !offers.length) return '';   // (too few missions open yet: the campaign opens them)
  const head = '<div class="as-head">' + svgIcon(W.ic) + '<b>' + (h ? W.one : W.many) + '</b><span>' + (h ? '' : W.pick) + '</span>' + (n ? '<em>' + n + ' finished</em>' : '') + '</div>';
  if (!h) return '<div class="mp-assign">' + head + '<div class="as-offers">' + offers.map(({ a, steps }) =>
    '<article class="as-offer"><div>' + said(a) + '<small>' + esc(steps.map(id => nice(id)).join(' · ')) + '</small></div><div class="as-deal"><div class="as-ask">' + ASKS[a.ask].say + '</div><div class="btn as-btn" data-as="take" data-id="' + a.id + '">' + W.take + '</div></div></article>').join('') +
    '</div><div class="as-foot"><span>One at a time. It never runs out, and it pays ' + pays() + '.</span><div class="btn as-quiet" data-as="shuffle">ASK FOR OTHERS</div></div></div>';
  return '<div class="mp-assign held">' + head + '<div class="as-hold"><div class="as-say">' + said(h.a) + '</div><div class="as-ask">' + ASKS[h.a.ask].say + '</div></div>' +
    '<div class="as-steps">' + h.steps.map(({ id, done }, i) => '<div class="msn brk as-step' + (done ? ' got' : '') + (id === G.missionId ? ' sel' : '') + '" data-mission="' + id + '"><i>' + (done ? '✓' : i + 1) + '</i><span>' + esc(nice(id)) + '</span></div>').join('') + '</div>' +
    '<div class="as-foot"><span>' + (asking ? 'What you have done of it is lost.' : 'In any order, whenever you like. The last one pays ' + pays() + '.') + '</span>' + (asking ? '<div class="btn as-quiet" data-as="keep">KEEP IT</div>' : '') + '<div class="btn as-quiet" data-as="drop">' + W.drop + '</div></div></div>';
}
// a press on it. Returns what the page does next: 'draw', a mission's id to pick, or nothing (not its press)
export function assignPress(e, open){
  const b = e.target.closest('[data-as]'); if (!b) return null;
  const h = heldAssignment(), k = b.dataset.as;
  if (k === 'take'){ takeAssignment(b.dataset.id, open); return (heldAssignment() || {}).next || 'draw'; }
  if (k === 'shuffle') shuffleAssignments();
  if (k === 'keep') asking = false;
  if (k === 'drop'){ if (h && h.left < h.steps.length && !asking) asking = true; else { dropAssignment(); asking = false; } }
  return 'draw';
}
export const leavePage = () => { asking = false; };

/* ---------- on a mission's card, and in its panel ---------- */
const stepOf = (id) => { const h = heldAssignment(), s = h && h.steps.find(s => s.id === id && !s.done); return s ? h : null; };
export const stepTag = (id) => stepOf(id) ? '<span class="msn-tag as-tag">' + CALLED[G.hero].tag + '</span>' : '';
export function goalRows(def, id){
  const h = stepOf(id), at = placeAt(id), row = (cls, ic, k, what, n = '') => '<div class="mpi-pay ' + cls + '"><b>' + svgIcon(ic) + k + '</b><span>' + what + '</span><em>' + n + '</em></div>';
  return (h ? row('new', CALLED[G.hero].ic, CALLED[G.hero].one, esc(ASKS[h.a.ask].one(def, G.hero)), (h.steps.length - h.left) + ' of ' + h.steps.length) : '') +
    (at ? row(at.have >= at.need ? '' : 'at', 'saga', at.place.nm.replace(/^THE /, ''), at.have >= at.need ? 'Every medal won. ' + esc(at.part.name) + ' is yours' : 'Every medal here earns ' + esc(at.part.name), at.have + ' of ' + at.need) : '');
}
// the menu's MISSIONS tile, while one is in hand
export function tileLine(){ const h = heldAssignment(), W = CALLED[G.hero]; return h ? W.one.charAt(0) + W.one.slice(1).toLowerCase() + ' · ' + (h.steps.length - h.left) + ' of ' + h.steps.length : ''; }

/* ---------- the results screen ---------- */
const strip = (cls, ic, kick, title, line, side) => '<section class="py-strip ' + cls + '">' + svgIcon(ic) + '<div><h5>' + esc(kick) + '</h5><h4>' + esc(title) + '</h4><p>' + line + '</p></div>' + side + '</section>';
// L: the run's ledger (game/payoff.js)
export function chargeStrip(L){
  const c = L.charge, a = c && assignmentById(L.hero, c.id), W = CALLED[L.hero];
  if (a && !c.had){
    const left = c.steps.filter((_, i) => !c.done[i]).map(id => nice(id, L.hero)), def = missionById(c.steps[c.step]);
    const line = c.finished ? '“' + esc(a.done.replace(/^"|"$/g, '')) + '”' : c.met ? 'Still to win: ' + esc(list(left)) + '.' : 'This one didn\'t count. ' + esc(ASKS[a.ask].one(def, L.hero)) + ', and it will.';
    return strip(c.finished ? 'done' : c.met ? 'met' : 'miss', W.ic, W.one + (c.finished ? ' FINISHED' : ''), a.title, line,
      '<span class="as-pips" aria-label="' + c.done.filter(Boolean).length + ' of ' + c.done.length + '">' + c.done.map((d, i) => '<i class="' + (d ? 'on' : '') + (i === c.step && c.met ? ' now' : '') + '">' + (d ? '✓' : '') + '</i>').join('') + '</span>');
  }
  return '';
}
export function placeStrip(L){
  const m = L.place, at = m && PLACES.find(p => p.id === m.id), part = at && partOf(L.hero, 'world', at.id);
  return !part || m.now >= m.need ? '' : strip('at', 'saga', at.nm.replace(/^THE /, ''), m.now + ' of ' + m.need + ' medals', (m.need - m.now === 1 ? 'One more' : m.need - m.now + ' more') + esc(inPlace(at.nm)) + ' for ' + esc(part.name) + '.',
    '<span class="as-bar"><i class="was" style="width:' + pct(m.was / m.need) + '"></i><i class="got" style="left:' + pct(m.was / m.need) + ';width:' + pct((m.now - m.was) / m.need) + '"></i></span>');
}
// a campaign chapter's mission that was one of the three (its close has no results screen)
export function chapterCharge(){
  const L = payoff(), c = L && L.charge, a = c && !c.had && c.met && assignmentById(L.hero, c.id);
  if (a) upToast(CALLED[L.hero].one + ' · ' + (c.finished ? 'FINISHED' : c.done.filter(Boolean).length + ' OF ' + c.done.length), c.finished ? a.title + '. Another is waiting on the MISSIONS page.' : a.title, 'mast');
}

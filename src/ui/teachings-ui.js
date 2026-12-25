// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PROFILE > MASTERS: the three masters of this hero's story, the power each has another way with, and which way it works
// now (data/teachings.js, game/teachings.js). A master's row: their face, then the two ways side by side; press one to use
// it, any time, in a run too. A way not learned yet says where its master waits, with the button that goes there. A master
// the story hasn't reached stands sealed and unnamed. The look: styles/heroes/masters.css, on the shown hero's --hx-* tokens.
import { audioInit, S } from '../audio/sfx.js';
import { TEACH_WORDS as W } from '../data/teachings.js';
import { mastersOf, mastersWaiting } from '../game/masters.js';
import { pickOf, pickTeaching } from '../game/teachings.js';
import { runLive } from '../game/profile.js';
import { G } from '../state.js';
import { addProfileView, setProfile } from './profile-ui.js';
import { guidePortrait } from './hub-portrait.js';
import { svgIcon } from './icons.js';
import { trainWith } from './menus.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICON = { barrier: 'shield', throw: 'cycle', push: 'push', flame: 'flame', grapple: 'hook', birds: 'burst', scan: 'nova', bshield: 'shield', artillery: 'comet' };
const faces = new Map();   // name → its picture ('' where it can't be drawn), drawn one at a time once the page is up

function way(t, on, own, open){   // one of the two ways. `own`: the master's
  const name = own ? t.name : t.std;
  return '<button type="button" class="ms-way' + (on ? ' on' : '') + (open ? '' : ' shut') + '" data-way="' + t.id + '" data-own="' + (own ? 1 : 0) + '"' + (open ? '' : ' disabled') + ' aria-pressed="' + on + '">' +
    svgIcon(open ? ICON[t.power] : 'lock') + '<b>' + esc(name) + '</b><em>' + (on ? W.use : own ? '' : 'THE USUAL WAY') + '</em></button>';
}
function row(h, m){
  const t = m.t;
  if (!m.met) return '<div class="ms-row sealed"><span class="ms-face">' + svgIcon('lock') + '</span><div class="ms-body"><h4>' + W.waits + '</h4><p>' + W.waitsLine + '</p></div></div>';
  const on = pickOf(h, t.power) === t.id, go = h === G.hero && !runLive();
  return '<div class="ms-row" data-master="' + t.id + '"><span class="ms-face" data-face="' + esc(t.by) + '">' + (faces.get(t.by) ? '<img alt="" src="' + faces.get(t.by) + '">' : '') + '</span>' +
    '<div class="ms-body"><h4>' + esc(t.by) + '</h4><div class="ms-ways">' + way(t, !on, false, true) + way(t, on, true, m.learned) + '</div>' +
    '<p>' + esc(t.ds) + '</p><ul><li class="up"><i>' + W.gain + '</i>' + esc(t.more) + '</li><li class="dn"><i>' + W.lose + '</i>' + esc(t.less) + '</li></ul>' +
    (m.learned ? (go ? '<span class="btn ms-again" data-lesson="' + t.id + '">' + W.again + '</span>' : '')
      : '<div class="ms-ask">' + (go ? '<span class="btn primary" data-lesson="' + t.id + '">' + W.train + '</span><span>' + W.ask + '</span>' : '<span>' + W.notNow + '</span>') + '</div>') + '</div></div>';
}
const rows = (h) => mastersOf(h).map(m => row(h, m)).join('');

let timer = 0;
function drawFaces(box){
  clearTimeout(timer);
  const want = [...box.querySelectorAll('[data-face]')].filter(el => !faces.has(el.dataset.face));
  const step = () => {
    const el = want.shift(); if (!el || !el.isConnected) return;
    const url = guidePortrait(el.dataset.face); faces.set(el.dataset.face, url || '');
    const now = box.querySelector('[data-face="' + el.dataset.face + '"]'); if (url && now && !now.firstChild) now.innerHTML = '<img alt="" src="' + url + '">';
    timer = setTimeout(step, 40);
  };
  timer = setTimeout(step, 80);
}
addProfileView({ id: 'masters', label: W.page, dot: (h) => mastersWaiting(h).length > 0,
  col: (h, tabs) => '<div class="pf-col pf-right ms">' + tabs + '<p class="ms-lead">' + esc(W.lead) + '</p><div class="ms-list">' + rows(h) + '</div></div>',
  shown(h, box){ drawFaces(box); },
  click(e, h, box){
    const l = e.target.closest('[data-lesson]');
    if (l){ audioInit(); S.uiClick(); clearTimeout(timer); setProfile(false); trainWith(l.dataset.lesson); return true; }
    const w = e.target.closest('[data-way]');
    if (!w) return false;
    const m = mastersOf(h).find(x => x.t.id === w.dataset.way);
    if (m && pickTeaching(h, m.t.power, w.dataset.own === '1' ? m.t.id : '')){ audioInit(); S.uiClick(); box.querySelector('.ms-list').innerHTML = rows(h); drawFaces(box); }
    return true;
  },
  left(){ clearTimeout(timer); } });

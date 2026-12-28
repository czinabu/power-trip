// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PANEL AT AN APPRENTICE'S POST (ui/hub-ui.js opens it and says what each row does): the Padawan's, the foundling's or the
// trooper's second's. On the left who they are now: a picture of the one standing there, their stage, how far along they are,
// and what they have to say. On the right what is waiting to be done together, what they can do, and what they could learn.
// Words: data/apprentice-panel.js, data/apprentices.js, data/tavi-lessons.js. Look: styles/heroes/apprentice.css.
import * as THREE from 'three';
import { G } from '../state.js';
import { apprenticeDef, apprenticeMet, apprenticeName, apprenticeStage, nextStageNeeds, apprenticeLearned, apprenticeForms, apprenticeLines, postFigure } from '../allies/apprentice.js';
import { apprenticeOf } from '../game/profile.js';
import { lessonsKnown, lessonRoom, taviPath } from '../allies/tavi-lessons.js';
import { LESSONS, TRIAL_LESSONS } from '../data/tavi-lessons.js';
import { PATHS } from '../data/jedi-paths.js';
import { CAN } from '../data/apprentice-panel.js';
import { optHTML, headHTML, footHTML, nice } from './hub-cards.js';
import { photograph } from './showcase.js';
import { paperOf } from './keepsake-view.js';
import { stepsHtml } from './apprentice-ui.js';

const esc = (t) => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const forms = (nm) => nice(nm).replace(/'\w/g, (x) => x.toUpperCase());   // (Jar'Kai)
const say = (nm) => nice(nm).replace(' · ', ', ');   // ("PADAWAN · OWN SABER": "Padawan, Own Saber")

/* ---------------- the picture: whoever is standing at the post, as they look today ----------------
   The figure itself is lent to the hero stand for one shot and put straight back. Kept until they change */
const SIZE = 420;
const _p = new THREE.Vector3();
function across(root, eye, r){
  for (let y = root.userData.staff ? -2 : 0; y <= 1.8; y += 0.1){ root.localToWorld(_p.set(0, y, 0)); if (Math.hypot(_p.x - eye.x, _p.y - eye.y - r / 3) < r) return true; }
  return false;
}
let shot = { key: '', url: null };
export function picture(){
  const F = postFigure(); if (!F) return null;
  if (shot.key !== F.key) shot = { key: F.key, url: photo(F) };
  return shot.url;
}
// one of them, photographed. of: 'head' for the head alone (the wardrobe's hair and helmets)
export function photo(F, size = SIZE, of = null){
  let url = null; const g = F.group, home = g.parent, at = g.position.clone(), yaw = g.rotation.y, ring = g.userData.friendRing, lit = ring && ring.visible;
  const stand = new THREE.Group(), out = [];
  try {
    if (ring) ring.visible = false;
    g.position.set(0, 0, 0); g.rotation.y = 0.32; stand.add(g);
    // from the head to the knee, wherever the pose has the head
    const eye = new THREE.Vector3(0, 2.02 * F.scale, 0), tall = (of === 'head' ? 0.74 : 1.75) * F.scale; if (F.head){ stand.updateMatrixWorld(true); F.head.getWorldPosition(eye); }
    // (a blade held across their face is put out for the picture)
    if (F.blades.some(b => across(b, eye, 0.3 * F.scale))) for (const b of F.blades){ if (b.visible) out.push(b); b.visible = false; }
    const [c] = photograph({ hero: G.hero, subject: { group: stand, keep: true }, paper: paperOf(G.hero), size, views: [{ tall, off: [of === 'head' ? eye.x : eye.x / 2, eye.y - tall * (of === 'head' ? -0.06 : 0.26), 0], high: 0.04, deep: 2.4 }] });
    url = c.toDataURL('image/jpeg', 0.9);
  } catch(e){ console.warn('apprentice picture:', e); }
  finally { for (const b of out) b.visible = true; g.position.copy(at); g.rotation.y = yaw; if (ring) ring.visible = lit; if (home) home.add(g); g.updateMatrixWorld(true); }
  return url;
}

/* ---------------- how far along: the four stages, and the line filled up to today ---------------- */
function growth(){
  const S = apprenticeDef().stages, at = Math.min(apprenticeOf().stage || 0, S.length - 1), nx = nextStageNeeds();
  const part = nx ? Math.max(0, Math.min(1, (nx.xp - S[at].xp) / Math.max(1, nx.need - S[at].xp))) : 0;
  const short = (nm) => nice(nm.split(' · ').pop()).replace(/ of the .*/, '');
  return '<ol class="ap-grow" style="--at:' + ((at + part) / (S.length - 1)).toFixed(3) + '">' + S.map((s, i) => '<li class="' + (i < at ? 'ok' : i === at ? 'now' : '') + '">' + esc(short(s.nm)) + '</li>').join('') + '</ol>' +
    '<p class="ap-need">' + need(nx, at) + '</p>';
}
function need(nx, at){
  if (!nx) return 'Fully grown.';
  const to = '<b>' + esc(say(nx.nm)) + '</b>', left = TRIAL_LESSONS - lessonsKnown().length;
  if (nx.trial === 'won') return 'The trial is behind them. There is a braid to cut.';
  if (nx.trial === 'ready') return 'Ready for their trial.';
  if (nx.trial) return 'Teach ' + left + ' more lesson' + (left > 1 ? 's' : '') + ' to open their trial.';
  if (nx.rank) return 'Ready for ' + to + ' once your own rank rises.';
  return Math.floor(nx.xp) + ' of ' + nx.need + ' experience to ' + to + (G.hero === 'jedi' && at === apprenticeDef().stages.length - 2 ? ', then the trial' : '') + '. Fight together to earn it.';
}

/* ---------------- what they can do ---------------- */
const row = (list, b, o) => optHTML(b, list.indexOf(b), o);
const block = (title, note, body, cls = '') => '<section class="' + cls + '"><h4>' + title + (note ? '<em>' + note + '</em>' : '') + '</h4>' + body + '</section>';
function lessons(list, alone){
  const L = list.filter(b => b.at === 'lesson'), n = lessonsKnown().length, room = lessonRoom();
  const note = alone ? 'Only outside a party' : n >= LESSONS.length ? 'All taught' : n < room ? 'Pick one to teach' : n < TRIAL_LESSONS ? 'The next opens when Tavi grows' : 'The rest open once Tavi is a Knight';
  return block(n ? 'What Tavi can do' : 'What Tavi could learn', note, '<div class="hb-list ap-two">' + L.map(b => optHTML({ ...b, t: b.t.startsWith('TEACH · ') ? 'TEACH · ' + nice(b.t.slice(8)) : nice(b.t) }, list.indexOf(b), { ic: b.ic, full: true })).join('') + '</div>', !alone && n < room ? 'open' : '');
}
function abilities(){
  const at = apprenticeOf().stage || 0, stg = apprenticeStage(), S = apprenticeDef().stages;
  return block('What ' + nice(apprenticeName()) + ' can do', '', '<div class="hb-list ap-two">' + CAN[G.hero].map(c => {
    const later = (c.from || 0) > at;
    return optHTML({ t: nice(c.nm), d: later ? 'As a ' + say(S[c.from].nm) + ': ' + c.d(S[c.from]).replace(/^./, (x) => x.toLowerCase()) : c.d(stg), lock: later ? '-' : null }, -1, { ic: c.ic, full: true });
  }).join('') + '</div>');
}
function alsoTavi(){
  const p = apprenticeLearned().map(nice), f = apprenticeForms().map(forms);
  const line = (k, v) => '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>';
  return '<dl class="ap-also">' + line('Powers', p.length ? p.join(', ') : 'None yet. Tavi picks up yours as they grow') + (f.length ? line('Saber forms', f.join(', ')) : '') + '</dl>';
}

/* ---------------- the panel ----------------
   list: the rows (ui/hub-ui.js apprenticeOptions), each with where it goes (`at`): main, lesson, who, side · line: which of
   the things they say · alone: in a party, where what you do with Tavi waits */
export function apprenticePanel(name, list, { line = 0, party = '', alone = false } = {}){
  const D = apprenticeDef(), st = apprenticeOf(), who = apprenticeName(), of = (at) => list.filter(b => b.at === at);
  const main = of('main').map((b, i) => row(list, b, { main: !i && b.go && !b.lock, ic: b.ic })).join('');
  if (!apprenticeMet()) return '<div class="hb-box hb-a-apprentice">' + headHTML(name, esc(D.promise) + stepsHtml(), party) + '<div class="hb-list">' + main + '</div>' + footHTML() + '</div>';
  const pic = (st.taken || G.hero !== 'trooper') && picture(), lines = st.taken ? apprenticeLines(who) : [], way = st.taken && G.hero === 'jedi' && PATHS[taviPath()];
  const left = (pic || st.taken) && '<div class="ap-shot">' + (pic ? '<img class="ap-pic" src="' + pic + '" alt="">' : '') + of('look').map(b => row(list, b, { ic: b.ic, cls: 'ap-look' })).join('') + '</div>' + (st.taken ? '<div class="ap-is"><b>' + esc(say(apprenticeStage().nm)) + '</b>' + (way ? '<span>' + esc(nice(way.nm)) + ' path</span>' : '') + growth() + '</div>' +
    (lines.length ? '<q class="ap-says">' + esc(lines[line % lines.length]) + '</q>' : '') : '');
  const pick = of('who');
  const right = (st.taken ? '' : '<p class="ap-new">' + esc(D.blurb) + '</p>') + (main ? '<div class="hb-list">' + main + '</div>' : '') +
    (st.taken ? (G.hero === 'jedi' ? lessons(list, alone) + alsoTavi() : abilities()) : '') +
    (pick.length ? (st.taken ? block('Pick someone else', '', '<div class="hb-list ap-three">' + pick.map(b => row(list, b, { ic: b.ic })).join('') + '</div>') : '<div class="hb-list ap-two">' + pick.map(b => row(list, b, { ic: b.ic })).join('') + '</div>') : '') +
    (of('side').length ? '<div class="hb-list ap-two ap-side">' + of('side').map(b => row(list, b, { ic: b.ic })).join('') + '</div>' : '');
  return '<div class="hb-box hb-a-apprentice' + (left ? ' ap-box' : '') + '">' + headHTML(st.taken && who ? who : name, '', party) +
    '<div class="ap-body">' + (left ? '<div class="ap-who">' + left + '</div>' : '') + '<div class="ap-do">' + right + '</div></div>' + footHTML() + '</div>';
}

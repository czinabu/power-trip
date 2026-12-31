// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STATION PANELS' CARDS: how the hub's panels (ui/hub-ui.js) and an open zone's waystone panel (ui/zone-ui.js) draw
// their options. An option is { t, d, go, lock } (its label, the line under it, what it does, what opens it).
// styles/heroes/hub.css puts them in the look of the hero being played.

import { svgIcon } from './icons.js';

/* ---------------- how a panel's options look ----------------
   Each option is a row in the hero's own look (styles/heroes/hub.css: the Jedi's holocron page, the Mando's beskar
   plate, the trooper's orders readout): an icon, its name, and a tag on the right (a lock, a tick, the way in). The first
   live option of a station is its main one, drawn in the accent.
   The icon goes by what the option is (its label), so a new option picks one up without a list to keep. */
const HUB_ICON = [
  [/^BOARD THE/, 'ship'], [/^DISEMBARK/, 'door'],
  [/CAMPAIGN|THE HUNT$|NEW GAME|NG\+|TIER/, 'saga'], [/SITH GATE|ACT IV/, 'gate'], [/RAID/, 'skull'], [/THE LAST MISSION/, 'book'], [/JEDHA|OPEN ZONE|FLY TO/, 'city'],
  [/STORY MISSIONS|MISSION RECORDS|MISSION LOGS/, 'list'], [/CHALLENGE|BOUNTY/, 'dice'], [/SURVIVAL/, 'waves'],
  [/EVERY MODE/, 'grid'], [/SHOW ME AROUND/, 'compass'], [/WHAT'S WHERE/, 'map'], [/JOIN|HOST|READY|GO NOW|NOT YET|PARTY/, 'party'],
  [/TRAINING/, 'target'], [/SANDBOX/, 'sabers'], [/CODEX/, 'book'], [/HOLOCRON|SIGNET|SERVICE RECORD/, 'holo'],
  [/LIGHTSABER|FORMS/, 'gem'], [/LOCKER|FORGE/, 'forge'], [/CUSTOMIZE/, 'helm'],
];
const iconFor = (b, act) => act === 'travel' ? 'door' : (HUB_ICON.find(([re]) => re.test(b.t)) || [])[1] || 'spark';
/* the words. A row is a name; what it's for shows in one line at the panel's foot when it is pointed at (sayFor), and under
   the name where nothing can be pointed at (a touch screen: styles/heroes/hub.css), on the station's main option, and in a
   panel with no foot line. A locked row says when it opens, briefly; the foot says the whole of it. */
const SMALL = /^(of|the|for|a|an|and|in|to)$/;
export const nice = (t) => String(t).toLowerCase().replace(/[^\s-]+/g, (w, i) => i && SMALL.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1));
const when = (lock) => { let m;
  if ((m = /chapter (\d+) of Act IV/i.exec(lock))) return 'Act IV, chapter ' + m[1];
  if ((m = /chapter (\d+)/i.exec(lock))) return 'After chapter ' + m[1];
  if ((m = /^Reach (.+)$/.exec(lock))) return 'Reach ' + nice(m[1]);
  return lock; };
// one option's row: o.main (the station's main one), o.cls (more classes), o.ic (an icon instead of the label's, '' for none),
// o.full (its line always shows, locked or not: a panel where what a row does is the point of it)
export function optHTML(b, i, o = {}){
  const done = /\s+✓$/.test(b.t), name = b.t.replace(/\s+✓$/, ''), pre = b.pre && name.startsWith(b.pre) ? b.pre : '';
  const tag = b.lock ? '<em class="hb-tag lk">' + svgIcon('lock') + '</em>' : done ? '<em class="hb-tag ok">' + svgIcon('check') + '</em>' : b.go ? '<em class="hb-tag go"></em>' : '';
  const ic = o.ic === '' ? '' : '<i class="hb-ic">' + svgIcon(o.ic || iconFor(b, o.act)) + '</i>';
  return '<div class="hb-o' + (b.go ? '' : ' off') + (b.lock ? ' locked' : '') + (o.main ? ' main' : '') + (o.full ? ' full' : '') + (o.cls ? ' ' + o.cls : '') + '" data-i="' + i + '">' + ic +
    '<div class="hb-tx"><b>' + (pre ? '<i class="hb-pre">' + pre + '</i>' : '') + name.slice(pre.length) + '</b>' +
    (b.lock && !o.full ? '<span class="hb-when">' + when(b.lock) + '</span>' : b.d ? '<span>' + b.d + '</span>' : '') + '</div>' + tag + '</div>';
}
// a station's whole list: the main option first, then the rest under their headings (an option's `g`), side by side where
// there are a few to each, one under the other for a long list; an option with no heading stands on its own
export function listHTML(list, act, start = 0){
  const main = act === 'quests' || act === 'zones' ? -1 : list.findIndex(b => b.go && !b.lock);
  const row = (b) => { const i = list.indexOf(b); return optHTML(b, start + i, { main: i === main, act, ic: act === 'quests' ? '' : undefined }); };
  const heads = [...new Set(list.map(b => b.g).filter(Boolean))];
  if (!heads.length) return '<div class="hb-list">' + list.map(row).join('') + '</div>';
  const at = list.findIndex(b => b.g), alone = (l) => l.length ? '<div class="hb-list">' + l.map(row).join('') + '</div>' : '';
  return alone(list.slice(0, at)) + '<div class="hb-groups' + (act === 'quests' ? ' long' : '') + '">' +
    heads.map(g => '<section><h4>' + g + '</h4><div class="hb-list">' + list.filter(b => b.g === g).map(row).join('') + '</div></section>').join('') + '</div>' +
    alone(list.slice(at).filter(b => !b.g));
}
// the panel's head: the station's name in the hero's display face and a rule in their look; a line only where it is news
export const headHTML = (t, d, extra = '') => '<div class="hb-t">' + t + '</div><div class="hb-rule"><i></i></div>' + (d ? '<div class="hb-d">' + d + '</div>' : '') + extra;
// the panel's foot: the line on whatever is pointed at, and the way out
// (`rest`: what the line says while nothing is)
export const footHTML = (x = 'CLOSE', rest = '') => '<div class="hb-foot"><p class="hb-say" data-rest="' + rest + '">' + rest + '</p><div class="btn hb-x" data-x="1">' + x + '</div></div>';
export function sayFor(panel, el){
  const say = panel.querySelector('.hb-say'); if (!say) return;
  const o = el && el.closest && el.closest('.hb-o'), b = o && panel._list && panel._list[+o.dataset.i];
  say.textContent = !b || o.classList.contains('main') ? say.dataset.rest : b.lock ? b.lock : b.say || (o.classList.contains('full') ? '' : b.d) || '';
}

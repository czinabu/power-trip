// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SETTINGS, A TAB AT A TIME (index.html #settings): the rows on the left, and beside them what the highlighted one does, always in
// view. Highlighted: under the mouse, focused, last touched, or under the controller's ring (engine/gamepad.js puts .padfocus on it).
// 1 to 6 on the keyboard, LT / RT on a pad, turn the tabs (Q / E and LB / RB still turn the pages of the menu: ui/menubar.js).
// The panel is the same one in every mode, so this covers them all. A row's words are its title in index.html.

const panel = document.getElementById('settings'), tabs = [...document.querySelectorAll('#settabs .set-tab')], pages = [...panel.querySelectorAll('.set-page')];
const info = document.getElementById('setinfo'), nameEl = info.querySelector('.si-n'), textEl = info.querySelector('.si-t');
const rowName = (row) => { for (const n of row.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return n.textContent.trim(); return ''; };

export function explain(row, text){
  if (!row) return;
  for (const r of panel.querySelectorAll('.setpill.told')) if (r !== row) r.classList.remove('told');
  row.classList.add('told');
  nameEl.textContent = row.dataset.name || rowName(row);
  textEl.textContent = text || row.dataset.tip || '';
}
// (moved off `title` so the browser's own tooltip doesn't double it)
for (const row of panel.querySelectorAll('.set-page .setpill[title]')){ row.dataset.tip = row.title; row.removeAttribute('title'); }

export function setSettingsTab(k){
  if (!tabs.some(t => t.dataset.set === k)) return;
  for (const t of tabs) t.classList.toggle('on', t.dataset.set === k);
  for (const p of pages) p.classList.toggle('on', p.dataset.set === k);
  panel.dataset.tab = k;
  panel.querySelector('.howto-panel').scrollTop = 0;
  const pg = pages.find(p => p.dataset.set === k); explain(pg.querySelector('.setpill'));
  document.dispatchEvent(new CustomEvent('settings-tab', { detail: k }));
}
const turn = (d) => { const i = tabs.findIndex(t => t.classList.contains('on')); setSettingsTab(tabs[(i + d + tabs.length) % tabs.length].dataset.set); };
document.getElementById('settabs').addEventListener('click', (e) => { const t = e.target.closest('.set-tab'); if (t) setSettingsTab(t.dataset.set); });

const rowAt = (e) => { const r = e.target.closest && e.target.closest('.set-page .setpill'); if (r && !r.classList.contains('told')) explain(r); };
for (const ev of ['pointerover', 'focusin', 'pointerdown']) panel.addEventListener(ev, rowAt);
new MutationObserver((ms) => { for (const m of ms) if (m.target.matches('.set-page .setpill.padfocus:not(.told)')) explain(m.target); })
  .observe(panel, { subtree: true, attributes: true, attributeFilter: ['class'] });

const up = () => panel.classList.contains('open');
document.addEventListener('menu-hero', (e) => { if (up()) turn(e.detail); });
window.addEventListener('keydown', (e) => {
  if (!up() || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !(e.key >= '1' && e.key <= String(tabs.length))) return;
  e.preventDefault(); e.stopPropagation(); setSettingsTab(tabs[+e.key - 1].dataset.set);
}, true);
setSettingsTab(tabs[0].dataset.set);

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR HERO ON THE LOADING SCREEN: a portrait of each hero in the look they wear (ui/portrait-art.js), taken again whenever
// that look changes and shown wherever the set picture was: the first load, and into every mode. A hero nobody has touched
// yet keeps the set picture (src/assets/boot).
//
//   when    on the menu a moment after a change (portraitSoon: the customizer, the benches, a prize put on, a loaded save, a
//           save file switched to, and the game starting, so an old save gets its own without changing a thing), or, for a
//           look earned mid-run, behind the next loading screen (ui/loading.js portraitHooks). Never during play
//   where   the browser's own database, one record a hero of a save file (index.html reads it, before any of this has
//           arrived). Not localStorage: that is small, and the saves need it. A backup leaves them out: they are taken again
//   sig     what the picture shows: the options worn and the build that drew it, so a changed model gets a new picture
//
// Nothing here may stop the game: no database, no room, a browser that hands back noise, all end on the set picture.

import { G, asSix } from '../state.js';
import { CUSTOMIZE, wornPicks } from '../data/customize.js';
import { packKnown } from '../game/not-yet.js';
import { loadPicks, wornLook } from '../player/mesh.js';
import { HERS, onItsWay, hisFirst } from '../player/model/newman/files.js';
import { activeFile, onFileSwitch } from '../engine/save-files.js';
import { qualityLevel } from '../engine/quality.js';
import { loadingNow, portraitHooks } from './loading.js';
import { isWeapon } from './prize-shots.js';
import { portrait } from './portrait-art.js';

const boot = window.__boot, HEROES = ['jedi', 'mando', 'trooper'];
const BUILD = typeof __BUILD_LABEL__ !== 'undefined' ? __BUILD_LABEL__ : '';
let have = null;     // the look each hero's picture shows now ({ hero: sig or null: the set one }); null until it has been read
let file = 0, turn = 0;
const failed = {};   // a look this machine couldn't take, not tried again until it changes

// (Six has the Jedi's place on the screen while in hand, and the Jedi has it back after: state.js asSix)
const whose = (hero) => hero === 'jedi' && asSix() ? 'six' : hero;
// (the woman on trial: model/newman/files.js. Her picture is for this visit only: whoever comes back without the link finds his)
const isHers = (hero) => HERS.on && whose(hero) === 'jedi';
const rowsOf = (hero) => CUSTOMIZE[whose(hero)].filter(r => !isWeapon(r.id));   // (a weapon is never in the picture)
const plain = (o) => !o.unlock && !o.earn && !o.fork;
// the look a hero's picture should show, or null while they are as they came: nothing picked, and nothing earned that is worn unpicked
function sigOf(hero, picks, worn){
  const w = whose(hero), mine = picks[w] || {}, rows = rowsOf(hero);
  if (w !== 'six' && !isHers(hero) && !rows.some(r => mine[r.id] != null || worn[hero][r.id] !== (r.options.find(plain) || r.options[0]).id)) return null;
  return BUILD + (w === 'six' ? ' six ' : isHers(hero) ? ' her ' : ' ') + rows.map(r => r.id === 'jetpack' && !packKnown() ? 'none' : worn[w][r.id]).join(' ');
}
const wanted = (hero) => { const p = loadPicks(); return sigOf(hero, p, wornPicks(p)); };
const stale = (hero) => { const s = wanted(hero); return s !== have[hero] && s !== failed[hero]; };

const store = (hero, rec) => boot.shelf.then(db => {
  if (!db || isHers(hero)) return;
  const s = db.transaction('portraits', 'readwrite').objectStore('portraits'), k = file + ':' + hero;
  if (rec) s.put(rec, k); else s.delete(k);
}).catch(() => {});   // (it is on the screen for this visit all the same)

// (a browser that can't write WebP gives a PNG instead, far bigger: the light is as good as a JPEG, the outline needs the PNG)
const blob = (c, type) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('no picture')), type, 0.88));
async function squeeze(c, seeThrough){ const b = await blob(c, 'image/webp'); return b.type === 'image/webp' || seeThrough ? b : blob(c, 'image/jpeg'); }

async function take(hero){
  const sig = wanted(hero), of = file;
  try {
    if (!sig){ have[hero] = null; store(hero, null); await boot.figure(hero, null); return; }
    if (hero === 'jedi' && onItsWay(wornLook())){   // (once the new man's files are here, and never in the middle of play)
      await hisFirst(wornLook());
      if (of !== file || !have || wanted(hero) !== sig || onItsWay(wornLook()) || (G.mode !== 'menu' && !loadingNow())) return;
    }
    failed[hero] = sig;   // (until it is done)
    const p = portrait(hero, wornLook(), qualityLevel() === 'low');
    if (!p) return;
    const [dark, lit] = await Promise.all([squeeze(p.dark, true), squeeze(p.lit, false)]);
    if (of !== file || !have) return;   // (another save file is up by now)
    if (!await boot.figure(hero, { dark, lit }) || of !== file || !have) return;
    have[hero] = sig; failed[hero] = undefined;
    store(hero, { sig, frame: boot.frame, dark, lit });
  } catch(e){ console.warn('portrait:', e); }
}

/* ---------- when ---------- */
let timer = 0, busy = null;
const calm = () => G.mode === 'menu' && !loadingNow() && !document.hidden && document.getElementById('boot').hidden
  && document.getElementById('overlay').style.display !== 'none' && !document.getElementById('overlay').classList.contains('customizing');
export function portraitSoon(wait = 700){
  if (!boot) return;
  clearTimeout(timer); timer = setTimeout(tick, wait);
}
// one hero at a time, so the menu never stands still for long. (In play there is no next look here: the next loading screen has it)
function tick(){
  if (!have || busy || !document.body.classList.contains('booted') || (G.mode === 'menu' && !calm())) return portraitSoon(1000);
  if (G.mode !== 'menu') return;
  const hero = [G.hero, ...HEROES].find(stale); if (!hero) return;
  busy = take(hero).finally(() => { busy = null; portraitSoon(400); });
}
portraitHooks.fresh = async (hero) => {
  try {
    if (busy) await soonest(busy);
    if (have && HEROES.includes(hero) && stale(hero)) await soonest(take(hero));
  } catch(e){ console.warn('portrait:', e); }
};
const soonest = (p) => Promise.race([p, new Promise(r => setTimeout(r, 1500))]);   // (the level doesn't wait longer than this for a picture)

/* ---------- which save file's ---------- */
function open(n, reading){
  file = n; have = null; const mine = ++turn;
  for (const h of HEROES) failed[h] = undefined;
  reading.then(s => { if (mine === turn){ have = s; portraitSoon(); } }, () => {});
}
if (boot && boot.portraits){
  const n = activeFile();
  open(n, boot.first.file === n ? boot.first.sigs : boot.portraits(n));
  onFileSwitch(() => open(activeFile(), boot.portraits(activeFile())));
}
export const portraitNow = () => ({ file, have: have && { ...have }, want: Object.fromEntries(HEROES.map(h => [h, wanted(h)])), busy: !!busy });   // (for tests)
document.addEventListener('who-picked', () => portraitSoon());

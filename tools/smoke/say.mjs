// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHERE A SCENE'S WORDS SIT (ui/scene-say.js, game/say-place.js): the chapters' openings as each hero, the duels' and the last boss's
// entrances, and the quiet scenes, played on the BUILT game with the drawing off (tools/stepped-page.mjs). Every line has to be
// inside the picture, off every face and still enough to read, and most of them beside whoever says them. Then the setting: at
// BOTTOM they are back in the bar.
// It plays a handful of scenes of each kind; ALL=1 plays every chapter of every hero (a quarter of an hour).
//   npm run build && npm run smoke:say      (ALL=1 · HEROES=jedi,mando,trooper · ONLY=chapter,… · LOG=1 every line · SHOTS=<dir> a picture of each)
import { mkdirSync, writeFileSync } from 'fs';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const LEAST = 0.75;   // of all lines: beside the speaker (the rest: nobody in the picture, or no room)
const HEROES = (process.env.HEROES || 'jedi,mando,trooper').split(','), ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, ALL = !!process.env.ALL || !!ONLY, SHOTS = process.env.SHOTS;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

// the few that show every kind: a crowd, a hologram, the comlink, a boss, a duel with a hand in the picture, two people sitting, a wall between them
const SOME = { jedi: ['chapter:siege', 'chapter:chains', 'quiet:trial-acrobat', 'quiet:jakku', 'boss:exegol'], mando: ['chapter:siege', 'duel:refuge:2', 'quiet:trial-first'], trooper: ['chapter:refuge', 'chapter:siege', 'quiet:archive'] };
const install = () => {
  const { G } = GAME, q = (s) => document.querySelector(s), page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#armory.open [data-go]']) { const b = q(p); if (b) b.click(); } };
  const S = window.SAY = { rows: [], cur: null, i: 0 };
  // one frame of whatever is on, and what its words are doing
  S.look = (scene) => {
    const strip = !G.cutscene, el = strip ? q('#comms') : q('#cutscene .cs-line'), text = el.querySelector(strip ? '.cm-say' : '.cs-say').textContent;
    if (!el.classList.contains('on') || !text || el.classList.contains('hold')){ S.cur = null; return null; }
    const shot = strip ? '' : GAME.cutscene.shotInfo().split(':')[0], key = scene + '|' + text;
    if (!S.cur || S.cur.key !== key || S.cur.shot !== shot){ S.cur = { key, scene, shot, who: el.querySelector(strip ? '.cm-who' : '.cs-who').textContent, text, n: 0, near: 0, bad: [], x: null, move: 0 }; S.rows.push(S.cur); }
    const r = S.cur, b = el.getBoundingClientRect(); r.n++;
    if (el.classList.contains('near')){
      r.near++;
      if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) r.bad.push('off the screen (' + [b.left, b.top, b.right, b.bottom].map(Math.round) + ')');
      const over = GAME.sayFaces().filter(f => b.left < f.x + f.r * 0.7 && b.right > f.x - f.r * 0.7 && b.top < f.y + f.r * 0.8 && b.bottom > f.y - f.r * 0.8);
      r.over = over.length ? (r.over || 0) + 1 : 0; if (r.over > 40) r.bad.push('over a face');
    }
    return r;
  };
  S.chapter = (id) => {
    G.mode = 'play'; G.storyHero = null; G.actTwo = 'lothal'; G.cardUp = G.skillSelect = false; GAME.clearComms();
    const i = GAME.chapters().findIndex(c => c.id === id); if (i < 0) return false;
    GAME.startChapter(i); for (let k = 0; k < 400 && !G.cutscene; k++){ page(); __frame(); } return !!G.cutscene;
  };
  S.quiet = (id) => { if (!S.chapter(id) && G.chapter < 0) return false; GAME.cutscene.skipScene(); for (let k = 0; k < 60; k++) __frame(); if (!GAME.quiet.start()) return false;
    for (let k = 0; k < 500 && GAME.hand.state().id !== 'quiet'; k++) __frame(); return GAME.hand.state().id === 'quiet'; };
  // the entrance of whoever is fought in a mission (id:objective), and of the final boss of this hero's story
  const enter = (go) => { G.mode = 'play'; G.cardUp = G.skillSelect = false; GAME.clearComms(); if (G.cutscene) GAME.cutscene.skipScene(); if (go() === false) return false;
    for (let k = 0; k < 1500; k++){ if (G.cutscene && /duel|boss/.test(GAME.cutscene.shotInfo.key ? GAME.cutscene.shotInfo.key() : 'duel')) return true; page(); G.paused = false; GAME.player.hp = 1000; __frame(); } return false; };
  S.duel = (id) => { const [m, o] = id.split(':'); return enter(() => { GAME.startMission(m, +o); for (let k = 0; k < 40; k++){ if (G.cutscene) GAME.cutscene.skipScene(); __frame(); } }); };
  S.boss = (id) => { if (!S.chapter(id)) return false; GAME.cutscene.skipScene(); for (let k = 0; k < 60; k++) __frame(); GAME.spawnBoss(1); for (let k = 0; k < 5; k++) __frame(); page(); return GAME.cutscene.playBossIntro() !== false; };
  S.duels = () => Object.values(GAME.MISSIONS).flatMap(m => (m.objectives || []).map((o, i) => o.kind === 'duel' ? m.id + ':' + i : null)).filter(Boolean);
  S.going = () => G.cutscene || !!GAME.hand.state().id;
  // up to n frames; stops where a line has been up long enough to be looked at (stop)
  S.run = (scene, n, stop) => { for (let k = 0; k < n; k++){ if (!S.going()) return 'over'; __frame(); page(); if (!S.going()) return 'over'; G.paused = false; const r = S.look(scene); if (stop && r && r.n === 24) return 'line'; } return 'more'; };
};

const browser = await launchSimBrowser(); let failed = 0, all = 0, near = 0; const bottoms = [];
const todo = [...HEROES];
await Promise.all([0, 1].map(async () => {
  while (todo.length){
    const hero = todo.shift(), errors = [], page = await steppedPage(browser, hero, errors); await page.setViewportSize({ width: 1280, height: 720 }); await page.evaluate(install); if (SHOTS) await page.addStyleTag({ content: '#overlay{display:none!important}#hud{opacity:1!important}' });
    const ids = await page.evaluate((h) => { GAME.G.storyHero = null; return GAME.chapters().map(c => c.id); }, hero), t0 = Date.now();
    for (const [kind, id] of [...ids.map(i => ['chapter', i]), ...ids.map(i => ['quiet', i]), ['boss', ids.at(-1)], ...(await page.evaluate(() => SAY.duels())).map(i => ['duel', i])]){
      if (ONLY && !ONLY.includes(id) && !ONLY.includes(kind) && !ONLY.includes(kind + ':' + id) || !ALL && !SOME[hero].includes(kind + ':' + id)) continue;
      if (!(await page.evaluate(([k, i]) => SAY[k](i), [kind, id]))) continue;
      const name = hero + '-' + kind + '-' + id;
      for (let k = 0, st = ''; k < 400 && st !== 'over'; k++){
        st = await page.evaluate(([n, s]) => SAY.run(n, 300, s), [name, !!SHOTS]);
        if (SHOTS && st === 'line'){ await page.evaluate(() => { __drawn(() => __frame()); }); writeFileSync(`${SHOTS}/${name}-${String(k).padStart(2, '0')}.jpg`, await page.screenshot({ type: 'jpeg', quality: 88 })); }
      }
      await page.evaluate(() => { GAME.quiet.clear(); GAME.G.mode = 'play'; });
      const rows = await page.evaluate(() => SAY.rows.splice(0)); let n = 0;
      for (const r of rows){ all++; if (r.near > r.n * 0.5){ near++; n++; } else bottoms.push(name + ' #' + r.shot + ' ' + r.who + ': ' + r.text);
        if (r.bad.length){ failed++; console.log('FAIL ' + name + ' #' + r.shot + ' ' + r.who + ': "' + r.text + '" ' + [...new Set(r.bad)].join(', ')); } else if (process.env.LOG) console.log('     ' + (r.near ? 'near  ' : 'bottom') + ' #' + r.shot + ' ' + r.who + ': ' + r.text); }
      if (rows.length) console.log('ok   ' + name.padEnd(34) + n + ' of ' + rows.length + ' beside the speaker  [' + ((Date.now() - t0) / 1000).toFixed(0) + ' s]');
    }
    if (hero === HEROES[0] && !ONLY){
      const low = await page.evaluate(() => { document.getElementById('sayspotctl').click(); const v = GAME.G.saySpot; SAY.chapter('refuge'); SAY.run('low', 1500); const n = SAY.rows.filter(r => r.near).length; document.getElementById('sayspotctl').click(); return [v, n, SAY.rows.length, GAME.G.saySpot]; });
      if (low[0] !== 'bottom' || low[1] || !low[2] || low[3] !== 'speaker'){ failed++; console.log('FAIL the setting: ' + low); } else console.log('ok   at BOTTOM they stay in the bar');
    }
    if (errors.length){ failed++; console.log('FAIL ' + hero + ': ' + [...new Set(errors)].slice(0, 3).join('\n').slice(0, 900)); }
    await page.close();
  }
}));
await browser.close();
if (process.env.LOG) for (const b of bottoms) console.log('  low: ' + b);
console.log(`${near} of ${all} lines beside whoever says them`);
if (!all || !ONLY && near < all * LEAST){ failed++; console.log('FAIL fewer than ' + LEAST * 100 + ' in 100'); }
console.log(failed ? 'SAY SMOKE FAILED: ' + failed : 'SAY SMOKE OK'); process.exit(failed ? 1 : 0);

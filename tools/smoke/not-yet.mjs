// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NOT YET SMOKE TEST — boots the BUILT game (dist/index.html) and reads every page a Mandalorian can open, for the two things
// his story keeps for later: the jetpack and the Darksaber (game/not-yet.js).
//   · a new hero, and one who has only beaten the Jedi's story: neither is named anywhere, and his figure's back is bare;
//   · Act I done: the jetpack is on every page and on his back, the Darksaber still on none;
//   · his story beaten: both are, as ever;
//   · the page at the close of an early chapter names neither, and its MOBILITY cards can still be trained.
// The sandbox's own panel and the roadmap are not read: they name both on purpose.
// SHOTS=dir writes the pages there; ONLY=fresh,jedi,act1,won,run plays just those. Fails on any page or console error.
//   npm run build && npm run smoke:not-yet

import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const page_url = pathToFileURL(path.join(root, 'dist/index.html')).href;
if (!existsSync(path.join(root, 'dist/index.html'))){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const SHOTS = process.env.SHOTS || '', ONLY = (process.env.ONLY || 'fresh,jedi,act1,won,run').split(',');
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; return ok; };
const errors = [], poll = { timeout: 90000, polling: 100 };
let page;
async function open(seed = {}){
  if (page) await page.context().close();
  page = await (await browser.newContext({ viewport: SHOTS ? { width: 1280, height: 720 } : { width: 960, height: 540 }, deviceScaleFactor: SHOTS ? 2 : 1 })).newPage();
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  await page.addInitScript((seed) => {
    try {
      for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_readcard: '1', sw_asktrain: '1', sw_trained_mando: '1', ...seed })) if (localStorage.getItem(k) === null) localStorage.setItem(k, v);
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
    // every word on these pages, what a pointer or a screen reader is told included, that names one of the two
    window.told = (...roots) => {
      const pack = new Set(), dark = new Set(), note = (t) => { t = (t || '').replace(/\s+/g, ' ').trim(); if (/jet ?pack|jet fuel/i.test(t)) pack.add(t.slice(0, 90)); if (/darksaber/i.test(t)) dark.add(t.slice(0, 90)); };
      let words = 0;
      for (const q of roots) for (const r of document.querySelectorAll(q)) for (const e of [r, ...r.querySelectorAll('*')]){
        for (const a of ['title', 'aria-label', 'alt', 'data-tip']) note(e.getAttribute(a));
        for (const c of e.childNodes) if (c.nodeType === 3){ note(c.data); words += c.data.trim().length; }
      }
      return { words, pack: [...pack], dark: [...dark] };
    };
  }, seed);
  await page.goto(page_url);
  await page.waitForFunction(() => window.GAME && window.GAME.G && document.body.classList.contains('booted'), null, { timeout: 60000 });
  // (words, not pictures, are read here: nothing is drawn unless screens are wanted, which takes minutes off with no graphics card)
  await page.evaluate((shots) => { const g = GAME.gfx, real = [g.composer.render, g.renderer.render]; window.drawing = (on) => { g.composer.render = on ? real[0] : () => {}; g.renderer.render = on ? real[1] : () => {}; }; drawing(shots); }, !!SHOTS);
  await page.$eval('#hero-mando', el => el.click());
}
const press = (sel) => page.$eval(sel, el => el.click());
const shot = async (name) => { if (SHOTS){ await page.waitForTimeout(1500); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
const read = (...roots) => page.evaluate((r) => window.told(...r), roots);

// every page he can open from the menu, one after the other: { page: what it names }
async function pages(shots){
  const out = {};
  out['hero card'] = await read('#hero-mando');
  await press('#pfBtn'); await page.waitForSelector('#profile .pf-panel', poll);
  for (const v of await page.$$eval('#profile .pf-vtabs [data-view]', l => l.map(e => e.dataset.view))){
    await press(`#profile .pf-vtabs [data-view="${v}"]`);
    out['profile, ' + v] = await read('#profile');
    if (shots && v === 'tree') await shot(shots + '-tree');
    if (v === 'tree') for (const id of await page.$$eval('#profile [data-node]', l => l.map(e => e.dataset.node))){   // (each card's own words)
      await press(`#profile [data-node="${id}"]`);
      const r = await read('#profile'), t = out['profile, tree'];
      t.pack = [...new Set([...t.pack, ...r.pack])]; t.dark = [...new Set([...t.dark, ...r.dark])];
    }
  }
  await press('#pfclose');
  await press('#cztoggle'); await page.waitForSelector('#customizer [data-part]', poll);
  for (const t of await page.$$eval('#customizer [data-part]', l => l.map(e => e.dataset.part))){ await press(`#customizer [data-part="${t}"]`); out['customizer, ' + t] = await read('#customizer'); }
  if (shots) await shot(shots + '-look');
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('hero-page', { detail: 'bench' })));
  out.forge = await read('#kitbench');
  if (shots) await shot(shots + '-forge');
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('hero-page', { detail: 'look' })));
  await press('#czdone');
  await press('#ctltoggle');
  for (const d of ['kb', 'pad']){
    await press(`#howto [data-dev="${d}"]`);
    out['controls, ' + d] = await read('#howto');
    await press('#howtomore'); const all = await read('#howto'); out['controls, ' + d + ', all'] = all; await press('#howtomore');
  }
  await press('#howtoclose');
  await press('#settoggle');
  for (const d of ['kb', 'pad']){ await press(`#settings [data-bhero="mando"]`); await press(`#settings [data-bdev="${d}"]`); out['key binds, ' + d] = await read('#settings'); }
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })));
  // every chapter's briefing, the cards of what a win pays, and the lessons open to him
  Object.assign(out, await page.evaluate(() => {
    const said = (t) => ({ words: t.length, pack: /jet ?pack|jet fuel/i.test(t) ? [t.slice(0, 200)] : [], dark: /darksaber/i.test(t) ? [t.slice(0, 200)] : [] });
    const list = GAME.chapters(null, 'mando'), P = GAME.payoff;
    const all = (l) => ({ words: l.reduce((n, x) => n + x.words, 0), pack: l.flatMap(x => x.pack), dark: l.flatMap(x => x.dark) });
    return { briefings: all(list.map((c, i) => { const w = P.chapterPays(c, i === list.length - 1, 'mando'); const t = said(c.id + ': ' + [...w.gives, ...w.rows.map(r => r.nm + ', ' + r.say), ...w.parts].join('; ')); return i > list.findIndex(x => x.id === 'trial-first') ? { ...t, pack: [] } : t; })),   // (past the one that gives him the pack, its boosters may be named)
      'win cards': said(list.map(c => c.id).concat('refuge').map(id => { try { return P.payLine(id, 'mando') || ''; } catch(e){ return ''; } }).join(' ') + ' prizes ' + JSON.stringify(P.closestPrize('mando') || '')),
      training: said(GAME.lessonList('mando').filter(x => x.open).map(x => x.L.name + ' ' + x.L.sub).join(' · ')) };
  }));
  out.back = await page.evaluate(() => !!GAME.homeStage.info().pack);
  return out;
}
const names = (r, k) => Object.entries(r).filter(([, v]) => v[k] && v[k].length).map(([p, v]) => p + ': ' + v[k].join(' | '));
const CASES = {
  fresh: ['a new hero', {}, false, false],
  jedi: ["only the Jedi's story beaten", { sw_camp_jedi: '1' }, false, false],
  act1: ['Act I done', { sw_camp_ch_mando: JSON.stringify(['finding', 'finding-day', 'siege', 'archive', 'refuge', 'trial-first']), sw_camp_looks_mando: JSON.stringify(['finding', 'finding-day', 'siege', 'archive', 'refuge', 'trial-first']) }, true, false],
  won: ['his story beaten', { sw_camp_mando: '1' }, true, true],
};
for (const k of ONLY) if (CASES[k]){
  const [label, seed, pack, dark] = CASES[k];
  await open(seed);
  const r = await pages(k);
  const empty = Object.entries(r).filter(([p, v]) => p !== 'back' && !(v.words > 20)).map(([p]) => p);
  check(!empty.length, `${label}: every page was read (${Object.keys(r).length})` + (empty.length ? ', but not ' + empty.join(', ') : ''));
  for (const [what, key, known] of [['jetpack', 'pack', pack], ['Darksaber', 'dark', dark]]){
    const on = names(r, key);
    if (known) check(on.length >= 4, `${label}: the ${what} is on the pages (${on.length})`);
    else check(!on.length, `${label}: no page names the ${what}` + (on.length ? ':\n    ' + on.join('\n    ') : ''));
  }
  check(r.back === pack, `${label}: his figure ${pack ? 'wears the jetpack' : "has a bare back"}`);
}

// the page at an early chapter's close, with points to spend
if (ONLY.includes('run')){
  await open();
  await page.evaluate(() => { drawing(false); document.getElementById('overlay').style.display = 'none'; GAME.startCampaign(); GAME.G.mode = 'play'; GAME.startChapter(GAME.chapters().findIndex(c => c.id === 'siege')); });
  await page.waitForFunction(() => { for (const q of ['#chapcard.open .cc-opt', '#chapcard.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#armorypick.open [data-go]', '#armory.open [data-go]']){ const e = document.querySelector(q); if (e){ e.click(); return false; } } if (GAME.G.cutscene){ GAME.cutscene.skipScene(); return false; } return GAME.G.mode === 'play'; }, null, poll);
  const opened = await page.evaluate(() => { GAME.G.skillPoints = 3; return GAME.openSkillTree(); });
  check(opened, "an early chapter's close: the upgrade page opens");
  await page.evaluate((shots) => drawing(shots), !!SHOTS);
  await shot('upgrades');
  let all = { pack: new Set(), dark: new Set() };
  const cards = await page.$$eval('#skilltree [data-node]', l => l.map(e => e.dataset.node));
  for (const id of cards){ await press(`#skilltree [data-node="${id}"]`); const r = await read('#skilltree'); r.pack.forEach(x => all.pack.add(x)); r.dark.forEach(x => all.dark.add(x)); }
  check(!all.pack.size && !all.dark.size, `...names neither, on any of its ${cards.length} cards` + [...all.pack, ...all.dark].map(x => '\n    ' + x).join(''));
  const trained = await page.evaluate(() => { const c = document.querySelector('#skilltree [data-node="fleet"]'); if (!c) return 'no card'; c.click(); const b = document.querySelector('#skilltree [data-train="fleet"]'); if (!b) return 'no button'; b.click(); return GAME.G.skillPoints; });
  check(trained === 2, `...and Gunslinger can be trained (${trained} points left)`);
  check(await page.evaluate(() => /MOBILITY/.test(document.getElementById('skilltree').textContent)), '...under MOBILITY');
}
await browser.close();
for (const e of [...new Set(errors)]) console.error(e);
if (errors.length) failed = true;
console.log(failed ? 'NOT YET SMOKE FAILED' : 'NOT YET SMOKE PASSED');
process.exit(failed ? 1 : 0);

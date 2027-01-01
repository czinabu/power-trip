// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PAGES THAT SAY WHAT YOU EARNED (ui/ability-card.js): ranks, parts, powers, a keepsake and a pick of two, on the BUILT game:
//   npm run build && node tools/shots/reward-cards.mjs <out dir> [hero:card ...]
//   card: a rank's id (jedi:knight), part.<row>.<id> (jedi:part.hilt.exile), an ability's key (jedi:throw), keep or pick
//   (W=, H= the viewport, SCALE= its pixels, SIX=1 the Jedi's cards as Six, PW_CHROMIUM a Chromium binary)
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { noPhoneCard } from '../no-phone-card.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), [out, ...asked] = process.argv.slice(2);
const want = asked.length ? asked : ['jedi:knight', 'jedi:grandmaster', 'jedi:part.hilt.exile', 'jedi:throw', 'jedi:keep', 'mando:alor', 'trooper:legion'];
const W = +(process.env.W || 1280), H = +(process.env.H || 720), touch = W < 700 || H < 500;
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const heroes = [...new Set(want.map(w => w.split(':')[0]))], errors = [];
for (const hero of heroes){
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.SCALE || 1), hasTouch: touch })).newPage();
  await noPhoneCard(page);
  page.on('pageerror', e => errors.push(hero + ': ' + (e.stack || e.message))); page.on('console', m => { if (m.type() === 'error' || /picture|figure/.test(m.text())) errors.push(hero + ': ' + m.text()); });
  await page.addInitScript((hero) => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_camp_ch_' + hero, JSON.stringify(['siege', 'hoth', 'chase']));
      localStorage.setItem('sw_profile', JSON.stringify({ v: 1, heroes: { [hero]: { xp: 5200, rank: hero === 'trooper' ? 6 : 3, held: null, cleared: {}, missions: {}, medals: {}, won: 1, duels: 0, waves: 0, forms: 0, powers: 0, arcade: 0, revives: 0, squadWaves: 0, forks: {}, parts: null, sides: {}, secrets: {}, align: 0, alignPeak: { light: 0, dark: 0 }, sidePicks: {}, mercy: { spared: 0, struck: 0 }, top: 1, ng: { best: 0, runs: 0 }, raids: 0, raidLog: {} } } })); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('x', 'NotSupportedError')); };
  }, hero);
  await page.goto(pathToFileURL(root + '/dist/index.html').href);
  await page.waitForFunction(() => window.GAME && GAME.G && document.body.classList.contains('booted'), null, { timeout: 60000, polling: 300 });
  await page.evaluate(([h, six]) => {
    document.getElementById('hero-' + h).click();
    const c = GAME.gfx.composer, was = c.render.bind(c); window.__draw = false; c.render = (...a) => { if (window.__draw) was(...a); };
    GAME.setHero(h); GAME.setSandboxMap('room'); GAME.startSandbox(); GAME.G.mode = 'play'; GAME.G.paused = false; if (six) GAME.G.who = 'six'; document.getElementById('overlay').style.display = 'none';
  }, [hero, !!process.env.SIX]);
  await page.waitForFunction(() => GAME.G.mode === 'play' && !GAME.G.cutscene, null, { timeout: 30000, polling: 300 }).catch(async (e) => { console.log(await page.evaluate(() => JSON.stringify([GAME.G.mode, !!GAME.G.cutscene, GAME.G.hero]))); throw e; });
  for (const w of want.filter(w => w.startsWith(hero + ':'))){
    const id = w.slice(hero.length + 1);
    await page.evaluate(([h, id]) => {
      const P = GAME.PROFILE, ranks = P.ladder(h), i = ranks.findIndex(R => R.id === id); let u;
      if (i >= 0) u = P.rankCard(h, i);
      else if (id.startsWith('part.')){ const [, row, part] = id.split('.'); u = P.partCard(h, row, part); }
      else if (id === 'pick') u = { choice: (h === 'jedi' ? ['pull', 'path'] : ['jet1', 'cells1']).map(k => ({ id: k, nm: k.toUpperCase(), ds: '', tier: 1 })) };
      else if (id === 'keep') u = GAME.keepsakes.firstCard(h);
      else u = { key: id };
      window.__asked = u; if (u.choice) GAME.abilityCards.choice(u.choice, () => {}, () => true); else GAME.abilityCards.queue([u]);
    }, [hero, id]);
    await page.waitForFunction(() => { const G = GAME.G; if (!GAME.abilityCards.up()) { G.cutscene = null; } return GAME.abilityCards.up(); }, null, { timeout: 15000, polling: 200 });
    await page.evaluate(() => { window.__draw = true; });
    await page.waitForTimeout(+(process.env.WAIT || 6000));
    await page.screenshot({ path: path.join(out, `${hero}-${id.replace(/\./g, '-')}-${W}.png`), timeout: 120000 });
    console.log('shot', w);
    await page.evaluate(() => { window.__draw = false; document.querySelector('#abilitycard :is([data-next],[data-pick])').click(); });
    await page.waitForTimeout(400);
  }
  await page.close();
}
console.log('errors', errors.length, [...new Set(errors)].slice(0, 6));
await browser.close();

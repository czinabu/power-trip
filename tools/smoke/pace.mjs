// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PACE SMOKE — how fast a story run gets powerful (game/upgrades.js POINT_COST, data/skills.js CAPSTONES):
//   · the XP each story was measured to pay buys 3 to 4 points by the end of Act I and 13 to 16 by the end, each dearer than the last
//   · a run saved when a point cost a flat 500 XP keeps its points, its cards and how far it was to the next
//   · one capstone opens after Mustafar, a second after Spearhead and no third, in every hero's story, Six's and Act IV too
//   · survival still pays a point a wave, with no limit on capstones
//   npm run build && npm run smoke:pace

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const errors = [];
page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
await page.addInitScript(() => {
  try { for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1' })) localStorage.setItem(k, v); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
});
try {
  await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href);
  await page.waitForFunction(() => window.GAME && window.GAME.pace && document.body.classList.contains('booted'), null, { timeout: 60000 });
  await page.evaluate(() => { const g = GAME.gfx; g.composer.render = g.renderer.render = () => {}; document.getElementById('overlay').style.display = 'none'; });

  // XP measured with a scripted player, 2027-01-01: at the end of Act I, and of the story
  for (const [hero, act1, end] of [['jedi', 3976, 30870], ['mando', 5199, 22056], ['trooper', 5027, 21775]]){
    const r = await page.evaluate(([hero, act1, end]) => {
      const G = GAME.G; G.hero = hero; GAME.setHero(hero); GAME.startCampaign(); G.mode = 'play'; G.chapter = 1;
      const at = [], costs = []; let last = G.xpPoints;
      for (const total of [act1, end]){ while (G.xpEarned < total){ const c = GAME.pace.nextPointCost(); GAME.pace.gainXp(Math.min(40, total - G.xpEarned)); if (G.xpPoints > last){ last = G.xpPoints; costs.push(c); } } at.push(G.skillPoints); }
      return { at, costs };
    }, [hero, act1, end]);
    check(r.at[0] >= 3 && r.at[0] <= 4 && r.at[1] >= 13 && r.at[1] <= 16, hero + ': ' + r.at[0] + ' points when Act I closes, ' + r.at[1] + ' at the end');
    check(r.costs.every((c, i) => !i || c > r.costs[i - 1]), hero + ': each point costs more than the last (' + r.costs[0] + ' to ' + r.costs.at(-1) + ' XP)');
  }

  // old saves
  const old = await page.evaluate(() => {
    const G = GAME.G, out = {};
    G.hero = 'jedi'; GAME.setHero('jedi'); GAME.startCampaign(); G.mode = 'play'; G.chapter = 1;
    const base = JSON.parse(JSON.stringify(GAME.captureRun()));
    const load = (over, drop = []) => { const run = { ...JSON.parse(JSON.stringify(base)), ...over }; for (const k of drop) delete run[k]; GAME.pace.restoreRun(run); G.mode = 'play'; const a = [G.skillPoints, G.xpPoints, GAME.pace.xpTowardPoint(), GAME.pace.nextPointCost()]; GAME.pace.gainXp(1); return [...a, G.skillPoints]; };
    out.flat = load({ xpEarned: 5300, xpPoints: 10, skillPoints: 2, skillSpent: 8 }, ['xpPaid']);
    out.older = load({ xpEarned: 5300, skillPoints: 2, skillSpent: 8 }, ['xpPaid', 'xpPoints']);
    GAME.pace.gainXp(900); const kept = JSON.parse(JSON.stringify(GAME.captureRun())); const was = [G.skillPoints, G.xpPoints, GAME.pace.xpTowardPoint()];
    GAME.pace.restoreRun(kept); out.same = was.join() === [G.skillPoints, G.xpPoints, GAME.pace.xpTowardPoint()].join();
    return out;
  });
  check(old.flat.join() === '2,10,300,2075,2', 'a run from before keeps its points and is as far to the next as it was (' + old.flat.join(', ') + ')');
  check(old.older.join() === '2,10,0,2075,2', 'so does one from before XP paid in points (' + old.older.join(', ') + ')');
  check(old.same, 'a run saved now comes back the same');

  // capstones
  const caps = (hero, story, ids) => page.evaluate(([hero, story, ids]) => {
    const G = GAME.G, P = GAME.pace; G.hero = hero; GAME.setHero(hero); G.storyHero = story; G.skillSpent = 12;
    const list = GAME.chapters(), row = P.treeCards().filter(s => s.tier === 3 && !s.prof && !s.rank && !s.align && (!s.avail || s.avail())), out = {};
    const open = () => row.filter(P.skillEligible).length;
    for (const id of ids){
      G.chapter = G.chapterClosed = id ? list.findIndex(c => c.id === id) : -1;
      out.found = out.found !== false && (!id || G.chapter >= 0);
      const n = []; GAME.player.skills = {}; n.push(open()); for (const s of row){ GAME.player.skills[s.id] = 1; n.push(open()); }
      out[id || 'survival'] = n.join();
    }
    G.storyHero = null; G.chapter = -1; GAME.player.skills = {};
    return out;
  }, [hero, story, ids]);
  for (const hero of ['jedi', 'mando', 'trooper']){
    const c = await caps(hero, hero, ['jakku', 'mustafar', 'chase', 'spearhead', 'exegol', null]), n = hero === 'mando' ? 2 : 3;   // (SKY MARSHAL waits for the jetpack)
    const none = Array(n + 1).fill(0).join(), one = [n, ...Array(n).fill(0)].join(), two = [n, n - 1, ...Array(n - 1).fill(0)].join();
    check(c.found && c.jakku === none && c.mustafar === one && c.chase === one && c.spearhead === two && c.exegol === two, hero + ': one capstone after Mustafar, a second after Spearhead, no third (' + JSON.stringify(c) + ')');
    check(c.survival === Array.from({ length: n + 1 }, (_, i) => n - i).join(), hero + ': survival has no limit');
  }
  const six = await caps('jedi', 'six', ['wardens-clerk', 'quiet-house', 'night-vael-came', 'thirtieth-night']);
  check(six.found && six['wardens-clerk'] === '0,0,0,0' && six['quiet-house'] === '3,0,0,0' && six['night-vael-came'] === '3,0,0,0' && six['thirtieth-night'] === '3,2,0,0', 'Six: one, and a second when Act II closes (' + JSON.stringify(six) + ')');
  const gate = await caps('jedi', 'gate', ['gate-wake']);
  check(gate['gate-wake'] === '3,2,0,0', 'Act IV: two from the start');
} catch(e){ errors.push(e.stack || String(e)); }
await browser.close();
for (const e of [...new Set(errors)]) console.error(e);
if (errors.length) failed = true;
console.log(failed ? 'PACE SMOKE FAILED' : 'PACE SMOKE PASSED');
process.exit(failed ? 1 : 0);

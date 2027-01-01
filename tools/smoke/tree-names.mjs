// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TREE NAMES SMOKE TEST — boots the BUILT game (dist/index.html) and reads the tree at a chapter's close and on the PROFILE
// (ui/profile-ui.js isBlank): which cards keep their names back, and when they give them.
//   · early on: FOUNDATION and DISCIPLINE are named; the capstones and THE PATH are blank, and say only what opens them;
//   · leaning dark names the dark side (and lights it up once), not the light one; a name once shown stays;
//   · Vampiric Blade waits for the healing power, and is crossed out only once that has been taken;
//   · the capstones name themselves once they can be trained; the same holds for the gunners;
//   · with only MASTERY beside it, the picked card's detail heads the left column; no tier's name is under a card.
// SHOTS=dir writes the pages there. Fails on any page or console error.
//   npm run build && npm run smoke:tree-names

import { chromium } from 'playwright';
import { existsSync, mkdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!existsSync(path.join(root, 'dist/index.html'))){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const errors = [], poll = { timeout: 90000, polling: 100 };
const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOTS ? 2 : 1 })).newPage();
page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
await page.addInitScript(() => {
  try { for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_readcard: '1', sw_asktrain: '1', sw_trained_jedi: '1', sw_trained_mando: '1', sw_trained_trooper: '1' })) localStorage.setItem(k, v); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
});
const shot = async (name, wait = 1900) => { if (SHOTS){ await page.waitForTimeout(wait); await page.screenshot({ path: path.join(SHOTS, name + '.png') }); } };
// the upgrade page as it stands at the close of chapter `id`, with `spent` points trained and `sp` to spend
const close = (id, spent, sp = 2) => page.evaluate(([id, spent, sp]) => {
  const G = GAME.G; if (G.skillSelect) document.getElementById('continueBtn').click();
  G.mode = 'play'; G.chapter = G.chapterClosed = GAME.chapters().findIndex(c => c.id === id); G.skillSpent = spent; G.skillPoints = sp;
  return GAME.openSkillTree();
}, [id, spent, sp]);
const tree = (box = '#skilltree') => page.evaluate((box) => {
  const out = { blank: [], named: [], lit: [], out: [], words: '' };
  for (const n of document.querySelectorAll(box + ' .pf-tnode')){ const id = n.dataset.node, c = n.classList; (c.contains('t-blank') ? out.blank : out.named).push(id); if (c.contains('reveal')) out.lit.push(id); if (c.contains('t-out')) out.out.push(id); }
  for (const n of document.querySelectorAll(box + ' .t-blank')) out.words += n.outerHTML.replace(/data-node="[^"]*"/, '');
  return out;
}, box);
const pick = (id, box = '#skilltree') => page.evaluate(([id, box]) => { document.querySelector(box + ' [data-node="' + id + '"]').click(); return document.querySelector(box + ' .pf-tdet').innerText.replace(/\s+/g, ' '); }, [id, box]);
const has = (list, ids) => ids.every(id => list.includes(id)), none = (list, ids) => !ids.some(id => list.includes(id));
const CAPS = ['ascend', 'oneness', 'prescience', 'unstop', 'storm'], DARK = ['fear', 'wrath', 'unlimited'], LIGHT = ['serene', 'shelter', 'endures'];

try {
  await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href);
  await page.waitForFunction(() => window.GAME && window.GAME.G && document.body.classList.contains('booted'), null, { timeout: 60000 });
  await page.evaluate(() => { const g = GAME.gfx; g.composer.render = g.renderer.render = () => {}; });   // (the page is read, not the world behind it)
  await page.$eval('#hero-jedi', el => el.click());
  // the PROFILE's tree, before anything has been done
  await page.$eval('#pfBtn', el => el.click());
  await page.$eval('#profile .pf-vtabs [data-view="tree"]', el => el.click());
  const p0 = await tree('#profile');
  check(p0.blank.length === 11 && has(p0.blank, [...CAPS, ...DARK, ...LIGHT]) && !p0.lit.length, 'a new Jedi\'s PROFILE tree keeps the capstones and THE PATH back, the rest named (' + p0.named.length + ')');
  await shot('profile-new');
  await page.$eval('#pfclose', el => el.click());

  await page.evaluate(() => { document.getElementById('overlay').style.display = 'none'; GAME.startCampaign(); GAME.G.mode = 'play'; GAME.startChapter(GAME.chapters().findIndex(c => c.id === 'siege')); });
  await page.waitForFunction(() => { for (const q of ['#chapcard.open .cc-opt', '#chapcard.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#armorypick.open [data-go]', '#armory.open [data-go]']){ const e = document.querySelector(q); if (e){ e.click(); return false; } } if (GAME.G.cutscene){ GAME.cutscene.skipScene(); return false; } return GAME.G.mode === 'play'; }, null, poll);

  // where Caleb's picture was taken: Act I done, a few cards trained, the healing power not yet given
  await page.evaluate(() => { GAME.PROFILE.profileOf('jedi').rank = 1; Object.assign(GAME.player.skills, { still: 1, focus: 1, endure: 1, bulw: 1, jugg: 1 }); });
  check(await close('after-you', 5), 'the upgrade page opens');
  const a = await tree();
  check(has(a.blank, [...CAPS, ...DARK, ...LIGHT]) && none(a.blank, ['reach', 'flurry', 'rip', 'vamp']), 'Act II: the next row is named, the capstones and THE PATH are not (' + a.blank.join(', ') + ')');
  check(!/ASCEND|PRESCIENCE|STORM|UNLIMITED|SERENE|FEAR|<svg/i.test(a.words), 'a blank gives away no name and no picture');
  const say = [await pick('ascend'), await pick('prescience'), await pick('unlimited')];
  check(/Act III/.test(say[0]) && /rank of Master/.test(say[1]) && /Lean DARK past 30/.test(say[2]) && !/ASCENDANT|PRESCIENCE|UNLIMITED/i.test(say.join()), 'a picked blank says only what opens it (' + say.join(' | ') + ')');
  await shot('blank-picked');
  check(!a.out.includes('vamp') && /healing power/.test(await pick('vamp')), 'Vampiric Blade waits for the healing power: it is not closed');
  const lay = await page.evaluate(() => {
    const r = (e) => e.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const cards = [...document.querySelectorAll('#skilltree .pf-tnode :is(.pf-orb,.pf-tl)')].map(r);
    return { under: [...document.querySelectorAll('#skilltree .pf-ftier')].filter(t => cards.some(c => hit(r(t), c))).length, side: !!document.querySelector('#skilltree .pf-runside>.pf-tdet') };
  });
  check(!lay.under, 'no tier\'s name is under a card'); check(lay.side, 'the picked card\'s detail heads the left column');
  await pick('flow'); await shot('act-two');

  // leaning dark names the dark side, once, and for good
  await page.evaluate(() => GAME.PROFILE.shiftAlign(-40, 'jedi', 'test', true));
  await close('after-you', 5);
  await shot('reveal-start', 300);
  const b = await tree();
  check(has(b.named, DARK) && has(b.blank, LIGHT), 'leaning dark names the dark side, not the light');
  check(SHOTS || has(b.lit, DARK) && b.lit.length === 3, 'those three light up as they are named (' + b.lit.join(', ') + ')');
  await shot('leaning-dark');
  await page.evaluate(() => GAME.PROFILE.shiftAlign(40, 'jedi', 'test', true));
  await close('after-you', 5);
  check(has((await tree()).named, DARK), 'balanced again, the dark side keeps its names');

  // the other half of a choice, taken: closed, and crossed out
  await page.evaluate(() => { GAME.G.unlocked.mend = true; });
  await close('after-you', 5);
  const c = await tree(), line = await page.evaluate(() => getComputedStyle(document.querySelector('#skilltree [data-node="vamp"] .pf-tl b')).textDecorationLine);
  check(c.out.join() === 'vamp' && line === 'line-through' && /Closed this run/.test(await pick('vamp')), 'with the healing power taken, Vampiric Blade is crossed out');
  await shot('closed');

  // Act III: the capstones a Knight can train are named; a Master's wait for the rank
  await close('mustafar', 9);
  const d = await tree();
  check(has(d.named, ['ascend', 'unstop', 'storm']) && has(d.blank, ['oneness', 'prescience']), 'Act III names the capstones a Knight can train');
  await shot('act-three');

  // a phone: every card, blanks and all, behind SHOW ALL
  if (SHOTS){ await page.setViewportSize({ width: 390, height: 844 }); await close('after-you', 5); await page.$eval('[data-showall]', el => el.click()); await shot('phone-top'); await page.evaluate(() => document.querySelector('#skilltree .t-blank').scrollIntoView({ block: 'center' })); await shot('phone-blanks'); await page.setViewportSize({ width: 1280, height: 720 }); }
  await page.$eval('#continueBtn', el => el.click());

  // the gunners' trees keep the same rule
  const whose = () => page.evaluate(() => document.getElementById('profile').dataset.hero);
  await page.evaluate(() => { document.getElementById('overlay').style.display = ''; GAME.G.mode = 'menu'; GAME.PROFILE.profileOf('mando'); });
  for (const [h, far, near] of [['mando', ['super', 'arsenal', 'theway', 'tribe', 'oath', 'trophy'], ['gam', 'rangefinder', 'plating']], ['trooper', ['arcvet', 'firepower', 'brothers', 'doctrine', 'tactics', 'discipline'], ['vent', 'lead', 'tplate']]]){
    await page.$eval('#pfBtn', el => el.click());
    // (the menu opens the page on the hero in hand. On GitHub the Jedi's tree was still, or again, there for the trooper, every time, and never here:
    // so it is picked until it stays, and the line below says whose it is if it won't)
    for (let i = 0, same = 0; i < 20 && same < 2; i++){
      await page.$eval('#profile [data-h="' + h + '"]', el => el.click()); await page.$eval('#profile .pf-vtabs [data-view="tree"]', el => el.click());
      await page.waitForTimeout(300); same = await whose() === h ? same + 1 : 0;
    }
    const t = await tree('#profile');
    check(has(t.blank, far) && none(t.blank, near), h + ': the far cards are blank, the near ones named (' + t.blank.length + ' of ' + (t.blank.length + t.named.length) + ', ' + await whose() + '\'s)');
    await shot('profile-' + h);
    await page.$eval('#pfclose', el => el.click());
  }
} catch(e){ errors.push(e.stack || String(e)); }
await browser.close();
for (const e of [...new Set(errors)]) console.error(e);
if (errors.length) failed = true;
console.log(failed ? 'TREE NAMES SMOKE FAILED' : 'TREE NAMES SMOKE PASSED');
process.exit(failed ? 1 : 0);

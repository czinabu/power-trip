// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SUBTITLES AND THE HUD'S SHOW AND HIDE on the BUILT game (src/ui/subtitles.js, hud-show.js, readability.js): long lines split
// without losing a word, the HUD grows with the screen, each part is up while it matters, and Settings changes all of it.
//   npm run build && npm run smoke:hud            (HERO=jedi|mando|trooper, jedi by default)

import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { splitSay, pieceAt } from '../../src/ui/subtitles.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), hero = process.env.HERO || 'jedi';
const check = (ok, what) => { if (!ok){ console.error('FAIL: ' + what); process.exitCode = 1; } else console.log('ok: ' + what); };

/* the words */
const LONG = 'Training blades, first to yield. Ilsa is faster than you and knows it. Block her chain, then answer when she overreaches.';
for (const t of ['Hold the door.', LONG, 'word '.repeat(60).trim(), 'x'.repeat(200)]){
  const p = splitSay(t);
  check(p.join(' ') === t && (t.length > 180 || p.every(s => s.length <= 100)), 'a line of ' + t.length + ' letters: ' + p.length + ' piece(s), every word kept');
}
check(pieceAt(splitSay(LONG), 0) === 0 && pieceAt(splitSay(LONG), 1) === 1, 'the pieces come in order');

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 400, height: 225 } });
page.on('pageerror', e => { console.error('FAIL: page error ' + e.message); process.exitCode = 1; });
await page.addInitScript(() => {
  localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
});
await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href);
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('boot').hidden, null, { timeout: 90000, polling: 250 });
const has = (c) => page.evaluate(c => document.body.classList.contains(c), c);
// (two minutes: the sandbox's first frame alone takes up to one on a slow runner)
const until = (fn, what, arg) => page.waitForFunction(fn, arg, { timeout: 120000, polling: 100 }).then(() => check(true, what), () => check(false, what));
await page.$eval('#hero-' + hero, e => e.click());

/* Settings */
await page.evaluate(() => document.getElementById('textsizectl').click());
check(await page.evaluate(() => GAME.G.textSize === 'large' && localStorage.getItem('sw_textsize') === 'large' && document.getElementById('textsizeval').textContent === 'LARGE'), 'a setting steps to its next choice and is saved');
await page.evaluate(() => { document.getElementById('hudlevelctl').click(); document.getElementById('setresetyes').click(); });
check(await page.evaluate(() => GAME.G.textSize === 'medium' && GAME.G.hudLevel === 'smart' && GAME.G.hints === 'auto'), 'reset puts them back');
const ui = async (w, h) => { await page.setViewportSize({ width: w, height: h }); await page.waitForFunction(w => innerWidth === w, w); await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); return page.evaluate(() => +getComputedStyle(document.documentElement).getPropertyValue('--ui')); };
const small = await ui(1280, 720), big = await ui(3840, 2160); await page.setViewportSize({ width: 400, height: 225 });
check(small === 1 && big > 2.5, 'the HUD grows with the screen: ' + small + ' at 720p, ' + big + ' at 4K');

/* play */
await page.evaluate(() => { document.getElementById('overlay').style.display = 'none'; GAME.setSandboxMap('room'); GAME.startSandbox(); GAME.G.mode = 'play'; GAME.G.paused = false; });
await until(() => GAME.G.gt > 0.3, 'in play');
check(!await has('hv-rest'), 'the vitals are up as play starts');
const later = (s) => page.evaluate(s => { GAME.G.gt += s; }, s);   // (the game's clock, moved on: a slow machine draws a second of it in ten)
await later(5);
await until(() => document.body.classList.contains('hv-rest'), '...and go after a quiet moment');
await page.evaluate(() => { GAME.player.hp -= 20; });
await until(() => !document.body.classList.contains('hv-rest'), 'a hit brings them back');
const hints = () => page.evaluate(() => [...document.querySelectorAll('#basics .ab.hint')].filter(e => e.offsetParent).map(e => e.id));
const first = await hints(); check(first.length === 1, 'one button hint up at a time: ' + first.join(', '));
const button = hero === 'jedi' ? 0 : 2;   // (the first hint: the saber's, or the gunner's brace)
for (let i = 0; i < 5; i++){ await page.evaluate(button => { for (const type of ['mousedown', 'mouseup']) document.dispatchEvent(new MouseEvent(type, { button, bubbles: true })); }, button); await page.waitForTimeout(700); }
await until(id => !document.getElementById(id).offsetParent, 'a move used five times drops its hint', first[0]);
check((await hints()).length === 1, '...and the next one has its turn');
const label = () => !!document.getElementById('hplabel').offsetParent;
check(await has('hv-quiet') && !await page.evaluate(label), 'the bars carry no labels');
await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'o', bubbles: true })));
await until(id => !!document.getElementById(id).offsetParent, 'HOLD O brings it back', first[0]);
check(await page.evaluate(label), '...with the labels');
await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keyup', { key: 'o', bubbles: true })));
await until(() => document.body.classList.contains('hv-noxp'), 'letting go of O puts the XP line away');   // (or the next check sees the line O brought up, before the XP is counted)
await page.evaluate(() => { GAME.G.xp = (GAME.G.xp || 0) + 50; });
await until(() => !document.body.classList.contains('hv-noxp'), 'earned XP shows');
await later(5);
await until(() => document.body.classList.contains('hv-noxp'), '...and goes');

/* a long line on the strip */
await page.setViewportSize({ width: 1280, height: 720 });
await page.evaluate(t => { GAME.clearComms(); GAME.comms([{ who: 'TEST', say: t }], { now: true }); }, LONG);
await until(() => document.querySelector('.cm-say').textContent.startsWith('Training'), 'the first piece is up');
await page.waitForTimeout(500);
const over = await page.evaluate(() => { const c = document.getElementById('comms').getBoundingClientRect();
  return ['status', 'actionbar'].flatMap(id => [...document.getElementById(id).children]).filter(e => e.id !== 'stancesyn').map(e => e.getBoundingClientRect()).some(b => b.width && b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top); });
check(!over, 'the subtitle is clear of the vitals and the action bar');
await page.evaluate(() => GAME.updateComms(5));
await until(() => document.querySelector('.cm-say').textContent.startsWith('Block her'), 'then the second');

/* where a voice comes from (game/voice-from.js): the mark by the name */
const voice = (who, say = 'Over here.') => page.evaluate(([who, say]) => { GAME.clearComms(); GAME.comms([{ who, say }], { now: true }); GAME.updateComms(0.01); GAME.updateComms(0.01);
  const d = document.querySelector('#comms .cm-who').dataset; return (d.via || 'here') + (d.word ? ' ' + d.word : ''); }, [who, say]);
check(await voice('MASTER VAEL') === 'comm COMLINK', 'somebody far away is on the comlink, and the word says so');
check(await voice('MASTER VAEL') === 'comm', '...then the mark alone');
check(await voice('DARTH VEXIS') === 'force THROUGH THE FORCE', 'Vexis needs no comlink');
check(await voice('A FARMER') === 'here' && await voice('YOU') === 'here', 'a stranger and you have no mark');
await page.evaluate(() => { const p = GAME.player.group ? GAME.player.group.position : { x: 0, z: 0 }; GAME.squad.addSquadmate({ x: p.x + 3, z: p.z + 3 }, { def: { name: 'MASTER VAEL', role: 'jedi', hero: 'jedi', cast: 'MASTER VAEL', stance: 'soresu', blade: 0x4a86ff, model: 'acolyte', color: 0xd2c4a2, eye: 0x4a86ff, cloth: 0x3b2a1e }, cap: 99 }); });
check(await voice('MASTER VAEL') === 'here', 'beside you he has none');
await page.evaluate(() => { GAME.squad.dismissSquadmate(); GAME.clearComms(); });

/* the other levels */
await page.evaluate(() => { GAME.player.hp = 1e9; GAME.G.hudLevel = 'full'; });
await until(() => !document.body.classList.contains('hv-rest') && !document.body.classList.contains('hv-noxp'), 'FULL keeps it all up');
check(await page.evaluate(label) && !await has('hv-quiet'), '...with its labels');
await page.evaluate(() => { GAME.G.hudLevel = 'minimal'; });
await later(3);
await until(() => !document.querySelector('#basics').offsetParent && document.body.classList.contains('hv-noxp') && !document.body.classList.contains('compass-on'), 'MINIMAL does without the hints, the XP line and the compass');

/* on a mission: the mark in the world points the way, the powers go in a lull and come back with a fight */
await page.setViewportSize({ width: 400, height: 225 });
await page.evaluate(() => { GAME.G.hudLevel = 'smart'; GAME.startMission('salthollow', 0); GAME.G.mode = 'play'; GAME.G.paused = false; });
await until(() => GAME.G.mission && document.getElementById('objlist').classList.contains('on'), 'the objective is up');
check(!await has('minimap-on') && !await has('compass-on'), 'no corner map or compass beside it');
await page.evaluate(() => { GAME.enemies.length = 0; GAME.G.spawnQueue.length = 0; });
await until(() => { GAME.enemies.length = 0; GAME.G.gt += 1; return document.body.classList.contains('hv-calm'); }, 'the powers go in a lull');
await browser.close();

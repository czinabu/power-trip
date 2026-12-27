// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// START SMOKE — the title screen comes up on every kind of save, from the source files (npm run dev) and built. The menu
// draws itself while the game's files are still loading, and what it asks for depends on what the player has done, so a
// file read too early only breaks for a player with that save. The source files matter: the build turns a value read too
// early into `undefined`, which a browser running the files themselves stops on.
//   npm run build && npm run smoke:start            (ONLY=dev or ONLY=built runs one of the two)

import { chromium } from 'playwright';
import { createServer } from 'vite';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const check = (ok, what) => { if (!ok){ console.error('FAIL: ' + what); process.exitCode = 1; } else console.log('ok: ' + what); };

const slot = (hero, run) => JSON.stringify({ v: 1, at: 1000, hero, progress: {}, where: '', run: { idx: 0, chapter: 1, story: {}, checkpoint: { idx: 0, waveTotal: 4, boss: false }, ...run } });
const beaten = { sw_camp_jedi: '1' }, all = { sw_camp_jedi: '1', sw_camp_mando: '1', sw_camp_trooper: '1' };
const last = (m, id) => ({ sw_last_play: JSON.stringify({ m, id }) });
// what's in the save, and what CONTINUE says on it (null: no CONTINUE)
const SAVES = {
  'nothing saved': [{}, null],
  'a story under way': [{ sw_save_auto: slot('jedi', {}) }, /^Story · /],
  "the Mando's story under way": [{ sw_save_0: slot('mando', {}) }, /^Story · /],
  "the trooper's story, saved at a chapter's close": [{ sw_save_2: slot('trooper', { closed: true }) }, /^Story · /],
  'a story beaten': [beaten, null],
  'every story beaten': [all, null],
  'a story beaten, Act IV under way': [{ ...beaten, sw_save_auto: slot('jedi', { tale: 'gate' }) }, /^Act IV · CH /],
  'a story beaten, New Game+ under way': [{ ...beaten, sw_save_1: slot('jedi', { ng: 1 }) }, /^Story · NG\+ I/],
  'last played: the hub': [{ ...beaten, ...last('temple') }, /^Back to /],
  'last played: survival': [{ ...all, ...last('endless') }, /^Survival$/],
  'last played: a mission': [{ ...beaten, ...last('mission', 'refuge') }, /^Mission · /],
};

const server = process.env.ONLY === 'built' ? null : await createServer({ root, logLevel: 'error', server: { port: 0, hmr: false, watch: null } });
if (server) await server.listen();
const FROM = {};
if (server) FROM['source files'] = server.resolvedUrls.local[0];
if (process.env.ONLY !== 'dev') FROM.built = pathToFileURL(path.join(root, 'dist/index.html')).href;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function start(from, name){
  const [save, says] = SAVES[name], what = `${name} (${from}): `;
  const context = await browser.newContext({ viewport: { width: 640, height: 360 } }), page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.stack || e.message));
  await page.addInitScript((save) => { localStorage.setItem('jpt_quality', 'low'); for (const k in save) localStorage.setItem(k, save[k]); }, save);
  await page.goto(FROM[from], { waitUntil: 'commit' });
  await page.waitForFunction(() => window.GAME || document.getElementById('crash'), null, { timeout: 90000 }).catch(() => errors.push('it never started'));
  const cont = await page.evaluate(() => { const el = document.getElementById('mode-continue'); return window.GAME && !el.hidden ? document.getElementById('contMd').textContent : null; });
  check(!errors.length, what + 'starts ' + errors.slice(0, 1).join());
  if (!errors.length) check(says ? says.test(cont || '') : cont === null, what + 'CONTINUE says ' + JSON.stringify(cont));
  await context.close();
}
if (server) await start('source files', 'nothing saved');   // (alone: the dev server readies its files on the first visit)
const jobs = Object.keys(FROM).flatMap(from => Object.keys(SAVES).map(name => [from, name])).filter(([from, name]) => from === 'built' || name !== 'nothing saved');
await Promise.all([0, 1].map(async () => { while (jobs.length) await start(...jobs.shift()); }));
await browser.close();
if (server) await server.close();
console.log(process.exitCode ? 'START SMOKE FAILED' : 'START SMOKE PASSED');

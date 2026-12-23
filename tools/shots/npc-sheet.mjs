// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NPC SHEET (testing only): any units in a row, from the front, the back and close up, off a running dev server:
//   npx vite --port 5181 &   node tools/shots/npc-sheet.mjs <out-dir> [units.json]
// units.json: [{ "t": an enemy type's id or a whole def, "o": buildEnemyMesh's options }, …] (default: the units in
// Blender outfits, enemies/outfit.js). CHROMIUM=<path> picks the browser, URL=<another server> shoots that one
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';

const clone = (cloth, variant, o = {}) => ({ t: { model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth, ranged: true, ...o }, o: { variant } });
const mando = (color, cloth) => ({ t: { model: 'mandalorian', color, eye: 0xffa040, cloth, ranged: true } });
const UNITS = [clone(0x2f7fd6, 0), clone(0xb08a2a, 2, { eye: 0xff3a2a }), clone(0x2f7fd6, 4), clone(0x5a1a1a, 1, { color: 0x2c2e34, eye: 0xff2a2a }),
  { t: { model: 'marshal', color: 0x1f2026, eye: 0xff3a2a, cloth: 0xc9a040, ranged: true } }, mando(0x5f7a8c, 0x7a2a22), mando(0x4e6e5a, 0x6a5a2a)];
const out = path.resolve(process.argv[2] || 'shots/npcs'), units = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : UNITS;
const VIEWS = { front: { turn: 0.35, eye: [0, 1.5, 9], at: [0, 1.25, 0] }, back: { turn: 2.7, eye: [0, 1.6, 9], at: [0, 1.25, 0] }, close: { turn: -0.5, eye: [2.4, 1.9, 4.2], at: [2.4, 1.5, 0] } };
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 800 } });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto((process.env.URL || 'http://localhost:5181') + '/tools/shots/lineup/?row=none');
await page.waitForFunction(() => window.__ready, null, { timeout: 200000 });
let fresh = true;
for (const [name, view] of Object.entries(VIEWS)){
  const jpg = await page.evaluate(([u, v, f]) => window.__units(u, v, f), [units, view, fresh]); fresh = false;
  writeFileSync(path.join(out, name + '.jpg'), Buffer.from(jpg.split(',')[1], 'base64'));
  console.log('shot', name);
}
await browser.close();

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FACES OF EVERYONE ELSE (testing only): the bare heads of allies, enemies and civilians close up, still and talking, as one contact sheet:
//   npx vite --port 5181 &   node tools/shots/faces-npc.mjs <out.jpg> [units.json, as npc-sheet.mjs takes them]
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import path from 'path';
const out = path.resolve(process.argv[2] || 'shots/faces-npc.jpg'), W = +(process.env.SIZE || 480);
const saber = (o = {}) => ({ t: { model: 'acolyte', color: 0xd2c4a2, eye: 0x4a86ff, cloth: 0x4a3a2a, ...o }, o: {} });
const UNITS = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : [...[1, 2, 3, 4].map(seed => ({ civ: 'archivist', seed })), ...[0, 1].map(seed => ({ civ: 'foundling', seed })), { t: 'officer' }, saber()];
mkdirSync(path.dirname(out), { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: W } });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto((process.env.URL || 'http://localhost:5181') + '/tools/shots/lineup/?row=none');
await page.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const sheet = await page.evaluate(async ({ units, W }) => {
  const c = document.createElement('canvas'); c.width = units.length * W; c.height = 3 * W; const x = c.getContext('2d');
  for (const [i, u] of units.entries()){
    let y = 1.65;
    for (const [r, v] of [{ turn: 0 }, { turn: 0.65 }, { turn: -0.5, say: 0.16 }].entries()){
      const view = { ...v, eye: [0, y + 0.05, 1.5], at: [0, y, 0], fov: +(window.__fov || 17) };
      if (!r){ window.__units([u], view, true); const g = window.__items[0].g; g.updateMatrixWorld(true); const h = g.userData.jaw || g.userData.lids; if (h){ y = h.matrixWorld.elements[13] + 0.05; view.eye[1] = y + 0.05; view.at[1] = y; } }
      const im = new Image(); im.src = window.__units([{ ...u, say: v.say || 0 }], view, false); await im.decode(); x.drawImage(im, i * W, r * W, W, W);
    }
  }
  return c.toDataURL('image/jpeg', 0.9);
}, { units: UNITS, W });
writeFileSync(out, Buffer.from(sheet.split(',')[1], 'base64'));
await browser.close();

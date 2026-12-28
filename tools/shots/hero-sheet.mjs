// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HERO SHEET (testing only): one hero in one or more looks, from all round and close up, from one page load:
//   npx vite --port 5181 &   node tools/shots/hero-sheet.mjs <out-dir> <jedi|mando|trooper> [looks.json] [views]
//   looks.json: { "name": <partial look, model/appearance.js>, ... } (default: the default look). views: a comma list of VIEWS
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'fs';
import path from 'path';
const [out, which = 'mando', file, pick] = process.argv.slice(2);
const VIEWS = {   // turn: which way he faces (0: the camera)
  front: { turn: 0.35, eye: [0, 1.5, 5.9], at: [0, 1.42, 0] }, back: { turn: 2.7, eye: [0, 1.7, 5.9], at: [0, 1.42, 0] }, side: { turn: 1.57, eye: [0, 1.5, 5.9], at: [0, 1.42, 0] },
  upper: { turn: 0.4, eye: [0, 2.45, 2.5], at: [0, 2.25, 0] }, nape: { turn: 2.7, eye: [0, 2.6, 2.6], at: [0, 2.2, 0] },
  throat: { turn: 0.5, eye: [0, 2.35, 1.1], at: [0, 2.2, 0] }, throatL: { turn: -0.7, eye: [0, 2.35, 1.1], at: [0, 2.2, 0] },
  head: { turn: 0.5, eye: [0, 2.68, 1.5], at: [0, 2.58, 0] }, waist: { turn: 0.4, eye: [0, 1.6, 2.4], at: [0, 1.45, 0] }, legs: { turn: 0.4, eye: [0, 0.8, 2.6], at: [0, 0.55, 0] },
  hipR: { turn: -1.2, eye: [0, 1.7, 1.7], at: [0, 1.5, 0] }, hipL: { turn: 1.2, eye: [0, 1.7, 1.7], at: [0, 1.5, 0] },
  calves: { turn: 2.7, eye: [0, 0.9, 2.6], at: [0, 0.6, 0] }, left: { turn: -1.35, eye: [0, 1.9, 2.6], at: [0, 1.75, 0] }, right: { turn: 1.35, eye: [0, 1.9, 2.6], at: [0, 1.75, 0] },
  flank: { turn: 2.5, eye: [0.25, 1.85, 1.5], at: [0.12, 1.75, 0] },
  play: { turn: 3.3, eye: [0.5, 2.6, 5.2], at: [0.5, 1.7, 0], fov: 55 },
};
mkdirSync(out, { recursive: true });
const looks = file && file !== '-' ? JSON.parse(readFileSync(file, 'utf8')) : { default: {} }, views = (pick || 'front,back,upper,nape').split(',');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 640, height: 900 } });
page.on('pageerror', e => console.log('ERR', e.message)); page.on('console', m => { if (/did not load|no .* variant/.test(m.text())) console.log(m.text()); });
await page.goto(`${process.env.URL || 'http://localhost:5181'}/tools/shots/lineup/?row=heroes&relax=1&only=${which}${process.env.QS ? '&' + process.env.QS : ''}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 300000 });
for (const [name, look] of Object.entries(looks)) for (const [i, v] of views.entries()){
  const img = await page.evaluate(a => window.__shoot(a), { which, look: i ? null : look, ...VIEWS[v] });
  writeFileSync(path.join(out, `${name}-${v}.jpg`), Buffer.from(img.split(',')[1], 'base64'));
}
await browser.close();

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TROOPER SHEET SHOTS (testing only): the playable trooper's looks, from a running dev server (tools/shots/trooper-sheet):
//   npx vite --port 5181 &   node tools/shots/trooper-sheet.mjs <out-dir> [shot ...]
//   a shot is kit:turn:view:pose[:slot=variant,…], e.g. arc:0.5:full:stand:hgear=macro (the default set covers every kit)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
const out = path.resolve(process.argv[2] || 'shots/trooper');
const list = process.argv.slice(3).length ? process.argv.slice(3) : [
  ...['arc', 'phase2', 'captain', 'commando'].flatMap(v => [`${v}:0.5:full:stand`, `${v}:3.6:full:stand`]),
  'arc:0.5:head:stand', 'arc:0.4:upper:stand', 'arc:0.6:full:aim', 'arc:0.9:full:crouch', 'commando:0.5:head:stand',
];
const PARTS = {
  arc: {}, phase2: { helmet: 'phase2', arms: 'phase2', torso: 'phase2', legs: 'phase2', kama: 'none' },
  captain: { helmet: 'captain', arms: 'captain', torso: 'phase2', legs: 'phase2' },
  commando: { helmet: 'commando', arms: 'commando', torso: 'commando', legs: 'commando', kama: 'none' },
};
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 600, height: 900 } });
page.on('pageerror', e => console.log('ERR', e.message));
page.on('console', m => { if (m.type() === 'error') console.log(m.text().slice(0, 300)); });
// (the first load after a model file changes can hang while the dev server reloads: ask again rather than wait)
for (let tries = 0; ; tries++){
  await page.goto(`${process.env.URL || 'http://localhost:5181'}/tools/shots/trooper-sheet/${process.env.QUERY || ''}`);
  try { await page.waitForFunction(() => window.__ready, null, { timeout: 25000 * (tries + 1) }); break; } catch (e){ if (tries > 3) throw e; }
}
for (const s of list){
  const [who, turn, view, pose, swap] = s.split(':');
  const extra = process.env.LOOK ? JSON.parse(process.env.LOOK) : {};   // LOOK='{"parts":{…},"palette":{…}}' over every shot
  const look = { ...extra, parts: { ...PARTS[who], ...extra.parts, ...Object.fromEntries((swap || '').split(',').filter(Boolean).map(x => x.split('='))) } };
  const url = await page.evaluate(o => window.sheet(o), { look, turn: +turn, view, pose: pose || 'stand' });
  writeFileSync(path.join(out, s.replace(/[:=,]/g, '_') + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
}
console.log('shot', list.length);
await browser.close();

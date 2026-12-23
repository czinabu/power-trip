// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NPC HAIR (testing only): the units with loose hair (a tail, a braid, long hair) run, stop, turn and take a blast, from
// behind and to the side, off a running dev server; enemies/upper.js hairSwing moves it:
//   npx vite --port 5181 &   node tools/shots/npc-hair.mjs <out-dir>        (CHROMIUM=<path> picks the browser)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
const saber = look => ({ t: { model: 'acolyte', color: 0x2a2a30, eye: 0xff3a2a }, o: { look } });
const UNITS = [saber('SERA QUILL'), { t: 'acolyte', o: { face: 5 } }, saber('MASTER VAEL'), { t: 'acolyte', o: { face: 3 } }, { civ: 'youngling', seed: 0 }, { civ: 'youngling', seed: 2 }];
const out = path.resolve(process.argv[2] || 'shots/npc-hair'); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 420 } });
page.on('pageerror', e => console.log('ERR', e.message));
await page.goto((process.env.URL || 'http://localhost:5181') + '/tools/shots/lineup/?row=none');
await page.waitForFunction(() => window.__ready, null, { timeout: 200000 });
const shots = await page.evaluate(async units => {
  const { updateUpper } = await import('/src/enemies/upper.js'), { gust, stepWind } = await import('/src/fx/wind.js');
  const VIEW = { turn: 0, eye: [0, 1.9, 9.2], at: [0, 1.85, 0], fov: 14, gap: 1.05 };
  __units(units, VIEW, true);
  const os = __items.map(() => ({ state: 'idle' })), imgs = [];
  let v = 0, z = 0, yaw = 2.5;
  for (let f = 0; f < 150; f++){
    const dt = 1 / 30, run = f >= 15 && f < 60;
    v += ((run ? 7 : 0) - v) * 0.3; z += v * dt; if (f >= 85 && f < 97) yaw += 0.26;
    if (f === 118) for (const { g } of __items) gust({ x: g.position.x + 1.5 * Math.sin(yaw), y: 1, z: g.position.z + 1.5 * Math.cos(yaw) }, 5, 22, 0.45);
    stepWind(dt);
    __items.forEach(({ g }, i) => { const x = g.position.x, pz = g.position.z; g.rotation.y = yaw; g.position.x = x + Math.sin(yaw) * z; g.position.z = Math.cos(yaw) * z; updateUpper(os[i], g, dt, null); g.position.x = x; g.position.z = pz; });
    if (f % 3 === 0){ VIEW.turn = yaw; imgs.push(__units(units, VIEW, false)); }
  }
  return imgs;
}, UNITS);
shots.forEach((s, i) => writeFileSync(path.join(out, String(i).padStart(3, '0') + '.jpg'), Buffer.from(s.split(',')[1], 'base64')));
console.log(shots.length + ' frames to ' + out);
await browser.close();

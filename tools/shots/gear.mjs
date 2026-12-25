// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GEAR BENCH SHOTS (testing only): shoots tools/shots/gear (the heroes' weapons side on), Blender gear and procedural:
//   npx vite --port 5181 &   node tools/shots/gear.mjs <out-dir> [set ...]     (sets: sidearms longguns sabers hilts packs, the long ladders' hilts2 packs2 rifles2 blasters2, and finds beskar brothers)
//   QS='&turn=0.6' adds to each page's query; ONLY=blender or ONLY=before shoots one side; DPR=2 for sharper shots
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import path from 'path';

const out = path.resolve(process.argv[2] || 'shots/gear');
const sets = process.argv.slice(3).length ? process.argv.slice(3) : ['sidearms', 'longguns', 'sabers', 'hilts', 'packs'];
const URL = process.env.URL || 'http://localhost:5181', QS = process.env.QS || '';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const set of sets) for (const gear of (process.env.ONLY === 'blender' ? [1] : process.env.ONLY === 'before' ? [0] : [0, 1])){
  const page = await browser.newPage({ viewport: { width: 1400, height: set === 'longguns' || set.startsWith('hilts') ? 900 : 700 }, deviceScaleFactor: +(process.env.DPR || 1) });
  page.on('pageerror', e => console.log(set, 'ERR', e.message));
  page.on('console', m => { if (/rror|warn/i.test(m.type())) console.log(set, m.text()); });
  for (let tries = 0; ; tries++){
    await page.goto(`${URL}/tools/shots/gear/?set=${set}&gear=${gear}${QS}`);
    try { await page.waitForFunction(() => window.__ready, null, { timeout: 480000 }); break; }
    catch(e){ if (tries) throw e; console.log(set, 'slow: trying again'); }
  }
  const name = `${set}-${gear ? 'blender' : 'before'}.png`;
  await page.screenshot({ path: path.join(out, name) });
  console.log('shot', name);
  await page.close();
}
await browser.close();

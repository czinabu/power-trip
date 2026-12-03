// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// RANGE OF MOTION SHOTS (testing only): every hero in every pose of tools/shots/rom, from a running dev server:
//   npx vite --port 5181 &   node tools/shots/rom.mjs <out-dir> [heroes] [poses] [query]
// heroes, poses: comma lists (default all) · query: extra URL query (body=bare, body=old)
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import path from 'path';
const out = path.resolve(process.argv[2] || 'shots/rom');
const HEROES = (process.argv[3] || 'jedi,mando,trooper').split(','), POSES = (process.argv[4] || 'twist,elbow,raise,roll,knee').split(',');
const URL = process.env.URL || 'http://localhost:5181', Q = process.argv[5] ? '&' + process.argv[5] : '';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const hero of HEROES) for (const pose of POSES){
  const page = await browser.newPage({ viewport: { width: 520, height: 560 } });
  page.on('pageerror', e => console.log(hero, pose, 'ERR', e.message));
  // (a software-rendered page compiles every shader the game has: slow, so a generous wait and one more try)
  for (let tries = 0; ; tries++){
    await page.goto(`${URL}/tools/shots/rom/?hero=${hero}&pose=${pose}${Q}`);
    try { await page.waitForFunction(() => window.__ready, null, { timeout: 240000 }); break; }
    catch(e){ if (tries) throw e; console.log(hero, pose, 'slow: trying again'); }
  }
  await page.screenshot({ path: path.join(out, `${hero}-${pose}.png`) });
  console.log('shot', hero, pose);
  await page.close();
}
await browser.close();

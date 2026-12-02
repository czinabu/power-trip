// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HERO PARTS CAPTURE (step 1 of the Blender pass, see README.md): builds the heroes in a running dev server with
// ?refine=capture and writes every procedural part they are made of (positions, triangles, material, skinned or not,
// keyed by refine.js's shape hash) to a JSON file that refine.py reads.
//   npx vite --port 5181 &   node tools/blender/capture.mjs [out.json]
// Captures each hero's default look plus every SAMPLE_LOOK, so the outfits the game ships with all get refined twins.
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'fs';
import path from 'path';

const out = path.resolve(process.argv[2] || 'tools/blender/out/parts.json');
const URL = process.env.URL || 'http://localhost:5181';
mkdirSync(path.dirname(out), { recursive: true });
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
page.on('pageerror', e => console.log('ERR', e.message));
// (a software-rendered page now and then stalls compiling shaders: a short wait and another try)
for (let tries = 0; ; tries++){
  await page.goto(`${URL}/tools/shots/lineup/?row=heroes&refine=capture`);
  try { await page.waitForFunction(() => window.__ready, null, { timeout: 90000 }); break; }
  catch(e){ if (tries > 2) throw e; console.log('slow: trying again'); }
}
const parts = await page.evaluate(async () => {
  const { buildHeroModel } = await import('/src/player/model/index.js');
  const { SAMPLE_LOOKS } = await import('/src/player/model/appearance.js');
  for (const look of Object.values(SAMPLE_LOOKS)) buildHeroModel({ cloth: [] }, look);
  const o = [];
  for (const [key, { geo, mat, skinned, slot }] of window.__heroRefine.CAPTURE.parts){
    const p = Array.from(geo.attributes.position.array, v => Math.round(v * 1e6) / 1e6);
    const idx = geo.index ? Array.from(geo.index.array) : null;
    o.push({ key, slot, mat, skinned, p, idx });
  }
  return o;
});
writeFileSync(out, JSON.stringify(parts));
console.log(`captured ${parts.length} parts → ${out}`);
await browser.close();

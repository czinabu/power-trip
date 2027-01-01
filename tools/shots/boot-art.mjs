// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOADING SCREEN'S SET PICTURES (src/assets/boot/<hero>-<dark|lit>.webp), for a hero the player hasn't dressed yet: each hero
// in a look of ours, taken by the same code that takes the player's own (src/ui/portrait-art.js). Run it when the models change.
//   npx vite --port 5181 &   node tools/shots/boot-art.mjs 5181 [out folder]
import { launchSimBrowser } from '../sim-browser.mjs';
import { fileURLToPath } from 'url';
import { mkdirSync, writeFileSync } from 'fs';
const [port, out = fileURLToPath(new URL('../../src/assets/boot', import.meta.url))] = process.argv.slice(2);
const WEAR = { jedi: { hood: 'up', outerRobe: 'on', skin: 'tan' }, mando: { cape: 'full', armor: 'beskar' }, trooper: {} };
const b = await launchSimBrowser(), p = await b.newPage({ viewport: { width: 640, height: 360 } });
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/`);
await p.waitForFunction(() => window.GAME && document.getElementById('boot').hidden, null, { timeout: 240000, polling: 500 });
mkdirSync(out, { recursive: true });
for (const hero of Object.keys(WEAR)){
  const pics = await p.evaluate(async ([hero, wear]) => {
    GAME.gfx.renderer.setAnimationLoop(null);
    const { portrait } = await import('/src/ui/portrait-art.js'), { lookOf } = await import('/src/player/mesh.js'), { hisFirst } = await import('/src/player/model/newman/files.js');
    const look = lookOf({ [hero]: wear }); await hisFirst(look); const got = portrait(hero, look);   // (the Jedi's clothes are fetched first)
    return { dark: got.dark.toDataURL('image/webp', 0.88), lit: got.lit.toDataURL('image/webp', 0.88) };
  }, [hero, WEAR[hero]]);
  for (const [k, url] of Object.entries(pics)){ const px = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(`${out}/${hero}-${k}.webp`, px); console.log(`${hero}-${k}`, Math.round(px.length / 1024), 'KB'); }
}
await b.close();

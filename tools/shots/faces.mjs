// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FACES (testing only): the Jedi's head close up, in several looks, from round the front, still and talking, as one contact sheet a look:
//   npx vite --port 5181 &   node tools/shots/faces.mjs <out-dir> [looks.json] [views]
//   looks.json: { "name": <partial look, model/appearance.js>, ... }. views: a comma list of VIEWS. AT, FAR, FOV frame it (the height looked at, how far off, how wide), SIZE is a picture's side
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync } from 'fs';
import path from 'path';
const [out = 'shots/faces', file, pick] = process.argv.slice(2);
const at = [0, +(process.env.AT || 2.55), 0], F = (turn, face, up = 0.06, far = +(process.env.FAR || 0.95)) => ({ turn, eye: [0, at[1] + up, far], at, face, fov: +(process.env.FOV || 30) });
const E = (E, m) => ({ E, m: m || [0, 0, 0, 0, 0] });
export const VIEWS = {
  front: F(0, E({})), three: F(0.65, E({})), side: F(1.5, E({})), low: F(0.5, E({}), -0.35),
  talk: F(0, E({}, [1, 0, 0, 0, 0])), ah: F(0.6, E({}, [1, 0, 0, 0, 0])), ee: F(0.6, E({}, [0.35, 1, 0, 0, 0])), oh: F(0.6, E({}, [0.5, 0, 1, 0, 0])), press: F(0.6, E({}, [0, 0, 0, 1, 0])),
  smile: F(0.5, E({ smile: 1, low: 0.5, brow: 0.3 })), sad: F(0.5, E({ smile: -0.8, tilt: 0.9, brow: 0.3 })), wry: F(-0.6, E({ smile: 0.8, side: 1 })), grim: F(-0.6, E({ smile: -0.8, side: 1, knit: 1, press: 0.6, tilt: -0.7 })),
};
const LOOKS = {
  umber: { parts: { hair: 'locs' }, palette: { skin: 0x5c3826 } }, sand: { parts: { hair: 'short' }, palette: { skin: 0xe0ac86, hair: 0x6a2c16, eyes: 0x2c5a8a } },
  vael: { parts: { hair: 'long', beard: 'full' }, palette: { skin: 0xc58c64, hair: 0xd8d4cc } }, ebony: { parts: { beard: 'stubble' }, palette: { skin: 0x3f261a } },
};
mkdirSync(out, { recursive: true });
const looks = file && file !== '-' ? JSON.parse(readFileSync(file, 'utf8')) : LOOKS, views = pick ? pick.split(',') : Object.keys(VIEWS);
const W = +(process.env.SIZE || 480);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: W, height: W } });
page.on('pageerror', e => console.log('ERR', e.message)); page.on('console', m => { if (m.type() === 'error') console.log(m.text()); });
await page.goto(`${process.env.URL || 'http://localhost:5181'}/tools/shots/lineup/?row=heroes&relax=1&only=jedi`);
await page.waitForFunction(() => window.__ready, null, { timeout: 300000 });
for (const [name, look] of Object.entries(looks)){
  const sheet = await page.evaluate(async ({ look, shots, W }) => {
    const cols = Math.min(4, shots.length), c = document.createElement('canvas'); c.width = cols * W; c.height = Math.ceil(shots.length / cols) * W;
    const x = c.getContext('2d');
    for (const [i, s] of shots.entries()){
      const im = new Image(); im.src = window.__shoot({ which: 'jedi', look: i ? null : { jedi: look }, ...s }); await im.decode();
      x.drawImage(im, (i % cols) * W, Math.floor(i / cols) * W, W, W);
    }
    return c.toDataURL('image/jpeg', 0.9);
  }, { look, shots: views.map(v => VIEWS[v]), W });
  writeFileSync(path.join(out, name + '.jpg'), Buffer.from(sheet.split(',')[1], 'base64'));
}
await browser.close();

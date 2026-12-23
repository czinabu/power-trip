// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A CLEAR WAY IN for a chapter's ship shots (game/ship-shots.js), on the BUILT game: how much air the ship and the lens
// following it have over the rocks and towers, for every way they could come in.
// node tools/shots/ship-path.mjs <hero: jedi|mando|trooper> <chapter id,...>
// Prints, per chapter, speed and height, the ways in (`turn`, radians off the way the hero faces) that clear everything,
// nearest to straight on first, with the least air under each (m). Put one in data/cutscene-stage.js `ship`.
import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [hero = 'jedi', list = 'jakku'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.addInitScript(() => { try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
  for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); } } catch(e){} });
await page.goto(pathToFileURL(root + '/dist/index.html').href);
await page.waitForFunction(() => window.GAME?.G && document.getElementById('hero-jedi'), null, { timeout: 60000 });
await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-campaign').click(); }, hero);
for (let i = 0; i < 90 && !(await page.$('#chapcard.open')); i++){ await page.evaluate(() => { for (const q of ['#goText', '#forms [data-go]']){ const x = document.querySelector(q); if (x && x.offsetParent) x.click(); } }); await page.waitForTimeout(400); }
await page.evaluate(() => { GAME.gfx.composer.render = () => {}; });
for (const ch of list.split(',')){
  await page.evaluate(ch => { document.getElementById('chapcard').classList.remove('open'); GAME.G.cardUp = false; GAME.startChapter(GAME.chapters().findIndex(c => c.id === ch)); }, ch);
  await page.waitForTimeout(1500); await page.waitForFunction(() => document.querySelector('#chapcard.open') || GAME.cutscene.sceneOn(), null, { timeout: 30000 }); await page.waitForTimeout(500);
  console.log(ch, await page.evaluate(() => {
    // the tallest thing in every 4 m square of ground, from every mesh in the scene (the sky's own dome left out)
    const S = 4, N = 200, H = new Float32Array(N * N).fill(-99), cell = v => Math.floor(v / S) + N / 2;
    const add = (x, y, z) => { const i = cell(x), j = cell(z); if (i >= 0 && j >= 0 && i < N && j < N && y < 130 && y > H[j * N + i]) H[j * N + i] = y; };
    GAME.gfx.scene.updateMatrixWorld(true);
    GAME.gfx.scene.traverseVisible(o => { const p = o.isMesh && o.geometry.attributes.position; if (!p) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius > 500 && p.count < 9000 || o.material.side === 1) return;
      const e = o.matrixWorld.elements, ix = o.geometry.index, n = ix ? ix.count : p.count, T = [[0,0,0],[0,0,0],[0,0,0]];
      for (let i = 0; i + 2 < n; i += 3){ for (let k = 0; k < 3; k++){ const q = ix ? ix.getX(i + k) : i + k, x = p.getX(q), y = p.getY(q), z = p.getZ(q); T[k] = [e[0]*x+e[4]*y+e[8]*z+e[12], e[1]*x+e[5]*y+e[9]*z+e[13], e[2]*x+e[6]*y+e[10]*z+e[14]]; }
        const [a, b, c] = T, m = Math.max(Math.hypot(a[0]-b[0], a[2]-b[2]), Math.hypot(c[0]-b[0], c[2]-b[2]), Math.hypot(a[0]-c[0], a[2]-c[2])), d = Math.min(24, Math.ceil(m / S));
        for (let u = 0; u <= d; u++) for (let v = 0; v <= d - u; v++){ const U = d ? u / d : 0, V = d ? v / d : 0, W = 1 - U - V; add(a[0]*W+b[0]*U+c[0]*V, a[1]*W+b[1]*U+c[1]*V, a[2]*W+b[2]*U+c[2]*V); } } });
    const P = GAME.player.group.position, yaw = GAME.G.yaw, out = [];
    for (const v of [34, 26]) for (const over of [26, 36]) for (const alt of [36, 48, 64, 84]){ if (alt < over) continue; const ok = [], run = 6.5 * v;
      for (let t = -12; t < 12; t++){ const turn = t * Math.PI / 12, sin = Math.sin(yaw + turn), cos = Math.cos(yaw + turn); let air = 99;
        for (let s = -run - 14; s <= v * 2.6; s += 4) for (let q = -16; q <= 16; q += 4){ const k = Math.max(0, Math.min(1, 1 + s / run)), y = P.y + over + (alt - over) * (1 - k * k * (3 - 2 * k)) + Math.max(0, s) / v * 9;
          const i = cell(P.x + sin * s + cos * q), j = cell(P.z + cos * s - sin * q); if (i >= 0 && j >= 0 && i < N && j < N) air = Math.min(air, y - H[j * N + i]); }
        if (air > 5) ok.push([turn, air]); }
      ok.sort((a, b) => Math.abs(a[0]) - Math.abs(b[0])); if (ok.length) out.push('v ' + v + ' over ' + over + ' alt ' + alt + ': ' + ok.slice(0, 6).map(([t, a]) => t.toFixed(2) + ' (' + a.toFixed(0) + ' m)').join(', ')); }
    if (!out.length) out.push('no clear way in');
    return '\n  ' + out.join('\n  ');
  }));
}
await browser.close();

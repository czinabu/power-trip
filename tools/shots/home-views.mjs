// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HOME SCREEN'S PLACES (src/assets/home/<hero>-day.webp, -night.webp, -depth.png): each hero's home from outside, filmed in the
// game's own map with the home screen's lens (src/data/home-view.js), how far off everything in it is, and the same place by night.
// Run it again when one of those places changes.
//   npm run build && node tools/shots/home-views.mjs [jedi,mando,trooper,six] [out folder]      (PW_CHROMIUM=…, WIDTH=2560)
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { mkdirSync, writeFileSync } from 'fs';
import { VIEWS, LENS, PLATE } from '../../src/data/home-view.js';

const root = new URL('../../', import.meta.url), heroes = (process.argv[2] || 'jedi,mando,trooper,six').split(',');
const out = process.argv[3] || fileURLToPath(new URL('src/assets/home', root)), W = +(process.env.WIDTH || 2560), H = Math.round(W / PLATE.wide);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
for (const hero of heroes){
  const V = VIEWS[hero], page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', e => { console.log('ERR', e.message); process.exitCode = 1; });
  await page.addInitScript(() => {
    const o = { jpt_quality: 'high', sw_fullscreen: '0', sw_asktrain: '1', sw_readcard: '1' };
    for (const h of ['jedi', 'mando', 'trooper']) o['sw_camp_' + h] = o['sw_trained_' + h] = '1';
    for (const h of ['temple', 'kamino', 'covert']) o['sw_hubwelcome_' + h] = '1';
    for (const k in o) localStorage.setItem(k, o[k]);
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('shots', 'NotSupportedError'));
    // (only the pictures are drawn)
    const t = setInterval(() => { const g = window.GAME && GAME.gfx; if (!g || !g.composer) return; clearInterval(t); const r = g.composer.render.bind(g.composer); g.composer.render = () => { if (window.__shoot){ r(); window.__shot(); } }; }, 30);
  });
  await page.goto(new URL('dist/index.html', root).href);
  await page.waitForFunction(() => window.GAME && GAME.G && GAME.gfx && GAME.gfx.composer);
  const zone = V.at.startsWith('zone:') && V.at.slice(5);
  await page.evaluate((h) => { GAME.PROFILE.profileOf(h === 'six' ? 'jedi' : h).cleared['gate-wake'] = 1; document.getElementById('hero-' + h).click(); }, hero);
  for (const id of [zone ? '#mode-temple' : '#mode-sandbox', '#goText']) await page.$eval(id, el => el.click());
  const playing = () => page.evaluate(() => GAME.G.mode === 'play' && !GAME.G.paused);
  for (let i = 0; i < 120 && !(await playing()); i++){
    await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]', '#armory [data-go]']){ const e = document.querySelector(s); if (e && e.offsetParent) e.click(); } });
    await page.waitForTimeout(500);
  }
  if (zone){ await page.evaluate(z => GAME.zone.startZone(z), zone); await page.waitForFunction(z => GAME.G.mode === 'play' && GAME.G.zone === z && !GAME.G.paused, zone, { timeout: 120000 }); }
  else await page.evaluate(at => { GAME.sandboxClear(); GAME.buildArena(at.startsWith('mission:') ? GAME.MISSIONS[at.slice(8)].level : GAME.mapLevels()[at]); const A = GAME.shared && GAME.shared.ash; if (A && A.lamp) A.lamp.pane.visible = true; }, V.at);   // (the lamp in the academy's window is lit)
  await page.evaluate(({ V, LENS, PLATE }) => {
    const { G, player } = GAME, { scene, composer } = GAME.gfx; G.sandboxGod = true;
    const stand = () => { player.group.position.x = V.pos[0]; player.group.position.z = V.pos[1]; player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = V.yaw; };
    stand(); setInterval(stand, 100);
    // the frame's draw begins with the scene's matrices: the lens is set just before them, so everything in that draw sees it
    const walk = scene.updateMatrixWorld.bind(scene), cam = composer.passes.map(q => q.camera).find(c => c && c.isPerspectiveCamera);
    scene.updateMatrixWorld = (force) => {
      if (window.__shoot){
        const p = player.group.position, w = innerWidth, h = innerHeight;
        player.group.visible = false; for (const e of GAME.enemies) if (e.group) e.group.visible = false;
        cam.position.set(p.x - Math.sin(V.yaw) * LENS.back, p.y + LENS.eye, p.z - Math.cos(V.yaw) * LENS.back); cam.lookAt(p.x, p.y + LENS.look, p.z);
        cam.fov = 2 * Math.atan(Math.tan(LENS.fov * Math.PI / 360) * PLATE.over) * 180 / Math.PI; cam.aspect = w / h;
        cam.setViewOffset(w, h, (0.5 - PLATE.x) * w, 0, w, h); cam.updateMatrixWorld();
      }
      return walk(force);
    };
  }, { V, LENS, PLATE });
  await page.waitForTimeout(zone ? 4000 : 2000);
  const pics = await page.evaluate(({ V, PLATE }) => new Promise((done, fail) => {
    let n = 0;
    window.__shot = () => {
      if (++n < 3) return;   // (the first draws build what the lens sees for the first time)
      window.__shoot = false;
      try {
        const { renderer, scene, composer } = GAME.gfx, cam = composer.passes.map(q => q.camera).find(c => c && c.isPerspectiveCamera);
        const W = innerWidth, H = innerHeight, sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
        const raw = sheet(W, H); raw.getContext('2d').drawImage(renderer.domElement, 0, 0, W, H);
        // HOW FAR: the near distance over the depth, in two bytes. Air, glows and glass are left out
        const Mat = composer.passes.map(q => q.material).find(m => m && m.isShaderMaterial).constructor, cols = PLATE.cols, rows = PLATE.rows, K = 4;
        const far = new Mat({ vertexShader: 'varying float vZ; void main(){ #include <begin_vertex>\n #include <project_vertex>\n vZ = -mvPosition.z; }'.replace('{ #', '{\n#'),
          fragmentShader: `varying float vZ; void main(){ float k = clamp(${PLATE.near.toFixed(1)} / vZ, 0.0, 0.9999) * 255.0; gl_FragColor = vec4(floor(k) / 255.0, fract(k), 0.0, 1.0); }` });
        const hid = []; scene.traverseVisible(o => { const m = [].concat(o.material || [])[0]; if (o.isPoints || o.isSprite || o.isLine || (m && (m.transparent || m.depthWrite === false))) hid.push(o); });
        const masks = hid.map(o => o.layers.mask); for (const o of hid) o.layers.mask = 0;
        const rt = composer.renderTarget1.clone(); rt.samples = 0; rt.texture.type = 1009; rt.setSize(cols * K, rows * K);
        const bg = scene.background; scene.background = null; scene.overrideMaterial = far;
        renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
        const px = new Uint8Array(cols * K * rows * K * 4); renderer.readRenderTargetPixels(rt, 0, 0, cols * K, rows * K, px);
        renderer.setRenderTarget(null); scene.overrideMaterial = null; scene.background = bg; hid.forEach((o, i) => { o.layers.mask = masks[i]; });
        const depth = sheet(cols, rows), dx = depth.getContext('2d'), di = dx.createImageData(cols, rows), soft = sheet(cols, rows), sx = soft.getContext('2d'), si = sx.createImageData(cols, rows);
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++){
          let k = 0; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++){ const q = (((rows - 1 - y) * K + j) * cols * K + x * K + i) * 4; k = Math.max(k, px[q] + px[q + 1] / 255); }   // (the nearest thing in the cell)
          const o = (y * cols + x) * 4, z = PLATE.near * 255 / Math.max(k, 0.5);
          di.data[o] = di.data[o + 1] = di.data[o + 2] = Math.round(k); di.data[o + 3] = 255;
          si.data[o + 3] = 255 * Math.min(1, Math.max(0, (z - 10) / 22));
        }
        dx.putImageData(di, 0, 0); sx.putImageData(si, 0, 0);
        // BY DAY: what is far off a little out of focus, so the hero stands out from it
        const day = sheet(W, H), g = day.getContext('2d'), blur = sheet(W, H), b = blur.getContext('2d');
        g.drawImage(raw, 0, 0); b.filter = `blur(${W / 1000}px)`; b.drawImage(raw, 0, 0); b.filter = 'none';
        b.globalCompositeOperation = 'destination-in'; b.imageSmoothingQuality = 'high'; b.drawImage(soft, 0, 0, W, H); g.drawImage(blur, 0, 0);
        // BY NIGHT: the same picture gone dark in the night's own colour, with its windows and lamps left burning
        const D = V.dusk, im = g.getImageData(0, 0, W, H), d = im.data, lamp = sheet(W, H), lx = lamp.getContext('2d'), li = lx.createImageData(W, H), clamp = (v) => Math.min(1, Math.max(0, v));
        for (let i = 0; i < d.length; i += 4){
          const c = [d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], l = 0.21 * c[0] + 0.72 * c[1] + 0.07 * c[2], up = 1 - Math.floor(i / 4 / W) / H;
          let lit = clamp((l - D.lit[0]) / D.lit[1]); if (D.warm) lit *= clamp((c[0] - c[2] - D.warm[0]) / D.warm[1]); if (D.low && up > 1 - D.low) lit = 0;
          const moon = D.moon && up > 1 - D.low ? clamp((l - 0.66) / 0.3) : 0;
          for (let k = 0; k < 3; k++){
            const dark = Math.pow(c[k] * 0.35 + l * 0.65, 1.25) * D.tint[k] * 1.55 + (moon ? moon * D.moon[k] : 0);
            d[i + k] = 255 * clamp(dark * (1 - lit) + lit * D.lamp[k] * 0.85); li.data[i + k] = 255 * lit * D.lamp[k];
          }
          li.data[i + 3] = 255;
        }
        const night = sheet(W, H), n2 = night.getContext('2d'); n2.putImageData(im, 0, 0); lx.putImageData(li, 0, 0);
        n2.globalCompositeOperation = 'lighter'; n2.globalAlpha = 0.3; n2.filter = `blur(${W / 45}px)`; n2.drawImage(lamp, 0, 0);
        done({ 'day.webp': day.toDataURL('image/webp', 0.84), 'night.webp': night.toDataURL('image/webp', 0.84), 'depth.png': depth.toDataURL('image/png') });
      } catch (e){ fail(e); }
    };
    window.__shoot = true;
  }), { V, PLATE });
  for (const k in pics){ const px = Buffer.from(pics[k].split(',')[1], 'base64'); writeFileSync(`${out}/${hero}-${k}`, px); console.log(`${hero}-${k}`, Math.round(px.length / 1024), 'KB'); }
  await page.close();
}
await browser.close();

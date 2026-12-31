// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HUB MAP'S PICTURES (src/assets/hub/<layout>.webp): every room of every hub photographed from straight above with its roof
// off, everything in it restored. The hub map lays them out (src/ui/hub-map.js), and M shows one of them close up (src/ui/area-map.js). Run it again when a room changes or is added.
//   npm run build && node tools/shots/hub-plans.mjs [jedi,mando,trooper,six] [out folder]      (ONLY=tyHall,mfForge PW_CHROMIUM=…)
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { mkdirSync, writeFileSync } from 'fs';
import { planSpan, planCut } from '../../src/data/hub-plan.js';

const root = new URL('../../', import.meta.url), heroes = (process.argv[2] || 'jedi,mando,trooper,six').split(',');
const out = process.argv[3] || fileURLToPath(new URL('src/assets/hub', root)), only = process.env.ONLY && process.env.ONLY.split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const hero of heroes){
  const page = await browser.newPage({ viewport: { width: 480, height: 480 } });
  page.on('pageerror', e => { console.log('ERR', e.message); process.exitCode = 1; });
  await page.addInitScript(() => {
    const o = { jpt_quality: 'medium', sw_fullscreen: '0', sw_asktrain: '1', sw_readcard: '1' };
    for (const h of ['jedi', 'mando', 'trooper']) o['sw_camp_' + h] = o['sw_trained_' + h] = o['sw_camp_gate_' + h] = '1';
    for (const h of ['temple', 'kamino', 'covert', 'academy']) o['sw_hubwelcome_' + h] = '1';
    for (const k in o) localStorage.setItem(k, o[k]);
  });
  await page.goto(new URL('dist/index.html', root).href + '?legacyTemple');   // (the temple a room at a time: joined up, the sun's shadows only reach part of a room)
  await page.waitForFunction(() => window.GAME && GAME.G && GAME.gfx && GAME.gfx.composer);
  await page.evaluate((hero) => {
    GAME.gfx.composer.render = () => {};   // (only the pictures are drawn)
    const p = GAME.PROFILE.profileOf(hero);
    p.sides = { a: 1, b: 1, c: 1 }; for (const id of ['gate-wake', 'gate-jedi', 'gate-mando', 'gate-trooper', 'gate-warship', 'gate-heart']) p.cleared[id] = 1;
    if (hero === 'six') for (const id of ['quiet-ship', 'other-door', 'ash-road', 'seven', 'wardens-clerk', 'tove', 'quiet-house', 'keeper', 'empires-count', 'night-vael-came', 'thirtieth-night', 'whoever-stays', 'black-ships', 'twenty-seven-nights', 'middle-road', 'empty-chair']) p.cleared[id] = 1;
    p.tales = { [hero]: { did: {}, picks: {}, got: {} } };   // (nobody the story moves in or out: the map is the room everybody has)
  }, hero);
  for (const id of ['#hero-' + hero, '#mode-temple', '#goText']) await page.$eval(id, el => el.click());
  const home = (w) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), w, { timeout: 90000 });
  await home();
  for (const [w, level] of await page.evaluate(() => Object.entries(GAME.hub.wings).map(([w, W]) => [w, { arena: W.level.arena, layout: W.level.layout }]))){
    if (only && !only.includes(level.layout)) continue;
    if (await page.evaluate(() => GAME.G.hubWing) !== w){ await page.evaluate((w) => GAME.hub.goWing(w), w); await home(w); }
    await page.waitForTimeout(1500);
    const url = await page.evaluate(({ span, cut }) => {
      const { renderer, scene, composer } = GAME.gfx, Cam = composer.passes.map(q => q.camera).find(c => c && c.isPerspectiveCamera).constructor;
      const UP = 1000, S = 2048, cam = new Cam(2 * Math.atan(span / 2 / UP) * 180 / Math.PI, 1, UP - cut, UP + 100);   // (so far up that it sees straight down everywhere)
      cam.position.set(0, UP, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
      const fog = scene.fog, pr = renderer.getPixelRatio(), size = renderer.getSize({ set(x, y){ this.x = x; this.y = y; return this; } }), me = GAME.player.group;
      const fx = []; scene.traverse(o => { if (o.isPoints && o.visible) fx.push(o); }); for (const o of fx) o.visible = false;   // (the dust in the air is sized for an eye in the room)
      scene.fog = null; me.visible = false; renderer.setPixelRatio(1); renderer.setSize(S, S, false); renderer.setRenderTarget(null);
      renderer.render(scene, cam);
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = S / 2;
      g.imageSmoothingQuality = 'high'; g.filter = 'brightness(1.1) contrast(1.08) saturate(1.25)'; g.drawImage(renderer.domElement, 0, 0, S / 2, S / 2);
      renderer.setPixelRatio(pr); renderer.setSize(size.x, size.y, false); scene.fog = fog; me.visible = true; for (const o of fx) o.visible = true;
      return c.toDataURL('image/webp', 0.8);
    }, { span: planSpan(level), cut: planCut(level) });
    const px = Buffer.from(url.split(',')[1], 'base64');
    writeFileSync(`${out}/${level.layout}.webp`, px); console.log(level.layout, Math.round(px.length / 1024), 'KB');
  }
  await page.close();
}
await browser.close();

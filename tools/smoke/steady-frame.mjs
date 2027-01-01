// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AN ORDINARY FRAME DOES ITS WORK ONCE, on the BUILT game (docs/world-guidelines.md "Performance"). None of this can be seen in a picture when it
// breaks: the game only gets slower, a few tenths of a millisecond at a time.
//   · the display: as each hero in a fight, nothing on it is laid out afresh frame after frame (src/ui/pixels.js)
//   · the ambient shade: drawn from the picture's own list, and the same to the pixel as from a walk of the whole scene (src/engine/renderer.js)
//   · every place and bone in the world is kept as plain numbers: a list that came out of a worker is boxed, and each sum with it is several times slower
//   · lots of one shape (the tiles of a field of grass) have a record each for it (twin in src/engine/send.js)
//   · and a hero who takes another's place wears none of their kit
//   npm run build && npm run smoke:steady-frame
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const url = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../dist/index.html')).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--js-flags=--allow-natives-syntax'] });
const errors = [], poll = { timeout: 120000, polling: 200 };
let failed = false;
const check = (ok, what) => { if (!ok) failed = true; console.log((ok ? 'ok   ' : 'FAIL ') + what); };
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_camp_jedi: '1' })) localStorage.setItem(k, v);
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('smoke test', 'NotSupportedError'));
  });
  await page.goto(url); await page.waitForFunction(() => window.GAME && GAME.G && GAME.gfx && document.getElementById('boot').hidden, null, poll);

  /* the display, and what each hero has on */
  await page.evaluate(() => {
    const { G, player: p } = GAME, nap = ms => new Promise(r => setTimeout(r, ms)), wait = async (f, s = 90) => { for (const t = performance.now(); !f() && performance.now() - t < s * 1000;) await nap(50); }, play = (s) => { const t = G.gt; return wait(() => G.gt > t + s); };
    GAME.shared.lockFallback = true; GAME.setSandboxMap('grassland'); GAME.startSandbox(); document.getElementById('overlay').style.display = 'none';
    window.__as = async (hero) => { GAME.setHero(hero); G.mode = 'play'; G.paused = false; await play(0.4); const on = []; p.group.traverseVisible(o => { if (o.isMesh && o.layers.mask & 1) on.push((o.name || o.parent.name || o.geometry.type) + ' ' + o.geometry.uuid); }); return on; };
    // what has the browser lay the page out again: a style that says where or how big something is, or a word. Counted by the frames it happens in
    const LAY = /^(--.*|left|top|right|bottom|inset|width|height|min-.*|max-.*|margin.*|padding.*|font-size|line-height)$/;
    const styles = (s) => { const d = document.createElement('i').style; d.cssText = s || ''; return Object.fromEntries([...d].map(k => [k, d.getPropertyValue(k)])); };
    const name = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; let s = ''; for (let x = e, i = 0; x && i < 3; x = x.parentElement, i++){ s = (x.id ? '#' + x.id : '.' + String(x.className).split(' ')[0]) + ' ' + s; if (x.id) break; } return s.trim(); };
    window.__busy = async () => {
      while (GAME.enemies.filter(e => !e.dead).length < 4) GAME.sandboxSpawn('blaster');
      const N = {}; let frames = 0, on = true, seen = new Set(); const note = (k) => { if (!seen.has(k)){ seen.add(k); N[k] = (N[k] || 0) + 1; } };
      const look = (L) => { for (const r of L){
        if (r.type !== 'attributes') note(name(r.target) + ' (its words)');
        else { const a = styles(r.oldValue), b = styles(r.target.getAttribute('style')); for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (LAY.test(k) && a[k] !== b[k]) note(name(r.target) + ' ' + k); } } };
      const M = new MutationObserver(look); M.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style'], attributeOldValue: true, childList: true, characterData: true });
      // (looking about, hurt now and then, and short of the Force with every power on its way back: whatever can slide does)
      const each = () => { look(M.takeRecords()); seen = new Set(); frames++; G.yaw += 0.02; if (frames % 20 === 1){ p.hp = Math.max(p.hp, 60) - 3; p.lastHurt = G.gt; p.force = 40; for (const k in p.cds) p.cds[k] = Math.max(p.cds[k] || 0, 3); } if (on) requestAnimationFrame(each); };
      requestAnimationFrame(each); await play(1.5); await wait(() => frames > 40); on = false; M.disconnect();
      return { frames, all: Object.entries(N).map(([k, n]) => [k, n / frames]).sort((a, b) => b[1] - a[1]) };
    };
  });
  const own = {}, as = (hero) => page.evaluate((h) => __as(h), hero);
  for (const hero of ['jedi', 'trooper', 'mando']){
    const at = await as(hero), r = await page.evaluate(() => __busy()), bad = r.all.filter(x => x[1] > 0.8).map(([k, n]) => k + ' in ' + Math.round(n * 100) + '%');
    check(r.frames > 40 && !bad.length, `the display in a fight as the ${hero}: nothing is laid out in frame after frame (${r.frames} frames)` + (bad.length ? ', but ' + bad.slice(0, 6).join(', ') : ''));
    own[hero] = [...at, ...await as(hero)];   // (before the fight and after it: a blade is out by then)
  }
  for (const hero of ['jedi', 'mando', 'trooper', 'jedi']){ const more = (await as(hero)).filter(k => !own[hero].includes(k)); check(!more.length, `another hero, and then the ${hero}: nothing of the other is left on` + (more.length ? ', but ' + more.join(', ') : '')); }

  /* the shade */
  const shade = await page.evaluate(async () => {
    const { renderer: R, composer: C } = GAME.gfx, A = C.passes.find(p => p.gtaoMaterial), own = C.render, walk = A.renderOverride; let out = null, walked = 0;
    window.__drawAll = 1; A.enabled = true; A.renderOverride = function(...a){ walked++; return walk.apply(this, a); };
    await new Promise(r => setTimeout(r, 1500)); walked = 0;
    C.render = function(...a){ own.apply(this, a); if (out) return; const T = A.normalRenderTarget, W = T.width, H = T.height, X = new Uint16Array(W * H * 4), Y = new Uint16Array(W * H * 4), n = walked;
      R.readRenderTargetPixels(T, 0, 0, W, H, X); A.overrideVisibility(); walk.call(A, R, A.normalMaterial, T, 0x7777ff, 1); A.restoreVisibility(); R.readRenderTargetPixels(T, 0, 0, W, H, Y);
      let differ = 0, drawn = 0; for (let i = 0; i < X.length; i += 4){ if (Math.abs(X[i] - Y[i]) + Math.abs(X[i + 1] - Y[i + 1]) + Math.abs(X[i + 2] - Y[i + 2]) > 24) differ++; if (Y[i + 2] !== 0x3c00) drawn++; }
      out = { walked: n, differ, drawn, of: W * H }; };
    for (let i = 0; i < 400 && !out; i++) await new Promise(r => setTimeout(r, 50));
    C.render = own; A.renderOverride = walk; A.enabled = false; window.__drawAll = 0; return out;
  });
  check(shade && shade.drawn > shade.of / 5 && !shade.walked, `the ambient shade is drawn without a walk of its own (${shade && shade.drawn} of ${shade && shade.of} pixels covered)`);
  check(shade && shade.differ === 0, `  and is the same as from one (${shade && shade.differ} pixels differ)`);

  /* plain numbers, and a record each. (%HasObjectElements: the browser's own word for boxed. A string, or Node would read it) */
  const boxed = await page.evaluate(`(() => { const bad = new Set(), at = (o, k, m) => { if (m && m.elements && %HasObjectElements(m.elements)) bad.add((o.name || o.parent && o.parent.name || o.type) + '.' + k); };
    GAME.gfx.scene.traverse(o => { at(o, 'matrix', o.matrix); at(o, 'matrixWorld', o.matrixWorld); if (o.skeleton) o.skeleton.boneInverses.forEach(m => at(o, 'boneInverses', m)); }); return [...bad]; })()`);
  check(!boxed.length, 'every place and bone is plain numbers' + (boxed.length ? ', but not ' + boxed.slice(0, 6).join(', ') : ''));
  const lots = await page.evaluate(() => { const M = new Map(), bad = new Set(); let n = 0; GAME.gfx.scene.traverse(o => { if (!o.isInstancedMesh) return; n++; const was = M.get(o.geometry); if (was && was !== o.instanceMatrix) bad.add(o.name || o.parent.name || 'a lot'); M.set(o.geometry, o.instanceMatrix); }); return { n, bad: [...bad] }; });
  check(lots.n > 10 && !lots.bad.length, `${lots.n} lots of things in the grass, each with a record of its own` + (lots.bad.length ? ', but not ' + lots.bad.join(', ') : ''));
  check(!errors.length, 'no errors' + (errors.length ? ': ' + [...new Set(errors)].slice(0, 3).join(' | ') : ''));
} catch (e){ failed = true; console.log('FAIL steady-frame\n' + (e.stack || e)); }
await browser.close();
process.exit(failed ? 1 : 0);

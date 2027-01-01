// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A NEW EFFECT NEVER STOPS THE GAME (engine/links.js), on the BUILT game. On Windows a graphics program takes 50 to 400 ms to build. Here a stand-in for
// such a driver says every program takes 600 ms, and notes whoever would have had to wait for one. In a fight, something that was never drawn before must
// be left out until its program is ready and then be drawn, with nobody held up; and when it comes back later its program must still be there.
// And every body's bone numbers go to the card in the form Windows takes as it is (engine/bone-numbers.js), or each program is built twice there.
// And the game's three big records have every field from the start (tools/whole-state.mjs), or the browser throws quick code away in mid-fight.
// And whoever is made while you play goes to the card a little each frame (engine/send.js), never all in one, with nobody held up for that either.
//   npm run build && npm run smoke:links
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const url = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../dist/index.html')).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [], poll = { timeout: 120000, polling: 200 }, SLOW = 600;
const must = (ok, what) => { if (!ok) throw new Error(what); console.log('ok   ' + what); };
let ok = false;
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    for (const [k, v] of Object.entries({ jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_camp_jedi: '1' })) localStorage.setItem(k, v);
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('smoke test', 'NotSupportedError'));
    // the driver. It is quick until `slow` is set, so that the load takes no longer than it does
    const P = WebGL2RenderingContext.prototype, own = {}, D = window.__driver = { slow: 0, all: [], held: [], given: 0 }, of = new WeakMap(); let now = null;
    const early = p => of.has(p) && performance.now() < of.get(p).ready, swap = (k, f) => { own[k] = P[k]; P[k] = f; };
    swap('getExtension', function(n){ return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1 } : own.getExtension.call(this, n); });
    swap('linkProgram', function(p){ const e = { ready: performance.now() + D.slow, drawn: 0 }; of.set(p, e); D.all.push(e); return own.linkProgram.call(this, p); });
    swap('getProgramParameter', function(p, k){ if (k === 0x91B1) return !early(p); if (early(p)) D.held.push('getProgramParameter'); return own.getProgramParameter.call(this, p, k); });
    for (const k of ['useProgram', 'getActiveUniform', 'getUniformLocation', 'getAttribLocation', 'getActiveAttrib']) swap(k, function(p, ...a){ if (p && early(p)) D.held.push(k); if (k === 'useProgram') now = of.get(p); return own[k].call(this, p, ...a); });
    for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) swap(k, function(...a){ if (now && !now.drawn) now.drawn = performance.now(); return own[k].apply(this, a); });
    swap('bufferData', function(to, a, ...r){ if (a && a.byteLength) D.given += a.byteLength; return own.bufferData.call(this, to, a, ...r); });
    // (whole numbers for a program that asks for decimals: Windows builds such a program again at its first draw, whatever it said about being ready)
    D.whole = new Set(); swap('vertexAttribPointer', function(l, n, type, norm, ...a){ if (!norm && type !== this.FLOAT && type !== this.HALF_FLOAT) D.whole.add(type); return own.vertexAttribPointer.call(this, l, n, type, norm, ...a); });
  });
  await page.goto(url); await page.waitForFunction(() => window.GAME && GAME.G && GAME.gfx, null, poll);
  await page.evaluate(() => { GAME.setHero('jedi'); GAME.shared.lockFallback = true; GAME.setSandboxMap('room'); GAME.startSandbox(); GAME.G.mode = 'play'; GAME.G.paused = false; document.getElementById('overlay').style.display = 'none'; window.__drawAll = 1; });   // (every frame drawn: tools/smoke/draw-less.mjs)
  await page.waitForTimeout(4000);
  // one of the hero's own pieces, put in once more with a look nobody has seen: an ordinary surface, or a shader of its own
  const round = (kind) => page.evaluate(async ([kind, SLOW]) => {
    const { scene, links } = GAME.gfx, D = __driver, nap = ms => new Promise(r => setTimeout(r, ms));
    let like = null; scene.traverse(o => { if (!like && o.type === 'Mesh' && !o.isInstancedMesh && !Array.isArray(o.material) && (kind === 'shader') === (o.material.type === 'ShaderMaterial') && o.geometry.attributes.position) like = o; });
    const put = () => { const o = like.clone(false), m = o.material = like.material.clone(); m.transparent = true; m.side = 2; o.visible = true; o.layers.set(0); o.frustumCulled = false; o.castShadow = false;
      if (kind === 'shader') m.fragmentShader = m.fragmentShader.replace(/}\s*$/, ' gl_FragColor.r *= 0.9999; }'); else { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace(/}\s*$/, ' gl_FragColor.r *= 0.9999; }'); }; m.customProgramCacheKey = () => 'smoke links'; }
      scene.add(o); return o; };
    D.slow = SLOW; D.held.length = 0; const n = D.all.length, late = links.late, a = put();
    for (let i = 0; i < 400 && !(D.all[n] && D.all[n].drawn); i++) await nap(50);
    const e = D.all[n], out = { built: D.all.length - n, late: links.late - late, early: e ? Math.round(e.ready - e.drawn) : null, drawn: !!(e && e.drawn), held: D.held.slice(0, 4) };
    scene.remove(a); a.material.dispose(); await nap(1500);
    const n2 = D.all.length, b = put(); await nap(2500); out.again = D.all.length - n2; out.heldAgain = D.held.slice(0, 4);
    scene.remove(b); D.slow = 0; return out;
  }, [kind, SLOW]);
  for (const [kind, name] of [['plain', 'an ordinary surface'], ['shader', 'a shader of its own']]){
    const r = await round(kind);
    must(r.built >= 1 && r.late >= 1, `${name} nobody has seen: left out while its program is built`);
    must(r.drawn && r.early <= 0, `  and drawn once it is ready (${-r.early} ms after)`);
    must(!r.held.length, '  with nobody held up' + r.held);
    must(r.again === 0 && !r.heldAgain.length, '  gone and back again: its program was kept');
  }
  // engine/bone-numbers.js: the hero and somebody of every build, in play
  await page.evaluate(() => { for (const k of ['grunt', 'brute', 'acolyte', 'duelist']) GAME.sandboxSpawn(k); }); await page.waitForFunction(() => GAME.enemies.length >= 4, null, poll); await page.waitForTimeout(3000);
  must(await page.evaluate(() => GAME.gfx.scene.getObjectByProperty('isSkinnedMesh', true) && !__driver.whole.size), 'no body gives the card whole numbers where a program asks for decimals');
  // the records: a swing, a leap, a Push and a hit taken give them no field they didn't have
  const had = await page.evaluate(() => (window.__had = Object.fromEntries(['player', 'G', 'shared'].map(n => [n, new Set(Object.keys(GAME[n]))])), __had.player.size));
  must(had > 400, `the hero's record has all its fields from the start (${had})`);
  for (const k of ['w', ' ', 'f']) await page.keyboard.press(k, { delay: 300 });
  for (let i = 0; i < 3; i++){ await page.mouse.click(240, 135); await page.waitForTimeout(400); }
  await page.evaluate(() => { const e = GAME.enemies[0]; GAME.hurtPlayer(5, e ? e.group.position : null); }); await page.waitForTimeout(3000);
  const more = await page.evaluate(() => Object.entries(__had).flatMap(([n, s]) => Object.keys(GAME[n]).filter(k => !s.has(k)).map(k => n + '.' + k)));
  must(more.length < 4, 'and play adds none' + (more.length ? ` but ${more.join(', ')}: name what only ever gets written through another name for the record in src/state.js` : ''));
  // engine/send.js: the streets of Jedha are up, and the hero comes within sight of two people there
  const met = await page.evaluate(async (SLOW) => {
    const D = __driver, Z = GAME.zone, nap = ms => new Promise(r => setTimeout(r, ms)); let built = -1, on = true, most = 0, all = 0, made = false;
    await GAME.loadInto(() => Z.startZone('jedha')); GAME.G.mode = 'play'; GAME.G.paused = false;
    for (let i = 0; i < 60 && built !== Z.zoneStreamInfo().built; i++){ built = Z.zoneStreamInfo().built; await nap(1500); }
    D.slow = SLOW; D.held.length = D.given = 0;
    const each = () => { most = Math.max(most, D.given); all += D.given; D.given = 0; if (on) requestAnimationFrame(each); }; requestAnimationFrame(each);
    GAME.player.group.position.set(-30, 0.6, 84); for (let i = 0; i < 2400; i++){ const n = Z.makingSoon(); if (n) made = true; else if (made) break; await nap(25); }
    await nap(500); on = false; D.slow = 0; return { made, most: +(most / 1e6).toFixed(1), all: +(all / 1e6).toFixed(1), held: D.held.slice(0, 4) };
  }, SLOW);
  must(met.made && met.all > 8 && met.most < 3, `two people come into sight in Jedha: ${met.all} MB for the card, ${met.most} at most in a frame`);
  must(!met.held.length, '  with nobody held up' + met.held);
  if (errors.length) throw new Error('page errors: ' + errors.join(' / '));
  ok = true;
} catch (e){ console.log('FAIL links\n' + (e.stack || e)); }
await browser.close();
process.exit(ok ? 0 : 1);

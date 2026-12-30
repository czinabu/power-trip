// SALUTES (testing only): films each form lighting its blade its own way (data/salutes.js), on a clock stepped by hand, from the
// front and from behind him as you see it, and says how smoothly the hilt went and how close it ended to the ready guard.
//   npm run build && node tools/shots/salutes.mjs <out-dir> [forms] [variants]      (forms: makashi,soresu; variants: 0,1)
//   HZ=50 steps the game at 50 frames a second and SMOOTH=1 writes every frame, for a gif as smooth as play (with FRAMES=1)
//   EVERY=<n> keeps every nth frame of a strip · FRAMES=1 also writes every 2nd frame as a jpg (for a gif) · RUN=1 on the run · TURNS=1 also prints the hilt's turn, and the blade's gap to the floor and his legs, frame by frame · DIST=<an index.html>
import { launchSimBrowser } from '../sim-browser.mjs';
import { bladeGaps } from '../blade-gaps.mjs';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), E = process.env;
const out = process.argv[2] || 'salutes', EVERY = +(E.EVERY || 5);
mkdirSync(out, { recursive: true });
const browser = await launchSimBrowser();
const page = await browser.newPage({ viewport: { width: 400, height: 440 } });
page.on('pageerror', e => console.log('page error', e.message));
await page.addInitScript((hz) => {
  navigator.getGamepads = () => [];
  let vt = 0, next = 0; const q = new Map();
  performance.now = () => vt;
  window.requestAnimationFrame = f => { const id = ++next; q.set(id, f); return id; };
  window.cancelAnimationFrame = id => q.delete(id);
  window.__step = () => { vt += 1000 / hz; const run = [...q.values()]; q.clear(); for (const f of run) f(vt); };
  const pump = setInterval(window.__step, 16); window.__hold = () => clearInterval(pump);
  const S = { jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_camp_jedi: '1', sw_trained_jedi: '1' };
  for (const k in S) localStorage.setItem(k, S[k]);
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
}, +(E.HZ || 60));
await page.goto(pathToFileURL(path.resolve(E.DIST || path.join(root, 'dist/index.html'))).href);
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('hero-jedi'), null, { timeout: 90000 });
await page.evaluate(() => { const { G } = GAME; GAME.setHero('jedi'); GAME.setSandboxMap('grassland'); GAME.startSandbox(); G.mode = 'play'; G.paused = false; G.sbMenu = false; });
await page.waitForTimeout(1200);
await page.evaluate(bladeGaps);
await page.evaluate((run) => {
  __hold();
  const { G, player: p, camera, gfx, solids } = GAME, V = p.group.position.constructor, draw = gfx.composer.render.bind(gfx.composer);
  gfx.composer.render = () => {}; G.sandboxGod = true;
  const key = (k, on) => { document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true })); if (k === 'w') GAME.keys.w = on; };
  const step = (n = 1) => { for (let i = 0; i < n; i++){ G.yaw = 0; __step(); } };
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'), one = document.createElement('canvas'), ox = one.getContext('2d'); one.width = 800; one.height = 440;
  // him alone, on a plain ground: nothing of the place in the way
  const S = gfx.scene, alone = (fn) => { const was = [], bg = S.background, fog = S.fog; S.fog = null; S.background = new (p.blade.light.color.constructor)(0x1b1f27);
    for (const o of S.children){ let has = false; o.traverse(x => { if (x === p.group || x.isLight) has = true; }); if (o.renderOrder === 2 && !o.frustumCulled && o.material && o.material.vertexColors) has = true;   // (the blade's streak: fx/trail.js)
 if (!has && o.visible){ was.push(o); o.visible = false; } }
    fn(); for (const o of was) o.visible = true; S.background = bg; S.fog = fog; };
  const view = (front) => { const g = p.group.position; camera.position.set(g.x + (front ? 1.3 : -0.7), g.y + (front ? 1.5 : 1.9), g.z + (front ? 4.4 : -4.4)); camera.lookAt(g.x, g.y + 1.15, g.z); camera.fov = 38; camera.aspect = 400 / 440; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); alone(draw); };
  window.__salute = ({ form, v, every, frames, smooth }) => {
    GAME.sandboxClear && GAME.sandboxClear(); solids.length = 0;
    GAME.setLoadout([form, null, null]); GAME.switchStance(form, true); G.stanceCd = 0; key('w', false); step(60);
    if (!p.unlit){ key('5', true); key('5', false); step(100); }
    p.group.position.set(0, p.group.position.y, 0); p.faceYaw = 0; step(30); if (run){ key('w', true); step(50); }
    const all = GAME.salutes[form], mine = all.splice(0); all.push(mine[v]);
    const n = Math.ceil((0.21 + mine[v].dur + 0.45) * 60), cols = Math.ceil(n / every / 2); cv.width = 200 * cols; cv.height = 880;   // (two rows of time, each the front over the back)
    const imgs = [], turn = [], hand = [], low = [], leg = [], head = [], way = { hilt: 0, arm: 0 }, fist = []; let was = null, lit = -1, on = -1, off = -1, end = null;
    key('5', true);
    for (let i = 0; i < n; i++){
      step(); if (i === 20) key('5', false);
      if (p.salute && on < 0){ on = i; window.__hang = [p.salute.from, p.salute.fromO].map(v => v && v.toArray().map(n => n.toFixed(2)).join(',')).join(' | '); } if (!p.unlit && lit < 0) lit = i; if (on >= 0 && !p.salute && off < 0) off = i;
      p.group.updateMatrixWorld(true); { const g = __gaps(); low.push(g[0] * 100); leg.push(g[1] * 100); head.push(g[2] * 100); }
      const a = p.group.worldToLocal(p.saberHand.localToWorld(new V())), b = p.group.worldToLocal(p.saberHand.localToWorld(new V(0, 1, 0))).sub(a).normalize();
      // how much of the turning is the hand's own: the forearm's turn beside the hilt's, and where the fist is off the shoulder
      const J = p.rig.armR, el = p.rig.chest.worldToLocal(J.el.getWorldPosition(new V())), wr = p.rig.chest.worldToLocal(J.wr.getWorldPosition(new V())), fa = wr.clone().sub(el).normalize(), hb = p.rig.chest.worldToLocal(p.saberHand.localToWorld(new V(0, 1, 0))).sub(p.rig.chest.worldToLocal(p.saberHand.localToWorld(new V()))).normalize();
      if (was && on >= 0 && off < 0){ way.hilt += hb.angleTo(was.hb) * 57.3; way.arm += fa.angleTo(was.fa) * 57.3; } fist.push(wr.toArray().map(n => (n * 100).toFixed(0)).join(','));
      if (was){ turn.push(Math.acos(Math.max(-1, Math.min(1, b.dot(was.b)))) * 57.3); hand.push(a.distanceTo(was.a) * 100); } was = { a, b, fa, hb }; if (i === off) end = b.clone();
      if (i % every === 0) for (const f of [1, 0]){ view(f); const c = i / every, x = (c % cols) * 200, y = (c < cols ? 0 : 440) + (f ? 0 : 220); cx.drawImage(gfx.renderer.domElement, x, y, 200, 220); if (f){ cx.fillStyle = '#f33'; cx.font = '11px monospace'; cx.fillText((i / 60).toFixed(2), x + 4, y + 12); } }
      if (frames && (smooth || i % 2 === 0)){ for (const f of [1, 0]){ view(f); ox.drawImage(gfx.renderer.domElement, f ? 0 : 400, 0, 400, 440); } imgs.push(one.toDataURL('image/jpeg', 0.92)); }
    }
    key('w', false); all.length = 0; all.push(...mine);
    const jolt = turn.map((t, i) => i ? Math.abs(t - turn[i - 1]) : 0), j = Math.max(...jolt);
    const least = (a) => `${Math.min(...a).toFixed(0)}@${a.indexOf(Math.min(...a))}`;
    return { turns: 'hang ' + window.__hang + '\n  ' + turn.map(t => t.toFixed(0)).join(' ') + '\n  floor ' + low.map(t => t.toFixed(0)).join(' ') + '\n  legs ' + leg.map(t => t.toFixed(0)).join(' ') + '\n  wrist ' + fist.join(' '), strip: cv.toDataURL('image/jpeg', 0.88), imgs, said: `in hand ${on}, lit ${lit}, over ${off} · hilt most ${Math.max(...turn).toFixed(0)}° a frame, jolt ${j.toFixed(0)}@${jolt.indexOf(j) + 1} · hand most ${Math.max(...hand).toFixed(0)} cm@${hand.indexOf(Math.max(...hand)) + 1} · off the floor ${least(low)}, off his legs ${least(leg)}, his head ${least(head)} cm · the hilt turns ${way.hilt.toFixed(0)}°, the forearm ${way.arm.toFixed(0)}° · from the guard at the end ${(end ? Math.acos(Math.min(1, end.dot(was.b))) * 57.3 : NaN).toFixed(0)}°` };
  };
}, !!E.RUN);
const all = await page.evaluate(() => Object.fromEntries(Object.entries(GAME.salutes).map(([k, v]) => [k, v.length])));
for (const form of (process.argv[3] || Object.keys(all).join(',')).split(',')) for (let v = 0; v < all[form]; v++){
  if (process.argv[4] && !process.argv[4].split(',').includes(String(v))) continue;
  const r = await page.evaluate(o => __salute(o), { form, v, every: EVERY, frames: !!E.FRAMES, smooth: !!E.SMOOTH }), name = form + '-' + v + (E.RUN ? '-run' : '');
  const jpg = (file, s) => writeFileSync(file, Buffer.from(s.split(',')[1], 'base64'));
  jpg(path.join(out, name + '.jpg'), r.strip);
  if (r.imgs.length){ const d = path.join(out, name); mkdirSync(d, { recursive: true }); r.imgs.forEach((s, i) => jpg(path.join(d, String(i).padStart(3, '0') + '.jpg'), s)); }
  console.log(name + ': ' + r.said + (E.TURNS ? '\n  ' + r.turns : ''));
}
await browser.close();

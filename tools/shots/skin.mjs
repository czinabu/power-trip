// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SKIN CHECK — films a hero's body through the moves that bend it hardest (idle, run, sprint stop, cuts, dash, jumps;
// the Mando's draw, fire and jetpack; the trooper's aim and fire) on a held clock, close on the body, to look for
// skinning faults on the Blender body: wrists that wring like a sweet wrapper, elbows and knees that pinch flat,
// shoulders that cave in, plates that pop (testing only):
//   npm run build && node tools/shots/skin.mjs <out-dir> [jedi|mando|trooper] [phases] [query]
//   phases: comma list (default every phase for the hero) · query: extra URL query, e.g. body=bare or skin=old
// Writes <out-dir>/<hero>-<phase>/NNN.jpg (VIEW=0..1 turns the camera round the hero; CLOSE=chest or armR.el with
// CLOSE_D=<metres> films close on one joint; DIST=<an index.html> films another build).
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] || path.join(root, 'shots-skin');
const HERO = process.argv[3] || 'jedi';
const QUERY = process.argv[5] || '';
const FPS = 30, STEP = 1000 / FPS, VIEW = +(process.env.VIEW || 0.15);

// each phase: what to do before it (frames of settle), then [frames, action] steps. An action runs before its frames.
const K = (k, on) => ['key', k, on], M = (b, on) => ['mouse', b, on];
const PHASES = {
  idle: [[24]],
  run: [[1, K('w', true)], [40], [1, K('w', false)], [20]],
  sprint: [[1, K('Shift', true)], [1, K('w', true)], [40], [1, K('w', false)], [1, K('Shift', false)], [24]],
  cuts: [[1, ['attack']], [16, ['attack']], [16, ['attack']], [40]],
  dash: [[1, K('d', true)], [1, K('Shift', true)], [2, K('Shift', false)], [1, K('d', false)], [30]],
  jump: [[1, K(' ', true)], [2, K(' ', false)], [10, K(' ', true)], [2, K(' ', false)], [44]],
  fire: [[1, M(0, true)], [36], [1, M(0, false)], [16]],
  aim: [[1, M(2, true)], [20, M(0, true)], [24], [1, M(0, false)], [1, M(2, false)], [16]],
  // tap fire at a foe standing ahead (TARGET=1 puts one there), and the same with the sights up
  tap: Array.from({ length: 6 }, () => [[1, M(0, true)], [7, M(0, false)]]).flat(),
  sights: [[1, M(2, true)], [12], ...Array.from({ length: 5 }, () => [[1, M(0, true)], [7, M(0, false)]]).flat(), [1, M(2, false)], [12]],
  jet: [[1, K(' ', true)], [2, K(' ', false)], [10, K(' ', true)], [50], [1, K(' ', false)], [40]],
};
const DEFAULT = { jedi: 'idle,run,cuts,dash,jump', mando: 'idle,run,fire,aim,jet', trooper: 'idle,run,fire,aim,jump' };
const LIST = (process.argv[4] || DEFAULT[HERO]).split(',');

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 600, height: 700 } });
await page.addInitScript(() => {
  const real = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
  let frozen = null, queue = [];
  performance.now = () => frozen == null ? real() : frozen;
  window.requestAnimationFrame = cb => { if (frozen == null) return rRAF(cb); queue.push(cb); return queue.length; };
  window.__freeze = () => { frozen = real(); };
  window.__step = ms => { frozen += ms; const q = queue; queue = []; for (const cb of q) cb(frozen); };
  try { for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); } localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('jpt_quality', 'low'); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
});
if (process.env.LOOK) await page.addInitScript(l => { localStorage.setItem('sw_look_kept', l); localStorage.setItem('sw_look', l); }, process.env.LOOK);   // LOOK='{"jedi":{"outerRobe":"on"}}': customizer picks
if (process.env.UP) await page.addInitScript(u => { window.__up = u; }, +process.env.UP);   // (UP=<metres>: aim higher, for the head)
if (process.env.CLOSE) await page.addInitScript(([c, d]) => { window.__close = c; window.__closeD = d[0]; window.__closeUp = d[1]; }, [process.env.CLOSE, [+(process.env.CLOSE_D || 0.9), +(process.env.CLOSE_UP || 0)]]);
if (process.env.PROBE) await page.addInitScript(() => { window.__probe = true; });
if (process.env.ARMS){ await page.addInitScript(() => { window.__arms = true; }); page.on('console', m => { if (m.text().startsWith('arms')) console.log(m.text()); }); }
page.on('pageerror', e => console.log('page error', e.message));
await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href + (QUERY ? '?' + QUERY : ''));
const run = ms => page.waitForTimeout(ms);
await page.waitForFunction(() => window.GAME && window.GAME.G && document.getElementById('hero-jedi'), null, { timeout: 60000 });
await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, HERO);
for (let i = 0; i < 30 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } });
  await run(500);
}
await run(6000);
await page.evaluate(() => { for (const e of GAME.enemies) e.hp = 0; window.__freeze(); });

async function frame(file){
  await page.evaluate(ms => window.__step(ms), STEP);
  const img = await page.evaluate(([shoot, view]) => {
    const p = GAME.player, g = p.group, c = GAME.camera;
    // (the game's own camera is put back after the shot: the hero aims down its crosshair, so a film camera left in
    // front of him would have him aim back through himself)
    const keep = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov, aspect: c.aspect };
    p.stam = 999; p.force = 999; if (p.fuel != null) p.fuel = 999;
    const x = g.position.x, y = g.position.y, z = g.position.z, ry = g.rotation.y - Math.PI * 2 * view;
    c.position.set(x + Math.sin(ry) * 4.2, y + 1.35, z + Math.cos(ry) * 4.2);
    c.lookAt(x, y + 0.95 + (window.__up || 0), z);
    if (window.__close && p.rig){   // CLOSE=armL.el etc: a close look at one joint
      const [a, j] = window.__close.split('.'), T = c.position.constructor, at = new T();
      (j ? p.rig[a][j] : p.rig[a]).getWorldPosition(at);
      const k = window.__closeD || 0.9;
      at.y += window.__closeUp || 0;
      c.position.set(at.x + Math.sin(ry) * k, at.y + 0.25 * k, at.z + Math.cos(ry) * k); c.lookAt(at);
    }
    c.fov = 40; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.updateMatrixWorld();
    GAME.gfx.composer.render();
    if (window.__probe && p.rig){
      // twist (swing-twist about the bone, local y) of each wrist and upper arm, and the elbow and knee bends, degrees
      const R = p.rig, tw = o => { const q = o.quaternion; let a = 2 * Math.atan2(q.y, q.w) * 57.3; if (a > 180) a -= 360; if (a < -180) a += 360; return Math.abs(a); };
      const bend = o => Math.abs(o.rotation.x) * 57.3, P = window.__P || (window.__P = {});
      const m = (k, v) => { P[k] = Math.max(P[k] || 0, v); };
      // the body's own shape: how thin each joint's ring of skin gets against the rest pose (1 = keeps its volume)
      const G = window.__G || (window.__G = (() => {
        let body = null; p.vis.traverse(o => { if (o.isSkinnedMesh && o.visible && (!body || o.geometry.attributes.position.count > body.geometry.attributes.position.count)) body = o; });
        const T = c.position.constructor, M4 = body.matrixWorld.constructor, bones = body.skeleton.bones, pos = body.geometry.attributes.position;
        const restOf = o => new T().setFromMatrixPosition(body.skeleton.boneInverses[bones.indexOf(o)].clone().invert());
        const bands = [];
        for (const s of ['L', 'R']){
          const A = R['arm' + s], L = R['leg' + s];
          // [name, from joint, to joint, t range along it, how far off the axis counts]
          for (const [n, a, b, lo, hi, rad] of [['wrist' + s, A.el, A.wr, 0.72, 0.98, 0.07], ['elbow' + s, A.sh, A.el, 0.85, 1.12, 0.08], ['shoulder' + s, A.sh, A.el, -0.05, 0.25, 0.1], ['knee' + s, L.hip, L.knee, 0.88, 1.1, 0.1]]){
            const ra = restOf(a), rb = restOf(b), d = rb.clone().sub(ra), len2 = d.lengthSq(), ix = [], r0 = [];
            for (let i = 0; i < pos.count; i++){
              const v = new T().fromBufferAttribute(pos, i).applyMatrix4(body.bindMatrix), t = v.clone().sub(ra).dot(d) / len2;
              if (t < lo || t > hi) continue;
              const off = v.clone().sub(ra).sub(d.clone().multiplyScalar(t)).length();
              const pt = /^(elbow|knee)/.test(n);   // a hinge: the ring's distance from the joint itself
              if (off < rad && i % 2 === 0){ ix.push(i); r0.push(pt ? v.distanceTo(rb) : off); }
            }
            bands.push({ n, a, b, lo, ix, r0, pt: /^(elbow|knee)/.test(n) });
          }
        }
        return { body, bands, T };
      })());
      const T = G.T, A0 = new T(), B0 = new T(), v = new T();
      for (const B of G.bands){
        B.a.getWorldPosition(A0); B.b.getWorldPosition(B0);
        const d = B0.clone().sub(A0), len2 = d.lengthSq();
        let sum = 0, sum0 = 0;
        for (let k = 0; k < B.ix.length; k++){
          G.body.getVertexPosition(B.ix[k], v); v.applyMatrix4(G.body.matrixWorld);
          const t = v.clone().sub(A0).dot(d) / len2;
          sum += B.pt ? v.distanceTo(B0) : v.clone().sub(A0).sub(d.clone().multiplyScalar(t)).length(); sum0 += B.r0[k];
        }
        const thin = 100 * (1 - sum / sum0); m(B.n + 'Thin%', thin);
      }
      for (const s of ['L', 'R']){ m('wrTwist' + s, tw(R['arm' + s].wr)); m('shTwist' + s, tw(R['arm' + s].sh)); m('elbow' + s, bend(R['arm' + s].el)); m('knee' + s, bend(R['leg' + s].knee)); m('hipTwist' + s, tw(R['leg' + s].hip)); }
    }
    if (window.__arms && p.rig){
      // ARMS=1: each frame, the off hand and the gun hand (chest frame, cm) and how far each moved since the last frame
      const R = p.rig, T = c.position.constructor, inv = R.chest.matrixWorld.clone().invert();
      const at = o => new T().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
      const L = at(R.armL.wr), Rr = at(R.armR.wr), E = at(R.armL.el), was = window.__was || { L, Rr, E };
      const cm = v => v.toArray().map(x => Math.round(x * 100)).join(',');
      const rm = p.rifleMesh && p.rifleMesh.visible ? at(p.rifleMesh) : null;
      console.log('arms', window.__ph, (window.__n = (window.__n || 0) + 1), 'L', cm(L), 'jumpL', Math.round(L.distanceTo(was.L) * 100), 'jumpEl', Math.round(E.distanceTo(was.E) * 100), 'R', cm(Rr), 'jumpR', Math.round(Rr.distanceTo(was.Rr) * 100), 'rifle', rm ? cm(rm) : '-', 'w', p.weapon, 'aim', !!p.blockHeld, 'fire', !!p.firing);
      window.__was = { L, Rr, E };
    }
    const img = shoot ? GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.88) : null;
    c.position.copy(keep.p); c.quaternion.copy(keep.q); c.fov = keep.fov; c.aspect = keep.aspect; c.updateProjectionMatrix(); c.updateMatrixWorld();
    return img;
  }, [!!file, VIEW]);
  if (file) writeFileSync(file, Buffer.from(img.split(',')[1], 'base64'));
}
async function act(a){
  if (!a) return;
  if (a[0] === 'key') await page.evaluate(([k, on]) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: k === ' ' ? 'Space' : k === 'Shift' ? 'ShiftLeft' : 'Key' + k.toUpperCase(), shiftKey: k === 'Shift' && on })), [a[1], a[2]]);
  else if (a[0] === 'mouse') await page.evaluate(([b, on]) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b })), [a[1], a[2]]);
  else if (a[0] === 'attack') await page.evaluate(() => { GAME.player.atkHeld = false; GAME.tryAttack(); });
}
if (HERO === 'jedi' && await page.evaluate(() => !!GAME.player.unlit)){ await act(K('5', true)); await act(K('5', false)); }
for (let i = 0; i < 30; i++) await frame();
for (const ph of LIST){
  await page.evaluate(() => { const p = GAME.player; p.group.position.set(0, 0, -10); p.vel.set(0, 0, 0); p.moveVel && p.moveVel.set(0, 0, 0); GAME.G.yaw = 0; GAME.G.pitch = 0.2; });
  if (process.env.TARGET) await page.evaluate(() => { for (const e of GAME.enemies) e.hp = 0; const T = GAME.camera.position.constructor; const e = GAME.spawnEnemy(Object.keys(GAME.ENEMY_TYPES)[0], new T(0, 0, -18)); if (e){ e.hp = e.maxHp = 1e9; e.frozen = true; } });
  for (const k of ['p', 'a', 'd']) await act(K(k, false));
  for (let i = 0; i < 24; i++) await frame();
  await page.evaluate(ph => { window.__ph = ph; window.__n = 0; }, ph);
  const dir = path.join(out, `${HERO}-${ph}`); mkdirSync(dir, { recursive: true });
  let n = 0;
  for (const [frames, a] of PHASES[ph]){
    await act(a);
    for (let j = 0; j < frames; j++) await frame(path.join(dir, String(n++).padStart(3, '0') + '.jpg'));
  }
  console.log(ph, n, 'frames', process.env.PROBE ? JSON.stringify(await page.evaluate(() => { const P = window.__P || {}; window.__P = {}; return Object.fromEntries(Object.entries(P).map(([k, v]) => [k, Math.round(v)])); })) : '');
}
await browser.close();

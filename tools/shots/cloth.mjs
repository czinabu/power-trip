// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CLOTH CHECK (testing only): runs a hero through a walk, a sprint, a hard stop, a spin, a jump and a blast on a held
// clock in the sandbox, films the cloth from behind and to the side, and measures it:
//   npm run build && node tools/shots/cloth.mjs <out-dir> <jedi|mando|trooper>      (DIST=<an index.html>: another build)
//   MODE=survival or MODE=<a story mission's id> plays it there, foes and all, instead of the empty sandbox
//   LOOK='{"hair":"long"}' adds customizer picks · HEAD=1 films the head and shoulders (the hair: model/hair.js), SIDE=<radians> from there
//   ONLY=sprint,stop films those phases alone (the rest are played, not drawn)
//   HZ=144 steps the game at another frame rate · FILM=0 measures only
// lag: how far the drawn cloth's pinned edge sits from the joint it hangs from (cm, mean and worst: it should be 0) ·
// swing: how far the hem strays from where a stiff cloth would be (cm) · hair ends: how far they are from
// the combed style, and how fast they move over the head (at rest: 0)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] || path.join(root, 'shots-cloth'), hero = process.argv[3] || 'jedi';
const HZ = +(process.env.HZ || 60), FILM = process.env.FILM !== '0', EVERY = Math.max(1, Math.round(HZ / 20));
const MODE = process.env.MODE || 'sandbox';
const HEAD = process.env.HEAD === '1', SIDE = process.env.SIDE ? +process.env.SIDE : null; const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const LOOKS = { jedi: { outerRobe: 'on' }, mando: { cape: 'full' }, trooper: {} };
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 480, height: 480 } });
await page.addInitScript(([hero, look]) => {
  let seed = 1234567; Math.random = () => ((seed = Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6D2B79F5 >>> 0) % 1000000) / 1000000;
  const real = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
  let frozen = null, queue = [];
  window.__real = real;
  performance.now = () => frozen == null ? real() : frozen;
  window.requestAnimationFrame = cb => { if (frozen == null) return rRAF(cb); queue.push(cb); return queue.length; };
  window.__freeze = () => { frozen = real(); };
  window.__step = ms => { frozen += ms; const q = queue; queue = []; for (const cb of q) cb(frozen); };
  try { localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('jpt_quality', 'high'); localStorage.setItem('sw_asktrain', '1');
        for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
        localStorage.setItem('sw_camp_looks_mando', '["hoth"]');   // (the full cape, open)
        localStorage.setItem('sw_look', JSON.stringify({ [hero]: look })); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
}, [hero, process.env.LOOK ? JSON.parse(process.env.LOOK) : LOOKS[hero]]);
page.on('pageerror', e => console.log('page error', e.message));
await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href, { timeout: 180000 });
await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 180000 });
await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, hero);
for (let i = 0; i < 30 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } });
  await page.waitForTimeout(500);
}
await page.waitForTimeout(MODE === 'sandbox' ? 4000 : 1000);
if (MODE !== 'sandbox'){
  await page.evaluate(m => { GAME.G.sandbox = false; m === 'survival' ? GAME.startEndless() : GAME.startMission(m); }, MODE);
  for (let i = 0; i < 20; i++){
    await page.waitForTimeout(500);
    await page.evaluate(() => { const b = document.querySelector('#chapcard.open [data-go]'); if (b) b.click(); if (GAME.G.cutscene) GAME.cutscene.skipScene(); if (GAME.G.paused){ const g = document.getElementById('goText'); if (g) g.click(); } });
    if (i > 5 && await page.evaluate(() => GAME.G.mode === 'play' && !GAME.G.paused && !GAME.G.cutscene)) break;
  }
}
const info = await page.evaluate(MODE => {
  if (MODE === 'sandbox'){ GAME.sandboxClear && GAME.sandboxClear(); for (const e of GAME.enemies) e.hp = 0; }
  GAME.player.hp = GAME.player.maxHp = 1e5; GAME.G.sandboxGod = true;
  window.__freeze();
  const comp = GAME.gfx.composer; window.__draw = comp.render.bind(comp); comp.render = () => {};
  return GAME.player.cloth.map(C => C.W + 'x' + C.Hn);
}, MODE);
if (FILM) mkdirSync(out, { recursive: true });
const key = (k, on) => page.evaluate(([k, on]) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k })), [k, on]);
let shot = 0;
async function phase(name, secs, side = SIDE ?? 2.45){
  const r = await page.evaluate(([n, ms, EVERY, FILM, side, HEAD]) => {
    const p = GAME.player, c = GAME.camera, V = c.position.constructor, a = new V(), b = new V(), q = new V(), imgs = [];
    let hair = 0, hk = 0, move = 0, mk = 0, bad = 0, lag = 0, worst = 0, k = 0, swing = 0, sw = 0;
    for (let f = 0; f < n; f++){
      window.__step(ms);
      p.group.updateMatrixWorld(true);
      for (const C of p.cloth){
        if (!C.mesh.visible || !C.live) continue;
        const v = C.mesh.geometry.attributes.position.array;
        for (let i = 0; i < C.n; i++){
          if (i >= C.W && i < C.n - C.W) continue;
          a.set(v[i*3] + v[(C.n+i)*3], v[i*3+1] + v[(C.n+i)*3+1], v[i*3+2] + v[(C.n+i)*3+2]).multiplyScalar(0.5).applyMatrix4(C.root.matrixWorld);
          b.copy(C.local[i]); if (C.belt && i < C.W) b.add(C.anchor.position).applyMatrix4(C.anchor.parent.matrixWorld); else b.applyMatrix4(C.anchor.matrixWorld);   // (one on the belt: its top row stays there)
          const d = a.distanceTo(b) * 100;
          if (!Number.isFinite(d)){ bad++; continue; }
          if (i < C.W){ lag += d; k++; worst = Math.max(worst, d); } else { swing += d; sw++; }
        }
      }
      for (const A of p.hair || []){   // (how far the ends of his loose hair are from where a stiff head of hair would have them)
        if (!A.live) continue;
        for (let i = A.P - 1; i < A.count; i += A.P){
          const d = a.fromArray(A.pos, i * 3).distanceTo(b.copy(A.rest[i]).applyMatrix4(A.joint.matrixWorld)) * 100;
          if (Number.isFinite(d)){ hair += d; hk++; } else bad++;
          const ends = window.__ends || (window.__ends = new Map()), id = p.hair.indexOf(A) * 1000 + i, h = a.fromArray(A.pos, i * 3).applyMatrix4(A.joint.matrixWorld.clone().invert()), o = ends.get(id);
          if (o){ move += h.distanceTo(o) * 1e5 / ms; mk++; o.copy(h); } else ends.set(id, h.clone());
        }
      }
      if (FILM && f % EVERY === 0){
        const g = p.group.position, ry = p.faceYaw + side;
        c.position.set(g.x + Math.sin(ry) * 4.4, g.y + 1.5, g.z + Math.cos(ry) * 4.4); c.lookAt(g.x, g.y + 1.05, g.z);
        if (HEAD){ const h = p.rig.head.getWorldPosition(a); c.position.set(h.x + Math.sin(ry) * 1.7, h.y + 0.25, h.z + Math.cos(ry) * 1.7); c.lookAt(h.x, h.y - 0.02, h.z); }
        c.fov = 40; c.aspect = 1; c.updateProjectionMatrix(); c.updateMatrixWorld();
        window.__draw(); imgs.push(GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.88));
      }
    }
    return { bad, state: `${GAME.G.mode}${GAME.G.endless ? ' survival' : ''} hp ${Math.round(GAME.player.hp)} foes ${GAME.enemies.length}`, lag: lag / (k || 1), worst, swing: swing / (sw || 1), hair: hk ? hair / hk : null, move: move / (mk || 1), imgs };
  }, [Math.round(secs * HZ), 1000 / HZ, EVERY, FILM && (!ONLY || ONLY.includes(name)), side, HEAD]);
  for (const im of r.imgs) writeFileSync(path.join(out, `${hero}-${String(shot++).padStart(4, '0')}.jpg`), Buffer.from(im.split(',')[1], 'base64'));
  console.log(`  ${name.padEnd(8)} lag ${r.lag.toFixed(2)} (worst ${r.worst.toFixed(1)}) cm · hem swing ${r.swing.toFixed(1)} cm${r.hair == null ? '' : ` · hair ends ${r.hair.toFixed(1)} cm off, moving ${r.move.toFixed(0)} cm/s`}${r.bad ? ` · BROKEN points ${r.bad}` : ''}${MODE === 'sandbox' ? '' : ` · ${r.state}`}${FILM ? ` · frames to ${shot - 1}` : ''}`);
}
console.log(`${hero} at ${HZ} Hz, cloths ${info.join(' ')}`);
await phase('idle', 1.5);
await key('w', true); await phase('run', 1.2);
await key('Shift', true); await phase('sprint', 1.4); await key('Shift', false);
await key('w', false); await phase('stop', 1);
await page.evaluate(() => { window.__yaw = GAME.G.yaw; });
for (let i = 0; i < 4; i++){ await page.evaluate(() => { GAME.G.yaw += Math.PI / 2; GAME.player.faceYaw += Math.PI / 2; }); await phase('turn', 0.25); }
await key(' ', true); await phase('jump', 0.15); await key(' ', false); await phase('fall', 0.95);
const air = (f, ...a) => page.evaluate(([f, a]) => { const w = GAME.wind; if (w) f === 'gust' ? w.gust(GAME.player.group.position.clone().add({ x: a[0], y: 0.4, z: a[1] }), 11, 26, 0.45) : w.setBreeze(...a); }, [f, a]);
await page.evaluate(() => { const p = GAME.player; p.faceYaw = 0; GAME.G.yaw = 0; });
await air('breeze', -1.1, 6); await phase('wind', 1.8); await air('breeze', 0.4, 0);
await air('gust', 1.2, 3); await phase('blast', 1.2);
await browser.close();

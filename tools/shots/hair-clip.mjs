// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HAIR CLIPPING (testing only): the Jedi's loose hair in every outfit, through a run, a stop, turns, a roll, jumps, cuts, a
// guard and a blast in the sandbox, on a held clock with nothing drawn. Counts the hair that is UNDER what he wears,
// by the outfit's own triangles (hair-under.js), not the game's own idea of the surface, and how fast its ends move over his
// head in each phase (it should hang still unless he really moves):
//   npm run build && node tools/shots/hair-clip.mjs [long,waves,locs,braid] [tunic,plain,armour,robe,…]     (default all)
//   OFF=1 measures it with the collision off, to compare · FIXED=1 counts the hair fixed to the head too
//   CHROMIUM=<path> picks the browser · DIST=<an index.html> measures another build · SHOT=<dir> saves the worst moment of each
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), SHOT = process.env.SHOT;
const HAIR = (process.argv[2] || 'long,waves,locs,braid').split(',');
const OUTFITS = { tunic: {}, plain: { outfit: 'plain' }, armour: { outfit: 'armour' }, robe: { outerRobe: 'on' }, plainrobe: { outfit: 'plain', outerRobe: 'on' }, armourrobe: { outfit: 'armour', outerRobe: 'on' } };
const WEAR = process.argv[3] ? process.argv[3].split(',') : Object.keys(OUTFITS);
if (SHOT) mkdirSync(SHOT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 480, height: 480 } });
page.on('pageerror', e => console.log('page error', e.message));
await page.addInitScript({ path: path.join(root, 'tools/shots/hair-under.js') });
await page.addInitScript(() => {
  let seed = 1234567; Math.random = () => ((seed = Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6D2B79F5 >>> 0) % 1000000) / 1000000;
  const real = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window); let frozen = null, queue = [];
  performance.now = () => frozen == null ? real() : frozen;
  window.requestAnimationFrame = cb => { if (frozen == null) return rRAF(cb); queue.push(cb); return queue.length; };
  window.__freeze = () => { frozen = real(); }; window.__real = real;
  window.__step = ms => { frozen += ms; const q = queue; queue = []; for (const cb of q) cb(frozen); };
  try { localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); } localStorage.setItem('sw_look', '{"jedi":{"hair":"long"}}'); } catch(e){}
  Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
});
await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href, { timeout: 180000 });
await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 180000 });
await page.evaluate(() => { document.getElementById('hero-jedi').click(); document.getElementById('mode-sandbox').click(); });
for (let i = 0; i < 30 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } });
  await page.waitForTimeout(400);
}
await page.waitForTimeout(2500);
await page.evaluate(() => {
  GAME.sandboxClear && GAME.sandboxClear(); for (const e of GAME.enemies) e.hp = 0;
  GAME.player.hp = GAME.player.maxHp = 1e5; GAME.G.sandboxGod = true; window.__freeze();
  const comp = GAME.gfx.composer; window.__draw = comp.render.bind(comp); comp.render = () => {};
});
let bad = 0;
for (const o of WEAR) for (const h of HAIR){
  const r = await page.evaluate(([look, shot, off, fixed]) => {
    localStorage.setItem('sw_look', JSON.stringify({ jedi: look }));
    if (!GAME.restyle()) return { err: 'the look did not change' };
    const p = GAME.player, V = GAME.camera.position.constructor, v = new V(), at = new V();
    const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k }));
    const A = p.hair && p.hair[0];
    if (!A || !A.over) return { err: 'no hair, or nothing to lie on' };
    if (off) A.shell = null;
    const garb = A.over, inv = p.vis.matrixWorld.clone();
    // the hair below the ears, and the outfit's triangles round the shoulders
    const lines = A.mesh ? [[A.mesh, []]] : A.bones.map(b => [b.children[0], []]);
    p.vis.updateWorldMatrix(true, true);
    for (const [m, list] of lines){ const P = m.geometry.attributes.position, W = m.geometry.attributes.skinWeight, I = m.geometry.attributes.skinIndex, seen = new Set();
      for (let i = 0; i < P.count; i++){ const k = P.getX(i).toFixed(3) + P.getY(i).toFixed(3) + P.getZ(i).toFixed(3); if (seen.has(k)) continue; seen.add(k); if (!fixed && W && I.getX(i) === 0 && W.getX(i) > 0.5) continue; list.push(i); } }
    const tris = [];
    for (const m of garb){ const g = m.geometry, P = g.attributes.position, n = g.index ? g.index.count : P.count; for (let t = 0; t < n; t += 3){ const T = [0, 1, 2].map(k => g.index ? g.index.getX(t + k) : t + k); if (P.getY(T[0]) > 1.45 && P.getZ(T[0]) < 0.16) tris.push([m, T]); } }
    const T0 = window.__real(); let spent = 0;
    let all = 0, under = 0, worst = 0, worstAt = '', deep = 0, img = null;
    const measure = name => {
      const t0 = window.__real(); p.group.updateMatrixWorld(true);
      inv.copy(p.rig.chest.matrixWorld).invert();   // in the chest's frame
      const at3 = new Map(), corner = (m, i) => { const id = m.uuid + i; let q = at3.get(id); if (!q){ m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); at3.set(id, q = [v.x, v.y, v.z]); } return q; };
      const T = tris.map(([m, t]) => t.map(i => corner(m, i)));
      const points = [];
      for (const [m, list] of lines) for (const i of list){
        if (m.isSkinnedMesh) m.getVertexPosition(i, at); else at.fromBufferAttribute(m.geometry.attributes.position, i);
        at.applyMatrix4(m.matrixWorld).applyMatrix4(inv); points.push([at.x, at.y, at.z]);
      }
      const { n, under: c, deep: d } = window.__hairUnder(points, T); deep = Math.max(deep, d); spent += window.__real() - t0;
      all += n; under += c;
      if (c / n > worst){ worst = c / n; worstAt = name + ' ' + ftell;
        if (shot){ const q = p.rig.head.getWorldPosition(new V()), ry = p.faceYaw + 2.6, k = GAME.camera; k.position.set(q.x + Math.sin(ry) * 1.5, q.y + 0.3, q.z + Math.cos(ry) * 1.5); k.lookAt(q.x, q.y - 0.05, q.z); k.fov = 36; k.aspect = 1; k.updateProjectionMatrix(); k.updateMatrixWorld(); window.__draw(); img = GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.9); } }
    };
    // how fast the ends of the hair move over the head (cm/s), phase by phase: a relaxed head of hair is near 0 unless he is
    let ftell = 0; const calm = {}, ends = new Map(), HM = p.vis.matrixWorld.clone();
    const drift = name => {
      const c = calm[name] || (calm[name] = [0, 0]);
      for (const A of p.hair){ HM.copy(A.joint.matrixWorld).invert(); for (let i = A.P - 1; i < A.count; i += A.P){ v.fromArray(A.pos, i * 3).applyMatrix4(HM); const id = p.hair.indexOf(A) * 1000 + i, q = ends.get(id); if (q){ c[0] += v.distanceTo(q) * 6000; c[1]++; q.copy(v); } else ends.set(id, v.clone()); } }
    };
    const go = (name, frames, each) => { for (let f = 0; f < frames; f++){ ftell = f; if (each) each(f); p.stam = p.force = 999; window.__step(1000 / 60); drift(name); if (f % 9 === 8 || (frames < 9 && f === frames - 1)) measure(name); } };
    p.faceYaw = GAME.G.yaw = 0; p.group.position.set(0, 0, 0);
    go('settle', 30); go('stand', 60);
    GAME.wind.setBreeze(-1.1, 2.5); go('breeze', 90); GAME.wind.setBreeze(0.4, 0);
    key('w', true); go('run up', 24); go('run', 48); key('Shift', true); go('sprint up', 24); go('sprint', 60); key('Shift', false); key('w', false); go('stop', 24); go('stopped', 30);
    go('turn', 36, f => { if (f % 9 === 0){ GAME.G.yaw += 1.57; p.faceYaw += 1.57; } });
    key('d', true); key('Shift', true); go('dash', 3); key('Shift', false); key('d', false); go('dash', 27);
    key(' ', true); go('jump', 6); key(' ', false); go('jump', 9); key(' ', true); go('jump', 6); key(' ', false); go('jump', 48);
    const fire = GAME.attack || GAME.lightAttack; go('cuts', 72, f => { if (f % 18 === 0){ if (fire) fire(); else document.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); } else if (f % 18 === 4 && !fire) document.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); });
    p.blockHeld = true; go('guard', 24, () => { p.blockHeld = true; }); p.blockHeld = false;
    GAME.wind.gust(p.group.position.clone().add({ x: 0, y: 0.4, z: -3 }), 11, 26, 0.45); go('blast', 30);
    GAME.wind.gust(p.group.position.clone().add({ x: 2, y: 0.4, z: 2 }), 11, 26, 0.45); go('blast', 30);
    return { calm: Object.entries(calm).map(([k, [a, n]]) => k + ' ' + (a / n).toFixed(0)).join(' · '), ms: [window.__real() - T0, spent], share: under / all, worst, worstAt, deep, img, n: all, tris: tris.length, pts: A.shell ? A.shell.n : 0 };
  }, [{ ...OUTFITS[o], hair: h, hairColor: 'blond' }, !!SHOT, !!process.env.OFF, !!process.env.FIXED]);
  if (r.err){ console.log(`${o} ${h}: ${r.err}`); bad++; continue; }
  if (r.img) writeFileSync(path.join(SHOT, `${o}-${h}.jpg`), Buffer.from(r.img.split(',')[1], 'base64'));
  console.log(`${o.padEnd(10)} ${h.padEnd(5)} under the outfit ${(r.share * 100).toFixed(2)}% · worst ${(r.worst * 100).toFixed(1)}% (${r.worstAt}) · deepest ${(r.deep * 100).toFixed(1)} cm`, process.env.TIME ? r.ms : '');
  console.log('           ends move, cm/s: ' + r.calm);
}
await browser.close();
process.exit(bad ? 1 : 0);

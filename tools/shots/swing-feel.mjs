// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SWING FEEL (testing only): how soon each lightsaber form answers a click, and how near its blade passes to the crosshair.
//   npm run build && node tools/shots/swing-feel.mjs <an index.html> <out.json> [forms]      (CHROMIUM=<a chromium>)
// Run it on two builds to compare them. Steps the game a sixtieth of a second at a time with the drawing off. Per form:
//   tap1, tap6: a click held 1 and 6 frames: ms to the blade's top speed, that speed (m/s), ms to the strike, and to the end
//   mash15, mash21: cuts made out of the clicks in three seconds, one every 15 and 21 frames
//   per cut (left, right, fwd, dl, dr by the keys held; ^ and v aimed at the head and the legs) against a trooper 2.1 m off: the nearest
//   the blade passed to the crosshair's point in cm (its offset across, up, along), s: the same on a drawn frame, @ when, h: ms to the hit
import { chromium } from 'playwright';
import { writeFileSync } from 'fs';
import { pathToFileURL } from 'url';
import path from 'path';
const [dist, out, formsArg, gripsArg] = process.argv.slice(2);
const FORMS = (formsArg || 'niman,ataru,djemso,shien,makashi,soresu,juyo').split(',');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on('pageerror', e => console.log('ERR', e.message));
await page.addInitScript(() => {
  const real = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
  let frozen = null, queue = [];
  performance.now = () => frozen == null ? real() : frozen;
  window.requestAnimationFrame = cb => { if (frozen == null) return rRAF(cb); queue.push(cb); return queue.length; };
  window.__real = real; window.__freeze = () => { frozen = real(); };
  window.__step = ms => { frozen += ms; const q = queue; queue = []; for (const cb of q) cb(frozen); };
  try { for (const [k, v] of Object.entries({ sw_fullscreen: '0', jpt_quality: 'low', sw_camp_jedi: '1', sw_trained_jedi: '1', sw_asktrain: '1' })) localStorage.setItem(k, v); } catch (e) {}
  Element.prototype.requestPointerLock = function () { return Promise.reject(new DOMException('x', 'NotSupportedError')); };
});
await page.goto(pathToFileURL(path.resolve(dist)).href);
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('hero-jedi'), null, { timeout: 90000 });
await page.evaluate(() => { document.getElementById('hero-jedi').click(); document.getElementById('mode-sandbox').click(); });
for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++) {
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']) { const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } });
  await page.waitForTimeout(400);
}
await page.waitForTimeout(3000);
console.log(out, 'mode', await page.evaluate(() => { const g = GAME.gfx; if (g) { g.composer.render = () => {}; g.renderer.render = () => {}; } window.__freeze(); return [GAME.G.mode, GAME.G.paused, !!g, Object.keys(GAME.ENEMY_TYPES).slice(0, 40).join()].join(' | '); }));
const res = await page.evaluate(async FORMS => {
  const { G, player: p, enemies, keys } = GAME, V = GAME.camera.position.constructor;
  const cam = GAME.camera, R = {}, DT = 1000 / 60;
  G.sandboxGod = true; GAME.shared.lockFallback = true;
  const mouse = d => document.dispatchEvent(new MouseEvent(d ? 'mousedown' : 'mouseup', { button: 0, bubbles: true }));

  let foe = null, dist = 2.1;
  const seat = () => { if (!foe) return; foe.dummy = true; foe.group.position.set(p.group.position.x, foe.group.position.y, p.group.position.z + dist); foe.home = { x: foe.group.position.x, z: foe.group.position.z }; foe.hp = foe.maxHp = 1e6; foe.stunT = 0; if (foe.vel) foe.vel.set(0, 0, 0); if (foe.kb) foe.kb.set && foe.kb.set(0,0,0); };
  const step = () => { if (foe && p.swing) (p.swing.met || (p.swing.met = new Set())).add(foe); if (foe) foe.aiHold = true; p.stam = 999; p.force = 999; p.hp = p.maxHp; p.lastHurt = G.gt; p.flinchT = 0; for (const e of enemies) if (e !== foe) { e.hp = 0; e.dead = true; e.group.position.set(60, 0, 60); } seat(); G.pitch = window.__pitch ?? 0.2; G.yaw = 0; const t0 = window.__real(); window.__step(DT); cpu.push(window.__real() - t0); };
  const cpu = [], B = new V(), T = new V(); let N = 0;
  const read = () => { GAME.duel.bladeSegment(B, T); const on = p.atkT > 0 && p.swing, s = on ? p.swing : null; if (s && !s.__n) s.__n = ++N; return { t: T.toArray(), b: B.toArray(), hx: p.group.position.x, hz: p.group.position.z, n: s ? s.__n : 0, k: s ? s.t / s.dur : -1, dur: s ? s.dur : 0, app: !!(s && s.applied), hit: !!(s && s.cutSet && s.cutSet.size), rec: !!(s && s.recoil), id: s && s.pat ? s.pat.id : null }; };
  const reset = () => { mouse(false); for (const k in keys) keys[k] = false; p.group.position.set(0, p.group.position.y, -10); p.vel.set(0, 0, 0); p.moveVel && p.moveVel.set(0, 0, 0); p._spinT = 1e9; p.cutStr = null; p.lastCut = null; p.lastAtkEnd = -99; p.flowEnd = -9; for (let i = 0; i < 50; i++) step(); };
  const rec = (press, n) => { const F = []; for (let i = 0; i < n; i++) { for (const [f, d] of press) if (f === i) mouse(d); step(); F.push(read()); } return F; };
  const sub = (a, b) => a.map((x, i) => x - b[i]), len = a => Math.hypot(...a);
  const speeds = F => F.map((q, i) => { if (!i) return 0; const o = F[i - 1]; return len([q.t[0] - q.hx - o.t[0] + o.hx, q.t[1] - o.t[1], q.t[2] - q.hz - o.t[2] + o.hz]) * 60; });
  const MS = f => f < 0 ? null : Math.round(f * 1000 / 60);
  for (const spec of FORMS) {
    const [f, grip] = spec.split(':');
    GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); G.stanceCd = 0;
    if (grip && GAME.setGrip) GAME.setGrip(grip);
    if (p.unlit) { document.dispatchEvent(new KeyboardEvent('keydown', { key: '5' })); document.dispatchEvent(new KeyboardEvent('keyup', { key: '5' })); }
    const r = R[spec] = { grip: G.grip };
    foe = null;
    for (const hold of [1, 6]) { reset(); const F = rec([[0, true], [hold, false]], 55), v = speeds(F), pk = Math.max(...v.slice(0, 40)); r['tap' + hold] = { peak: MS(v.indexOf(pk) + 1), v: Math.round(pk), applied: MS(F.findIndex(q => q.app) + 1), end: MS(F.findIndex((q, j) => j > 3 && !q.n)) }; }
    for (const gap of [15, 21]) { reset(); const P = []; for (let i = 0; i < 180; i += gap) P.push([i, true], [i + 5, false]); const F = rec(P, 180); r['mash' + gap] = new Set(F.map(q => q.n).filter(Boolean)).size + '/' + Math.ceil(180 / gap); }
    r.aim = {};
    for (const pitch of [0.2, 0.05, 0.38]) for (const [nm, ks] of [['str', []], ['left', ['a']], ['right', ['d']], ['fwd', ['w']], ['dl', ['w', 'a']], ['dr', ['w', 'd']]]) {
      if (pitch !== 0.2 && nm !== 'str' && nm !== 'left' && nm !== 'right') continue;
      window.__pitch = pitch; foe = null; reset(); GAME.spawnEnemy('blaster', p.group.position.clone().add(new V(0, 0, 2.1))); foe = enemies[enemies.length - 1]; foe.state = 'chase'; for (let i = 0; i < 30; i++) step();
      for (const k of ks) keys[k] = true; mouse(true); let a = null, best = 1e9, off = null, bk = 0, n0 = 0, hit = -1, rc = false, aimY = 0, seen = 1e9;
      for (let i = 0; i < 45; i++) { if (i === 3) for (const k of ks) keys[k] = false; if (i === 5) mouse(false); const aim = GAME.aim.heroAim().point.toArray(); step(); const q = read(); if (!n0) n0 = q.n; if (q.n !== n0) break; rc = rc || q.rec; aimY = aim[1]; if (hit < 0 && q.hit) hit = i + 1;
        if (a && q.k > 0.12 && q.k < 0.75) { const d0 = new V(...sub(a.t, a.b)), d1 = new V(...sub(q.t, q.b)), L = d1.length(); d0.normalize(); d1.normalize(); const an = d0.angleTo(d1), ax = new V().crossVectors(d0, d1).normalize();
          for (let u = 0.1; u <= 1.001; u += 0.1) { const dd = d0.clone().applyAxisAngle(ax, an * u); for (let w = 0; w <= 1.0; w += 0.05) { const c = [0, 1, 2].map(j => a.b[j] + (q.b[j] - a.b[j]) * u + dd.getComponent(j) * L * w), d = sub(c, aim), l = len(d); if (l < best) { best = l; bk = q.k; off = [-d[0], d[1], d[2]].map(x => Math.round(x * 100)); } if (u > 0.95 && l < seen) seen = l; } } }
        a = q; }
      r.aim[nm + (pitch === 0.2 ? '' : pitch < 0.2 ? '^' : 'v')] = `${Math.round(best * 100)}(${off})s${Math.round(seen * 100)}@${bk.toFixed(2)} h${MS(hit)}${rc ? ' REC' : ''}`;
      foe.hp = 0; foe = null; window.__pitch = 0.2;
    }
  }
  cpu.sort((a, b) => a - b); R.cpu = { med: cpu[cpu.length >> 1], p95: cpu[Math.floor(cpu.length * .95)] };
  return R;
}, FORMS);
writeFileSync(out, JSON.stringify(res));
for (const [k,v] of Object.entries(res)) { const {aim,...o}=v; console.log(k, JSON.stringify(o).replace(/"/g,'')); if (aim) console.log('    ', Object.entries(aim).map(([a,b])=>a+' '+b).join(' | ')); }
await browser.close();

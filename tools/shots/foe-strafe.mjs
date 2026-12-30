// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOE STRAFE FILM (testing only) — each kind of enemy strafing round a hero who stands still, its legs watched every frame:
//   slide  share of the frames a foot is down on which it skates (over 0.35 m/s) · cross  share of the frames the feet have
//          passed each other sideways · through  ...with the shins less than 0.12 m apart, so one leg goes into the other
//   sidesteps  share of the frames spent on the true sidestep, whose feet should never cross
//   jerk   ankles thrown one way and straight back, per thousand
//   npm run build && node tools/shots/foe-strafe.mjs [out-dir]     out-dir: a strip per kind, seen from the hero · ONLY=blaster,grunt · ROWS=2 of ten frames, 15 a second
import { mkdirSync, writeFileSync } from 'fs';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
const out = process.argv[2], errors = [], LIST = (process.env.ONLY || 'blaster,sniper,officer,grenadier,grunt,brute,phalanx,lancer,duelist,acolyte').split(',');
if (out) mkdirSync(out, { recursive: true });
const run = ({ type, film, ROWS }) => {
  const { G, player, enemies, gfx, camera } = GAME, V = player.group.position.constructor; let s = 1234; const real = Math.random; Math.random = () => (s = s * 48271 % 2147483647) / 2147483647;
  G.sandboxGod = true; G.diff = 'knight'; for (const e of enemies) e.dead = true; T.step(100); T.put(0, 0); G.yaw = 0;
  const gun = /blaster|sniper|officer|grenadier/.test(type), foes = [];
  for (const k of gun ? [0] : [-2, 0, 2]){ GAME.spawnEnemy(type, new V(k, 0, gun ? 9 : 6), { plain: true }); const e = enemies.at(-1); e.hp = e.maxHp = 1e6; foes.push({ e, a: [null, null], v: [null, null], k: [null, null] }); }
  T.until(() => foes.every(o => o.e.state !== 'spawn'), 400); T.step(60);
  const N = { n: 0, down: 0, slide: 0, cross: 0, through: 0, jerk: 0, sd: 0, sc: 0, sp: 0, fd: 0, fs: 0, why: {} }, W = 240, H = 260, cv = document.createElement('canvas'), cx = cv.getContext('2d'), COL = 10; let shots = 0, lead = null, runF = 0;
  if (film){ cv.width = W * COL; cv.height = H * ROWS; gfx.renderer.setSize(W, H, false); }
  const shot = (g, word) => __drawn(() => {
    const k = camera, keep = [k.position.clone(), k.quaternion.clone(), k.fov, k.aspect], hid = [];
    gfx.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isLine || o.isPoints) && o.visible){ let p = o; while (p && p !== g) p = p.parent; if (!p){ hid.push(o); o.visible = false; } } });
    const h = T.P(), dx = h.x - g.position.x, dz = h.z - g.position.z, d = Math.hypot(dx, dz) || 1, bg = gfx.scene.background, fog = gfx.scene.fog;
    k.position.set(g.position.x + dx / d * 4.2, 1.5, g.position.z + dz / d * 4.2); k.lookAt(g.position.x, 0.95 * g.scale.x, g.position.z); k.fov = 36; k.aspect = W / H; k.updateProjectionMatrix(); k.updateMatrixWorld();
    gfx.scene.fog = null; gfx.scene.background = null; gfx.renderer.setClearColor(0x59626c, 1); gfx.renderer.setRenderTarget(null); gfx.renderer.clear(); gfx.renderer.render(gfx.scene, k);
    const c = shots % COL, r = shots / COL | 0; cx.drawImage(gfx.renderer.domElement, c * W, r * H, W, H); cx.fillStyle = '#fff'; cx.font = '14px sans-serif'; cx.fillText(word, c * W + 6, r * H + 18); shots++;
    gfx.scene.background = bg; gfx.scene.fog = fog; for (const o of hid) o.visible = true; k.position.copy(keep[0]); k.quaternion.copy(keep[1]); k.fov = keep[2]; k.aspect = keep[3]; k.updateProjectionMatrix();
  });
  const K = [new V(), new V()], A = [new V(), new V()];
  for (let f = 0; f < 60 * 20; f++){
    T.put(0, 0); player.hp = 100; T.step(1);
    for (const o of foes){
      const e = o.e, g = e.group, u = g.userData; if (e.state !== 'chase' && e.state !== 'windup' && e.state !== 'recover'){ o.a = [null, null]; o.p = null; continue; }
      g.updateMatrixWorld(true); [u.footL, u.footR].forEach((b, i) => b.getWorldPosition(A[i])); [u.shinL, u.shinR].forEach((b, i) => b.getWorldPosition(K[i]));
      const y = g.rotation.y, p = g.position, was = o.p; o.p = p.clone(); if (!was) continue;
      const side = ((p.x - was.x) * Math.cos(y) - (p.z - was.z) * Math.sin(y)) * 60, fwd = ((p.x - was.x) * Math.sin(y) + (p.z - was.z) * Math.cos(y)) * 60;
      const strafing = Math.abs(side) > 0.5 && Math.abs(side) > Math.abs(fwd);
      A.forEach((a, i) => { const q = o.a[i]; if (q && !strafing && fwd > 0.5){ const h = Math.hypot(a.x - q.x, a.z - q.z) * 60; if (e.legs.locks[i] && e.legs.locks[i] === o.k[i]){ N.fd++; if (h > 0.35) N.fs++; } }
        if (q && strafing){ const v = a.clone().sub(q).multiplyScalar(60), v0 = o.v[i], h = Math.hypot(v.x, v.z);
        if (e.legs.locks[i] && e.legs.locks[i] === o.k[i] || i in o.k && a.y < p.y + 0.105 * g.scale.x && q.y < p.y + 0.105 * g.scale.x){ N.down++; if (h > 0.35){ N.slide++; const w = e.legs.w > 0.98 ? 'run' : 'mix', c = e.legs.carry[i].off.length() > 0.02 ? 'carry' : 'reach'; N.why[w + ' ' + c] = (N.why[w + ' ' + c] || 0) + 1; } } if (v0 && v0.dot(v) < 0 && Math.min(v.length(), v0.length()) > 2) N.jerk++; o.v[i] = v; } else o.v[i] = null; o.a[i] = a.clone(); o.k[i] = e.legs.locks[i]; });
      if (!strafing) continue;
      N.n++; N.sp += Math.abs(side); const lx = q => (q.x - p.x) * Math.cos(y) - (q.z - p.z) * Math.sin(y), n0 = Math.sign(lx(u.thighL.getWorldPosition(new V())) - lx(u.thighR.getWorldPosition(new V())));
      if ((lx(A[0]) - lx(A[1])) * n0 < 0){ N.cross++; if (e.legs.sh > 0.8) N.sc++; } if (e.legs.sh > 0.8) N.sd++;
      let near = 9; for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) near = Math.min(near, K[0].clone().lerp(A[0], a / 6).distanceTo(K[1].clone().lerp(A[1], b / 6))); if (near < 0.12 * g.scale.x) N.through++;
      if (film && shots < COL * ROWS && (!lead || lead === o)){ lead = o; if (runF++ % 4 === 0) shot(g, `${e.legs.sh > 0.8 ? 'sidestep' : e.state} ${Math.abs(side).toFixed(1)} m/s`); }
    }
  }
  Math.random = real; const pc = (a, b) => (a / Math.max(1, b) * 100).toFixed(0) + '%';
  return { row: `${type.padEnd(10)} ${(N.sp / Math.max(1, N.n)).toFixed(1)} m/s  slide ${pc(N.slide, N.down)} (straight ahead ${pc(N.fs, N.fd)})  cross ${pc(N.cross, N.n)}  through ${pc(N.through, N.n)}  sidesteps ${pc(N.sd, N.n)} (crossing in ${pc(N.sc, N.sd)})  jerk ${(N.jerk / Math.max(1, N.n) * 500)  .toFixed(1)}${window.WHY ? '  ' + JSON.stringify(N.why) : ''}`, pic: film ? cv.toDataURL('image/jpeg', 0.85) : null };
};
const browser = await launchSimBrowser();
await Promise.all([0, 1].map(async () => { const page = await steppedPage(browser, 'jedi', errors); await page.evaluate(w => { window.WHY = w; }, !!process.env.WHY); for (let type; (type = LIST.shift());){ const r = await page.evaluate(run, { type, film: !!out, ROWS: +(process.env.ROWS || 2) }); console.log(r.row); if (r.pic) writeFileSync(`${out}/${type}.jpg`, Buffer.from(r.pic.split(',')[1], 'base64')); } }));
await browser.close(); if (errors.length) console.log(errors.slice(0, 3).join('\n'));

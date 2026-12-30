// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOE ARMS (testing only) — does an enemy's own arm go through its body as it swings? Every foe makes each of its cuts, and on
// a few frames a second, from the first of the wind-up until its weapon is back in its guard, each arm's bones, from half way down the
// upper arm to the wrist, are measured against everything else it wears (arms-deep.mjs): how deep (cm) the weapon arm and the other one go while it draws back, strikes and comes home.
//   npm run build && node tools/shots/foe-arms.mjs [out-dir]    (out-dir: a sheet per cut, PART=home the way back alone · ONLY=acolyte:niman · CUTS=flatL,diagL · TIMES=5 each cut that often · MOST=cm only list what is deeper)
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { installDeep } from './arms-deep.mjs';

const out = process.argv[2], errors = [], MOST = +(process.env.MOST || 0);
const FORMS = ['shiicho', 'makashi', 'soresu', 'ataru', 'djemso', 'shien', 'niman', 'juyo', 'vaapad', 'jarkai'];
const LIST = process.env.ONLY ? process.env.ONLY.split(',') : [...FORMS.map(f => 'acolyte:' + f), 'grunt', 'brute:sword', 'brute:maul', 'duelist', 'boss:vexis', 'boss:kharel', 'boss:magistrate', 'named:THE_IRON_WARDEN'];
if (out) mkdirSync(out, { recursive: true });

const run = ({ id, film, only, times }) => {
  const { G, player: P, gfx, camera, duel } = GAME, [type, how] = id.split(':'), V = P.group.position.constructor, D = 2.5;
  G.sandboxGod = true; G.diff = 'knight';
  for (const o of [...GAME.enemies]) o.dead = true; T.step(100); T.put(0, 0); G.yaw = 0;
  if (type === 'acolyte'){ G.sbFoeForm = how; G.sbFoeRank = 'knight'; }
  if (type === 'boss'){ GAME.spawnFinale(how, { x: 0, z: D }, {}); GAME.enemies.at(-1).fin.sigT = 1e9; }
  else if (type === 'named') GAME.spawnEnemy('duelist', new V(0, 0, D), { dress: { ...GAME.NAMED_LOOKS[how.replace(/_/g, ' ')] }, plain: true });
  else GAME.spawnEnemy(type, new V(0, 0, D), type === 'brute' ? { arm: how, plain: true } : { plain: true });
  const e = GAME.enemies.at(-1), g = e.group, u = g.userData; e.hp = e.maxHp = 1e6; T.until(() => e.state !== 'spawn', 400);
  const own = e.dp && e.dp.moves ? [...GAME.FOE_STRINGS[e.dp.moves].cuts, GAME.FOE_STRINGS[e.dp.moves].fin, 'flatL', 'diagL', 'riseL', 'flatR', 'diagR', 'riseR'] : ['plain'];
  const cuts = [...new Set(own.filter(Boolean))].filter(c => !only || only.includes(c)).flatMap(c => Array(times).fill(c)), rows = [], sheets = {}, W = 300, H = 300;
  const still = () => { P.lastHurt = G.gt; T.put(0, 0); G.yaw = 0; };
  const arm = (sh, el) => sh && el ? { sh, el, fore: 0.38 } : null;
  const arms = [arm(u.weaponArm, u['fore:weaponArm']), arm(u.offArm, u.elbowOff)].filter(Boolean);
  if (arms.length < 1) return { rows: [{ cut: 'no arm to measure' }], sheets };
  for (const cut of cuts){
    const cv = document.createElement('canvas'), cx = cv.getContext('2d'), COL = 8; let col = 0;
    if (film){ cv.width = W * COL; cv.height = H * 2; gfx.renderer.setSize(W, H, false); }
    const shot = word => { if (!film || col >= COL) return; const n = col++; __drawn(() => {
      const k = camera, keep = [k.position.clone(), k.quaternion.clone(), k.fov, k.aspect], hid = [], s = g.scale.x, f = g.rotation.y;
      gfx.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isLine || o.isPoints) && o.visible){ let p = o; while (p && p !== g) p = p.parent; if (!p){ hid.push(o); o.visible = false; } } });
      const bg = gfx.scene.background, fog = gfx.scene.fog; gfx.scene.fog = null; gfx.scene.background = null; gfx.renderer.setClearColor(0x7a848e, 1); gfx.renderer.setRenderTarget(null);
      [[-0.5, 1.9, 4.2], [0.2, 5.2, 2.2]].forEach(([a, y, d], r) => {   // (from in front on its free side, and from above)
        k.position.set(g.position.x + Math.sin(f + a) * d * s, y * s, g.position.z + Math.cos(f + a) * d * s); k.lookAt(g.position.x, 1.55 * s, g.position.z); k.fov = 25; k.aspect = 1; k.updateProjectionMatrix(); k.updateMatrixWorld();
        gfx.renderer.clear(); gfx.renderer.render(gfx.scene, k); cx.drawImage(gfx.renderer.domElement, n * W, r * H, W, H);
      });
      cx.fillStyle = '#fff'; cx.font = '16px sans-serif'; cx.fillText(word, n * W + 6, 20);
      gfx.scene.background = bg; gfx.scene.fog = fog; for (const o of hid) o.visible = true;
      k.position.copy(keep[0]); k.quaternion.copy(keep[1]); k.fov = keep[2]; k.aspect = keep[3]; k.updateProjectionMatrix();
    }); };
    e.aiHold = false; e.plan = null; e.state = 'recover'; e.st = 9; e.dodgeT = e.skipT = 0; e.counterQueued = false;
    T.step(45, () => { still(); g.position.x = 0; g.position.z = D; g.rotation.y = Math.PI; e.st = 9; });
    const deep = () => window.__deep(g, arms, [u.saber, u.offSaber, u.wrist, u.shield]) && window.__bones, guard = deep();
    const c = duel.FOE_CUTS[cut] || null, a = u.weaponArm, fin = !!(c && c.fin), t = e.t, wu = t.windup * (fin ? 0.8 * c.wind : 1);
    e.state = 'windup'; e.wu = e.wuBase = e.st = wu; e.struck = false; e.troop = null;
    if (c) e.plan = { side: c.line, cut, c, feint: false, hold: 0, chain: 0, thrust: cut === 'thrust', n: 1, w0: [a.rotation.x, a.rotation.z, a.rotation.y], hitK: c.hitK || 0.5, swingMul: c.swing || 1, dmg: 1, fin };
    const R = { cut, guard, back: [0, 0], strike: [0, 0], home: [0, 0] }, seen = {}; let after = 0, n = 0; const J = arms.map(() => [[new V(), 0, 0], [new V(), 0, 0]]); R.jerk = arms.map(() => 0);
    T.step(260, () => {
      still(); n++; e.hp = e.maxHp; if (e.fin) e.fin.sigT = 1e9; e.gearCd = 99; e.lungeCd = 99; if (e.plan) e.plan.chain = 0;
      const ph = e.state === 'windup' ? 'back' : e.state === 'strike' ? 'strike' : n > 10 ? 'home' : null; if (!ph) return;
      arms.forEach((a, i) => { const E = new V(0, -0.41, 0).applyQuaternion(a.sh.quaternion), H = new V(0, -0.38, 0).applyQuaternion(a.el.quaternion).applyQuaternion(a.sh.quaternion).add(E);
        [E, H].forEach((p, j) => { const m = J[i][j], d = p.distanceTo(m[0]) * 100; if (n > 3) R.jerk[i] = Math.max(R.jerk[i], d - Math.max(m[1], m[2]) * 1.5); m[2] = m[1]; m[1] = d; m[0].copy(p); }); });
      if (ph === 'home'){ after++; if (e.state === 'recover') e.st = Math.max(e.st, 0.5); }
      const L = e.cutLay, at = ph === 'back' ? (1 - e.st / e.wu) : ph === 'strike' ? 1 + (L ? L.x : 0.5) : 2 + after / 30;
      if (n % (ph === 'strike' ? 2 : 4) === 0) deep().forEach((d, i) => { if (d > R[ph][i]){ R[ph][i] = d; if (!i) R[ph + 'At'] = at; } });
      for (const m of (film === 'home' ? [1.8, 2.1, 2.2, 2.3, 2.4, 2.5, 2.7, 2.85] : [0.12, 0.3, 0.95, 1.2, 1.5, 1.8, 2.15, 2.4])) if (at >= m && !seen[m]){ seen[m] = 1; shot(id + ' ' + cut + ' ' + at.toFixed(2)); break; }
      return after > 26;
    });
    rows.push(R); if (film) sheets[cut] = cv.toDataURL('image/jpeg', 0.88);
  }
  e.dead = true; return { rows, sheets };
};
const browser = await launchSimBrowser(), all = {}, N = Math.min(3, LIST.length);
await Promise.all([...Array(N)].map(async (_, k) => {
  let page = null;
  for (let i = k; i < LIST.length; i += N){
    page = await steppedPage(browser, 'jedi', errors); await page.evaluate(installDeep);
    const id = LIST[i], r = await page.evaluate(run, { id, film: out ? process.env.PART || 'all' : '', only: process.env.CUTS ? process.env.CUTS.split(',') : null, times: +(process.env.TIMES || 1) }).catch(x => ({ rows: [], sheets: {}, err: x.message.split('\n')[0] }));
    all[id] = r.rows; if (r.err) console.log(id + ' ' + r.err);
    if (out) for (const [cut, img] of Object.entries(r.sheets)) writeFileSync(path.join(out, `${id.replace(':', '-').toLowerCase()}-${cut}.jpg`), Buffer.from(img.split(',')[1], 'base64'));
    await page.close();   // (a page grows past 1.5 GB)
  }
}));
await browser.close();
console.log('cm into its own body, weapon arm / other arm (how far through, 0..1 drawing back, 1..2 the stroke, 2.. coming home) · jerk: the furthest an elbow or a hand goes in one frame over how fast it was going already, cm');
const two = x => x.map(v => v.toFixed(1).padStart(4)).join('/');
for (const id of LIST) for (const r of all[id] || []){ if (!r.back){ console.log(id + ' ' + r.cut); continue; } if (Math.max(r.back[0], r.strike[0], r.home[0]) < MOST) continue;
  console.log(id.padEnd(22) + r.cut.padEnd(9) + ['guard', 'back', 'strike', 'home'].map(k => k + ' ' + two(r[k]) + (r[k + 'At'] != null ? ` @${r[k + 'At'].toFixed(2)}` : '').padEnd(7)).join('  ') + '  jerk ' + r.jerk.map(x => x.toFixed(0).padStart(3)).join('/')); }
for (const e of errors.slice(0, 5)) console.log('page error: ' + e);

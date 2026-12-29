// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BLOCK DIRECTIONS (testing only) — holds every form's block, in every grip, against a cut from each of the nine directions
// (data/blocks.js) on the real body, and measures where the blade really ends up once the arms and wrists have had their
// say: it must stand across the cut, in front of the body, on the side the cut comes from. Films them as one sheet a form
// (seen from ahead, so the hero's right is on the left of the picture).
// Each number pair is the angle between cut and blade, and how far out it is met (m); ² both hands are on the hilt.
//   npm run build && node tools/shots/block-dirs.mjs [out-dir]     (ONLY=soresu,jarkai:mixed · BACK=1 seen from behind · no out-dir: only measures)
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const out = process.argv[2], errors = [];
const ALL = ['shiicho', 'makashi', 'soresu', 'ataru', 'niman', 'niman:reverse', 'djemso', 'shien', 'juyo', 'vaapad', 'staff',
  'jarkai', 'jarkai:mixed', 'jarkai:reverse', 'jarkai:full', 'jarkai:full-mixed', 'jarkai:full-reverse'];
const LIST = process.env.ONLY ? process.env.ONLY.split(',') : ALL;
if (out) mkdirSync(out, { recursive: true });
const run = ({ id, film, back }) => {
  const { G, player: P, gfx, camera } = GAME, [form, how = ''] = id.split(':'), V = P.group.position.constructor, rev = o => !!o && o.userData.gripTo === 0;
  GAME.setLoadout([form, null, null]); GAME.switchStance(form, true); G.stanceCd = 0; G.sandboxGod = true; G.yaw = 0; T.put(0, 0); T.step(40);
  if (P.unlit){ T.key('5'); T.step(60); }
  // (G turns the grip over: until both hands hold what this row asks for)
  const main = /reverse/.test(how) || form === 'shien', off = /reverse|mixed/.test(how);
  for (let i = 0; i < 4 && !(rev(P.saberBladeRoot) === main && (form !== 'jarkai' || rev(P.offSaber.root) === off)); i++){ T.key('g'); T.step(60); }
  T.need(rev(P.saberBladeRoot) === main && (form !== 'jarkai' || rev(P.offSaber.root) === off), id + ': the grip did not turn over');
  const chest = P.rig.chest.getWorldPosition(new V()).y - T.P().y, DIRS = GAME.BLOCK_DIRS, ANG = GAME.BLOCK_ANG, rows = {}, a = new V(), b = new V(), cv = document.createElement('canvas'), cx = cv.getContext('2d'), W = 230, H = 280;
  if (film){ cv.width = W * DIRS.length; cv.height = H; gfx.renderer.setSize(W * 2, H * 2, false); }
  // hero space, as you see it from behind him: + right, + up from the chest, + ahead
  const at = (p) => [-(p.x - T.P().x), p.y - T.P().y - chest, p.z - T.P().z];
  const blades = () => { const S = [], D = GAME.duel; for (const f of [D.bladeSegment, D.farBladeSegment, D.offBladeSegment]) if (f(a, b)) S.push([at(a), at(b)]); if (form === 'staff' && S.length > 1) S.push([S[0][0], S[1][0]]); return S; };
  DIRS.forEach((dir, n) => {
    P.deflectAnim = null; T.step(25);
    P.deflectAnim = { t: 0, dur: 99, pose: null, side: 0, h: 0, lock: true, dir };   // (lock: held where it is, with nothing fitted to it)
    T.step(40, () => { P.lastHurt = G.gt; T.put(0, 0); G.yaw = 0; });
    const S = blades(); let best = null;
    /* the cut's way in, from outside to the part of the body it is after: does a blade cross it, how squarely, how far out */
    const from = dir === 'T' ? null : ANG[dir] * Math.PI / 180, ux = from == null ? 0 : Math.cos(from), uy = from == null ? 0 : Math.sin(from), ty = uy > 0.1 ? 0.15 : uy < -0.1 ? -0.1 : 0.05;
    S.forEach(([p, q], k) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
      let r;
      if (dir === 'T'){ let m = 9, z = 0; for (let i = 0; i <= 40; i++){ const t = i / 40, d = Math.hypot(p[0] + dx * t, p[1] + dy * t - 0.05); if (d < m){ m = d; z = p[2] + (q[2] - p[2]) * t; } } r = { ok: m < 0.2 && z > 0.15, sq: 90, out: +m.toFixed(2), z }; }
      else {
        const det = dx * uy - dy * ux; if (Math.abs(det) < 1e-4) return;
        const s = (-(p[0]) * uy + (p[1] - ty) * ux) / det, o = (p[0] + dx * s) * ux + (p[1] + dy * s - ty) * uy, z = p[2] + (q[2] - p[2]) * s;
        const sq = Math.asin(Math.min(1, Math.abs(det) / L)) * 180 / Math.PI;
        r = { ok: s > -0.12 && s < 1 && o > 0.05 && sq > 35 && z > 0.1, sq: Math.round(sq), out: +o.toFixed(2), z };
      }
      r.z = +r.z.toFixed(2); r.k = k; if (!best || (r.ok && !best.ok) || (r.ok === best.ok && r.sq > best.sq)) best = r;
    });
    rows[dir] = best || { ok: false };
    // (both fists on the hilt, or the off one free: how far apart they are)
    rows[dir].two = P.rig.armL.wr.getWorldPosition(a).distanceTo(P.rig.armR.wr.getWorldPosition(b)) < (form === 'staff' ? 0.5 : 0.33) ? 2 : 1;
    if (film) __drawn(() => {
      const c = camera, y = T.P().y + 1.05, s = back ? -1 : 1, keep = [c.position.clone(), c.quaternion.clone(), c.fov, c.aspect], hid = [];
      for (const o of gfx.scene.children){ let has = false; o.traverse(x => { if (x === P.group || x.isLight) has = true; }); if (!has && o.visible){ hid.push(o); o.visible = false; } }
      c.position.set(back ? -0.9 : 0.5, y + 0.35, s * 6.2); c.lookAt(0, y + 0.1, 0); c.fov = 28; c.aspect = W / H; c.updateProjectionMatrix(); c.updateMatrixWorld();
      const bg = gfx.scene.background, fog = gfx.scene.fog; gfx.scene.fog = null; gfx.scene.background = null; gfx.renderer.setClearColor(0x3a4048, 1); gfx.renderer.setRenderTarget(null); gfx.renderer.clear(); gfx.renderer.render(gfx.scene, c);
      cx.drawImage(gfx.renderer.domElement, n * W, 0, W, H); cx.fillStyle = rows[dir].ok ? '#fff' : '#f66'; cx.font = '15px sans-serif'; cx.fillText((n ? '' : id + '  ') + dir, n * W + 6, 18);
      gfx.scene.background = bg; gfx.scene.fog = fog; for (const o of hid) o.visible = true;
      c.position.copy(keep[0]); c.quaternion.copy(keep[1]); c.fov = keep[2]; c.aspect = keep[3]; c.updateProjectionMatrix();
    });
  });
  P.deflectAnim = null;
  return { rows, chest, img: film ? cv.toDataURL('image/jpeg', 0.85) : null };
};
const browser = await launchSimBrowser(); let bad = 0, total = 0;
// (a page a share, four at most: loading the game is most of the run. The full-length second saber is picked before it loads)
const full = LIST.filter(x => /full/.test(x)), rest = LIST.filter(x => !/full/.test(x)), third = Math.ceil(rest.length / 3);
const look = (p) => p.addInitScript(() => { try { localStorage.setItem('sw_look', JSON.stringify({ jedi: { offhand: 'full' } })); } catch(e){ /* no storage */ } });
await Promise.all([full, rest.slice(0, third), rest.slice(third, third * 2), rest.slice(third * 2)].filter(x => x.length).map(async (list) => {
  const page = await steppedPage(browser, 'jedi', errors, list === full ? look : undefined);
  for (const id of list){
    const r = await page.evaluate(run, { id, film: !!out, back: !!process.env.BACK });
    const miss = Object.entries(r.rows).filter(([, x]) => !x.ok); bad += miss.length; total += Object.keys(r.rows).length;
    console.log((miss.length ? 'GAP  ' : 'ok   ') + id.padEnd(20) + Object.entries(r.rows).map(([d, x]) => d + (x.ok ? '' : '!') + ' ' + x.sq + '°/' + x.out + (x.two === 2 ? '²' : '')).join('  '));
    if (process.env.CHEST) console.log(id, r.chest);
    if (out) writeFileSync(path.join(out, id.replace(':', '-') + '.jpg'), Buffer.from(r.img.split(',')[1], 'base64'));
  }
  await page.close();
}));
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e);
console.log('\nBLOCK DIRECTIONS: ' + (total - bad) + ' of ' + total + ' covered' + (bad || errors.length ? ' FAILED' : ' PASSED'));
process.exit(bad || errors.length ? 1 : 0);

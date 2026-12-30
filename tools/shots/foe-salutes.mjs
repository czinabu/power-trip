// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOES' SALUTES (testing only): films a duellist lighting its blade its form's way (enemies/salute.js), in the entrance scene of a duel
// or answering yours in a fight, on a clock stepped by hand, and says how smoothly the blade went and how near it came to the
// floor, its legs and its head.
//   npm run build && node tools/shots/foe-salutes.mjs <out-dir> [forms] [variants]
//   PLAY=1 answering in a fight · EVERY=<n> frames between a strip's pictures · FRAMES=1 every frame as a jpg (for a gif)
//   SCENE=1 through the scene's own lens · TURNS=1 the numbers frame by frame · FOE='THE WARDEN' this duellist's body · BOSS=vexis his arrival (in his own form: name it)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { foeGaps } from '../foe-gaps.mjs';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
const E = process.env, out = process.argv[2] || 'foe-salutes', errors = [];
mkdirSync(out, { recursive: true });
const browser = await launchSimBrowser(), page = await steppedPage(browser, 'jedi', errors);
await page.evaluate(foeGaps);
await page.evaluate(() => {
  const { G, player: P, camera, gfx } = GAME, V = P.group.position.constructor;
  window.__film = ({ form, v, play, every, frames, scene, foe, full, boss }) => {
    G.sandboxGod = true; for (const o of GAME.enemies) o.dead = true; T.step(90); T.put(0, 0); G.yaw = 0;
    GAME.foeSaluteRules.whose.film = v; if (foe) GAME.foeSaluteRules.whose[foe] = v;
    const W = 300, H = 330, cv = document.createElement('canvas'), cx = cv.getContext('2d'), one = document.createElement('canvas'), ox = one.getContext('2d'), imgs = [], S = gfx.scene;
    if (scene){ gfx.renderer.setPixelRatio(2); gfx.composer.setPixelRatio(2); gfx.renderer.setSize(720, 405, false); gfx.composer.setSize(720, 405); one.width = 720; one.height = 405; } else { gfx.renderer.setSize(W, H, false); one.width = W * 2; one.height = H; }
    let g = null, e = null, n = 0, on = () => false; const N = 110, cols = Math.ceil(N / every / 2); cv.width = W * 0.6 * cols; cv.height = H * 0.6 * 4;
    const view = (front) => { const k = camera, keep = [k.position.clone(), k.quaternion.clone(), k.fov, k.aspect], hid = [], bg = S.background, fog = S.fog, f = g.rotation.y, s = g.scale.x;
      for (const o of S.children){ let has = false; o.traverse(x => { if (x === g || x.isLight) has = true; }); if (o.renderOrder === 2 && !o.frustumCulled && o.material && o.material.vertexColors) has = true; if (!has && o.visible){ hid.push(o); o.visible = false; } }
      const x = front ? 1.3 : -0.7, z = front ? 4.8 : -4.8, c = Math.cos(f), q = Math.sin(f);
      k.position.set(g.position.x + x * c + z * q, g.position.y + 1.6, g.position.z - x * q + z * c); k.lookAt(g.position.x, g.position.y + 1.2 * s, g.position.z); k.fov = 38; k.aspect = W / H; k.updateProjectionMatrix(); k.updateMatrixWorld();
      S.fog = null; S.background = new P.blade.light.color.constructor(0x2a3038); gfx.renderer.setRenderTarget(null); gfx.renderer.clear(); gfx.renderer.render(S, k);
      for (const o of hid) o.visible = true; S.background = bg; S.fog = fog; k.position.copy(keep[0]); k.quaternion.copy(keep[1]); k.fov = keep[2]; k.aspect = keep[3]; k.updateProjectionMatrix(); };
    const turn = [], low = [], leg = [], head = [], hand = []; let was = null, lit = -1, over = -1;
    const see = () => {
      g.updateMatrixWorld(true); const b = __foeBlade(g), G3 = __foeGaps(g);
      const c = (g.userData.offHome || g.userData.offArm.parent), a = g.userData.saber.getWorldPosition(new V()); c.worldToLocal(a);
      if (G3[0] < 8 && lit < 0) lit = n; low.push(G3[0] * 100); leg.push(G3[1] * 100); head.push(G3[2] * 100);
      if (was){ turn.push(b.angleTo(was.b) * 57.3); hand.push(a.distanceTo(was.a) * 100); } was = { a, b };
      __drawn(() => { if (scene){ gfx.composer.render(); ox.drawImage(gfx.renderer.domElement, 0, 0, 720, 405); if (frames) imgs.push(one.toDataURL('image/jpeg', 0.92)); return; }
        for (const f of [1, 0]){ if (!frames && n % every) break; view(f); if (n % every === 0){ const c = n / every, x = (c % cols) * W * 0.6, y = (c < cols ? 0 : H * 1.2) + (f ? 0 : H * 0.6); cx.drawImage(gfx.renderer.domElement, x, y, W * 0.6, H * 0.6); if (f){ cx.fillStyle = '#fff'; cx.font = '12px monospace'; cx.fillText(n + '', x + 4, y + 12); } } if (frames) ox.drawImage(gfx.renderer.domElement, f ? 0 : W, 0, W, H); }
        if (frames) imgs.push(one.toDataURL('image/jpeg', 0.92)); });
      n++;
    };
    const step = () => { G.paused = false; P.hp = 100; __frame(); };
    if (play){
      G.sbFoeForm = form; G.sbFoeRank = 'knight'; GAME.spawnEnemy('acolyte', new V(0, 0, 9), { plain: true }); e = GAME.enemies.at(-1); e.hp = e.maxHp = 1e6; e.callName = 'film'; g = e.group; T.until(() => e.state === 'chase', 300);
      e.aiHold = true; e.home = new V(0, 0, 9); g.position.set(0, g.position.y, 9); T.step(80, () => { T.put(0, 0); G.yaw = 0; }); e.aiHold = false; GAME.answerSalute(P.group.position);
      if (!e.salute) return { said: 'no answer: ' + [e.state, e.dp && e.dp.lock, e.ff] };
      for (let i = 0; i < N; i++){ step(); T.put(0, 0); if (!e.salute && over < 0) over = n; see(); }
    } else {
      if (boss){ GAME.foeSaluteRules.whose.boss = v; GAME.spawnFinale(boss, { x: 0, z: 9 }, {}); }
      const ok = boss ? GAME.cutscene.playBossIntro() : GAME.cutscene.playDuelIntro({ mid: 'film' + Math.random(), foe: 'acolyte', form, name: foe || 'film', kicker: 'DUEL', scale: 1.05, at: [0, 7], tint: 0x8a2a30, line: 'On your feet.' });
      if (!ok) return { said: 'no scene' };
      const key = () => String(JSON.stringify(GAME.cutscene.shotInfo()));
      for (let i = 0; i < 3000 && !GAME.duelActor(); i++){ step(); if (!G.cutscene) return { said: 'the scene ended before the draw' }; }
      g = GAME.duelActor().g; const D = GAME.duelActor();
      for (let i = 0; i < N + 10 && G.cutscene; i++){ see(); step(); const A = GAME.duelActor(); if (A && A.own && !A.on && over < 0) over = n; }
      GAME.cutscene.skipScene(); T.step(5);
    }
    if (e) e.dead = true;
    const jolt = turn.map((t, i) => i ? Math.abs(t - turn[i - 1]) : 0), j = Math.max(...jolt), least = a => `${Math.min(...a).toFixed(0)}@${a.indexOf(Math.min(...a))}`;
    return { strip: scene ? null : cv.toDataURL('image/jpeg', 0.88), imgs, said: `lit ${lit}, over ${over} of ${n} · blade most ${Math.max(...turn).toFixed(0)}° a frame@${turn.indexOf(Math.max(...turn)) + 1}, jolt ${j.toFixed(0)}@${jolt.indexOf(j) + 1} · hand most ${Math.max(...hand).toFixed(0)} cm@${hand.indexOf(Math.max(...hand)) + 1} · off the floor ${least(low)}, its legs ${least(leg)}, its head ${least(head)} cm`, sum: turn.reduce((a, b) => a + b, 0).toFixed(0), turns: turn.map(t => t.toFixed(0)).join(' ') + (!full ? '' : '\n  floor ' + low.map(t => t.toFixed(0)).join(' ') + '\n  legs ' + leg.map(t => t.toFixed(0)).join(' ') + '\n  head ' + head.map(t => t.toFixed(0)).join(' ')) };
  };
});
const all = await page.evaluate(() => Object.fromEntries(Object.entries(GAME.salutes).map(([k, v]) => [k, v.length])));
for (const form of (process.argv[3] || Object.keys(all).join(',')).split(',')) for (let v = 0; v < all[form]; v++){
  if (process.argv[4] && !process.argv[4].split(',').includes(String(v))) continue;
  const r = await page.evaluate(o => __film(o), { form, v, play: !!E.PLAY, every: +(E.EVERY || 5), frames: !!E.FRAMES, scene: !!E.SCENE, foe: E.FOE || '', boss: E.BOSS || '', full: E.TURNS === '2' }), name = form + '-' + v + (E.PLAY ? '-play' : '');
  const jpg = (file, s) => writeFileSync(file, Buffer.from(s.split(',')[1], 'base64'));
  if (r.strip) jpg(path.join(out, name + '.jpg'), r.strip);
  if (r.imgs && r.imgs.length){ const d = path.join(out, name); mkdirSync(d, { recursive: true }); r.imgs.forEach((s, i) => jpg(path.join(d, String(i).padStart(3, '0') + '.jpg'), s)); }
  console.log(name + ': ' + r.said + `, turns ${r.sum}°` + (E.TURNS ? '\n  ' + r.turns : ''));
}
if (errors.length) console.log('errors', errors.slice(0, 4));
await browser.close();

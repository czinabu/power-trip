// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TWO BLADES ON GUARD, filmed frame by frame and measured (testing only): the staff's guard behind you and Jar'Kai's split guard.
//   npm run build && node tools/shots/two-blades.mjs <out> [scenes]   scenes: backR,backL,backLow,splitR,splitL (+g, +gg: G pressed that often)
//   VIEW=34 (degrees round from his front, + his right)  HIGH=1.7  FOV=34  EVERY=2 (a picture every so many frames)  FULL=1 (full-length second saber)
// Writes <out>/<scene>/NNN.jpg, and prints how far the hands and elbows go in one frame at the most, and how near the blades come as a blow lands.
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { mkdirSync, writeFileSync, rmSync } from 'fs';
import path from 'path';
const out = process.argv[2], LIST = (process.argv[3] || 'backR,backL,splitR,splitL').split(','), EVERY = +(process.env.EVERY || 2), E = process.env, errors = [];
const cam = { view: +(E.VIEW ?? 34), high: +(E.HIGH ?? 1.7), fov: +(E.FOV ?? 34) };
const browser = await launchSimBrowser();
process.on('exit', c => { if (c) for (const e of [...new Set(errors)].slice(0, 5)) console.log('page error: ' + e.slice(0, 700)); });
const page = await steppedPage(browser, 'jedi', errors, p => p.addInitScript(full => { if (full) localStorage.setItem('sw_look', JSON.stringify({ jedi: { offhand: 'full' } })); }, !!E.FULL));
await page.setViewportSize({ width: 560, height: 480 });
await page.evaluate(() => {
  const { G, player: P, duel } = GAME, V = P.group.position.constructor, B = [0, 0, 0, 0, 0].map(() => new V());
  G.sandboxGod = true; G.diff = 'knight';
  T.mouse = (b, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
  T.gap = e => { let m = 9; if (!duel.foeBlade(e, B[0], B[1])) return m; const d = B[1].clone().sub(B[0]); for (const f of [duel.bladeSegment, duel.farBladeSegment, duel.offBladeSegment]) if (f(B[2], B[3])) for (let i = 0; i <= 20; i++){ B[4].lerpVectors(B[2], B[3], i / 20); const t = Math.max(0, Math.min(1, B[4].clone().sub(B[0]).dot(d) / d.lengthSq())); m = Math.min(m, B[4].distanceTo(d.clone().multiplyScalar(t).add(B[0]))); } return m; };
  T.foeAt = (type, deg, dist, form) => { if (form){ G.sbFoeForm = form; G.sbFoeRank = 'adept'; } const a = deg * Math.PI / 180; GAME.spawnEnemy(type, T.P().clone().set(-Math.sin(a) * dist, 0, Math.cos(a) * dist), {}); const e = GAME.enemies.at(-1); e.hp = e.maxHp = 1e6; T.until(() => e.state !== 'spawn', 400); e.at = [e.group.position.x, e.group.position.z]; return e; };
  // joints in the world, for the one-frame jumps
  T.joints = () => { const R = P.rig, o = {}; for (const [n, j] of [['handR', R.armR.wr], ['handL', R.armL.wr], ['elbowR', R.armR.el], ['elbowL', R.armL.el], ['head', R.head]]){ j.updateWorldMatrix(true, false); o[n] = new V().setFromMatrixPosition(j.matrixWorld).sub(P.group.position); } return o; };
  T.shoot = c => __drawn(() => { const p = P.group.position, a = P.faceYaw - c.view * Math.PI / 180, C = GAME.camera; C.position.set(p.x + Math.sin(a) * 6.4, p.y + c.high, p.z + Math.cos(a) * 6.4); C.lookAt(p.x, p.y + 1.15, p.z); C.fov = c.fov; C.aspect = innerWidth / innerHeight; C.updateProjectionMatrix(); C.updateMatrixWorld(); GAME.gfx.composer.render(); return GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.88); });
});
for (const scene of LIST){
  const dir = path.join(out, scene.replace(/[+:]/g, '-')); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  await page.evaluate(scene => {
    const { G, player: P } = GAME, back = scene.startsWith('back'), form = back ? 'staff' : 'jarkai', side = scene.split(':')[0].includes('R') ? 1 : -1;
    T.mouse(2, false); for (const o of [...GAME.enemies]){ o.dead = true; o.group.visible = false; o.group.position.y = -50; } T.step(60); T.put(0, 0); G.yaw = 0;
    GAME.setLoadout([form, 'shiicho', null]); G.stanceCd = 0; GAME.switchStance(form, true); T.step(30); if (P.unlit){ T.key('5'); T.step(60); }
    for (const g of scene.split(':')[0].split('+').slice(1)) for (const _ of g){ T.key('g', 'KeyG'); T.step(40); }
    const foes = T.foes = back ? [T.foeAt(scene.includes('Low') ? 'acolyte' : 'grunt', 180 - side * (scene.includes('Low') ? 20 : 42), 2, scene.includes('Low') ? 'makashi' : null)] : [T.foeAt('grunt', 0, 2.1), T.foeAt('grunt', side * +(new URLSearchParams(location.hash.slice(1)).get('deg') || 80), 2.1)];
    T.striker = foes.at(-1); for (const f of foes) if (f !== T.striker){ f.aiHold = true; f.home = f.group.position.clone(); }
    P.hp = P.stam = 100; T.mouse(2, !scene.includes('plain')); T.step(45);
    T.rec = { jump: {}, hits: 0, gap: [], was: [], n: 0, cutAt: -99, trace: [] };
    // (`:cut`, one of data/duel.js FOE_CUTS: the blow they come with)
    const cut = scene.split(':')[1], C = cut && GAME.duel.FOE_CUTS[cut];
    T.tick = () => {
      const pl = T.striker.plan; if (C && pl && T.striker.state === 'windup') Object.assign(pl, { cut, c: C, side: C.line, hitK: C.hitK || 0.5, swingMul: C.swing || 1, fin: !!C.fin, feint: false });
      const r = T.rec; r.n++; P.stam = Math.max(P.stam, 90); P.flinchT = 0; T.put(0, 0); G.yaw = 0;
      for (const f of T.foes) if (f.state !== 'strike') f.group.position.set(f.at[0], 0, f.at[1]);
      if (!back && T.striker.state === 'windup' && T.striker.st < 0.2 && P.atkT <= 0 && r.n - r.cutAt > 60){ r.cutAt = r.n; T.mouse(0, true); T.step(1); T.mouse(0, false); }
      else T.step(1);
      const j = T.joints(); for (const k in j){ const d = j[k].distanceTo(r.last[k]); const w = P.atkT > 0 ? P.swing.split && !back && k.endsWith(P.swing.split.hand === 'main' ? 'R' : 'L') ? 'holds' : 'cut' : 'guard', q = w + ' ' + k; if (r.n > 1 && d > (r.jump[q] || [0])[0]) r.jump[q] = [+d.toFixed(3), r.n]; } r.last = j;
      const s = P.atkT > 0 && P.swing && P.swing.split; if (T.striker.state !== 'windup' || s) r.trace.push([r.n, T.striker.state, +T.striker.st.toFixed(2) + (T.striker.struck ? ' struck' : '') + (T.striker.held ? ' held' : '') + (P.swing?.recoil ? ' recoil' : '') + (P.flinchT > 0 ? ' flinch' : ''), P.atkT > 0 ? +(P.swing.t / P.swing.dur).toFixed(2) : '-', s ? [s.hand, s.dir, s.from, s.to?.toFixed(2)].join(' ') : '', +T.gap(T.striker).toFixed(2), P.deflectAnim ? [P.deflectAnim.dir, P.deflectAnim.line, P.deflectAnim.hold ? 'hold' : '', P.deflectAnim.t.toFixed(2)].join(' ') : '-', +P.vis?.rotation.y.toFixed(2), [j.handR, j.handL].map(v => [v.x, v.y, v.z].map(n => n.toFixed(2)).join()).join(' ')].join(' | '));
      r.was.unshift(T.gap(T.striker)); r.was.length = Math.min(4, r.was.length);
      const at = P.deflectAnim && P.deflectAnim.rear ? P.deflectAnim.hitAt : P.swing && P.atkT > 0 && P.swing.split ? P.swing.split.hitAt : -9;
      if (at > 0 && at !== r.at){ r.at = at; r.hits++; r.gap.push(+Math.min(...r.was).toFixed(2)); }
    };
    T.until(() => T.striker.state === 'windup' && T.striker.st < 0.5, 400, () => { const f = T.striker; f.group.position.set(f.at[0], 0, f.at[1]); });
    T.rec.last = T.joints();
  }, scene);
  const n = +(E.N || 110); let shot = 0;
  for (let i = 0; i < n; i += EVERY){
    const img = await page.evaluate(([k, c]) => { for (let i = 0; i < k; i++) T.tick(); return T.shoot(c); }, [EVERY, cam]);
    writeFileSync(path.join(dir, String(shot++).padStart(3, '0') + '.jpg'), Buffer.from(img.split(',')[1], 'base64'));
  }
  if (E.TRACE) console.log((await page.evaluate(() => T.rec.trace.slice(0, 60))).join('\n'));
  console.log(scene, JSON.stringify(await page.evaluate(() => ({ hits: T.rec.hits, gap: T.rec.gap, jump: T.rec.jump, hp: Math.round(GAME.player.hp) }))));
}
await browser.close();
for (const e of [...new Set(errors)].slice(0, 5)) console.log('page error: ' + e.slice(0, 500));

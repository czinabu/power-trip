// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOE SWINGS (testing only) — does each melee foe's blow show where it comes from, and go where it is aimed? Every foe that
// strikes up close makes each of its cuts at a hero who stands still, and the weapon is followed as YOU see it:
//   tell   the clock angle the weapon is drawn back to round the foe's chest at the top of the wind-up (0 your right, 90 up),
//          against the side the cut is judged on (data/blocks.js CUT_FROM) · off: how far apart they are, in degrees
//   seen   the share of the weapon not hidden behind its own body then · out: how far its middle stands from the chest (m)
//   way    the angle the weapon really comes in from as the blow lands, and how far that is off · gap: how near the weapon is to
//          the body it strikes as the blow is judged (m) · high: how high up that body · turn: how far it has gone past facing you
//   mark   what the strike mark says of that blow, and how far its angle and its height are from the way it really comes in and lands
//   npm run build && node tools/shots/foe-swings.mjs [out-dir]    (out-dir: a sheet per foe · ONLY=acolyte:niman,brute:maul · AT=2.5 m away)
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const out = process.argv[2], errors = [];
const FORMS = ['shiicho', 'makashi', 'soresu', 'ataru', 'djemso', 'shien', 'niman', 'juyo', 'vaapad', 'jarkai', 'staff'];
const ALL = ['grunt', 'phalanx', 'brute:sword', 'brute:maul', 'lancer', 'duelist', ...FORMS.map(f => 'acolyte:' + f), 'boss:vexis', 'boss:kharel', 'boss:magistrate', 'named:THE_IRON_WARDEN', 'named:THE_CHALLENGER', 'named:THE_JET_ACE', 'named:THE_CLAN_CHAMPION'];
const CHECK = !!process.env.CHECK, SOME = ['grunt', 'phalanx', 'brute:sword', 'brute:maul', 'lancer', 'duelist', 'acolyte:niman', 'acolyte:shien', 'boss:kharel', 'boss:magistrate', 'named:THE_JET_ACE'];
const LIST = !process.env.ONLY && CHECK ? SOME : process.env.ONLY ? process.env.ONLY.split(',') : ALL, D = +(process.env.AT || 2.5);
if (out) mkdirSync(out, { recursive: true });

const run = ({ id, film, D }) => {
  const { G, player: P, gfx, camera, duel, CUT_FROM: FROM, BLOCK_ANG: ANG, BLOW_WAY: WAY } = GAME, [type, how] = id.split(':'), V = P.group.position.constructor;
  G.sandboxGod = true; G.diff = 'knight';
  for (const o of [...GAME.enemies]) o.dead = true; T.step(100); T.put(0, 0); G.yaw = 0;
  if (type === 'acolyte'){ G.sbFoeForm = how; G.sbFoeRank = 'knight'; }
  if (type === 'boss'){ GAME.spawnFinale(how, { x: 0, z: D }, {}); GAME.enemies.at(-1).fin.sigT = 1e9; }
  else if (type === 'named') GAME.spawnEnemy('duelist', new V(0, 0, D), { dress: { ...GAME.NAMED_LOOKS[how.replace(/_/g, ' ')] }, plain: true });
  else GAME.spawnEnemy(type, new V(0, 0, D), type === 'brute' ? { arm: how, plain: true } : { plain: true });
  const e = GAME.enemies.at(-1), g = e.group; e.hp = e.maxHp = 1e6; T.until(() => e.state !== 'spawn', 400);
  const cuts = e.dp && e.dp.moves ? [...new Set([...GAME.FOE_STRINGS[e.dp.moves].cuts, GAME.FOE_STRINGS[e.dp.moves].fin, ...(e.dp.thrust ? ['thrust'] : [])].filter(Boolean))] : ['plain'];
  const u0 = g.userData, tall = P.rig.head ? P.rig.head.getWorldPosition(new V()).y : 0;
  const B = new V(), E = new V(), M = new V(), rows = [], W = 250, H = 250, cv = document.createElement('canvas'), cx = cv.getContext('2d'), COL = 6;
  if (film){ cv.width = W * COL; cv.height = H * cuts.length; gfx.renderer.setSize(W, H, false); }
  // as you see it from where the hero stands: + right, + up
  const see = p => { const h = T.P(), dx = g.position.x - h.x, dz = g.position.z - h.z, d = Math.hypot(dx, dz) || 1; return [(-(p.x - g.position.x) * dz + (p.z - g.position.z) * dx) / d, p.y - g.position.y, ((p.x - g.position.x) * dx + (p.z - g.position.z) * dz) / d]; };
  const deg = (x, y) => ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360, off = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
  const shot = (n, c, word) => { if (!film) return; __drawn(() => {
    const k = camera, h = T.P(), keep = [k.position.clone(), k.quaternion.clone(), k.fov, k.aspect], hid = [];
    gfx.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isLine || o.isPoints) && o.visible){ let p = o; while (p && p !== g) p = p.parent; if (!p){ hid.push(o); o.visible = false; } } });
    const dx = g.position.x - h.x, dz = g.position.z - h.z, d = Math.hypot(dx, dz) || 1, s = g.scale.x;
    k.position.set(g.position.x - dx / d * 5.2, 2.1, g.position.z - dz / d * 5.2); k.lookAt(g.position.x, 1.35 * s, g.position.z); k.fov = 44; k.aspect = 1; k.updateProjectionMatrix(); k.updateMatrixWorld();
    const bg = gfx.scene.background, fog = gfx.scene.fog; gfx.scene.fog = null; gfx.scene.background = null; gfx.renderer.setClearColor(0x59626c, 1); gfx.renderer.setRenderTarget(null); gfx.renderer.clear(); gfx.renderer.render(gfx.scene, k);
    cx.drawImage(gfx.renderer.domElement, n * W, c * H, W, H); cx.fillStyle = '#fff'; cx.font = '15px sans-serif'; cx.fillText(word, n * W + 6, c * H + 18);
    gfx.scene.background = bg; gfx.scene.fog = fog; for (const o of hid) o.visible = true;
    k.position.copy(keep[0]); k.quaternion.copy(keep[1]); k.fov = keep[2]; k.aspect = keep[3]; k.updateProjectionMatrix();
  }); };
  const still = () => { P.lastHurt = G.gt; T.put(0, 0); G.yaw = 0; };
  cuts.forEach((cut, ci) => {
    // stand it ready, then have it make this cut
    e.aiHold = false; e.plan = null; e.state = 'recover'; e.st = 9; e.dodgeT = e.skipT = 0; e.counterQueued = false; g.position.set(0, g.position.y, D);
    T.step(45, () => { still(); g.position.x = 0; g.position.z = D; g.rotation.y = Math.PI; e.st = 9; });
    g.updateMatrixWorld(true); const shoulder = (u0.weaponArm || u0.staff).getWorldPosition(new V()).y - g.position.y - 0.12 * g.scale.x;   // the middle of its chest
    const c = duel.FOE_CUTS[cut] || null, u = g.userData, a = u.staff || u.weaponArm, fin = !!(c && c.fin), t = e.t;
    const wu = t.windup * (fin ? 0.8 * c.wind : 1);
    e.state = 'windup'; e.wu = e.wuBase = e.st = wu; e.struck = false; e.troop = null;
    if (c) e.plan = { side: c.line, cut, c, feint: false, hold: 0, chain: 0, thrust: cut === 'thrust', n: 1, w0: u.staff ? [a.rotation.z, a.rotation.x] : [a.rotation.x, a.rotation.z, a.rotation.y], hitK: c.hitK || 0.5, swingMul: c.swing || 1, dmg: 1, fin };
    const from = c ? FROM[cut] : 'H', want = from === 'T' ? null : ANG[from], R = { cut, from };
    const track = []; let n = 0, hit = null, sw = 0, shots = {}, was = e.state;
    T.step(200, () => {
      still(); n++; e.hp = e.maxHp; if (e.state === 'windup' && e.st < 0.1) R.mark = duel.strikeMark(); if (e.fin) e.fin.sigT = 1e9; e.gearCd = 99; e.lungeCd = 99; if (e.plan) e.plan.chain = 0;
      if (!duel.foeBlade(e, B, E)) return true;
      const b = see(B), q = see(E); let gap = 9, high = 0, at = 0;
      for (let i = 0; i <= 20; i++){ M.lerpVectors(B, E, i / 20); const y = M.y - T.P().y, dy = y < 0.15 ? 0.15 - y : y > 2.05 ? y - 2.05 : 0, d = Math.hypot(M.x - T.P().x, M.z - T.P().z, dy); if (d < gap){ gap = d; high = y; at = i / 20; } }
      // a staff strikes with one end: the one that ends up at you
      const f = { s: e.state, st: e.st, b, q, gap, high, at, k: e.state === 'strike' ? 1 - Math.max(e.st, 0) / (e.swDur || 0.16) : 0 }; track.push(f);
      const wk = e.state === 'windup' ? 1 - e.st / e.wu : 0;
      if (e.state === 'windup'){ if (wk > 0.4 && !shots.a){ shots.a = 1; shot(0, ci, id + ' ' + cut + ' ' + from); } if (wk > 0.72 && !shots.b){ shots.b = 1; shot(1, ci, 'wind-up 72%'); } if (e.st < 0.03 && !shots.c){ shots.c = 1; shot(2, ci, 'top'); } R.top = f; R.w = track.length; }
      if (e.state === 'strike'){ if (!shots.d && f.k > 0.2){ shots.d = 1; shot(3, ci, 'strike'); } }
      if (e.struck && !hit){ hit = f; R.i = track.length - 1; const ry = Math.atan2(T.P().x - g.position.x, T.P().z - g.position.z); R.turn = Math.round(off((g.rotation.y - (e.cutYaw || 0)) * 57.3, ry * 57.3)); shot(4, ci, 'lands ' + gap.toFixed(2)); }
      if (hit && e.state !== 'strike' && !shots.f){ shots.f = 1; shot(5, ci, 'after'); }
      was = e.state; return !!shots.f || (e.state !== 'windup' && e.state !== 'strike' && n > 10);
    });
    if (!hit || !R.top){ rows.push({ ...R, none: true }); return; }
    if (u.staff && hit.b[2] < hit.q[2]) for (const f of track) [f.b, f.q, f.at] = [f.q, f.b, 1 - f.at];   // (a staff's striking end: the one nearer you as it lands)
    const s = g.scale.x, chest = shoulder, mid = f => [(f.b[0] + f.q[0]) / 2, (f.b[1] + f.q[1]) / 2 - chest], m = u.staff ? [R.top.q[0], R.top.q[1] - chest] : mid(R.top);
    R.tell = Math.round(deg(m[0], m[1])); R.off = want == null ? null : Math.round(off(R.tell, want)); R.out = +Math.hypot(m[0], m[1]).toFixed(2);
    // hidden behind its own body (the trunk and the head)
    let seen = 0; for (let i = 0; i <= 20; i++){ const k = i / 20, x = R.top.b[0] + (R.top.q[0] - R.top.b[0]) * k, y = (R.top.b[1] + (R.top.q[1] - R.top.b[1]) * k) / s, z = R.top.b[2] + (R.top.q[2] - R.top.b[2]) * k; const wide = y > 1.95 ? 0 : y > 1.6 ? 0.14 : y > 0.8 ? 0.27 : 0.2; if (z < 0 || Math.abs(x) > wide * s) seen++; } R.seen = Math.round(seen / 21 * 100);
    // the way it comes in: the part of the weapon that strikes, from where the cut began to where it lands
    const on = f => [f.b[0] + (f.q[0] - f.b[0]) * Math.max(0.6, hit.at), f.b[1] + (f.q[1] - f.b[1]) * Math.max(0.6, hit.at)], i0 = Math.max(0, R.i - 3), p0 = on(track[i0]), p1 = on(track[Math.min(track.length - 1, R.i + 1)]);
    R.way = Math.round(deg(p0[0] - p1[0], p0[1] - p1[1])); R.wayOff = want == null ? null : Math.round(off(R.way, want)); R.gap = +hit.gap.toFixed(2); R.high = +hit.high.toFixed(2);
    if (R.mark) R.mark = { dir: R.mark.dir, off: R.mark.dir === 'T' ? 0 : Math.round(off(R.way, WAY[R.mark.dir].ang)), up: +Math.abs(R.high - R.mark.high).toFixed(2) };
    let best = 9; for (const f of track.slice(R.w)) best = Math.min(best, f.gap); R.best = +best.toFixed(2);
    delete R.top; delete R.i; delete R.w; rows.push(R);
  });
  e.dead = true;
  return { tall, rows, img: film ? cv.toDataURL('image/jpeg', 0.85) : null };
};
const browser = await launchSimBrowser(); const all = {};
const N = Math.min(CHECK ? 2 : 4, LIST.length);   // (a page grows past 1.5 GB)
await Promise.all([...Array(N)].map(async (_, k) => {
  const page = await steppedPage(browser, 'jedi', errors);
  for (let i = k; i < LIST.length; i += N){
    const id = LIST[i], r = await page.evaluate(run, { id, film: !!out, D }).catch(x => ({ rows: [], err: x.message.split('\n')[0] }));
    all[id] = r.rows; if (process.env.TALL) console.log(id, r.tall); if (r.err) console.log(id + ' ' + r.err);
    if (out && r.img) writeFileSync(path.join(out, id.replace(':', '-').toLowerCase() + '.jpg'), Buffer.from(r.img.split(',')[1], 'base64'));
  }
  await page.close();
}));
await browser.close();
for (const id of LIST) for (const r of all[id] || []) console.log(id.padEnd(23) + r.cut.padEnd(9) + (r.none ? 'made no blow' : `from ${r.from.padEnd(3)} tell ${String(r.tell).padStart(3)}° off ${String(r.off ?? '-').padStart(3)}  seen ${String(r.seen).padStart(3)}% out ${r.out.toFixed(2)} | way ${String(r.way).padStart(3)}° off ${String(r.wayOff ?? '-').padStart(3)}  gap ${r.gap.toFixed(2)} (best ${r.best.toFixed(2)}) high ${r.high.toFixed(2)} turn ${r.turn}°  mark ${r.mark ? r.mark.dir + ' off ' + r.mark.off + '° ' + r.mark.up + ' m' : '-'}`));
for (const e of errors.slice(0, 5)) console.log('page error: ' + e);
// smoke:foe-swings: every blow is made, is drawn back within 60 degrees of the side it is judged on (a low or a turning one: 75), can be seen,
// has a strike mark that agrees with it, and is on the body as it lands (a big one's within its own weapon's width more)
if (CHECK){
  const bad = []; for (const id of LIST){ if (!(all[id] || []).length) bad.push(id + ' made nothing'); for (const r of all[id] || []){
    if (r.none) bad.push(`${id} ${r.cut} made no blow`);
    else if (r.from !== 'T' && r.off > (r.from === 'Lo' || r.cut === 'spin' ? 75 : 60)) bad.push(`${id} ${r.cut} is drawn back ${r.off}° from its side`);
    else if (r.from !== undefined && r.cut !== 'plain' && (!r.mark || r.mark.dir !== r.from || r.mark.off > 35 || r.mark.up > 0.85)) bad.push(`${id} ${r.cut}: the strike mark says ${JSON.stringify(r.mark || null)}, the blow comes from ${r.from}`);
    else if (r.seen < 60) bad.push(`${id} ${r.cut} is hidden behind its body`);
    else if (Math.min(r.gap, r.best + 0.1) > (id.startsWith('boss') ? 0.65 : 0.45)) bad.push(`${id} ${r.cut} lands ${r.gap} m off you`);
  } }
  for (const e of errors) bad.push(e);
  console.log(bad.length ? 'FOE SWINGS SMOKE: FAILED\n' + bad.join('\n') : 'FOE SWINGS SMOKE: PASSED'); process.exit(bad.length ? 1 : 0);
}

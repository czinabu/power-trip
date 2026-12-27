// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ACRO FILM (testing only) — films each lightsaber form's second jump, dash, duel roll (data/acrobatics.js) and every other leap (data/leaps.js) on a held
// clock, 1/60 s a frame. One sheet a form, two rows a move: from the side (across the way he goes) over the camera's own place behind him.
// Printed for each: the lowest any part of him got under the floor, the most a joint turned in one
// frame, and the furthest an elbow or a hand went over his chest in one.
//   npm run build && node tools/shots/acro-film.mjs <out-dir> [forms] [moves]
//   DIST=<an index.html> films another build · CELL=<px> · EVERY=<n> keeps every nth frame · GRIP=<n> presses G that often (Niman, Jar'Kai) · HANDS=1 saber holstered
//   FRAMES=1 also writes every 2nd frame as a jpg (for a gif) · FILM=0 only measures · CHROMIUM=<binary>
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), E = process.env;
const out = process.argv[2] || 'acro-film', ALL = 'shiicho,makashi,soresu,ataru,niman,djemso,shien,juyo,vaapad,staff,jarkai';
const FORMS = (process.argv[3] || ALL).split(',');
// frames filmed, the key held on the way in, how long he has had it (frames), what is pressed, and whether it is a fight
const MOVES = {
  double: { n: 64, hold: 'w', run: 30, jump: true, fight: true },
  still:  { n: 76, hold: '', run: 0, jump: true, fight: true },
  dashF:  { n: 33, hold: 'w', run: 24, fight: false },
  dashS:  { n: 33, hold: 'd', run: 6, fight: false },
  dashL:  { n: 33, hold: 'a', run: 6, fight: false },
  dashB:  { n: 33, hold: 's', run: 0, fight: false },
  rollF:  { n: 33, hold: 'w', run: 24, fight: true },
  rollS:  { n: 33, hold: 'd', run: 6, fight: true },
  rollB:  { n: 33, hold: 's', run: 0, fight: true },
};
for (const [k, of, at] of [['cutD', 'double', 16], ['cutF', 'dashF', 10], ['cutS', 'rollS', 10]]) MOVES[k] = { ...MOVES[of], cut: at };   // a cut pressed that many frames in
MOVES.plunge = { ...MOVES.double, n: 84, slam: 16 };
// the rest of what he does off the ground: a plain jump, the Force leap (SPACE held), the evade (guard up and SPACE), the kick off a
// wall, the jump attack and the aerial cut (`press` what starts it, `keep` how many frames it is held)
Object.assign(MOVES, {
  tap:    { n: 56, hold: 'w', run: 30, press: ' ', air: true, fight: true },
  tapS:   { n: 60, hold: '', run: 0, press: ' ', air: true, fight: true },
  leap:   { n: 132, hold: 'w', run: 30, press: ' ', keep: 110, air: true, fight: true },
  evadeF: { n: 60, hold: 'w', run: 10, press: ' ', guard: true, air: true, fight: true },
  evadeS: { n: 60, hold: 'd', run: 6, press: ' ', guard: true, air: true, fight: true },
  evadeL: { n: 60, hold: 'a', run: 6, press: ' ', guard: true, air: true, fight: true },
  evadeB: { n: 60, hold: '', run: 0, press: ' ', guard: true, air: true, fight: true },
  kickB:  { n: 64, hold: '', run: 0, wall: 1, press: ' ', again: 13, air: true, fight: true },
  kickF:  { n: 84, hold: 'w', run: 24, wallSide: 1, press: ' ', again: 26, air: true, fight: true },
  slam:   { n: 92, hold: '', run: 0, press: 'x', air: true, fight: true },
  airCut: { n: 76, hold: 'w', run: 30, press: ' ', air: true, fight: true, cut: 14 },
});
MOVES.cutE = { ...MOVES.evadeB, cut: 14 }; MOVES.cutL = { ...MOVES.leap, hold: '', run: 0, cut: 50 }; MOVES.cutSl = { ...MOVES.slam, cut: 40 };   // a cut in the middle of them
MOVES.leapSlam = { ...MOVES.leap, slam: 60 };
const DO = (process.argv[4] || 'double,dashF,dashS,dashB,rollF,rollS,rollB').split(',');
const EVERY = +(E.EVERY || 3), CELL = +(E.CELL || 150);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
page.on('pageerror', e => console.log('page error', e.message));
await page.addInitScript(() => {
  const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  navigator.getGamepads = () => [];
  let held = null, q = [];
  performance.now = () => held == null ? real() : held;
  window.requestAnimationFrame = f => { if (held == null) return raf(f); q.push(f); return q.length; };
  window.__hold = () => { held = real(); };
  window.__step = () => { held += 1000 / 60; const run = q; q = []; for (const f of run) f(held); };
  const S = { jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: 'grassland', sw_camp_jedi: '1', sw_trained_jedi: '1' };
  try { for (const k in S) localStorage.setItem(k, S[k]); } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
});
await page.goto(pathToFileURL(path.resolve(E.DIST || path.join(root, 'dist/index.html'))).href + '?jedi');
await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('hero-jedi'), null, { timeout: 120000 });
await page.evaluate(() => { document.getElementById('hero-jedi').click(); document.getElementById('mode-sandbox').click(); });
for (let i = 0; i < 120 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
  await page.waitForTimeout(250);
}
await page.waitForTimeout(1200);
await page.evaluate(() => __hold());
await page.waitForTimeout(300);
await page.evaluate(({ hands }) => {
  const { G, player: p, solids, camera, gfx } = GAME, V = p.group.position.constructor, R = p.rig;
  GAME.shared.lockFallback = true;
  const draw = gfx.composer.render.bind(gfx.composer);
  gfx.composer.render = () => {};
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const mouse = (button, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button, bubbles: true }));
  window.__tap = k => { key(k, true); key(k, false); };
  let calm = 0;
  const step = () => {   // (a fight keeps the blade lit; a dash out of one needs the game to think it is over for the press)
    if (calm > 0){ p.lastHurt = -9; p.lastStrikeT = -9; calm--; } else p.lastHurt = G.gt;
    p.stam = 100; p.force = 100; p.hp = Math.max(p.hp, 100); for (const k in p.cds) p.cds[k] = 0; p.dashCharges = 3;
    __step(); G.yaw = 0; G.pitch = 0.12; };
  if (!!p.holstered !== hands){ key('4', true); key('4', false); }
  G.unlocked = new Proxy(G.unlocked || {}, { get: (t, k) => t[k] ?? true });
  window.__form = f => { GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); G.stanceCd = 0; };
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'), one = document.createElement('canvas'), ox = one.getContext('2d');
  const joints = [R.armL.sh, R.armL.el, R.armR.sh, R.armR.el, R.torso, R.legL.hip, R.legL.knee, R.legR.hip, R.legR.knee, p.vis], NAMES = ['shL', 'elL', 'shR', 'elR', 'torso', 'hipL', 'knL', 'hipR', 'knR', 'body'];
  const wp = new V(), _g = new V(), S = gfx.scene;
  // him alone (and his blade's streak) on a plain floor with a metre grid
  const C = (() => { let c; S.traverse(o => { if (!c && o.isLight) c = o.color.constructor; }); return c; })(), dark = new C(0x39404e);
  const alone = fn => { const was = [], bg = S.background, fog = S.fog; S.fog = null; S.background = dark;
    for (const o of S.children){ let has = !!(o.material && o.material.vertexColors && o.material.blending === 2); o.traverse(x => { if (x === p.group || x.isLight) has = true; }); if (!has && o.visible){ was.push(o); o.visible = false; } }
    fn(); for (const o of was) o.visible = true; S.background = bg; S.fog = fog; };
  const grid = (c2, x, y, w, h, fl) => {
    c2.strokeStyle = 'rgba(200,210,230,.3)'; c2.lineWidth = 1;
    const px = Math.round(p.group.position.x), pz = Math.round(p.group.position.z), pt = (a, b) => { _g.set(a, fl, b).project(camera); return [x + (_g.x + 1) / 2 * w, y + (1 - _g.y) / 2 * h, _g.z]; };
    for (let i = -3; i <= 3; i++) for (const [a, b] of [[pt(px + i, pz - 3), pt(px + i, pz + 3)], [pt(px - 3, pz + i), pt(px + 3, pz + i)]]) if (a[2] < 1 && b[2] < 1){ c2.beginPath(); c2.moveTo(a[0], a[1]); c2.lineTo(b[0], b[1]); c2.stroke(); }
  };
  const shoot = (c2, x, y, w, h, fl) => { draw(); c2.save(); c2.beginPath(); c2.rect(x, y, w, h); c2.clip(); c2.drawImage(gfx.renderer.domElement, x, y, w, h); grid(c2, x, y, w, h, fl); c2.restore(); };
  window.__film = ({ M, every, cell, film, frames }) => {
    for (const k of ['w', 'a', 's', 'd', ' ', 'Shift']) key(k, false);
    GAME.sandboxClear && GAME.sandboxClear(); solids.length = 0; G.sandboxGod = true; G.yaw = 0; p.faceYaw = 0; p.sprintOn = true; calm = 0;
    p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0; for (let i = 0; i < 80; i++) step();
    p.group.position.set(0, p.group.position.y, M.hold === 'w' ? -16 : -8);
    if (M.wall) solids.push({ box: true, x: 0, z: p.group.position.z + 1.55, hx: 6, hz: 0.5, h: 14 });
    if (M.wallSide) solids.push({ box: true, x: 1.45, z: p.group.position.z + 14, hx: 0.5, hz: 12, h: 14 });
    for (let i = 0; i < 12; i++) step();
    if (M.guard) mouse(2, true);
    if (M.hold) key(M.hold, true);
    for (let i = 0; i < M.run; i++) step();
    if (M.jump){ key(' ', true); for (let i = 0; i < 3; i++) step(); key(' ', false); for (let i = 0; i < 9; i++) step(); }
    const g = p.group.position, floor = p.groundY || 0, cols = Math.ceil(M.n / every), imgs = [], across = M.hold === 'd' || M.hold === 'a';
    cv.width = cell * cols; cv.height = cell * 2; one.width = 800; one.height = 400;
    const views = v => { const c = camera, h = g.y - floor, m = floor + (M.jump || M.air ? 1.6 : 1.25) + h;
      if (v) c.position.set(g.x + 0.9, m + 0.9, g.z - 5); else if (across) c.position.set(g.x - 1.2, m + 0.3, g.z + 5); else c.position.set(g.x - 5, m + 0.3, g.z + 1.2);
      c.lookAt(g.x, m, g.z); c.fov = M.jump || M.air ? 52 : 38; c.aspect = 1; c.updateProjectionMatrix(); c.updateMatrixWorld(true); };
    const was = joints.map(j => j.quaternion.clone()); const pts = [R.armL.el, R.armR.el, R.armL.wr, R.armR.wr], lp = pts.map(j => R.torso.worldToLocal(j.getWorldPosition(new V()))); let fl = 0, flAt = '', snap = 0, snapAt = '', low = 9, lowAt = 0, flipT = 0;
    for (let i = 0; i < M.n; i++){
      if (i === 0 && !M.fight) calm = 2;   // (the press is read against the frame before it)
      if (M.press){ if (i === 1 || i === M.again) key(M.press, true); if (i === (M.keep || 4) || i === M.again + 3) key(M.press, false); if (i === 6 && M.guard) mouse(2, false); }
      else if (i === 1){ if (M.jump) key(' ', true); else key('Shift', true); }
      if (i === 4 && !M.press){ key(' ', false); key('Shift', false); }
      if (i === M.cut || i === M.cut + 2) document.dispatchEvent(new MouseEvent(i === M.cut ? 'mousedown' : 'mouseup', { button: 0, bubbles: true }));
      if (M.slam && (i === M.slam || i === M.slam + 2)) key('x', i === M.slam);
      if (i === 26 && M.hold && !M.jump && !M.air) key(M.hold, false);
      step(); if (p.flip) flipT++;
      joints.forEach((j, k) => { const d = j.quaternion.angleTo(was[k]) * 57.3; if (d > snap){ snap = d; snapAt = NAMES[k] + '@' + i; } was[k].copy(j.quaternion); });
      pts.forEach((j, k) => { const v = R.torso.worldToLocal(j.getWorldPosition(new V())), d = v.distanceTo(lp[k]); if (d > fl){ fl = d; flAt = ['elL', 'elR', 'handL', 'handR'][k] + '@' + i; } lp[k].copy(v); });
      for (const [j, r] of [[R.head, 0.12], [R.legL.ank, 0.09], [R.legR.ank, 0.09], [R.legL.knee, 0.08], [R.legR.knee, 0.08], [R.armL.el, 0.06], [R.armR.el, 0.06], [R.hips, 0.14]]){ const y = j.getWorldPosition(wp).y - r - floor; if (y < low){ low = y; lowAt = i; } }
      if (!film) continue;
      const cam = [camera.position.clone(), camera.quaternion.clone(), camera.fov, camera.aspect];
      if (i % every === 0) alone(() => { for (const v of [0, 1]){ views(v); shoot(cx, (i / every) * cell, v * cell, cell, cell, floor); if (!v){ cx.fillStyle = '#fff'; cx.font = 'bold 12px monospace'; cx.fillText(i + (p.flip ? ' ' + (p.flip.p || 0).toFixed(2) : '') + (p.grounded ? '' : ' air'), (i / every) * cell + 4, 13); } } });
      if (frames && i % 2 === 0){ alone(() => { for (const v of [0, 1]){ views(v); shoot(ox, v * 400, 0, 400, 400, floor); } }); imgs.push(one.toDataURL('image/jpeg', 0.9)); }
      camera.position.copy(cam[0]); camera.quaternion.copy(cam[1]); camera.fov = cam[2]; camera.aspect = cam[3]; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
    return { strip: film ? cv.toDataURL('image/jpeg', 0.85) : null, imgs, low, lowAt, arm: fl.toFixed(2) + ' m ' + flAt, snap: Math.round(snap) + ' ' + snapAt, flip: flipT, yaw: p.faceYaw };
  };
}, { hands: !!E.HANDS });
for (const form of FORMS){
  const strips = [];
  await page.evaluate(({ f, n }) => { __form(f); for (let i = 0; i < n; i++) __tap('g'); }, { f: form, n: +(E.GRIP || 0) });
  for (const m of DO){
    const r = await page.evaluate(o => __film(o), { M: MOVES[m], every: MOVES[m].jump || MOVES[m].air ? EVERY + 1 : EVERY, cell: CELL, film: E.FILM !== '0', frames: !!E.FRAMES });
    if (r.strip) strips.push([m, r.strip]);
    if (r.imgs.length){ const d = path.join(out, `${form}-${m}`); mkdirSync(d, { recursive: true }); r.imgs.forEach((s, i) => writeFileSync(path.join(d, String(i).padStart(3, '0') + '.jpg'), Buffer.from(s.split(',')[1], 'base64'))); }
    console.log(`${form} ${m}: ${r.flip} frames, lowest ${r.low.toFixed(2)} m @${r.lowAt}, quickest ${r.snap}, arm ${r.arm}, ends facing ${(r.yaw * 57.3).toFixed(0)}`);
  }
  if (strips.length){
    const sheet = await page.evaluate(async list => {
      const im = await Promise.all(list.map(([, s]) => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = s; })));
      const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(...im.map(i => i.width)); c.height = im.reduce((h, i) => h + i.height, 0);
      let y = 0; im.forEach((i, k) => { x.drawImage(i, 0, y); x.fillStyle = '#ff0'; x.font = 'bold 13px monospace'; x.fillText(list[k][0], 4, y + 28); y += i.height; });
      return c.toDataURL('image/jpeg', 0.88); }, strips);
    writeFileSync(path.join(out, form + '.jpg'), Buffer.from(sheet.split(',')[1], 'base64'));
  }
}
await browser.close();

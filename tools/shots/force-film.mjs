// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FORCE FILM (testing only) — films the Jedi's Force powers, leaps and air moves on a held clock (1/60 s a frame), effects
// and all, and measures each: how long it owns the body, how high and far it carries him, what it costs what it does
// to a row of foes, and the most any joint turns in one frame (`quickest`, degrees). One strip a move (a front three-quarter view over a side view).
//   npm run build && node tools/shots/force-film.mjs <out-dir> [forms] [moves]
//   HERO=mando or HERO=trooper films what their masters teach (scorch, boots, watch · order, march, hammer), forms left as '-'
//   DIST=<an index.html> films another build · EVERY=<n> keeps every nth frame · CELL=<px> · FRAMES=1 also writes every 2nd
//   frame as a jpg (for a gif) · FILM=0 only measures · HANDS=1 with the saber holstered · FOES=0 nobody in front of him · BACK=1 the top row from behind, as it is played
//   LV=<1-10> the Force Level they are cast at (data/force-grand.js: how grand they look) · MAP=<sandbox map>
//   WIDE=1 the first view from high behind him instead, for what a move does to the field
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), E = process.env;
const out = process.argv[2] || 'force-film', FORMS = (process.argv[3] || 'niman').split(','), HERO = E.HERO || 'jedi';
/* frames filmed, [[frame, what]...] ('+k' / '-k' a key down or up, 'lmb', '+lmb', '+rmb'), how many foes stand ahead, frames run first with W down */
const MOVES = {
  push:    [44, [[2, '+f'], [5, '-f']], 3],
  pull:    [50, [[2, '+c'], [5, '-c']], 3],
  grasp:   [150, [[2, '+c'], [100, '-c'], [104, '+f'], [107, '-f']], 1],
  throw:   [80, [[2, '+rmb'], [6, 'lmb'], [10, '-rmb']], 2],
  repulse: [54, [[2, 'only:repulse'], [2, '+r'], [5, '-r']], 5],
  barrier: [54, [[2, '+v'], [5, '-v']], 3],
  mend:    [70, [[1, 'hurt'], [2, 'only:mend'], [2, '+x'], [5, '-x']], 0],
  judge:   [110, [[2, 'only:judge'], [2, '+r'], [5, '-r']], 3],
  dread:   [80, [[2, 'only:dread'], [2, '+v'], [5, '-v']], 5],   // a Sith's (data/force-sides.js)
  drain:   [120, [[1, 'hurt'], [2, 'only:drain'], [2, '+x'], [5, '-x']], 1, 0, 4.6],
  lightning: [70, [[2, 'only:lightning'], [2, '+r'], [64, '-r']], 3],
  choke:   [90, [[1, 'choke'], [2, '+c'], [84, '-c']], 3],
  slam:    [90, [[2, 'only:slam'], [2, '+x'], [5, '-x']], 3],
  airslam: [100, [[2, '+ '], [5, '- '], [20, 'only:slam'], [20, '+x'], [23, '-x']], 3],
  jump:    [70, [[2, '+ '], [5, '- ']], 0],
  double:  [110, [[2, '+ '], [5, '-  '], [6, '- '], [20, '+ '], [23, '- ']], 0],
  leap:    [190, [[2, '+ '], [150, '- ']], 0],                 // the held Force jump: up, and the glide down
  runleap: [170, [[2, '+ '], [150, '- ']], 0, 40],
  runpush: [44, [[2, '+f'], [5, '-f']], 0, 30],
  airpush: [60, [[2, '+ '], [5, '- '], [16, '+f'], [19, '-f']], 0],
  runjudge: [60, [[2, 'only:judge'], [2, '+r'], [5, '-r']], 0, 30],
  uppush:  [44, [[1, 'up'], [2, '+f'], [5, '-f']], 0],
  spear:   [50, [[1, 'teach:spear'], [2, '+f'], [5, '-f']], 3],   // the masters' ways (data/teachings.js)
  wardback: [130, [[2, '+v'], [5, '-v'], [14, 'shots'], [24, 'shots'], [34, 'shots'], [44, 'shots'], [80, '+v'], [83, '-v']], 3],   // the barrier with fire coming in, and V again
  breath:  [90, [[1, 'teach:breath'], [2, '+v'], [5, '-v'], [50, '+v'], [53, '-v']], 3],
  circle:  [150, [[1, 'teach:circle'], [2, '+rmb'], [6, '+lmb'], [10, '-rmb'], [126, '-lmb']], 2],
  scorch:  [100, [[1, 'teach:scorch'], [2, '+f'], [80, '-f']], 3],
  boots:   [90, [[1, 'teach:boots'], [2, '+x'], [60, '-x']], 1, 0, 11],
  watch:   [150, [[1, 'teach:watch'], [2, '+v'], [30, '-v']], 0],
  order:   [70, [[1, 'teach:order'], [2, '+q'], [5, '-q']], 3, 0, 6],
  march:   [110, [[1, 'teach:march'], [2, '+v'], [5, '-v'], [30, '+w']], 0],
  hammer:  [200, [[1, 'teach:hammer'], [2, '+z'], [5, '-z']], 3, 0, 9],
  dash:    [50, [[2, '+Shift'], [5, '-Shift']], 0, 30],
  // UNARMED (HANDS=1): the saber on the belt, his own two hands. The last number is how far off the foe stands
  ready:   [120, [[0, 'calm']], 0],
  fightready: [100, [[0, 'fight']], 0],
  string:  [150, [[2, 'lmb'], [18, 'lmb'], [36, 'lmb'], [56, 'lmb']], 1, 0, 1.7],
  burst:   [60, [[0, 'step:2'], [2, 'lmb']], 3, 0, 2],
  lunge:   [60, [[0, 'step:2'], [1, '+w'], [2, 'lmb'], [8, '-w']], 1, 0, 3.4],
  sideR:   [60, [[0, 'step:2'], [1, '+d'], [2, 'lmb'], [8, '-d']], 3, 0, 2],
  sideL:   [60, [[0, 'step:2'], [1, '+a'], [2, 'lmb'], [8, '-a']], 3, 0, 2],
  rising:  [60, [[0, 'step:2'], [1, '+s'], [2, 'lmb'], [8, '-s']], 1, 0, 1.7],
  charge:  [120, [[2, '+lmb'], [70, '-lmb']], 3, 0, 3],
  hold:    [130, [[2, '+lmb'], [100, '-lmb']], 0],
  holdwalk: [110, [[2, '+lmb'], [20, '+d'], [90, '-lmb'], [92, '-d']], 0],
  holdguard: [130, [[2, '+lmb'], [50, '+rmb'], [66, '-rmb'], [120, '-lmb']], 1, 0, 3],   // broken off by the guard, gathered again
  jabhold: [120, [[2, 'lmb'], [10, '+lmb'], [100, '-lmb']], 1, 0, 2],   // held down in the middle of a jab
  counter: [60, [[0, 'riposte'], [2, 'lmb']], 1, 0, 2.2],
  spin:    [80, [[2, 'lmb'], [16, '+e'], [19, '-e']], 3, 0, 1.9],
  sweep:   [70, [[1, '+s'], [2, '+e'], [5, '-e'], [8, '-s']], 3, 0, 2],
  kick:    [60, [[2, '+e'], [5, '-e']], 1, 0, 1.7],
  stomp:   [100, [[2, '+ '], [5, '- '], [22, '+e'], [25, '-e']], 3, 0, 2],
  takedown: [80, [[0, 'reel'], [2, 'lmb']], 1, 0, 2],
  floored: [80, [[0, 'floor'], [2, 'lmb']], 1, 0, 1.8],
  ward:    [80, [[2, '+rmb'], [28, 'struck:1'], [46, 'struck:-1'], [64, '-rmb']], 0],
  wardwalk: [70, [[0, '+rmb'], [6, '+d']], 0],
  walkstring: [90, [[2, 'lmb'], [18, 'lmb'], [36, 'lmb'], [56, 'lmb']], 0, 40],
};
const DO = (process.argv[4] || Object.keys(MOVES).join(',')).split(',');
const EVERY = +(E.EVERY || 4), CELL = +(E.CELL || 170), FILM = E.FILM !== '0';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 400, height: 400 } });
page.on('pageerror', e => console.log('page error', e.message));
await page.addInitScript(({ HERO, MAP }) => {
  const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  navigator.getGamepads = () => [];
  let held = null, q = [];
  performance.now = () => held == null ? real() : held;
  window.requestAnimationFrame = f => { if (held == null) return raf(f); q.push(f); return q.length; };
  window.__hold = () => { held = real(); };
  window.__step = () => { held += 1000 / 60; const run = q; q = []; for (const f of run) f(held); };
  const S = { jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: MAP, ['sw_camp_' + HERO]: '1', ['sw_trained_' + HERO]: '1' };
  try { for (const k in S) localStorage.setItem(k, S[k]); } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
}, { HERO, MAP: E.MAP || 'grassland' });
await page.goto(pathToFileURL(path.resolve(E.DIST || path.join(root, 'dist/index.html'))).href + '?' + HERO);
await page.waitForFunction(h => window.GAME && GAME.G && document.getElementById('hero-' + h), HERO, { timeout: 90000 });
await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, HERO);
for (let i = 0; i < 80 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
  await page.waitForTimeout(250);
}
await page.waitForTimeout(1200);
await page.evaluate(() => __hold());
await page.waitForTimeout(300);
await page.evaluate(({ hands, hero, wide, back0, lv }) => {
  if (lv) GAME.G.sbForceLevel = lv;
  const { G, player: p, solids, camera, gfx, enemies } = GAME, V = p.group.position.constructor;
  GAME.shared.lockFallback = true;
  const draw = gfx.composer.render.bind(gfx.composer);
  gfx.composer.render = () => {};
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const btn = (b, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
  const ALL = { jedi: ['push', 'pull', 'throw', 'barrier', 'slam', 'mend', 'judge', 'repulse'], mando: ['flame', 'grapple', 'birds'], trooper: ['scan', 'bshield', 'artillery'] }[hero], FORK = { slam: 'mend', mend: 'slam', judge: 'repulse', repulse: 'judge', drain: 'slam', lightning: 'judge', dread: 'barrier' }, SITH = ['dread', 'drain', 'lightning'];
  const teach = id => { const W = GAME.teachings; if (W) for (const t of W.all) if (t.hero === hero){ if (t.id === id) W.learnTeaching(id); W.pickTeaching(hero, t.power, t.id === id ? id : ''); } };
  let taps = [], full = true;
  const act = w => {
    const foe = __foes[0] && __foes[0].e;
    if (w === 'fight'){ p.lastStrikeT = G.gt; p.lastHurt = G.gt; return; }
    if (w.startsWith('step:')){ p.palmStep = +w.slice(5); p.lastPalmEnd = G.gt + 0.02; return; }
    if (w === 'calm'){ window.__calm = true; return; }
    if (w === 'riposte'){ p.riposteT = 1; return; }
    if (w === 'shots'){ const g = p.group.position; for (const x of [-3, 0.4, 3.4]){ const at = new V(g.x + x, 1.5, g.z + 9); GAME.fireBolt(at, new V(g.x - at.x + x * 0.12, 0, g.z - at.z), 34, 8); } return; }
    if (w === 'choke'){ p.up.choke = true; return; }
    if (w === 'reel'){ foe.state = 'stagger'; foe.st = 2; return; }
    if (w === 'floor'){ foe.state = 'knockdown'; foe.st = 2; return; }
    if (w.startsWith('struck:')){ p.wardHit = { t: 0, dur: 0.3, side: +w.slice(7), h: 0 }; return; }
    if (w.startsWith('only:')){ const k = w.slice(5); G.unlocked[k] = true; G.unlocked[FORK[k]] = false; }
    else if (w === 'hurt') p.hp = 40;
    else if (w.startsWith('teach:')) teach(w.slice(6));
    else if (w === 'up') G.pitch = -0.55;
    else if (w === 'lmb'){ btn(0, true); taps.push([3, () => btn(0, false)]); }
    else if (w === '+rmb' || w === '-rmb') btn(2, w[0] === '+');
    else if (w === '+lmb' || w === '-lmb') btn(0, w[0] === '+');
    else key(w.slice(1), w[0] === '+');
  };
  const step = () => { p.lastHurt = window.__calm ? -99 : G.gt; if (window.__calm) p.lastPalmEnd = p.lastStrikeT = -99; p.stam = 100; if (full){ p.force = 100; p.hp = Math.max(p.hp, 100); for (const k in p.cds) p.cds[k] = 0; } __step(); G.yaw = 0;
    taps = taps.filter(t => { if (--t[0] > 0) return true; t[1](); return false; }); };
  if (!!p.holstered !== hands){ key('4', true); key('4', false); }
  const reset = (foes, run, near) => {
    full = true; taps = []; teach(null); window.__calm = false;
    for (const k of ['w', 'a', 's', 'd', ' ', 'Shift', 'f', 'c', 'x', 'r', 'v', 'e', 'q', 'z']) key(k, false); btn(0, false); btn(2, false);
    GAME.sandboxClear(); solids.length = 0; G.sandboxGod = true; G.yaw = 0; G.pitch = 0.12; p.faceYaw = 0; p.sprintOn = true; p.barrierT = 0;
    for (const k of SITH) G.unlocked[k] = false; p.up.choke = false; p.dreadT = p.drainT = 0;
    for (const k of ALL) G.unlocked[k] = true; if (hero === 'mando') G.unlocked.slam = G.unlocked.deto = false;
    p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0; for (let i = 0; i < 90; i++) step();
    p.group.position.set(0, p.group.position.y, run ? -22 : near > 5 ? -24 : -8);
    window.__foes = [];
    for (let i = 0; i < foes; i++){
      GAME.spawnEnemy('grunt', { x: 0, y: 0, z: 0 }); const e = enemies.filter(x => !x.dead).pop();
      const a = foes === 5 ? (i - 2) * 1.1 : (i - (foes - 1) / 2) * (near ? 0.75 : 0.35), d = near ? near + (foes > 1 && i !== (foes >> 1) ? 0.4 : 0) : foes === 1 ? 5 : 4 + i * 0.8;
      e.group.position.set(Math.sin(a) * d, 0, (near > 5 ? -24 : -8) + Math.cos(a) * d); e.group.rotation.y = a + Math.PI; e.hp = e.maxHp = 1e4; e.state = 'chase'; e.stunT = 9;
      __foes.push({ e, from: e.group.position.clone() });
    }
    if (run) key('w', true);
    for (let i = 0; i < Math.max(run || 0, near ? 45 : 12); i++) step();
    p.force = 100; full = false; G.sandboxGod = false;   // (god mode refills the Force and the health)
  };
  window.__form = f => { GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); G.stanceCd = 0; };
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'), one = document.createElement('canvas'), ox = one.getContext('2d');
  const view = (v, y0) => { const g = p.group.position, c = camera, h = g.y - y0;
    const back = 5.6 + Math.max(0, h) * 0.55;
    if (!v && back0){ c.position.set(g.x - 0.5, y0 + 2.3 + h * 0.5, g.z - 5); c.lookAt(g.x, y0 + 1.15 + h * 0.6, g.z + 2); c.fov = 40; c.aspect = 1; c.updateProjectionMatrix(); c.updateMatrixWorld(true); return; }
    if (!v && wide){ c.position.set(g.x + 3.4, y0 + 3.6 + h * 0.5, g.z - 5.4); c.lookAt(g.x, y0 + 0.9, g.z + 3.2); c.fov = 52; c.aspect = 1; c.updateProjectionMatrix(); c.updateMatrixWorld(true); return; }
    if (v) c.position.set(g.x - back, y0 + 1.5 + h * 0.6, g.z + 1.4); else c.position.set(g.x - back * 0.55, y0 + 1.7 + h * 0.6, g.z + back * 0.85);
    c.lookAt(g.x, y0 + 1.15 + h * 0.75, g.z + 0.7); c.fov = 40; c.aspect = 1; c.updateProjectionMatrix(); c.updateMatrixWorld(true); };
  window.__film = ({ n, ev, foes, run, near, every, cell, film, frames }) => {
    reset(foes, run, near);
    const g = p.group.position, y0 = g.y, z0 = g.z, x0 = g.x, cols = Math.ceil(n / every), imgs = [];
    cv.width = cell * cols; cv.height = cell * 2; one.width = 800; one.height = 400;
    let top = 0, air = 0, busy = 0, cost = 0, last = p.force, far = 0;
    const joints = ['L', 'R'].flatMap(s => [p.rig['arm' + s].sh, p.rig['arm' + s].el]).concat(p.rig.torso, p.rig.hips, p.rig.legL.hip, p.rig.legR.hip), J0 = joints.map(j => j.quaternion.clone()), moved = joints.map(() => 0), was = J0.map(q => q.clone()); let snap = 0, snapAt = '';
    for (let i = 0; i < n; i++){
      last = p.force; for (const [t, w] of ev) if (t === i) act(w);
      step(); if (p.force < last) cost += last - p.force;
      top = Math.max(top, g.y - y0); if (!p.grounded) air++; if (p.castT > 0 || p.palmT > 0 || p.kickT > 0 || p.judgeT > 0 || p.mendT > 0 || p.slamming) busy++; far = Math.hypot(g.x - x0, g.z - z0);
      joints.forEach((j, k) => { moved[k] = Math.max(moved[k], j.quaternion.angleTo(J0[k]) * 57.3); const d = j.quaternion.angleTo(was[k]) * 57.3; if (d > snap){ snap = d; snapAt = ['shL', 'elL', 'shR', 'elR', 'torso', 'hips', 'hipL', 'hipR'][k] + '@' + i; } was[k].copy(j.quaternion); });
      if (!film) continue;
      const cam = [camera.position.clone(), camera.quaternion.clone(), camera.fov, camera.aspect];
      if (i % every === 0) for (const v of [0, 1]){ view(v, y0); draw(); cx.drawImage(gfx.renderer.domElement, (i / every) * cell, v * cell, cell, cell); if (!v){ cx.fillStyle = '#fff'; cx.font = 'bold 12px monospace'; cx.fillText(i + (p.grounded ? '' : ' air') + (p.palm && p.palm.landed && !window.__hit ? ' HIT' : ''), (i / every) * cell + 4, 13); } }
      if (frames && i % 2 === 0){ for (const v of [0, 1]){ view(v, y0); draw(); ox.drawImage(gfx.renderer.domElement, v * 400, 0, 400, 400); } imgs.push(one.toDataURL('image/jpeg', 0.9)); }
      camera.position.copy(cam[0]); camera.quaternion.copy(cam[1]); camera.fov = cam[2]; camera.aspect = cam[3]; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    }
    const names = ['shL', 'elL', 'shR', 'elR', 'torso', 'hips', 'hipL', 'hipR'];
    return { strip: film ? cv.toDataURL('image/jpeg', 0.85) : null, imgs, busy: busy / 60, air: air / 60, top, far, cost, snap: Math.round(snap) + ' ' + snapAt, moved: moved.map((m, k) => names[k] + ' ' + Math.round(m)).join(' '),
      foes: __foes.map(({ e, from }) => [(Math.hypot(e.group.position.x - from.x, e.group.position.z - from.z)).toFixed(1) + 'm', Math.round(1e4 - e.hp), e.state].join('/')).join(' ') };
  };
}, { hands: !!E.HANDS, hero: HERO, wide: !!E.WIDE, back0: !!E.BACK, lv: +E.LV || 0 });
for (const form of FORMS){
  if (HERO === 'jedi') await page.evaluate(f => __form(f), form);
  for (const m of DO){
    const [n, ev, foes, run, near] = MOVES[m];
    const r = await page.evaluate(o => __film(o), { n, ev, foes: E.FOES === '0' ? 0 : foes, run, near, every: EVERY, cell: CELL, film: FILM, frames: !!E.FRAMES });
    if (r.strip) writeFileSync(path.join(out, `${form}-${m}.jpg`), Buffer.from(r.strip.split(',')[1], 'base64'));
    if (r.imgs.length){ const d = path.join(out, `${form}-${m}`); mkdirSync(d, { recursive: true }); r.imgs.forEach((s, i) => writeFileSync(path.join(d, String(i).padStart(3, '0') + '.jpg'), Buffer.from(s.split(',')[1], 'base64'))); }
    console.log(`${form} ${m}: busy ${r.busy.toFixed(2)}s air ${r.air.toFixed(2)}s top ${r.top.toFixed(1)}m far ${r.far.toFixed(1)}m cost ${r.cost.toFixed(0)} | quickest ${r.snap} | turns ${r.moved} | ${r.foes}`);
  }
}
await browser.close();

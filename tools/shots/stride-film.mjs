// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// STRIDE FILM (testing only) — films how each hero gets about: setting off, running, stopping, turning back, weaving,
// strafing, jumping and landing, on a floor with a grid so a foot that slides shows. The camera travels with the body and
// never turns with it. Each case is one strip (a side view over a view from behind), and the numbers that matter are printed:
//   · slip:  the most a planted boot moved over the floor (cm, from touchdown to lift-off)
//   · under: the deepest a boot went into the floor (cm)
//   · pops:  joints that turned far faster on one frame than on the frames round it
//   npm run build && node tools/shots/stride-film.mjs <out-dir> [heroes] [cases]
//   DIST=<an index.html> films another build · EVERY=<n> keeps every nth frame of a strip · CELL=<px> · HZ=<frames a second>
//   FILM=0 metrics only (single browser recommended); JSON=<file> writes structured diagnostics; TRACE=1 also includes raw samples.
//   DUMP=elR,shR prints those joints' angles frame by frame · FRAMES=1 also writes every 2nd frame of each case as a jpg (for a gif) · FORM=<saber form, several with commas, or hands> · GRIP=<n> presses G · GUN=<weapon> · LIT=0 blade put out · CALM=1 out of a fight · VIEW=front
import { chromium } from 'playwright';
import { analyzeMotion } from './animation-metrics.mjs';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2] || 'stride', E = process.env;
const HEROES = (process.argv[3] || 'jedi,mando,trooper').split(',');
/* [seconds filmed, [[at, what]...]]: '+k' holds a key, '-k' lets it go, 'yaw:x' turns the view x rad/s from then on */
const CASES = {
  go:     [2.1, [[0.15, '+w'], [1.45, '-w']]],                              // set off, run, stop
  sprint: [2.3, [[0.1, '+w'], [0.12, '+Shift'], [1.6, '-Shift'], [1.6, '-w']]],
  loop:   [1.0, [], 1.2, ['+w']],                                          // the run alone, settled
  sprintloop: [1.0, [], 1.4, ['+w', '+Shift']],
  walk:   [1.6, [[0.1, '+w']], 0, ['walk']],
  back180: [1.5, [[0.3, '-w'], [0.3, '+s']], 0.9, ['+w']],                  // straight back the way he came
  weave:  [2.4, [[0, 'yaw:2.6'], [0.8, 'yaw:-2.6'], [1.6, 'yaw:2.6']], 0.9, ['+w']],
  strafe: [2.0, [[0.1, '+d'], [1.0, '-d'], [1.0, '+a'], [1.8, '-a']], 0, ['alt']],
  diag:   [1.2, [[0.1, '+w'], [0.1, '+d']], 0, ['alt']],
  backpedal: [1.4, [[0.1, '+s'], [1.1, '-s']], 0, ['alt']],
  idle:   [2.0, []],                                                       // stood still (VIEW=front to see him from ahead; CALM=1 out of a fight)
  block:  [2.6, [[0.4, 'rmb'], [1.0, 'rmb-'], [1.5, 'rmb'], [2.1, 'rmb-']]],   // the guard raised out of the idle and let down, twice (a form with two blocks alternates)
  jump:   [1.4, [[0.1, '+ '], [0.15, '- ']]],
  runjump: [1.6, [[0.2, '+ '], [0.25, '- ']], 0.9, ['+w']],
  slide:  [1.5, [[0.1, 'slide']], 1.0, ['+w']],
  dodge:  [1.1, [[0.1, '+Shift'], [0.16, '-Shift']], 0.7, ['+w']],
  // THE MANDO'S KIT ON THE MOVE (every one works for the trooper too where he has the key): each starts out of a settled run or
  // flight, plays out, and hands the body back to the stride with W still down
  shoot:  [1.5, [[0.1, '+lmb'], [0.8, '-lmb']], 0.9, ['+w']],
  aim:    [1.5, [[0.1, 'rmb'], [0.3, '+lmb'], [0.7, '-lmb'], [0.9, 'rmb-']], 0.9, ['+w']],
  strafeshoot: [1.5, [[0.1, '+lmb'], [0.9, '-lmb']], 0.9, ['+d']],
  away:   [1.7, [[0.2, '+lmb'], [1.0, '-lmb']], 0.9, ['+s']],
  reload: [1.3, [[0.05, '+lmb'], [0.35, '-lmb'], [0.4, 'tap:r']], 0.9, ['+w']],
  swap:   [1.6, [[0.1, 'tap:1'], [0.8, 'tap:2']], 0.9, ['+w']],
  holster: [1.6, [[0.1, 'tap:4'], [0.9, 'tap:4']], 0.9, ['+w']],
  flame:  [1.6, [[0.1, '+f'], [0.9, '-f']], 0.9, ['+w']],
  rocket: [1.2, [[0.1, 'tap:q']], 0.9, ['+w']],
  birds:  [1.2, [[0, 'foe'], [0.1, 'only:birds'], [0.12, 'tap:v']], 0.9, ['+w']],
  deto:   [1.2, [[0.1, 'only:deto'], [0.12, 'tap:v']], 0.9, ['+w']],
  missile: [1.2, [[0.1, 'tap:z']], 0.9, ['+w']],
  grapple: [1.4, [[0, 'foe'], [0.1, 'only:grapple'], [0.12, 'tap:x']], 0.9, ['+w']],
  stim:   [1.3, [[0.1, 'hurt'], [0.1, 'tap:g']], 0.9, ['+w']],
  melee:  [1.8, [[0.1, 'tap:e'], [0.4, 'tap:e'], [0.7, 'tap:e'], [1.0, 'tap:e']], 0.9, ['+w']],
  jet:    [2.6, [[0.1, '+ '], [1.1, '- ']], 0.9, ['+w']],               // off a run, up on the pack, down and running on
  jetup:  [2.4, [[0.1, '+ '], [1.0, '- ']]],                            // straight up off his feet and down
  jetturn: [2.2, [[0.1, '-w'], [0.1, '+d'], [0.8, '-d'], [0.8, '+a'], [1.5, '-a'], [1.5, '+s']], 1.0, ['+ ', '+w']],
  hover:  [1.8, [[0.1, 'rmb'], [0.12, '- '], [0.5, '+lmb'], [0.9, '-lmb'], [1.3, 'rmb-']], 0.9, ['+ ', '+w']],
  boost:  [2.0, [[0.1, '+Shift'], [0.12, '- '], [1.2, '-Shift']], 0.9, ['+ ', '+w']],
  airdodge: [1.2, [[0.1, '- '], [0.12, '+d'], [0.14, 'tap:Shift'], [0.4, '-d']], 0.9, ['+ ', '+w']],
  jetflame: [1.6, [[0.1, '+f'], [0.9, '-f']], 0.8, ['+ ', '+w']],
  jetrocket: [1.2, [[0.1, 'tap:q']], 0.8, ['+ ', '+w']],
  slam:   [2.0, [[0.1, 'only:slam'], [0.12, '- '], [0.14, 'tap:x']], 0.7, ['+ ', '+w']],
  dodgeside: [1.1, [[0.05, '+d'], [0.1, '+Shift'], [0.16, '-Shift'], [0.25, '-d']]],
};
const DO = (process.argv[4] || Object.keys(CASES).join(',')).split(',');
const FORMS = (E.FORM || '').split(',');
const EVERY = +(E.EVERY || 4), CELL = +(E.CELL || 150), HZ = +(E.HZ || 60);
mkdirSync(out, { recursive: true });
const args = ['--mute-audio', ...(E.SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--enable-gpu', '--ignore-gpu-blocklist'])];
const FILM = E.FILM !== '0', TRACE = E.TRACE === '1', rows = [];
const SHARDS = +(E.SHARDS || 1);   // browsers per hero, each taking a share of the cases (loading the game is most of a run, so one is quickest)
const launch = () => chromium.launch({ executablePath: E.CHROMIUM || undefined, args });

async function open(browser, hero){
  const page = await browser.newPage({ viewport: { width: 360, height: 400 } });
  page.on('pageerror', e => console.log(hero, 'page error', e.message));
  await page.addInitScript(hz => {
    // Own rAF from initial page boot, as the duel harness does. Delegating
    // initial callbacks to browser rAF can strand a callback when the tab is held.
    navigator.getGamepads = () => [];   // (a real pad plugged into the machine would steer him)
    let vt = 0, next = 0; const q = new Map();
    performance.now = () => vt;
    window.requestAnimationFrame = f => { const id = ++next; q.set(id, f); return id; };
    window.cancelAnimationFrame = id => q.delete(id);
    const frame = ms => { vt += ms; const run = [...q.values()]; q.clear(); for (const f of run) f(vt); return run.length; };
    const pump = setInterval(() => frame(1000 / 60), 16);
    window.__hold = () => clearInterval(pump);
    window.__step = () => { const n = frame(1000 / hz); if (!n) throw Error('held animation clock had no game callback'); return n; };
    const S = { jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: 'grassland' };
    for (const h of ['jedi', 'mando', 'trooper']){ S['sw_camp_' + h] = '1'; S['sw_trained_' + h] = '1'; }
    try { for (const k in S) localStorage.setItem(k, S[k]); } catch (e){ /* no storage: the defaults do */ }
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
  }, HZ);
  await page.goto(pathToFileURL(path.resolve(E.DIST || path.join(root, 'dist/index.html'))).href + '?' + hero);
  await page.waitForFunction(h => window.GAME && GAME.G && document.getElementById('hero-' + h), hero, { timeout: 90000 });
  await page.evaluate(h => {
    const { G } = GAME; GAME.setHero(h); GAME.setSandboxMap('grassland'); GAME.startSandbox();
    G.mode='play'; G.paused=false; G.skillSelect=false; G.sbMenu=false;
  },hero);
  await page.waitForTimeout(1200);
  await page.evaluate(() => __hold());
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const gt = GAME.G.gt;
    for (let i=0;i<10;i++) __step();
    if (!(GAME.G.gt > gt) || GAME.G.mode !== 'play' || GAME.G.paused || GAME.G.skillSelect || GAME.G.sbMenu || GAME.G.cutscene) throw Error('sandbox did not advance a live gameplay clock');
  });
  await page.evaluate(install, { hero, HZ, form: FORMS[0], gun: E.GUN || '', lit: E.LIT !== '0', grip: +(E.GRIP || 0), calm: !!E.CALM, front: E.VIEW === 'front' });
  return page;
}

function install({ hero, HZ, form, gun, lit, grip, calm, front }){
  const { G, player: p, solids, camera, gfx } = GAME, R = p.rig, V = p.group.position.constructor;
  const draw = gfx.composer.render.bind(gfx.composer);
  gfx.composer.render = () => {};
  const key = (k, on) => {
    document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
    // Synthetic locomotion input can be swallowed by overlay focus; explicitly
    // set the normal public test key map, never the movement velocity itself.
    if (['w','a','s','d','alt','shift','control'].includes(k.toLowerCase())) GAME.keys[k.toLowerCase()] = on;
  };
  let taps = [], yaw = 0, Y = 0, only = '', foe = null;   // (Y: the view, held here: with no pointer lock the game turns it by the cursor)
  const act = w => { p.force = 999;
    if (w === 'alt') GAME.keys['alt'] = true;
    else if (w === 'walk'){ p.walking = true; p.sprintOn = false; key('w', true); }
    else if (w === 'slide'){ const k = hero === 'jedi' ? 'Control' : 'c'; key(k, true); taps.push([4, () => key(k, false)]); }
    else if (w.startsWith('tap:')){ const k = w.slice(4); key(k, true); taps.push([4, () => key(k, false)]); }
    else if (w === 'foe'){ const g = p.group.position; GAME.spawnEnemy('grunt', { x: g.x, y: 0, z: g.z + 12 }); foe = GAME.enemies.filter(e => !e.dead).pop(); }   // (one ahead of him, for what needs a mark)
    else if (w === 'hurt') p.hp = 30;
    else if (w.startsWith('only:')) only = w.slice(5);
    else if (w.endsWith('lmb')) document.dispatchEvent(new MouseEvent(w[0] === '+' ? 'mousedown' : 'mouseup', { button: 0, bubbles: true }));
    else if (w.startsWith('rmb')) document.dispatchEvent(new MouseEvent(w === 'rmb' ? 'mousedown' : 'mouseup', { button: 2, bubbles: true }));
    else if (w.startsWith('yaw:')) yaw = +w.slice(4);
    else key(w.slice(1), w[0] === '+');
  };
  const step = () => { if (lit && !calm && hero === 'jedi') p.lastHurt = G.gt; p.stam = 100; p.force = 100; if (!p.mendT) p.hp = p.hp < 100 ? p.hp : Math.max(p.hp, 1000); for (const c in p.cds) if (c !== 'roll') p.cds[c] = Math.min(p.cds[c], 0.5); if (p.jetMax) p.jet = p.jetMax;
    if (foe && !foe.dead){ if (foe.state === 'spawn') foe.state = 'chase'; foe.birdT = G.gt; }
    Y += yaw / HZ; G.yaw = Y; __step(); G.yaw = Y; taps = taps.filter(t => { if (--t[0] > 0) return true; t[1](); return false; }); };
  const reset = () => { taps = []; yaw = Y = 0; only = ''; p.hp = 1000; document.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); document.dispatchEvent(new MouseEvent('mouseup', { button: 2, bubbles: true })); for (const k of ['f', 'e', 'q', 'v', 'x', 'z', 'g', 'r']) key(k, false); p.faceYaw = 0; for (const k of ['w', 'a', 's', 'd', ' ', 'Shift', 'Control', 'c']) key(k, false); GAME.keys['alt'] = false;
    GAME.sandboxClear && GAME.sandboxClear(); solids.length = 0; G.sandboxGod = true; G.yaw = 0; G.pitch = 0.12; p.walking = false; p.sprintOn = true;
    p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0; p.flow = 0; for (let i = 0; i < HZ * 1.5; i++) step();
    p.group.position.set(0, p.group.position.y, -8); for (let i = 0; i < HZ * 0.4; i++) step(); };
  G.unlocked = new Proxy(G.unlocked || {}, { get: (t, k) => only && ['slam', 'grapple', 'birds', 'deto'].includes(k) ? k === only : t[k] ?? true });
  if (hero === 'jedi'){
    const tap = k => { key(k, true); key(k, false); };
    if (p.holstered) tap('4');
    if (lit === !!p.unlit) tap('5');
    const wear = f => { GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); G.stanceCd = 0; for (let i = 0; i < grip; i++){ tap('g'); for (let j = 0; j < HZ; j++) step(); } };
    if (form === 'hands' && !p.holstered) tap('4');
    wear(form && form !== 'hands' ? form : 'niman'); window.__wear = f => { wear(f); for (let i = 0; i < HZ; i++) step(); };
  } else if (/^\d$/.test(gun)){ key(gun, true); key(gun, false); }   // (a number: that weapon key)
  else if (gun){ if (gun === 'darksaber') p.up.darksaber = true; GAME.setKit({ sidearm: gun === 'single' || gun === 'dual' ? gun : 'single', primary: ['carbine', 'repeater', 'disruptor'].includes(gun) ? gun : 'carbine' }); GAME.switchWeapon(gun); }
  for (let i = 0; i < HZ; i++) step();
  // a plain floor with a metre grid, the hero alone on it
  const S = gfx.scene, Line = new (Object.getPrototypeOf(p.group).constructor)();
  const J = [['hips', R.hips], ['torso', R.torso], ['chest', R.chest], ['head', R.head]];
  for (const s of ['L', 'R']){ const a = R['arm' + s], l = R['leg' + s]; J.push(['sh' + s, a.sh], ['el' + s, a.el], ['wr' + s, a.wr], ['hip' + s, l.hip], ['knee' + s, l.knee], ['ank' + s, l.ank]); }
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'), one = document.createElement('canvas'), ox = one.getContext('2d');
  const alone = fn => { const was = [], bg = S.background, fog = S.fog; S.fog = null;
    for (const o of S.children){ let has = false; o.traverse(x => { if (x === p.group || x.isLight) has = true; }); if (!has && o.visible){ was.push(o); o.visible = false; } }
    fn(); for (const o of was) o.visible = true; S.background = bg; S.fog = fog; };
  const _g = new V();
  const grid = (c2, x, y, w, h) => {   // the metre grid, drawn through the camera
    c2.strokeStyle = 'rgba(40,40,60,.35)'; c2.lineWidth = 1;
    const px = Math.round(p.group.position.x), pz = Math.round(p.group.position.z), pt = (a, b) => { _g.set(a, 0, b).project(camera); return [x + (_g.x + 1) / 2 * w, y + (1 - _g.y) / 2 * h, _g.z]; };
    for (let i = -3; i <= 3; i++) for (const [a, b] of [[pt(px + i, pz - 3), pt(px + i, pz + 3)], [pt(px - 3, pz + i), pt(px + 3, pz + i)]]) if (a[2] < 1 && b[2] < 1){ c2.beginPath(); c2.moveTo(a[0], a[1]); c2.lineTo(b[0], b[1]); c2.stroke(); }
  };
  const view = v => { const g = p.group.position, c = camera;
    if (front) c.position.set(g.x + (v === 'side' ? -0.2 : -4.4), g.y * 0.5 + 1.5, g.z + (v === 'side' ? 6.6 : 4.4)); else if (v === 'side') c.position.set(g.x - 6.6, g.y + 1.25, g.z); else c.position.set(g.x - 2.4, g.y + 2.0, g.z - 6.2);
    c.lookAt(g.x, g.y + 1.1, g.z); c.fov = 30; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.updateMatrixWorld(true); };
  const shoot = (c2, x, y, w, h) => { draw(); c2.save(); c2.beginPath(); c2.rect(x, y, w, h); c2.clip(); c2.drawImage(gfx.renderer.domElement, x, y, w, h); grid(c2, x, y, w, h); c2.restore(); };
  window.__film = ({ secs, ev, pre = 0, first = [], every, cell, frames, film, dump = [] }) => {
    const E3 = [];
    reset();
    for (const w of first) act(w);
    for (let i = 0; i < pre * HZ; i++) step();
    const n = Math.round(secs * HZ), ch = Math.round(cell * 400 / 360), cols = Math.ceil(n / every);
    if (film) { cv.width = cell * cols; cv.height = ch * 2; } if (frames) { one.width = 720; one.height = 400; }
    const Q = [], imgs = [], log = [], trace = []; let slip = 0, under = 0, travel = 0;
    const lock = [null, null], at = [null, null], done = new Set(), lastLock = [null, null], lockId = [0, 0];
    let pos = p.group.position.clone(); const startGt = G.gt;
    for (let i = 0; i < n; i++){
      ev.forEach(([t, w], j) => { if (!done.has(j) && i >= t * HZ){ done.add(j); act(w); } });
      step(); p.group.updateMatrixWorld(true);
      const q = J.map(([, o]) => o.quaternion.toArray());
      Q.push(q);
      travel += Math.hypot(p.group.position.x - pos.x, p.group.position.z - pos.z); pos.copy(p.group.position);
      const g = p._gait, authored = !p.grounded || !!p.flip || p.atkT > 0 || p.meleeT > 0 || p.flameT > 0 || p.dodgeT > 0;
      const mode = authored ? 'authored' : g?.w > .95 ? 'gait' : 'transition';
      const contacts = [R.legL, R.legR].map((L, k) => {
        const l = mode === 'gait' && g?.locks?.[k];
        if (!l){ lastLock[k] = null; return null; }
        if (lastLock[k] !== l){ lastLock[k] = l; lockId[k]++; }
        const b = L.ank.localToWorld(new V(0, -.1, .115));
        return { id: lockId[k], point: b.toArray(), released: (g.off?.[k] || 0) > .05 };
      });
      // Matrix direction is intentional: the hero rig is mirrored on X, so
      // decomposing a world quaternion alone is not a reliable up-vector.
      const headUp = new V(0, 1, 0).transformDirection(R.head.matrixWorld).toArray();
      const headY = R.head.getWorldPosition(new V()).y - p.group.position.y;
      trace.push({ t: i/HZ, q, mode, contacts, headUp, headY, reset: i===0, gameTime: G.gt, walking: !!p.walking, sprinting: !!p.sprinting });
      if (dump.length) J.forEach(([, o], j) => (E3[j] = E3[j] || []).push(i + '(' + [o.rotation.x, o.rotation.y, o.rotation.z].map(v => v.toFixed(2)).join(',') + ')'));
      [R.legL, R.legR].forEach((L, k) => { const b = [.115, .18].map(z => L.ank.localToWorld(new V(0, -0.1, z))), a = L.ank.getWorldPosition(new V()), g = p._gait;   // (the ball of the foot and the toes: the heel may rise, and as a runner pushes off so may the ball. A foot that slides moves both)
        const down = p.grounded && !p.flip && g && g.locks && g.locks[k] && g.w > 0.95;
        if (down){ if (!lock[k]) lock[k] = b; else { const d = Math.min(...b.map((q, j) => Math.hypot(q.x - lock[k][j].x, q.z - lock[k][j].z))) * 100; if (d > slip) { slip = d; at[0] = i; } } } else lock[k] = null;
        if (p.grounded){ const u = (0.02 - (a.y - p.group.position.y)) * 100; if (u > under){ under = u; at[1] = i; } } });
      log.push([Math.hypot(p.moveVel.x, p.moveVel.z), R.hips.position.y + p.vis.position.y, p.vis.rotation.x, p.faceYaw, G.yaw]);
      if (film || frames){
      const cam = [camera.position.clone(), camera.quaternion.clone(), camera.fov, camera.aspect];
      if (film && i % every === 0) alone(() => ['side', 'back'].forEach((v, r) => { view(v); shoot(cx, (i / every) * cell, r * ch, cell, ch); if (!r){ cx.fillStyle = '#000'; cx.font = '10px monospace'; cx.fillText((i / HZ).toFixed(2) + (p.grounded ? '' : ' air') + (p.flip ? ' ' + (p.flip.kind || 'flip') : ''), (i / every) * cell + 3, 11); } }));
      if (frames && i % 2 === 0) alone(() => { view('side'); shoot(ox, 0, 0, 360, 400); view('back'); shoot(ox, 360, 0, 360, 400); imgs.push(one.toDataURL('image/jpeg', 0.92)); });
      camera.position.copy(cam[0]); camera.quaternion.copy(cam[1]); camera.fov = cam[2]; camera.aspect = cam[3]; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      }
    }
    const track = dump.length ? dump.map(d => { const j = J.findIndex(o => o[0] === d); return d + ': ' + E3[j].join(' '); }) : null;
    const deg = 180 / Math.PI, ang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * deg, pops = [];
    J.forEach(([name], j) => { const sp = []; for (let i = 1; i < Q.length; i++) sp.push(ang(Q[i][j], Q[i - 1][j]));
      for (let i = 2; i < sp.length - 2; i++){ const near = Math.max((sp[i - 2] + sp[i - 1]) / 2, (sp[i + 1] + sp[i + 2]) / 2); if (sp[i] > 8 && sp[i] > 2.2 * near) pops.push([name, i + 1, +near.toFixed(0), +sp[i].toFixed(0)]); } });
    return { track, trace, joints: J.map(o => o[0]), travel, gameSeconds: G.gt-startGt, strip: film ? cv.toDataURL('image/jpeg', 0.88) : null, imgs, slip: +slip.toFixed(1), under: +under.toFixed(1), at, yaw: [log[0][3], log[n - 1][3], log[0][4], log[n - 1][4]].map(v => v.toFixed(2)), pops: pops.sort((a, b) => b[3] - b[2] - a[3] + a[2]), top: Math.max(...log.map(l => l[0])).toFixed(1), hips: [Math.min(...log.map(l => l[1])).toFixed(2), Math.max(...log.map(l => l[1])).toFixed(2)], lean: [Math.min(...log.map(l => l[2])).toFixed(2), Math.max(...log.map(l => l[2])).toFixed(2)] };
  };
}

await Promise.all(HEROES.flatMap(hero => Array.from({ length: SHARDS }, (_, k) => [hero, DO.filter((c, i) => i % SHARDS === k)])).map(async ([hero, cases]) => {
  const t0 = Date.now(), browser = await launch();
  try {
  const page = await open(browser, hero);
  if (E.TIME) console.log(hero, 'ready after', ((Date.now() - t0) / 1000).toFixed(1), 's');
  for (const f of hero === 'jedi' ? FORMS : ['']) for (const c of cases){
    const name = hero + (f ? '-' + f : '') + '-' + c;
    if (FORMS.length > 1 && f && c === cases[0]) await page.evaluate(f => __wear(f), f);
    let [secs, ev, pre, first] = CASES[c];
    // These classes don't expose the same ground locomotion modes. Jedi forward
    // run is already sprint; its Shift is a dodge. Only the ARC uses Shift to
    // ground-sprint, and the Q walk toggle applies only to Jedi.
    const sprintCase = c === 'sprint' || c === 'sprintloop';
    if ((c === 'walk' && hero !== 'jedi') || (sprintCase && hero === 'mando')) {
      const reason = 'no distinct ground ' + (sprintCase ? 'sprint' : 'walk') + ' control for ' + hero;
      rows.push({hero,form:f || null,case:c,hz:HZ,status:'unsupported',reason});
      console.log(name+': skipped ('+reason+')');
      continue;
    }
    if (sprintCase && hero === 'jedi'){
      ev=ev.filter(([,what])=>!what.toLowerCase().includes('shift'));
      if (first) first=first.filter(what=>!what.toLowerCase().includes('shift'));
    }
    const t1 = Date.now(), r = await page.evaluate(o => __film(o), { secs, ev, pre, first, every: EVERY, cell: CELL, frames: E.FRAMES === '1', film: FILM, dump: E.DUMP ? E.DUMP.split(',') : [] });
    if (E.TIME) console.log(hero, c, 'took', ((Date.now() - t1) / 1000).toFixed(1), 's');
    if (r.strip) writeFileSync(path.join(out, name + '.jpg'), Buffer.from(r.strip.split(',')[1], 'base64'));
    const diagnostic = analyzeMotion(r.trace, r.joints);
    const mustMove = ['go','sprint','loop','sprintloop','walk','back180','weave','strafe','diag','backpedal'].includes(c);
    // Input/animation metrics are meaningless if a menu or failed key injection
    // kept the tracked character standing still. Don't report a vacuous pass.
    if (mustMove && (+r.top < 1 || r.travel < .45 || r.gameSeconds < secs * .5 || diagnostic.head.gaitSamples < 2)) throw Error(name+' did not execute a ground locomotion path: '+JSON.stringify({speed:r.top,travel:r.travel,gameSeconds:r.gameSeconds,gaitSamples:diagnostic.head.gaitSamples}));
    const walkingSamples = r.trace.filter(a=>a.walking).length, sprintingSamples = r.trace.filter(a=>a.sprinting).length;
    if ((sprintCase && sprintingSamples < 2) || (c === 'walk' && walkingSamples < 2)) throw Error(name+' did not enter the requested ground movement mode');
    rows.push({ hero, form:f || null, case:c, hz:HZ, status:'measured', walkingSamples, sprintingSamples, topSpeedMps:+r.top, travelM:r.travel, gameSeconds:r.gameSeconds, legacySlipCm:r.slip, legacyUnderCm:r.under, legacyPops:r.pops.length, ...diagnostic, ...(TRACE?{trace:r.trace,joints:r.joints}:{}) });
    if (r.track) console.log(r.track.join('\n'));
    if (r.imgs.length){ const d = path.join(out, name); mkdirSync(d, { recursive: true }); r.imgs.forEach((s, i) => writeFileSync(path.join(d, String(i).padStart(3, '0') + '.jpg'), Buffer.from(s.split(',')[1], 'base64'))); }
    console.log(`${name}: top ${r.top} m/s, slip ${r.slip} f${r.at[0] ?? '-'}, under ${r.under} f${r.at[1] ?? '-'}, hips ${r.hips.join('..')}, lean ${r.lean.join('..')}, ${E.YAW ? 'yaw ' + r.yaw.join(' ') + ', ' : ''}pops ${r.pops.length}${r.pops.slice(0, 4).map(o => ` [${o[0]} f${o[1]} ${o[2]}>${o[3]}]`).join('')}`);
  }
  } finally { await browser.close(); }
}));
if (E.JSON) writeFileSync(E.JSON, JSON.stringify(rows.sort((a,b)=>[a.hero,a.form,a.case].join(':').localeCompare([b.hero,b.form,b.case].join(':'))), null, 2));

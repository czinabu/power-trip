// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ABILITY CARD CLIPS — films the short looping clips on the ability cards (data/ability-cards.js) in the BUILT game, on a
// held clock (1/60 s a frame), so every clip is smooth however slow the machine is: the hero on a real map, a few foes, the
// power's own key pressed, and a camera set for that clip. The clips themselves are listed in ability-clips.mjs.
//   npm run build && node tools/shots/ability-cards.mjs            every clip (about 40 minutes without a graphics card)
//   ONLY=pull,t-ion picks some · HERO=mando one hero's · OUT=<dir> writes somewhere else (default public/abilities/)
//   STILLS=4 a quick look: that many frames of each clip in one strip (<OUT>/<clip>.jpg), no clip written
//   DIST=<an index.html> films another build · CHROMIUM=<a browser> · Q=<quality: lower is better and bigger, 40>
// Run it again whenever the heroes, their moves or the effects change. Needs ffmpeg with VP9 to pack them.
import { chromium } from 'playwright';
import { execFileSync } from 'child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, statSync } from 'fs';
import { tmpdir } from 'os';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { CLIPS, STAGES } from './ability-clips.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), E = process.env;
const OUT = path.resolve(E.OUT || path.join(root, 'public/abilities')), STILLS = +(E.STILLS || 0);
const W = 640, H = 360, EVERY = 2;   // every second frame of 60: 30 a second
const only = E.ONLY && E.ONLY.split(',');
if (only) for (const id of only) if (!CLIPS[id]) throw new Error('no such clip: ' + id);
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const hero of ['jedi', 'mando', 'trooper']){
  const list = Object.entries(CLIPS).filter(([id, C]) => C.hero === hero && (!only || only.includes(id)) && (!E.HERO || E.HERO === hero));
  if (list.length) await film(hero, list);
}
await browser.close();

async function film(hero, list){
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(() => {
    const real = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
    let held = null, q = [];
    navigator.getGamepads = () => [];
    Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 });   // (the Jedi's clothes move as they do on a good computer: src/player/model/newman/clothes.js)
    performance.now = () => held == null ? real() : held;
    window.requestAnimationFrame = f => { if (held == null) return raf(f); q.push(f); return q.length; };
    window.__hold = () => { held = real(); };
    window.__step = () => { held += 1000 / 60; const run = q; q = []; for (const f of run) f(held); };
    const S = { jpt_quality: 'high', sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: 'room' };
    for (const h of ['jedi', 'mando', 'trooper']) S['sw_camp_' + h] = S['sw_trained_' + h] = '1';
    for (const k in S) localStorage.setItem(k, S[k]);
    Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
  });
  await page.goto(pathToFileURL(path.resolve(E.DIST || path.join(root, 'dist/index.html'))).href);
  await page.waitForFunction(h => window.GAME && GAME.G && document.getElementById('hero-' + h), hero, { timeout: 90000 });
  await page.evaluate(h => { document.getElementById('hero-' + h).click(); document.getElementById('mode-sandbox').click(); }, hero);
  for (let i = 0; i < 80 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
    await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(1200);
  await page.evaluate(() => __hold());
  await page.waitForTimeout(300);
  await page.evaluate(director);
  for (const [id, C] of list){
    const t0 = Date.now(), S = { ...STAGES[C.stage], ...C };
    await page.evaluate(o => __stage(o), S);
    const n = Math.round(C.secs * 60 / EVERY), keep = STILLS ? new Set(Array.from({ length: STILLS }, (_, i) => Math.floor((i + 0.5) * n / STILLS))) : null;
    const dir = mkdtempSync(path.join(tmpdir(), 'clip-')), frames = [];
    for (let i = 0; i < n; i++){
      const jpg = await page.evaluate(([k, draw]) => __take(k, draw), [EVERY, !keep || keep.has(i)]);
      if (!jpg) continue;
      const f = path.join(dir, String(frames.length).padStart(3, '0') + '.jpg');
      writeFileSync(f, Buffer.from(jpg.split(',')[1], 'base64')); frames.push(f);
    }
    const out = path.join(OUT, id + (STILLS ? '.jpg' : '.webm')), src = ['-y', '-loglevel', 'error', '-framerate', String(60 / EVERY), '-i', path.join(dir, '%03d.jpg')];
    execFileSync('ffmpeg', STILLS ? [...src, '-vf', `tile=${frames.length}x1`, '-frames:v', '1', '-q:v', '3', out]
      : [...src, '-c:v', 'libvpx-vp9', '-crf', String(E.Q || 40), '-b:v', '0', '-pix_fmt', 'yuv420p', '-row-mt', '1', '-cpu-used', '2', '-an', out]);
    rmSync(dir, { recursive: true, force: true });
    console.log(`${id}: ${frames.length} frames, ${Math.round(statSync(out).size / 1024)} KB, ${Math.round((Date.now() - t0) / 1000)} s${errs.length ? '  ERRORS ' + [...new Set(errs)].slice(0, 2).join(' | ') : ''}`);
    errs.length = 0;
  }
  await page.close();
}

/* in the page: sets a clip's stage, then steps the game a few frames at a time and draws the last through the clip's camera */
function director(){
  const { G, player: p, camera, gfx, enemies } = GAME, V = p.group.position.constructor;
  GAME.shared.lockFallback = true;
  const draw = gfx.composer.render.bind(gfx.composer); gfx.composer.render = () => {};
  const NAMED = { shift: 'Shift', space: ' ', ctrl: 'Control' };
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: NAMED[k] || k, bubbles: true }));
  const btn = (b, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
  const press = (k, on) => k === 'lmb' ? btn(0, on) : k === 'rmb' ? btn(2, on) : key(k, on);
  let S = null, at = null, home = null, f = 0, ups = [], cam = null, turn = null;
  // side is to the hero's right, ahead the way they faced as the clip began
  const place = (o, side, up, ahead) => new V(o.x + home.fx * ahead - home.fz * side, o.y + up, o.z + home.fz * ahead + home.fx * side);
  const act = (w) => {
    const [what, a, b] = w.split(':');
    if (what === 'tap'){ press(a, true); ups.push([f + (+b || 4), a]); }
    else if (what === 'down') press(a, true); else if (what === 'up') press(a, false);
    else if (what === 'turn') turn = { from: G.yaw, by: +a * Math.PI / 180, t0: f, n: +b };   // the aim swept round, degrees over frames
    else if (what === 'pitch') G.pitch = +a;
    else if (what === 'hurt') p.hp = +a;
    else if (what === 'fell') GAME.squad.hurtAlly(GAME.squad.allies[+a], 9999);
  };
  const step = () => {
    p.lastHurt = -99; if (!S || !S.pays){ p.force = 100; p.stam = 100; } if (p.jetMax) p.jet = p.jetMax;
    G.paused = false;
    __step();
  };
  // his clothes are worked out on a thread of their own, which keeps to no held clock: it gets the time it needs after every step
  const clothed = async () => { const C = p.man && p.man.clothes; for (let i = 0; C && i < 400 && (C.busy || !C.ready); i++) await new Promise(r => setTimeout(r, 2)); };
  window.__stage = async (o) => {
    S = null; turn = null; ups = [];
    for (const k of ['w', 'a', 's', 'd', 'space', 'shift', 'f', 'c', 'x', 'r', 'v', 'q', 'g', 'z', 'lmb', 'rmb']) press(k, false);
    GAME.startSandbox(); G.paused = false;   // (a fresh visit: nothing of the last clip's left lying about)
    for (let i = GAME.squad.allies.length; i > (o.squad || 0); i--) GAME.squad.dismissSquadmate();
    if (GAME.arena().layout !== o.map) GAME.buildArena(GAME.mapLevels()[o.map]);
    if (o.look){ const L = JSON.stringify({ [G.hero]: o.look }); localStorage.setItem('sw_look', L); localStorage.setItem('sw_look_kept', L); } else localStorage.removeItem('sw_look');
    GAME.restyle();
    G.sandboxGod = true; G.camStyle = undefined; G.sbForceLevel = o.level || null;
    GAME.sandboxKitAll(false); for (const k of o.kit || []) GAME.setSandboxKit(k, true);
    if (G.hero === 'jedi'){ const form = o.form || 'niman'; GAME.setLoadout([form, null, null]); GAME.switchStance(form, true); G.stanceCd = 0; }
    if (o.weapon) GAME.switchWeapon(o.weapon);
    for (const k in p.cds) p.cds[k] = 0;
    const [x, z, deg] = o.at, yaw = deg * Math.PI / 180;
    home = { fx: Math.sin(yaw), fz: Math.cos(yaw) };
    const stand = () => { p.group.position.x = x; p.group.position.z = z; p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); G.yaw = p.faceYaw = yaw; G.pitch = o.pitch ?? 0.1; };
    stand();
    while (GAME.squad.allies.length < (o.squad || 0)) GAME.squad.addSquadmate();
    for (let i = 0; i < 100; i++){ step(); stand(); await clothed(); }
    at = p.group.position.clone();
    for (const [type, side, ahead, how = {}] of o.foes || []){
      const q = place(at, side, 0, ahead);
      GAME.spawnEnemy(type, q.clone()); const e = enemies[enemies.length - 1];
      e.group.position.x = q.x; e.group.position.z = q.z; e.dummy = !how.live; e.home = { x: q.x, z: q.z }; e.group.rotation.y = Math.atan2(at.x - q.x, at.z - q.z);
      if (how.hp) e.hp = e.maxHp = how.hp;
    }
    // the crosshair rests on `mark` (the middle of the foes, when the clip doesn't say)
    const F = o.foes || [], mark = o.mark || (F.length ? [F.reduce((s, q) => s + q[1], 0) / F.length, 1.2, F.reduce((s, q) => s + q[2], 0) / F.length] : null), m = mark && place(at, ...mark);
    let yw = yaw, pt = o.pitch ?? 0.1;
    for (let i = 0; i < 90; i++){
      step(); stand(); G.yaw = yw; G.pitch = pt; await clothed();
      if (!m) continue;
      // (the Jedi's crosshair is cast from himself, along the way the view looks; the others' from the lens: player/aim.js)
      const from = G.hero === 'jedi' ? place(p.group.position, 0, GAME.CFG.camera.ja.aimHeight, 0) : camera.position;
      const to = m.clone().sub(from).normalize(), is = new V(0, 0, -1).applyQuaternion(camera.quaternion);
      const dy = Math.atan2(to.x, to.z) - Math.atan2(is.x, is.z);
      yw += Math.atan2(Math.sin(dy), Math.cos(dy)) * 0.15; pt -= (Math.asin(to.y) - Math.asin(is.y)) * 0.15;
    }
    (o.squadAt || []).forEach(([side, ahead], i) => { const m = GAME.squad.allies[i]; if (m) m.group.position.copy(place(at, side, 0, ahead)); });
    if (GAME.words) GAME.words.clear();
    G.sandboxGod = !!o.god; S = o; f = 0; cam = null;
  };
  const frame = () => {   // where the clip's camera is now: it goes with the hero as far as `follow` says, softly
    const now = p.group.position, F = S.follow || [0, 0], u = Math.min(1, f / (S.secs * 60)), e = u * u * (3 - 2 * u);
    const go = new V((now.x - at.x) * F[0], (now.y - at.y) * F[1], (now.z - at.z) * F[0]);
    if (!cam) cam = go.clone(); else cam.lerp(go, 0.14);
    const mix = (a, b) => b ? a.map((v, i) => v + (b[i] - v) * e) : a, o = at.clone().add(cam);
    return { eye: place(o, ...mix(S.cam, S.camTo)), to: place(o, ...mix(S.aim, S.aimTo)) };
  };
  window.__take = async (n, shoot) => {
    let v;
    for (let i = 0; i < n; i++){
      for (const [t, w] of S.do || []) if (t === f) act(w);
      for (const u of ups) if (u[0] === f) press(u[1], false);
      if (turn){ const u = Math.min(1, (f - turn.t0) / turn.n); G.yaw = turn.from + turn.by * u * u * (3 - 2 * u); if (u === 1) turn = null; }
      step(); f++; v = frame(); await clothed();
    }
    if (!shoot) return null;
    const was = [camera.position.clone(), camera.quaternion.clone(), camera.fov], shut = [];
    const hide = (o) => { if (o && o.visible){ o.visible = false; shut.push(o); } };
    for (const e of enemies) hide(e.hpBar);
    for (const m of GAME.squad.allies){ hide(m.tag); hide(m.bar); }
    camera.position.copy(v.eye); camera.up.set(0, 1, 0); camera.lookAt(v.to); camera.fov = S.fov || 34; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    draw();
    const jpg = gfx.renderer.domElement.toDataURL('image/jpeg', 0.95);
    for (const o of shut) o.visible = true;
    camera.position.copy(was[0]); camera.quaternion.copy(was[1]); camera.fov = was[2]; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    return jpg;
  };
}

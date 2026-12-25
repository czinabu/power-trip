// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SWING CHECK (testing only) — plays every lightsaber form's cuts on the Blender body, standing and on the move, on a
// held clock (a fixed 1/30 s a frame), and measures each frame:
//   · blade: how deep any lit blade sinks into the skinned body (the hands holding it left out)
//   · arm:   how deep a forearm or hand sinks into the trunk, the head or the legs (or the other arm's upper half)
//   · pops:  a joint (shoulder, elbow, wrist, chest, torso, hips) or the blade turning far faster on one frame than on
//            the frames round it: a snap the eye reads as a broken joint
// and prints the worst of each per form, grip, build and move (JSON=<file> writes every event).
//   npm run build && node tools/shots/swing-check.mjs [builds] [sets] [moves]
//   builds: comma list of lean,standard,broad (default all) · sets: comma list of <form>[:<grip>] (grip: regular |
//   reverse | mixed, for Niman and Jar'Kai; default every form in every grip it has) · moves: see MOVE below
//   SHOTS=<dir> also films every frame, two views (to <dir>/<build>-<form>-<grip>-<move>/NNN.jpg and NNNb.jpg): VIEW=0..1
//   turns the camera round the hero, VIEW2=<turn>|top the second view, DIST_CAM=<metres> films close on the chest, W=<px>.
//   FRAMES=1 prints every frame (with each wrist and elbow in chest space), POPS=1 every snap, DIST=<an index.html>
//   checks another build, CHROMIUM=<a chromium>. Each form's line: the deepest blade and arm (cm, which part into which, how many frames over
//   2 / 1.5 cm, and where in the swing), and the snaps.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BUILDS = (process.argv[2] || 'lean,standard,broad').split(',');
const ALL = ['shiicho', 'makashi', 'soresu', 'ataru', 'niman', 'niman:reverse', 'djemso', 'shien', 'juyo', 'vaapad', 'staff', 'jarkai', 'jarkai:reverse', 'jarkai:mixed'];
const SETS = (process.argv[3] || ALL.join(',')).split(',').map(s => { const [f, g] = s.split(':'); return { form: f, grip: g || 'regular' }; });
const FPS = 30, STEP = 1000 / FPS, SHOTS = process.env.SHOTS, VIEW = +(process.env.VIEW || 0.12);
// each move: [keys held through it, view pitch, presses, linked in rhythm]. The moving ones hold the keys the whole time
const MOVE = {
  string: [[], 0.2, 3, true], right: [['d'], 0.2, 2, false], left: [['a'], 0.2, 2, false], low: [['a'], 0.7, 2, false],
  highL: [['a'], -0.05, 2, false], highR: [['d'], -0.05, 2, false], highDL: [['w', 'a'], -0.05, 2, false], highDR: [['w', 'd'], -0.05, 2, false], highF: [['w'], -0.05, 2, false], highUL: [['s', 'a'], -0.05, 2, false], highUR: [['s', 'd'], -0.05, 2, false],
  lowR: [['d'], 0.7, 2, false], lowDL: [['w', 'a'], 0.7, 2, false], lowDR: [['w', 'd'], 0.7, 2, false], lowUL: [['s', 'a'], 0.7, 2, false], lowUR: [['s', 'd'], 0.7, 2, false],   // (aimed at the head and the legs, round the clock)
  stab: [['w'], 0.7, 2, false], fwd: [['w'], 0.2, 2, false], diagL: [['w', 'a'], 0.2, 2, false], diagR: [['w', 'd'], 0.2, 2, false], spin: [[], 0.2, 2, true],
  run: [['w'], 0.2, 3, true, true], strafeR: [['d'], 0.2, 3, true, true], strafeL: [['a'], 0.2, 3, true, true], back: [['s'], 0.2, 3, true, true],
  sprint: [['w', 'Shift'], 0.2, 3, true, true],
  guard: [[], 0.2, 0, false],   // (no cut: the form's ready guard, standing)
};
const MOVES = (process.argv[4] || Object.keys(MOVE).join(',')).split(',');
const events = [], summary = [], TIME = [0, 0, 0];

for (const build of BUILDS) for (const page0 of ['regular', 'reverse', 'mixed']){
  const sets = SETS.filter(s => s.grip === page0);
  if (!sets.length) continue;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: +(process.env.W || 420), height: +(process.env.W || 420) } });
  await page.addInitScript(([grip, build]) => {
    const real = performance.now.bind(performance), rRAF = window.requestAnimationFrame.bind(window);
    let frozen = null, queue = [];
    performance.now = () => frozen == null ? real() : frozen;
    window.requestAnimationFrame = cb => { if (frozen == null) return rRAF(cb); queue.push(cb); return queue.length; };
    window.__freeze = () => { frozen = real(); };
    window.__step = ms => { frozen += ms; const q = queue; queue = []; for (const cb of q) cb(frozen); };
    try {
      localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_camp_jedi', '1'); localStorage.setItem('sw_trained_jedi', '1');
      localStorage.setItem('sw_sabergrip', grip === 'reverse' ? 'reverse' : 'regular'); localStorage.setItem('sw_dualgrip', grip === 'reverse' ? '2' : grip === 'mixed' ? '1' : '0');
      localStorage.setItem('sw_look', JSON.stringify({ jedi: { build } }));
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('shots', 'NotSupportedError')); };
  }, [page0, build]);
  page.on('pageerror', e => console.log('page error', e.message));
  if (process.env.FRAMES) await page.addInitScript(() => { window.__dbg = true; });
  await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href);
  const run = ms => page.waitForTimeout(ms);
  await page.waitForFunction(() => window.GAME && window.GAME.G && document.getElementById('hero-jedi'), null, { timeout: 90000 });
  await page.evaluate(() => { document.getElementById('hero-jedi').click(); document.getElementById('mode-sandbox').click(); });
  for (let i = 0; i < 30 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
    await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const b = document.querySelector(s); if (b && b.offsetParent) b.click(); } });
    await run(500);
  }
  await run(6000);
  await page.evaluate(grip => { GAME.G.saberGrip = grip === 'reverse' ? 'reverse' : 'regular'; for (const e of GAME.enemies) e.hp = 0; window.__freeze(); }, page0);

  // the probe, set up once the hero is built
  await page.evaluate(() => {
    const p = GAME.player, R = p.rig, T = GAME.camera.position.constructor;
    let body = null;
    p.vis.traverse(o => { if (o.isSkinnedMesh && o.skeleton.bones.length > 40 && (!body || o.geometry.attributes.position.count > body.geometry.attributes.position.count)) body = o; });
    // name every skin bone from the rig
    const names = new Map();
    const put = (o, n) => { if (o) names.set(o, n); };
    for (const k of ['hips', 'torso', 'chest', 'neck', 'head']) put(R[k], k);
    for (const s of ['L', 'R']){
      for (const j of ['sh', 'el', 'wr']) put(R['arm' + s][j], 'arm' + s + j);
      for (const j of ['hip', 'knee', 'ank', 'toe']) put(R['leg' + s][j], 'leg' + s + j);
      for (const [n, g] of Object.entries(R['arm' + s].wr.userData.bodyFingers || {})) put(g, n);
    }
    for (const [n, g] of Object.entries(p.vis.userData.bodyHelpers || {})) put(g, n);
    const bones = body.skeleton.bones, cls = bones.map(b => {
      const n = names.get(b) || '';
      const m = /^arm([LR])(.*)$/.exec(n);
      if (m){ const r = m[2]; return (/^(wr|f\d\d)$/.test(r) ? 'hand' : /^(el|tw1|tw2|elm)$/.test(r) ? 'fore' : 'upper') + m[1]; }
      if (/^leg/.test(n)) return 'leg';
      if (n === 'head' || n === 'neck') return 'head';
      return n ? 'trunk' : 'other';
    });
    const si = body.geometry.attributes.skinIndex, sw = body.geometry.attributes.skinWeight, N = si.count;
    const vcls = new Array(N);
    for (let k = 0; k < N; k++){ const w = {}; for (let j = 0; j < 4; j++){ const c = cls[si.getComponent(k, j)]; w[c] = (w[c] || 0) + sw.getComponent(k, j); } let best = 'other', bw = 0; for (const c in w) if (w[c] > bw){ bw = w[c]; best = c; } vcls[k] = bw > 0.7 ? best : 'mixed'; }
    const nor = body.geometry.attributes.normal, pos = new Float32Array(N * 3), nrm = new Float32Array(N * 3);
    // the skin that's posed each frame: all of the trunk, legs and arms, a third of the head and a quarter of the hands
    const act = []; for (let k = 0; k < N; k++){ const c = vcls[k]; if (c === 'head' ? k % 3 === 0 : /^hand/.test(c) ? k % 4 === 0 : c !== 'other') act.push(k); }
    const v = new T(), u = new T(), w = new T();
    const counts = {}; for (const c of vcls) counts[c] = (counts[c] || 0) + 1;
    window.__probeInfo = { verts: N, posed: act.length, counts, unnamed: bones.filter(b => !names.get(b)).length };
    const SW_MAX = a => a instanceof Uint8Array ? 255 : a instanceof Uint16Array ? 65535 : 1;
    // skin by hand (typed arrays: three's applyBoneTransform is far too slow for every vertex each frame)
    const WS = sw.normalized ? 1 / (SW_MAX(sw.array)) : 1, P0 = body.geometry.attributes.position.array, N0 = nor.array, SI = si.array, SW = sw.array;
    const bm = body.bindMatrix.elements, bmi = body.bindMatrixInverse.elements, M = new Float32Array(16), mw = new Float32Array(16);
    const skin = () => {
      body.skeleton.update();
      const B = body.skeleton.boneMatrices;
      // world = matrixWorld · bindMatrixInverse · Σ w·boneMatrix · bindMatrix
      const W = new p.group.matrixWorld.constructor().multiplyMatrices(body.matrixWorld, body.bindMatrixInverse).elements;
      for (const k of act){
        // the bind-space vertex and normal
        const x = P0[k * 3], y = P0[k * 3 + 1], z = P0[k * 3 + 2], nx = N0[k * 3], ny = N0[k * 3 + 1], nz = N0[k * 3 + 2];
        const bx = bm[0] * x + bm[4] * y + bm[8] * z + bm[12], by = bm[1] * x + bm[5] * y + bm[9] * z + bm[13], bz = bm[2] * x + bm[6] * y + bm[10] * z + bm[14];
        const cx = bm[0] * nx + bm[4] * ny + bm[8] * nz, cy = bm[1] * nx + bm[5] * ny + bm[9] * nz, cz = bm[2] * nx + bm[6] * ny + bm[10] * nz;
        let px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;
        for (let j = 0; j < 4; j++){
          const w = SW[k * 4 + j] * WS; if (!w) continue;
          const o = SI[k * 4 + j] * 16;
          px += w * (B[o] * bx + B[o + 4] * by + B[o + 8] * bz + B[o + 12]); py += w * (B[o + 1] * bx + B[o + 5] * by + B[o + 9] * bz + B[o + 13]); pz += w * (B[o + 2] * bx + B[o + 6] * by + B[o + 10] * bz + B[o + 14]);
          qx += w * (B[o] * cx + B[o + 4] * cy + B[o + 8] * cz); qy += w * (B[o + 1] * cx + B[o + 5] * cy + B[o + 9] * cz); qz += w * (B[o + 2] * cx + B[o + 6] * cy + B[o + 10] * cz);
        }
        pos[k * 3] = W[0] * px + W[4] * py + W[8] * pz + W[12]; pos[k * 3 + 1] = W[1] * px + W[5] * py + W[9] * pz + W[13]; pos[k * 3 + 2] = W[2] * px + W[6] * py + W[10] * pz + W[14];
        // (the world matrix is mirrored on x: a normal through it is still its plain linear part, with the determinant's sign)
        let ex = W[0] * qx + W[4] * qy + W[8] * qz, ey = W[1] * qx + W[5] * qy + W[9] * qz, ez = W[2] * qx + W[6] * qy + W[10] * qz;
        const l = Math.hypot(ex, ey, ez) || 1;
        nrm[k * 3] = ex / l; nrm[k * 3 + 1] = ey / l; nrm[k * 3 + 2] = ez / l;
      }
    };
    // a hash grid of the posed skin (6 cm cells), built each frame, so a point only looks at the skin round it
    const CELL = 0.06, grid = new Map(), coarse = new Set(), ck = (a, b, c) => (a + 512) * 1048576 + (b + 512) * 1024 + (c + 512);
    const TARGET = { trunk: 1, head: 1, leg: 1, upperL: 1, upperR: 1 };
    const index = () => {
      grid.clear(); coarse.clear();
      for (const k of act){
        if (!TARGET[vcls[k]]) continue;
        const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2], h = ck(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL));
        let a = grid.get(h); if (!a) grid.set(h, a = []); a.push(k);
        coarse.add(ck(Math.floor(x / 0.2), Math.floor(y / 0.2), Math.floor(z / 0.2)));
      }
    };
    // how deep point (x,y,z) sits inside the nearest skin vertex of the classes `ok` within 18 cm (0 = outside), and that class
    const inside = (x, y, z, ok) => {
      if (!coarse.has(ck(Math.floor(x / 0.2), Math.floor(y / 0.2), Math.floor(z / 0.2)))) return [0, ''];
      let bd = 1e9, bk = -1;
      const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), cz = Math.floor(z / CELL);
      for (let r = 0; r <= 3 && bk < 0 || r <= 1; r++){
        for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++){
          if (Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) !== r) continue;
          const L = grid.get(ck(cx + a, cy + b, cz + c)); if (!L) continue;
          for (const k of L){ if (!ok[vcls[k]]) continue; const dx = x - pos[k * 3], dy = y - pos[k * 3 + 1], dz = z - pos[k * 3 + 2], d = dx * dx + dy * dy + dz * dz; if (d < bd){ bd = d; bk = k; } }
        }
        if (bk >= 0 && r >= 1) break;
      }
      if (bk < 0) return [0, ''];
      const dep = -((x - pos[bk * 3]) * nrm[bk * 3] + (y - pos[bk * 3 + 1]) * nrm[bk * 3 + 1] + (z - pos[bk * 3 + 2]) * nrm[bk * 3 + 2]);
      return [dep > 0 ? dep : 0, vcls[bk]];
    };
    const cores = node => { const out = []; if (node) node.traverse(m => { if (m.isMesh && m.geometry && /^(Cylinder|Box)Geometry$/.test(m.geometry.type) && (m.geometry.parameters.height || 0) >= 1) out.push(m); }); return out; };
    const shown = (m) => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; };
    const BODYCLS = { trunk: 1, head: 1, leg: 1, mixed: 0 };
    const FOR = s => ({ trunk: 1, head: 1, leg: 1, ['upper' + (s === 'L' ? 'R' : 'L')]: 1, ['fore' + (s === 'L' ? 'R' : 'L')]: 0 });
    const JOINTS = [['chest', R.chest], ['torso', R.torso], ['hips', R.hips], ['shR', R.armR.sh], ['elR', R.armR.el], ['wrR', R.armR.wr], ['shL', R.armL.sh], ['elL', R.armL.el], ['wrL', R.armL.wr]];
    window.__skinCheck = () => {   // the hand skinning against three's, on a few vertices (cm)
      skin(); let worst = 0; const v = new T();
      for (let i = 0; i < act.length; i += 997){ const k = act[i]; v.fromBufferAttribute(body.geometry.attributes.position, k); body.applyBoneTransform(k, v); v.applyMatrix4(body.matrixWorld); worst = Math.max(worst, Math.hypot(v.x - pos[k * 3], v.y - pos[k * 3 + 1], v.z - pos[k * 3 + 2])); }
      return worst * 100;
    };
    window.__measure = () => {
      p.group.updateMatrixWorld(true);
      const t0 = Date.now(); skin(); const t1 = Date.now(); index(); const t2 = Date.now();
      const out = { k: p.swing ? +(p.swing.t / p.swing.dur).toFixed(2) : -1, cut: p.swing ? p.swing.pat && p.swing.pat.id : null };
      // the blades: every lit core in a hand, sampled along its length, the part within 14 cm of either fist left out
      const wR = R.armR.wr.getWorldPosition(new T()), wL = R.armL.wr.getWorldPosition(new T());
      let bd = 0, bc = '', tip = null;
      const nodes = [p.saberHand, p.offSaber && p.offSaber.node.visible && !p.offAway ? p.offSaber.node : null].filter(Boolean);
      for (const nd of nodes) for (const m of cores(nd)){
        if (!shown(m)) continue;
        const h = m.geometry.parameters.height;
        for (let s = -0.5; s <= 0.5001; s += 0.04){
          const q = new T(0, s * h, 0); m.localToWorld(q);
          if (q.distanceTo(wR) < 0.16 || q.distanceTo(wL) < 0.16) continue;
          const [d, c] = inside(q.x, q.y, q.z, BODYCLS);
          if (d > bd){ bd = d; bc = c; }
        }
        if (!tip && nd === p.saberHand){ tip = new T(0, 0.5 * h, 0); m.localToWorld(tip); }
      }
      const t3 = Date.now();
      out.blade = +(bd * 100).toFixed(1); out.bladeAt = bc;
      // the forearms and hands: every 3rd vertex against the trunk, head, legs and the other upper arm
      let ad = 0, ac = '', ak = -1;
      for (const s of ['L', 'R']){
        const ok = FOR(s);
        for (const k of act){
          if (vcls[k] !== 'fore' + s && vcls[k] !== 'hand' + s) continue;
          const [d, c] = inside(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], ok);
          if (d > ad){ ad = d; ac = vcls[k] + '>' + c; ak = k; }
        }
      }
      const t4 = Date.now();
      out.arm = +(ad * 100).toFixed(1); out.armAt = ac;
      if (window.__dbg){
        const inv = R.chest.matrixWorld.clone().invert(), cs = q => q.applyMatrix4(inv).toArray().map(x => x.toFixed(2)).join(',');
        out.dbg = 'vert ' + (ak >= 0 ? cs(new T(pos[ak * 3], pos[ak * 3 + 1], pos[ak * 3 + 2])) : '-') + ' wrL ' + cs(R.armL.wr.getWorldPosition(new T())) + ' elL ' + cs(R.armL.el.getWorldPosition(new T())) + ' wrR ' + cs(R.armR.wr.getWorldPosition(new T())) + ' twist ' + R.chest.rotation.y.toFixed(2) + ' torsoY ' + R.torso.rotation.y.toFixed(2);
      }
      // the joints' turns (each against the group, so a whole-body turn counts once, at the hips) and the blade tip
      const gq = p.group.getWorldQuaternion(new p.group.quaternion.constructor()).invert();
      out.q = JOINTS.map(([, o]) => { const q = o.getWorldQuaternion(new p.group.quaternion.constructor()).premultiply(gq); return [q.x, q.y, q.z, q.w].map(x => +x.toFixed(4)); });
      if (tip){ p.group.worldToLocal(tip); out.tip = tip.toArray().map(x => +x.toFixed(3)); }
      out.ms = [t1 - t0, t2 - t1, t3 - t2, t4 - t3, Date.now() - t4];
      return out;
    };
    window.__JOINTS = JOINTS.map(j => j[0]);
  });
  const info = await page.evaluate(() => [{ ...window.__probeInfo, skinErrCm: window.__skinCheck() }, window.__JOINTS]);
  console.log(build, page0, JSON.stringify(info[0]));
  const JN = info[1];

  async function frame(file){
    const t0 = Date.now();
    await page.evaluate(ms => { GAME.player.stam = 999; GAME.player.force = 999; window.__step(ms); }, STEP);
    const t1 = Date.now();
    const m = await page.evaluate(() => window.__measure());
    TIME[0] += t1 - t0; TIME[1] += Date.now() - t1; TIME[2]++; if (process.env.TIMING && TIME[2] % 50 === 0) console.log('in-page ms', m.ms);
    if (file){
      // two views side by side: VIEW (default: in front, a little to the weapon side) and a quarter turn round to his off side
      const imgs = [];
      for (const view of [VIEW, process.env.VIEW2 === 'top' ? 'top' : VIEW + +(process.env.VIEW2 || 0.3)]) imgs.push(await page.evaluate(view => {
        const p = GAME.player, g = p.group, c = GAME.camera, keep = { p: c.position.clone(), q: c.quaternion.clone() };
        const ry = p.vis.getWorldDirection(c.position.clone()).angleTo ? Math.atan2(...(() => { const d = p.vis.getWorldDirection(c.position.clone()); return [d.x, d.z]; })()) - Math.PI * 2 * view[0] : 0;
        const D = view[1] || 4.4, at = p.rig.chest.getWorldPosition(c.position.clone());
        if (view[0] === 'top'){ c.position.set(at.x, at.y + 1.6, at.z + 0.01); c.lookAt(at.x, at.y - 0.3, at.z); }
        else if (view[1]){ c.position.set(at.x + Math.sin(ry) * D, at.y + 0.2, at.z + Math.cos(ry) * D); c.lookAt(at.x, at.y - 0.15, at.z); }
        else { c.position.set(g.position.x + Math.sin(ry) * D, g.position.y + 1.3, g.position.z + Math.cos(ry) * D); c.lookAt(g.position.x, g.position.y + 0.95, g.position.z); }
        c.fov = 40; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.updateMatrixWorld();
        GAME.gfx.composer.render();
        const d = GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.85);
        c.position.copy(keep.p); c.quaternion.copy(keep.q); c.updateMatrixWorld();
        return d;
      }, [view, +(process.env.DIST_CAM || 0)]));
      const img = imgs[0];
      writeFileSync(file.replace(/\.jpg$/, 'b.jpg'), Buffer.from(imgs[1].split(',')[1], 'base64'));
      writeFileSync(file, Buffer.from(img.split(',')[1], 'base64'));
    }
    return m;
  }
  const key = (k, on) => page.evaluate(([k, on]) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: k === 'Shift' ? 'ShiftLeft' : 'Key' + k.toUpperCase(), shiftKey: k === 'Shift' && on })), [k, on]);
  const attack = () => page.evaluate(() => { GAME.player.atkHeld = false; GAME.tryAttack(); });
  const dur = () => page.evaluate(() => GAME.player.swing ? GAME.player.swing.dur : 0.6);
  const swinging = () => page.evaluate(() => GAME.player.atkT > 0);

  for (const { form, grip } of sets){
    await page.evaluate(f => { GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); GAME.G.stanceCd = 0; }, form);
    if (await page.evaluate(() => !!GAME.player.unlit)){ await key('5', true); await key('5', false); }
    for (let i = 0; i < 40; i++) await frame();
    for (const move of MOVES){
      const [held, pitch, presses, rhythm, hold] = MOVE[move];
      await page.evaluate(pitch => { const p = GAME.player; p.group.position.set(0, 0, -10); p.vel.set(0, 0, 0); p.moveVel && p.moveVel.set(0, 0, 0); p._spinT = -99; p.cutStr = null; p.lastCut = null; GAME.G.yaw = 0; GAME.G.pitch = pitch; }, pitch);
      for (let i = 0; i < 30; i++) await frame();
      const dir = SHOTS && path.join(SHOTS, `${build}-${form}-${grip}-${move}`);
      if (dir) mkdirSync(dir, { recursive: true });
      const F = []; let n = 0;
      const shot = async () => { F.push(await frame(dir && path.join(dir, String(n).padStart(3, '0') + '.jpg'))); n++; };
      if (hold){ for (const k of held) await key(k, true); for (let i = 0; i < 14; i++) await shot(); }
      else for (let i = 0; i < 4; i++) await shot();
      const press = async () => { if (!hold) for (const k of held) await key(k, true); await attack(); if (!hold) for (const k of held) await key(k, false); };
      for (let i = 0; i < presses; i++){
        if (!rhythm || i === 0){ await press(); if (!rhythm) await page.evaluate(() => { GAME.player._spinT = GAME.G.gt; }); }
        const f = Math.round((await dur()) * FPS * (rhythm && i < presses - 1 ? 0.62 : 1));
        for (let j = 0; j < f; j++) await shot();
        if (rhythm && i < presses - 1) await press();
        else for (let j = 0; j < 40 && await swinging(); j++) await shot();
      }
      if (hold) for (const k of held) await key(k, false);
      for (let i = 0; i < 10; i++) await shot();
      // pops: a joint's turn this frame against its turns on the frames round it
      const ang = (a, b) => { const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]); return 2 * Math.acos(Math.min(1, d)) * 57.3; };
      const pops = [];
      for (let j = 0; j < JN.length + 1; j++){
        const sp = [];
        for (let i = 1; i < F.length; i++){
          if (j < JN.length) sp.push(ang(F[i].q[j], F[i - 1].q[j]));
          else { const a = F[i].tip, b = F[i - 1].tip; sp.push(a && b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 100 / 4 : 0); }   // (blade tip: cm/frame ÷ 4, to read on the degree scale)
        }
        for (let i = 2; i < sp.length - 2; i++){
          const around = Math.max((sp[i - 2] + sp[i - 1]) / 2, (sp[i + 1] + sp[i + 2]) / 2);
          const jerk = sp[i] - around;
          if (sp[i] > 9 && sp[i] > 2.2 * around) pops.push({ j: JN[j] || 'tip', f: i + 1, k: F[i + 1].k, cut: F[i + 1].cut, speed: +sp[i].toFixed(1), around: +around.toFixed(1), jerk: +jerk.toFixed(1) });
        }
      }
      const bw = F.reduce((a, f) => f.blade > a.blade ? f : a, { blade: 0 }), aw = F.reduce((a, f) => f.arm > a.arm ? f : a, { arm: 0 });
      const bladeFrames = F.filter(f => f.blade > 2).length, armFrames = F.filter(f => f.arm > 1.5).length;
      const row = { build, form, grip, move, frames: F.length, blade: bw.blade, bladeAt: bw.bladeAt, bladeK: bw.k, bladeCut: bw.cut, bladeFrames, arm: aw.arm, armAt: aw.armAt, armK: aw.k, armCut: aw.cut, armFrames, pops: pops.length, worstPop: pops.sort((a, b) => b.jerk - a.jerk)[0] || null };
      if (process.env.FRAMES) row.perFrame = F.map((f, i) => [i, f.k, f.blade, f.bladeAt, f.arm, f.armAt, f.dbg || ''].join(' '));
      summary.push(row);
      for (const e of pops) events.push({ build, form, grip, move, ...e });
      if (process.env.POPS) for (const e of pops) console.log('  pop', JSON.stringify(e));
      if (process.env.TIMING) console.log('ms/frame step', (TIME[0] / TIME[2]).toFixed(0), 'measure', (TIME[1] / TIME[2]).toFixed(0));
      if (process.env.FRAMES) console.log(row.perFrame.join('\n'));
      console.log(`${build} ${form}/${grip} ${move}: blade ${row.blade}cm@${row.bladeAt}(${row.bladeFrames}f k${row.bladeK} ${row.bladeCut}) arm ${row.arm}cm@${row.armAt}(${row.armFrames}f k${row.armK} ${row.armCut}) pops ${row.pops}${row.worstPop ? ' worst ' + JSON.stringify(row.worstPop) : ''}`);
    }
  }
  await browser.close();
}
if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify({ summary, events }, null, 1));

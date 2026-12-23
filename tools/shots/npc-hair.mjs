// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NPC HAIR (testing only): the units with loose hair (a tail, a braid, long hair) run, stop, turn and take a blast, from
// behind and to the side, off a running dev server (enemies/loosehair.js moves it), and how much of it is ever under what
// they wear (hair-under.js). OFF=1 measures it with the collision off, to compare;
// ONLY=2,5 takes those of UNITS alone;
// CLOSE='{"y":1.3,"fov":4}' looks closer:
//   npx vite --port 5181 &   node tools/shots/npc-hair.mjs <out-dir>        (CHROMIUM=<path> picks the browser)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
const saber = look => ({ t: { model: 'acolyte', color: 0x2a2a30, eye: 0xff3a2a }, o: { look } });
const UNITS = [saber('SERA QUILL'), { t: 'acolyte', o: { face: 5 } }, saber('MASTER VAEL'), saber('THE SEVENTH BLADE'), saber('TAVI 2'), { t: 'acolyte', o: { face: 3 } }, { civ: 'youngling', seed: 4 }, { civ: 'youngling', seed: 2 }, { civ: 'archivist', seed: 3 }, { civ: 'prisoner', seed: 1 }];
if (process.env.ONLY) UNITS.splice(0, UNITS.length, ...UNITS.filter((_, i) => process.env.ONLY.split(',').includes('' + i)));
const out = path.resolve(process.argv[2] || 'shots/npc-hair'); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 330 } });
page.on('pageerror', e => console.log('ERR', e.message));
await page.addInitScript({ path: path.resolve(import.meta.dirname, 'hair-under.js') });
await page.goto((process.env.URL || 'http://localhost:5181') + '/tools/shots/lineup/?row=none');
await page.waitForFunction(() => window.__ready, null, { timeout: 200000 });
const { imgs: shots, stats } = await page.evaluate(async ([units, off, close]) => {
  const { updateUpper } = await import('/src/enemies/upper.js'), { gust, stepWind } = await import('/src/fx/wind.js');
  const VIEW = { turn: 0, eye: [0, close.y ?? 1.9, 9.2], at: [0, close.y ?? 1.85, 0], fov: close.fov || 11, gap: 1.0 };
  __units(units, VIEW, true);
  const os = __items.map(() => ({ state: 'idle' })), imgs = [];
  // each unit's hair (what follows a loose bone) and clothes (what follows no part of the head), by vertex
  const V = os[0] && __items[0].g.position.constructor, v3 = new V(), stats = [];
  const read = g => {
    const u = g.userData, m = u.bodySkin, P = m.geometry.attributes.position, I = m.geometry.attributes.skinIndex, W = m.geometry.attributes.skinWeight, B = m.skeleton.bones, head = new Set(), hair = [], tris = [], seen = new Set();
    u.head.traverse(o => head.add(o));
    const main = i => { let b = 0, w = -1; for (let j = 0; j < 4; j++) if (W.getComponent(i, j) > w){ w = W.getComponent(i, j); b = I.getComponent(i, j); } return B[b]; };
    for (let i = 0; i < P.count; i++){ if (!/^hair/.test(main(i).name)) continue; const k = P.getX(i).toFixed(3) + P.getY(i).toFixed(3) + P.getZ(i).toFixed(3); if (!seen.has(k)){ seen.add(k); hair.push(i); } }
    for (let i = 0; i < P.count; i += 3) if (P.getY(i) > 1.35 && ![0, 1, 2].some(k => head.has(main(i + k)))) tris.push([i, i + 1, i + 2]);
    return { m, u, hair, tris, n: 0, under: 0, deep: 0, worst: 0, at: '' };
  };
  const measure = (S, name) => {
    const inv = S.u.chest.matrixWorld.clone().invert(), at = i => { S.m.getVertexPosition(i, v3); v3.applyMatrix4(S.m.matrixWorld).applyMatrix4(inv); return [v3.x, v3.y, v3.z]; };
    const r = __hairUnder(S.hair.map(at), S.tris.map(t => t.map(at)));
    S.n += r.n; S.under += r.under; S.deep = Math.max(S.deep, r.deep); if (r.under / r.n > S.worst){ S.worst = r.under / r.n; S.at = name; }
  };
  // how fast the ends of its hair move over its head (cm/s), by phase
  const calm = [], drift = (i, u, name) => {
    const C = calm[i] || (calm[i] = { ends: [], by: {} }), c = C.by[name] || (C.by[name] = [0, 0]); let e = 0;
    for (const A of u.strands ? u.strands.hair : []) for (let k = A.P - 1; k < A.count; k += A.P, e++){ const q = new V().fromArray(A.pos, k * 3).applyMatrix4(A.joint.matrixWorld.clone().invert()); if (C.ends[e]){ c[0] += q.distanceTo(C.ends[e]) * 3000; c[1]++; } C.ends[e] = q; }
  };
  let v = 0, z = 0, yaw = 2.5;
  for (let f = 0; f < 150; f++){
    const dt = 1 / 30, run = f >= 15 && f < 60;
    v += ((run ? 7 : 0) - v) * 0.3; z += v * dt; if (f >= 85 && f < 97) yaw += 0.26;
    if (f === 118) for (const { g } of __items) gust({ x: g.position.x + (z + 1.5) * Math.sin(yaw), y: 1, z: (z + 1.5) * Math.cos(yaw) }, 5, 22, 0.45);
    stepWind(dt);
    __items.forEach(({ g }, i) => { const x = g.position.x, pz = g.position.z; g.rotation.y = yaw; g.position.x = x + Math.sin(yaw) * z; g.position.z = Math.cos(yaw) * z; updateUpper(os[i], g, dt, null);
      if (off && g.userData.strands) for (const A of g.userData.strands.hair) A.shell = null;
      const name = f < 15 ? 'stand' : run ? 'run' : f < 85 ? 'stop' : f < 97 ? 'turn' : f < 118 ? 'settle' : 'blast';
      drift(i, g.userData, name);
      if (f % 6 === 5){ g.updateMatrixWorld(true); measure(stats[i] || (stats[i] = read(g)), name); }
      g.position.x = x; g.position.z = pz; });
    if (f % 3 === 0){ VIEW.turn = yaw; imgs.push(__units(units, VIEW, false)); }
  }
  return { imgs, stats: stats.map((S, i) => [S.hair.length, S.tris.length, S.under / S.n, S.worst, S.at, S.deep, Object.entries(calm[i].by).map(([k, [a, n]]) => k + ' ' + (a / n).toFixed(0)).join(' · ')]) };
}, [UNITS, !!process.env.OFF, JSON.parse(process.env.CLOSE || '{}')]);
stats.forEach(([h, t, a, w, at, d, calm], i) => console.log(`${JSON.stringify(UNITS[i].o || UNITS[i]).padEnd(34)} under ${(a * 100).toFixed(2)}% · worst ${(w * 100).toFixed(1)}% (${at}) · deepest ${(d * 100).toFixed(1)} cm · ${h} points, ${t} triangles\n     ends move, cm/s: ${calm}`));
shots.forEach((s, i) => writeFileSync(path.join(out, String(i).padStart(3, '0') + '.jpg'), Buffer.from(s.split(',')[1], 'base64')));
console.log(shots.length + ' frames to ' + out);
await browser.close();

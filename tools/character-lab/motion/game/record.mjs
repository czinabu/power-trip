// THE GAME'S OWN MOVES, WRITTEN DOWN so the lab's body can play them. It opens a built game, plays moves on a held clock and writes where
// every joint of the hero and his blade is, frame by frame. It only looks: nothing in the game is changed.
//   node tools/character-lab/motion/game/record.mjs <dist/index.html> <out.json> <hero> <form or gun, or hands> <move,move...> [all: the place, turn and size of every joint in its parent too, fingers, helpers and skirt with them, to play the move again on the hero himself]
import { chromium } from 'playwright';
import { existsSync, writeFileSync } from 'fs';
import { pathToFileURL } from 'url';
const [dist, out, hero, wear, list, all] = process.argv.slice(2);
/* [frames kept, [[frame, what]...], frames run first, [what to do before them]] at 60 a second. '+w' holds a key, '-w' lets it go, 'tap:x' presses it */
const MOVES = {
  idle: [240, [], 90, ['calm']], ready: [240, [], 60],
  walk: [240, [], 90, ['walk']], run: [240, [], 150, ['+w']], go: [260, [[20, '+w'], [170, '-w']], 0, ['calm']],
  cuts: [250, [[4, 'hit'], [34, 'hit'], [64, 'hit'], [94, 'hit'], [124, 'hit'], [154, 'hit']]],
  sides: [230, [[2, '+a'], [3, 'hit'], [6, '-a'], [50, '+d'], [51, 'hit'], [54, '-d'], [98, '+w'], [99, 'hit'], [102, '-w'], [150, 'hit']]],
  runcut: [200, [[2, 'hit'], [32, 'hit'], [62, 'hit'], [110, '-w']], 80, ['+w']],
  guard: [120, [[6, '+rmb'], [80, '-rmb']]], push: [90, [[6, 'tap:f']]], kick: [90, [[6, 'tap:e']]],
  jump: [130, [[6, 'tap: ']]], runjump: [130, [[10, 'tap: ']], 90, ['+w']], dodge: [90, [[0, '+w'], [4, 'tap:Shift'], [12, '-w']]],
};
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
const p = await b.newPage({ viewport: { width: 160, height: 160 } }); p.on('pageerror', e => console.log('page error', e.message));
await p.addInitScript(() => {
  navigator.getGamepads = () => []; let vt = 0, q = []; performance.now = () => vt; window.requestAnimationFrame = f => { q.push(f); return q.length; }; window.cancelAnimationFrame = () => {};
  const frame = ms => { vt += ms; const run = q; q = []; for (const f of run) f(vt); return run.length; }, pump = setInterval(() => frame(1000 / 60), 16); window.__hold = () => clearInterval(pump); window.__step = () => frame(1000 / 60);
  const S = { jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_sandbox_map: 'grassland' }; for (const h of ['jedi', 'mando', 'trooper']){ S['sw_camp_' + h] = '1'; S['sw_trained_' + h] = '1'; }
  try { for (const k in S) localStorage.setItem(k, S[k]); } catch { /* the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
});
await p.goto(pathToFileURL(dist).href + '?' + hero); await p.waitForFunction(h => window.GAME && GAME.G && document.getElementById('hero-' + h), hero, { timeout: 90000 });
await p.evaluate(h => { const { G } = GAME; GAME.setHero(h); GAME.setSandboxMap('grassland'); GAME.startSandbox(); G.mode = 'play'; G.paused = false; G.skillSelect = false; G.sbMenu = false; }, hero);
await p.waitForTimeout(1200); await p.evaluate(() => __hold()); await p.waitForTimeout(300);
await p.evaluate(([hero, wear, all]) => {
  const { G, player: p, solids, gfx } = GAME, R = p.rig, V = p.group.position.constructor; gfx.composer.render = () => {}; gfx.renderer.render = () => {};
  const key = (k, on) => { document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true })); if (['w', 'a', 's', 'd', 'alt', 'shift', 'control'].includes(k.toLowerCase())) GAME.keys[k.toLowerCase()] = on; }, btn = (k, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: k, bubbles: true }));
  let taps = [], calm = false; const tap = k => { key(k, true); key(k, false); };
  const act = w => { if (w === 'calm') calm = true; else if (w === 'walk'){ p.walking = true; p.sprintOn = false; calm = true; key('w', true); } else if (w === 'hit'){ if (hero === 'jedi') GAME.tryAttack(); else { btn(0, true); taps.push([2, () => btn(0, false)]); } }
    else if (w.endsWith('rmb')) btn(2, w[0] === '+'); else if (w.startsWith('tap:')){ const k = w.slice(4); key(k, true); taps.push([3, () => key(k, false)]); } else key(w.slice(1), w[0] === '+'); };
  const step = () => { if (!p.holstered && !calm) p.lastHurt = G.gt; p.stam = p.force = 100; p.hp = Math.max(p.hp, 1000); for (const c in p.cds) if (c !== 'roll') p.cds[c] = Math.min(p.cds[c], 0.5); G.yaw = 0; __step(); G.yaw = 0; taps = taps.filter(t => { if (--t[0] > 0) return true; t[1](); return false; }); };
  G.unlocked = new Proxy(G.unlocked || {}, { get: (t, k) => t[k] ?? true });
  if (hero === 'jedi'){ if (p.holstered) tap('4'); if (p.unlit) tap('5'); if (wear === 'hands') tap('4'); else { const [form, grip] = wear.split(':'); GAME.setLoadout([form, null, null]); GAME.switchStance(form, true); G.stanceCd = 0; for (let i = 0; i < 30; i++) step(); if (grip) tap('g'); } } else if (wear && wear !== '-') GAME.switchWeapon(wear);
  for (let i = 0; i < 60; i++) step();
  const J = [['hips', R.hips], ['waist', R.waist], ['torso', R.torso], ['chest', R.chest], ['head', R.head]]; for (const s of ['L', 'R']){ const a = R['arm' + s], l = R['leg' + s]; J.push(['sh' + s, a.sh], ['el' + s, a.el], ['wr' + s, a.wr], ['hip' + s, l.hip], ['knee' + s, l.knee], ['ank' + s, l.ank]); }
  const every = new Map(); if (all){ for (const n of ['hips', 'waist', 'torso', 'chest', 'head', 'skirt']) every.set(n, R[n]); for (const s of ['L', 'R']){ for (const k of ['arm', 'leg']) for (const [n, o] of Object.entries(R[k + s])) if (o && o.isObject3D) every.set(`${k}${s}.${n}`, o); for (const [n, o] of Object.entries(R['arm' + s].wr.userData.bodyFingers || {})) every.set(n, o); }
    for (const [n, o] of Object.entries(p.vis.userData.bodyHelpers || {})) every.set(n, o); p.vis.traverse(o => { for (const [n, g] of Object.entries(o.userData.faceJoints || {})) if (!every.has(n)) every.set(n, g); }); }
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  // the blades out in his hands: the long thin cylinders, from their foot to their tip
  const blades = () => { const got = []; for (const [s, a] of [['R', R.armR], ['L', R.armL]]) a.wr.traverse(o => { if (!o.isMesh || !o.geometry.parameters || !/Cylinder|Capsule/.test(o.geometry.type) || !shown(o)) return; const h = o.geometry.parameters.height, r = o.geometry.parameters.radiusTop ?? o.geometry.parameters.radius; if (!(h > 0.45) || r > 0.05) return;
    o.updateWorldMatrix(true, false); const A = o.localToWorld(new V(0, -h / 2, 0)).toArray(), B = o.localToWorld(new V(0, h / 2, 0)).toArray(); if (!got.some(g => g.s === s && Math.hypot(...g.b.map((v, i) => v - B[i])) < 0.15)) got.push({ s, a: A, b: B, n: o.name || o.geometry.type, r }); }); return got; };
  window.__rec = ([n, ev, pre = 0, first = []]) => {
    taps = []; calm = false; for (const k of ['w', 'a', 's', 'd', ' ', 'Shift', 'Control', 'f', 'e']) key(k, false); GAME.keys['alt'] = false; btn(0, false); btn(2, false); GAME.sandboxClear && GAME.sandboxClear(); solids.length = 0; G.sandboxGod = true; p.faceYaw = 0; p.walking = false; p.sprintOn = true; p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0; p.flow = 0;
    for (let i = 0; i < 90; i++) step(); p.group.position.set(0, p.group.position.y, -8); for (const w of first) act(w); for (let i = 0; i < pre; i++) step();
    const F = []; for (let i = 0; i < n; i++){ for (const [at, w] of ev) if (at === i) act(w); step(); p.group.updateMatrixWorld(true); const g = p.group.position; F.push({ m: J.map(([, o]) => o.matrixWorld.elements.filter((_, k) => k % 4 !== 3).map(v => +v.toFixed(5))), g: g.toArray(), v: Math.hypot(p.moveVel.x, p.moveVel.z), yaw: p.group.rotation.y, up: p.grounded ? 0 : 1, id: p.swing && p.atkT > 0 && p.swing.pat ? p.swing.pat.id : '', lock: p._gait?.locks ? p._gait.locks.map(l => l ? 1 : 0) : null, blades: blades(), ...(all ? { l: [...every.values()].flatMap(o => [...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].map(v => +v.toFixed(5))) } : {}) }); }
    return { joints: J.map(o => o[0]), ...(all ? { every: [...every.keys()] } : {}), frames: F };
  };
}, [hero, wear, all]);
const got = {}; for (const m of list.split(',')){ got[m] = await p.evaluate(o => __rec(o), MOVES[m]); const f = got[m].frames; console.log(wear, m, f.length, 'frames, top', Math.max(...f.map(x => x.v)).toFixed(1), 'm/s, blades', [...new Set(f.flatMap(x => x.blades.map(b => b.s + ' ' + b.n)))].join(), 'cuts', [...new Set(f.map(x => x.id))].filter(Boolean).join()); }
writeFileSync(out, JSON.stringify(got)); await b.close();

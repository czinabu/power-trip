// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// POSE AUDIT (testing only) — plays every hero with every weapon through his moves on a held clock (1/60 s a frame), films
// each move as one strip (three views: ahead, side, behind) and measures, frame by frame, what makes a body read as stiff
// or broken:
//   · pops:  a joint turning far faster on one frame than on the frames round it (a snap)
//   · joint: an elbow or knee bent the wrong way or folded shut, a wrist cocked past what a hand can do, an upper arm
//            thrown back past the shoulder's reach, the trunk or the neck wound too far
//   · off hand off the gun: a long gun's free fist away from the barrel (cm)
//   · sunk:  a forearm, hand or gun-arm elbow inside the trunk (cm, against a plain ellipse)
//   npm run build && node tools/shots/pose-audit.mjs <out-dir> <jedi|mando|trooper> [weapons or forms] [moves]
//   DIST=<an index.html> checks another build · FILM=0 only measures · EVERY=<n> keeps every nth frame of a strip ·
//   MOTION=1 writes per-frame root speed/position, actual head world axes, gait phase and locked-ball positions in JSON.
//   The held clock and real movement checks reject frozen audits; the room is used for repeatability.
//   SOLID=1 also measures what sinks into his body (player.solids, model/bodyshape.js): cloth, hair, hands and weapons (cm)
//   TIME=1 also times the game's own work a frame, for a build against another
//   LOOK='{"outerRobe":"on"}' adds customizer picks
//   QUERY='body=before' adds to the page's address · JOINTS=<file> keeps every joint's turn on every frame, with the dice fixed, to hold two runs against each other
//   CELL=<px> · JSON=<file> keeps the numbers · CHROMIUM=<a chromium>
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = process.argv[2], hero = process.argv[3] || 'mando';
const LISTS = {
  jedi: 'shiicho,makashi,soresu,ataru,niman,niman:reverse,djemso,shien,juyo,vaapad,staff,jarkai,jarkai:mixed,jarkai:reverse,hands',
  mando: 'single,dual,carbine,repeater,disruptor,darksaber,fists', trooper: 'rifle,pistols,launcher',
};
/* the moves: a list of [frame, what] — '+w' holds a key, '-w' lets it go, 'tap:x' presses it, and lmb / rmb the buttons.
   [frames filmed, events, frames run first] */
const MOVES = {
  idle:    [60, []],
  walk:    [48, [[0, '+w']], 0, 'walk'],
  run:     [72, [[0, '+w']]],
  strafe:  [60, [[0, '+d'], [0, 'strafe']]],
  back:    [60, [[0, '+s'], [0, 'strafe']]],
  stop:    [60, [[0, '-w']], 60, '+w'],
  turn:    [60, [[0, '-w'], [0, '+s']], 60, '+w'],
  sprint:  [60, [[0, '+w'], [0, '+Shift']]],
  jump:    [90, [[0, 'tap: ']]],
  double:  [100, [[0, 'tap: '], [22, 'tap: ']]],
  runjump: [90, [[0, 'tap: ']], 50, '+w'],
  dodge:   [66, [[0, '+w'], [3, 'tap:Shift'], [8, '-w']]],
  dodgeL:  [66, [[0, '+a'], [3, 'tap:Shift'], [8, '-a']]],
  dodgeB:  [66, [[0, '+s'], [3, 'tap:Shift'], [8, '-s']]],
  guard:   [60, [[4, '+rmb'], [40, '-rmb']]],
  guardwalk: [60, [[0, '+d']], 30, '+rmb'],
  attack:  [150, [[2, 'hit'], [32, 'hit'], [62, 'hit'], [92, 'hit']]],
  cut:     [32, [[1, 'hit']]],   // one cut, and one from each side and straight down
  cutL:    [32, [[0, '+a'], [1, 'hit'], [3, '-a']]],
  cutR:    [32, [[0, '+d'], [1, 'hit'], [3, '-d']]],
  cutD:    [32, [[0, '+w'], [1, 'hit'], [3, '-w']]],
  runattack: [110, [[2, 'hit'], [32, 'hit'], [62, 'hit']], 40, '+w'],
  airattack: [90, [[0, 'tap: '], [14, 'hit']]],
  aim:     [70, [[4, '+rmb'], [44, '-rmb']]],
  fire:    [80, [[4, '+lmb'], [34, '-lmb']]],
  runfire: [80, [[4, '+lmb'], [40, '-lmb']], 40, '+w'],
  backfire: [90, [[4, '+lmb'], [50, '-lmb']], 40, '+s'],
  aimfire: [80, [[10, '+lmb'], [40, '-lmb']], 40, '+rmb'],
  melee:   [150, [[2, 'tap:e'], [28, 'tap:e'], [54, 'tap:e'], [80, 'tap:e']]],
  push:    [60, [[2, 'tap:f']]],
  pull:    [60, [[2, 'tap:c']]],
  kick:    [60, [[2, 'tap:e']]],
  vent:    [80, [[0, 'heat'], [2, 'tap:r']]],
  flame:   [70, [[2, '+f'], [40, '-f']]],
  rocket:  [70, [[2, 'tap:q']]],
  birds:   [70, [[0, 'birds'], [2, 'tap:v']]],
  deto:    [70, [[0, 'deto'], [2, 'tap:v']]],
  grapple: [70, [[0, 'grapple'], [2, 'tap:x']]],
  slide:   [80, [[0, '+Shift'], [14, 'slide']], 70, '+w'],
  sprintslide: [110, [[0, '+Shift'], [44, 'slide']], 70, '+w'],   // (slide: straight out of the dash)
  slam:    [120, [[0, 'slam'], [0, 'tap: '], [24, 'tap:x']]],
  hover:   [110, [[0, '+ '], [80, '- ']]],
  fly:     [120, [[0, '+ '], [20, '+w'], [40, '+Shift'], [90, '-Shift'], [90, '- ']]],
  swap:    [90, [[4, 'swap'], [48, 'swapback']]],
  finish:  [100, [[2, 'finish']]],   // the form's saber finisher on a reeling duellist
  lunge:   [84, [[0, 'dummy'], [2, '+w'], [6, 'hit'], [34, 'hit']]],   // cutting at a foe with W held: he stops at its body
  punch:   [84, [[0, 'dummy'], [2, '+w'], [6, 'tap:e'], [30, 'tap:e']]],   // ...and a gunner's blows
  string:  [120, [[0, 'dummy'], [2, 'tap:e'], [22, 'tap:e'], [46, 'tap:e'], [72, 'tap:e']]],   // the Mando's whole melee string on a foe
  guardstring: [110, [[0, 'dummy'], [0, '+rmb'], [12, 'tap:e'], [36, 'tap:e'], [62, 'tap:e'], [108, '-rmb']]],   // ...from behind his vambrace
  takedown: [70, [[0, 'foe'], [2, 'tap:e']]],   // the Mando's knife on a reeling foe
  hurt:    [60, [[2, 'hurt']]],
};
const PLAY = {
  jedi: 'idle,walk,run,strafe,back,stop,turn,jump,double,runjump,dodge,dodgeL,dodgeB,guard,guardwalk,attack,runattack,airattack,push,pull,kick,slide,finish,hurt',
  mando: 'idle,walk,run,strafe,back,stop,turn,jump,runjump,dodge,dodgeL,aim,fire,runfire,backfire,aimfire,melee,takedown,vent,flame,rocket,birds,deto,grapple,slide,slam,hover,fly,swap,hurt',
  trooper: 'idle,walk,run,strafe,back,stop,turn,sprint,jump,runjump,dodge,dodgeL,dodgeB,aim,fire,runfire,backfire,aimfire,melee,vent,slide,swap,hurt',
};
const WEAP = (process.argv[4] && process.argv[4] !== '-' ? process.argv[4] : LISTS[hero]).split(',');
const DO = (process.argv[5] || PLAY[hero]).split(',');
const FILM = process.env.FILM !== '0', EVERY = +(process.env.EVERY || 6), CELL = +(process.env.CELL || 170), VIEWS = (process.env.VIEWS || 'front,side,back').split(',');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 340, height: 420 } });
page.on('pageerror', e => console.log('page error', e.message));
if (process.env.JOINTS) await page.addInitScript(() => { let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; window.__dice = v => { s = v; }; });
await page.addInitScript(look => {
  // Always queue frames, including boot: switching from the browser's RAF to
  // a queue halfway through could leave a pending callback stranded forever.
  navigator.getGamepads = () => [];   // a physical controller must not steer the audit
  let vt=0, q=[];
  performance.now=()=>vt;
  window.requestAnimationFrame=f=>{q.push(f);return q.length;};
  window.cancelAnimationFrame=()=>{};
  const frame=ms=>{vt+=ms;const run=q;q=[];for(const f of run)f(vt);return run.length;};
  const pump=setInterval(()=>frame(1000/60),16);
  window.__hold=()=>clearInterval(pump);
  window.__step=()=>frame(1000/60);
  try {
    const S = { jpt_quality: 'low', sw_fullscreen: '0', sw_asktrain: '1', sw_camp_looks_mando: '["hoth","siege"]', sw_camp_looks_trooper: '["chase"]', sw_sandbox_map: 'grassland' };
    for (const h of ['jedi', 'mando', 'trooper']){ S['sw_camp_' + h] = '1'; S['sw_trained_' + h] = '1'; }
    for (const k in S) localStorage.setItem(k, S[k]);
    if (look) localStorage.setItem('sw_look', JSON.stringify({ jedi: look, mando: look, trooper: look }));
  } catch (e){ /* no storage: the defaults do */ }
  Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
}, process.env.LOOK ? JSON.parse(process.env.LOOK) : null);
await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href + '?' + hero + (process.env.QUERY ? '&' + process.env.QUERY : ''));
await page.waitForFunction(h => window.GAME && GAME.G && document.getElementById('hero-' + h), hero, { timeout: 90000 });
await page.evaluate(h=>{ const {G}=GAME; GAME.setHero(h); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode='play'; G.paused=false; G.skillSelect=false; GAME.shared.lockFallback=true; },hero);
for (let i = 0; i < 60 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
  await page.evaluate(() => { for (const s of ['#goText', '#trainNo', '#forms [data-go]']){ const x = document.querySelector(s); if (x && x.offsetParent) x.click(); } });
  await page.waitForTimeout(500);
}
await page.waitForTimeout(1000);
for(let i=0;i<15;i++){
  const state=await page.evaluate(()=>{ for(const s of ['#sbclose','#sbdone','#goText','#trainNo','#forms [data-go]']) { const x=document.querySelector(s); if(x&&x.offsetParent)x.click(); }
    return { mode:GAME.G.mode, menu:GAME.G.sbMenu, skill:GAME.G.skillSelect, paused:GAME.G.paused, cutscene:!!GAME.G.cutscene }; });
  if(state.mode==='play'&&!state.menu&&!state.skill&&!state.paused&&!state.cutscene)break;
  await page.waitForTimeout(200);
}
const ready=await page.evaluate(()=>({mode:GAME.G.mode,menu:!!GAME.G.sbMenu,skill:!!GAME.G.skillSelect,paused:!!GAME.G.paused,cutscene:!!GAME.G.cutscene})); console.log('sandbox ready',ready);
if(ready.mode!=='play'||ready.menu||ready.skill||ready.paused||ready.cutscene)throw Error('Sandbox not running');
await page.evaluate(() => __hold());
await page.waitForTimeout(600);
const verify=await page.evaluate(()=>{
  const {G:g,player:p,gfx}=GAME, gt=g.gt, draw=gfx.composer.render, render=gfx.renderer.render;
  gfx.composer.render=()=>{}; gfx.renderer.render=()=>{};
  let n=0;
  try{GAME.keys.w=true;for(let i=0;i<10;i++)n+=__step();}
  finally{GAME.keys.w=false;gfx.composer.render=draw;gfx.renderer.render=render;}
  return {gtBefore:gt,gtAfter:g.gt,speed:Math.hypot(p.moveVel.x,p.moveVel.z),ticks:n,mode:g.mode,paused:g.paused,skill:g.skillSelect,sbplan:g.sbPlan,card:g.cardUp,still:p.still,grounded:p.grounded,position:p.group.position.toArray(),downed:p.downed};
});
console.log('clock/input check',verify);
if(verify.gtAfter<=verify.gtBefore||verify.speed<.1)throw Error('Frozen or ignored movement');
await page.evaluate(() => {
  const { G, player: p, solids, camera, gfx } = GAME, R = p.rig, V = p.group.position.constructor, Q = p.group.quaternion.constructor;
  const draw = gfx.composer.render.bind(gfx.composer);
  gfx.composer.render = () => {};
  const key = (k, on) => { document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true })); if(['w','a','s','d','shift','alt'].includes(k.toLowerCase())) GAME.keys[k.toLowerCase()] = on; };
  const btn = (b, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
  let keep = '', taps = [];
  const HELD = ['w', 'a', 's', 'd', ' ', 'Shift', 'f', 'alt', 'Control'];
  const act = (what) => {
    if (what === 'strafe') GAME.keys['alt'] = true;
    else if (what === 'hit'){ if (G.hero === 'jedi') GAME.tryAttack && GAME.tryAttack(); else { btn(0, true); taps.push([2, () => btn(0, false)]); } }
    else if (what === '+lmb' || what === '-lmb') btn(0, what[0] === '+');
    else if (what === '+rmb' || what === '-rmb') btn(2, what[0] === '+');
    else if (what === 'heat') p.heat = 0.6;
    else if (['birds', 'deto', 'grapple', 'slam'].includes(what)){ for (const k of ['birds', 'deto', 'grapple', 'slam']) G.unlocked[k] = k === what; }
    else if (what === 'slide'){ const k = G.hero === 'jedi' ? 'Control' : 'c'; key(k, true); taps.push([3, () => key(k, false)]); }
    else if (what === 'swap'){ keep = p.weapon; const L = G.hero === 'trooper' ? ['rifle', 'pistols'] : ['single', 'carbine']; if (G.hero === 'mando') GAME.setKit({ sidearm: 'single', primary: 'carbine' }); GAME.switchWeapon(keep === L[0] ? L[1] : L[0]); }
    else if (what === 'swapback') GAME.switchWeapon(keep);
    else if (what === 'dummy'){ const g = p.group.position; GAME.spawnEnemy('grunt', { x: g.x + Math.sin(G.yaw) * 2.6, y: 0, z: g.z + Math.cos(G.yaw) * 2.6 }); const e = GAME.enemies.filter(x => !x.dead).pop(); window.__foes = true;
      e.group.position.set(g.x + Math.sin(G.yaw) * 2.6, 0, g.z + Math.cos(G.yaw) * 2.6); e.group.rotation.y = G.yaw + Math.PI; e.hp = e.maxHp = 1e5; e.state = 'move'; e.stunT = 5; }
    else if (what === 'foe'){ const g = p.group.position; GAME.spawnEnemy('duelist', { x: g.x + Math.sin(G.yaw) * 2, y: 0, z: g.z + Math.cos(G.yaw) * 2 }); const e = GAME.enemies.filter(x => !x.dead).pop(); window.__foes = true;
      e.group.position.set(g.x + Math.sin(G.yaw) * 2, 0, g.z + Math.cos(G.yaw) * 2); e.state = 'stagger'; e.st = 2.5; e.hp = Math.min(e.hp, 30); }
    else if (what === 'finish'){ const g = p.group.position; GAME.spawnEnemy('duelist', { x: g.x + Math.sin(G.yaw) * 2.2, y: 0, z: g.z + Math.cos(G.yaw) * 2.2 }); const e = GAME.enemies.filter(x => !x.dead).pop(); window.__foes = true;
      e.group.position.set(g.x + Math.sin(G.yaw) * 2.2, 0, g.z + Math.cos(G.yaw) * 2.2); e.state = 'stagger'; e.st = 2; const r = Math.random; Math.random = () => 0.999; GAME.tryAttack(); Math.random = r; }
    else if (what === 'hurt'){ G.sandboxGod = false; p.hp = 1e5; GAME.hurtPlayer(12, p.group.position.clone().add(new V(1.5, 0, 3))); }
    else if (what.startsWith('tap:')){ const k = what.slice(4); key(k, true); taps.push([3, () => key(k, false)]); }
    else if (what[0] === '+' || what[0] === '-') key(what.slice(1), what[0] === '+');
  };
  // (held in a fight: in a calm the Jedi puts his blade away, and every form would be filmed bare-handed)
  const step = () => { if (!p.holstered) p.lastHurt = G.gt; p.stam = 100; p.force = 100; p.hp = Math.max(p.hp, 1000); if (p.jetMax) p.jet = p.jetMax; if (G.hero !== 'jedi' && !step.hot) p.heat = Math.min(p.heat || 0, 0.7);
    __step(); taps = taps.filter(t => { if (--t[0] > 0) return true; t[1](); return false; }); };
  const reset = () => { taps = []; window.__foes = false; for (const k of HELD) key(k, false); GAME.keys['alt'] = false; btn(0, false); btn(2, false); GAME.sandboxClear && GAME.sandboxClear(); solids.length = 0;
    G.sandboxGod = true; G.yaw = 0; G.pitch = 0.12; p.walking = false; p.sprintOn = true; p.queuedAtk = false;
    p.group.position.set(0, 0, 0); p.vel.set(0, 0, 0); p.moveVel.set(0, 0, 0); p.vy = 0; p.flow = 0; p.heat = 0; for (let i = 0; i < 100; i++) step();
    p.group.position.set(0, p.group.position.y, 0); };
  // the joints: each against the body's own frame, so a whole-body turn shows once
  const A = [['L', R.armL], ['R', R.armR]], Lg = [['L', R.legL], ['R', R.legR]];
  const J = [['hips', R.hips], ['torso', R.torso], ['chest', R.chest], ['head', R.head]];
  for (const [s, a] of A) J.push(['sh' + s, a.sh], ['el' + s, a.el], ['wr' + s, a.wr]);
  for (const [s, l] of Lg) J.push(['hip' + s, l.hip], ['knee' + s, l.knee], ['ank' + s, l.ank]);
  const deg = 180 / Math.PI, _v = new V(), _q = new Q(), m4 = p.group.matrixWorld.constructor;
  const inChest = (o) => { _m.copy(R.chest.matrixWorld).invert(); return o.getWorldPosition(new V()).applyMatrix4(_m); };
  const _m = new m4();
  const swingTwist = (q) => { const t = 2 * Math.atan2(q.y, q.w), tw = Math.atan2(Math.sin(t), Math.cos(t)); const n = Math.hypot(q.y, q.w) || 1, cy = q.y / n, cw = q.w / n;
    // swing = q · twist⁻¹
    const w = q.w * cw + q.y * cy; return { twist: tw * deg, bend: 2 * Math.acos(Math.min(1, Math.abs(w))) * deg }; };
  const TOR = { rx: 0.2, rz: 0.15 };
  const sunk = (q) => { if (q.y < -0.6 || q.y > 0.26) return 0; const k = Math.hypot(q.x / TOR.rx, q.z / TOR.rz); return k < 1 ? (1 - k) * TOR.rz * 100 : 0; };
  /* what is inside him: every point against every solid of his body (model/bodyshape.js), a centimetre let go */
  const _a = new V(), _b = new V(), _d = new V(), _c = new V();
  const sinkOf = (S, x, y, z, k) => { S[0].getWorldPosition(_a); S[1].getWorldPosition(_b); _d.subVectors(_b, _a); const t = Math.max(0, Math.min(1, _c.set(x, y, z).sub(_a).dot(_d) / Math.max(1e-6, _d.lengthSq()))); return (S[2] + (S[3] - S[2]) * t) * k - _c.set(x, y, z).sub(_a).addScaledVector(_d, -t).length(); };
  const sinks = bad => {
    const all = p.solids && p.solids[G.hero]; if (!all) throw Error('no solids');
    const note = (n, d) => { if (d > 0.01 && d * 100 > (bad[n] || 0)) bad[n] = d * 100; }, k = 1.18, tot = window.__sunk || (window.__sunk = {});
    const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    (p.cloth || []).forEach((C, j) => { if (!C.live || !seen(C.mesh)) return; const P = C.pos, W = C.W, name = 'cloth' + j + '(' + W + 'x' + C.Hn + ')';
      for (const part in all){ let n = 0, m = 0; for (let i = W * 2; i < C.n; i++){ if (i % W === W - 1) continue; const a = i * 3, b = a + 3, c = a - W * 3, d = c + 3, s = sinkOf(all[part], (P[a] + P[b] + P[c] + P[d]) / 4, (P[a+1] + P[b+1] + P[c+1] + P[d+1]) / 4, (P[a+2] + P[b+2] + P[c+2] + P[d+2]) / 4, k); m++; if (s > 0.01){ n++; if (s > 0.03 && window.__where) { const h = window.__where, q = j + ' r' + (i / W | 0) + ' c' + i % W + ' ' + part; h[q] = (h[q] || 0) + 1; } } note(name + ' in ' + part.replace(/[LR]$/, ''), s); }
        const T = tot[name + ' in ' + part.replace(/[LR]$/, '')] ||= [0, 0]; T[0] += n; T[1] += m; } });
    (p.hair || []).forEach((H, j) => { if (!H.live) return; for (const part in all) for (let i = 0; i < H.count; i++) if (i % H.P) note('hair' + j + ' in ' + part.replace(/[LR]$/, ''), sinkOf(all[part], H.pos[i*3], H.pos[i*3+1], H.pos[i*3+2], k)); });
    for (const s of ['L', 'R']) for (const limb of ['fore', 'hand']){ const L = all[limb + s], a = L[0].getWorldPosition(new V()), b = L[1].getWorldPosition(new V());
      for (const part of ['head', 'chest', 'ribs', 'waist', 'hips', 'thighL', 'thighR']) for (let i = 1; i <= 6; i++){ const q = a.clone().lerp(b, i / 6), d = all[part] ? sinkOf(all[part], q.x, q.y, q.z, k) + L[3] * k * 0.6 : 0; note(limb + ' in ' + part.replace(/[LR]$/, ''), d); } }
  };
  const measure = () => {
    p.group.updateMatrixWorld(true);
    const F = { q: J.map(([, o]) => o.quaternion.toArray()), vis: p.vis.quaternion.toArray(), bad: {} };
    const forward=new V(0,0,1).transformDirection(R.head.matrixWorld), hUp=new V(0,1,0).transformDirection(R.head.matrixWorld);
    const right=new V(0,1,0).cross(forward).normalize(), levelUp=forward.clone().cross(right).normalize();
    F.motion = { gt:G.gt, blocking:!!p.blockHeld, firing:!!p.firing, aiming:!!p.aiming, sprinting:!!p.sprinting, walking:!!p.walking, headPitch: Math.asin(Math.max(-1,Math.min(1,forward.y)))*deg, headRoll: Math.atan2(hUp.dot(right),hUp.dot(levelUp))*deg, headYaw: Math.atan2(forward.x,forward.z)*deg,
      speed:Math.hypot(p.moveVel.x,p.moveVel.z), position:p.group.position.toArray(), gait:p._gait?.w || 0, grounded:p.grounded, duty:p._gait?.dutyF?.[0]||0, cycle:p._gait?.cyc||0,
      hipY:R.hips.getWorldPosition(new V()).y-p.group.position.y,
      ankles:[R.legL,R.legR].map((l,k)=>({lock:!!p._gait?.locks?.[k] && p._gait.w>.95,ball:l.ank.localToWorld(new V(0,-.1,.115)).toArray()})) };
    for (const [s, a] of A){
      const e = a.el.quaternion, fx = 2 * Math.atan2(e.x, e.w) * deg, flex = -Math.atan2(Math.sin(fx / deg), Math.cos(fx / deg)) * deg;
      if (flex < -4) F.bad['elbow' + s + ' back'] = -flex; if (flex > 150) F.bad['elbow' + s + ' shut'] = flex;
      const off = 2 * Math.asin(Math.min(1, Math.hypot(e.y, e.z))) * deg; if (off > 12) F.bad['elbow' + s + ' sideways'] = off;
      const w = swingTwist(a.wr.quaternion); if (w.bend > 68) F.bad['wrist' + s + ' bend'] = w.bend; if (Math.abs(w.twist) > 115) F.bad['wrist' + s + ' twist'] = Math.abs(w.twist);
      const S = inChest(a.sh), E = inChest(a.el), W = inChest(a.wr); (F.at ||= {})['sh' + s] = E.toArray(); F.at['el' + s] = W.toArray(); const u = E.clone().sub(S).normalize(), side = s === 'L' ? -1 : 1;
      // the upper arm behind the back: more than ~55° back of the body's plane
      if (u.z < -0.82) F.bad['shoulder' + s + ' back'] = Math.asin(-u.z) * deg;
      if (u.x * side < -0.72) F.bad['shoulder' + s + ' across'] = Math.asin(-u.x * side) * deg;
      let d = 0; for (let i = 2; i <= 10; i++) d = Math.max(d, sunk(_v.copy(E).lerp(W, i / 10))); if (d > 2) F.bad['forearm' + s + ' sunk'] = d;
    }
    for (const [s, l] of Lg){
      const k = l.knee.quaternion, flex = Math.atan2(Math.sin(2 * Math.atan2(k.x, k.w)), Math.cos(2 * Math.atan2(k.x, k.w))) * deg;
      if (flex < -4) F.bad['knee' + s + ' back'] = -flex; if (flex > 155) F.bad['knee' + s + ' shut'] = flex;
      const a = l.ank.getWorldPosition(new V()); if (p.grounded && a.y - p.group.position.y < 0.02) F.bad['foot' + s + ' under'] = -(a.y - p.group.position.y - 0.02) * 100;
    }
    // a long gun's off hand: how far its fist is from the barrel (cm)
    const W = GAME.MANDO_WEAPONS[p.weapon], gun = p.rifleMesh;
    if (G.hero !== 'jedi' && W && W.twoHand && gun && !(p.meleeT > 0) && !p.sprinting){
      const at = gun.localToWorld(new V(0, 0.03, 0.4)), f = gun.worldToLocal(R.armL.wr.localToWorld(new V(0.054, -0.142, 0))), d = Math.hypot(f.x, f.y - 0.03, f.z < 0.1 ? f.z - 0.1 : f.z > 0.45 ? f.z - 0.45 : 0) * 118;
      if (d > 7) F.bad['off hand off the gun'] = d;
      if (window.__legs) F.off = [d, swingTwist(R.armL.wr.quaternion).twist, ...at.applyMatrix4(_m.copy(R.chest.matrixWorld).invert()).toArray().map(x => x * 100), ...inChest(R.armL.el).toArray().map(x => x * 100)].map(x => Math.round(x)).join(',');
    }
    if (window.__solid) sinks(F.bad);
    const yaw = (R.torso.rotation.y + R.chest.rotation.y) * deg; if (Math.abs(yaw) > 62) F.bad['trunk wound'] = Math.abs(yaw);
    const hy = R.head.rotation.y * deg; if (Math.abs(hy) > 80) F.bad['neck wound'] = Math.abs(hy);
    if (Math.abs(R.head.rotation.x * deg) > 50) F.bad['neck bent'] = Math.abs(R.head.rotation.x * deg);
    return F;
  };
  const cv = document.createElement('canvas'), cx = cv.getContext('2d');
  // the hero alone on a plain ground, lit as the map lights him
  const alone = (fn) => { const S = gfx.scene, was = [], bg = S.background, fog = S.fog; S.fog = null; S.background = new (camera.constructor.prototype.constructor && bg && bg.isColor ? bg.constructor : window.__Col || Object)(); if (!S.background.isColor) S.background = bg;
    for (const o of S.children){ let has = false; o.traverse(x => { if (x === p.group || x.isLight || (window.__foes && GAME.enemies.some(e => e.group === x))) has = true; }); if (!has && o.visible){ was.push(o); o.visible = false; } }
    fn(); for (const o of was) o.visible = true; S.background = bg; S.fog = fog; };
  const view = (v, face) => {
    const c = camera, G0 = p.group.position, ah = window.__foes ? 0.7 : 0, g = { x: G0.x + Math.sin(face) * ah, y: G0.y, z: G0.z + Math.cos(face) * ah }, y = g.y + (window.__zoom ? 1.35 : 1.0), fx = Math.sin(face), fz = Math.cos(face), d = window.__zoom ? 3.6 : 6.7;
    if (v === 'front') c.position.set(g.x + fx * d * 0.9 - fz * d * 0.45, y + 0.5, g.z + fz * d * 0.9 + fx * d * 0.45);
    else if (v === 'back') c.position.set(g.x - fx * d * 0.92 - fz * d * 0.38, y + 0.9, g.z - fz * d * 0.92 + fx * d * 0.38);
    else c.position.set(g.x - fz * d, y + 0.2, g.z + fx * d);
    c.lookAt(g.x, y + 0.12, g.z); c.fov = 32; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.updateMatrixWorld();
  };
  window.__play = ({ weapon, move, every, cell, views, film, hero }) => {
    const [n, ev, pre = 0, first] = move;
    window.__dice && __dice(7); reset();
    if (first === 'walk'){ p.walking = true; p.sprintOn = false; }
    if (pre){ act(first); for (let i = 0; i < pre; i++) step(); }
    const F = [], cw = cell, ch = Math.round(cell * 420 / 340), cols = Math.ceil(n / every);
    if (film){ cv.width = cw * cols; cv.height = (ch) * views.length; }
    let base = null;
    for (let i = 0; i < n; i++){
      for (const [at, what] of ev) if (at === i) act(what);
      step();
      const f = measure(); f.st = [p.grounded ? 'g' : 'a', p.flip ? p.flip.kind || 'flip' : '', p.meleeKind && p.meleeT > 0 ? p.meleeKind : '', p.swing && p.atkT > 0 && p.swing.pat ? p.swing.pat.id : ''].filter(Boolean).join(' '); F.push(f);
      if (film && i % every === 0) alone(() => views.forEach((v, r) => {
        const sp = camera.position.clone(), sq = camera.quaternion.clone(), sf = camera.fov, sa = camera.aspect;
        view(v, 0); draw(); cx.drawImage(gfx.renderer.domElement, (i / every) * cw, r * ch, cw, ch);
        if (!r){ cx.fillStyle = '#fff'; cx.font = '11px monospace'; cx.fillText(i + ' ' + f.st, (i / every) * cw + 3, 12); }
        camera.position.copy(sp); camera.quaternion.copy(sq); camera.fov = sf; camera.aspect = sa; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      }));
    }
    // snaps: a joint's turn on one frame against the frames round it
    const ang = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * deg;
    const cmAt = (n, f) => { const a = F[f].at[n], b = F[f - 1].at[n]; return a ? Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 118) : null; };   // how far the elbow (or, for an elbow's snap, the wrist) went on that frame
    const pops = [];
    for (let j = 0; j <= J.length; j++){
      const sp = []; for (let i = 1; i < F.length; i++) sp.push(j < J.length ? ang(F[i].q[j], F[i - 1].q[j]) : ang(F[i].vis, F[i - 1].vis));
      for (let i = 2; i < sp.length - 2; i++){ const near = Math.max((sp[i - 2] + sp[i - 1]) / 2, (sp[i + 1] + sp[i + 2]) / 2); if (sp[i] > 7 && sp[i] > 2 * near) pops.push({ cm: cmAt(j < J.length ? J[j][0] : '', i + 1), hand: cmAt(j < J.length ? J[j][0].replace('sh', 'el') : '', i + 1), j: j < J.length ? J[j][0] : 'body', f: i + 1, deg: +sp[i].toFixed(1), near: +near.toFixed(1), st: F[i + 1].st }); }
    }
    const bad = {}; F.forEach((f, i) => { for (const k in f.bad){ const b = bad[k] || (bad[k] = { n: 0, worst: 0, f: 0 }); b.n++; if (f.bad[k] > b.worst){ b.worst = +f.bad[k].toFixed(1); b.f = i; b.st = f.st; } } });
    const legs = window.__legs ? F.map((f, i) => [i, ...[10, 11, 12, 13, 14, 15].map(j => +(2 * Math.atan2(f.q[j][0], f.q[j][3]) * deg).toFixed(0)), f.off || ''].join(' ')) : null;
    return { motion:F.map(x=>x.motion), joints: window.__dice ? F.map(f => f.q.map(q => q.map(v => +v.toFixed(5)))) : null, legs, pops: pops.sort((a, b) => (b.deg - b.near) - (a.deg - a.near)), bad, img: film ? cv.toDataURL('image/jpeg', 0.88) : null };
  };
});
const rows = [], joints = {};
if (process.env.SOLID) await page.evaluate(() => { window.__solid = true; });
if (process.env.WHERE) await page.evaluate(() => { window.__where = {}; });   // WHERE=1 names the cells of cloth that sink deepest (cloth, row, column, part)
if (process.env.CLOSE) await page.evaluate(() => { window.__zoom = true; });   // CLOSE=1 films the chest and arms
if (process.env.LEGS) await page.evaluate(() => { window.__legs = true; });   // LEGS=1 prints each leg's hip, knee and ankle, frame by frame
for (const w of WEAP){
  const [name, grip] = w.split(':');
  const got = await page.evaluate(([hero, name, grip]) => {
    const { G, player: p } = GAME;
    G.unlocked = new Proxy(G.unlocked || {}, { get: (t, k) => k in t && t.__own ? t[k] : t[k] ?? true, set: (t, k, v) => { t[k] = v; return true; } });
    for (const e of GAME.enemies) e.hp = 0;
    if (hero === 'jedi'){
      const tap = k => { for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true })); };
      if (p.holstered) tap('4');
      if (p.unlit) tap('5');
      if (name === 'hands'){ tap('4'); return p.holstered ? name : 'saber'; }
      GAME.setLoadout([name, null, null]); GAME.switchStance(name, true); G.stanceCd = 0;
      for (let i = 0; i < 30; i++) __step();
      if (grip) for (let i = 0; i < (grip === 'reverse' && name === 'jarkai' ? 2 : 1); i++){ tap('g'); for (let j = 0; j < 30; j++) __step(); }
      else if (name === 'niman') G.saberGrip = 'regular';
      return G.stance;
    }
    G.unlocked[name] = true; if (hero === 'mando') GAME.setSandboxKit('darksaber', name === 'darksaber');
    const slot = GAME.MANDO_WEAPONS[name] && GAME.MANDO_WEAPONS[name].slot;
    if (hero === 'mando' && slot) GAME.setKit({ ...(G.mandoKit || {}), [slot]: name });
    GAME.switchWeapon(name); for (let i = 0; i < 40; i++) __step();
    return p.weapon;
  }, [hero, name, grip]);
  if (got !== name) console.log('! wanted', name, 'got', got);
  for (const m of DO){
    if (!MOVES[m]){ console.log('no move', m); continue; }
    const r = await page.evaluate(o => __play(o), { weapon: name, move: MOVES[m], every: EVERY, cell: CELL, views: VIEWS, film: FILM, hero });
    if (r.img) writeFileSync(path.join(out, `${hero}-${w.replace(':', '-')}-${m}.jpg`), Buffer.from(r.img.split(',')[1], 'base64'));
    if (r.joints) joints[w + ' ' + m] = r.joints;
    if (r.legs) console.log(r.legs.join('\n'));
    const maxSpeed=Math.max(...r.motion.map(v=>v.speed));
    if(r.motion.at(-1).gt<=r.motion[0].gt)throw Error('No simulation time for '+hero+' '+w+' '+m);
    if(['walk','run','strafe','back','stop','turn','sprint','guardwalk','runfire'].includes(m)&&maxSpeed<0.8)throw Error('No real movement for '+hero+' '+w+' '+m);
    rows.push({ hero, weapon: w, move: m, pops: r.pops, bad: r.bad, ...(process.env.MOTION === "1" ? {motion:r.motion} : {}), maxSpeed });
    console.log(`${w} ${m}: pops ${r.pops.length}${r.pops.slice(0, 4).map(o => ` [${o.j} f${o.f} ${o.near}>${o.deg}°${o.cm == null ? '' : ' ' + o.cm + 'cm'} ${o.st}]`).join('')}${Object.entries(r.bad).map(([k, b]) => ` {${k} ${b.worst} x${b.n} f${b.f}}`).join('')}`);
  }
}
if (process.env.TIME) console.log('ms a frame, nothing drawn (best of 6 runs of 200):', await page.evaluate(() => { GAME.keys.w = true; let best = 1e9; for (let r = 0; r < 6; r++){ const t = Date.now(); for (let i = 0; i < 200; i++) __step(); best = Math.min(best, (Date.now() - t) / 200); } GAME.keys.w = false; return +best.toFixed(3); }));
if (process.env.WHERE) console.log('deep cells:', JSON.stringify(await page.evaluate(() => Object.entries(window.__where).sort((a, b) => b[1] - a[1]).slice(0, 40).map(e => e.join(':')))));
if (process.env.SOLID) console.log('share of each cloth inside each part:', JSON.stringify(await page.evaluate(() => Object.fromEntries(Object.entries(window.__sunk || {}).filter(([, [n]]) => n).map(([k, [n, m]]) => [k, +(100 * n / m).toFixed(2)])))));
if (process.env.JOINTS) writeFileSync(process.env.JOINTS, JSON.stringify(joints));
if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(rows));
await browser.close();

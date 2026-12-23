// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOE MOTION (testing only) — runs the scripted duels (tools/duel-sim/bot.js) with the drawing off and watches every joint
// of each foe, 60 frames a second, for motion the eye reads as a glitch:
//   · snaps:  a joint that turns far on ONE frame, out of all proportion to the frames either side (a pose change with no blend)
//   · jolts:  the weapon's tip starting or stopping dead (its speed changing by more than JOLT m/s in a frame)
// and prints them per foe, with the change of state they came on.
//   npm run build && node tools/shots/foe-motion.mjs [foes] [seconds]
//   foes: comma list of enemy types, acolyte:<form> or vexis (default the lot) · DIST=<an index.html> checks another build
//   JSON=<file> keeps every event · SEEDS=1,2 the fights each foe is watched through
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';
import { FORM_FAMILY, FAMILIES } from '../../src/data/foe-forms.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FOES = (process.argv[2] || 'grunt,brute,phalanx,lancer,duelist,acolyte:niman,acolyte:djemso,acolyte:ataru,acolyte:makashi,acolyte:jarkai,officer,grenadier,blaster,vexis').split(',');
const SECS = +(process.argv[3] || 20), SEEDS = (process.env.SEEDS || '1,2').split(',').map(Number);
const BOT = readFileSync(path.join(root, 'tools/duel-sim/bot.js'), 'utf8').replace('__FORM_FAMILY__', JSON.stringify(FORM_FAMILY))
  .replace('__BEATS__', JSON.stringify(Object.fromEntries(Object.entries(FAMILIES).map(([k, f]) => [k, f.beats]))));

const browser = await launchSimBrowser();
// (a few fights at a time, each in a page of its own)
async function open(){
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_camp_jedi', '1'); localStorage.setItem('sw_trained_jedi', '1'); localStorage.setItem('sw_sandbox_map', 'room'); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('sim', 'NotSupportedError')); };
  });
  await page.addInitScript(BOT);
  page.on('pageerror', e => console.error('page error: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && /frame:/.test(m.text())) console.error(m.text().slice(0, 400)); });
  await page.goto(pathToFileURL(process.env.DIST || path.join(root, 'dist/index.html')).href, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 60000 });
  await page.evaluate(() => { const { G } = GAME; G.hero = 'jedi'; GAME.setHero('jedi'); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; G.paused = false; });
  await page.waitForTimeout(2000);
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  return page;
}

const watch = (page, cfg, frames) => page.evaluate(([cfg, frames]) => {
  const JOINTS = ['weaponArm', 'fore:weaponArm', 'staff', 'saber', 'chest', 'head', 'offArm', 'elbowOff', 'thighL', 'shinL', 'thighR', 'shinR'];
  const LINE = { sword: 1.08, saber: 1.28, maul: 1.25, pike: 1.98 };
  __duelSim.begin(cfg);
  const Q = GAME.player.group.quaternion.constructor, V = GAME.player.group.position.constructor;
  const seen = new Map(), snaps = [], jolts = [];
  let n = 0, secs = 0, travel = 0, peak = 0, gt = GAME.G.gt, dg = 0;
  const TELEPORT = { spawn: 1, fade: 1 };
  for (let f = 0; f < frames; f++){
    if (__duelSim.step(1)) break;
    // (a blow's hit-stop runs the whole fight slow for a beat: a frame whose clock changed pace is no fault of the pose)
    const was = dg; dg = GAME.G.gt - gt; gt = GAME.G.gt;
    if (Math.abs(dg - was) > 1e-4 || dg < 0.01){ seen.clear(); continue; }
    for (const e of GAME.enemies){
      if (e.dead || TELEPORT[e.state]){ seen.delete(e); continue; }
      const g = e.group, u = g.userData; n++; secs += 1 / 60;
      let S = seen.get(e); if (!S) seen.set(e, S = { q: {}, step: {}, st: [], tip: null, v: null });
      S.st.push(e.state + (e.plan && (e.state === 'windup' || e.state === 'strike') ? ':' + (e.plan.cut || e.plan.side) : '')); if (S.st.length > 3) S.st.shift();
      // the body (its pitch and roll, not its heading), then every joint
      const nodes = [['body', new Q().setFromEuler(new g.rotation.constructor(g.rotation.x, 0, g.rotation.z, 'YXZ'))]];
      for (const j of JOINTS) if (u[j] && u[j].quaternion) nodes.push([j, u[j].quaternion.clone()]);
      for (const [j, q] of nodes){
        const was = S.q[j], a = was ? 2 * Math.acos(Math.min(1, Math.abs(was.dot(q)))) : 0, H = S.step[j] || (S.step[j] = []);
        S.q[j] = q; H.push(a); if (H.length > 3) H.shift();
        if (H.length === 3){ const over = H[1] - Math.max(H[0], H[2]); if (over > 0.16) snaps.push([j, +over.toFixed(2), S.st.slice(-3).join('>'), f]); }
      }
      // the weapon's tip in the unit's own frame, m/s
      const w = u.saber || u.staff || (u['fore:weaponArm']);
      if (w && (u.saber || u.staff || LINE[e.t.weapon])){
        g.updateMatrixWorld(true);
        const tip = new V(0, u.staff ? -1.02 : u.saber ? -1.28 : -0.38 - LINE[e.t.weapon] * 0.9, 0); w.localToWorld(tip); tip.sub(g.position);
        if (S.tip){
          const v = tip.clone().sub(S.tip).multiplyScalar(60);
          peak = Math.max(peak, v.length());
          if (S.v){ const dv = v.clone().sub(S.v).length(); travel += dv; if (dv > 14) jolts.push([+dv.toFixed(0), S.st.slice(-2).join('>'), f]); }
          S.v = v;
        }
        S.tip = tip;
      }
    }
  }
  return { n, secs, snaps, jolts, rough: travel / Math.max(1, n), peak };
}, [cfg, frames]);

const all = {};
const queue = [...FOES], lines = {};
await Promise.all(Array.from({ length: Math.min(+(process.env.WORKERS || 3), FOES.length) }, async () => {
  const page = await open();
  for (let id; (id = queue.shift());) await foe(page, id);
}));
for (const id of FOES) console.log(lines[id]);
async function foe(page, id){
  const [type, form] = id.split(':'), tot = { secs: 0, snaps: [], jolts: [], rough: 0, peak: 0 };
  for (const seed of SEEDS){
    const r = await watch(page, { form: 'niman', foes: [{ type, form: form || (type === 'acolyte' ? 'niman' : null), rank: 'knight', hpMul: 12 }], depth: 9, seed, tmax: SECS + 1, skill: { parry: 0.45 }, fx: [['hpMax', '+', 4000]] }, SECS * 60);
    tot.secs += r.secs; tot.snaps.push(...r.snaps); tot.jolts.push(...r.jolts); tot.rough += r.rough / SEEDS.length; tot.peak = Math.max(tot.peak, r.peak);
  }
  all[id] = tot;
  const by = (l, k) => Object.entries(l.reduce((a, x) => (a[k(x)] = (a[k(x)] || 0) + 1, a), {})).sort((a, b) => b[1] - a[1]).slice(0, +(process.env.TOP || 6)).map(([k, v]) => k + ' x' + v).join(' · ');
  const min = tot.secs / 60 || 1;
  lines[id] = (`${id.padEnd(16)} snaps ${(tot.snaps.length / min).toFixed(0)}/min  jolts ${(tot.jolts.length / min).toFixed(0)}/min  roughness ${tot.rough.toFixed(2)}  tip peak ${tot.peak.toFixed(0)} m/s`);
  if (process.env.TOP !== '0'){
    if (tot.snaps.length) lines[id] += ('\n    snaps: ' + by(tot.snaps, x => x[0] + ' ' + x[2].replace(/:\w+/g, '')));
    if (tot.jolts.length) lines[id] += ('\n    jolts: ' + by(tot.jolts, x => x[1].replace(/:\w+/g, '')));
  }
}
if (process.env.JSON) writeFileSync(process.env.JSON, JSON.stringify(all));
await browser.close();

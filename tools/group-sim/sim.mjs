// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GROUP SIM: scripted, headless fights against groups of the Empire's, the kinds that call a plan (data/plans.js), for each
// hero, on a BUILT game. The Jedi is the duel sim's bot, the other two the trooper sim's. Prints a table: the win rate, the
// health lost, the plans called and broken.
//   npm run build && node tools/group-sim/sim.mjs [--dist /other/dist/index.html] [--heroes jedi,mando,trooper] [--groups pin,wedge|purge,choir,turned,drill,pirate,trapper]
//        [--diff padawan,knight,master] [--reps 8] [--from 0] [--bots near,key] [--workers 3] [--out file.jsonl]
// The foes are tough, so that a group lives to carry out a plan or two. Every hero has a far deeper bar than his own, so a fight goes on to its end and what it cost can be compared: `won` is the
// share that cost less than his real bar.
// bots: near (whoever is nearest) · key (goes for the foe the plan hangs on)
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { FORM_FAMILY as FAMILY, FAMILIES } from '../../src/data/foe-forms.js';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; }, list = (k, d) => opt(k, d).split(',');
const DIST = pathToFileURL(path.resolve(opt('dist', path.join(root, 'dist/index.html')))).href, REPS = +opt('reps', 8), DEPTH = +opt('depth', 9);
const BOTS = {
  jedi: readFileSync(path.join(root, 'tools/duel-sim/bot.js'), 'utf8').replace('__FORM_FAMILY__', JSON.stringify(FAMILY)).replace('__BEATS__', JSON.stringify(Object.fromEntries(Object.entries(FAMILIES).map(([k, f]) => [k, f.beats])))),
  gun: readFileSync(path.join(root, 'tools/trooper-sim/bot.js'), 'utf8'),
};
const GROUPS = {
  pin: { blaster: 3, grunt: 3 }, wedge: { brute: 1, grunt: 3, blaster: 2 }, cordon: { acolyte: 1, grunt: 3, blaster: 2 }, hold: { blaster: 5 }, officer: { officer: 1, blaster: 2, grunt: 3 },
};
// (the other sides, each with who it needs for its own way: data/ways.js. Not played unless asked for by name)
const SIDES = { purge: { phalanx: 1, grunt: 3, blaster: 1 }, choir: { brute: 1, grunt: 2, blaster: 2 }, turned: { phalanx: 1, blaster: 2, grunt: 2 }, drill: { phalanx: 1, blaster: 4 }, pirate: { grunt: 4, blaster: 1 }, trapper: { grunt: 3, blaster: 2 } };
const BAR = { jedi: 100, mando: 160, trooper: 160 }, HP = { jedi: 3, mando: 5, trooper: 3.5 }, AVERAGE = { parry: 0.35, sigma: 0.1, read: 0.5, mash: 0.5, gap: 0.65, bite: 0.5, see: 0.3 }, FORMS = ['niman', 'ataru', 'soresu', 'djemso'];
const SPOT = [[0, -4], [0, -9], [6, -8], [-6, -8]];

function cfgOf(hero, g, bot, r){
  const seed = r * 7919 + 13, key = bot === 'key', kinds = Object.entries(GROUPS[g] || SIDES[g]);
  if (hero === 'jedi') return { form: FORMS[r % 4], loadout: [FORMS[r % 4]], foes: kinds.flatMap(([type, n]) => Array.from({ length: n }, () => ({ type, hpMul: HP.jedi, ...(type === 'acolyte' ? { rank: 'adept', form: 'shiicho' } : {}) }))), depth: DEPTH, seed, tmax: 90, spread: 9, fx: [['hpMax', '+', 900]], skill: AVERAGE, key };
  return { bot: 'move', weapon: hero === 'mando' ? ['single', 'carbine'][r % 2] : null, at: [0, 14], yaw: Math.PI, tmax: 90, seed, squad: hero === 'trooper' ? 2 : 0, head: false, aimErr: 0.05, dodge: 0.6, key,
    setup: `GAME.G.waveTotal = ${DEPTH}; GAME.player.up.dmg = 1; GAME.player.up.hpMax = 900; GAME.player.hp = 1000;`, foes: kinds.map(([type, n], i) => ({ type, n, at: SPOT[i], hpMul: HP[hero] })) };
}
async function open(browser, hero){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => console.error('page error: ' + (e.stack || e.message).slice(0, 400)));
  await page.addInitScript(BOTS[hero] || BOTS.gun);
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); } localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_sandbox_map', 'room'); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('sim', 'NotSupportedError')); };
  });
  await page.goto(DIST, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 60000 });
  await page.evaluate((hero) => { const { G } = GAME; G.hero = hero; GAME.setHero(hero); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; G.paused = false; GAME.shared.lockFallback = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; }, hero);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    if (window.TSIM){ const { G, camera } = GAME; G.pitch = 0; TSIM.frame(3); const a = camera.getWorldDirection(camera.position.clone()).y; G.pitch = 0.2; TSIM.frame(3); const b = camera.getWorldDirection(camera.position.clone()).y; TSIM.AIM.sign = b < a ? 1 : -1; G.pitch = 0.05; }
    // what they planned, and how it ended
    window.__pl = null; const raf = window.requestAnimationFrame; const tick = () => { const n = GAME.plans && GAME.plans.now(), P = window.__pl; if (n && P && window.__pl === P){ const hp = GAME.player.hp, T = n.st === 'on' ? 0 : n.back > 0 ? 1 : 2; P.secs[T] += 1; P.loss[T] += Math.max(0, (P.hp ?? hp) - hp); P.hp = hp; if (n.broke !== (P.b0 ??= n.broke)){ P.broke += Math.max(0, n.broke - P.b0); P.b0 = n.broke; } const k = n.id + n.st; if (k !== P.was){ if (n.st === 'on' && !P.was.endsWith('on')) P.on[n.id] = (P.on[n.id] || 0) + 1; if (n.st === 'call') P.calls++; P.was = k; } if (n.back > 0 && !P.fb){ P.fb = 1; } } raf(tick); }; raf(tick);
  });
  return page;
}
const jobs = []; for (let r = +opt('from', 0), end = r + REPS; r < end; r++) for (const hero of list('heroes', 'jedi,mando,trooper')) for (const diff of list('diff', 'knight')) for (const g of list('groups', Object.keys(GROUPS).join())) for (const bot of list('bots', 'near')) jobs.push({ hero, diff, g, bot, r });
const out = [], browser = await launchSimBrowser(), t0 = Date.now();
await Promise.all(Array.from({ length: +opt('workers', 3) }, async () => {
  let page = null, on = '';
  while (jobs.length){
    let i = jobs.findIndex(j => j.hero === on); if (i < 0) i = 0;
    const j = jobs.splice(i, 1)[0];
    if (on !== j.hero || !(await page.evaluate(() => GAME.G.mode === 'play').catch(() => false))){ if (page) await page.close(); page = await open(browser, on = j.hero); }
    const R = await page.evaluate(async ([cfg, diff, jedi, side]) => { GAME.G.diff = diff; GAME.sides.set(side); window.__pl = { was: '', on: {}, calls: 0, fb: 0, broke: 0, secs: [0, 0, 0], loss: [0, 0, 0] }; const r = jedi ? await window.__duelSim.fight(cfg) : await window.TSIM.run(cfg); return { win: jedi ? r.end === 'win' : r.win, end: r.end || (r.downs ? 'loss' : r.win ? 'win' : 'timeout'), lost: jedi ? r.dmg : r.hpLost, t: r.t, kills: r.kills, shots: r.shots, dmg: r.dmgHero, sq: r.dmgSquad, pl: window.__pl }; }, [cfgOf(j.hero, j.g, j.bot, j.r), j.diff, j.hero === 'jedi', SIDES[j.g] ? j.g : 'empire']).catch(e => ({ err: e.message.slice(0, 300) }));
    if (!R.err) R.win = R.win && R.lost < BAR[j.hero]; out.push({ ...j, ...R }); if (process.env.SAY) console.error(((Date.now() - t0) / 1000).toFixed(0) + ' s: ' + [j.hero, j.g, j.r, R.end, (R.time || 0).toFixed(0)].join(' '));
  }
  if (page) await page.close();
}));
await browser.close();
if (opt('out')) writeFileSync(opt('out'), out.map(o => JSON.stringify(o)).join('\n'));
const bad = out.filter(o => o.err); if (bad.length) console.log(bad.length + ' broke: ' + bad[0].err);
const cells = {}; for (const o of out) if (!o.err) for (const g of [o.g, 'all']) (cells[[o.hero, o.diff, o.bot, g].join(' ')] ||= []).push(o);
const avg = (a, f) => a.reduce((s, o) => s + (f(o) || 0), 0) / a.length;
console.log('hero diff bot group'.padEnd(32) + 'fights  won  lost  time  calls  plans');
for (const k of Object.keys(cells).sort()){ const a = cells[k], on = {}; for (const o of a) for (const [p, n] of Object.entries(o.pl.on)) on[p] = (on[p] || 0) + n; console.log(k.padEnd(32) + String(a.length).padStart(5) + (avg(a, o => o.win ? 100 : 0).toFixed(0) + '%').padStart(6) + avg(a, o => o.lost).toFixed(0).padStart(6) + avg(a, o => o.t).toFixed(0).padStart(6) + avg(a, o => o.pl.calls).toFixed(1).padStart(7) + '  ' + Object.entries(on).map(([p, n]) => p + ' ' + (n / a.length).toFixed(1)).join(' ')); }
console.error(((Date.now() - t0) / 1000).toFixed(0) + ' s');

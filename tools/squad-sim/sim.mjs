// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SQUAD SIM — how well do the friendly fighters fight? Headless fights on the BUILT game (dist/index.html) in the sandbox's
// hangar, with a hero who stands and does nothing (and can't fall), so what is measured is the squad (allies/).
//   npm run build && node tools/squad-sim/sim.mjs [--reps 6] [--workers 2] [--only line,far] [--who clones] [--dist dir/index.html] [--out file.jsonl]
// Compare two builds with --dist: the seeds are the same, but fights are noisy, so read averages over many.
//   won     every foe down within the time    · t        seconds it took (the whole time if not)
//   hit     share of the squad's bolts that landed    · dmg   what the squad did to the foes, a second
//   took    harm the squad took    · downs   squadmates downed    · hero   harm the hero took    · idle   share of its time a standing squadmate had nobody to fight
import { launchSimBrowser } from '../sim-browser.mjs';
import { appendFileSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const DIST = path.resolve(opt('dist', path.join(root, 'dist/index.html'))), REPS = +opt('reps', 6), WORKERS = +opt('workers', 2), OUT = opt('out', null);
const ONLY = opt('only', '').split(',').filter(Boolean), WHO = opt('who', '').split(',').filter(Boolean);

const FIGHTS = {
  line:  [['blaster', 5, 0, -8], ['grunt', 2, 0, -4], ['grenadier', 2, 0, -12]],
  far:   [['sniper', 2, 0, -16], ['officer', 1, 6, -14], ['blaster', 4, 0, -8]],
  rush:  [['grunt', 5, 0, -4], ['bomber', 3, 0, -8]],
  air:   [['flyer', 4, 0, -8], ['blaster', 2, 0, -8]],
  big:   [['brute', 1, 0, -4], ['phalanx', 1, 4, -4], ['duelist', 1, -4, -4]],
};
// who fights: the hero whose squad it is, and (for hero-class fighters) which of the battle setup's to call in
const SQUADS = { clones: { hero: 'jedi', n: 4 }, mandos: { hero: 'mando', n: 4 }, troopers: { hero: 'trooper', n: 4 },
  knights: { hero: 'jedi', cls: 'hero-jedi', n: 2 }, warriors: { hero: 'jedi', cls: 'hero-mando', n: 2 }, arcs: { hero: 'jedi', cls: 'hero-trooper', n: 2 } };
const COURSE = [[0, 9, 1.8, 0.4, 1.2], [-6, 8, 0.8, 0.8, 2.4], [6, 8, 0.8, 0.8, 2.4], [-4, 0, 1.6, 0.4, 1.2], [4, 0, 1.6, 0.4, 1.2], [-10, 3, 0.4, 2, 1.2], [10, 3, 0.4, 2, 1.2], [-5, -10, 0.8, 0.8, 2.4], [5, -10, 0.8, 0.8, 2.4]];

const INPAGE = () => {
  let vt = 0, pump = null; const q = [];
  performance.now = () => vt;
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  const frame = (ms) => { vt += ms; for (const cb of q.splice(0)) try { cb(vt); } catch(e){ (window.__errs ??= []).push(e.stack || e.message); } };
  pump = setInterval(() => frame(16.7), 16);
  let seed = 1;
  Math.random = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.SQSIM = (cfg) => {
    clearInterval(pump);
    const GAME = window.GAME, { G, player, enemies, squad } = GAME, R = { shots: 0, hits: 0, dmg: 0, took: 0, downs: 0, hero: 0, idle: 0, up: 0, t: 0 };
    seed = cfg.seed;
    squad.clearSquad();
    if (!window.__course){ window.__course = 1; for (const [x, z, hx, hz, h] of cfg.course) GAME.solids.push({ x, z, hx, hz, h, box: true }); if (GAME.nav.buildNav) GAME.nav.buildNav(); }
    player.group.position.set(0, 0, 14); player.vel.set(0, 0, 0); G.yaw = Math.PI; G.pitch = 0.05; player.downed = false;
    const up0 = player.up.hpMax; player.up.hpMax = 1e6; player.hp = 1e6;
    for (let i = 0; i < 20; i++) frame(16.7);
    for (let i = 0; i < cfg.n; i++){
      const at = { x: (i % 2 ? 1 : -1) * (3 + i), z: 15 };
      squad.addSquadmate(at, cfg.cls ? { def: cfg.defs(cfg.cls), cap: 99 } : undefined);
    }
    GAME.simWatch.hit = (e, d, o) => { if (o && o.ally){ R.hits++; R.dmg += d; } };
    for (const [type, n, x, z] of cfg.foes) for (let i = 0; i < n; i++) GAME.spawnEnemy(type, { x: x + (i - (n - 1) / 2) * 3.4, y: 0, z, clone(){ return { ...this }; } }, {});
    const seen = new WeakSet(), was = new Map(), t0 = G.gt; let hp = player.hp;
    while (G.gt - t0 < cfg.tmax){
      frame(16.7);
      for (const b of GAME.bolts) if (b.ally && !seen.has(b)){ seen.add(b); R.shots++; }
      if (player.hp < hp) R.hero += hp - player.hp; player.hp = hp;
      for (const a of squad.allies){
        const w = was.get(a) || { hp: a.hp, s: a.state };
        if (a.hp < w.hp) R.took += w.hp - Math.max(0, a.hp);
        if (a.state === 'down' && w.s !== 'down') R.downs++;
        if (a.state !== 'down'){ R.up++; if (!a.target) R.idle++; }
        was.set(a, { hp: a.hp, s: a.state });
      }
      if (cfg.each) cfg.each(R);
      if (!enemies.some(e => !e.dead && !e.converted)){ R.won = 1; break; }
    }
    R.t = G.gt - t0; R.won ||= 0; R.left = enemies.filter(e => !e.dead).length; R.mode = G.mode; R.errs = (window.__errs || []).splice(0).slice(0, 2);
    player.up.hpMax = up0; player.hp = 100; GAME.simWatch.hit = null;
    for (const e of enemies) if (!e.dead) GAME.damageEnemy(e, 99999, player.vel.clone().set(0, 0, 1), 1);
    for (let i = 0; i < 160; i++) frame(16.7);
    return R;
  };
};

async function open(browser, hero){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => console.error('page error: ' + e.message));
  await page.addInitScript(INPAGE);
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); for (const h of ['jedi', 'mando', 'trooper']) localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_asktrain', '1'); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('sim', 'NotSupportedError')); };
  });
  await page.goto(pathToFileURL(DIST).href + '?' + hero, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 60000 });
  await page.$eval('#hero-' + hero, el => el.click());
  await page.$eval('#mode-sandbox', el => el.click());
  for (let i = 0; i < 10; i++){
    for (const sel of ['#goText', '#trainNo', '#forms [data-go]']) if (await page.isVisible(sel)) await page.$eval(sel, el => el.click()).catch(() => {});
    if (await page.waitForFunction(() => GAME.G.mode === 'play' && !GAME.G.paused, null, { timeout: 3000 }).then(() => true, () => false)) break;
  }
  if (!(await page.evaluate(() => GAME.G.mode === 'play'))) { await page.screenshot({ path: '/tmp/stuck.png' }).catch(() => {}); throw new Error('the sandbox did not start: ' + hero + ' ' + await page.evaluate(() => GAME.G.mode + ' ' + [...document.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.id + ':' + b.textContent.trim().slice(0, 30)).join('|'))); };
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  return page;
}

const jobs = [];
for (const [who, S] of Object.entries(SQUADS)) if (!WHO.length || WHO.includes(who))
  jobs.push({ who, S, fights: Object.entries(FIGHTS).filter(([f]) => !ONLY.length || ONLY.includes(f)) });
const browser = await launchSimBrowser(), rows = [];
// (one squad a page, all its fights in turn: opening the page takes longer than a fight)
await Promise.all(Array.from({ length: WORKERS }, async () => {
  for (let j; (j = jobs.shift());){
    const page = await open(browser, j.S.hero);
    for (const [fight, foes] of j.fights){
    const a = [];
    for (let r = 0; r < REPS; r++){
      const res = await page.evaluate((c) => { c.defs = (id) => GAME.squad.heroAllyDef(id); return SQSIM(c); }, { seed: 7919 * (r + 1), foes, n: j.S.n, cls: j.S.cls, tmax: 40, course: COURSE });
      a.push(res);
      if (OUT) appendFileSync(OUT, JSON.stringify({ who: j.who, fight: fight, ...res }) + '\n');
      if (res.errs.length) console.error(j.who, fight, res.errs);
    }
    const m = (f) => a.reduce((s, x) => s + f(x), 0) / a.length;
    rows.push([j.who, fight, Math.round(m(x => x.won) * 100) + '%', m(x => x.t).toFixed(1), Math.round(m(x => x.shots ? x.hits / x.shots : 0) * 100) + '%', m(x => x.dmg / x.t).toFixed(1), m(x => x.took).toFixed(0), m(x => x.downs).toFixed(2), m(x => x.hero).toFixed(0), Math.round(m(x => x.idle / x.up) * 100) + '%']);
    console.error('done', rows[rows.length - 1].join(' '));
    }
    await page.close();
  }
}));
await browser.close();
rows.sort((a, b) => Object.keys(SQUADS).indexOf(a[0]) - Object.keys(SQUADS).indexOf(b[0]) || Object.keys(FIGHTS).indexOf(a[1]) - Object.keys(FIGHTS).indexOf(b[1]));
for (const r of [['who', 'fight', 'won', 't', 'hit', 'dmg/s', 'took', 'downs', 'hero', 'idle'], ...rows]) console.log(r.map((c, i) => i < 2 ? c.padEnd(10) : String(c).padStart(7)).join(''));

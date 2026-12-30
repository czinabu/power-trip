// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// FOE SIM — how a group of foes really moves and attacks, on real maps of the BUILT game, frame by frame. A wave comes in
// from one side at a hero who can't die and never strikes back, and who stands (`hold`) or runs from place to place round
// the cover and stops a while at each (`roam`). Prints one row per group, averaged over the maps:
//   first     s until the first attack that is really aimed at him · quiet: the longest stretch (s) after that with none
//   shots/min bolts fired a minute per gunner · wall%: of those, stopped by cover · mate%: fired through another foe
//   hits/min  blows and bolts that would have reached him (his guard is down)
//   noshot%   share of a gunner's time in range with no line to him · idle%: share of it standing still with nothing to do
//   edge%     share of a gunner's time pressed against a wall or the edge of the map
//   bunch%    share of foes with another within 1.5 m · spread: degrees of him the gunners cover between them
//   stuck%    share of the time a foe a good way off is getting nowhere
//   npm run build && node tools/foe-sim/sim.mjs [--maps a,b] [--packs line,mixed] [--heroes jedi,mando,trooper] [--moves hold,roam]
//                                              [--reps 1] [--secs 30] [--workers 3] [--dist other/index.html] [--json out.json]
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { writeFileSync } from 'fs';

const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 ? argv[i + 1] : d; };
const list = (k, d) => opt(k, d).split(',');
const MAPS = list('maps', 'temple,foundry,prison,hangar,canyon'), PACKS = list('packs', 'line,mixed,blades'), HEROES = list('heroes', 'jedi,mando,trooper'), MOVES = list('moves', 'hold,roam');
const REPS = +opt('reps', 1), SECS = +opt('secs', 30), WORKERS = +opt('workers', 3), JSON_OUT = opt('json', null);
if (opt('dist', null)) process.env.GAME_DIST = opt('dist');
const PACK = {
  line: { blaster: 6, officer: 1, grenadier: 1 }, mixed: { grunt: 4, blaster: 4, brute: 1 }, blades: { acolyte: 2, duelist: 1, grunt: 2 },
  guns: { blaster: 8 }, rush: { grunt: 6, brute: 1 },
};
const jobs = [];
for (const hero of HEROES) for (const map of MAPS) for (const pack of PACKS) for (const move of MOVES) for (let r = 0; r < REPS; r++) jobs.push({ hero, map, pack, move, seed: r * 977 + 11 });

const inPage = ({ map, pack, move, seed, secs, types }) => {
  const { G, player, enemies } = GAME, N = GAME.nav, P = T.P;
  let s = seed * 48271 % 2147483647 || 1; const real = Math.random, rnd = () => (s = s * 48271 % 2147483647) / 2147483647;
  Math.random = rnd;
  try {
    GAME.sandboxClear(); T.step(2); for (const e of enemies) e.dead = true;
    GAME.buildArena(GAME.mapLevels()[map]); G.sandboxGod = true; T.step(3);
    if (GAME.squad && GAME.squad.clearSquad) GAME.squad.clearSquad();
    for (const e of [...enemies]) e.hp = 0; GAME.sandboxClear(); T.step(2);
    const half = GAME.shared.arenaHalf, halfZ = GAME.shared.arenaHalfZ || half, lim = Math.min(half, 40) - 3, limZ = Math.min(halfZ, 40) - 3;
    const h0 = GAME.findClearSpawn(0, Math.min(limZ * 0.4, 12), 1.6); T.put(h0.x, h0.z);
    G.diff = 'knight'; G.waveTotal = 5;
    // the wave: together, from one side, a walk of 16 m or more off
    let from = null; for (let i = 0; i < 300 && !from; i++){ const a = rnd() * Math.PI * 2, d = 16 + rnd() * 8, x = h0.x + Math.sin(a) * d, z = h0.z + Math.cos(a) * d; if (Math.abs(x) < half - 4 && Math.abs(z) < halfZ - 4 && GAME.navClearance(x, z) > 1.4 && GAME.navRoute(x, z, h0.x, h0.z, 1, 60000)) from = { x, z }; }
    if (!from) return { err: 'no room' };
    const foes = [];
    for (const [type, n] of Object.entries(types)) for (let i = 0; i < n; i++){
      const p = GAME.findClearSpawn(from.x + (rnd() - 0.5) * 7, from.z + (rnd() - 0.5) * 7, 1.1); GAME.spawnEnemy(type, P().clone().set(p.x, 0, p.z));
      const e = enemies[enemies.length - 1]; foes.push({ e, x: p.x, z: p.z, far: 0 });
    }
    const M = { first: null, quiet: 0, shots: 0, wall: 0, mate: 0, hits: 0, gT: 0, noshot: 0, idle: 0, edge: 0, bunch: 0, bn: 0, spread: 0, sn: 0, stuck: 0, fn: 0, swings: 0, whiff: 0, flips: 0, melT: 0 };
    let last = 0, goal = null, rest = 2, was = new Set(), t = 0; const live = new Map();
    const walls = (x, z) => { for (const c of GAME.solids){ if (c.climbable || c.y0 || c.thin || c.h < 1.45) continue; const dx = P().x - x, dz = P().z - z; let a = 0, b = 1;
      if (c.box){ for (const [o, d, m, w] of [[x, dx, c.x, c.hx], [z, dz, c.z, c.hz]]){ if (Math.abs(d) < 1e-6){ if (Math.abs(o - m) > w) a = 2; continue; } let q = (m - w - o) / d, r = (m + w - o) / d; if (q > r) [q, r] = [r, q]; a = Math.max(a, q); b = Math.min(b, r); } if (a < b) return true; }
      else { const L = dx*dx + dz*dz || 1, k = Math.max(0, Math.min(1, ((c.x - x) * dx + (c.z - z) * dz) / L)); if (Math.hypot(x + dx*k - c.x, z + dz*k - c.z) < c.r) return true; } } return false; };
    const threat = () => { if (M.first == null) M.first = t; else M.quiet = Math.max(M.quiet, t - last); last = t; };
    const frames = Math.round(secs * 60);
    for (let f = 0; f < frames; f++){
      t = f / 60; player.hp = player.maxHp || 100; player.stam = 100; if (player.down) player.down = false; G.yaw = Math.atan2(-(from.x - P().x), -(from.z - P().z));
      if (move === 'roam'){
        if (goal){ if (T.walk(goal.x, goal.z, 6, 0.8)){ goal = null; rest = 3; } }
        else if ((rest -= 1 / 60) <= 0){ for (let i = 0; i < 60 && !goal; i++){ const x = (rnd() * 2 - 1) * lim, z = (rnd() * 2 - 1) * limZ, d = Math.hypot(x - P().x, z - P().z); if (d > 10 && d < 24 && GAME.navClearance(x, z) > 0.9 && GAME.navRoute(P().x, P().z, x, z, 0, 20000)) goal = { x, z }; } if (!goal) rest = 1; T.way = null; }
      } else { T.put(h0.x, h0.z, P().y); }
      const st = foes.map(o => [o.e.state, o.e.struck]);
      T.step(1);
      // bolts: who fired, through whom, and where they end
      for (const b of GAME.bolts) if (!b.friendly && !live.has(b)){
        const p = b.mesh.position, dx = P().x - p.x, dz = P().z - p.z, L = Math.hypot(dx, dz) || 1; let mate = false;
        for (const o of foes) if (o.e !== b.src && !o.e.dead){ const q = o.e.group.position, k = ((q.x - p.x) * dx + (q.z - p.z) * dz) / L; if (k > 0.8 && k < L - 0.5 && Math.abs((q.x - p.x) * dz - (q.z - p.z) * dx) / L < 0.4) mate = true; }
        live.set(b, { near: 99 }); M.shots++; if (mate) M.mate++; if (walls(p.x, p.z)) M.wall++; else threat();
      }
      for (const [b, r] of live) if (!r.done){ const p = b.mesh.position; r.near = Math.min(r.near, Math.hypot(p.x - P().x, p.z - P().z)); if (!GAME.bolts.includes(b)){ r.done = 1; if (r.near < 1) M.hits++; } }
      foes.forEach((o, i) => { const e = o.e; if (e.struck && !st[i][1] && e.state === 'strike'){ M.swings++; threat(); if (e.missK) M.whiff++; else M.hits++; } });
      if (f % 15 || f < 90) continue;
      const alive = foes.filter(o => !o.e.dead), ang = [];
      for (const o of alive){
        const e = o.e, p = e.group.position, d = Math.hypot(p.x - P().x, p.z - P().z), v = Math.hypot(p.x - o.x, p.z - o.z) * 4, vx = p.x - o.x, vz = p.z - o.z; o.x = p.x; o.z = p.z;
        M.fn++; if (d > e.t.range + 4 && e.state === 'chase' && v < 0.7) M.stuck++;
        if (o.vx != null && v > 1 && vx * o.vx + vz * o.vz < -0.3 * Math.hypot(vx, vz) * Math.hypot(o.vx, o.vz) && Math.hypot(o.vx, o.vz) > 0.25) M.flips++;
        o.vx = vx; o.vz = vz;
        let nn = 99; for (const q of alive) if (q !== o) nn = Math.min(nn, Math.hypot(q.e.group.position.x - p.x, q.e.group.position.z - p.z)); M.bn++; if (nn < 1.5) M.bunch++;
        if (!e.t.ranged) continue;
        M.gT++; const w = walls(p.x, p.z); if (w && d < e.t.range) M.noshot++;
        if (e.state === 'chase' && v < 0.35) M.idle++;
        if (GAME.navClearance(p.x, p.z) < 0.95) M.edge++;
        if (d < e.t.range * 1.1) ang.push(Math.atan2(p.x - P().x, p.z - P().z));
      }
      if (ang.length > 1){ ang.sort((a, b) => a - b); let g = ang[0] + Math.PI * 2 - ang[ang.length - 1]; for (let i = 1; i < ang.length; i++) g = Math.max(g, ang[i] - ang[i - 1]); M.spread += 360 - g * 180 / Math.PI; M.sn++; }
    }
    if (G.mode !== 'play') return { err: 'the game left play: ' + G.mode };
    M.quiet = Math.max(M.quiet, t - last); if (M.first == null) M.first = secs;
    M.guns = foes.filter(o => o.e.t.ranged).length; M.n = foes.length; M.secs = secs;
    for (const e of [...enemies]) e.hp = 0; GAME.sandboxClear();
    return M;
  } finally { Math.random = real; }
};
const browser = await launchSimBrowser(), out = [], errors = [];
await Promise.all(Array.from({ length: WORKERS }, async () => {
  let page = null, hero = null;
  for (;;){
    let k = jobs.findIndex(j => j.hero === hero); if (k < 0) k = 0;
    const j = jobs.splice(k, 1)[0]; if (!j) break;
    if (j.hero !== hero){ if (page) await page.close(); page = await steppedPage(browser, hero = j.hero, errors); }
    const r = await page.evaluate(inPage, { ...j, secs: SECS, types: PACK[j.pack] }).catch(e => ({ err: e.message.slice(0, 300) }));
    if (r.err) console.log('  ', j.hero, j.map, j.pack, j.move, r.err); else out.push({ ...j, ...r });
  }
}));
await browser.close();
const rows = {}; for (const r of out) (rows[`${r.hero} ${r.pack} ${r.move}`] ||= []).push(r);
const sum = (a, k) => a.reduce((s, r) => s + (r[k] || 0), 0), pc = (a, b) => b ? (a / b * 100).toFixed(0) + '%' : '-';
const table = {};
for (const k of Object.keys(rows).sort()){ const a = rows[k], n = a.length, gm = a.reduce((s, r) => s + r.guns * r.secs / 60, 0), min = sum(a, 'secs') / 60;
  table[k] = { n, first: (sum(a, 'first') / n).toFixed(1), quiet: (sum(a, 'quiet') / n).toFixed(1), 'shots/min': gm ? (sum(a, 'shots') / gm).toFixed(1) : '-', 'wall%': pc(sum(a, 'wall'), sum(a, 'shots')), 'mate%': pc(sum(a, 'mate'), sum(a, 'shots')), 'hits/min': (sum(a, 'hits') / min).toFixed(1),
    'swings/min': (sum(a, 'swings') / min).toFixed(1), 'whiff%': pc(sum(a, 'whiff'), sum(a, 'swings')), 'noshot%': pc(sum(a, 'noshot'), sum(a, 'gT')), 'idle%': pc(sum(a, 'idle'), sum(a, 'gT')), 'edge%': pc(sum(a, 'edge'), sum(a, 'gT')), 'bunch%': pc(sum(a, 'bunch'), sum(a, 'bn')), spread: sum(a, 'sn') ? (sum(a, 'spread') / sum(a, 'sn')).toFixed(0) : '-', 'stuck%': pc(sum(a, 'stuck'), sum(a, 'fn')), 'turns%': pc(sum(a, 'flips'), sum(a, 'fn')) }; }
console.table(table);
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(out));
if (errors.length) console.log('page errors:', [...new Set(errors)].slice(0, 5).join('\n'));

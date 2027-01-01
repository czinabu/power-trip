// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SMOKE: HOW EACH ENEMY STRAFES (enemies/strafe.js, data/foe-strafe.js). Two shooters or four blades of a kind against a hero who stands
// still: does it keep moving round him in attack range, in its kind's own way, and still attack?
//   npm run build && npm run smoke:foe-strafe      ONLY=blaster,brute · OUT=file.json writes the paths walked
import { writeFileSync } from 'fs';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

// least metres round him a second · most of the time it may stand · feet while it aims: moving, planted, or either
const WANT = {
  blaster: [0.8, 0.45, 'moves'], sniper: [0.35, 0.85, 'still'], officer: [0.35, 0.75, 'still'], grenadier: [0.4, 0.75, 'still'], flyer: [1.5, 0.3, 'moves'],
  grunt: [0.6, 0.6], brute: [0.25, 0.8], phalanx: [0.3, 0.8], lancer: [1, 0.6], duelist: [0.5, 0.6], acolyte: [0.5, 0.6],
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(WANT), jobs = [...ONLY], errors = [], browser = await launchSimBrowser(), rows = {};
let failed = false;

const run = ([type, seed]) => {
  const { G, player, enemies } = GAME, P = T.P; let s = seed; const real = Math.random; Math.random = () => (s = s * 48271 % 2147483647) / 2147483647;
  try {
    GAME.sandboxClear(); T.step(2); for (const e of enemies) e.dead = true;
    GAME.buildArena(GAME.mapLevels().temple); G.sandboxGod = true; T.step(3); if (GAME.squad && GAME.squad.clearSquad) GAME.squad.clearSquad();
    for (const e of [...enemies]) e.hp = 0; GAME.sandboxClear(); T.step(2);
    const h = GAME.findClearSpawn(0, 6, 1.6); T.put(h.x, h.z); G.diff = 'knight'; const foes = [];
    for (const k of GAME.ENEMY_TYPES?.[type]?.ranged ?? /blaster|sniper|officer|grenadier|flyer/.test(type) ? [-1, 1] : [-1.5, -0.5, 0.5, 1.5]){ const p = GAME.findClearSpawn(h.x + k * 3, h.z - 11, 1.1); GAME.spawnEnemy(type, P().clone().set(p.x, 0, p.z)); const e = enemies[enemies.length - 1]; e.hp = e.maxHp = 1e6; foes.push({ e, path: [] }); }
    const M = { n: 0, round: 0, stood: 0, aim: 0, aimT: 0, turns: 0, attacks: 0, t: 0 };
    for (let f = 0; f < 60 * 24; f++){
      player.hp = player.maxHp || 100; T.put(h.x, h.z, P().y);
      const was = foes.map(o => o.e.state); T.step(1);
      foes.forEach((o, i) => {
        const e = o.e, p = e.group.position, dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz) || 1;
        if (was[i] === 'windup' && e.state !== 'windup') M.attacks++;
        if (f % 6 === 0) o.path.push([+p.x.toFixed(2), +p.z.toFixed(2), e.state === 'windup' ? 1 : 0]);
        const lx = o.x, lz = o.z; o.x = p.x; o.z = p.z;
        if (lx == null || f < 240 || d > e.t.range + 5) return;   // (still coming in)
        const vx = (p.x - lx) * 60, vz = (p.z - lz) * 60, v = Math.hypot(vx, vz), side = (vx * -dz + vz * dx) / d;
        if (e.state === 'windup'){ M.aimT++; M.aim += v; return; }
        if (e.state !== 'chase' && e.state !== 'recover' || !e.t.ranged && e.openUntil > G.gt) return;   // (in a swing or a lunge, or standing open after one)
        M.n++; M.round += Math.abs(side); if (v < 0.3) M.stood++;
        if (Math.abs(side) > 0.4){ const q = Math.sign(side); if (o.q && o.q !== q) M.turns++; o.q = q; }
      });
    }
    return { round: M.round / M.n, stood: M.stood / M.n, aim: M.aimT ? M.aim / M.aimT : 0, turns: M.turns / foes.length / 20 * 60, attacks: M.attacks, alive: G.mode === 'play', h: [h.x, h.z], paths: foes.map(o => o.path) };
  } finally { Math.random = real; }
};
const faults = (type, r) => {
  const [least, idle, feet] = WANT[type], bad = [];
  if (!r.alive) bad.push('the hero died'); if (!r.attacks) bad.push('it never attacked');
  if (r.round < least) bad.push('hardly strafes'); if (r.stood > idle) bad.push('stands about');
  if (feet === 'moves' && r.aim < 0.4) bad.push('stands still to aim'); if (feet === 'still' && r.aim > 0.5) bad.push('moves over its shot');
  return bad;
};
const together = (rounds) => { const mean = k => rounds.reduce((n, r) => n + r[k], 0) / rounds.length; return { ...rounds[0], ...Object.fromEntries(['round', 'stood', 'aim', 'turns', 'attacks'].map(k => [k, mean(k)])), alive: rounds.every(r => r.alive) }; };
await Promise.all([0, 1].map(async () => {
  const page = await steppedPage(browser, 'jedi', errors);
  while (jobs.length){
    const type = jobs.shift(), rounds = [await page.evaluate(run, [type, 90210])];
    let r = rounds[0], bad = faults(type, r);
    // (20 s of four brutes comes out anywhere from 0.2 to 0.7 m/s, by how the pack shuts itself in, and two officers from 0.2 to 1.05, standing 47 to 85% of it: one
    // that falls short plays seven more rounds, and the eight count together. With two more, every fifth such officer still failed by chance)
    if (bad.length){ for (const seed of [4711, 1138, 77, 2024, 31337, 555, 8080]) rounds.push(await page.evaluate(run, [type, seed])); r = together(rounds); bad = faults(type, r); }
    rows[type] = r; failed ||= bad.length > 0;
    console.log(`${bad.length ? 'FAIL' : ' ok '} ${type.padEnd(10)} ${r.round.toFixed(2)} m/s round him · stands ${(r.stood * 100).toFixed(0)}% · ${r.turns.toFixed(0)} turns a minute · aiming ${r.aim.toFixed(2)} m/s · ${r.attacks.toFixed(0)} attacks ${rounds.length > 1 ? `(rounds of ${rounds.map(q => q.round.toFixed(2)).join(', ')}) ` : ''}${bad.join(', ')}`);
  }
}));
await browser.close();
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(rows));
if (errors.length){ failed = true; console.log('page errors:', [...new Set(errors)].slice(0, 5).join('\n')); }
console.log(failed ? 'FOE STRAFE: FAIL' : 'FOE STRAFE: ok'); process.exit(failed ? 1 : 0);

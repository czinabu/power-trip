// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHERE THE ENEMIES GO AND WHAT THEY SHOOT PAST, on the BUILT game: the firing line (enemies/firing.js) and the ways to
// anybody but this browser's hero (enemies/route.js).
//   npm run build && npm run smoke:foe-lines        (ONLY=low,fan,wall,goal,run,partner · GAME_DIST=another build)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const only = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [];
const browser = await launchSimBrowser();
let failed = false;
const CASES = {
  // a knee-high wall between them: he is shot at over it
  low(kit){
    const { G } = GAME; kit.walls([{ x: 0, z: 5, hx: 6, hz: 0.4, h: 1, box: true }]); T.put(0, 0);
    const e = kit.foe('blaster', 0, 9); let shots = 0; const seen = new Set();
    T.step(360, () => { for (const b of GAME.bolts) if (!b.friendly && !seen.has(b)){ seen.add(b); shots++; } });
    T.need(shots >= 2, 'a gunner nine metres off, behind a knee-high wall, fired ' + shots + ' shots in 6 s'); return shots + ' shots over it';
  },
  // six of them, come in from the one side: each in a place of its own, in front of him
  fan(kit){
    kit.walls([]); T.put(0, 0); const foes = []; for (let i = 0; i < 6; i++) foes.push(kit.foe('blaster', (i % 3 - 1) * 1.6, 15 + (i > 2 ? 1.7 : 0)));
    T.step(480); let near = 0, wide = 0, n = 0;
    T.step(360, i => { if (i % 15) return; n++; const a = foes.map(e => Math.atan2(e.group.position.x - T.P().x, e.group.position.z - T.P().z)); wide += Math.max(...a) - Math.min(...a);
      foes.forEach((e, k) => { if (foes.some((o, j) => j !== k && o.group.position.distanceTo(e.group.position) < 1.4)) near++; }); });
    const deg = wide / n * 180 / Math.PI; T.need(deg > 60, 'six gunners cover only ' + deg.toFixed(0) + ' degrees of him'); T.need(deg < 175, 'they are all round him: ' + deg.toFixed(0) + ' degrees'); T.need(near / n / 6 < 0.12, 'shoulder to shoulder ' + (near / n / 6 * 100).toFixed(0) + '% of the time');
    return deg.toFixed(0) + ' degrees, ' + (near / n / 6 * 100).toFixed(0) + '% shoulder to shoulder';
  },
  // a tall wall between them: it walks out to where it can see him
  wall(kit){
    kit.walls([{ x: 0, z: 6, hx: 3.5, hz: 0.5, h: 3.4, box: true }]); T.put(0, 0); const e = kit.foe('blaster', 0, 10); let at = 0; const seen = GAME.bolts.length;
    const ok = T.until(() => { at++; return GAME.bolts.some(b => !b.friendly && b.src === e); }, 420); T.need(ok, 'behind a wall, it had not found a shot in 7 s'); return 'a shot after ' + (at / 60).toFixed(1) + ' s';
  },
  // sent at a mission's goal with walls in the way and the hero far off on the other side: it gets to the goal
  goal(kit){
    kit.walls([{ x: 0, z: 4, hx: 9, hz: 0.5, h: 3.4, box: true }, { x: -9, z: 0, hx: 0.5, hz: 4.5, h: 3.4, box: true }, { x: 9, z: 0, hx: 0.5, hz: 4.5, h: 3.4, box: true }]);
    T.put(0, 20); const foes = [kit.foe('grunt', 0, 8), kit.foe('blaster', 2, 8), kit.foe('brute', -2, 8)]; const pos = T.P().clone().set(0, 0, 0); for (const e of foes) e.goal = { pos, aggro: 4 };
    let t = 0; const d = e => e.group.position.distanceTo(pos), ok = T.until(() => { t++; return foes.every(e => d(e) < (e.t.ranged ? e.t.range : 6) && e.group.position.z < 3.5); }, 1200);
    T.need(ok, 'sent at the goal, and 20 s later they are ' + foes.map(e => e.type + ' ' + d(e).toFixed(1) + ' m').join(', ') + ' from it'); return 'there in ' + (t / 60).toFixed(1) + ' s';
  },
  // a hero running across in front of them: they come in ahead of him, not round behind
  run(kit){
    kit.walls([]); T.put(-14, 0); const foes = [kit.foe('grunt', -4, 14), kit.foe('grunt', -2, 15)]; for (const e of foes) e.spd = 6.2; let x = -14, t = 0;
    const ok = T.until(() => { t++; T.put(x += 0.1, 0); return foes.some(e => e.group.position.distanceTo(T.P()) < 4.5); }, 300);
    T.need(ok, 'he ran ' + (t / 10).toFixed(0) + ' m across in front of them and nobody got near'); T.need(t < 200, 'it took them ' + (t / 60).toFixed(1) + ' s to get near a hero running across in front of them'); return 'near him in ' + (t / 60).toFixed(1) + ' s';
  },
  // after a co-op partner on the far side of a U-shaped wall: round it, not into it
  partner(kit){
    kit.walls([{ x: 0, z: 0, hx: 6, hz: 0.5, h: 3.4, box: true }, { x: -6, z: 3, hx: 0.5, hz: 3.5, h: 3.4, box: true }, { x: 6, z: 3, hx: 0.5, hz: 3.5, h: 3.4, box: true }]);
    T.put(0, 24); const two = { id: 'test', local: false, name: 'TWO', pos: T.P().clone().set(0, 0, -7), vel: T.P().clone().set(0, 0, 0), down: false, here: true, hero: 'jedi' };
    GAME.heroes.push(two);
    try { const foes = [kit.foe('grunt', 0, 3), kit.foe('brute', 1.5, 4)]; for (const e of foes) e.pick = () => two; let t = 0;
      const ok = T.until(() => { t++; return foes.every(e => e.group.position.distanceTo(two.pos) < 7); }, 900); T.need(ok, 'after a partner, and 15 s later they are ' + foes.map(e => e.group.position.distanceTo(two.pos).toFixed(1) + ' m').join(' and ') + ' off'); return 'there in ' + (t / 60).toFixed(1) + ' s';
    } finally { GAME.heroes.splice(GAME.heroes.indexOf(two), 1); }
  },
};
try {
  for (const hero of ['jedi', 'mando']){
    const page = await steppedPage(browser, hero, errors);
    for (const [name, fn] of Object.entries(CASES)){
      if (only && !only.includes(name) || hero === 'mando' && !['low', 'fan'].includes(name)) continue;
      const r = await page.evaluate(({ src, name }) => {
        const { solids, enemies, G } = GAME; let seed = 7; const real = Math.random; Math.random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
        const kit = {
          walls(list){ GAME.squad.clearSquad(); for (const e of enemies){ e.dead = true; } T.step(150); solids.splice(0, solids.length, ...list); GAME.nav.buildNav(); G.diff = 'knight'; G.waveTotal = 5; G.sandboxGod = true; GAME.player.hp = 1e6; },
          foe(type, x, z){ GAME.spawnEnemy(type, T.P().clone().set(x, 0, z), { plain: true, arm: 'maul' }); const e = enemies[enemies.length - 1]; e.state = 'chase'; e.st = 0; e.group.position.set(x, 0, z); return e; },
        };
        try { const ok = new Function('return {' + src + '}')()[name](kit); T.need(G.mode === 'play', 'he did not live through it'); return { ok }; } catch(e){ return { bad: e.message }; } finally { Math.random = real; }
      }, { src: fn.toString(), name });
      if (r.bad) failed = true;
      console.log((r.bad ? 'FAIL ' : ' ok  ') + hero + ' ' + name + ': ' + (r.bad || r.ok));
    }
    await page.close();
  }
} finally { await browser.close(); }
if (errors.length){ failed = true; console.log('page errors:\n' + [...new Set(errors)].slice(0, 5).join('\n')); }
console.log(failed ? 'FOE LINES: FAIL' : 'FOE LINES: ok');
process.exit(failed ? 1 : 0);

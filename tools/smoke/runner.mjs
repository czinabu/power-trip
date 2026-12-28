// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SOMEBODY RUNNING FROM YOU (game/runner.js, data/chases.js), on the built game, for each hero in a chase of theirs:
// running alone doesn't catch it, a hit from behind trips it up, a squadmate's doesn't, a real swing or shot at arm's
// length stops it and starts the fight, it breaks away with a lead once it is hurt, pressing it runs it out of breath,
// and what you did to it on the run is there in the last duel. An arcade contract that is only the chase runs too.
//   npm run smoke:runner     (HERO=jedi or HERO=gate-wake, only that)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { player, enemies } = GAME, { M, P, step, until, put, need, note, dist } = T;
  const s = () => M().s, it = () => enemies.find(e => e.rails), R = () => s().run;
  const alongAt = (d) => { const L = s().P; d = Math.max(0, Math.min(L.len, d)); let k = 0; while (k < L.pts.length - 2 && d > L.cum[k + 1]) k++; const a = L.pts[k], b = L.pts[k + 1], t = (d - L.cum[k]) / (L.cum[k + 1] - L.cum[k] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  // a hero `sp` m/s down the route, `from` m behind it to begin with (or held at `hold` m behind it)
  let at = 0; const after = (sp) => () => { T.clear(e => e === s().clash); at = Math.min(at + sp / 60, s().d); put(...alongAt(at), it() ? Math.max(0, it().group.position.y - 0.5) : 0); };
  const behind = (d) => { at = s().d - d; put(...alongAt(at)); };
  const plain = () => { s().stand.forEach(t => t.done = true); s().amb.forEach(a => a.fired = true); };
  // an arcade contract that is the chase and nothing else (no duel after it to say how the quarry fights)
  window.playAlone = () => {
    try {
      const { arcadeContract } = GAME.arcade; let d = null;
      for (let i = 1; i < 4000 && !d; i++){ const c = arcadeContract(i); if (c.objectives[0].kind === 'pursuit' && !c.objectives.some(o => o.kind === 'duel')) d = c; }
      need(d, 'no contract is a chase alone'); need(T.start(d.id, 0), 'it never started'); plain(); step(240);
      const e = it(); need(e && e.hp > 0 && Number.isFinite(e.hp), 'nobody is running'); T.up(); return { ok: true, say: d.title + ': ' + M().def.source + ', ' + e.callName + ' runs' };
    } catch (x){ T.up(); return { ok: false, say: String(x.stack || x) }; }
  };
  window.playRun = (id, n) => {
    try {
      const begin = () => { need(T.start(id, n), 'it never started'); need(M().o.kind === 'pursuit', 'not a chase'); plain(); step(200); need(it() && !s().clash, 'nobody is running'); };
      // the same speed as a sprint, from 12 m back: still not caught, and still in reach
      begin(); behind(12); let near = 99; step(420, () => { after(8.3)(); if (it()) near = Math.min(near, dist(it().group.position)); return !!s().clash || s().d > s().P.len - 12; });
      need(!s().clash, 'a sprint alone caught it'); need(s().d - at < 40, 'it is out of reach: ' + (s().d - at).toFixed(0) + ' m'); note('a sprint gets within ' + near.toFixed(0) + ' m');
      // shot from behind: it stumbles, and runs on
      begin(); behind(14); let e = it(), hp = e.hp, d0 = s().d; step(30); const v0 = (s().d - d0) * 2; T.hit(e, e.maxHp * 0.02); need(e.hp < hp, 'the shot did nothing'); need(R().tripT > 0, 'the shot did not trip it up'); d0 = s().d; step(30); const v1 = (s().d - d0) * 2;
      need(v1 < v0 * 0.75, 'it stumbled at ' + v1.toFixed(1) + ' m/s, and was running at ' + v0.toFixed(1)); need(!s().clash, 'a shot from far off caught it'); note(v0.toFixed(1) + ' m/s, ' + v1.toFixed(1) + ' hit');
      step(150); hp = e.hp; GAME.damageEnemy(e, e.maxHp * 0.02, P().clone().set(0, 0, 1), 1, false, false, { ally: true }); need(e.hp < hp && !(R().tripT > 0), 'a squadmate tripped it up');
      step(20); GAME.damageEnemy(e, 0, P().clone().set(0, 0, -1), 10, false, false, { slide: 4, power: 'pull' }); need(R().tripT > 0.9 && R().back > 0, 'a pull did not haul it back');
      // the hero's own attack, close behind it: caught, and a fight
      begin(); e = it(); hp = e.hp; let k = 0;
      need(until(() => s().clash, 240, () => { if (s().clash || !it()) return; T.clear(); const p = e.group.position, w = e.group.rotation.y; put(p.x - Math.sin(w) * 2.6, p.z - Math.cos(w) * 2.6, p.y); GAME.G.yaw = player.faceYaw = w; GAME.G.pitch = 0; if (++k % 12 === 1) T.down(); if (k % 12 === 7) T.up(); }), 'a swing at its back never caught it'); T.up();
      need(s().clash === e && !e.rails && enemies.includes(e), 'it is not the one that was running'); note('caught in ' + (k / 60).toFixed(1) + ' s of swinging');
      need(until(() => e.state !== 'stagger' && e.state !== 'recover', 300), 'it never fought back');
      // hurt, it breaks away, with a lead on somebody running after it
      need(until(() => !s().clash, 900, () => { T.clear(o => o === e); if (s().clash) { T.by(e, 3); if (++k % 20 === 0) T.hit(e, e.maxHp * 0.03); } }), 'it never broke away'); need(it() === e, 'somebody else ran off'); need(e.hp < hp * 0.95, 'the fight cost it nothing');
      at = s().d - 3; const h1 = e.hp; step(150, after(8.3)); need(s().clash || s().d > s().P.len - 10 || s().d - at > 6, 'it got a lead of ' + (s().d - at).toFixed(1) + ' m'); note('a lead of ' + (s().d - at).toFixed(0) + ' m'); need(e.hp === h1, 'hurt by nobody');
      // kept close, it runs out of breath
      begin(); let blown = false; e = it(); step(1500, () => { T.clear(); if (R().blownT > 0) blown = true; if (blown || !it()) return true; if (s().d > s().P.len - 14) s().d = 10; R().graceT = 9; behind(7); }); need(blown, 'it never tires (' + JSON.stringify([s().clash && s().clash.state, +R().wind.toFixed(2), Math.round(s().d), Math.round(s().P.len), Math.round(dist(e.group.position))]) + ')'); d0 = s().d; step(30); note('out of breath: ' + ((s().d - d0) * 2).toFixed(1) + ' m/s');
      // what it lost is there at the end
      T.hit(e, e.maxHp * 0.02); e.hp = e.maxHp * 0.7; step(2); while (M().o && M().o.kind !== 'duel'){ if (M().o.kind === 'pursuit') GAME.skipObjective(); T.until(() => M().o, 900); }
      need(until(() => T.foe() && T.foe().state !== 'spawn', 1500), 'no duel'); const f = T.foe(); need(f.hp / f.maxHp < 0.75 && f.hp / f.maxHp > 0.6, 'it came to the duel at ' + (f.hp / f.maxHp).toFixed(2)); need(!f.rails && !f.runner && enemies.filter(x => x.callName === f.callName).length === 1, 'there are two of it');
      return { ok: true, say: T.notes.splice(0).join(' · ') };
    } catch (x){ T.up(); return { ok: false, say: (x.message || x) + '   (' + T.notes.splice(0).join(' · ') + ')' }; }
  };
};

const RUNS = [['jedi', 'pursuit', 0], ['mando', 'pursuit', 1], ['trooper', 'side:relic-thief', 0], ['trooper', 'gate-wake', 1], ['jedi', 'arcade', 0]].filter(r => !process.env.HERO || r[0] === process.env.HERO || r[1] === process.env.HERO);
const browser = await launchSimBrowser(), errors = []; let failed = 0;
await Promise.all([0, 1].map(async () => { while (RUNS.length){
  const [h, id, n] = RUNS.shift(), t0 = Date.now(), page = await steppedPage(browser, h, errors); await page.evaluate(install);
  const r = await page.evaluate(([id, n]) => id === 'arcade' ? playAlone() : playRun(id, n), [id, n]); if (!r.ok) failed++;
  console.log((r.ok ? 'ok   ' : 'FAIL ') + (id + ' (' + h + ')').padEnd(28) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); await page.close(); } }));
await browser.close();
if (errors.length){ failed++; console.log([...new Set(errors)].slice(0, 5).join('\n').slice(0, 2000)); }
console.log(failed ? '\nRUNNER SMOKE FAILED' : '\neverybody who ran was run down'); process.exit(failed ? 1 : 0);

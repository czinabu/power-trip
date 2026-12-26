// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BRUTE'S TWO WEAPONS (data/enemies.js BRUTE_BLADE), on the BUILT game, frames stepped by hand with the drawing off
// (tools/stepped-page.mjs): about half of them bring the vibrosword, each weapon has its own answer, neither turns a cut, and
// every mode sends both. ONLY=share,answers runs just those · HERO=mando as another hero.
//   npm run build && npm run smoke:brutes

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, enemies } = GAME, T = window.T, { P, live, step, until, put, hit, need, note } = T;
  const wipe = () => { for (let i = 0; i < 12 && live().length; i++){ for (const e of live()) e.hp = 1; T.clear(); step(20); } need(!live().length, 'they would not clear'); };
  const bring = (arm, z = 6, opts = {}) => { wipe(); put(0, 0); G.yaw = 0; const p = P().clone(); p.set(0, 0, z); GAME.spawnEnemy('brute', p, { arm, plain: true, ...opts }); const e = enemies.at(-1); e.hp = e.maxHp = 1e5; return e; };
  /* `tries` swings met one way: move(e, frames since the lock) runs each frame of it. Returns how many landed */
  const meet = (arm, move, tries = 8) => {
    let landed = 0, strings = 0;
    for (let i = 0; i < tries; i++){
      const e = bring(arm, 4); need(until(() => e.state === 'windup', 900), arm + ': it never swung (' + e.state + ')');
      const C = arm === 'sword' ? 0.22 : 0.4; let k = 0, n = 1, was = 'windup'; T.tough = false; player.hp = 100; let low = 100;
      until(() => { if (e.state === 'windup' && was === 'strike') n++; was = e.state; return e.state === 'recover' || e.state === 'stagger'; }, 400, () => { low = Math.min(low, player.hp); if (e.state === 'strike' || e.st <= C) move(e, ++k); });
      if (Math.min(low, player.hp) < 97) landed++; if (n > 1) strings++; T.tough = true;
    }
    note(arm + ': ' + landed + '/' + tries); return { landed, strings };
  };
  // out to the side at a run from the moment it locks, or straight back
  const side = (e) => { P().x += 6 / 60; }, back = (e) => { P().z -= 7.5 / 60; };
  window.CHECKS = {
    share(){
      wipe(); const got = []; for (let i = 0; i < 60; i++){ const p = P().clone(); p.set(0, 0, 12); GAME.spawnEnemy('brute', p, { plain: true }); got.push(enemies.at(-1).arm); if (i % 10 === 9) wipe(); }
      const n = got.filter(a => a === 'sword').length; need(n >= 13 && n <= 39, n + ' of 60 with the sword'); note(n + ' of 60 bring the sword');
      need(bring('', 12, { arm: undefined, named: true }).arm === 'maul', 'a named brute lost its maul');
      wipe(); GAME.spawnChampion(); const w = enemies.at(-1); need(w.warbringer && w.arm === 'maul' && w.dp.brace, 'the Warbringer came with ' + w.arm);
    },
    answers(){
      const ms = meet('maul', side), ss = meet('sword', side), sb = meet('sword', back), still = meet('sword', () => {});
      note(`hit by, of 8: maul sidestepped ${ms.landed}, sword sidestepped ${ss.landed}, sword backed out of ${sb.landed}, stood still ${still.landed} (${still.strings} came straight back)`);
      need(ms.landed <= 1, 'a sidestep no longer beats the maul'); need(ss.landed >= 5, 'a sidestep beats the sword'); need(sb.landed <= 2, 'backing off does not beat the sword'); need(still.landed >= 7, 'the sword misses a hero who stands there');
    },
    unguarded(){
      const e = bring('sword', 4); e.aiHold = true; need(e.dp && e.dp.open && !(e.dp.block > 0), 'it has a guard'); let hurt = 0; for (let i = 0; i < 20; i++){ const h = e.hp; hit(e, 10); step(8); if (e.hp < h) hurt++; } need(hurt === 20, 'it turned ' + (20 - hurt) + ' of 20 cuts');
    },
    // each side's uniform, with either weapon
    sides(){ const was = 'empire'; for (const s of ['purge', 'choir', 'turned', 'drill']){ GAME.sides.set(s); for (const a of ['maul', 'sword']){ const e = bring(a, 9); need(e.way === s && e.arm === a && e.group.userData.weaponArm, s + ' with a ' + a); step(30); } } wipe(); GAME.sides.set(was); },
    sandbox(){ wipe(); put(0, 0); GAME.sandboxSpawn('bruteSword'); need(live().at(-1).arm === 'sword', 'the sword row'); GAME.sandboxSpawn('brute'); need(live().at(-1).arm === 'maul', 'the maul row'); wipe(); },
    // both turn up wherever brutes are sent
    survival(){ GAME.startEndless(); G.mode = 'play'; step(30); G.endlessWave = 13; const got = new Set(); for (let i = 0; i < 6 && got.size < 2; i++){ for (let k = 0; k < 6; k++) G.spawnQueue.push({ type: 'brute', t: 0, delay: 0 }); step(400); for (const e of live()) if (e.type === 'brute' && !e.warbringer) got.add(e.arm); wipe(); } need(got.size === 2, 'Survival sends only ' + [...got]); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(30); },
  };
  window.runCheck = (name) => { T.notes.length = 0; T.tough = true; try { window.CHECKS[name](); return { ok: true, say: T.notes.join(' · ') }; } catch (e){ T.tough = true; return { ok: false, say: e.message + ' (' + T.notes.join(', ') + ')' }; } };
};

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser(), errors = [];
const page = await steppedPage(browser, process.env.HERO || 'jedi', errors); await page.evaluate(install);
let failed = 0, ran = 0;
for (const n of ['share', 'answers', 'unguarded', 'sides', 'sandbox', 'survival']){
  if (ONLY && !ONLY.includes(n)) continue;
  const t0 = Date.now(), e0 = errors.length, r = await page.evaluate(n => runCheck(n), n), bad = !r.ok || errors.length > e0; ran++; if (bad) failed++;
  console.log((bad ? 'FAIL ' : 'ok   ') + n.padEnd(10) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (errors.length > e0) console.log('     ' + [...new Set(errors.slice(e0))].slice(0, 3).join('\n     '));
}
await browser.close();
console.log(failed || !ran ? '\nBRUTES SMOKE FAILED: ' + failed + ' of ' + ran : '\nall ' + ran + ' checks of the brutes pass');
process.exit(failed || !ran ? 1 : 0);

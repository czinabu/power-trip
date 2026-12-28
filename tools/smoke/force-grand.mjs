// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GRAND POWERS SMOKE TEST (data/force-grand.js, fx/force-grand.js): every Force power, on the BUILT game stepped by hand:
//   · at Force Level 1 nothing is added to it; at 4 stones, at 6 the wall of air too, at 8 the split floor, and all of it is gone again soon after
//   · in the sandbox and in a mission alike; two players' duel looks the same for both; no error on the way
//   npm run build && npm run smoke:force-grand
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

let failed = false;
const errors = [], check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; };
const browser = await launchSimBrowser(), page = await steppedPage(browser, 'jedi', errors);
const got = await page.evaluate(() => {
  const { G, player: p, enemies } = GAME, V = (x, z) => T.P().clone().set(x, 0, z), out = { powers: {} };
  const parts = []; T.P(); GAME.player.group.parent.traverse(o => { if (/^grand/.test(o.name)) parts.push(o); });
  const CAST = { push: ['f', {}], pull: ['c', {}], barrier: ['v', { barrier: true, throw: false }], repulse: ['r', { repulse: true, judge: false }], slam: ['x', { slam: true, mend: false }], mend: ['x', { mend: true, slam: false }] };
  const cast = (id, lv, foes = 3) => {
    G.sbForceLevel = G.forceLevel = lv;
    for (const e of [...enemies]) e.dead = true; T.step(170);
    T.put(0, 0); G.yaw = p.faceYaw = Math.PI; G.pitch = 0; p.barrierT = 0; for (const k in p.cds) p.cds[k] = 0;
    G.unlocked = { ...G.unlocked, push: true, pull: true, ...CAST[id][1] };
    for (let i = 0; i < foes; i++){ GAME.spawnEnemy('grunt', V((i % 7 - 3) * 1.2, -4 - Math.floor(i / 7))); const e = enemies.at(-1); e.dummy = true; e.home = { x: 0, z: -4 }; e.hp = e.maxHp = 4000; }
    T.step(40); p.force = 100; if (id === 'mend') { T.tough = false; p.hp = 40; }
    const seen = new Set(), k = CAST[id][0];
    for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { key: k, code: 'Key' + k.toUpperCase(), bubbles: true }));
    for (let i = 0; i < 75; i++){ T.step(1); for (const o of parts) if (o.visible) seen.add(o.name.slice(5)); }
    T.tough = true; p.barrierT = 0; T.step(150);
    return [...seen].sort().join('+') + (parts.some(o => o.visible) ? ' STILL THERE' : '');
  };
  for (const id in CAST) out.powers[id] = [1, 4, 6, 8, 10].map(lv => cast(id, lv));
  const was = G.duel; G.duel = true; out.duel = [1, 10].map(lv => { G.forceLevel = lv; return GAME.force.lookLevel(); }); G.duel = was;
  T.start('refuge', 0); out.mission = [1, 10].map(lv => cast('push', lv)); out.lv = G.forceLevel;
  return out;
});
const all = 'Crack+Stones+Wall';
for (const id in got.powers){
  const want = ['', 'Stones', 'Stones+Wall', id === 'mend' ? 'Stones+Wall' : all, id === 'mend' ? 'Stones+Wall' : all];
  if (id === 'barrier') want[1] = '';   // (its own grit does the stones' part: fx/ward-fx.js)
  if (id === 'barrier'){ want[2] = 'Wall'; want[3] = want[4] = 'Crack+Wall'; }
  check(got.powers[id].join() === want.join(), `${id}: grows with the level (${got.powers[id].map(s => s || 'as it was').join(', ')})`);
}
check(got.duel[0] === got.duel[1], `a duel between players looks the same for both (level ${got.duel})`);
check(got.mission[0] === '' && got.mission[1] === all, `a mission shows it as the sandbox does (${got.mission.map(s => s || 'as it was')})`);
check(!errors.length, 'no errors ' + errors.slice(0, 3).join('\n'));
await browser.close(); console.log(failed ? '\nFORCE GRAND FAILED' : '\nFORCE GRAND OK'); process.exit(failed ? 1 : 0);

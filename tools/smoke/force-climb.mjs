// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CLIMB SMOKE TEST (data/force-level.js POWER_GROWTH): how many of a squad each Force power takes off their feet, and how far it
// moves them, at every Force Level, on the BUILT game stepped by hand:
//   · as the game starts nobody is thrown by anything, saber out or holstered; by level 5 a Push throws a group
//   · no level ever does less than the one before it · nobody is lifted (Grasp) before its level
//   · the same in the sandbox and in a mission; two players' duel stays on its own even terms
//   npm run build && npm run smoke:force-climb        GAME_DIST=other/index.html: print another build's numbers next to these
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

let failed = false;
const errors = [], check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; };
const inPage = (want) => {
  const { G, player: p, enemies } = GAME, V = (x, z) => T.P().clone().set(x, 0, z), LV = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], out = {};
  const KIT = { push: { push: true }, pull: { pull: true }, slam: { slam: true, mend: false }, repulse: { repulse: true, judge: false } }, KEY = { push: 'f', pull: 'c', slam: 'x', repulse: 'r' };
  const squad = (id) => id === 'push' || id === 'pull' ? [[-1, -2.6], [1, -2.6], [0, -4], [-2.4, -5], [2.4, -5], [0, -6.5], [-3.6, -8], [3.6, -8], [0, -10]]
    : [[0, 2.4], [2.4, 0], [-2.4, 0], [0, -2.4], [4, 4], [-4, 4], [4, -4], [-4, -4], [0, 8]];
  // [how many left their feet, the furthest any was moved (m)]
  const cast = (id, lv, holstered, rank = 0) => {
    G.sbForceLevel = G.forceLevel = lv; G.mastery = { push: rank, pull: rank }; G.stance = 'shiicho';
    GAME.sandboxClear(); T.step(3);
    T.put(0, 0); G.yaw = p.faceYaw = Math.PI; G.pitch = 0; for (const k in p.cds) p.cds[k] = 0;
    G.unlocked = { ...G.unlocked, ...KIT[id] }; p.holstered = !!holstered; p.manualDraw = !holstered;
    const foes = squad(id).map(([x, z]) => { GAME.spawnEnemy('grunt', V(x, z)); const e = enemies.at(-1); e.dummy = true; e.home = V(x, z); e.hp = e.maxHp = 4000; return e; });
    T.step(35); T.put(0, 0); G.yaw = p.faceYaw = Math.PI; G.pitch = 0.12; p.force = 100; p.holstered = !!holstered; p.lastPalmHit = -9;
    foes.forEach((e, i) => { const [x, z] = squad(id)[i]; e.group.position.set(x, e.group.position.y, z); e.home = V(x, z); });
    const at = foes.map(e => e.group.position.clone()), far = foes.map(() => 0), down = new Set();
    for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { key: KEY[id], code: 'Key' + KEY[id].toUpperCase(), bubbles: true }));
    T.step(100, () => { foes.forEach((e, i) => { if (e.state === 'knockdown' || e.state === 'ragdoll') down.add(e); far[i] = Math.max(far[i], Math.hypot(e.group.position.x - at[i].x, e.group.position.z - at[i].z)); }); });
    p.holstered = false;
    return [down.size, +Math.max(...far).toFixed(1)];
  };
  for (const id in KIT) if (want.includes(id)) out[id] = LV.map(lv => cast(id, lv));
  if (want.includes('holstered')) out.holstered = LV.map(lv => cast('push', lv, true));
  if (want.includes('mastered')) out.mastered = LV.map(lv => cast('push', lv, false, lv < 3 ? 1 : 2));
  if (!want.includes('numbers')) return out;
  // the holstered Force blows' throw, and who may be lifted, straight from the numbers
  const F = GAME.force, H = GAME.CFG.holster;
  out.palm = LV.map(lv => Math.max(H.spin.knock, H.counter.knock, H.finish.forward.knock, H.charge.knock[1]) * H.power * F.growPower('palm', { knock: 1 }, lv, 0.5).knock);
  out.grasp = LV.map(lv => lv >= F.powerArrives('grasp'));
  const was = G.duel; G.duel = true; G.sandbox = false; out.duel = F.growPower('push', { knock: 21, range: 15, angle: 1.15 }); G.duel = was; G.sandbox = true;
  T.start('refuge', 0); out.mission = [1, 5, 10].map(lv => cast('push', lv));
  return out;
};
// (three pages at once, a share of the casts each)
const PARTS = [['push', 'pull'], ['holstered', 'slam'], ['mastered', 'repulse', 'numbers']], got = {};
const browser = await launchSimBrowser();
await Promise.all(PARTS.map(async (want) => { const page = await steppedPage(browser, 'jedi', errors); Object.assign(got, await page.evaluate(inPage, want)); await page.close(); }));
const show = (a) => a.map(([n, m]) => n + '/' + m + 'm').join('  ');
for (const id of ['push', 'holstered', 'mastered', 'pull', 'slam', 'repulse']) console.log('     ' + id.padEnd(10) + show(got[id]));
console.log('     palm      ' + got.palm.map(n => n.toFixed(0)).join('  '));
check(got.push[0][0] === 0 && got.holstered[0][0] === 0 && got.mastered[0][0] === 0, 'at the start a Push staggers them and throws nobody, holstered or mastered');
check(got.push[0][1] > 0.4, `...but it still moves them (${got.push[0][1]} m)`);
check(got.palm[0] <= 16, 'at the start no Force blow of the bare hands throws anybody');
check(got.push[3][0] >= 1, 'at level 4 it knocks down a man close by'); check(got.push[4][0] >= 4, `at level 5 it throws a group (${got.push[4][0]} of 9)`);
for (const id of ['push', 'holstered', 'pull']) check(got[id].every((v, i, a) => !i || v[0] >= a[i - 1][0]), `${id}: no level throws fewer than the one before`);
check(got.push[9][0] > got.push[4][0], `at level 10 it throws more than at 5 (${got.push[9][0]} to ${got.push[4][0]})`);
check(got.grasp.indexOf(true) === 4, 'nobody is lifted before level 5');
check(got.duel.knock === 21 && got.duel.range === 15 && got.duel.angle === 1.15, 'a duel between players is on even terms');
check(got.mission[0][0] === 0 && got.mission[1][0] >= 4 && got.mission[2][0] >= got.mission[1][0], `a mission climbs as the sandbox does (${show(got.mission)})`);
check(!errors.length, 'no errors ' + errors.slice(0, 3).join('\n'));
await browser.close(); console.log(failed ? '\nFORCE CLIMB FAILED' : '\nFORCE CLIMB OK'); process.exit(failed ? 1 : 0);

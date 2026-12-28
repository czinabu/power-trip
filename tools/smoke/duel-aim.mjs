// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE AIMED BLOCK AND TRADED TURNS (data/duel-guard.js GUARD_AIM; data/enemies.js ENGAGE.trade), on the BUILT game stepped by
// hand: a Knight's cut goes past a block on the wrong side and an adept's doesn't, a parry catches any side, a lesser foe is
// held while a better one swings, and two duellists share their turns without ever striking together.
//   ONLY=aim,guest,pair runs just those.
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], browser = await launchSimBrowser();
let bad = 0;
const setup = () => {
  const { G, player } = GAME;
  G.loadout = ['niman', null, null]; GAME.switchStance('niman', true); G.stance = 'niman'; G.diff = 'knight'; T.tough = false;
  T.foe = (o, x = 0) => { G.sbFoeForm = 'niman'; G.sbFoeRank = o.rank; GAME.spawnEnemy('acolyte', T.P().clone().set(x, 0, 2.2), {}); const e = GAME.enemies.at(-1); e.hp = e.maxHp = 1e5; T.until(() => e.state !== 'spawn', 400); e.home = { x, z: 2.2 }; return e; };
  T.clean = () => { for (const o of [...GAME.enemies]) o.dead = true; T.step(100); T.put(0, 0); G.yaw = 0; };
  const mouse = (t) => document.dispatchEvent(new MouseEvent(t, { button: 2, bubbles: true }));
  T.guard = (on) => mouse(on ? 'mousedown' : 'mouseup');
  T.tap = (k) => { GAME.keys[k] = true; T.step(2); GAME.keys[k] = false; T.step(8); };
};
const aim = (guest) => {
  const { G, player } = GAME, out = {};
  // `e` cuts at you on `line` with the guard sent `key`'s way: what came of it
  const blow = (e, line, key, { parry } = {}) => {
    T.guard(false); T.step(45); player.hp = 100; player.stam = 100; player.flinchT = 0; player.gbT = 0; player.reviveGuardT = 0; T.put(0, 0); G.yaw = 0;
    e.group.position.set(0, 0, 2.2);
    if (parry){ T.guard(true); T.step(2); } else { T.guard(true); T.step(40); if (key) T.tap(key); }
    const hp = player.hp, st = player.stam = 100, res = GAME.hurtPlayer(10, e.group.position, false, true, false, { by: e, line });
    T.guard(false);
    return { res, lost: Math.round(hp - player.hp), stam: Math.round(st - player.stam) };
  };
  const make = (o) => { T.clean(); const e = T.foe(o); e.aiHold = true; if (guest){ e.net = true; e.netState = 'chase'; e.ng = GAME.duel.duelRec(Object.assign(Object.create(e), { net: false })); GAME.duel.netProfile(e); } return e; };
  let e = make({ rank: 'knight' });
  out.right = blow(e, 'R', 'd'); T.need(out.right.res === 'blocked', 'a block aimed at the cut should hold: ' + JSON.stringify(out));
  out.wrong = blow(e, 'R', 'a'); T.need(out.wrong.res !== 'blocked' && out.wrong.lost > 0, 'a Knight\'s cut should go past a block on the wrong side: ' + JSON.stringify(out));
  out.none = blow(e, 'L', null); T.need(out.none.res !== 'blocked', 'the guard found the side by itself: ' + JSON.stringify(out));
  out.high = blow(e, 'H', null); T.need(out.high.res === 'blocked', 'a guard pointed nowhere covers the head: ' + JSON.stringify(out));
  for (const L of ['L', 'R', 'H', 'Lo']) T.need(blow(e, L, null, { parry: true }).res === 'parried', 'a timed parry should catch a cut on ' + L);
  G.diff = 'padawan'; out.padawan = blow(e, 'R', 'a'); T.need(out.padawan.res === 'blocked' && out.padawan.stam > out.right.stam, 'on Padawan the wrong side holds, at a cost: ' + JSON.stringify(out)); G.diff = 'knight';
  G.aimBlock = false; T.need(blow(e, 'R', 'a').res === 'blocked', 'with the setting off the guard holds as it did'); G.aimBlock = true;
  if (!guest){
    e = make({ rank: 'adept' }); T.need(blow(e, 'R', 'a').res === 'blocked', 'an adept\'s cut is blocked for you on any side');
    e = make({ rank: 'adept' }); e.champion = true; T.need(blow(e, 'R', 'a').res !== 'blocked', 'a named duellist must be aimed at whatever its rank');
    // both kinds at once: the guard stays on the Knight's side, and the adept's cut is held all the same
    e = make({ rank: 'knight' }); const a = T.foe({ rank: 'adept' }, 1); a.aiHold = true; a.group.position.set(1, 0, 2);
    T.guard(true); T.step(20); e.state = 'windup'; e.st = 1.5; e.plan = { side: 'L', n: 0 }; T.tap('a');
    const both = GAME.hurtPlayer(10, a.group.position, false, true, false, { by: a, line: 'R' }), then = GAME.hurtPlayer(10, e.group.position, false, true, false, { by: e, line: 'L' });
    T.guard(false); T.need(both === 'blocked' && then === 'blocked', 'with both kinds on you: the adept ' + both + ', the Knight ' + then);
  }
  return out;
};
const pair = () => {
  const { G, player } = GAME, out = {};
  for (const diff of ['knight', 'master']){
    G.diff = diff; T.clean();
    const two = [T.foe({ rank: 'knight' }, -2), T.foe({ rank: 'knight' }, 2)], n = [0, 0], was = [false, false]; let both = 0, last = -1, same = 0, run = 0;
    T.step(60 * 40, () => {
      player.hp = 100; T.put(0, 0);
      const on = two.map(e => e.state === 'strike');
      if (on[0] && on[1]) both++;
      on.forEach((s, i) => { if (s && !was[i]){ n[i]++; } was[i] = s; });
      const turn = two.findIndex(e => e.token); if (turn >= 0 && turn !== last){ last = turn; same++; }
    });
    out[diff] = { strikes: n, both, changes: same };
    T.need(!both, 'two duellists struck at the same time: ' + JSON.stringify(out));
    T.need(Math.min(...n) >= 0.3 * (n[0] + n[1]) && same >= 6, 'they should share the turns: ' + JSON.stringify(out));
  }
  return out;
};
await Promise.all((ONLY || ['aim', 'guest', 'pair']).map(async (k) => {
  try {
    const page = await steppedPage(browser, 'jedi', errors);
    await page.evaluate(setup);
    console.log('ok   ' + k + ' ' + JSON.stringify(k === 'pair' ? await page.evaluate(pair) : await page.evaluate(aim, k === 'guest')));
    await page.close();
  } catch(e){ bad++; console.log('FAIL ' + k + ': ' + (e.message || e).split('\n')[0]); }
}));
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e);
console.log('\nDUEL AIM SMOKE: ' + (bad || errors.length ? 'FAILED' : 'PASSED'));
process.exit(bad || errors.length ? 1 : 0);

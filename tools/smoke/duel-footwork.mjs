// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE GROUND IN A DUEL (src/enemies/duel-ground.js), on the BUILT game stepped by hand: a duellist circles, presses and gives
// ground between its strikes and plants its feet before one, a blow drives whoever took or blocked it back, and a parry
// holds. Every hero.   ONLY=feet,jedi,mando,trooper runs just those.
//   npm run build && npm run smoke:duel-footwork
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { FEET, GIVE } from '../../src/data/duel-ground.js';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], browser = await launchSimBrowser();
let bad = 0;
// a duellist three metres off, on its feet and ready
const setup = () => {
  T.duellist = (type, opts = {}) => {
    for (const o of [...GAME.enemies]) o.dead = true;   // (T.clear can leave a tough duellist alive, and two of them share their turns)
    T.step(100); T.put(0, 0);
    if (GAME.squad && GAME.squad.clearSquad) GAME.squad.clearSquad();
    GAME.spawnEnemy(type, T.P().clone().set(0, 0, 3), opts); const e = GAME.enemies.at(-1);
    e.gearCd = 1e9; e.hp = e.maxHp = 1e5; T.until(() => e.state !== 'spawn', 400);
    return e;
  };
};
const feet = ({ still }) => {
  const { G, player } = GAME, out = {};
  for (const [name, type, opts] of [['magnaguard', 'duelist', {}], ['makashi', 'acolyte', { form: 'makashi', rank: 'knight' }], ['soresu', 'acolyte', { form: 'soresu', rank: 'master' }], ['ataru', 'acolyte', { form: 'ataru', rank: 'knight' }]]){
    const e = T.duellist(type, opts), n = { frames: 0, side: 0, away: 0, in: 0, late: 0, most: 0 };
    let x = e.group.position.x, z = e.group.position.z, wound = 0;
    T.step(1500, () => {
      const p = e.group.position, hx = T.P().x, hz = T.P().z, dx = p.x - hx, dz = p.z - hz, d = Math.hypot(dx, dz) || 1, mx = p.x - x, mz = p.z - z;
      G.yaw = Math.atan2(dx, dz); player.stam = 100; e.breath = 1e3; e.posture = 0;
      const out = (mx * dx + mz * dz) / d, round = Math.abs(mx * dz - mz * dx) / d;
      n.frames++; n.side += round; if (out > 0) n.away += out; else n.in -= out;
      if (Math.hypot(mx, mz) > n.most){ n.most = Math.hypot(mx, mz); n.at = e.state + (e.dodgeT > 0 ? ' dodge' : '') + (e.skipT > 0 ? ' skip' : ''); }
      wound = e.state === 'windup' ? wound + 1 : 0;   // (a quick answer begins mid-step: it has a moment to stop)
      if (wound > 12 && e.st < still - 0.12 && !e.give && round > 0.02) n.late++;
      x = p.x; z = p.z;
      T.put(0, 0);   // (you hold your spot)
    });
    for (const k of ['side', 'away', 'in', 'most']) n[k] = +n[k].toFixed(2);
    T.need(n.side > 5, name + ' hardly went round you: ' + JSON.stringify(n));
    T.need(n.away > 2 && n.in > 2, name + ' hardly came in or gave ground: ' + JSON.stringify(n));
    T.need(!n.late, name + ' was still sliding round as its blade came: ' + JSON.stringify(n));
    out[name] = n;
  }
  return out;
};
const blows = ({ hero, GIVE }) => {
  const { G, player, simWatch } = GAME, out = {};
  if (hero === 'jedi'){ G.loadout = ['niman', null, null]; GAME.switchStance('niman', true); G.stance = 'niman'; }
  if (hero === 'mando'){ player.weapon = 'single'; }   // (his beskar guard goes up with one blaster in hand)
  const e = T.duellist('acolyte', { form: 'niman', rank: 'knight' });
  // how far one blow of its moves you, with the guard down, up, or a parry just pressed
  const take = (how) => {
    T.put(0, 0); G.yaw = 0; player.moveVel.set(0, 0, 0); player.hp = 100; player.stam = 100; player.flinchAt = -9; player.flinchT = 0; player.lastParry = -9;
    e.aiHold = true; e.home = { x: 0, z: 2.4 }; e.group.position.set(0, 0, 2.4); player.blockHeld = false; player.parryT = 0; T.step(20); T.put(0, 0);
    if (how === 'block'){ player.blockHeld = true; T.step(12); T.put(0, 0); player.parryT = 0; player.beskarT = 0; }
    if (how === 'parry'){ if (hero === 'jedi') player.parryT = 0.2; else player.beskarT = 0.2; player.vel.set(0, 0, -5); }   // (already being carried back: a parry stops that too)
    const res = GAME.hurtPlayer(6, e.group.position.clone(), false, true, false, { by: e, line: 'H' });
    T.step(50); player.blockHeld = false;
    return { res, back: +(-T.P().z).toFixed(2) };
  };
  for (const how of ['hit', 'block', 'parry']) out[how] = take(how);
  T.need(out.hit.back > 0.3 && out.hit.back < 1.3, 'a hit should drive you back: ' + JSON.stringify(out));
  if (hero !== 'trooper' || out.block.res === 'blocked') T.need(out.block.back > 0.2 && out.block.back < 1.1, 'a block should give a little ground: ' + JSON.stringify(out));
  if (out.parry.res === 'parried') T.need(out.parry.back < out.block.back * 0.5, 'a parry should hold: ' + JSON.stringify(out));
  else T.need(hero !== 'jedi', 'the parry did not land: ' + JSON.stringify(out));
  if (hero !== 'jedi') return out;

  // your cuts on its guard drive it back; your parry drives it further
  let blocks = 0, back = 0; e.aiHold = false;
  let res = null; simWatch.guard = (o, r) => { if (o === e) res = r; };
  for (let i = 0; i < 40 && blocks < 8; i++){
    e.posture = 0; e.breath = 1e3; e.hp = 1e5; player.stam = 100; e.skipT = 0; e.state = 'recover'; e.st = 1; e.openUntil = 0; e.give = null; e.tokenRest = 2;
    T.by(e, 2); G.yaw = Math.atan2(e.group.position.x - T.P().x, e.group.position.z - T.P().z); G.pitch = 0; e.group.rotation.y = G.yaw + Math.PI; res = null;
    T.press(2); if (T.until(() => res === 'block' && e.give, 30)){ blocks++; back += Math.hypot(e.give.x, e.give.z) / GIVE.drag; }
    T.step(30);
  }
  simWatch.guard = null; out.foe = { blocks, back: +(back / blocks).toFixed(2) };
  T.need(blocks >= 5 && out.foe.back > 0.15 && out.foe.back < 1, 'its guard should give ground to your cuts: ' + JSON.stringify(out.foe));
  let sent = 0;
  for (let i = 0; i < 30 && sent < 3; i++){
    T.until(() => { player.hp = 100; player.stam = 100; e.posture = 0; e.breath = 1e3; T.by(e, 2.2); G.yaw = Math.atan2(e.group.position.x - T.P().x, e.group.position.z - T.P().z); return e.state === 'strike'; }, 600);
    e.cutRes = null; e.give = null; T.until(() => { player.parryT = 0.2; return e.cutRes || e.state !== 'strike'; }, 40);
    if (e.cutRes === 'parried'){ T.need(e.give || e.state === 'stagger', 'parried, and it stood its ground'); sent++; }
    T.step(40);
  }
  T.need(sent >= 3, 'its strikes were never parried'); out.sent = sent;
  return out;
};
await Promise.all((ONLY || ['feet', 'jedi', 'mando', 'trooper']).reduce((a, k, i) => (a[i % 2].push(k), a), [[], []]).map(async (run) => {
  for (const k of run){
    try {
      const page = await steppedPage(browser, k === 'feet' ? 'jedi' : k, errors);
      await page.evaluate(setup);
      console.log('ok   ' + k + ' ' + JSON.stringify(k === 'feet' ? await page.evaluate(feet, { still: FEET.still }) : await page.evaluate(blows, { hero: k, GIVE })));
      await page.close();
    } catch(e){ bad++; console.log('FAIL ' + k + ': ' + e.message.split('\n')[0]); }
  }
}));
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nDUEL FOOTWORK SMOKE: FAILED' : '\nDUEL FOOTWORK SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);

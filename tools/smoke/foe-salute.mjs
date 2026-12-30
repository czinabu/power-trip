#!/usr/bin/env node
// A DUELLIST LIGHTS ITS BLADE ITS FORM'S WAY, on the BUILT game (enemies/salute.js, game/duel-draw.js): in its entrance every form's
// flourish plays out inside the scene and ends in its ready stance with the blade lit, clear of the floor and its legs; in a fight
// the duellist facing you answers yours, stands its ground for it, and drops it for anything it has to do; and a co-op guest sees it.
//   npm run build && npm run smoke:foe-salute      (ONLY=scene,fight,coop)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { coopPair, need } from '../coop-pair.mjs';
import { foeGaps } from '../foe-gaps.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [];
let bad = 0, ran = 0;
const say = rows => { for (const r of rows){ ran++; if (!r.good) bad++; console.log((r.good ? 'ok   ' : 'FAIL ') + r.what + (r.good ? '' : '  ' + r.more)); } };

const scenes = () => {
  const { G, player: P, salutes, foeSaluteRules: R } = GAME, V = P.group.position.constructor, out = [], ok = (what, good, more = '') => out.push({ what, good: !!good, more: String(more) });
  G.sandboxGod = true; const step = () => { G.paused = false; P.hp = 100; __frame(); };
  const play = (form, name) => {
    for (const e of GAME.enemies) e.dead = true; T.step(20); T.put(0, 0); G.yaw = 0;
    if (!GAME.cutscene.playDuelIntro({ mid: 'test' + Math.random(), foe: 'acolyte', form, name, kicker: 'DUEL', scale: 1.05, at: [0, 7], tint: 0x8a2a30, line: 'Up.' })) return null;
    for (let i = 0; i < 2400 && !GAME.duelActor(); i++) step();
    const A = GAME.duelActor(); if (!A) return null;
    const r = { had: false, over: -1, low: 9, leg: 9, most: 0, lit: false, left: 0, off: 0 }; let was = null, n = 0;
    for (; G.cutscene && GAME.duelActor(); n++){
      step(); const a = GAME.duelActor(); if (!a) break;
      a.g.updateMatrixWorld(true); const g = __foeGaps(a.g), b = __foeBlade(a.g); r.low = Math.min(r.low, g[0]); r.leg = Math.min(r.leg, g[1]); if (was) r.most = Math.max(r.most, b.angleTo(was) * 57.3); was = b;
      if (a.on) r.had = true; else if (r.had && r.over < 0) r.over = n; r.lit = g[0] < 9; if (r.over >= 0) r.left++;
      const h = a.hold; if (h){ const want = a.g.userData.weaponArm.parent.localToWorld(h.blade.clone()).sub(a.g.userData.weaponArm.parent.localToWorld(new V())).normalize(); r.off = b.angleTo(want) * 57.3; }
    }
    GAME.cutscene.skipScene(); T.step(3); return r;
  };
  for (const f of Object.keys(salutes)) for (let v = 0; v < salutes[f].length; v++){
    R.whose.test = v; const r = play(f, 'test');
    ok(`${f} ${v + 1}: plays as it draws and is over inside the scene`, r && r.had && r.over > 0 && r.left > 6 && r.lit, r && JSON.stringify(r));
    ok(`${f} ${v + 1}: the blade never jumps, and stays off the floor and its legs`, r && r.most < 40 && r.low > (f === 'ataru' ? -0.25 : 0) && r.leg > 0 && r.off < 15, r && JSON.stringify(r));
  }
  const plain = play('vaapad', 'test'); ok('a form without one draws as before', plain && !plain.had && plain.lit, JSON.stringify(plain));
  G.igniteShow = false; const short = play('juyo', 'test'); G.igniteShow = true; ok('SHORT: it draws as before', short && !short.had && short.lit, JSON.stringify(short));
  return out;
};

const fight = () => {
  const { G, player: P, enemies, foeSaluteRules: R } = GAME, V = P.group.position.constructor, out = [], ok = (what, good, more = '') => out.push({ what, good: !!good, more: String(more) });
  G.sandboxGod = true; G.sbFoeRank = 'knight'; GAME.saluteRules.again = Infinity;   // (only his own key plays the hero's)
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
  const foe = (form, z = 9, type = 'acolyte') => { G.sbFoeForm = form; GAME.spawnEnemy(type, new V(0, 0, z), { plain: true }); const e = enemies.at(-1); e.hp = e.maxHp = 1e6; T.until(() => e.state !== 'spawn', 400); return e; };
  const hold = (e, z = 9) => { T.put(0, 0); G.yaw = 0; P.lastHurt = -9; e.group.position.set(0, e.group.position.y, z); e.state = 'chase'; e.token = false; e.gearCd = 1e9; };
  const fresh = () => { GAME.sandboxClear(); T.step(20); T.put(0, 0); };
  // your own key, and it answers
  const tap = () => { key('5', true); T.step(3); key('5', false); };
  fresh(); GAME.setLoadout(['soresu', null, null]); GAME.switchStance('soresu', true); if (!P.unlit) tap(); T.step(110);
  let e = foe('juyo'), mine = -1, its = -1; T.step(20, () => hold(e)); if (!P.unlit) tap(); T.step(60, () => hold(e)); hold(e);   // (put away again, should it have lit as the foe came)
  const on = [P.unlit, P.stowed, !!P.salute]; key('5', true); for (let i = 0; i < 90 && its < 0; i++){ T.step(1); if (i === 2) key('5', false); if (P.salute && mine < 0) mine = i; if (e.salute && e.salute.S) its = i; }
  ok('it answers yours, after yours has begun', mine >= 0 && its > mine + 15 && its < mine + 40, [mine, its, on]);
  const at = e.group.position.clone(); const n = T.until(() => !e.salute, 100); ok('it stands its ground for it', n && at.distanceTo(e.group.position) < 0.3, at.distanceTo(e.group.position));
  hold(e); T.step(20, () => hold(e)); GAME.answerSalute(P.group.position); ok('...and not again so soon', !e.salute);
  // every form
  for (const f of Object.keys(GAME.salutes)){ fresh(); e = foe(f); T.step(20, () => hold(e)); GAME.answerSalute(P.group.position); let had = false, most = 0, was = null; for (let i = 0; i < 130 && e.salute; i++){ T.step(1); if (!e.salute) break; if (e.salute.S) had = true; e.group.updateMatrixWorld(true); const b = __foeBlade(e.group); if (was) most = Math.max(most, b.angleTo(was) * 57.3); was = b; }
    ok(f + ': answers from its stance without a jump', had && !e.salute && most < 40, [had, most]); }
  // cut off
  const cuts = { 'a blow of its own': e => { e.state = 'windup'; e.st = e.wu = 1; }, 'your blade on it': e => GAME.damageEnemy(e, 5, P.group.position.clone().set(0, 0, 1), 1), 'you closing in': e => T.put(0, e.group.position.z - 3) };
  for (const k in cuts){ fresh(); e = foe('niman'); T.step(20, () => hold(e)); GAME.answerSalute(P.group.position); T.step(45); const on = !!(e.salute && e.salute.S); cuts[k](e); T.step(2); ok(k + ' ends it', on && !e.salute, [on, e.state, !!e.salute]); }
  // who doesn't
  const none = (what, e) => { T.step(20, () => hold(e, e.group.position.z)); GAME.answerSalute(P.group.position); ok(what, !e.salute, e.state); };
  fresh(); none('a trooper has nothing to say', foe(null, 9, 'grunt')); fresh(); e = foe('juyo', 9); T.step(20, () => hold(e, 3)); GAME.answerSalute(P.group.position); ok('one on top of you has no time', !e.salute);
  fresh(); e = foe('juyo'); const e2 = foe('niman', 12); T.step(20, () => { hold(e); e2.group.position.set(2, e2.group.position.y, 12); e2.state = 'chase'; }); GAME.answerSalute(P.group.position); ok('only the nearest of two', !!e.salute !== !!e2.salute && !!e.salute, [!!e.salute, !!e2.salute]);
  fresh(); G.igniteShow = false; none('SHORT: nobody does', foe('juyo')); G.igniteShow = true;
  G.sbFoeForm = null; return out;
};

const solo = async (name, fn) => {
  if (ONLY && !ONLY.includes(name)) return;
  const browser = await launchSimBrowser();
  try { const page = await steppedPage(browser, 'jedi', errors); await page.evaluate(foeGaps); say(await page.evaluate(`(${fn})()`)); }
  catch(e){ errors.push(name + ': ' + e.message); }
  await browser.close();
};
const coop = async () => {
  if (ONLY && !ONLY.includes('coop')) return;
  const pair = await coopPair({ port: +(process.env.PEER_PORT || 9095), errors, missions: ['warcamp'] });
  try {
    await pair.start('warcamp', 1, ['jedi', 'jedi']); const { host, guest, until } = pair;
    // a duellist off to the side of them both, stood still on the host's screen until it answers
    await host.evaluate(() => { const { G, enemies } = GAME, p = C.P(), V = p.constructor; G.sandboxGod = true; C.clear(); 
      GAME.spawnEnemy('acolyte', new V(p.x, 0, p.z - 9), { plain: true }); const e = window.F = enemies.at(-1); e.hp = e.maxHp = 1e6; window.At = [p.x, p.z]; window.saw = false;
      GAME.setFoeForm(e, 'juyo', 'knight'); C.each = () => { C.clear(o => o === e); C.put(At[0], At[1]); if (e.state !== 'spawn' && !e.salute){ e.state = 'chase'; e.group.position.x = At[0]; e.group.position.z = At[1] - 9; } if (e.salute && e.salute.S) saw = true; }; });
    const at = await host.evaluate(() => At); await guest.evaluate((at) => { window.saw = false; C.each = () => { C.put(at[0] + 1.5, at[1]); for (const e of GAME.enemies) if (e.net && e.salute && e.salute.S) saw = true; }; }, at);
    const nid = await until(host, () => F.state !== 'spawn' && F.ff && F.nid, 20, 'the duellist standing there');
    await until(guest, `GAME.enemies.some(e => e.nid === ${nid} && e.ff && e.state === 'chase')`, 20, 'the guest seeing it');
    await guest.evaluate(() => GAME.answerSalute(C.P()));
    await until(host, () => saw, 12, 'it answering the guest on the host\'s screen'); await until(guest, () => saw, 12, 'it answering on the guest\'s own');
    await until(guest, () => !GAME.enemies.some(e => e.salute), 12, 'its end there');
    say([{ what: 'co-op: it answers a guest, on both screens', good: true }]);
  } catch(e){ say([{ what: 'co-op: it answers a guest, on both screens', good: false, more: e.message }]); }
  await pair.close();
};
await Promise.all([solo('scene', scenes), solo('fight', fight).then(coop)]);
for (const e of [...new Set(errors)].slice(0, 6)) console.log('FAIL ' + e);
process.exit(bad || errors.length || !ran ? 1 : 0);

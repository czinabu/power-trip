#!/usr/bin/env node
// YOUR TURN TO LIGHT YOUR BLADE, in a duel's entrance, on the BUILT game (game/cutscene.js yourShot, player/holster.js sceneLight): once the
// foe's is lit the scene turns to you and waits a moment for the ignite key. Pressed, the longest flourish of your form plays and the
// fight starts with the blade lit; left alone, the blade is still on the belt and yours to light; and each player has their own in co-op.
//   npm run build && npm run smoke:duel-light      (ONLY=jedi,mando,trooper,coop)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { coopPair } from '../coop-pair.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [], on = n => !ONLY || ONLY.includes(n);
let bad = 0, ran = 0;
const say = rows => { for (const r of rows){ ran++; if (!r.good) bad++; console.log((r.good ? 'ok   ' : 'FAIL ') + r.what + (r.good ? '' : '  ' + r.more)); } };

const tools = () => {
  const { G, player: P } = GAME; window.out = []; window.ok = (what, good, more = '') => out.push({ what, good: !!good, more: typeof more === 'string' ? more : JSON.stringify(more) });
  window.key = (k) => { for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true })); };
  G.sandboxGod = true; window.step = () => { G.paused = false; P.hp = 100; __frame(); };
  window.kind = () => (GAME.cutscene.shotNow() || {}).kind;
  window.chip = () => { const b = document.querySelector('#cutscene .cs-draw'); return b.classList.contains('on') ? b.textContent : ''; };
  // an entrance, up to the shot it is asked for (a duel's, or a final boss's)
  window.enter = (to, boss) => {
    for (const e of GAME.enemies) e.dead = true; T.step(20); T.put(0, 0); G.yaw = 0;
    if (boss){ GAME.spawnFinale(boss, { x: 0, z: 9 }, {}); if (!GAME.cutscene.playBossIntro()) return false; }
    else if (!GAME.cutscene.playDuelIntro({ mid: 'light' + Math.random(), foe: 'acolyte', form: 'makashi', name: 'test', kicker: 'DUEL', scale: 1.05, at: [0, 7], tint: 0x8a2a30, line: 'Up.' })) return false;
    for (let i = 0; i < 3000 && G.cutscene && kind() !== to; i++) step();
    return kind() === to;
  };
  // on through the rest of it and `n` frames of play. What the blade did on the way
  window.rest = (n = 40) => {
    const r = { salute: null, shots: [], lit: -1, play: -1, atPlay: null, most: 0 }; let was = null; const V = P.group.position.constructor, q = P.group.quaternion.constructor;
    for (let i = 0, p = 0; i < 1500 && p < n; i++){
      const shot = kind() || 'play'; step(); if (r.shots.at(-1) !== shot) r.shots.push(shot);
      if (P.salute && !r.salute) r.salute = { form: P.salute.form, v: P.salute.v }; if (!P.unlit && r.lit < 0) r.lit = i;
      if (!G.cutscene){ if (!p++){ r.play = i; r.atPlay = { lit: !P.unlit, belt: !!P.stowed, salute: !!P.salute, hint: !!P.manualDraw }; } }
      const S = P.saberHand; if (S && !P.stowed){ P.group.updateMatrixWorld(true); const b = new V(0, 1, 0).transformDirection(S.matrixWorld).applyQuaternion(new q().copy(P.group.quaternion).invert()); if (was && P.salute) r.most = Math.max(r.most, b.angleTo(was) * 57.3); was = b; } else was = null;
    }
    r.end = { lit: !P.unlit, belt: !!P.stowed }; return r;
  };
  window.wear = (f) => { GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); T.step(20); };
};

const jedi = () => {
  const { G, player: P, salutes } = GAME;
  for (const f of Object.keys(salutes)){
    wear(f); const there = enter('yours'), was = { belt: P.stowed, unlit: P.unlit, chip: chip() }; for (let i = 0; i < 20; i++) step(); key('z'); const r = rest(), long = salutes[f].reduce((b, S, i, a) => S.dur > a[b].dur ? i : b, 0);
    ok(f + ': after the foe it is your turn, hilt on the belt, and the scene says which key', there && was.belt && was.unlit && /Ignite/.test(was.chip), was);
    ok(f + ': the longest flourish, whole, and the fight starts with the blade lit', r.salute && r.salute.v === long && r.atPlay && r.atPlay.lit && !r.atPlay.salute && r.end.lit && r.most < 45, r);
  }
  // pressed while the foe is still drawing: straight after
  wear('soresu'); let there = enter('draw'); for (let i = 0; i < 40; i++) step(); key('5'); const early = P.stowed && !P.reach; let r = rest();
  ok('pressed while the foe draws: yours comes right after it', there && early && r.salute && r.shots[0] === 'draw' && r.shots[1] === 'yours' && r.atPlay.lit, r);
  // left alone
  there = enter('yours'); r = rest(); ok('left alone: the scene goes on, and the blade is on the belt for the fight', there && !r.salute && r.atPlay && !r.atPlay.lit && r.atPlay.belt && !r.end.lit && r.atPlay.hint, r);
  key('z'); T.step(90); ok('...where the key lights it', !P.unlit);
  // the scene cut short, in the middle of it and while it was only asked for
  enter('yours'); key('z'); for (let i = 0; i < 30; i++) step(); const mid = !!P.salute; GAME.cutscene.skipScene(); T.step(3); const on = !!P.salute, lit = !P.unlit; T.step(80); ok('skipped in the middle of it: it plays on into the fight', mid && on && lit && !P.salute && !P.unlit, [mid, on, lit]);
  enter('draw'); key('z'); step(); GAME.cutscene.skipScene(); T.step(100); ok('asked for, and then skipped: it lights as the fight starts', !P.unlit && !P.stowed, [P.unlit, P.stowed]);
  // earlier in the scene the key is nothing
  enter('ready'); key('z'); step(); ok('before the foe draws, the key does nothing', P.stowed && !P.reach); r = rest(); ok('...and is not remembered', !r.salute && !r.atPlay.lit, r);
  // a key of your own, and a pad
  GAME.binds.bindKey('jedi', 'z', 'j'); there = enter('yours'); key('j'); step(); ok('your own key for it works', !!P.reach); rest(1); GAME.binds.bindKey('jedi', 'z', 'z');
  const B = Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false })), real = navigator.getGamepads; navigator.getGamepads = () => [{ connected: true, index: 0, id: 'test', mapping: 'standard', axes: [0, 0, 0, 0], buttons: B }];
  there = enter('yours'); const hold = (b, on) => { B[b].pressed = on; B[b].value = on ? 1 : 0; }; hold(4, true); step(); hold(14, true); step(); step(); ok('a controller: LB and left on the D-pad', there && !!P.reach && P.reach.scene); hold(4, false); hold(14, false); r = rest(); ok('...and it starts the fight lit', r.salute && r.atPlay.lit, r);
  navigator.getGamepads = real;
  // a boss
  GAME.sandboxClear(); T.step(5); wear('juyo'); there = enter('yours', 'vexis'); key('z'); r = rest(); ok('a final boss\'s arrival has it too', there && r.salute && r.atPlay.lit, r); GAME.sandboxClear(); T.step(5);
  // plain ways
  wear('vaapad'); there = enter('yours'); key('z'); r = rest(); ok('a form without a flourish lights it with the plain spin', there && !r.salute && r.atPlay.lit, r);
  wear('soresu'); G.igniteShow = false; there = enter('yours'); key('z'); r = rest(); G.igniteShow = true; ok('SHORT: the plain spin', there && !r.salute && r.atPlay.lit, r);
  return out;
};
const gunner = () => {
  const { G, player: P } = GAME, who = G.hero;
  let there = enter('draw'), r = rest(5); ok(who + ': a gun in hand, and the scene goes straight on', there && !r.shots.includes('yours') && r.play > 0, r);
  if (who === 'mando'){ P.up.darksaber = 1; G.unlocked.darksaber = true; GAME.switchWeapon('darksaber'); T.step(5); there = enter('yours'); const c = chip(); key('5'); r = rest(); ok('mando: the Darksaber has its turn', there && /Ignite/.test(c) && r.atPlay && r.atPlay.lit, { c, r }); }
  return out;
};

const solo = async (hero, fn) => {
  if (!on(hero)) return;
  const browser = await launchSimBrowser();
  try { const page = await steppedPage(browser, hero, errors); await page.evaluate(tools); say(await page.evaluate(`(${fn})()`)); } catch(e){ errors.push(hero + ': ' + e.message); }
  await browser.close();
};
const coop = async () => {
  if (!on('coop')) return;
  const pair = await coopPair({ port: +(process.env.PEER_PORT || 9097), errors, missions: [] }), what = 'co-op: each player lights their own, and the foe waits for both';
  try {
    await pair.start('refuge', 0, ['jedi', 'jedi']); const { host, guest } = pair, poll = { timeout: 60000, polling: 30 };
    for (const p of [host, guest]) await p.evaluate(() => { C.up(); C.each = null; GAME.G.igniteShow = true; GAME.setLoadout(['soresu', null, null]); GAME.switchStance('soresu', true); window.saw = null; window.foeIn = false;
      setInterval(() => { if (GAME.player.salute) saw = GAME.player.salute.v; }, 15); });
    await host.evaluate(() => GAME.startMission('refuge', 2));
    for (const p of [host, guest]) await p.waitForFunction(() => GAME.G.cutscene && GAME.cutscene.shotNow(), null, poll);
    // on to the draw on both, and only the guest lights theirs there
    await Promise.all([host, guest].map(p => p.waitForFunction(() => (GAME.cutscene.shotNow() || {}).kind === 'yours', null, poll)
      .then(() => p === guest && p.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }))))));
    await guest.waitForFunction(() => GAME.player.salute, null, poll);
    const early = await host.evaluate(() => GAME.enemies.some(e => e.champion && e.state !== 'spawn' && !e.dead) && GAME.G.cutscene);
    for (const p of [host, guest]) await p.waitForFunction(() => !GAME.G.cutscene, null, poll);
    const at = await Promise.all([host, guest].map(p => p.evaluate(() => ({ lit: !GAME.player.unlit, saw }))));
    await host.waitForFunction(() => GAME.enemies.some(e => e.champion && !e.dead), null, poll);
    say([{ what, good: !early && at[1].lit && at[1].saw === 0 && !at[0].lit && at[0].saw === null, more: JSON.stringify({ early, host: at[0], guest: at[1] }) }]);
  } catch(e){ say([{ what, good: false, more: e.message }]); }
  await pair.close();
};
await Promise.all([solo('jedi', jedi), solo('mando', gunner).then(() => solo('trooper', gunner)).then(coop)]);
for (const e of [...new Set(errors)].slice(0, 6)) console.log('FAIL ' + e);
process.exit(bad || errors.length || !ran ? 1 : 0);

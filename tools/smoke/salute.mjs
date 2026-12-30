#!/usr/bin/env node
// LIGHTING THE BLADE, on the BUILT game stepped by hand (player/holster.js, data/salutes.js): a form's own way of it plays when there is
// time: on your own press every time, by itself not again too soon, never with somebody on you, and anything you do ends it at once with the blade lit.
//   npm run build && npm run smoke:salute
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { bladeGaps } from '../blade-gaps.mjs';

const errors = [], browser = await launchSimBrowser();
let rows = [];
try {
  const page = await steppedPage(browser, 'jedi', errors);
  await page.evaluate(bladeGaps);
  rows = await page.evaluate(() => {
    const { G, player: h, enemies, keys, saluteRules: R, salutes } = GAME, V = h.group.position.constructor, out = [], again = R.again;
    G.sandboxGod = true;
    const ok = (what, good, more = '') => out.push({ what, good: !!good, more: String(more) });
    const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, bubbles: true }));
    const mouse = (b, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true }));
    const step = (n = 1) => { for (let i = 0; i < n; i++){ h.hp = 999; h.stam = 999; h.force = 999; for (const c in h.cds) h.cds[c] = 0; T.step(1); } };
    const wear = (f) => { GAME.setLoadout([f, null, null]); GAME.switchStance(f, true); G.stanceCd = 0; };
    // stood alone and quiet, the hilt on the belt
    const quiet = () => { for (const k of ['w', 'a', 's', 'd', 'Shift', ' ', '5']) key(k, false); mouse(0, false); mouse(2, false);
      GAME.sandboxClear(); G.spawnQueue.length = 0; step(30); h.group.position.set(0, h.group.position.y, 0); h.vel.set(0, 0, 0); h.moveVel.set(0, 0, 0);
      if (!h.unlit || h.salute){ if (h.salute) step(100); if (!h.unlit){ key('5', true); key('5', false); } step(110); } h.lastHurt = h.lastStrikeT = h.aimedAt = -9; };
    const tap = () => { key('5', true); step(3); key('5', false); };
    const upTo = (fn, n) => { for (let i = 0; i < n; i++){ if (fn()) return i; step(); } return fn() ? n : -1; };
    const fresh = () => { R.again = -1; }, soon = () => { R.again = again; };

    for (const f of Object.keys(salutes)){
      wear(f); quiet(); fresh();
      ok(f + ': at rest first', h.unlit && h.stowed && !h.salute, [h.unlit, h.stowed]);
      const x = h.group.position.x; tap(); const at = upTo(() => h.salute, 20), dur = h.salute && h.salute.S.dur, t = upTo(() => !h.salute, 120);
      ok(f + ': its own way of lighting plays, and ends lit', at >= 0 && Math.abs(t / 60 - dur) < 0.05 && !h.unlit && !h.stowed, [at, t, dur]);
    }
    quiet(); soon(); tap(); ok('your own press plays it again, however soon', upTo(() => h.salute, 20) >= 0);
    // the Obi-Ani goes low behind him: clear of the floor and of his legs all the way, stood still and on the run
    wear('soresu'); const both = salutes.soresu.splice(0); salutes.soresu.push(both[0]);
    for (const run of [false, true]){
      quiet(); G.yaw = 0; if (run){ key('w', true); step(40); } tap(); const on = upTo(() => h.salute, 20), least = [9, 9];
      for (let i = 0; i < 90 && h.salute; i++){ step(); const g = __gaps(); least[0] = Math.min(least[0], g[0]); least[1] = Math.min(least[1], g[1]); } key('w', false);
      ok('the Obi-Ani clears the floor and his legs' + (run ? ' on the run' : ''), on >= 0 && least[0] > 0.2 && least[1] > 0.1 && least[0] < 9, [on, ...least]);
    }
    salutes.soresu.length = 0; salutes.soresu.push(...both);
    // ...and so does every one of these, both of Jar'Kai's blades with them, whose second lights a beat after the first
    for (const f of ['djemso', 'shien', 'niman', 'juyo', 'jarkai']) for (const [v, S] of [...salutes[f]].entries()) for (const run of [false, true]){
      const all = salutes[f].splice(0); salutes[f].push(S); wear(f); quiet(); G.yaw = 0; if (run){ key('w', true); step(40); } tap();
      const on = upTo(() => h.salute, 20), least = [9, 9], goes = []; let one = -1, two = -1, was = null;
      for (let i = 0; i < 90 && h.salute; i++){ if (!h.unlit && one < 0) one = i; if (!h.unlit && h.offLit > 0.02 && two < 0) two = i; step(); const g = __gaps(); least[0] = Math.min(least[0], g[0]); least[1] = Math.min(least[1], g[1]);
        const b = h.group.worldToLocal(h.saberHand.localToWorld(new V(0, 1, 0))).sub(h.group.worldToLocal(h.saberHand.localToWorld(new V()))).normalize(); if (was && h.salute) goes.push(b.angleTo(was) * 57.3); was = b; } key('w', false);
      if (S.wheel && !S.wheel.from && !run){ const mid = goes.slice(Math.round(goes.length * 0.25), Math.round(goes.length * 0.6)); ok(`${f} ${v + 1} spins at one speed`, mid.length > 6 && Math.min(...mid) > 8 && Math.max(...mid) - Math.min(...mid) < 6, mid.map(n => n.toFixed(0))); }
      ok(`${f} ${v + 1} clears the floor and his legs` + (run ? ' on the run' : ''), on >= 0 && least[0] > 0.05 && least[1] > 0.05 && least[0] < 9, [on, ...least]);
      if (S.light2) ok(`jarkai ${v + 1}: the second blade lights after the first`, one >= 0 && Math.abs(two - one - (S.light2 - S.light) * 60) < 5 && h.offLit === 1, [one, two, h.offLit]);
      salutes[f].length = 0; salutes[f].push(...all);
    }
    quiet(); G.igniteShow = false; key('5', true); step(20); ok('SHORT never plays it', !h.salute && !h.unlit); key('5', false); G.igniteShow = true;
    fresh(); wear('vaapad'); quiet(); tap(); step(12); ok('a form without one lights as before', !h.salute && !h.unlit);

    // walking through it costs nothing: as far as with the quick draw
    wear('makashi');
    const walked = (full) => { quiet(); G.yaw = 0; G.igniteShow = full; key('w', true); step(40); const a = h.group.position.clone(); tap(); let was = false; for (let i = 0; i < 65; i++){ step(); was = was || !!h.salute; } key('w', false); G.igniteShow = true; return [was, h.group.position.distanceTo(a)]; };
    const A = walked(true), B = walked(false);
    ok('you keep your pace', A[0] && !B[0] && Math.abs(A[1] - B[1]) < 0.05 && A[1] > 3, [A, B]);

    // cut off, before the blade is lit and after
    const does = { 'an attack': [() => mouse(0, true), () => h.atkT > 0], 'a guard': [() => mouse(2, true), () => h.blockHeld], 'a jump': [() => key(' ', true), () => !h.grounded || h.vy > 0],
      'a step': [() => { key('d', true); key('Shift', true); }, () => h.dashT > 0 || h.flip], 'a kick': [() => key('e', true), () => h.kickT > 0], 'a push': [() => key('f', true), () => h.castT > 0] };
    for (const late of [false, true]) for (const k in does){
      quiet(); fresh(); GAME.spawnEnemy('grunt', new V(0, 0, 12)); const e = enemies.at(-1); e.stunT = 99;
      tap(); if (upTo(() => h.salute, 20) < 0){ ok(k + ': nothing to cut', false); continue; }
      step(late ? 30 : 2); const lit = !h.unlit; e.stunT = 99;
      does[k][0](); const took = upTo(does[k][1], 12), gone = upTo(() => !h.salute && !h.unlit, 3);
      ok(k + (late ? ' ends it lit' : ' ends it before it is lit'), lit === late && took >= 0 && took <= 3 && gone >= 0 && gone <= 1, [lit, took, gone]);
      for (const c of ['e', 'f']) key(c, false);
    }

    // a fight coming to you
    const comes = (d) => { quiet(); GAME.spawnEnemy('grunt', new V(0, 0, d)); const e = enemies.at(-1); for (let i = 0; i < 300 && e.state === 'spawn'; i++) step(); e.group.position.set(0, 0, d); let saw = false; for (let i = 0; i < 60; i++){ step(); saw = saw || !!h.salute; e.stunT = 9; } return [saw, !h.unlit]; };
    fresh(); const far = comes(14); ok('a fight arriving lights it with the salute', far[0] && far[1], far);
    soon(); const next = comes(14); ok('...and the next one quickly', !next[0] && next[1], next);
    fresh(); const near = comes(2.5); ok('with a foe on top of you, quickly', !near[0] && near[1], near);

    // a scene, a fresh start: nothing of it is left over
    quiet(); fresh(); tap(); upTo(() => h.salute, 20); GAME.startSandbox(); G.mode = 'play'; step(5);
    ok('a new start drops it', !h.salute, h.salute && h.salute.t);
    R.again = again;
    return out;
  });
} catch(e){ errors.push(e.message); }
await browser.close();
const bad = rows.filter(r => !r.good);
for (const r of rows) console.log((r.good ? 'ok   ' : 'FAIL ') + r.what + (r.good ? '' : '  ' + r.more));
for (const e of errors) console.log('FAIL ' + e);
process.exit(bad.length || errors.length || !rows.length ? 1 : 0);

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SPEEDER CHASE (data/speeder.js, src/speeder/, game/ride.js; docs/level-design.md, "A speeder chase"), on the BUILT game,
// frames stepped by hand with the drawing off (tools/stepped-page.mjs): how the speeder drives and what it hits, every answer
// to a rider, each hero's whole keyboard from the saddle, all three legs of the mission played by a scripted rider, a retry
// from each, the sandbox's road, the arcade's contracts on it, and back on foot afterwards. ONLY=ram,mando:ride runs just those.
//   npm run build && npm run smoke:speeder

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, enemies, bolts, speeder: Q } = GAME, T = window.T, { P, live, step, until, need, note } = T, { D, ROAD, FIELD } = Q;
  const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: k === ' ' ? 'Space' : k === 'Shift' ? 'ShiftLeft' : 'Key' + k.toUpperCase(), bubbles: true }));
  const mouse = (b, on) => document.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: b, bubbles: true })), up = () => { for (const k of ['w', 'a', 's', 'd', 'Shift', ' ']) key(k, false); mouse(0, false); mouse(2, false); };
  const on = () => player.ride && player.ride.kind === 'bike' && !!D.bike, bare = () => { for (const o of ROAD.rows) o.gone = true; };
  // the sandbox's own road, nobody and nothing on it
  const road = () => { up(); if (!G.sandbox || !on()){ GAME.setSandboxMap('run'); GAME.startSandbox(); G.mode = 'play'; step(30); } GAME.sandboxClear(); for (const b of bolts) b.life = 0; T.tough = true; bare(); step(4, bare); D.x = D.a = D.vx = D.va = 0; D.crashT = D.slamCd = D.boostCd = D.leapCd = 0; player.hp = 100; need(on(), 'he is not on a speeder on the sandbox\'s road'); };
  const rider = (role, x, a, o = {}) => { const e = Q.sendRider(role, { x, a, ...o }); e.st = 0; return e; }, pin = (e, x, a) => { if (e.saddle){ e.saddle.x = x; e.saddle.a = a; e.saddle.vx = e.saddle.va = 0; } };
  const lost = fn => { let l = 0; T.tough = false; const f = window.__frame; window.__frame = () => { player.hp = 100; f(); if (player.hp < 100) l += 100 - player.hp; }; try { fn(); } finally { window.__frame = f; T.tough = true; } return l; };

  // his crosshair on a man, as the camera stands
  const cam = GAME.gfx.composer.passes.find(p => p.camera).camera;
  const aim = t => { const p = t.group.position, w = Math.atan2(p.x - P().x, p.z - P().z), d = Math.atan2(Math.sin(w - G.yaw), Math.cos(w - G.yaw)), v = p.clone(); v.y += 1.25; v.project(cam); if (v.z < 1 && Math.abs(d) < 0.7){ G.yaw -= v.x * 0.25; G.pitch -= v.y * 0.2; } else G.yaw += d; };

  /* a rider who plays it: the clearest lane, his eyes on the nearest man, and whatever his hero does best */
  const pilot = i => {
    const half = Q.half(ROAD.d) - 1.5, foes = live().filter(e => e.saddle), near = foes.filter(e => e.saddle.bike && Math.abs(e.saddle.a - D.a) < 7).sort((a, b) => Math.abs(a.saddle.x - D.x) - Math.abs(b.saddle.x - D.x))[0]; let best = 0, bs = -1e9;
    for (let j = 0; j <= 12; j++){ const x = -half + 2 * half * j / 12; let s = -Math.abs(x - D.x) * 0.5 - Math.abs(x) * 0.1; for (const o of ROAD.rows){ const da = o.s - ROAD.d - D.a; if (!o.gone && da > -2 && da < 44 && Math.abs(o.x - x) < o.r + 1.5) s -= 60 - da; } if (s > bs){ bs = s; best = x; } }
    key('a', best - D.x > 0.5); key('d', best - D.x < -0.5);
    const t = foes.sort((a, b) => a.group.position.distanceTo(P()) - b.group.position.distanceTo(P()))[0];
    if (t) aim(t);
    if (near && i % 50 === 0){ key(near.saddle.x > D.x ? 'a' : 'd', true); key(near.saddle.x > D.x ? 'd' : 'a', false); key('Shift', true); } else key('Shift', !near && i % 60 === 30);
    if (G.hero === 'jedi'){ const far = !(t && t.group.position.distanceTo(P()) < 4.5); if (T.gd !== far) mouse(2, T.gd = far); if (!far) mouse(0, i % 24 < 3); if (t && t.saddle.role === 'hand' && i % 90 < 4) key('c', true); else key('c', false); } else mouse(0, !!t);
    const c = foes.find(e => e.saddle.words); if (c && Q.leapTarget() === c && !D.leap) Q.leapOn(c);
  };
  const end = () => { up(); T.gd = undefined; };

  window.CHECKS = {
    // how it drives
    drive(){
      road(); const d0 = ROAD.d; step(60, bare); need(ROAD.d - d0 > 30, 'a second of road is ' + (ROAD.d - d0).toFixed(0) + ' m');
      G.yaw = 0; key('a', true); step(30, bare); key('a', false); need(D.x > 2, 'half a second of A moves him ' + D.x.toFixed(1)); key('d', true); step(60, bare); key('d', false); need(D.x < 2, 'and D does not bring him back'); step(20, bare);
      key(' ', true); step(4, bare); key(' ', false); let top = 0; step(50, () => { bare(); top = Math.max(top, D.y); }); need(top > 1.2, 'SPACE hops ' + top.toFixed(2)); need(D.y === 0, 'he never came down');
      const v0 = ROAD.v; key('Shift', true); step(3, bare); key('Shift', false); step(45, bare); need(ROAD.v > v0 + 3, 'the boost takes him from ' + v0.toFixed(0) + ' to ' + ROAD.v.toFixed(0)); note('hop ' + top.toFixed(1) + ' m, boost ' + v0.toFixed(0) + ' to ' + ROAD.v.toFixed(0) + ' m/s');
      // the edge of the road, and a rock
      let c = lost(() => { key('a', true); step(150, bare); key('a', false); }); need(D.x <= Q.half(ROAD.d + D.a), 'he is through the wall'); need(c > 0 && c < 60, 'two seconds along the wall cost ' + c.toFixed(0));
      road(); c = lost(() => { ROAD.rows.push({ sort: 'spire', kind: 'flats', x: D.x, s: ROAD.d + 30, r: 1.4, h: 3, long: 1.4, id: 9e6 }); step(90); }); need(c >= 15 && c < 40, 'a rock head on cost ' + c.toFixed(0)); need(on(), 'and took his speeder'); note('a rock costs ' + c.toFixed(0));
      // over a charge, and into one
      const lane = () => { D.x = D.vx = 0; };   // (a bend carries him off his line, up to 2 m in 60: enough to miss it)
      road(); Q.layMine(D.x, ROAD.d + 60); c = lost(() => step(120, lane)); need(c > 15, 'a charge cost ' + c.toFixed(0));
      road(); const m = Q.layMine(D.x, ROAD.d + 60); c = lost(() => until(() => ROAD.d > m.s + 6, 200, () => { lane(); if (m.s - ROAD.d - D.a < 9 && D.y === 0) { key(' ', true); step(1); key(' ', false); } })); need(c === 0, 'hopped a charge and it cost ' + c.toFixed(0)); note('a charge can be hopped');
    },
    // the answers to one who comes in at you
    ram(){
      const come = (act) => { road(); const e = rider('ram', 4.4, 0.5); e.hp = e.maxHp = 400; let n = 0; const c = lost(() => { if (!until(() => e.state === 'windup', 900, bare)) throw new Error('he never came in'); until(() => e.state === 'recover' || !e.saddle || ++n > 120, 200, () => { bare(); act && act(e, n); }); step(12, bare); }); end(); return [c, e]; };
      let [c] = come(); need(c >= 8, 'let in, he costs ' + c.toFixed(0)); note('rammed: ' + c.toFixed(0));
      let [c2] = come((e, n) => { if (e.state === 'strike' && D.y === 0 && n < 100){ key(' ', true); } }); need(c2 === 0, 'hopped, he still cost ' + c2.toFixed(0));
      let [c3, e3] = come(e => { if (e.state === 'strike' && !(D.slamT > 0) && D.slamCd <= 0) Q.slam(e.saddle.x > D.x ? 1 : -1); }); need(c3 === 0 && e3.hp < 400, 'met half way: cost ' + c3.toFixed(0) + ', he has ' + e3.hp.toFixed(0) + ' of 400'); note('met half way, he loses ' + (400 - e3.hp).toFixed(0));
      let [c4] = come((e, n) => { player.stam = 100; player.blockHeld = true; G.yaw = player.faceYaw = Math.PI / 2 * (e.saddle.x > D.x ? 1 : -1); }); player.blockHeld = false; if (G.hero === 'jedi') need(c4 < c, 'guarded, he cost ' + c4.toFixed(0));
    },
    // thrown into a wall, taken for his speeder, shot off it
    riders(){
      road(); let e = rider('gun', D.x + 2, 0); e.dummy = true; e.hp = e.maxHp = 4000; step(3, () => pin(e, D.x + 2, 0)); D.x = Q.half(ROAD.d) - 4.4; pin(e, D.x + 1.9, 0); Q.slam(1); until(() => e.dead || !e.saddle, 60, bare); need(e.dead, 'thrown at the wall he rides on, with ' + e.hp.toFixed(0)); note('into the wall: gone');
      road(); e = rider('gun', D.x - 3.5, 1); e.dummy = true; step(4, () => { bare(); pin(e, D.x - 3.5, 1); }); need(Q.leapTarget() === e, 'nobody to leap to with a rider 3.5 m away'); player.hp = 50; T.tough = false; key('f', true); step(2, bare); key('f', false); need(!!D.leap, 'F does not leap'); until(() => !D.leap, 90, bare);
      need(e.dead && D.bike.kind === 'scout' && Math.abs(player.hp - 64) < 4, 'he leapt: rider dead ' + e.dead + ', on a ' + D.bike.kind + ', health ' + player.hp.toFixed(0)); need(on(), 'he landed on nothing'); T.tough = true;
      road(); e = rider('gun', 0, 14); GAME.damageEnemy(e, 9999, P().clone().set(0, 0, 1), 6); step(4, bare); need(!e.saddle, 'dead, and still in the saddle'); until(() => !enemies.includes(e), 400, bare); need(!enemies.includes(e), 'his body rides along with you'); need(!GAME.shared.arenaGroup.children.some(q => q !== D.bike.g && q.userData.wreck), ''); note('leapt, and his speeder is yours');
      // the ones who shoot, and the ones who lay charges, do
      road(); e = rider('gun', 5, 15); let shot = 0; until(() => { shot = Math.max(shot, bolts.length); return shot > 2; }, 700, bare); need(shot > 2, 'a gunner never fires');
      road(); e = rider('mine', 2, 27); until(() => ROAD.rows.some(o => o.mine && !o.gone), 900, () => { for (const o of ROAD.rows) if (!o.mine) o.gone = true; }); need(ROAD.rows.some(o => o.mine), 'a miner lays nothing');
    },
    // the whole keyboard: he keeps his seat, and nothing throws
    seat(){
      road(); GAME.sandboxKitAll && GAME.sandboxKitAll(true); const e = [], man = () => { for (const [i, r] of [['gun', 3, 10], ['gun', -3, 12], ['ram', 3, 0]].entries()) if (!e[i] || e[i].dead || !e[i].saddle){ const q = e[i] = rider(...r); q.dummy = true; q.hp = q.maxHp = 1e5; } };   // (one knocked off his speeder is out of it: another takes his place, so the next move has somebody to reach)
      man(); const hold = () => { bare(); player.force = player.stam = 100; player.jet = 100; D.leapCd = 9; e.forEach((q, i) => pin(q, [3, -3, 3][i] + D.x, [10, 12, 0][i])); aim(e[T.at || 0]); };
      const keys = ['q', 'e', 'c', 'x', 'z', 'v', 'g', 'r', 't', 'h', 'f', '1', '2', ' ', 'Shift', 'Control', 'Alt']; let hurt = 0; const h0 = () => e.reduce((s, q) => s + q.hp, 0);
      for (const k of keys){ if (k === '3') continue; man(); step(2, hold); const a = h0(); T.at = 'xeg'.includes(k) ? 2 : 0; if ('12'.includes(k) === false) step(6, hold); key(k, true); step(10, hold); key(k, false); step(45, hold); if (h0() < a) hurt++; need(on(), k + ' took him off his speeder'); need(P().y < 3.2 && Math.abs(P().x) < 30 && Math.abs(P().z) < 30, k + ' sent him to ' + P().toArray().map(v => v.toFixed(1))); }
      for (const b of [0, 2]){ man(); step(2, hold); const a = h0(); mouse(b, true); step(40, hold); if (b === 2){ mouse(0, true); step(8, hold); mouse(0, false); } mouse(b, false); step(30, hold); if (h0() < a) hurt++; need(on(), 'mouse ' + b + ' took him off his speeder'); }
      need(hurt >= 3, 'only ' + hurt + ' of his moves reach a rider from the saddle'); note(hurt + ' of his moves hurt a rider');
      up(); GAME.sandboxClear();
    },
    // the mission, from one leg on
    ride(from){
      T.start('hardride', from || 0); T.tough = false; const t0 = G.gt; let low = 1e9, l = 0, was = player.hp, seen = {};
      const done = until(() => G.mode === 'victory' || G.mode === 'dead', 60 * 210, i => { player.hp = Math.max(player.hp, 60); if (player.hp < was) l += was - player.hp; was = player.hp; low = Math.min(low, player.hp); for (const e of live()) if (e.saddle) seen[e.saddle.role] = 1; pilot(Math.round(G.gt * 60)); }); end();
      need(done && G.mode === 'victory', 'after ' + (G.gt - t0).toFixed(0) + ' s he is at objective ' + T.M().i + ', ' + G.mode + ', ' + live().map(e => (e.saddle ? e.saddle.role : 'off') + ':' + e.hp.toFixed(0))); const s = G.gt - t0;
      for (const r of from ? ['hand', 'courier'] : ['gun', 'ram', 'mine', 'hand', 'courier']) need(seen[r], 'no ' + r + ' the whole way'); need(l < 500, 'it cost him ' + l.toFixed(0)); note((from ? 'from leg ' + (from + 1) + ' ' : '') + s.toFixed(0) + ' s, ' + l.toFixed(0) + ' health lost');
    },
    // what happens on it: the skiff's reliefs, both ways to take the courier, and a retry of each leg on its own road
    legs(){
      for (const [i, kind] of [[0, 'canyon'], [1, 'flats'], [2, 'mine']]){ T.start('hardride', i); need(ROAD.segs[0].kind === kind && T.M().i === i, 'leg ' + i + ' begins on ' + ROAD.segs[0].kind + ' at ' + T.M().i); need(until(on, 200, bare), 'leg ' + i + ' begins on foot'); }
      T.start('hardride', 1); need(until(() => FIELD.deck && FIELD.deck.crew.length, 400, bare), 'no skiff'); const Z = FIELD.deck; let up = 0, was = 0;
      need(until(() => FIELD.deck !== Z || Z.gone, 60 * 60, () => { bare(); const n = live().filter(e => e.saddle && e.saddle.role === 'hand').length; if (n > was) up++; was = n; if (n && Z.t > 2) T.clear(e => !(e.saddle && e.saddle.role === 'hand')); }), 'its crew is gone and it flies on'); need(up === 3, up + ' crews came up'); need(until(() => T.M().i === 2, 600, bare), 'the mission waits on a skiff that is gone'); note('three crews');
      need(until(() => live().some(e => e.saddle && e.saddle.role === 'courier'), 600, bare), 'no courier'); const c = live().find(e => e.saddle && e.saddle.role === 'courier'); GAME.damageEnemy(c, 1e5, P().clone().set(0, 0, 1), 3); need(until(() => G.mode === 'victory', 60 * 30, bare), 'the courier shot off his speeder, and nothing came of it'); note('the courier can be shot off it');
    },
    // whoever comes along with you has a speeder too (speeder/mates.js): in the sandbox turned into the road, and in the mission
    mate(){
      const h = G.hero, st = GAME.PROFILE.apprenticeOf(h), who = { jedi: 'TAVI', mando: 'RIN', trooper: 'SGT. VANT' }[h], mine = () => GAME.squad.allies.find(a => a.def.name === who); st.met = 1; GAME.APPRENTICE.takeApprentice(h, h === 'trooper' ? who : null);
      const rides = (where) => { const a = mine(); need(a && a.seat && Q.mates().length === GAME.squad.allies.length, where + ': ' + (a ? 'on foot' : 'not there')); need(Math.hypot(a.seat.x - D.x, a.seat.a - D.a) < 16, where + ': left behind'); need(a.seat.b.g.parent, where + ': nothing under them'); return a; };
      GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(60); need(mine() && !mine().seat, 'in the sandbox, on foot: not there, or on a speeder'); GAME.setSandboxMap('run'); step(120, bare); let a = rides('the sandbox');
      // rocks: ten seconds of the road as it comes, and never inside one; and never in your lap
      let in_ = 0, near = 9; for (let i = 0; i < 600; i++){ step(1); const q = mine().seat, s = ROAD.d + q.a; if (ROAD.rows.some(o => !o.gone && Math.abs(o.s - s) < o.long && Math.abs(o.x - q.x) < o.r && q.y < o.h)) in_++; if (i > 60 && Math.abs(q.a - D.a) < 2.5) near = Math.min(near, Math.abs(q.x - D.x)); } need(in_ < 6, 'inside a rock for ' + in_ + ' frames of 600'); need(near > 1.2, 'they ride through you (' + near.toFixed(1) + ' m)');
      // they fight from the saddle
      road(); step(30, bare); const e = rider('gun', 4, 7); e.dummy = true; e.hp = e.maxHp = 4000; until(() => e.hp < 4000, 1200, () => { bare(); pin(e, 4, 7); }); need(e.hp < 4000 || mine().role.noFire, 'twenty seconds, and not a mark on him'); GAME.sandboxClear();
      // hurt: still on it, behind you, and up again
      a = rides('after a fight'); a.role = { ...a.role, deflect: 0 }; GAME.squad.hurtAlly(a, 1e5, P()); need(a.state === 'down', 'they can\'t be hurt'); step(60, bare); need(a.seat && a.group.visible, 'hurt, and off it'); need(until(() => a.state !== 'down', 60 * 40, bare), 'they never get up'); rides('up again');
      GAME.setSandboxMap('grassland'); step(30); need(mine() && !mine().seat && !Q.mates().length, 'on the grass, and still in the saddle');
      T.start('hardride', 0); step(120, bare); rides('the mission'); need(GAME.squad.allies.length === 1, GAME.squad.allies.length + ' of them on the mission\'s road'); T.start('hardride', 2); step(120, bare); rides('its last leg');
      st.taken = 0; GAME.setSandboxMap('room'); note(who + ' rides');
    },
    // anything the sandbox sends rides; no battle is set up on a road; and on foot again anywhere else
    sandbox(){
      road(); for (const t of ['grunt', 'blaster', 'grenadier', 'officer', 'duelist']){ const n = enemies.length; GAME.spawnEnemy(t, P().clone().set(0, 0, 12), {}); step(3, bare); const e = enemies.at(-1); need(enemies.length > n, 'no ' + t); need(e.dead || e.t.fly || e.saddle, 'a ' + t + ' walks on the road'); GAME.sandboxClear(); step(2, bare); }
      GAME.setSandboxMap('grassland'); step(30); need(!player.ride && !D.bike && !ROAD.on, 'on the grass, and still on the road'); GAME.spawnEnemy('grunt', P().clone().set(3, 0, 6), {}); step(20); need(!enemies.at(-1).saddle, 'a trooper on the grass has a saddle'); const z = P().z; G.yaw = 0; key('w', true); step(40); key('w', false); need(Math.abs(P().z - z) > 1.5, 'he can no longer walk');
      GAME.setSandboxMap('room'); note('five kinds ride; on foot again on the grass');
    },
    // the arcade's contracts on it (data/arcade.js)
    arcade(){
      let n = 0, m = 0; const seen = new Set(); for (let s = 1; s < 4000 && seen.size < 3; s++){ const d = GAME.arcade.arcadeContract(s); if (!d) break; n++; if (d.source !== 'hardride') continue; m++; const k = d.objectives[0].leg; if (seen.has(k)) continue; seen.add(k);
        T.start('arcade:' + s); need(until(on, 200), 'a contract on the road is on foot'); need(d.objectives.every(o => !o.twist), 'a twist on a leg of the ride'); step(300, pilot); end(); need(T.M().o && T.M().o.kind === 'ride' || G.mode === 'victory', 'the contract is at ' + (T.M().o || {}).kind); }
      need(seen.size === 3, 'of ' + n + ' contracts the road has ' + m + ': ' + [...seen]); note(m + ' of ' + n + ' contracts are on the road');
    },
  };
  window.runCheck = (name, arg) => { T.notes.length = 0; try { CHECKS[name](arg); return { ok: true, say: T.notes.join(' · ') }; } catch (e){ end(); return { ok: false, say: e.message + (T.notes.length ? ' (' + T.notes.join(' · ') + ')' : '') + (/Cannot|undefined/.test(e.message) ? e.stack : '') }; } };
};

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
let jobs = [['jedi', 'drive'], ['jedi', 'ram'], ['jedi', 'riders'], ['jedi', 'seat'], ['jedi', 'ride'], ['jedi', 'mate'], ['mando', 'mate'], ['trooper', 'mate'], ['mando', 'seat'], ['mando', 'ram'], ['mando', 'ride'], ['mando', 'legs'], ['trooper', 'seat'], ['trooper', 'ride'], ['trooper', 'sandbox'], ['trooper', 'arcade']];
if (ONLY) jobs = jobs.filter(([h, n]) => ONLY.includes(n) || ONLY.includes(h) || ONLY.includes(h + ':' + n));
const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
await Promise.all([0, 1].map(async (k) => {
  if (k && jobs.length < 3) return;
  let page = null, who = '';
  while (jobs.length){
    const at = Math.max(0, jobs.findIndex(j => j[0] === (who || (k ? 'mando' : 'jedi')))), [h, n, arg] = jobs.splice(at, 1)[0], t0 = Date.now(), e0 = errors.length;
    if (h !== who){ if (page) await page.close(); page = await steppedPage(browser, h, errors); await page.evaluate(install); who = h; }
    const r = await page.evaluate(([n, a]) => runCheck(n, a), [n, arg]), bad = !r.ok || errors.length > e0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + (h + ' ' + n).padEnd(17) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (errors.length > e0) console.log('     ' + [...new Set(errors.slice(e0))].slice(0, 3).join('\n     ').slice(0, 900));
  }
  if (page) await page.close();
}));
await browser.close();
console.log(failed || !ran ? '\nSPEEDER SMOKE FAILED: ' + failed + ' of ' + ran : '\nall ' + ran + ' checks of the speeder chase pass');
process.exit(failed || !ran ? 1 : 0);

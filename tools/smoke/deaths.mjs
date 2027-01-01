#!/usr/bin/env node
// HOW THEY FALL, on the BUILT game stepped by hand: whoever is felled goes limp and ends up lying flat on the floor, never curled on
// his knees or propped off it; the body stays where it fell, out of the fight, up to a few at a time; and a co-op guest sees
// the same, in the same place.
// No joint may turn further than a person's.
// PART=solo or PART=shared runs one half · TYPES=grunt,brute narrows the first
//   npm run build && npm run smoke:deaths
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { coopPair } from '../coop-pair.mjs';

const errors = [], bad = [], PART = process.env.PART, N = 6;
const need = (ok, why) => { if (!ok) bad.push(why); };
// how a body lies: the highest of its hips and chest, and how far head and feet are apart (both for a man of ordinary size)
const LIES = `window.LIES = e => { const S = e.rag; if (!S) return null; const p = S.p, y = GAME.fallen.floor(p[0]), far = i => S.free[i] ? 9 : p[2].distanceTo(p[i]) / S.s;
  const feet = [13, 14].filter(i => !S.free[i]).map(i => (p[i].y - GAME.fallen.floor(p[i])) / S.s);
  // a cape's hem (off the shoulders, not a boss's real cloth), over the floor: on a body lying flat it lies there too, on him or beside him, never under the ground
  const u = e.group.userData, c = u.cape2; let hem = null;
  if (c && !u.capes && u.cape0.parent === u.chest && !u.cape0.userData.cut && !S.free[1]){ e.group.updateMatrixWorld(true); const h = c.localToWorld(e.group.position.clone().set(0, c.position.y, 0)); hem = +((h.y - GAME.fallen.floor(h)) / S.s).toFixed(2); }
  return { hem, foot: +Math.max(0, ...feet).toFixed(2), high: +((Math.max(p[0].y, S.free[1] ? -9 : p[1].y) - y) / S.s).toFixed(2), long: +(S.free[2] ? 9 : Math.max(far(13), far(14))).toFixed(2), still: S.still }; }`;

// how far a body's joints are turned, in degrees: the chest round on the hips, the head round and over on the chest, the worse thigh round in its hip
const TURNS = `window.TURNS = (e, M) => { const u = e.group.userData, g = e.group, Q = g.quaternion.constructor, V = g.position.constructor; if (!e.rag) return; g.updateMatrixWorld(true);
  const rel = (a, b) => { const q = a.getWorldQuaternion(new Q()).invert().multiply(b.getWorldQuaternion(new Q())); let t = 2 * Math.atan2(q.y, q.w) * 57.3; t = Math.abs(t > 180 ? t - 360 : t < -180 ? t + 360 : t);
    return [t, new V(0, 1, 0).applyQuaternion(q).angleTo(new V(0, 1, 0)) * 57.3]; };
  const put = (k, v) => { M[k] = Math.max(M[k] || 0, Math.round(v)); }, ok = o => o && !o.userData.cut;
  if (ok(u.chest)){ put('trunk', rel(g, u.chest)[0]); if (ok(u.head)){ const [t, l] = rel(u.chest, u.head); put('headRound', t); put('headOver', l); } }
  for (const o of [u.thighL, u.thighR]) if (ok(o)) put('thigh', rel(g, o)[0]); }`;
const MOST = { trunk: 50, headRound: 65, headOver: 65, thigh: 60 };

async function solo(browser, types){
  const page = await steppedPage(browser, 'jedi', errors);
  await page.evaluate(LIES); await page.evaluate(TURNS);
  for (const type of types) for (const blow of ['shot', 'kick', 'cut', 'push']){
    const R = await page.evaluate(([type, blow, N]) => {
      const { G, player: h, enemies, fallen } = GAME, V = h.group.position.constructor;
      G.sandboxGod = true; GAME.sandboxClear(); fallen.clear(); G.spawnQueue.length = 0;
      const foes = [], step = () => { G.hitstop = 0; G.slowmo = 1; G.slowmoT = 0; T.step(1); };
      for (let i = 0; i < N; i++){ GAME.spawnEnemy(type, new V((i % 3 - 1) * 6, 0, (i / 3 | 0) * 6 - 4)); const e = enemies.at(-1), p = e.group.position; e.aiHold = true; e.home = { x: p.x, z: p.z }; foes.push(e); }
      h.group.position.set(0, 0, 22);
      for (let i = 0; i < 300 && foes.some(e => e.state === 'spawn'); i++) step();
      for (const e of foes){ e.state = 'chase'; e.group.rotation.set(0, Math.random() * 6.28, 0); }
      for (let i = 0; i < 10; i++) step();
      for (const e of foes){
        const p = e.group.position, dir = new V(0, 0, -1), at = new V(p.x + 0.1, 1.45, p.z + 0.2); e.hp = 1; e.from = p.clone(); e.reach = 0;
        if (blow === 'shot') GAME.damageEnemy(e, 40, dir, 4, false, false, { shot: true, at, zone: 1, cut: new V(0.4, 0, -1), fall: 'drop' });
        else if (blow === 'kick') GAME.damageEnemy(e, 40, dir, 6, false, false, { launch: false, drop: true });
        else if (blow === 'cut') GAME.damageEnemy(e, 40, dir, 6, false, false, { blade: true, shove: 4, at, zone: 1, cut: new V(1, -0.5, 0) });
        else GAME.damageEnemy(e, 40, dir, 20, false, false, { power: 'push' });
      }
      for (const e of foes) e.turns = {};
      for (let f = 0; f < 170 || f < 330 && foes.some(e => enemies.includes(e)); f++){ step(); if (f % 4 === 0) for (const e of foes) TURNS(e, e.turns); for (const e of foes){ const at = e.rag ? e.rag.p[0] : e.group.position; e.reach = Math.max(e.reach, Math.hypot(at.x - e.from.x, at.z - e.from.z)); } }   // (his hips: the root swings up as he goes over)
      // (one thrown far may still be tumbling when the rest are down, about one in 700: he is waited for, up to two and a half seconds more)
      return foes.map(e => ({ ...LIES(e), turns: e.turns, reach: +e.reach.toFixed(1), left: !enemies.includes(e), there: !!e.group.parent }));
    }, [type, blow, N]);
    const what = `${type}, ${blow}: ${JSON.stringify(R)}`;
    console.log(`${type} ${blow}: highest ${Math.max(...R.map(r => r.high))} m, shortest ${Math.min(...R.map(r => r.long))} m, furthest ${Math.max(...R.map(r => r.reach))} m, highest foot ${Math.max(...R.map(r => r.foot))} m`);
    need(R.every(r => r.high != null && r.left) && R.filter(r => r.there).length >= 4, 'not left lying, out of the fight: ' + what);
    need(R.filter(r => r.high > 0.45 || r.long < 1.1).length <= 1, 'not flat: ' + what);   // (one in six may come to rest over another)
    need(R.filter(r => r.foot > 0.35).length <= 1, 'a foot left up in the air: ' + what);
    const hems = R.filter(r => r.hem !== null && r.high < 0.3).map(r => r.hem);
    if (hems.length){ console.log('   hems: ' + hems.join(' ')); need(hems.filter(h => h < -0.03 || h > 0.42).length <= 1, 'a cape in the air or in the ground: ' + what); }
    const worst = Object.fromEntries(Object.keys(MOST).map(k => [k, Math.max(...R.map(r => r.turns[k] || 0))]));
    console.log('   turned at most: ' + JSON.stringify(worst));
    need(Object.keys(MOST).every(k => worst[k] <= MOST[k]), `${type}, ${blow}: a joint turned too far: ` + JSON.stringify(worst));
    // (a man cut down facing the hero now and then rolls over backwards and ends 4 m off: about one in sixty, so one of the six may. Thrown is further, or more of them)
    need(blow === 'push' || R.filter(r => r.reach >= 4).length <= 1 && R.every(r => r.reach < 5), 'thrown by a blow that throws nobody: ' + what);
  }
  if (types[0] === 'grunt'){
    const C = await page.evaluate(() => {   // twenty more, a few at a time: no more than the most stay, none counts, the field is cleared
      const { G, player: h, enemies, fallen } = GAME, V = h.group.position.constructor; GAME.sandboxClear(); fallen.clear();
      const step = () => { G.hitstop = 0; G.slowmo = 1; G.slowmoT = 0; T.step(1); }; let most = 0;
      for (let k = 0; k < 4; k++){
        const foes = []; for (let i = 0; i < 5; i++){ GAME.spawnEnemy('grunt', new V(i * 2 - 4, 0, k * 2 - 4)); foes.push(enemies.at(-1)); }
        for (let i = 0; i < 300 && foes.some(e => e.state === 'spawn'); i++) step();
        for (const e of foes) GAME.damageEnemy(e, 9999, new V(0, 0, -1), 4, false, false, { launch: false, drop: true });
        for (let i = 0; i < 170; i++) step();
        most = Math.max(most, fallen.list.length);
      }
      for (let i = 0; i < 200; i++) step();
      const cap = fallen.most(), kept = fallen.list.length; let t = 0; for (const F of fallen.list){ const S = F.e.rag; if (S && !S.still) t++; }
      fallen.clear(); return { most, cap, kept, awake: t, after: fallen.list.length, foes: enemies.length };
    });
    console.log('twenty felled:', JSON.stringify(C));
    need(C.kept > 0 && C.kept <= C.cap && C.awake === 0 && C.after === 0 && C.foes === 0, 'the fallen kept: ' + JSON.stringify(C));
  }
  await page.close();
}
async function shared(){
  const pair = await coopPair({ port: +(process.env.PEER_PORT || 9118), errors, install: () => {
    C.hold = () => { GAME.G.spawnQueue.length = 0; for (const e of GAME.enemies) if (!e.dead && e.state !== 'spawn' && e !== C.mine) GAME.damageEnemy(e, 99999, null, 0, false, false, { launch: false }); };
    C.bring = (type) => { const p = C.P().clone(); p.set(0, 0, 9.5); GAME.spawnEnemy(type, p); const e = C.mine = GAME.enemies.at(-1); e.maxHp = e.hp = 5000; return e.nid; };
  } });
  try {
    await pair.start('refuge', 0, ['jedi', 'jedi']);
    const { host, guest, until, each } = pair;
    await each(host, '() => { C.hold(); C.put(9, 8); }'); await each(guest, '() => { C.put(-6, 8); }');
    for (const p of [host, guest]) await p.evaluate(LIES);
    for (const type of ['grunt', 'blaster', 'officer']){
      const id = await host.evaluate(t => C.bring(t), type);
      await until(guest, `C.foe(${JSON.stringify(id)}) && C.foe(${JSON.stringify(id)}).state !== 'spawn'`, 15, 'the foe on the guest\'s screen'); await guest.waitForTimeout(400);
      await guest.evaluate(id => { C.saw = C.foe(id); }, id);
      await host.evaluate(() => { const e = C.mine, V = e.group.position.constructor; e.hp = 1; GAME.damageEnemy(e, 40, new V(0, 0, -1), 4, false, false, { launch: false, drop: true }); });
      // (until both have him among the fallen: on a slow machine that takes longer than any fixed wait. Never there: the check below says so)
      const lies = (e) => `GAME.fallen.list.some(F => F.e === ${e} && F.e.rag && F.e.rag.still)`;
      await until(host, lies('C.mine'), 20, 'him lying there').catch(() => {}); await until(guest, lies('C.saw'), 20, 'him lying there on the guest\'s screen').catch(() => {});
      const look = p => p.evaluate(host => { const e = host ? C.mine : C.saw, q = e.rag && e.rag.p[0]; return { dead: e.dead, ...LIES(e), at: q ? [+q.x.toFixed(2), +q.z.toFixed(2)] : null, there: !!e.group.parent, kept: GAME.fallen.list.some(F => F.e === e) }; }, p === host);
      const [a, b] = [await look(host), await look(guest)]; console.log('co-op', type, JSON.stringify({ host: a, guest: b }));
      need(a.at && b.at && a.kept && b.kept && b.there && b.high < 0.5 && b.long > 1 && (b.hem === null || b.hem > -0.1 && b.hem < 0.6), `the guest's screen, ${type}: ${JSON.stringify({ a, b })}`);
      need(a.at && b.at && Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) < 0.6, `not in the same place, ${type}: ${JSON.stringify({ a, b })}`);
    }
  } finally { await pair.close(); }
}
const T = (process.env.TYPES || 'grunt,blaster,brute,duelist').split(','), half = Math.ceil(T.length / 2);
const browser = PART === 'shared' ? null : await launchSimBrowser();
try { await Promise.all([PART !== 'solo' && shared(), ...(browser ? [T.slice(0, half), T.slice(half)].filter(t => t.length).map(t => solo(browser, t)) : [])]); }
catch (e){ bad.push(e.message); } finally { if (browser) await browser.close(); }
if (errors.length) bad.push('page errors: ' + errors.slice(0, 3).join('\n'));
if (bad.length){ console.error('FAILED\n' + bad.join('\n')); process.exit(1); }
console.log('deaths: ok'); process.exit(0);

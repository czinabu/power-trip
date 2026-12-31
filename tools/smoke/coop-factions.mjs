// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SIDES FOR TWO: how the Purge, the Hollow Choir, the Turned and the Drill fight (enemies/ways/, tools/smoke/factions.mjs)
// with a guest among them, on the BUILT game with the drawing off. The guest sees all of it as the host does, it is done to
// the guest as it is to the host, and every answer the guest gives counts.
// ONLY=choir runs just that; PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-factions

import { coopPair, need } from '../coop-pair.mjs';

const PORT = +(process.env.PEER_PORT || 9057), ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [];
const FIVE = ['grunt', 'grunt', 'blaster', 'blaster', 'officer'], LINE = [[-3, 9], [3, 9], [-6, 11], [6, 11], [0, 13]], BIG = [[0, 9], [-4, 11], [4, 11], [-2, 13], [2, 13]];
const pair = await coopPair({ port: PORT, errors, missions: ['warcamp', 'gate-yard', 'order66', 'drill'], install: () => {
  const { G, enemies } = GAME;
  // the host: these come at the guest, and nobody else does. (One taken off the field is no officer: his fall would send the rest running)
  const off = (e) => { e.wayLast = true; e.wayLead = false; e.dmgRule = null; e.hpFloor = 0; if (e.t.officer) e.t = { ...e.t, officer: false }; };
  C.mine = new Set(); C.gone = () => { for (const e of enemies) if (!e.dead) off(e); C.clear(); }; C.bring = (kinds, spots, x, z) => { C.mine = new Set(); kinds.forEach((k, i) => { const p = C.P().clone(); p.set(x + spots[i][0], 0, z + spots[i][1]); GAME.spawnEnemy(k, p); C.mine.add(enemies.at(-1)); }); return [...C.mine].map(e => e.nid); };
  C.only = () => { const s = C.M().s; if (s && s.prog != null) s.prog = 0; G.spawnQueue.length = 0; for (const e of enemies) if (!e.dead && !C.mine.has(e) && e.state !== 'spawn'){ off(e); GAME.damageEnemy(e, 99999, C.P().clone().set(0, 0, 1), 0); } };
  // open floor for it: [the guest's x, z, which way (±1) the five come from, the host's x, z well away from them]
  C.ground = () => {
    const sh = GAME.shared, X = sh.arenaHalf - 3, Z = (sh.arenaHalfZ || sh.arenaHalf) - 3, ok = (x, z, r) => { if (Math.abs(x) > X || Math.abs(z) > Z) return false; const p = GAME.findClearSpawn(x, z, r); return Math.hypot(p.x - x, p.z - z) < 0.01; }; let best = null;
    for (let x = -X; x <= X; x += 3) for (let z = -Z; z <= Z; z += 3) for (const dir of [1, -1]){ if (!ok(x, z, 1)) continue; let bad = 0; for (let u = -8; u <= 8; u += 2) for (let v = -8; v <= 14; v += 2) if (!ok(x + u, z + dir * v, 0.8)) bad++; const s = bad + Math.hypot(x, z) * 0.05; if (!best || s < best.s) best = { s, bad, x, z, dir }; }
    let far = null; for (let x = -X; x <= X; x += 3) for (let z = -Z; z <= Z; z += 3){ const d = Math.min(30, Math.hypot(x - best.x, z - best.z - best.dir * 9)) - (ok(x, z, 1) ? 0 : 99); if (!far || d > far.d) far = { d, x, z }; }
    return [best.x, best.z, best.dir, far.x, far.z, best.bad];
  };
  // either: those of the five in a mode, by number
  C.ids = []; C.of = (m) => C.ids.map(C.foe).filter(e => e && !e.dead && e.wm === m); C.modes = () => C.ids.map(C.foe).map(e => !e ? '?' : e.dead ? 'dead' : (e.wm || '-') + '/' + e.state).join(' ');
} });
const { until, each } = pair;
// the five round the guest, the host well out of it
async function bring([x, z, dir, hx, hz], kinds = FIVE, spots = LINE){
  const { host, guest } = pair;
  await each(host, `() => { C.only(); C.put(${hx}, ${hz}); }`); await each(guest, `() => C.put(${x}, ${z})`); await host.evaluate(() => C.gone()); await guest.waitForTimeout(900);   // (a hero's kills can go off in a blast: well before the next lot)
  const ids = await host.evaluate(([k, s, x, z]) => C.bring(k, s, x, z), [kinds, spots.map(([a, b]) => [a, b * dir]), x, z]); for (const p of [host, guest]) await p.evaluate((ids) => { C.ids = ids; GAME.G.seenTypes = {}; }, ids);
  await until(guest, () => C.ids.every(id => C.foe(id)), 5, 'the five coming in on the guest\'s screen'); await until(host, () => [...C.mine].every(e => e.dead || e.state !== 'spawn'), 4, 'the five on their feet'); return ids;
}
const at = (m, n = 1) => `C.of('${m}').length >= ${n} && C.of('${m}').map(e => e.nid)`;
const modes = async () => ' · host ' + await pair.host.evaluate(() => C.modes()) + ' · guest ' + await pair.guest.evaluate(() => C.modes());

const PLAYS = {
  // [mission, objective, [host's hero, guest's], way, play]
  purge: ['warcamp', 1, ['trooper', 'jedi'], async (spot) => {
    const { host, guest } = pair, [x, z] = spot; await bring(spot); await until(guest, at('c', 2), 20, 'a pair setting off on the guest\'s screen'); await until(guest, at('p', 2), 12, 'the pair planting');
    // stood there: it lands, on the guest's own screen
    await guest.evaluate(() => { C.tough = false; GAME.player.hp = 1000; }); await until(guest, () => C.of('p').length === 2 && C.of('p').every(e => e.lungeLine && e.lungeLine.visible), 4, 'both lines on the guest\'s floor'); await until(host, () => !C.of('p').length, 6, 'the charge ending');
    const lost = await guest.evaluate(() => { const l = 1000 - GAME.player.hp; C.tough = true; return l; }); need(lost > 5, 'the pair ran through the guest, and it cost ' + lost.toFixed(0));
    // off the line as it locks (it widens: enemies/tactics.js paintLungeLine): they meet
    await guest.evaluate(([x, z]) => { C.each = () => { const two = C.of('p'); if (two.length === 2 && two.every(e => e.lungeLine && e.lungeLine.visible && e.lungeLine.scale.x > 0.6)) C.go = C.go || (() => { const p = two[0].group.position, q = two[1].group.position, l = Math.hypot(q.x - p.x, q.z - p.z); return [C.P().x - (q.z - p.z) / l * 3.6, C.P().z + (q.x - p.x) / l * 3.6]; })(); else if (!two.length) C.go = null; if (C.go) C.put(...C.go); else C.put(x, z); }; }, [x, z]);
    await host.evaluate(() => { const go = C.each; C.each = () => { go(); for (const e of C.mine) if (!e.dead) e.hp = Math.max(e.hp, e.maxHp * 0.9); }; });
    await until(guest, at('x', 2), 60, 'the two of them running into each other'); return 'stood there: ' + lost.toFixed(0) + ' lost. Stepped off: they met';
  }],
  choir: ['gate-yard', 0, ['mando', 'jedi'], async (spot) => {
    const { host, guest } = pair, [x, z] = spot; await bring(spot); await until(guest, at('h', 2), 25, 'two held on the guest\'s screen'); const s = await guest.evaluate(() => C.of('s')[0]?.nid); need(s, 'nobody sings on the guest\'s screen' + await modes());
    const drawn = await guest.evaluate(() => [GAME.gfx.scene.children.filter(o => o.isMesh && o.visible && o.material.color && [0x9a45ff, 0xc266ff].includes(o.material.color.getHex())).length, C.of('s')[0].raise]); need(drawn[0] >= 2 && drawn[1] === 1, 'the threads: ' + drawn[0] + ', its arms ' + drawn[1]);
    const h = await guest.evaluate(() => C.of('h')[0].nid), hp = () => host.evaluate((id) => C.foe(id).hp, h);
    await host.evaluate((id) => { const e = C.foe(id); e.hp = e.maxHp; e.openUntil = 0; }, h); const h0 = await hp(); await guest.evaluate((id) => C.hit(C.foe(id), 16), h); await until(host, `C.foe(${JSON.stringify(h)}).hp < ${h0}`, 4, 'the guest\'s blow landing'); const h1 = await hp(); need(h0 - h1 <= 14, 'one the light holds took ' + (h0 - h1).toFixed(1) + ' of the guest\'s 16');
    for (let i = 0; i < 2; i++){ await guest.evaluate((id) => C.hit(C.foe(id), 400), h); await guest.waitForTimeout(250); }
    await until(guest, `(C.foe(${JSON.stringify(h)}) || {}).wm === 'l'`, 3, 'it hanging in the light for the guest'); await guest.evaluate((id) => C.hit(C.foe(id), 400), h); await guest.waitForTimeout(400); need(await guest.evaluate((id) => !C.foe(id).dead && C.foe(id).limp === 1, h), 'the guest finished one the light had hold of' + await modes());
    // the guest silences it
    await guest.evaluate((id) => { const e = C.foe(id); C.hit(e, e.maxHp * 0.24); }, s); await until(guest, at('q'), 3, 'the guest silencing the singer'); await until(guest, `!C.foe(${JSON.stringify(h)}) || C.foe(${JSON.stringify(h)}).dead`, 3, 'the one hanging falling dead on the guest\'s screen');
    // ...and, at a run, cuts a thread of the next song
    await bring(spot); await until(guest, at('h', 2), 25, 'the second song');
    await guest.evaluate(([x, z]) => { let k = 0; const mv = GAME.player.moveVel; C.each = () => { const s = C.of('s')[0], h = C.of('h').sort((a, b) => Math.abs(b.group.position.x) - Math.abs(a.group.position.x))[0]; if (!s || !h){ C.put(x, z); mv.set(0, 0, 0); return; } const p = s.group.position, q = h.group.position, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l, u = ((k++ % 60) / 60 - 0.5) * 6; C.P().set((p.x + q.x) / 2 + nx * u, 0, (p.z + q.z) / 2 + nz * u); mv.set(nx * 6, 0, nz * 6); }; }, [x, z]);
    await until(guest, at('c'), 15, 'the guest running through a thread'); return 'the guest silenced it, and cut a thread of the next';
  }],
  turned: ['order66', 3, ['trooper', 'mando'], async (spot) => {
    const { host, guest } = pair; await bring(spot); const k = (await until(guest, at('k'), 25, 'one covering, on the guest\'s screen'))[0]; await guest.waitForTimeout(150); need(await guest.evaluate((id) => C.foe(id).kneelOne === 1, k), 'he is not on his knee on the guest\'s screen'); await until(guest, at('m'), 4, 'the others running');
    await guest.evaluate((id) => { const e = C.foe(id); C.hit(e, e.maxHp * 0.36); }, k); await until(guest, at('x'), 3, 'the guest breaking his cover');
    // one the guest brings down, a brother the guest stops, and the end of him
    await bring(spot); await host.evaluate(() => { GAME.sides.WAYS.turned.down.share = 9; }); const d = await guest.evaluate(() => { const e = C.ids.map(C.foe).find(e => e.type === 'blaster'); C.hit(e, e.hp + 40); return e.nid; });
    await until(guest, `(C.foe(${JSON.stringify(d)}) || {}).wm === 'd'`, 4, 'him going down on a knee on the guest\'s screen');
    const u = (await until(guest, at('u'), 10, 'a brother kneeling by him'))[0]; await guest.evaluate((id) => C.hit(C.foe(id), 16), u); await until(guest, `(C.foe(${JSON.stringify(u)}) || {}).wm !== 'u'`, 3, 'the guest stopping him'); need(await guest.evaluate((id) => C.foe(id).wm === 'd', d), 'the man down is not down' + await modes());
    await guest.evaluate((id) => C.hit(C.foe(id), 6), d); await until(guest, `!C.foe(${JSON.stringify(d)}) || C.foe(${JSON.stringify(d)}).dead`, 3, 'the guest finishing him'); return 'the guest broke his cover, stopped the lift, finished the man down';
  }],
  drill: ['drill', 1, ['jedi', 'mando'], async (spot) => {
    const { host, guest } = pair, [x, z] = spot, KIN = ['blaster', 'blaster', 'blaster', 'blaster', 'grunt', 'officer'], SP = [[-5, 11], [-1, 12], [2, 11], [5, 12], [0, 9], [0, 14]];
    await bring(spot, KIN, SP); await guest.evaluate(([x, z]) => { C.nums = new Set(); C.each = () => { C.put(x, z); for (const e of C.of('g')) C.nums.add(e.wa); }; }, [x, z]);
    await until(guest, `C.of('a').length + C.of('g').length >= 2`, 25, 'a rank on the guest\'s screen'); await until(guest, () => C.nums.size >= 4, 8, 'the count, number by number'); const lane = await guest.evaluate(() => GAME.gfx.scene.children.some(o => o.isMesh && o.visible && o.material.color && o.material.color.getHex() === 0x7ad8ff)); need(lane, 'no line under the rank on the guest\'s screen');
    if (await guest.evaluate(() => { const e = C.of('a')[0] || C.of('g')[0]; if (e) C.hit(e, 400); return !!e; })) await until(guest, at('j'), 3, 'the count breaking for the guest');
    need(await guest.evaluate(() => { const e = C.ids.map(C.foe).find(e => e && !e.dead && e.type === 'officer'); if (e) C.hit(e, 9999); return !!e; }), 'the one with the antenna is gone already'); await until(guest, at('o', 2), 4, 'the guest shutting them down by the one with the antenna'); need(await guest.evaluate(() => C.of('o').every(e => !e.group.userData.eye || !e.group.userData.eye.visible)), 'their eyes are lit on the guest\'s screen'); await until(guest, () => !C.of('o').length, 6, 'them coming back up');
    return 'the guest broke the count, and shut them down';
  }],
  // the ones they put in front (enemies/ways/front.js, tools/smoke/sides-front.mjs): seen by the guest, and beaten by the guest
  'choir-front': ['gate-yard', 0, ['mando', 'jedi'], async (spot) => {
    const { host, guest } = pair; await bring(spot, ['brute', 'grunt', 'grunt', 'blaster', 'blaster'], BIG); await until(guest, () => C.of('v').some(e => e.type === 'brute') && C.of('s').length, 40, 'the brute before the singer on the guest\'s screen');
    await guest.evaluate(() => { const e = C.of('s')[0]; C.hit(e, e.maxHp * 0.24); }); await until(host, () => ![...C.mine].some(e => e.fronts), 4, 'the guest ending the song, and the brute let go'); return 'the brute before the singer, let go when the guest silences it';
  }],
  'turned-front': ['order66', 3, ['trooper', 'mando'], async (spot) => {
    const { host, guest } = pair; await bring(spot, ['phalanx', 'blaster', 'blaster', 'grunt', 'grunt'], BIG); await until(guest, () => C.of('v').some(e => e.type === 'phalanx') && C.of('k').length, 60, 'one covering behind the shield on the guest\'s screen');
    await guest.evaluate(() => { const e = C.of('k')[0]; if (e) C.hit(e, e.maxHp * 0.36); }); await until(host, () => ![...C.mine].some(e => e.fronts), 8, 'the shield let go'); return 'behind the shield, on the guest\'s screen';
  }],
  'drill-front': ['drill', 1, ['jedi', 'mando'], async (spot) => {
    const { host, guest } = pair; await bring(spot, ['phalanx', 'blaster', 'blaster', 'blaster', 'grunt'], BIG); await until(guest, () => C.of('v').some(e => e.type === 'phalanx') && C.of('a').length, 40, 'the shield before the rank on the guest\'s screen');
    await guest.evaluate(() => { const e = C.of('a')[0]; if (e) C.hit(e, 400); }); await until(guest, at('j'), 4, 'the count breaking for the guest'); await until(host, () => ![...C.mine].some(e => e.fronts), 4, 'the shield let go'); return 'the shield before the rank, open when the guest breaks the count';
  }],
};

let failed = 0; const names = Object.keys(PLAYS).filter(k => !ONLY || ONLY.includes(k));
for (const k of names){
  const [id, i, heroes, play] = PLAYS[k], t0 = Date.now(), e0 = errors.length; let say = '', ok = true;
  try {
    await pair.start(id, i, heroes); const { host, guest } = pair, spot = await host.evaluate(() => C.ground());
    await until(guest, `(() => { const e = C.live().find(e => e.type === 'grunt' || e.type === 'blaster'); return e && e.way === '${k.split('-')[0]}'; })()`, 25, 'the mission\'s own troops being theirs on the guest\'s screen');
    say = await play(spot);
  } catch(e){ ok = false; say = (e.message || String(e)).slice(0, 900); }
  if (!ok) await pair.part();
  if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
  if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + k.padEnd(14) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(0) + ' s]');
}
await pair.close();
console.log(failed ? '\nCO-OP SIDES FAILED: ' + failed + ' of ' + names.length : '\nthe four sides fight two of you as they fight one');
process.exit(failed ? 1 : 0);

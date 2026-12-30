// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MASTERS' WAYS FOR TWO (data/teachings.js, tools/smoke/teachings.mjs): a guest uses a power the way a master teaches it,
// on the BUILT game with the drawing off. The host's own powers stay as the host set them, the guest's way does its work on
// the host's foes, and the host sees it.
// The ordinary Force Barrier is here too: the host's bolts stop on the guest's, both see them hang, and they go back.
// ONLY=order runs just that; PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-teachings
import { coopPair, need } from '../coop-pair.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [];
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9063), errors, install: () => {
  const { G, enemies, player } = GAME;
  // the host: only these stand on the field, held where they are
  C.mine = [];
  C.bring = (spots, x, z) => { C.mine = spots.map(([a, b]) => { const p = C.P().clone(); p.set(x + a, 0, z + b); GAME.spawnEnemy('grunt', p); const e = enemies.at(-1); e.maxHp = e.hp = 4000; e.spot = [p.x, p.z]; return e; }); return C.mine.map(e => e.nid); };
  C.hold = () => { G.spawnQueue.length = 0; const s = C.M().s; if (s && s.prog != null) s.prog = 0; for (const e of enemies) if (!e.dead && e.state !== 'spawn'){ if (C.mine.includes(e)){ e.stunT = 9; } else GAME.damageEnemy(e, 99999, C.P().clone().set(0, 0, 1), 0); } };
  C.way = (id) => { const t = GAME.teachings.all.find(t => t.id === id); GAME.teachings.learnTeaching(id); GAME.teachings.pickTeaching(t.hero, t.power, id); G.unlocked = { ...G.unlocked, [t.power]: true, barrier: t.power === 'barrier', deto: false }; };
  C.full = () => { player.force = 100; for (const k in player.cds) player.cds[k] = 0; };
  C.key = (k) => { for (const type of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(type, { key: k, code: 'Key' + k.toUpperCase(), bubbles: true })); };
} });
const { until, each } = pair;
const lost = (id) => `(() => { const e = C.foe(${JSON.stringify(id)}); return e ? 4000 - e.hp : 4000; })()`;

// the three foes ahead of the guest, the host well to one side
async function bring(spots){
  const { host, guest } = pair; await each(host, '() => { C.hold(); C.put(9, 8); }'); await each(guest, '() => { C.put(0, 8); C.look({ x: 0, z: -4 }); }');
  const ids = await host.evaluate((s) => C.bring(s, 0, 8), spots);
  await until(guest, `${JSON.stringify(ids)}.every(id => C.foe(id) && C.foe(id).state !== 'spawn')`, 15, 'the foes on the guest\'s screen'); await guest.waitForTimeout(300); return ids;
}
const usual = async (id) => need(await pair.host.evaluate((id) => { const t = GAME.teachings.all.find(t => t.id === id); return !GAME.teachings.pickOf(t.hero, t.power); }, id), 'the host\'s own power changed with the guest\'s');

const PLAYS = {
  // (not a master's way: the ordinary Force Barrier, between two screens)
  barrier: [['mando', 'jedi'], async () => {
    const { host, guest } = pair, ids = await bring([[0, -9]]), was = await host.evaluate(lost(ids[0]));   // (his health from before it goes up: on a slow machine it runs out by itself, and the bolts are back in him before the second press)
    await guest.evaluate(() => { C.full(); GAME.G.unlocked = { ...GAME.G.unlocked, barrier: true, throw: false }; }); await guest.waitForTimeout(200); await guest.evaluate(() => C.key('v'));
    await host.waitForTimeout(150); await host.evaluate((id) => { const e = C.foe(id), a = e.group.position.clone().setY(1.4); for (const x of [-0.4, 0, 0.4]){ const at = a.clone(); at.x += x; at.z += 1; GAME.fireBolt(at, at.clone().set(0, 0, 1), 30, 6, false, true, e); } }, ids[0]);
    await until(guest, 'GAME.bolts.filter(b => b.held).length === 3', 4, 'the host\'s bolts stopping on the guest\'s barrier');
    // the grit in the air and the three bolts, on the host's screen; the host's own copies are gone
    await until(host, `(() => { let grit = false, hung = 0; for (const o of GAME.player.group.parent.children){ if (o.name === 'wardGrit' && o.visible) grit = true; if (o.isMesh && o.visible && o.geometry.type === 'CapsuleGeometry' && !GAME.bolts.some(b => b.mesh === o)) hung++; } return grit && hung === 3 && !GAME.bolts.length; })()`, 3, 'the host seeing them hang there');
    await guest.evaluate(() => C.key('v')); await until(host, `${lost(ids[0])} > ${was + 40}`, 5, 'the guest\'s return hurting the host\'s foe'); return 'three stopped, seen on both screens, and thrown back into the host\'s foe';
  }],
  scorch: [['jedi', 'mando'], async () => {
    const { host, guest } = pair, ids = await bring([[0, -4], [0.8, -5]]);
    await guest.evaluate(() => { C.way('scorch'); C.full(); GAME.G.pitch = 0.12; GAME.keys.f = true; }); await until(host, () => GAME.teachings.fires().length >= 3, 10, 'the guest\'s fire on the host\'s floor');
    await guest.evaluate(() => { GAME.keys.f = false; }); need(await host.evaluate(() => GAME.teachings.fires().every(f => !f.mine)), 'the host took the guest\'s fire for its own');
    // (the foe stood on a patch: they land at random, and now and then none covers where it was)
    await guest.waitForTimeout(400); await host.evaluate((id) => { const f = [...GAME.teachings.fires()].sort((a, b) => (b.life - b.t) - (a.life - a.t))[0], p = C.foe(id).group.position; if (f){ p.x = f.x; p.z = f.z; } }, ids[0]);
    const was = await host.evaluate(lost(ids[0])); await until(host, `${lost(ids[0])} > ${was + 3}`, 8, 'the burning floor hurting the host\'s foe'); await until(host, () => !GAME.teachings.fires().length, 20, 'it burning out');
    await usual('scorch'); return 'the guest\'s fire burns on the host\'s floor, and hurts the host\'s foes';
  }],
  order: [['mando', 'trooper'], async () => {
    const { host, guest } = pair, ids = await bring([[0, -8], [3, -9], [-3, -9]]);
    await guest.evaluate(() => { C.way('order'); C.full(); GAME.G.pitch = 0.02; C.key('q'); });
    const marked = `${JSON.stringify(ids)}.filter(id => { const e = C.foe(id); return e && !e.dead && e.scanT > GAME.G.gt; })`, named = marked.replace('GAME.G.gt;', 'GAME.G.gt && e.scanMul > 1.5;');
    await until(host, `${marked}.length === 3 && ${named}.length > 0`, 6, 'the guest\'s marks reaching the host'); await host.waitForTimeout(400); const [one, ...more] = await host.evaluate(named); need(!more.length, 'the order named ' + (more.length + 1) + ' on the host\'s screen');
    const took = await host.evaluate((id) => { const e = C.foe(id), was = e.hp; GAME.damageEnemy(e, 40, null, 0, false, true); return (was - e.hp) / 40; }, one); need(took > 1.5, 'the host\'s own shot at the marked one counted x' + took.toFixed(2));
    await host.evaluate((id) => { C.foe(id).hp = 1; }, one); await guest.waitForTimeout(400); await guest.evaluate((id) => C.hit(C.foe(id), 400), one);
    await until(host, `${named}.length === 1 && ${named}[0] !== ${JSON.stringify(one)}`, 6, 'the mark jumping to the next on the host\'s screen'); await usual('order'); return 'all marked and one named for both, x' + took.toFixed(2) + ', and it jumps';
  }],
  breath: [['mando', 'jedi'], async () => {
    const { host, guest } = pair, ids = await bring([[0, -3], [2, -2], [-2, -2]]), still = `${JSON.stringify(ids)}.every(id => { const e = C.foe(id); return e && e.state === 'stasis'; })`;
    await host.evaluate(() => { for (const e of C.mine) e.stunT = 0; C.free = C.hold; C.hold = () => {}; });
    await guest.evaluate(() => { C.way('breath'); C.full(); }); await guest.waitForTimeout(200); await guest.evaluate(() => C.key('v'));
    await until(host, still, 4, 'the host\'s foes stopped by the guest\'s breath'); await host.waitForTimeout(800); need(await host.evaluate(still), 'they came loose on the host\'s screen'); need(await guest.evaluate(still), 'they came loose on the guest\'s screen');
    await guest.evaluate(() => C.key('v')); await until(host, `${JSON.stringify(ids)}.every(id => { const e = C.foe(id); return e && e.state !== 'stasis'; })`, 3, 'the host\'s foes let go'); await host.evaluate(() => { C.hold = C.free; }); await usual('breath'); return 'three held still on both screens, and let go';
  }],
  spear: [['mando', 'jedi'], async () => {
    const { host, guest } = pair, ids = await bring([[0, -3], [0, -6], [0, -9], [4, -5]]);
    const side = await host.evaluate(lost(ids[3]));
    await guest.evaluate(() => { C.way('spear'); C.full(); GAME.G.pitch = -0.12; }); await guest.waitForTimeout(200); await guest.evaluate(async () => { GAME.G.pitch = -0.12; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); GAME.G.pitch = -0.12; GAME.forcePush(); });   // (looking level, the crosshair rests on the nearest one's chest and the push tips down at him)
    await until(host, `${JSON.stringify(ids.slice(0, 3))}.every(id => 4000 - (C.foe(id) || { hp: 0 }).hp >= 18)`, 6, 'the Spear going through all three on the host\'s screen'); const more = (await host.evaluate(lost(ids[3]))) - side; need(more > 1 && more < 18, 'it cost the one to the side ' + more.toFixed(0)); await usual('spear'); return 'three in a line, and the one beside it pushed as ever';
  }],
};
let failed = false;
for (const id in PLAYS){
  if (ONLY && !ONLY.includes(id)) continue;
  const [heroes, play] = PLAYS[id];
  try { await pair.start('refuge', 0, heroes); console.log('ok   ' + id + ': ' + await play()); }
  catch(e){ failed = true; console.log('FAIL ' + id + ': ' + e.message); await pair.part(); }
}
if (errors.length){ failed = true; console.log('FAIL errors:\n' + errors.slice(0, 5).join('\n')); }
await pair.close(); console.log(failed ? '\nCOOP TEACHINGS FAILED' : '\nCOOP TEACHINGS OK'); process.exit(failed ? 1 : 0);

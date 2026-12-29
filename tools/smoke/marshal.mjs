// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MARSHAL, ACT BY ACT: what only his fight has (boss/marshal-finale.js), on the BUILT game with the drawing off and its clock in
// the test's hands (tools/boss-page.mjs):
//   turns     the blow that ends a phase drives him clear of you, and his guns are gone and the baton is out before he is up again
//   order     his last order takes the whole squad off across the floor. Each man you stand by comes back and his bar falls a step,
//             and with all of them back he is on his knees and the last blow is yours
//   spent     nobody goes to them: they stand and fire on you, he runs dry and lies open, every one of them is yours again, and he can
//             be finished
//   fell      you go down in the middle of it: one of them breaks out of it and gets you up
//   early     the fight is cleared away while the signal has reached only the last man of the squad
//   alone     no squad to turn: his last stand, as ever
//   spire     the story's own fight, with his own men about: they drop, no more come, and it plays through to his knees. The squad
//             he took is whole, and nothing of the signal is left on the floor
//   npm run build && npm run smoke:marshal [turns|order|spent|fell|early|alone|spire]

import { launchSimBrowser } from '../sim-browser.mjs';
import { bossPage, play } from '../boss-page.mjs';

function more(){
  const { G, player } = GAME, squad = GAME.squad;
  Object.assign(T, {
    order: () => GAME.orderInfo(), squad: () => squad.allies, left: () => { const o = T.order(); return o ? o.men.filter(m => !m.free) : []; },
    fight(n = 3){ GAME.sandboxClear(); T.step(30); while (squad.allies.length < n) squad.addSquadmate(); const e = GAME.spawnFinale('marshal', { x: 0, z: -4 }); T.put(0, 5); T.step(60, () => T.face(e)); GAME.finaleMove(null); return e; },
    toOrder(e){ if (e.fin.phase < 2) T.turn(e, 2); if (e.fin.phase < 3) T.turn(e, 3); T.step(20); GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = e.hpFloor; T.until(() => e.fin.sig && e.fin.sig.mv.once, 300); },
    toHold(e){ T.toOrder(e); T.need(T.until(() => T.order() && T.order().at === 'hold', 400), 'he never gave his last order'); },
    // to every man he holds, one after another, on foot: s it took
    fetch(each){
      let n = 0;
      while (T.left().length && T.order().at === 'hold' && n < 60 * 40){
        const m = T.left().sort((a, b) => T.dist(a) - T.dist(b))[0], i = m.i;
        T.until(() => !T.left().some(x => x.i === i) || T.order().at !== 'hold', 600, () => { n++; const q = T.left().find(x => x.i === i); if (q) T.walk(q.x, q.z, 6.5, 1.6); if (each) each(); });
      }
      return n / 60;
    },
    own: (e) => T.squad().every(a => !a.held && !(a.turnT > G.gt) && !a.turn),
    // (in the ARC trooper's own story the order reaches for him last, and it takes its time to give up: smoke:brothers)
    knees(e){ T.need(T.until(() => T.stage() === 'wait', 60 * 60), 'he never went to his knees'); T.need(e.beaten && !e.dead && !T.order() && T.own(), 'something of the order is left over his fall'); },
    // everything of the signal's colour that can be seen in the scene, off his own body
    violet(e){ const out = []; GAME.gfx.scene.traverseVisible(o => { const m = o.material; if (m && m.color && m.color.getHex && m.color.getHex() === 0xb06aff && m.opacity > 0.02){ let p = o; while (p && p !== e.group) p = p.parent; if (!p) out.push(o); } }); return out.length; },
  });
}

const CASES = {
  turns(){
    const e = T.fight(), near = [];
    for (const p of [2, 3]){
      T.by(e, 1.6); T.face(e); GAME.finaleMove(null); e.hp = Math.ceil(e.maxHp * e.fin.def.phaseAt[p - 2]);
      T.need(T.until(() => e.fin.sig && e.fin.sig.id === 'beat', 60), 'no turn into phase ' + p); let d = 99, seen = false;
      T.until(() => e.fin.phase === p, 400, () => { T.face(e); if (GAME.killcam.KC.w){ seen = true; d = Math.min(d, T.dist(e.group.position)); } if (e.fin.phase === 2 && !GAME.finale.mar.guns) near.gun = true; });
      T.need(e.fin.phase === p, 'phase ' + p + ' never came'); if (seen) near.push(d.toFixed(1)); T.step(80);
    }
    T.need(near.gun, 'he still had his guns when he rose'); T.need(near.length === 2 && near.every(d => d > 3.9), 'the shots had them ' + near.join(' and ') + ' m apart');
    T.need(e.group.userData.batonR.visible && !e.group.userData.pistolR.visible, 'the baton is not in his hand');
    return 'shown at ' + near.join(' and ') + ' m';
  },
  order(){
    const e = T.fight(3); T.toHold(e);
    T.until(() => T.order().men.every(m => m.on), 60);   // (the signal runs out from him: whoever stands furthest is taken a moment after the first)
    const O = T.order(), hp = [e.hp]; T.need(O.men.length === 3 && O.men.every(m => m.on) && T.squad().every(a => a.held), 'it did not take the squad');
    T.step(150); const men = T.left(); let gap = 99; for (const a of men) for (const b of men) if (a !== b) gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z));
    T.need(gap > 4 && men.every(m => T.dist(m) > 3), 'they stand ' + gap.toFixed(1) + ' m apart: ' + JSON.stringify(men.map(m => [m.x.toFixed(1), m.z.toFixed(1), T.dist(m).toFixed(1)])) + JSON.stringify(T.squad().map(a => [a.turn.to, a.turnStuck])));
    e.dmgRule && T.hit(e, 900); T.need(e.hp > hp[0] * 0.7 && !e.fin.over, 'a blow on him ended it');
    let n = 3; const s = T.fetch(() => { const l = T.left().length; if (l < n){ n = l; hp.push(e.hp); } });
    T.need(hp.length === 4 && hp.every((h, i) => !i || h < hp[i - 1]), 'his bar went ' + hp.join(' '));
    T.need(T.order() && T.order().at === 'volley', 'they never turned on him: ' + JSON.stringify([T.order(), e.hp, e.fin.over, s, hp])); const v = GAME.killcam.KC.w; T.knees(e);
    return s.toFixed(1) + ' s to win three back' + (v ? '' : ', no shot of the end');
  },
  spent(){
    const { G, player } = GAME, e = T.fight(2); T.toHold(e); T.tough = false; player.hp = 100; let shots = 0;
    T.need(T.until(() => T.order() && T.order().at === 'spent', 60 * 30, () => { shots = Math.max(shots, 100 - player.hp); player.hp = Math.max(player.hp, 20); }), 'he never ran dry'); T.tough = true;
    T.need(shots > 3, 'nothing of it hurt'); T.need(T.own() && e.openUntil > G.gt + 2, 'he does not lie open, or he still has them');
    T.need(T.until(() => !e.fin.sig, 400), 'he never got up'); T.need(!T.violet(e), 'the signal is still there'); T.need(!e.fin.over && e.fin.used.lastOrder && e.fin.used.lastStand, 'he has another one in him');
    GAME.finaleMove(null); T.need(T.until(() => e.fin.over, 600, () => { T.hit(e, 200); }), 'he cannot be finished: ' + [e.hp, e.hpFloor, e.state, e.fin.sig && e.fin.sig.id]); T.knees(e); return shots.toFixed(0) + ' health lost standing in it';
  },
  fell(){
    const { G, player } = GAME, e = T.fight(3); T.toHold(e); T.step(30); T.tough = false; G.reviveLeft = 1; player.hp = 1;
    const m = T.left()[0]; T.need(T.until(() => player.downed || G.mode !== 'play', 60 * 14, (i) => { if (!player.downed){ player.hp = Math.min(player.hp, 1); if (i % 20 === 0) GAME.hurtPlayer && GAME.hurtPlayer(50, null, false); } }), 'he never went down');
    T.need(player.downed, 'it was the end of him, with a squad there'); T.need(T.until(() => !player.downed, 60 * 14), 'nobody got him up'); T.tough = true;
    T.need(T.order() && T.left().length === 2, 'they were not still at it'); T.fetch(); T.knees(e);
  },
  early(){
    const e = T.fight(3); T.toOrder(e); T.need(T.order(), 'he never gave his last order');
    const at = e.group.position, put = () => T.squad().forEach((a, i) => a.group.position.set(at.x + (i === 2 ? 1 : 0), at.y, at.z + (i === 2 ? 1 : 14)));
    T.need(T.until(() => T.order().men.some(m => m.on), 300, put), 'it reached nobody');
    T.need(T.order().men.map(m => +!!m.on).join('') === '001', 'it reached ' + JSON.stringify(T.order().men.map(m => !!m.on))); T.step(1);
    GAME.sandboxClear(); T.step(60); T.need(!T.order() && !GAME.finale && !T.violet(e), 'something of it is left: ' + [!!T.order(), !!GAME.finale, T.violet(e), T.squad().map(a => +!!a.held)]);
  },
  alone(){
    GAME.sandboxClear(); T.step(30); for (const a of GAME.squad.allies.slice()) GAME.squad.removeSquadmate ? GAME.squad.removeSquadmate(a) : 0; GAME.squad.allies.length = 0;
    const e = GAME.spawnFinale('marshal', { x: 0, z: -4 }); T.put(0, 5); T.step(60); GAME.finaleMove(null); GAME.squad.allies.length = 0; T.toOrder(e);
    T.need(!T.order() && e.fin.sig && e.fin.sig.id === 'lastStand', 'he made ' + (e.fin.sig && e.fin.sig.id)); T.until(() => !e.fin.sig, 600); T.need(!e.fin.over, 'it ended him'); e.hp = 1; T.knees(e);
  },
  spire(){
    const { G } = GAME, e = T.throne() || GAME.finale; T.need(e.fin.id === 'marshal' && GAME.shared.signalMast, 'it is not the Marshal at the spire');
    const n = T.squad().length; T.need(n >= 2, 'he has a squad of ' + n); GAME.spawnEnemy && GAME.spawnEnemy('blaster', { x: 8, y: 0, z: -4 });
    T.toOrder(e); T.need(T.order(), 'he never gave it'); T.step(5); T.need(T.live().every(o => o === e), 'his men still stand');
    T.until(() => T.order().at === 'hold', 300); const s = T.fetch(); T.need(T.live().filter(o => o !== e).length === 0, 'more of his men came'); T.knees(e);
    T.need(T.squad().length === n && T.squad().every(a => a.state !== 'down'), 'the squad is not whole'); T.need(!T.violet(e), T.violet(e) + ' lights of it are left');
    GAME.lastBlow('strike'); T.need(T.until(() => e.dead, 900), 'he never fell'); return n + ' won back in ' + s.toFixed(1) + ' s';
  },
};
const WHAT = { turns: 'he is shown clear of you as each phase ends, and the baton is out', order: 'the squad is taken, won back a man at a time, and brings him to his knees', spent: 'left to it he runs dry, and the fight goes on',
  fell: 'one of them breaks out of it to get you up', early: 'cleared away with only the last man taken, it leaves nothing', alone: 'with no squad he makes his last stand', spire: 'the story\'s own fight ends in it' };

const only = process.argv.slice(2).filter(k => WHAT[k]), names = only.length ? only : Object.keys(WHAT), browser = await launchSimBrowser();
let failed = false;
const run = async (name) => {
  const errs = [], page = await bossPage(browser, 'trooper', errs);
  try {
    await page.evaluate(more);
    const r = await play(page, CASES[name]);
    if (errs.length) throw new Error('errors: ' + [...new Set(errs)].slice(0, 4).join(' | '));
    console.log('ok   ' + name + ': ' + WHAT[name] + (r ? ' (' + r + ')' : ''));
  } catch(e){ failed = true; console.log('FAIL ' + name + ': ' + WHAT[name] + '\n     ' + String(e.message).split('\n')[0] + (errs.length ? '\n     ' + [...new Set(errs)].slice(0, 3).join(' | ').slice(0, 900) : '')); }
  await page.close();
};
// (a few at a time: each is a whole game)
const queue = names.slice(); await Promise.all([0, 1].map(async () => { while (queue.length) await run(queue.shift()); }));
await browser.close();
if (failed){ console.log('\nMARSHAL SMOKE: FAILED'); process.exit(1); }
console.log('\nMARSHAL SMOKE: PASSED');

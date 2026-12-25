// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MARSHAL FOR TWO: his last order (boss/marshal-order.js) in a shared campaign, on the BUILT game with the drawing off
// (tools/boss-pair.mjs). A trooper hosts the story's last chapter, and the squad is the host's:
//   shared    both screens show who he holds. The PARTNER wins one of them back, the host the rest: he is on his knees on both, with
//             nothing of it left on either
//   leaves    the partner goes in the middle of it: it runs on, and the host can finish it
//   handoff   ...or the host does: the partner has the fight now, from phase III, with no squad of the host's left holding
//   late      somebody comes in in the middle of it: they see it too
//   npm run build && npm run smoke:coop-marshal [shared|leaves|handoff|late]

import { bossPair, need } from '../boss-pair.mjs';

const R = await bossPair(+(process.env.PEER_PORT || 9071)), { pages, errors, until } = R;
const at = (before) => R.atTheThrone({ host: 'trooper', boss: 'marshal', guest: 'jedi', before });
const waits = `GAME.lastBlowState() && GAME.lastBlowState().stage === 'wait'`;
const both = (P) => [[P.host, 'host'], [P.guest, 'guest']];
const left = (page) => page.evaluate(() => { const o = GAME.orderInfo(); return o ? o.men.filter(m => !m.free).length : -1; });
const holds = `GAME.orderInfo() && GAME.orderInfo().at === 'hold' && GAME.orderInfo().men.every(m => m.on)`;
async function order(host){
  for (const p of [2, 3]){   // (by the blows that take him there: that is how a partner hears of it)
    await host.evaluate((p) => { const e = GAME.finale; GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = Math.min(e.hp, Math.ceil(e.maxHp * e.fin.def.phaseAt[p - 2])); }, p);
    await until(host, `GAME.finale.fin.phase === ${p} && !(GAME.finale.fin.sig && GAME.finale.fin.sig.id === 'beat')`, 30, 'phase ' + p);
  }
  await host.evaluate(() => { const e = GAME.finale; GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = e.hpFloor; });
  await until(host, holds, 30, 'his last order');
}
// this page's own hero stood by the nearest man he holds, for as long as it takes (n: only until so many are left)
const fetch = (page, n) => page.evaluate((n) => { clearInterval(window.fetching); window.fetching = setInterval(() => { const o = GAME.orderInfo(), l = o && o.at === 'hold' ? o.men.filter(m => !m.free) : []; if (l.length <= n){ if (!l.length || !o) clearInterval(window.fetching); return; } const p = GAME.player.group.position; p.set(l[0].x + 0.9, p.y, l[0].z); GAME.player.vel.set(0, 0, 0); }, 15); }, n);
const leave = async (P, who) => { await P[who].evaluate(() => document.getElementById('coopleave').click()); delete pages[who]; };
const clean = (page) => page.evaluate(() => !GAME.orderInfo() && GAME.squad.allies.every(a => !a.held));

const CASES = {
  async shared(){
    const P = await at(); await order(P.host); await until(P.guest, holds, 15, 'the order on the partner\'s screen');
    const n = await left(P.host); need(n >= 2 && await left(P.guest) === n, 'they do not see the same men held: ' + n + ' and ' + await left(P.guest));
    await fetch(P.guest, n - 1); await until(P.host, `GAME.orderInfo().men.filter(m => !m.free).length === ${n - 1}`, 20, 'the partner winning one back');
    await until(P.guest, `GAME.orderInfo().men.filter(m => !m.free).length === ${n - 1}`, 5, 'the partner seeing it');
    await fetch(P.host, 0);
    for (const [p, k] of both(P)){ await until(p, waits, 40, 'the Marshal on his knees on the ' + k + '\'s screen'); need(await clean(p), 'something of it is left on the ' + k + '\'s screen'); }
    return 'one of ' + n + ' by the partner';
  },
  async leaves(){
    const P = await at(); await order(P.host); await P.host.waitForTimeout(500); await leave(P, 'guest'); await P.host.waitForTimeout(800);
    await fetch(P.host, 0); await until(P.host, waits, 40, 'the host finishing it'); need(await clean(P.host), 'something of it is left');
  },
  async handoff(){
    const P = await at(); await order(P.host); await until(P.guest, holds, 15, 'the order on the partner\'s screen'); await leave(P, 'host');
    await until(P.guest, () => !GAME.G.coopGuest && !!GAME.finale && !GAME.finale.net, 60, 'the partner having the fight');
    need(await P.guest.evaluate(() => GAME.finale.fin.phase === 3 && !GAME.finale.fin.over) && await clean(P.guest), 'the fight did not carry over whole');
    await P.guest.evaluate(() => GAME.finaleMove('defeat')); await until(P.guest, waits, 20, 'the Marshal on his knees there');
  },
  async late(){
    // (held up, or it would have run its time before they are in)
    const P = await at(async (host) => { await order(host); await host.evaluate(() => { const O = GAME.orderInfo.now(); setInterval(() => { if (O.at === 'hold' && !window.go){ O.age = 1; } }, 50); }); });
    await until(P.guest, holds, 15, 'the order on the screen of somebody who came in in the middle of it');
    await P.host.evaluate(() => { window.go = true; }); await fetch(P.host, 0);
    for (const [p, k] of both(P)) await until(p, waits, 40, 'the Marshal on his knees on the ' + k + '\'s screen'); need(await clean(P.guest), 'something of it is left on their screen');
  },
};
const WHAT = { shared: 'both see it, and either can win a man back', leaves: 'the partner goes in the middle of it', handoff: 'the host goes in the middle of it', late: 'somebody comes in in the middle of it' };
const only = process.argv.slice(2).filter(k => WHAT[k]); let failed = false;
for (const name of only.length ? only : Object.keys(WHAT)){
  errors.length = 0;
  try { const r = await CASES[name](); if (errors.length) throw new Error('errors: ' + [...new Set(errors)].slice(0, 3).join(' | ')); console.log('ok   ' + name + ': ' + WHAT[name] + (r ? ' (' + r + ')' : '')); }
  catch(e){ failed = true; console.log('FAIL ' + name + ': ' + WHAT[name] + '\n     ' + String(e.message).slice(0, 900) + (errors.length ? '\n     ' + errors.slice(0, 2).join(' | ').slice(0, 700) : '')); }
}
await R.close();
console.log(failed ? '\nCO-OP MARSHAL SMOKE: FAILED' : '\nCO-OP MARSHAL SMOKE: PASSED'); process.exit(failed ? 1 : 0);

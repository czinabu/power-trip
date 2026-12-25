// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DARTH KHAREL FOR TWO: the gate he opens (boss/kharel-gate.js) in a shared mission, on the BUILT game with the drawing off
// (tools/boss-pair.mjs):
//   shared    both screens show the gate and drag their own hero. The PARTNER breaks one of his chains, the host the others: he is on
//             his knees on both, and the last blow has the gate take him on both
//   leaves    the partner goes in the middle of it: it runs on, and the host can finish it
//   handoff   ...or the host does: the partner has the fight now, from phase III, and nothing of the gate is left
//   late      somebody comes in in the middle of it: they see it too, chain for chain, and can break one
//   npm run build && npm run smoke:coop-kharel [shared|leaves|handoff|late]

import { bossPair, need } from '../boss-pair.mjs';

const R = await bossPair(+(process.env.PEER_PORT || 9073)), { pages, errors, until } = R;
const at = (before) => R.atTheThrone({ host: 'jedi', boss: 'kharel', guest: 'trooper', mission: 'gate-heart', before });
const waits = `GAME.lastBlowState() && GAME.lastBlowState().stage === 'wait'`, pulls = `GAME.gateInfo() && GAME.gateInfo().at === 'pull'`;
const both = (P) => [[P.host, 'host'], [P.guest, 'guest']];
const left = (page) => page.evaluate(() => { const o = GAME.gateInfo(); return o ? o.chains.filter(c => !c.gone).length : -1; });
async function gate(host){
  for (const p of [2, 3]){   // (by the blows that take him there: that is how a partner hears of it)
    await host.evaluate((p) => { const e = GAME.finale; GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = Math.min(e.hp, Math.ceil(e.maxHp * e.fin.def.phaseAt[p - 2])); }, p);
    await until(host, `GAME.finale.fin.phase === ${p} && !(GAME.finale.fin.sig && GAME.finale.fin.sig.id === 'beat')`, 30, 'phase ' + p);
  }
  await host.evaluate(() => { const e = GAME.finale; GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = e.hpFloor; });
  await until(host, pulls, 30, 'the gate opening');
}
// this page's own hero kept by the nearest chain still holding, striking it, for as long as it takes (n: only until so many are left)
const cut = (page, n) => page.evaluate((n) => { clearInterval(window.cutting); let k = 0; window.cutting = setInterval(() => {
  const { G, player } = GAME, o = GAME.gateInfo(), l = o && o.at === 'pull' ? o.chains.filter(c => !c.gone) : [], mouse = (t) => document.dispatchEvent(new MouseEvent(t, { button: 0, bubbles: true }));
  GAME.shared.lockFallback = true; if (l.length <= n || G.mode !== 'play'){ if (o && o.at !== 'pull' || l.length <= n && o) mouse('mouseup'); return; }
  const P = player.group.position, q = l.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0], d = Math.hypot(q.x - P.x, q.z - P.z) || 1;
  if (d > 2.2 || d < 1.2) P.set(q.x + (P.x - q.x) / d * 1.8, 0, q.z + (P.z - q.z) / d * 1.8);
  const c = G.hero === 'jedi' ? P : GAME.camera.position; G.yaw = Math.atan2(q.x - c.x, q.z - c.z); G.pitch = 0.05; mouse(k++ % 2 ? 'mouseup' : 'mousedown');
}, 150); }, n);
const leave = async (P, who) => { await P[who].evaluate(() => document.getElementById('coopleave').click()); delete pages[who]; };

const CASES = {
  async shared(){
    const P = await at(); await gate(P.host); await until(P.guest, pulls, 15, 'the gate on the partner\'s screen');
    const [a, b] = await Promise.all(both(P).map(([p]) => p.evaluate(() => GAME.gateInfo().chains.map(c => c.x + ',' + c.z).join(' ')))); need(a === b, 'they do not see the same chains: ' + a + ' and ' + b);
    const far = () => P.guest.evaluate(() => { const o = GAME.gateInfo(), p = GAME.player.group.position; return Math.hypot(o.gx - p.x, o.gz - p.z); }), d0 = await far(); await P.guest.waitForTimeout(1200); const d1 = await far(); need(d1 < d0 - 0.3, 'it does not drag the partner: ' + d0.toFixed(1) + ' then ' + d1.toFixed(1));
    await cut(P.guest, 2); await until(P.host, `GAME.gateInfo().chains.filter(c => !c.gone).length === 2`, 25, 'the partner breaking one'); await until(P.guest, `GAME.gateInfo().chains.filter(c => !c.gone).length === 2`, 5, 'the partner seeing it go');
    await cut(P.host, 0);
    for (const [p, k] of both(P)){ await until(p, waits, 40, 'Kharel on his knees on the ' + k + '\'s screen'); need(await p.evaluate(() => GAME.gateInfo() && GAME.gateInfo().at === 'hung'), 'the gate is not open behind him on the ' + k + '\'s screen'); }
    for (const [p] of both(P)) await p.evaluate(() => { window.took = false; setInterval(() => { const o = GAME.gateInfo(); if (o && o.has) window.took = true; }, 30); });
    await until(P.host, () => GAME.lastBlowState().armed, 20, 'the last blow'); await P.host.evaluate(() => GAME.lastBlow('strike'));
    for (const [p, k] of both(P)) await until(p, () => window.took, 20, 'the gate taking him on the ' + k + '\'s screen');
    for (const [p, k] of both(P)) await until(p, () => !GAME.gateInfo() || GAME.G.mode === 'victory', 60, 'the end of it on the ' + k + '\'s screen');
  },
  async leaves(){
    const P = await at(); await gate(P.host); await P.host.waitForTimeout(500); await leave(P, 'guest'); await P.host.waitForTimeout(800);
    await cut(P.host, 0); await until(P.host, waits, 40, 'the host finishing it');
  },
  async handoff(){
    const P = await at(); await gate(P.host); await until(P.guest, pulls, 15, 'the gate on the partner\'s screen'); await leave(P, 'host');
    await until(P.guest, () => !GAME.G.coopGuest && !!GAME.finale && !GAME.finale.net, 60, 'the partner having the fight');
    need(await P.guest.evaluate(() => GAME.finale.fin.phase === 3 && !GAME.finale.fin.over && !GAME.gateInfo()), 'the fight did not carry over whole');
    await P.guest.evaluate(() => GAME.finaleMove('defeat')); await until(P.guest, waits, 20, 'Kharel on his knees there');
  },
  async late(){
    // (one of them broken already, and held up until they are in, or it would have run its time)
    const P = await at(async (host) => { await gate(host); await cut(host, 2); await until(host, `GAME.gateInfo().chains.filter(c => !c.gone).length === 2`, 30, 'the first of them'); await host.evaluate(() => { const T = GAME.gateInfo.now(); setInterval(() => { if (!window.go && T.at === 'pull') T.age = 1; }, 50); }); });
    await until(P.guest, pulls, 15, 'the gate on the screen of somebody who came in in the middle of it'); need(await left(P.guest) === 2, 'they see ' + await left(P.guest) + ' chains');
    await P.host.evaluate(() => { window.go = true; }); await cut(P.guest, 1); await until(P.host, `GAME.gateInfo().chains.filter(c => !c.gone).length === 1`, 25, 'the late one breaking one'); await cut(P.host, 0);
    for (const [p, k] of both(P)) await until(p, waits, 40, 'Kharel on his knees on the ' + k + '\'s screen');
  },
};
const WHAT = { shared: 'both see it, and either can break a chain', leaves: 'the partner goes in the middle of it', handoff: 'the host goes in the middle of it', late: 'somebody comes in in the middle of it' };
const only = process.argv.slice(2).filter(k => WHAT[k]); let failed = false;
for (const name of only.length ? only : Object.keys(WHAT)){
  errors.length = 0;
  try { const r = await CASES[name](); if (errors.length) throw new Error('errors: ' + [...new Set(errors)].slice(0, 3).join(' | ')); console.log('ok   ' + name + ': ' + WHAT[name] + (r ? ' (' + r + ')' : '')); }
  catch(e){ failed = true; console.log('FAIL ' + name + ': ' + WHAT[name] + '\n     ' + String(e.message).slice(0, 900) + (errors.length ? '\n     ' + errors.slice(0, 2).join(' | ').slice(0, 700) : '')); }
}
await R.close();
console.log(failed ? '\nCO-OP KHAREL SMOKE: FAILED' : '\nCO-OP KHAREL SMOKE: PASSED'); process.exit(failed ? 1 : 0);

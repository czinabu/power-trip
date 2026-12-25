// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE IRON MAGISTRATE FOR TWO: he burns the floor and takes to the air (boss/magistrate-sky.js) in a shared story, on the BUILT game
// with the drawing off (tools/boss-pair.mjs):
//   shared    both screens burn, fire for fire. The PARTNER's cord brings him down once and it shows on the host's screen, then the
//             host's does: he is on his knees on both
//   leaves    the partner goes with their cord on him: nothing holds him any more, and the host can finish it
//   handoff   ...or the host does: the partner has the fight now, from phase III, and nothing of the fire is left
//   late      somebody comes in in the middle of it: they see it too, and can bring him down
//   npm run build && npm run smoke:coop-magistrate [shared|leaves|handoff|late]

import { bossPair, need } from '../boss-pair.mjs';

const R = await bossPair(+(process.env.PEER_PORT || 9074)), { pages, errors, until } = R;
const at = (before) => R.atTheThrone({ host: 'mando', boss: 'magistrate', guest: 'mando', before });
const waits = `GAME.lastBlowState() && GAME.lastBlowState().stage === 'wait'`, flies = `GAME.skyInfo() && ['round', 'tell', 'run', 'climb'].includes(GAME.skyInfo().at)`;
const both = (P) => [[P.host, 'host'], [P.guest, 'guest']];
async function sky(host){
  for (const p of [2, 3]){   // (by the blows that take him there: that is how a partner hears of it)
    await host.evaluate((p) => { const e = GAME.finale; GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = Math.min(e.hp, Math.ceil(e.maxHp * e.fin.def.phaseAt[p - 2])); }, p);
    await until(host, `GAME.finale.fin.phase === ${p} && !(GAME.finale.fin.sig && GAME.finale.fin.sig.id === 'beat')`, 30, 'phase ' + p);
  }
  await host.evaluate(() => { const e = GAME.finale; GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = e.hpFloor; });
  await until(host, flies, 30, 'him in the air');
}
// this page's own hero throwing the cord and walking back on it, as long as he is up (pull false: only stood there on it)
const haul = (page, on = true, pull = true) => page.evaluate(([on, pull]) => { clearInterval(window.hauling); let was = false;
  const back = (d) => { if (d !== was){ was = d; document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { key: 's', code: 'KeyS', bubbles: true })); } }, stop = () => document.dispatchEvent(new KeyboardEvent('keyup', { key: 's', code: 'KeyS', bubbles: true }));
  stop(); if (!on) return;
  window.hauling = setInterval(() => { const { G, player } = GAME, o = GAME.skyInfo(), e = GAME.finale; GAME.shared.lockFallback = true;
    if (!e || !o || !['round', 'tell', 'climb'].includes(o.at) || G.mode !== 'play') return back(false);
    const c = GAME.camera.position, q = e.group.position, y = q.y + 1.5; G.yaw = Math.atan2(q.x - c.x, q.z - c.z); G.pitch = Math.atan2(c.y - y, Math.hypot(q.x - c.x, q.z - c.z));
    if (o.cord == null){ back(false); if (Math.hypot(q.x - player.group.position.x, q.z - player.group.position.z) > 20) player.group.position.set(q.x + 6, 0, q.z + 6); for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { key: 'x', code: 'KeyX', bubbles: true })); }
    else back(pull && o.cord >= 0); }, 60); }, [on, pull]);
const leave = async (P, who) => { await P[who].evaluate(() => document.getElementById('coopleave').click()); delete pages[who]; };

// (what becomes of him is the group's to say first, over him: game/choices.js)
async function vote(P){
  for (const [p, k] of both(P)){ await until(p, () => !!document.querySelector('#chapcard.open .cc-choice'), 30, 'the ' + k + ' being asked what becomes of him'); need(await p.evaluate(() => { const o = document.querySelector('#chapcard.open [data-go="ended"]'); if (o) o.click(); return !!o; }), 'no end for him on the ' + k + '\'s card'); }
  for (const [p] of both(P)) await until(p, () => { const b = document.querySelector('#chapcard.open [data-go="go"], #chapcard.open .gv-go'); if (b) b.click(); return !document.querySelector('#chapcard.open'); }, 40, 'the group\'s pick settling');
}
const CASES = {
  async shared(){
    const P = await at(); await sky(P.host); await until(P.guest, flies, 15, 'him in the air on the partner\'s screen');
    const [a, b] = await Promise.all(both(P).map(([p]) => p.evaluate(() => GAME.skyInfo().fires.map(f => f.x + ',' + f.z).join(' ')))); need(a && a === b, 'they do not see the same fires: ' + a + ' and ' + b);
    need(await P.guest.evaluate(() => GAME.finale.group.position.y > 1.5), 'he is on the ground on the partner\'s screen');
    await haul(P.guest); await until(P.host, () => GAME.skyInfo().on.length === 1 && GAME.skyInfo().p > 0.1, 25, 'the partner\'s cord holding him'); need(await P.host.evaluate(() => GAME.skyInfo().cord == null), 'the host has one on him too');
    for (const [p, k] of both(P)) await until(p, () => GAME.skyInfo() && GAME.skyInfo().n === 1, 40, 'him down on the ' + k + '\'s screen');
    await haul(P.guest, false); await haul(P.host);
    for (const [p, k] of both(P)){ await until(p, waits, 60, 'the Magistrate on his knees on the ' + k + '\'s screen'); await haul(p, false); }
    await vote(P);
    await until(P.host, () => GAME.lastBlowState().armed, 20, 'the last blow'); await P.host.evaluate(() => GAME.lastBlow('strike'));
    for (const [p, k] of both(P)) await until(p, () => !GAME.skyInfo() && (!GAME.finale || GAME.finale.dead || !GAME.lastBlowState()), 60, 'the end of it on the ' + k + '\'s screen');
  },
  async leaves(){
    const P = await at(); await sky(P.host); await haul(P.guest, true, false); await until(P.host, () => GAME.skyInfo().on.length === 1, 25, 'the partner\'s cord on him'); await leave(P, 'guest');
    await until(P.host, () => !GAME.skyInfo().on.length, 15, 'him held by nobody'); await haul(P.host); await until(P.host, waits, 70, 'the host finishing it');
  },
  async handoff(){
    const P = await at(); await sky(P.host); await until(P.guest, flies, 15, 'him in the air on the partner\'s screen'); await leave(P, 'host');
    await until(P.guest, () => !GAME.G.coopGuest && !!GAME.finale && !GAME.finale.net, 60, 'the partner having the fight');
    need(await P.guest.evaluate(() => GAME.finale.fin.phase === 3 && !GAME.finale.fin.over && !GAME.skyInfo() && !GAME.shared.cordAt), 'the fight did not carry over whole');
    await P.guest.evaluate(() => GAME.finaleMove('defeat')); await until(P.guest, waits, 20, 'the Magistrate on his knees there');
  },
  async late(){
    // (held up there until they are in, or his fuel would be gone)
    const P = await at(async (host) => { await sky(host); await host.evaluate(() => { const T = GAME.skyInfo.now(); setInterval(() => { if (!window.go) T.all = 0; }, 50); }); });
    await until(P.guest, flies, 15, 'the fire on the screen of somebody who came in in the middle of it'); need(await P.guest.evaluate(() => GAME.skyInfo().fires.length > 4), 'no fires on their screen');
    await P.host.evaluate(() => { window.go = true; }); await haul(P.guest); await until(P.host, () => GAME.skyInfo().n === 1, 40, 'the late one bringing him down'); await haul(P.host);
    for (const [p, k] of both(P)) await until(p, waits, 60, 'the Magistrate on his knees on the ' + k + '\'s screen');
  },
};
const WHAT = { shared: 'both see it, and either can bring him down', leaves: 'the partner goes with a cord on him', handoff: 'the host goes in the middle of it', late: 'somebody comes in in the middle of it' };
const only = process.argv.slice(2).filter(k => WHAT[k]); let failed = false;
for (const name of only.length ? only : Object.keys(WHAT)){
  errors.length = 0;
  try { const r = await CASES[name](); if (errors.length) throw new Error('errors: ' + [...new Set(errors)].slice(0, 3).join(' | ')); console.log('ok   ' + name + ': ' + WHAT[name] + (r ? ' (' + r + ')' : '')); }
  catch(e){ failed = true; console.log('FAIL ' + name + ': ' + WHAT[name] + '\n     ' + String(e.message).slice(0, 900) + (errors.length ? '\n     ' + errors.slice(0, 2).join(' | ').slice(0, 700) : '')); }
}
await R.close();
console.log(failed ? '\nCO-OP MAGISTRATE SMOKE: FAILED' : '\nCO-OP MAGISTRATE SMOKE: PASSED'); process.exit(failed ? 1 : 0);

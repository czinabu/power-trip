// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BATTALION GROWS FOR TWO (tools/smoke/battalion-grows.mjs is it alone): the Jedi hosts, another hero is the guest, on the BUILT game
// with the drawing off, in real time. The guest opens the block and sees the same men come out of it and walk the children to the ship, the
// guest opens the crate on Jakku, and what the men wear is the host's choice on both screens.
// ONLY=pens,jakku,kit · GUEST=trooper,mando,jedi · PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-battalion-grows
import { coopPair, need } from '../coop-pair.mjs';

const errors = [], ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, GUEST = process.env.GUEST || 'mando';
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9151), errors, campaign: 'jedi', hero: GUEST, install: () => {
  const key = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true })), B = GAME.battalionGrows;
  Object.assign(C, { heard: [], f(){ key('keydown'); key('keyup'); }, B, R: () => B.state(), men: () => (B.state().men || []).filter(m => m.F && m.F.g.visible), names: () => GAME.squad.allies.map(a => a.def && a.def.name).sort().join(), kit: () => (B.kit() || []).join() });
  setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); }, 15);
} });
const { until, each } = pair, both = (fn, a) => Promise.all([pair.host, pair.guest].map(p => p.evaluate(fn, a))), names = () => [[pair.host, 'host'], [pair.guest, 'guest']];
const all = async (fn, s, what) => { for (const [p, n] of names()) await until(p, fn, s, 'on the ' + n + '\'s screen: ' + what); };
const read = (lines, s) => all(`${JSON.stringify(lines.map(l => l[1].slice(0, 22)))}.every(l => C.heard.some(h => h.startsWith(l)))`, s, 'reading ' + lines[0][1].slice(0, 30)).catch(async (e) => { throw new Error(e.message + ' · heard: ' + (await both(() => C.heard.slice(-14).join(' / '))).join(' || ')); });

const PLAYS = {
  async pens(){
    await pair.chapter('lothal', 1); await both(() => { C.heard.length = 0; });
    await each(pair.guest, '() => { const [x, z] = C.M().def.objectives[1].consoles[1].at; C.put(x, z + 1.4); }'); await until(pair.host, () => C.R().block >= 1, 60, 'the guest opening the east block'); await each(pair.guest);
    await all('C.men().length === 6', 12, 'six men out'); await read(await pair.host.evaluate(() => { const L = C.B.B.lines; return L[GAME.G.actTwo || 'lothal']; }), 50);
    await all('C.R().block === 2 && C.men().length === 4', 50, 'two of them armed, four left'); await all('/LINTEL/.test(C.names()) && /TALLY/.test(C.names())', 20, 'the two in the squad');
    await pair.host.evaluate(() => { for (const c of C.M().s.cons) c.prog = 99; }); await each(pair.host, '() => { const c = C.M().i === 1 && C.M().s.cons && C.M().s.cons.find(c => !c.done); if (c){ c.prog = 99; C.put(c.x, c.z + 1.2); } }');
    await all('C.M().i === 2 && !!C.B.line()', 40, 'the children running'); await each(pair.host, '() => { C.clear(); const L = C.B.line(); if (L && L.kids[0]) C.put(L.kids[0].m.position.x + 2, L.kids[0].m.position.z + 1); }');
    await both(() => { C.hand = 0; const t = setInterval(() => { C.hand = Math.max(C.hand, C.men().filter(m => m.k > 0.9).length); if (C.M().i !== 2) clearInterval(t); }, 50); });
    await all('C.hand >= 3', 45, 'a hand held'); await all('C.men().length === 0', 130, 'all of them aboard'); await each(pair.host); return 'hands held on both screens';
  },
  async jakku(){
    await pair.chapter('jakku', 0); await both(() => { C.heard.length = 0; }); await each(pair.host, '() => { const c = C.M().i === 0 && C.M().s.cons && C.M().s.cons[2]; if (c && !c.done){ c.prog = 99; C.put(c.x, c.z + 1.4); } }');
    await all('C.R().crate === 1 && !!C.R().box && !!C.R().box.mk', 60, 'the crate, marked'); await each(pair.host); await read(await pair.host.evaluate(() => C.B.C.seen), 40);
    const at = await both(() => C.R().at.map(v => +v.toFixed(1)).join()); need(at[0] === at[1], 'not in the same place: ' + at.join(' / '));
    await each(pair.guest, '() => { if (C.R().crate === 1){ const [x, z] = C.R().at; C.put(x, z + 1.6); if (GAME.work().at && !(C.t > performance.now())){ C.t = performance.now() + 600; C.f(); } } }');
    await all('C.R().crate === 2 && C.R().box.k === 1 && !!C.R().box.flag && !C.R().box.mk', 20, 'the guest opening it'); await each(pair.guest); await read(await pair.host.evaluate(() => C.B.C.open), 40); return 'opened by the guest';
  },
  async kit(){
    await pair.host.evaluate(() => { Object.assign(C.B.profile('jedi'), { cleared: { jakku: 1 }, battalion: { paint: 2, line: 1 } }); }); await pair.guest.evaluate(() => { Object.assign(C.B.profile('jedi'), { cleared: { jakku: 1 }, battalion: { paint: 5, line: 3 } }); });
    await pair.chapter('after-you', 1); await all('C.kit() === ""', 8, 'their old paint, before Jakku'); await pair.chapter('chains', 0); await all('C.kit() === "2,1"', 12, 'the host\'s colours'); return 'the host\'s on both screens';
  },
};
let failed = 0, ran = 0;
for (const k of Object.keys(PLAYS)) if (!ONLY || ONLY.includes(k)){
  const t0 = Date.now(), e0 = errors.length; let say = '', ok = true; ran++;
  try { say = await PLAYS[k](); } catch(e){ ok = false; say = e.message; }
  if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
  if (!ok){ failed++; await pair.part(); } console.log((ok ? 'ok   ' : 'FAIL ') + k.padEnd(8) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
}
await pair.close();
console.log(failed || !ran ? '\nCO-OP BATTALION GROWS SMOKE FAILED: ' + failed + ' of ' + ran : '\nthey are one battalion on both screens'); process.exit(failed || !ran ? 1 : 0);

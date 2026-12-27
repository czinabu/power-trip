// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CHOICES THAT COME BACK, FOR TWO (tools/smoke/returns.mjs is each of them alone): whoever's story it is hosts, another hero is the
// guest, on the BUILT game with the drawing off. What the host chose is on both screens, and the guest counts as much: a child tells
// them its name, they are patched up at the ramp, they can beat the echo, and both read the same words.
// HOST=jedi,mando,trooper runs just those · ONLY=pens,road,… · PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-returns
import { coopPair, need } from '../coop-pair.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, HOSTS = (process.env.HOST || 'jedi,mando,trooper').split(','), errors = [];
const install = () => {
  Object.assign(C, { heard: [], A: () => GAME.returns(), calm(){ const A = GAME.returns(); C.clear(e => A && (A.e === e || (A.men || []).includes(e))); }, mate: (n) => GAME.squad.allies.find(a => a.def && a.def.name === n), said: (re) => C.heard.some(l => re.test(l)) });
  setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); }, 15);
};
let pair = null, hero = '';
const until = (...a) => pair.until(...a), each = (...a) => pair.each(...a);
const all = async (fn, s, what) => { for (const [p, n] of [[pair.host, 'host'], [pair.guest, 'guest']]) await until(p, fn, s, 'on the ' + n + '\'s screen: ' + what); };
const said = (re, s = 40) => all(`C.said(${re})`, s, 'reading ' + re);
const chapter = async (id, i, story, tale = null) => { if (!pair.host || !pair.guest){ await pair.meet(); if (tale) await pair.chapter({ jedi: 'lothal', mando: 'spearhead', trooper: 'mustafar' }[hero]); }   // (Act IV's chapters have the same numbers as the one they meet in)
  await pair.host.evaluate((t) => { GAME.G.storyHero = t; C.heard.length = 0; }, tale); await pair.guest.evaluate(() => { C.heard.length = 0; }); await pair.chapter(id, i, story); };
const there = (way, s = 40) => all(`!!C.A() && C.A().way === '${way}'`, s, way);

const PLAYS = {
  jedi: {
    // a child tells the guest its name, and it is known on both
    async pens(){
      await chapter('lothal', 2, { ledger: 'burned' }); await there('burned'); await each(pair.host, '() => { C.calm(); const o = C.M().o; if (o && o.at) C.put(o.at[0], o.at[1]); }');
      await each(pair.guest, '() => { const L = C.M().s || {}, A = C.A(), all = (L.kids || []).filter(k => k.m.visible && k.d > 1 && k.d < (L.len || 99) - 1), k = all.find(k => A && !A.told.has(L.kids.indexOf(k))) || all[0]; if (k) C.put(k.m.position.x + 1.2, k.m.position.z); }');
      await all('C.A() && C.A().told.size >= 3', 40, 'three of their names'); await all('C.A() && C.A().tags.some(t => t && t.known)', 5, 'a name over a head'); await said(/They only know their numbers/); return await pair.guest.evaluate(() => C.A().told.size) + ' told the guest';
    },
    async vexis(){
      await chapter('gate-jedi', 0, { vexis: 'vael' }, 'gate'); await there('vael'); await each(pair.host, '() => { C.calm(); C.put(4, 12); }'); await all('C.A() && C.A().d > 20', 30, 'him walking in');
      const [h, g] = await Promise.all([pair.host, pair.guest].map(p => p.evaluate(() => C.A().F.g.position.toArray()))); need(Math.hypot(h[0] - g[0], h[2] - g[2]) < 4, 'he is in two places: ' + h + ' / ' + g);
      await all('C.A() && C.A().isDone', 60, 'the stone going quiet'); await said(/I am not yours any more/); await said(/It stopped/);
    },
    // the echo is a ghost on both, and the guest is the one who ends it
    async echo(){
      await chapter('gate-jedi', 0, { vexis: 'ended' }, 'gate'); await there('ended'); await each(pair.host, '() => C.put(6, 14)'); await each(pair.guest, '() => { if (!C.over) C.put(1.5, -21); }'); await until(pair.guest, () => GAME.enemies.some(e => e.ghostly), 30, 'the echo on the guest\'s screen');
      await each(pair.guest, '() => { C.put(1.5, -23); const e = GAME.enemies.find(e => e.ghostly && !e.dead); if (e && !(C.t > performance.now())){ C.t = performance.now() + 120; C.hit(e, 400); } }');
      await until(pair.host, () => C.M().s && C.M().s.cons && C.M().s.cons[1].done, 60, 'the stone going quiet'); await said(/Now it is over/);
    },
  },
  mando: {
    // he lands on both screens, and the guest is the one he patches up
    async road(){
      await chapter('spearhead', 0, { ossik: 'trusted' }); await there('trusted'); await each(pair.host, '() => { C.calm(); C.put(4, 13); }'); await all('C.A() && C.A().st === "down" && !!C.A().F', 60, 'him landing');
      await pair.guest.evaluate(() => { C.tough = false; GAME.player.hp = 20; }); await each(pair.guest, '() => { const f = C.A() && C.A().F; if (f) C.put(f.g.position.x + 1.4, f.g.position.z + 1.4); }'); await until(pair.guest, () => C.A() && C.A().got > 30, 12, 'the guest being patched up'); await pair.guest.evaluate(() => { C.tough = true; });
      await said(/You went back for Nell/);
    },
    async pass(){ await chapter('spearhead', 0, { ossik: 'marked' }); await there('marked'); await each(pair.host, '() => C.put(4, 14)'); await all('C.A() && C.A().k > 0 && !!C.A().m', 60, 'him coming over'); await all('C.A() && C.A().bombs >= 7', 12, 'all seven of them'); await said(/what I owe/); },
    // the chalk is on both screens
    async throne(){ await chapter('exegol', 0, { smiths: 'freed' }); await all('GAME.enemies.some(e => !e.dead && e.thin > 1)', 40, 'the chalk on them'); },
    async yard(){ await chapter('gate-mando', 1, { magistrate: 'judged' }, 'gate'); await there('judged', 60); await each(pair.host, '() => { C.calm(); C.put(0, -26); }'); await all('C.A() && C.A().isDone', 90, 'the mould opening'); await said(/my own measure/); },
    async post(){ await chapter('gate-mando', 1, { magistrate: 'ended' }, 'gate'); await there('ended'); await until(pair.guest, () => GAME.enemies.filter(e => e.callName === 'THE LAST OF THE IRON GUARD').length === 4, 20, 'his four guards on the guest\'s screen'); await said(/That is Iron Guard/); },
  },
  trooper: {
    async guns(){ await chapter('mustafar', 1, { vorn: 'took' }); await each(pair.host, '() => C.put(2, -4)'); await there('took', 60); await all('C.A() && !!C.A().F && C.A().T.length === 2', 5, 'him at his panel'); await all('C.A() && C.A().turn >= 1', 40, 'the guns turning twice'); await said(/Now it is ours/); },
    async vorn(){ await chapter('mustafar', 1, { vorn: 'left' }); await each(pair.host, '() => C.put(2, -4)'); await there('left', 60); await until(pair.guest, () => GAME.enemies.some(e => e.callName === 'VORN, BURNED'), 20, 'him on the guest\'s screen'); await said(/You took the list out of my hand/); },
    async door(){ await chapter('gate-trooper', 0, { marshal: 'home' }, 'gate'); await there('home'); await all('!!C.mate("THE MARSHAL")', 15, 'the Marshal at the door'); await said(/Stack up, brother/); },
    async company(){ await chapter('gate-trooper', 0, { marshal: 'ended' }, 'gate'); await there('ended'); for (const n of ['FLINT', 'CASS']) await all(`!!C.mate('${n}')`, 15, n); await said(/who was talking/); },
  },
};
let failed = 0, ran = 0;
for (const h of HOSTS){
  hero = h; const mine = Object.keys(PLAYS[h]).filter(k => !ONLY || ONLY.includes(k)); if (!mine.length) continue;
  pair = await coopPair({ port: +(process.env.PEER_PORT || 9101), errors, campaign: h, hero: { jedi: 'mando', mando: 'trooper', trooper: 'jedi' }[h], install });
  for (const k of mine){
    const t0 = Date.now(), e0 = errors.length; let say = '', ok = true; ran++;
    try { say = await PLAYS[h][k]() || ''; } catch(e){ ok = false; say = e.message; }
    if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
    if (!ok){ failed++; await pair.part(); } console.log((ok ? 'ok   ' : 'FAIL ') + (h + ' ' + k).padEnd(16) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
  }
  await pair.close();
}
console.log(failed || !ran ? '\nCO-OP RETURNS SMOKE FAILED: ' + failed + ' of ' + ran : '\nevery choice comes back for two');
process.exit(failed || !ran ? 1 : 0);

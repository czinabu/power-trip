// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO COMES FOR WHOM (data/lineups.js LEAN, game/lineups.js): a gunner is sent more guns and a Jedi more blades, in real
// missions, chapters, Survival and the open worlds; never too many duellists on a Jedi at once, nobody before they are met, a named
// duel left as written, a party of both kinds too. Played on the BUILT game, frames stepped by hand.
//   npm run build && npm run smoke:foe-mix        (ONLY=jedi,mando runs just those heroes)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : ['jedi', 'mando', 'trooper'];
const install = () => {
  const { G, enemies } = GAME, T = window.T, { step, need, note } = T, L = GAME.lineups;
  const SHOOT = ['blaster', 'flyer', 'sniper', 'officer', 'grenadier'], DUEL = ['duelist', 'acolyte'];
  const share = (n, K) => { let a = 0, b = 0; for (const t in n){ b += n[t]; if (K.includes(t)) a += n[t]; } return b ? a / b : 0; };
  const tell = (n) => Math.round(share(n, SHOOT) * 100) + '% guns, ' + Math.round(share(n, DUEL) * 100) + '% duellists of ' + Object.values(n).reduce((a, b) => a + b, 0);
  const seen = new WeakSet(), most = { n: 0 };
  // `secs` of a fight in which everybody is beaten a few seconds after they come; who came, by type
  const fight = (secs, n = {}) => { const P = T.P; T.step(secs * 60, (i) => {
    for (const e of enemies) if (!seen.has(e) && !e.champion && !e.named && !e.t.beast){ seen.add(e); n[e.type] = (n[e.type] || 0) + 1; }
    const near = enemies.filter(e => !e.dead && DUEL.includes(e.type) && !e.champion && Math.hypot(e.group.position.x - P().x, e.group.position.z - P().z) < 24).length; most.n = Math.max(most.n, near);
    if (i % 200 === 199) T.clear(e => e.champion); return false; }); return n; };
  const lean = (hero, n, what) => { if (hero === 'jedi') need(share(n, DUEL) >= 0.06, what + ': ' + tell(n)); else need(share(n, SHOOT) >= 0.52 && share(n, SHOOT) > share(n, DUEL), what + ': ' + tell(n)); note(tell(n)); };
  window.CHECKS = {
    missions(hero, list){ const n = {}; most.n = 0;
      for (const [id, objs] of list) for (const i of objs){ T.start(id, i); fight(25, n); }
      lean(hero, n, 'missions'); need(most.n <= 3, most.n + ' duellists on him at once'); if (hero !== 'jedi') need(share(n, SHOOT) < 0.97, 'nobody rushes him any more'); },
    // a story's first run: nobody early
    chapters(hero){ const D = { jedi: ['archive', ['brute', 'sniper', 'bomber', 'flyer', 'phalanx', 'lancer']], mando: ['siege', ['duelist', 'brute', 'flyer', 'lancer', 'phalanx', 'sniper']], trooper: ['archive', ['duelist', 'brute', 'flyer', 'lancer', 'phalanx']] }[hero];
      GAME.setHero(hero); const at = GAME.chapters().findIndex(c => c.id === D[0]); GAME.startChapter(at); T.step(5); G.mode = 'play'; need(L.leanSide() === (hero === 'jedi' ? 'blades' : 'guns'), 'the chapter leans to ' + L.leanSide());
      const n = {}; for (let o = 0; o < 3; o++) for (let k = 0; k < 60; k++) for (const g of [{ grunt: 2, blaster: 1 }, { grunt: 2, lancer: 1 }, { brute: 1, blaster: 2 }]) for (const m of [L.dealGroup(g, { objective: o, nth: 2 }), L.castGroup(g, o)]) for (const t in m) n[t] = (n[t] || 0) + m[t];
      const early = D[1].filter(t => n[t]); need(!early.length, 'met too soon: ' + early); if (hero === 'jedi') need(n.duelist, 'no duellist to meet'); note(Object.keys(n).join(' ')); G.chapter = -1; GAME.startSandbox(); G.mode = 'play'; T.step(20); },
    // a named duel is left as written, and so is a party of both kinds
    asWritten(hero){ G.chapter = -1; const g = { grunt: 2, blaster: 1 }, same = (m) => JSON.stringify(m) === JSON.stringify(g), H = GAME.heroes, all = (f) => { for (let i = 0; i < 40; i++) if (!same(f())) return false; return true; };
      need(!all(() => L.castGroup(g, 0)), 'alone, and no lean'); need(all(() => L.dealGroup(g, { objective: 0, nth: 0, duel: true })), 'a duel\'s own troops were changed');
      const mate = { id: 'x', here: true, hero: hero === 'jedi' ? 'trooper' : 'jedi', pos: T.P(), vel: T.P(), name: 'X' }; H.push(mate); const mixed = all(() => L.castGroup(g, 0)), side = L.leanSide(); H.splice(H.indexOf(mate), 1); need(mixed && side === null, 'a party of both kinds leans to ' + side); need(L.leanList(['officer'])[0] === 'officer', 'somebody in particular was changed'); },
    survival(hero){ GAME.startEndless(); G.mode = 'play'; T.step(30); const n = {}; for (let w = 3; w < 10; w++) for (const t of L.leanList(GAME.genEndlessWave(w), {})) n[t] = (n[t] || 0) + 1; lean(hero, n, 'survival'); need(Object.keys(fight(12)).length, 'nobody came'); GAME.startSandbox(); G.mode = 'play'; T.step(20); },
  };
  window.runCheck = (name, args) => { T.notes.length = 0; try { CHECKS[name](...args); return { ok: true, say: T.notes.join(' · ') }; } catch(e){ return { ok: false, say: e.message + ' (' + T.notes.join(' · ') + ')' }; } };
};
const MISSIONS = { jedi: [['refuge', [0, 1]], ['icefront', [1]], ['graveyard', [0]]], mando: [['refuge', [0, 1]], ['holdfast', [0, 1]], ['graveyard', [0]]], trooper: [['refuge', [0, 1]], ['killhouse', [0]], ['icefront', [1]]] };
const browser = await launchSimBrowser(), errors = []; let bad = 0;
const queue = [...ONLY];
await Promise.all([0, 1].map(async () => { while (queue.length){
  const hero = queue.shift(), page = await steppedPage(browser, hero, errors); await page.evaluate(install);
  for (const [name, ...a] of [['missions', MISSIONS[hero]], ['chapters'], ['asWritten'], ['survival']]){
    const e0 = errors.length, t0 = Date.now(), r = await page.evaluate(([n, a]) => runCheck(n, a), [name, [hero, ...a]]), no = !r.ok || errors.length > e0; if (no) bad++;
    console.log((no ? 'FAIL ' : 'ok   ') + hero.padEnd(8) + name.padEnd(10) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (errors.length > e0) console.log('     ' + errors.slice(e0, e0 + 2).join('\n     ').slice(0, 900)); }
  await page.close(); } }));
await browser.close();
console.log(bad ? '\nFOE MIX SMOKE FAILED: ' + bad : '\nwho comes for whom: all checks pass'); process.exit(bad ? 1 : 0);

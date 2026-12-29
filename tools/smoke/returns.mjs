// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CHOICES THAT COME BACK (data/returns.js, game/returns.js): each of them, both ways, in the chapter it comes back in, played on the
// BUILT game with the frames stepped by hand and the drawing off (tools/stepped-page.mjs). Somebody or something is there because of
// what was chosen, it does what it is there for, it says so, and it leaves nothing behind when the objective is skipped under it.
// ONLY=pens-saved,road-marked,… runs just those. Two players: tools/smoke/coop-returns.mjs.
//   npm run build && npm run smoke:returns

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  // the game's own timers on the stepped clock too
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; };
  window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  const { G, enemies } = GAME, T = window.T, { P, M, live, step, until, put, hit, need } = T, A = () => GAME.returns(), q = (x) => document.querySelector(x), s = () => M().s, heard = [];
  const page = () => { for (const p of ['#chapcard.open [data-go]', '#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#armory.open [data-go]', '#meditate.open .go', '.mx.pre [data-go]', '.howto-panel.mx [data-go]']){ const b = q(p); if (b){ b.click(); return true; } } return false; };
  const tick = (each) => () => { const e = q('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); if (each) each(); };
  const said = (...res) => { for (const re of res) need(until(() => heard.some(l => re.test(l)), 60 * 30, tick()), 'never said: ' + re + ' · heard: ' + heard.slice(-6).join(' / ')); };
  const unsaid = (re) => need(!heard.some(l => re.test(l)), 'said, and it should not be: ' + re);
  // a chapter of a story (tale: 'gate' for Act IV), with this chosen, at objective n
  const chapter = (id, n, story, tale = null) => {
    G.mode = 'play'; G.storyHero = tale; G.actTwo = 'lothal'; G.story = { ...story }; heard.length = 0; GAME.startChapter(GAME.chapters().findIndex(c => c.id === id));
    until(() => !page() && !G.cardUp && (M().o || !G.mission), 1500, tick());
    for (let k = 0; k < 20 && G.mission && M().i < n; k++){ const at = M().i; if (M().o) GAME.skipObjective(); until(() => M().i !== at, 200, tick()); step(6); }
    if (G.mission) need(until(() => M().i === n && M().o && s() && Object.keys(s()).length, 900, tick()), id + ' never got to ' + n);
  };
  const comes = (way, sec = 25, each) => { need(until(() => A(), 60 * sec, tick(each)), 'nothing comes of it'); need(A().way === way, 'it came back as ' + A().way); return A(); };
  const inGate = () => { const [x, z] = M().o.at; put(x + 1.5, z + 1.5); };   // (in the zone he is met in, wherever the map puts it)
  const calm = () => { for (const e of live()) if (!(A() && (A().e === e || (A().men || []).includes(e)))) hit(e, 9999, 0); };
  // passed over: nothing of it is left standing (n0: what the scene held before)
  const gone = (what) => { const F = A() && [A().F, A().B].filter(Boolean).map(b => b.g), g = A() && A().g; GAME.skipObjective(); need(until(() => !A(), 60 * 40, tick(calm)), what + ': skipped, and it is still going'); for (const b of F || []) need(!b.parent, what + ': somebody is left standing there'); need(!g || !g.parent, what + ': something is left behind'); };
  const child = (n) => s().kids.filter(k => k.m.visible && k.d > 0 && k.d < s().len)[n], walkWith = () => { calm(); const all = s().kids ? s().kids.filter(k => k.m.visible && k.d > 0 && k.d < s().len - 1) : [], k = all.find((k) => !A().told.has(s().kids.indexOf(k))) || all[0]; if (k) put(k.m.position.x + 1.4, k.m.position.z); };
  const names = (id, n, saved) => {
    chapter(id, n, { ledger: saved ? 'saved' : 'burned' }); const a = comes(saved ? 'saved' : 'burned');
    need(until(() => a.tags.filter(t => t && t.s.visible).length >= 2, 60 * 25, tick(() => { calm(); const k = child(0); if (k) put(k.m.position.x + 6, k.m.position.z); })), 'nothing over their heads');
    const last = (re) => { need(until(() => heard.some(l => re.test(l)) || M().i !== n, 60 * 150, tick(calm)), 'no last word on them'); need(M().i === n, 'the last word on them came after they were gone'); };
    if (saved){ need(a.tags.every(t => !t || t.known), 'a child without a name'); return last(id === 'chains' ? /I read every one of them/ : /Fourteen names/); }
    need(a.tags.some(t => t && !t.known), 'they know their names already'); const n0 = a.told.size;
    need(until(() => a.told.size >= n0 + 3, 60 * 25, tick(walkWith)), 'you walk beside them and they tell you nothing (' + a.told.size + ')'); const t = a.told.size; last(id === 'chains' ? /I did not hear them all|You did not need the book/ : /Not all of them told me|That was all of them/); return t + ' told';
  };
  const road = (each) => { const m = M(), at = m.quarry && m.quarry.g.position; if (s().hold){ if (++road.t % 40 === 0){ const e = live().find(e => e !== s().run && !e.runner); if (e) hit(e, 9999, 0); } } if (at && Math.hypot(at.x - P().x, at.z - P().z) > 8) T.walk(at.x, at.z, 13, 3); if (each) each(); }; road.t = 0;
  const PLAYS = {
    /* ---------- the Jedi: the Ledger ---------- */
    jedi: {
      'pens-saved'(){ names('lothal', 2, true); said(/Every one of them has a name/); gone('the names'); },
      'pens-burned'(){ const r = names('lothal', 2, false); said(/They only know their numbers/); gone('the numbers'); return r; },
      'chains-saved'(){ names('chains', 1, true); },
      'chains-burned'(){ const r = names('chains', 1, false); said(/Numbers again/); return r; },
      'vault-vael'(){
        chapter('gate-jedi', 0, { vexis: 'vael' }, 'gate'); const a = comes('vael'); need(a.F && a.F.g.parent, 'he is not there'); const c = s().cons[1]; need(!c.done, 'his stone is done already');
        need(until(() => c.done, 60 * 60, tick(calm)), 'he never silences it (' + a.d.toFixed(1) + ' of ' + a.len.toFixed(1) + ')'); said(/He is with me/, /I am not yours any more/, /It stopped/); gone('Vexis');
      },
      'vault-ended'(){
        chapter('gate-jedi', 0, { vexis: 'ended' }, 'gate'); const a = comes('ended'); put(1.5, -21); need(until(() => a.e, 60 * 5, tick()), 'no echo on the step'); said(/You killed me on it/);
        const c = s().cons[1]; hit(a.e, 99999, 0); need(until(() => c.done, 200, tick()), 'the echo is gone and the stone is not quiet'); said(/Now it is over/); need(until(() => !A(), 100, tick()), 'it is over and it goes on');
      },
      // nobody here has finished the Jedi's story: nothing of it comes
      'vault-none'(){ chapter('gate-jedi', 0, {}, 'gate'); step(60 * 24, tick()); need(!A(), 'an ending nobody has seen comes back'); unsaid(/He is with me|You killed me/); },
    },
    /* ---------- the Mandalorian: Ossik, the smiths, the Magistrate ---------- */
    mando: {
      'road-trusted'(){
        chapter('spearhead', 0, { ossik: 'trusted' }); const a = comes('trusted'); need(until(() => a.st === 'down', 60 * 40, tick(() => { if (a.st === 'wait') road(); else calm(); })), 'he never lands (' + a.st + ')'); said(/coming down/);
        T.tough = false; GAME.player.hp = 30; const f = a.F.g.position; until(() => a.got > 40, 60 * 8, tick(() => { calm(); put(f.x + 1.5, f.z + 1.5); })); T.tough = true; need(a.got > 40, 'stood at his ramp, and he patches up ' + Math.round(a.got || 0)); said(/You went back for Nell/); need(until(() => !A(), 60 * 25, tick(calm)), 'he never leaves');
      },
      'road-marked'(){ chapter('spearhead', 0, { ossik: 'marked' }); const a = comes('marked'); need(until(() => a.k > 0, 60 * 60, tick(road)), 'he never comes over'); need(until(() => a.bombs >= 7, 60 * 6, tick()), 'he drops ' + a.bombs); need(until(() => a.hurt, 200, tick()), 'they never hit him'); said(/on your list/, /what I owe/); need(until(() => !A(), 60 * 8, tick()), 'he never goes'); },
      'throne-freed'(){ chapter('exegol', 0, { smiths: 'freed' }); const a = comes('freed'); need(until(() => live().some(e => e.thin > 1), 60 * 20, tick()), 'no chalk on any of them'); need(a.way === 'freed', a.way); const e = live().find(e => e.thin > 1 && !e.shieldHp && e.hp > 30), h0 = e.hp; GAME.damageEnemy(e, 8, P().clone().set(0, 0, 1), 0, false, false, { launch: false }); need(e.hp < h0, 'a hit on the chalk does nothing'); return 'a hit of 8 took ' + (h0 - e.hp).toFixed(1); },
      'throne-buried'(){ chapter('exegol', 0, { smiths: 'buried' }); const seen = new Set(), look = () => { for (const e of live()) seen.add(e); }; comes('buried', 25, look); need(until(() => { look(); return seen.size > 3; }, 60 * 20, tick()), 'nobody in the room'); need(![...seen].some(e => e.thin), 'chalk, and nobody to have drawn it'); },   // (everyone who came in, not who is left: the next of the wave wait until these are thinned out)
      'yard-judged'(){
        chapter('gate-mando', 1, { magistrate: 'judged' }, 'gate'); const a = comes('judged'); need(a.F && !(a.F.g.userData.shield && a.F.g.userData.shield.visible), 'he has his shield'); const c = s().cons[2];
        need(until(() => c.done, 60 * 60, tick(calm)), 'he never opens it (' + a.d.toFixed(1) + ' of ' + a.len.toFixed(1) + ')'); said(/The prisoner walks with me/, /my own measure/); gone('the Magistrate');
      },
      'yard-ended'(){ chapter('gate-mando', 1, { magistrate: 'ended' }, 'gate'); const a = comes('ended'), c = s().cons[2]; need(a.men.length === 4, a.men.length + ' of his guard'); for (const e of a.men){ const d = Math.hypot(e.group.position.x - c.x, e.group.position.z - c.z); need(d < 9, 'one of his guard is ' + d.toFixed(1) + ' m from the mould'); } said(/That is Iron Guard/); for (const e of a.men) hit(e, 99999, 0); need(until(() => c.done, 200, tick()), 'they are down and the mould is not open'); said(/the last of his guard/); },
    },
    /* ---------- the ARC trooper: Vorn, the Marshal ---------- */
    trooper: {
      'gate-took'(){ chapter('mustafar', 1, { vorn: 'took' }); const a = comes('took', 40, () => inGate()); need(a.F && a.T.length === 2, 'no Vorn, or no guns'); for (const t of a.T){ const p = t.g.position; need(GAME.solids.some(q => Math.abs(p.x - q.x) < (q.box ? q.hx : q.r) + 0.05 && Math.abs(p.z - q.z) < (q.box ? q.hz : q.r) + 0.05 && Math.abs(q.h - p.y) < 0.3), 'a gun hangs in the air: ' + JSON.stringify(p.toArray())); } need(until(() => a.turn >= 1, 60 * 40, tick(() => inGate())), 'the guns never turn a second time'); said(/give me the gate panel/, /every twelve seconds/, /Now it is ours/); const at = [a.F.g, ...a.T.map(t => t.g)]; GAME.skipObjective(); need(until(() => !a.on, 200, tick()), 'the gate is held and his guns go on'); chapter('mustafar', 0, { vorn: 'took' }); need(!A() && at.every(g => !g.parent), 'he or his guns are still there in the next run'); },
      'gate-left'(){ chapter('mustafar', 1, { vorn: 'left' }); const a = comes('left', 60, () => inGate()); need(a.e && a.e.callName === 'VORN, BURNED', 'he is not there'); said(/You took the list out of my hand/); need(until(() => !A(), 600, tick(() => { if (a.e.state !== 'spawn'){ a.e.dmgRule = null; hit(a.e, 99999, 0); } })), 'he is down and it goes on'); said(/That was Vorn/); },
      'order-home'(){ chapter('gate-trooper', 0, { marshal: 'home' }, 'gate'); comes('home'); const him = () => GAME.squad.allies.find(a => a.def.name === 'THE MARSHAL'); need(him(), 'he is not at the door'); said(/You left the door for me/, /Stack up, brother/); GAME.skipObjective(); need(until(() => M().i === 1, 300, tick()), 'the door never goes'); need(him(), 'he stays behind at the door'); },
      'order-ended'(){ chapter('gate-trooper', 0, { marshal: 'ended' }, 'gate'); comes('ended'); for (const n of ['FLINT', 'CASS']) need(GAME.squad.allies.some(a => a.def.name === n), n + ' is not there'); said(/We were his company/, /who was talking/); },
    },
  };
  window.PARTS = Object.fromEntries(Object.entries(PLAYS).map(([h, p]) => [h, Object.keys(p)]));
  window.play = (hero, k) => { try { T.tough = true; const r = PLAYS[hero][k](); return { ok: true, say: r || '' }; } catch(e){ return { ok: false, say: (e.message || e) + '  ' + JSON.stringify({ i: M().i, o: M().o && M().o.kind, mode: G.mode, at: P().toArray().map(v => Math.round(v)), heard: heard.slice(-4) }) }; } };
};
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
// a page for each hero, two at once and no more
const heroes = ['jedi', 'mando', 'trooper'];
await Promise.all([0, 1].map(async () => {
  while (heroes.length){
    const hero = heroes.shift(), mine = [], page = await steppedPage(browser, hero, mine); await page.setViewportSize({ width: 1280, height: 720 }); await page.evaluate(install);
    for (const k of (await page.evaluate((h) => PARTS[h], hero)).filter(k => !ONLY || ONLY.includes(k))){
      const t0 = Date.now(), e0 = mine.length, r = await page.evaluate(([h, k]) => play(h, k), [hero, k]), wrong = mine.slice(e0), bad = !r.ok || wrong.length > 0; ran++; if (bad) failed++;
      console.log((bad ? 'FAIL ' : 'ok   ') + k.padEnd(15) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (wrong.length) console.log('     ' + [...new Set(wrong)].slice(0, 2).join('\n     ').slice(0, 900));
    }
    errors.push(...mine); await page.close();
  }
}));
await browser.close();
console.log(failed || !ran ? '\nRETURNS SMOKE FAILED: ' + failed + ' of ' + ran : '\nevery choice comes back');
process.exit(failed || !ran ? 1 : 0);

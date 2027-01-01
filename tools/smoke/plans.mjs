// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GROUP PLANS SMOKE TEST: what a group of the Empire's does together (data/plans.js, enemies/plans.js; docs/enemy-ai.md,
// "Group plans"). Played on the BUILT game, frames stepped by hand with the drawing off (tools/stepped-page.mjs): each plan
// is called by whoever it suits, they go where it sends them, beating the foe it hangs on breaks it, a hit on the caller stops
// it before it starts, and nobody attacks who couldn't have without it.
// ONLY=pin,modes runs just those (HERO=mando too).
//   npm run build && npm run smoke:plans

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, enemies, bolts, plans } = GAME, T = window.T, { P, live, step, until, put, hit, need, note } = T, K = plans.PLANS;
  const at = (e) => e.group.position, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), bear = (p, c) => Math.atan2(p.x - c.x, p.z - c.z);
  const now = () => plans.now() || { id: '', st: '' }, open = (e) => e.openUntil > G.gt, running = (e) => e.routT > G.gt;
  const clear = () => { for (let i = 0; i < 6 && live().length; i++){ for (const e of live()){ e.wayLast = true; e.dmgRule = null; e.hpFloor = 0; e.champion = false; hit(e, 9999, 0); } step(6); } for (const b of bolts) b.life = 0; step(150); };
  const bring = (kinds, spots, side = 'empire', opts = { plain: true }) => {
    if (!window.withSquad && GAME.squad) GAME.squad.clearSquad();   // (a trooper's squad drags them all over the floor: only `turns` has it along)
    clear(); put(0, 0); T.tough = true; player.lockTarget = null; G.yaw = 0; G.pitch = 0.05; G.diff = 'knight'; G.waveTotal = 9; G.seenTypes = {}; const out = [];
    GAME.sides.set(side); kinds.forEach((k, i) => { GAME.spawnEnemy(k, P().clone().set(spots[i][0], 0, spots[i][1]), opts); out.push(enemies.at(-1)); }); GAME.sides.set('empire');
    for (const e of out){ e.hp = e.maxHp = Math.max(e.maxHp, 300); } step(40); return out;
  };
  const wait = (fn, s, why, each) => { if (!until(fn, Math.round(s * 60), each)) throw new Error(typeof why === 'function' ? why() : why); };
  const called = (id, s = 22) => { wait(() => now().id === id && now().st === 'on', s, () => id + ' was never called (' + JSON.stringify([now().id, now().st, now().cd, live().map(e => e.type + ' ' + e.state + ' ' + flat(at(e), P()).toFixed(1))]) + ')'); return now(); };
  const PIN = [['blaster', 'blaster', 'grunt', 'grunt'], [[-3, 9], [3, 9], [-2, 6], [2, 6]]];
  const WEDGE = [['brute', 'grunt', 'grunt', 'blaster'], [[0, 9], [-3, 11], [3, 11], [0, 13]]];
  const CORDON = [['acolyte', 'grunt', 'grunt', 'blaster'], [[0, 5], [-6, 9], [6, 9], [0, 12]]];
  const HOLD = [['blaster', 'blaster', 'blaster', 'blaster'], [[-6, 8], [-2, 8], [2, 8], [6, 8]]];
  const again = (n, fn, why) => { for (let i = 0; i < n; i++) if (fn()) return; throw new Error(why); };

  window.CHECKS = {
    /* a hit on the one with his arm up, and nothing comes of it */
    caller(){
      const L = bring(...PIN); wait(() => now().st === 'call', 22, 'nobody called anything'); const e = now().by;
      need(e.state === 'order', 'the caller is not calling: ' + e.state); step(3); need([...document.querySelectorAll('.bark .bk-say')].some(b => b.textContent === 'PIN THEM DOWN!'), 'no shout over his head');
      step(8); hit(e, 12); step(3); need(!now().id, 'hit, and the plan went on'); need(now().cd > 2, 'and another straight after'); need(L.every(o => !o.groupPart), 'somebody still has a part in it'); note('cut off');
      // with an officer there it is his to call
      const M = bring([...PIN[0], 'officer'], [...PIN[1], [0, 14]]); let by = null; again(4, () => { wait(() => now().st === 'call', 25, () => 'nobody called with an officer there: ' + JSON.stringify([now().st, now().cd, now().back, G.orderBusy - G.gt, live().map(e => [e.type, e.state, e.order || '', flat(at(e), P()).toFixed(1), !!e.onAlly].join('/'))])); by = now().by; if (by === M[4]) return true; hit(by, 12); return false; }, 'the officer never called it: ' + (by && by.type)); note('officer calls');
    },
    pin(){
      let L, N, p0, shots, was, wide, blind;
      // (a gunner who can't see you for over a second gives up the plan, as he should: a pillar between you says nothing here, so it is played again)
      again(4, () => {
      L = bring(...PIN); N = called('pin'); need(N.key.length === 2 && N.key.every(e => e.type === 'blaster'), 'not two gunners');
      p0 = N.key.map(e => at(e).clone()); shots = 0; was = N.key.map(e => e.shotAt || 0); wide = 0; blind = 0;
      until(() => now().id !== 'pin', 330, () => { blind = Math.max(0, ...N.key.map(e => e.groupPart && e.groupPart.lost || 0)) || blind; N.key.forEach((e, i) => { if ((e.shotAt || 0) !== was[i]){ was[i] = e.shotAt; shots++; } }); for (const e of L) if (e.type === 'grunt' && flat(at(e), P()) < 5) wide = Math.max(wide, Math.abs(wrap(bear(at(e), P()) - N.S.P?.b))) || wide; });
      return !(now().id !== 'pin' && blind > 1.1); }, 'four times, and a gunner lost sight of you in each');
      need(shots >= 3, 'pinned with ' + shots + ' shots'); need(N.key.every((e, i) => flat(at(e), p0[i]) < 1.6), 'the gunners wandered off'); need(N.key.some(e => e.kneelOne > 0.5) || now().id !== 'pin', 'nobody is on a knee'); need(wide > 1, 'the blades came straight in (' + (wide * 57.3).toFixed(0) + '°)'); note(shots + ' shots, blades at ' + (wide * 57.3).toFixed(0) + '°');
      // one of them dropped: the blades stand open, and then they all give ground
      // (not as both blades are swinging: a blow on its way is finished, and leaves nobody open for this)
      again(4, () => { L = bring(...PIN); N = called('pin'); step(20); return until(() => now().id !== 'pin' || L.some(e => e.type === 'grunt' && e.state !== 'strike'), 40) && now().id === 'pin'; }, 'four times, and both of them were swinging'); hit(N.key[0], 9999, 0); step(3); need(now().id !== 'pin', 'dropped a gunner, and it goes on'); const B = L.filter(e => e.type === 'grunt'); need(B.some(open), 'and no blade stands open: ' + B.map(e => e.state)); 
      const d0 = Math.max(...B.map(e => flat(at(e), P()))); wait(() => now().back <= 0, 6, 'they never came back'); note('broken, and back');
      // one of them called away while he fires (frightened, or gone after the other hero in co-op): it ends, and nothing breaks
      L = bring(...PIN); N = called('pin'); step(10); N.key[0].panicT = G.gt + 2; step(3); need(now().id !== 'pin', 'one of them called away, and it goes on'); note('ends with one called away');
      // his own bolt, sent home
      L = bring(...PIN); N = called('pin'); step(10); hit(N.key[1], N.key[1].maxHp * 0.4, 0); step(3); need(now().id !== 'pin', 'hurt badly, and he holds you there still');
    },
    wedge(){
      let L, N, e, first, behind = 0, n = 0, walks = 0;
      // (two walks, counted together, and one is played again if he hasn't got to you when the walk runs out, PLANS.wedge.walk: from there on the others may strike as well)
      again(6, () => {   // (not one with a blow of his own on its way as it was called: that one is his first, and the rest are free after it)
      again(4, () => { L = bring(...WEDGE); N = called('wedge'); return !['windup', 'strike'].includes(L[0].state); }, 'four times, and he was swinging every time'); e = L[0]; need(N.key[0] === e, 'somebody else leads');
      // from 8 m off and side by side, so that there is a way to walk and somebody to fall in behind
      { const spot = (b, x, z) => [x * Math.cos(b) + z * Math.sin(b), z * Math.cos(b) - x * Math.sin(b)], lane = (b) => [-3, 0, 3].every(x => [3, 5, 7, 8, 9].every(z => GAME.navClearance(...spot(b, x, z)) > 1)), b = Array.from({ length: 24 }, (_, i) => i * Math.PI / 12).find(lane);
        need(b != null, 'no clear way 8 m long in this room'); [[0, 8], [-3, 8], [3, 8]].forEach((q, i) => { const o = L[i], [x, z] = spot(b, ...q); o.group.position.x = x; o.group.position.z = z; }); }
      // (at his shoulder is with him: when he slows down for the blow, one of them is often half a metre past him for a moment)
      const t0 = now().S.P.t; let late = false; first = null; const midway = new Set(L.filter(o => o.state === 'windup' || o.state === 'strike'));   // (a blow already on its way as it was called)
      until(() => first || late, 600, () => { for (const o of midway) if (o.state === 'chase') midway.delete(o); const s = L.find(o => o.state === 'strike' && !o.t.ranged && !midway.has(o)); if (s) first = s; else if (now().S.P && now().S.P.free > 0) late = true; if (now().S.P && now().S.P.t > t0 + 1.5) for (const o of [L[1], L[2]]){ n++; if (flat(at(o), P()) > flat(at(e), P()) - 1) behind++; } });
      return !late && (first !== e || ++walks === 2); }, 'six times, and he never got to you twice in time');
      need(first === e, 'the first blow was the ' + (first ? first.type + ' at ' + (now().S.P ? now().S.P.t.toFixed(1) : '-') + ' s, part ' + (first.groupPart && first.groupPart.role) + ', the leader ' + e.state + ' ' + flat(at(e), P()).toFixed(1) + ' m off' : 'nobody, ' + L.map(o => o.type + ' ' + o.state + ' ' + (o.groupPart && o.groupPart.role) + ' ' + flat(at(o), P()).toFixed(1)).join(', ')) + '\'s'); need(n, "he struck before anybody could be seen walking behind him"); need(behind / n > 0.7, 'they were behind him only ' + (behind / n * 100).toFixed(0) + '% of the way'); note('behind him ' + (behind / n * 100).toFixed(0) + '%');
      // staggered: the ones following stand open
      L = bring(...WEDGE); N = called('wedge'); step(40); { let two; again(3, () => { two = [L[1], L[2]].filter(o => o.state !== 'strike'); if (two.length) return true; step(10); return false; }, 'both of them striking, on and on'); L[0].state = 'stagger'; L[0].st = 1; step(2); need(now().id !== 'wedge', 'staggered, and they follow him still'); need(two.every(open), 'and they are not open: ' + [L[1], L[2]].map(o => o.state)); note('staggered'); }
      const d = [L[1], L[2]].map(o => flat(at(o), P())); step(200); need([L[1], L[2]].some((o, i) => flat(at(o), P()) > d[i] + 1), 'and nobody dropped back');
      // round behind him
      L = bring(...WEDGE); N = called('wedge'); step(60); const p = at(L[0]), y = L[0].group.rotation.y; again(1, () => until(() => now().id !== 'wedge', 40, () => { if (now().id === 'wedge' && now().S.P.t > 0.8) { const q = L[0].group.rotation.y; put(p.x - Math.sin(q) * 2.4, p.z - Math.cos(q) * 2.4); } }), 'got behind him, and nothing came of it'); need([L[1], L[2]].some(open), 'behind him, and they are not open'); note('behind him');
    },
    cordon(){
      let L = bring(...CORDON), N = called('cordon'); need(N.key[0] === L[0], 'the duel is somebody else\'s'); step(260);
      let S = now(); if (S.id === 'cordon'){ const m = S.S.P.m, T3 = L.slice(1).filter(e => e.groupPart); need(T3.length >= 2, 'only ' + T3.length + ' stand round it'); need(T3.every(e => flat(at(e), m) > 6.5), 'they are in the duel ' + S.S.P.t.toFixed(1) + ' s in: ' + T3.map(e => [e.type, e.state, e.groupPart && e.groupPart.role, !!e.wayBusy, e.waySpot && flat(at(e), e.waySpot).toFixed(1), flat(at(e), m).toFixed(1)].join('/')).join(' ')); need(T3.filter(e => e.groupPart && Math.abs(wrap(e.groupPart.a - S.S.P.gap)) < 0.35).length === 0, 'nobody left a gap'); need(!T3.some(e => e.token), 'one of them has a turn'); note('ring at ' + T3.map(e => flat(at(e), m).toFixed(0)) + ' m'); }
      again(3, () => { L = bring(...CORDON); N = called('cordon'); step(60); return now().id === 'cordon'; }, 'three times, and it never stood for a second'); hit(L[0], 9999, 0); step(4); need(now().id !== 'cordon', 'the duellist beaten, and they stand there'); need(L.slice(1).some(running), 'and nobody lost his nerve'); note('nerve gone');
      // out through the gap
      L = bring(...CORDON); N = called('cordon'); step(90); const Q = now().S.P; if (Q){ const g = Q.gap; put(Q.m.x + Math.sin(g) * 10.6, Q.m.z + Math.cos(g) * 10.6); step(3); need(now().id !== 'cordon', 'through the gap, and the ring still stands'); note('through the gap'); }
    },
    hold(){
      let L = bring(...HOLD), N = called('hold'); const d0 = L.map(e => flat(at(e), P())); step(150); const moved = L.filter((e, i) => e.groupPart && e.groupPart.half === 0); need(moved.length === 2, 'half of four is ' + moved.length); need(moved.some(e => flat(at(e), P()) > d0[L.indexOf(e)] + 1.5), 'nobody fell back'); let bad = 0, turns = new Set();
      until(() => now().id !== 'hold', 700, () => { const Q = now().S.P; if (!Q || Q.id !== 'hold') return; turns.add(Q.n); for (const e of L) if (e.groupPart && e.groupPart.half === Q.n % 2 && Q.turn > 0.1 && e.state === 'windup') bad++; });
      need(!bad, 'one on the move took aim'); need(turns.size >= 2 && turns.size <= 3, 'they swapped ' + turns.size + ' times'); note(turns.size - 1 + ' swaps');
      L = bring(...HOLD); N = called('hold'); step(30); const m = L.find(e => e.groupPart && e.groupPart.half === now().S.P.n % 2); put(at(m).x, at(m).z - 2); step(3); need(now().id !== 'hold', 'rushed, and it goes on'); need(open(m), 'and he is not open'); note('rushed');
      L = bring(...HOLD); N = called('hold'); step(12); const q = L.find(e => e.groupPart && e.groupPart.half === now().S.P.n % 2); hit(q, 9999, 0); step(3); need(now().id !== 'hold', 'one brought down on the way, and it goes on'); note('shot on the way');
    },
    /* nobody attacks who couldn't have without it */
    turns(){
      window.withSquad = true; if (G.hero === 'trooper' && GAME.squad.spawnSquad) GAME.squad.spawnSquad(2);
      let most = 0, guns = 0, ids = new Set();
      for (const [kinds, spots] of [[[...PIN[0], 'grunt', 'blaster'], [...PIN[1], [5, 5], [6, 10]]], [[...WEDGE[0], 'grunt', 'blaster'], [...WEDGE[1], [5, 9], [-5, 12]]], [[...CORDON[0], 'grunt'], [...CORDON[1], [4, 12]]]]){
        const L = bring(kinds, spots); step(1500, () => { ids.add(now().id); most = Math.max(most, L.filter(e => !e.dead && !e.onAlly && !e.t.ranged && (e.state === 'windup' || e.state === 'strike')).length); guns = Math.max(guns, L.filter(e => !e.dead && !e.onAlly && e.t.ranged && e.state === 'windup' && !e.volley).length); });
      }
      need(most <= 2, most + ' blades at once'); need(guns <= 3, guns + ' guns at once'); ids.delete(''); need(ids.size >= 2, 'only saw ' + [...ids]); window.withSquad = false; note(most + ' blades, ' + guns + ' guns at once at most');
    },
    /* who never plans: too few, only blades, a side with a way of its own, a named duel */
    never(){
      const quiet = (why, ...a) => { const L = bring(...a); if (a[4]) a[4](L); let bad = null; step(1300, () => { if (now().id) bad = now().id; }); need(!bad, why + ', and they called ' + bad); };
      quiet('two of them', ['blaster', 'grunt'], [[-3, 9], [3, 9]]); quiet('only blades', ['grunt', 'grunt', 'grunt', 'grunt'], [[-3, 9], [3, 9], [-6, 9], [6, 9]]); quiet('the Purge', ...PIN, 'purge');
      const L = bring(['acolyte', ...PIN[0]], [[0, 5], ...PIN[1]]); L[0].champion = true; let bad = null; step(1200, () => { if (now().id) bad = now().id; }); need(!bad, 'a named duel, and they called ' + bad); L[0].champion = false;
    },
    /* how bold they are, and that a third of them gives ground once */
    mood(){
      const N9 = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [(i - 3.5) * 2, 9 + (i % 2) * 2]); let L = bring(['brute', 'grunt', 'grunt', 'blaster', 'blaster', 'grunt', 'grunt', 'grunt'], N9); step(30); if (G.hero !== 'trooper') need(now().push, 'eight against one, and they are shy');   // (his squad evens it)
      L = bring(['grunt', 'grunt', 'blaster'], N9); step(30); need(!now().push, 'three, and they push'); G.hero && (T.tough = false); player.hp = 20; step(2); need(now().push, 'nearly beaten, and they do not press'); G.diff = 'padawan'; player.hp = 20; step(2); need(!now().push, 'a Padawan nearly beaten is pressed'); T.tough = true; G.diff = 'knight';
      L = bring(['grunt', 'grunt', 'grunt', 'grunt', 'blaster', 'blaster'], N9); step(60); for (const e of L.slice(0, 4)) { hit(e, 9999, 0); step(1); } wait(() => now().back > 0, 3, 'a third left, and they fight on');   /* (one with his arm up for a plan is heard out first) */ need(!L.slice(4).some(open), 'they stand open, and nobody beat a key one'); const d = flat(at(L[4]), P()); wait(() => now().back <= 0, 6, 'they never stopped'); need(now().fell, 'it was not counted'); note('fell back');
    },
    /* every mode: the story, survival, the sandbox's own spawns */
    modes(){
      const run = (name, go, secs = 100) => {
        G.mode = 'play'; G.paused = false; T.tough = true; let id = null; go();
        // (one wave in twelve has nobody to plan with, a lone gunner and drones: then the next one)
        for (let k = 0; k < 4 && !id; k++) { if (k) go(); until(() => id, secs * 15, (i) => { const n = now(); if (n.id && n.st === 'on') id = n.id; player.hp = 100; if (G.gt % 1 < 0.02){ const near = live().filter(e => !e.t.beast).sort((a, b) => flat(at(a), P()) - flat(at(b), P()))[0]; if (near && flat(at(near), P()) > 14) T.by(near, 9); } }); }
        need(id, name + ': nobody planned anything in four waves'); note(name + ' ' + id);
      };
      run('survival', () => { GAME.startEndless(); step(30); G.endlessWave = 2; GAME.startEndlessWave(); G.waveTotal = 9; });
    },
  };
};

const list = process.env.ONLY ? process.env.ONLY.split(',') : null, heroes = process.env.HERO ? process.env.HERO.split(',') : ['jedi', 'mando', 'trooper'];
const browser = await launchSimBrowser(); let failed = 0;
for (const hero of heroes){
  const errors = [], page = await steppedPage(browser, hero, errors); await page.evaluate(install);
  const names = (await page.evaluate(() => Object.keys(CHECKS))).filter(n => (!list || list.includes(n)) && (hero === 'jedi' || list || !['never', 'modes'].includes(n)) && !(n === 'cordon' && hero !== 'jedi' && false));
  for (const n of names){
    errors.length = 0; const t = Date.now();
    const r = await page.evaluate((n) => { T.notes.length = 0; try { CHECKS[n](); return { ok: 1, notes: [...T.notes] }; } catch (e){ return { ok: 0, why: e.message, notes: [...T.notes] }; } }, n);
    const bad = !r.ok || errors.length; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + hero + ' ' + n + ' (' + ((Date.now() - t) / 1000).toFixed(0) + ' s): ' + (r.why || '') + (errors.length ? ' ERRORS ' + errors.slice(0, 2).join(' | ').slice(0, 600) : '') + ' ' + r.notes.join(' · '));
  }
  await page.close();
}
await browser.close();
if (failed){ console.error(failed + ' failed'); process.exit(1); }
console.log('group plans: all good');

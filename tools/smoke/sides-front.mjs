// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT EACH SIDE DOES WITH WHO IT HAS (enemies/ways/front.js, data/ways.js `front`, `hang`, `eyes`; docs/enemy-ai.md, "How each
// side fights"): the Purge's shield holds your front, the Choir's brute stands before the singer, the Turned kneel behind their
// shield, the Drill's shield stands before the rank, the Pirates count first, and a Trapper's net waits till you are busy.
// Played on the BUILT game, frames stepped by hand. ONLY=purge,purgeTurns runs just those · HERO=mando.
//   npm run build && npm run smoke:sides-front

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, enemies, bolts, sides } = GAME, T = window.T, { P, live, step, until, put, hit, need, note } = T, W = sides.WAYS;
  const at = (e) => e.group.position, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), bear = (p, c) => Math.atan2(p.x - c.x, p.z - c.z);
  const wm = (L, m) => L.filter(e => !e.dead && e.wm === m), open = (e) => e.openUntil > G.gt;
  const clear = () => { for (let i = 0; i < 6 && live().length; i++){ for (const e of live()){ e.wayLast = true; e.dmgRule = null; e.hpFloor = 0; hit(e, 9999, 0); } step(6); } for (const b of bolts) b.life = 0; step(150); };
  const bring = (side, kinds, spots) => {
    if (GAME.squad) GAME.squad.clearSquad(); clear(); put(0, 0); G.seenTypes = {}; T.tough = true; player.lockTarget = null; G.yaw = 0; G.pitch = 0.05; G.diff = 'knight'; const out = [];
    sides.set(side); kinds.forEach((k, i) => { GAME.spawnEnemy(k, P().clone().set(spots[i][0], 0, spots[i][1])); out.push(enemies.at(-1)); }); sides.set('empire');
    for (const e of out) e.hp = e.maxHp = Math.max(e.maxHp, 300);
    step(40); return out;
  };
  const wait = (fn, s, why) => { if (!until(fn, Math.round(s * 60))) throw new Error(typeof why === 'function' ? why() : why); };
  const say = (L) => L.map(e => e.type + ':' + (e.wm || '-') + '/' + e.state + ' ' + flat(at(e), P()).toFixed(1)).join(' ');
  // is `f` between `c` and the hero? how far off that line, and how far along it from c
  const off = (f, c) => { const a = at(c), h = P(), dx = h.x - a.x, dz = h.z - a.z, l = Math.hypot(dx, dz), x = at(f).x - a.x, z = at(f).z - a.z; return { along: (x * dx + z * dz) / l, side: Math.abs(x * dz - z * dx) / l }; };
  const tries = (n, fn, why) => { for (let i = 0; i < n; i++) if (fn()) return; throw new Error(why); };
  const SPOTS = [[0, 8], [-4, 10], [4, 10], [-6, 12], [6, 12]];

  window.CHECKS = {
    purge(){
      let L = bring('purge', ['phalanx', 'grunt', 'grunt', 'grunt'], SPOTS); const f = L[0];
      const off2 = () => wait(() => f.wm === 'v' && wm(L, 'c').length === 2, 20, () => 'nobody held his front: ' + say(L));
      off2(); const by = flat(at(f), P()); wait(() => !f.fronts, 5, 'he never got there'); need(flat(at(f), P()) < Math.max(4.2, by), 'let go ' + flat(at(f), P()).toFixed(1) + ' m off'); note('in front, from ' + by.toFixed(0) + ' m');
      let last = '-'; tries(5, () => { const two = wm(L, 'c').length === 2 || wm(L, 'p').length === 2 ? 1 : (wait(() => wm(L, 'c').length === 2, 20, 'no pair'), 1); return two && until(() => wm(L, 'p').length === 2, 400) && (() => { const p = wm(L, 'p'), a = p.map(e => Math.abs(wrap(bear(at(e), P()) - bear(at(f), P())))); if (Math.min(...a) < 0.7){ last = a.map(x => (x * 57.3).toFixed(0)).join(' and '); until(() => !wm(L, 'p').length, 400); return false; } note('the pair ' + a.map(x => (x * 57.3).toFixed(0) + '°').join(' and ') + ' from him'); return true; })(); }, 'the pair never came from his two sides: ');
      L = bring('purge', ['phalanx', 'grunt', 'grunt', 'grunt'], [[0, 13], ...SPOTS.slice(1)]); wait(() => L[0].wm === 'v' && wm(L, 'c').length === 2, 20, 'no second hunt'); const two = wm(L, 'c'); L[0].state = 'stagger'; L[0].st = 1.2; step(2);
      need(two.every(e => e.wm === 'n' && open(e)), 'knocked back on the way in, and they go on: ' + say(L)); note('his fall unnerves them');
    },
    choir(){
      const L = bring('choir', ['brute', 'grunt', 'grunt', 'blaster', 'blaster'], [[-5, 9], [-4, 11], [4, 11], [-2, 12], [2, 12]]), b = L[0];
      wait(() => wm(L, 's').length === 1, 20, () => 'nobody sang: ' + say(L)); const s = wm(L, 's')[0]; need(b.fronts, 'the big one does not go before the singer'); let best = 9; until(() => { const o = off(b, s); if (o.along > 0.5) best = Math.min(best, o.side); return best < 0.5 || s.wm !== 's'; }, 360);
      need(best < 0.8, 'he stood ' + best.toFixed(1) + ' m off the line'); note(best.toFixed(1) + ' m off the line');
      wait(() => b.wm === 'h' || s.wm !== 's', 6, 'the light never takes hold of him'); note('held as well');
      // the hero on him: he fights
      if (b.fronts){ const p = at(b); put(p.x + 1.5, p.z - 1.5); step(3); need(!b.fronts && !b.wayBusy, 'you are on him, and he only stands there'); note('fights up close'); }
      hit(s, Math.ceil(s.maxHp * (W.choir.song.breakAt + 0.05)), 0); step(3); need(!L.some(e => e.fronts), 'the song broken, and he stands there still');
    },
    turned(){
      const go = () => bring('turned', ['phalanx', 'blaster', 'blaster', 'grunt', 'grunt'], SPOTS);
      let L = go(), e; const cover = () => { wait(() => wm(L, 'k').length === 1, 20, () => 'nobody covers: ' + say(L)); e = wm(L, 'k')[0]; };
      tries(4, () => { cover(); if (L[0].fronts) return true; wait(() => e.wm !== 'k', 8, 'he covers for ever'); return false; }, 'four times, and never behind the shield');
      const o = off(L[0], e); need(o.along > 0.6 && o.along < 3 && o.side < 1.1, 'the shield is ' + o.along.toFixed(1) + ' m on, ' + o.side.toFixed(1) + ' m to the side'); let shots = 0, last = e.shotAt;
      note('shield ' + o.along.toFixed(1) + ' m before him'); until(() => e.wm !== 'k', 240, () => { if (e.shotAt !== last){ last = e.shotAt; shots++; } }); need(shots >= 4, 'he fired ' + shots); need(!L[0].fronts, 'done, and the shield stands there still'); note(shots + ' shots');
      tries(4, () => { cover(); if (L[0].fronts) return true; wait(() => e.wm !== 'k', 8, 'he covers for ever'); return false; }, 'never again behind the shield'); step(5); hit(e, Math.ceil(e.maxHp * 0.4), 0); step(3); need(e.wm === 'x' && open(L[0]), 'cover broken, and the shield is ' + (L[0].wm || L[0].state)); note('caught open with him');
    },
    drill(){
      const go = () => bring('drill', ['phalanx', 'blaster', 'blaster', 'blaster', 'grunt'], SPOTS); let L = go();
      const rank = () => { wait(() => wm(L, 'a').length >= 2, 24, () => 'no rank: ' + say(L)); return L.filter(e => e.wm === 'a' || e.wm === 'g'); };
      let R = rank(); until(() => false, 40); const f = L[0]; need(f.fronts, 'no shield before the rank'); const mid = R.reduce((m, e) => m + flat(at(e), P()) / R.length, 0); need(flat(at(f), P()) < mid - 0.6, 'he stands in it, not before it'); note((mid - flat(at(f), P())).toFixed(1) + ' m before it');
      f.state = 'stagger'; f.st = 1; step(3); const rest = R.filter(e => !e.dead); need(rest.every(e => e.wm === 'j' && open(e)), 'the shield knocked back, and the count goes on: ' + say(rest)); note('count broken');
      R = rank(); wait(() => !L.some(e => e.wm === 'a' || e.wm === 'g' || e.wm === 'f'), 20, 'the count never ends'); step(3); need(!L.some(e => e.fronts), 'rifles down, and he stands there still');
      // one of them on fire on his way to his place: he is out of it, and nothing stops (the picture stood still for a frame twice a second)
      L = go(); wait(() => wm(L, 'f').length >= 3, 24, () => 'no second rank: ' + say(L)); wm(L, 'f')[0].panicT = G.gt + 2.5; step(120); note('one on fire');
    },
    pirate(){
      let L = bring('pirate', ['grunt', 'grunt', 'blaster'], SPOTS.slice(1)); let robbed = false; const j = () => wm(L, 'h')[0];
      wait(() => { if (wm(L, 't').length) robbed = true; return j(); }, 24, () => 'three of them, and nobody hangs back: ' + say(L)); need(!robbed, 'three of them, and they went for the pack'); need(open(j()), 'he jeers, and he is not open'); const far = flat(at(j()), P()); need(far > 6, 'he jeers from ' + far.toFixed(1) + ' m'); note('jeers from ' + far.toFixed(0) + ' m');
      const e = j(), p = at(e); put(p.x, p.z - 2.4); step(3); need(e.wm === 'j' && open(e), 'you are on him, and he jeers on (' + e.wm + ')'); note('caught at it');
      put(0, 0); wait(() => !L.some(x => x.wm), 6, 'they never went back to it: ' + say(L));
      L = bring('pirate', ['grunt', 'grunt', 'grunt', 'blaster', 'blaster', 'officer'], [...SPOTS, [0, 13]]); wait(() => wm(L, 't').length, 24, () => 'six of them, and nobody goes for the pack: ' + say(L)); note('six rush');
      // one who is backing off is set alight: he forgets about it (the picture stood still until he should have been there)
      L = bring('pirate', ['grunt', 'grunt', 'blaster'], SPOTS.slice(1)); wait(() => wm(L, 'b').length, 24, () => 'nobody backs off: ' + say(L)); const lit = wm(L, 'b')[0]; lit.panicT = G.gt + 2.5; step(2); need(lit.wm !== 'b', 'on fire, and he still means to hang back'); step(120); note('one on fire');
    },
    trapper(){
      let L = bring('trapper', ['grunt', 'grunt', 'grunt', 'blaster'], SPOTS.slice(1)), busy = 0, n = 0, side = 0;
      for (let i = 0; i < 6; i++){
        for (const e of L) e.hp = e.maxHp; wait(() => wm(L, 'w').length, 24, () => 'nobody swung a net: ' + say(L)); const th = wm(L, 'w')[0], by = enemies.filter(o => o !== th && !o.dead && flat(at(o), P()) < W.trapper.eyes.near && (o.token || o.state === 'windup' || o.state === 'strike' || o.master)); n++;
        if (by.length){ busy++; side += Math.abs(wrap(bear(at(th), P()) - bear(at(by[0]), P()))); } wait(() => !wm(L, 'w').length && !wm(L, 'f').length, 6, 'the net never came down');
      }
      need(busy >= 4, 'only ' + busy + ' of ' + n + ' nets came while somebody had him busy'); note(busy + ' of ' + n + ' while busy, ' + (side / busy * 57.3).toFixed(0) + '° round from him');
      L = bring('trapper', ['blaster'], [[0, 9]]); wait(() => wm(L, 'w').length, 20, 'alone, he never throws'); note('alone as well');
    },
  };
  // never more at once than the turns there are, and nobody is left standing in front of nothing
  for (const side of ['purge', 'choir', 'turned', 'drill', 'pirate', 'trapper']) CHECKS[side + 'Turns'] = () => {
    const L = bring(side, ['brute', 'phalanx', 'grunt', 'grunt', 'grunt', 'blaster', 'blaster'], [...SPOTS, [-2, 14], [2, 14]]); let most = 0, held = new Map(), long = 0, seen = 0;
    step(60 * 25, () => {
      let n = 0; for (const e of L){ if (e.hp < e.maxHp) e.hp = e.maxHp; if (e.dead) continue; if (!e.t.ranged && e.token) n++; if (e.fronts){ seen++; held.set(e, (held.get(e) || 0) + 1); long = Math.max(long, held.get(e)); } else held.set(e, 0); }
      most = Math.max(most, n);
    });
    need(most <= 2, most + ' blades at once'); need(long < 60 * 17, 'one stood in front for ' + (long / 60).toFixed(0) + ' s'); note(most + ' at once' + (seen ? ', in front ' + (seen / 60).toFixed(0) + ' s' : ''));
  };
};

const list = process.env.ONLY ? process.env.ONLY.split(',') : null, HERO = process.env.HERO || 'jedi';
const browser = await launchSimBrowser(), ALL = ['purge', 'choir', 'turned', 'drill', 'pirate', 'trapper'], jobs = [...ALL, ...ALL.map(s => s + 'Turns')].filter(n => !list || list.includes(n)); let failed = 0, ran = 0;
await Promise.all([0, 1].map(async () => {
  if (!jobs.length) return;
  const errors = [], page = await steppedPage(browser, HERO, errors); await page.evaluate(install);
  while (jobs.length){
    const n = jobs.shift(), t = Date.now(); errors.length = 0;
    const r = await page.evaluate((n) => { T.notes.length = 0; try { CHECKS[n](); return { ok: 1, notes: [...T.notes] }; } catch (e){ return { ok: 0, why: e.message, notes: [...T.notes] }; } }, n);
    const bad = !r.ok || errors.length; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + HERO + ' ' + n + ' (' + ((Date.now() - t) / 1000).toFixed(0) + ' s): ' + (r.why || '') + ' ' + r.notes.join(' · ') + (errors.length ? '\n     ' + [...new Set(errors)].slice(0, 2).join('\n     ').slice(0, 900) : ''));
  }
}));
await browser.close();
console.log('SIDES FRONT SMOKE: ' + (failed || !ran ? 'FAILED' : 'ok'));
process.exit(failed || !ran ? 1 : 0);

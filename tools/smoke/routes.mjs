// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HERO ROUTES SMOKE TEST: the Mandalorian's high line, the Jedi's Force path and the ARC trooper's squad positions
// (data/routes.js, world/routes.js, game/routes/, allies/stations.js; docs/level-design.md, "A route for each hero").
// Played on the BUILT game, frames stepped by hand with the drawing off (tools/stepped-page.mjs): every mission's map has
// its routes where they can be used, each hero's own does what it's for and nothing on it is a safe seat, the lesson on it
// can be passed, and it's there in every mode that builds a map.
// HERO=mando,maps runs just those parts · ONLY=ride,roost just those checks.
//   npm run build && npm run smoke:routes

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

/* ---------- in the page: each check throws what went wrong ---------- */
const install = () => {
  const { G, player, enemies, shared, routes, squad, solids } = GAME, T = window.T, { P, live, step, until, put, need, note, clear } = T;
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), R = () => shared.routes, offer = () => GAME.routesInfo().offer;
  const hold = (k) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true, cancelable: true }));
  const free = (k) => document.body.dispatchEvent(new KeyboardEvent('keyup', { key: k, code: 'Key' + k.toUpperCase(), bubbles: true }));
  const tap = (k) => { hold(k); free(k); };
  const face = (x, z, pitch = 0.1) => { G.yaw = Math.atan2(x - P().x, z - P().z); G.pitch = pitch; };
  // the crosshair onto a point, a correction a frame (the lens sits off his shoulder), no further up or down than the mouse can go
  const aim = (q, up = 1.2) => { const c = GAME.camera.position, d = GAME.camera.getWorldDirection(c.clone()), w = [q.x - c.x, (q.y || 0) + up - c.y, q.z - c.z], a = Math.atan2(w[0], w[2]) - Math.atan2(d.x, d.z); G.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * 0.6; G.pitch = Math.max(-0.62, Math.min(1.2, G.pitch + (Math.asin(d.y) - Math.asin(w[1] / Math.hypot(...w))) * 0.6)); };
  const click = () => { T.down(); T.up(); };
  const on = (id) => until(() => { const m = GAME.missionState(); return m.on && m.def && m.def.id === id && G.mode === 'play' && !G.cutscene; }, 1500);
  // a mission, up and running, with nobody on it but whoever the check brings
  const play = (id) => { GAME.startMission(id); T.tough = true; need(on(id) && R(), id + ' never started, or has no routes'); step(20); hush(); quiet(); };
  // the mission sends nobody of its own: a patrol walking in on a long check stood next to the hero, and F was rightly not offered
  const hush = () => { const m = GAME.missionState(); need(until(() => m.o && m.s && Object.keys(m.s).length, 900), 'its first objective never began'); const s = m.s; if (s.pace) Object.defineProperty(s.pace, 'mood', { get: () => 'peak', set(){} }), s.pace.hold = Infinity; };
  const quiet = () => { for (const k of ['w', 'a', 's', 'd', ' ']) free(k); player.ride = null; clear(); G.spawnQueue.length = 0; step(4); };
  const bring = (kinds, at, hp = 5000, still = false) => { const out = kinds.map((k, i) => { const p = P().clone(); p.set(at[i][0], 0, at[i][1]); GAME.spawnEnemy(k, p); return enemies.at(-1); }); out.forEach((e, i) => { if (still){ e.dummy = true; e.home = { x: at[i][0], z: at[i][1] }; } }); step(50); for (const e of out){ e.hp = e.maxHp = hp; if (e.state === 'spawn') e.state = 'chase'; } return out; };
  const HOME = 'refuge';

  /* ---------- where they are ---------- */
  const NONE = ['pursuit'];   // (the long chase is a route already)
  const check = (d) => {
    const plan = routes.routePlan(d), why = [];
    GAME.sandboxClear(); GAME.buildArena({ ...d.level, plan });
    const r = R();
    if (plan.none || NONE.includes(d.level.layout)) return r ? ['it has routes, and shouldn\'t'] : why;
    if (!r) return ['no routes'];
    if (r.masts.length < 2 || !r.cables.length) why.push(r.masts.length + ' masts and ' + r.cables.length + ' cables');
    if (!r.paths.length) why.push('no Force path');
    if (r.posts.length < 3) why.push(r.posts.length + ' squad positions');
    const h = shared.arenaHalf, hz = shared.arenaHalfZ, inside = (x, z) => Math.abs(x) < h && Math.abs(z) < hz;
    const solidAt = (x, z, r0, y0, y1) => solids.some(c => !c.route && !c.mound && (c.y0 || 0) < y1 && c.h > y0 && Math.abs(x - c.x) < r0 + (c.box ? c.hx : c.r * 0.8) && Math.abs(z - c.z) < r0 + (c.box ? c.hz : c.r * 0.8));
    for (const m of r.masts){ if (!inside(m.x, m.z)) why.push('a mast outside the map'); if (!r.cables.some(c => c.a === m || c.b === m)) why.push('a mast with no cable'); if (solidAt(m.x, m.z, 1.2, 0, m.h + 2)) why.push('a mast inside something'); }
    for (const p of r.paths) for (const [x, z] of p.stones) if (!inside(x, z)) why.push('a stone outside the map');
    for (const p of r.posts){ if (!inside(p.x, p.z)) why.push('a position outside the map'); if (p.kind !== 'high' && solidAt(p.x, p.z, 0.3, 0, 1.7)) why.push('a position inside something'); }
    // the way in is clear of them
    const s = plan.start; if (s && !shared.spreadAt) for (const m of r.masts) if (flat(m, { x: s[0], z: s[1] }) < 2.4) why.push('a mast on the spawn');
    return [...new Set(why)];
  };
  const ride = (m) => { const c = R().cables.find(c => c.a === m || c.b === m); return { c, to: c.a === m ? c.b : c.a }; };
  const onto = (m, to) => { player.ride = null; put(m.x, m.z, m.h); step(20); for (let i = 0; i < 6; i++){ face(to.x, to.z); step(1); } };

  window.CHECKS = {
    maps: Object.fromEntries(['missions', 'arenas'].map(k => [k, () => {
      const list = k === 'missions' ? Object.values(GAME.MISSIONS).filter(d => d.level && d.level.layout) : Object.entries(GAME.mapLevels()).map(([id, level]) => ({ id, level, objectives: [{ kind: 'hold' }] }));
      const bad = []; let n = 0;
      for (const d of list){ if (!routes.hasRoutes(d.level)) continue; const w = check(k === 'missions' ? d : { ...d, objectives: [{ kind: 'clear' }] }); n++; if (w.length) bad.push(d.id + ': ' + w.join(', ')); }
      need(n > 20, 'only ' + n + ' maps'); need(!bad.length, bad.join(' · ')); note(n + ' maps');
    }])),

    mando: {
      // up a mast, along the cable, a hit on the way, and on to the next one with W held
      ride(){
        play(HOME); const m = R().masts[0], { c, to } = ride(m);
        G.unlocked = { ...G.unlocked }; const tier = player.up.jetTier; player.up.jetTier = 0;   // (Act I: no jetpack yet)
        put(m.x + 1.8, m.z + 0.6); step(5); need(offer() === 'WINCH UP', 'at a mast\'s foot F offers ' + offer());
        tap('f'); need(player.ride && player.ride.kind === 'winch', 'F did not winch him up'); need(until(() => !player.ride, 200), 'the winch never let go'); step(6);
        need(Math.abs(P().y - m.h) < 0.1 && player.grounded, 'he is at ' + P().y.toFixed(1) + ', the deck at ' + m.h); need(player.highT > G.gt, 'the deck is not high ground'); player.up.jetTier = tier;
        for (let i = 0; i < 6; i++){ face(to.x, to.z); step(1); } need(offer() === 'RIDE THE LINE', 'on the deck F offers ' + offer());
        // (off to one side: nobody can look straight down from a cable)
        const hang = [(m.x + to.x) / 2 - (to.z - m.z) / c.len * 9, (m.z + to.z) / 2 + (to.x - m.x) / c.len * 9], [e] = bring(['grunt'], [hang], 5000, true); const fuel = player.jet = 30, hp = e.hp; let shots = 0, fast = 0;
        face(to.x, to.z); step(1); tap('f'); need(player.ride && player.ride.kind === 'line', 'F did not take hold of the cable');
        for (let i = 0; i < 400 && player.ride; i++){ fast = Math.max(fast, player.ride.v); aim(e.group.position); if (i % 9 === 5){ click(); shots++; } step(1); }
        need(!player.ride && flat(P(), to) < 1.5 && Math.abs(P().y - to.h) < 0.2, 'the ride ended ' + flat(P(), to).toFixed(1) + ' m from the far mast, at ' + P().y.toFixed(1));
        need(fast > 12, 'it only reached ' + fast.toFixed(0) + ' m/s'); need(player.jet > fuel + 5, 'the ride paid no fuel back'); step(40); need(e.hp < hp, shots + ' shots off the line, and none of them hit'); note(c.len.toFixed(0) + ' m at up to ' + fast.toFixed(0) + ' m/s');
        // held on: past the next mast without stopping
        const on = R().cables.flatMap(k => [[k.a, k.b, k], [k.b, k.a, k]]).map(([a, b, k]) => { const n = R().cables.find(j => j !== k && (j.a === b || j.b === b)), z = n && (n.a === b ? n.b : n.a); return z && ((b.x - a.x) * (z.x - b.x) + (b.z - a.z) * (z.z - b.z)) / k.len / n.len > 0 ? [a, b] : null; }).find(Boolean); need(on, 'no cable here leads on to another');
        quiet(); onto(...on); hold('w'); tap('f'); const seen = new Set(); let slow = 99;
        for (let i = 0; i < 500 && player.ride; i++){ seen.add(player.ride.to.i); if (i > 40 && seen.size < 2) slow = Math.min(slow, player.ride.v); step(1); } free('w');
        need(seen.size > 1, 'W held, and he stopped at the first mast'); need(slow > 9, 'he slowed to ' + slow.toFixed(0) + ' m/s at the mast');
      },
      // letting go over a fight: they're caught looking the wrong way, once. A slam from there burns no fuel
      drop(){
        play(HOME); const m = R().masts[0], { c, to } = ride(m), mid = [(m.x + to.x) / 2, (m.z + to.z) / 2], L = bring(['grunt', 'blaster', 'blaster'], [[mid[0] + 3, mid[1] + 3], [mid[0] - 3, mid[1] + 4], [mid[0] + 4, mid[1] - 3]]);
        const drop = () => { onto(m, to); tap('f'); until(() => player.ride && player.ride.s > c.len * 0.45, 200); tap(' '); need(!player.ride, 'SPACE did not let go'); need(until(() => player.grounded, 200), 'he never came down'); step(4); };
        drop(); need(L.every(e => e.dead || e.state === 'stagger' || e.state === 'knockdown'), 'he dropped in on them, and they are ' + L.map(e => e.state).join(', '));
        until(() => L.every(e => e.state !== 'stagger' && e.state !== 'knockdown'), 400); drop(); need(!L.some(e => e.state === 'stagger'), 'and again a moment later');
        quiet(); G.unlocked = { ...G.unlocked, slam: true }; onto(m, to); player.cds.slam = 0; player.jet = 15; tap('f'); until(() => player.ride && player.ride.s > c.len * 0.4, 200); const was = player.jet; tap('x'); step(2); need(player.slamming && !player.ride, 'the slam does not go off the line'); need(player.jet >= was - 0.5, 'it burned fuel');
        need(until(() => player.grounded && !player.slamming, 200), 'the slam never landed');
      },
      // off a deck at a run along the cable, and a cable caught in the air
      take(){
        play(HOME); const m = R().masts[0], { c, to } = ride(m); onto(m, to); hold('w'); need(until(() => player.ride, 90, () => face(to.x, to.z)), 'he ran off the deck along the cable and did not take hold of it'); free('w'); quiet();
        put((m.x + to.x) / 2 + 0.6, (m.z + to.z) / 2); step(3); P().y = m.h; player.vy = 0; player.grounded = false; step(1); need(offer() === 'CATCH THE LINE', 'in the air by the cable F offers ' + offer()); tap('f'); need(player.ride && player.ride.kind === 'line', 'he did not catch it'); quiet(); need(c.len > 9, 'a cable of ' + c.len);
      },
      // nobody sits up there for free
      roost(){
        play(HOME); const m = R().masts[0], { to } = ride(m); onto(m, to); T.tough = false; player.hp = 900;
        const L = bring(['blaster', 'blaster', 'grunt'], [[m.x + 9, m.z], [m.x, m.z + 11], [m.x - 8, m.z - 3]]); let thrown = 0; const seen = new Set();
        for (let i = 0; i < 900; i++){ step(1); player.hp = Math.max(player.hp, 60); for (const g of GAME.tactics.grenades) if (!seen.has(g)){ seen.add(g); thrown++; } if (thrown > 0 && i > 700) break; }
        T.tough = true; need(thrown > 0, 'fifteen seconds sat on one deck, and nothing came up'); need(L.some(e => !e.dead), 'they were all gone'); note(thrown + ' thrown up');
      },
    },

    jedi: {
      // torn up out of the floor, whoever is on it thrown, run to the end, each stone down on whoever's under it
      path(){
        play(HOME); const p = [...R().paths].sort((a, b) => b.stones.length - a.stones.length)[0], st = p.stones, n = st.length, d = [st[1][0] - st[0][0], st[1][1] - st[0][1]], l = Math.hypot(...d);
        put(st[0][0] - d[0] / l * 1.5, st[0][1] - d[1] / l * 1.5); face(...st[1]); step(4); need(offer() === 'RAISE THE PATH', 'by an end stone F offers ' + offer());
        const [on, by] = bring(['grunt', 'grunt'], [st[2], [st[1][0] - d[1] / l * 2.05, st[1][1] + d[0] / l * 2.05]], 5000, true); put(st[0][0] - d[0] / l * 1.5, st[0][1] - d[1] / l * 1.5); step(2);
        player.force = 100; const before = solids.length; tap('f'); need(player.ride && player.ride.kind === 'leap', 'F did not raise it'); need(player.force < 95, 'it cost no Force'); hold('w'); const hp = [on.hp, by.hp]; let far = 0, top = 0, up = 0, thrown = false;
        for (let i = 0; i < 420; i++){ const k = player.ride && player.ride.n ? player.ride.n.k : far; far = Math.max(far, k); const q = st[Math.min(n - 1, k + 1)]; if (Math.hypot(q[0] - P().x, q[1] - P().z) > 0.5) face(...q); step(1); top = Math.max(top, P().y); up = Math.max(up, solids.length - before); if (on.group.position.y > 0.6 || on.state === 'knockdown') thrown = true; if (far === n - 1 && !player.ride && player.grounded) break; }
        free('w'); need(far === n - 1, 'he got to stone ' + (far + 1) + ' of ' + n); need(top > 3, 'it only took him ' + top.toFixed(1) + ' m up'); need(up >= n - 3, 'only ' + up + ' stones could be stood on'); need(on.hp < hp[0] && thrown, 'whoever stood on it was not thrown');
        need(until(() => by.hp < hp[1], 500), 'the stones came down, and whoever was under one is not hurt'); need(until(() => solids.length === before, 900), 'stones left standing: ' + (solids.length - before)); note(n + ' stones, up to ' + top.toFixed(1) + ' m');
        put(st[0][0], st[0][1]); step(4); need(!offer(), 'raised again at once'); need(until(() => !!offer(), 600), 'it can never be raised again');
        // with somebody on top of him F stays his own
        const [e] = bring(['grunt'], [[st[0][0] + 1.6, st[0][1] + 1.2]]); step(2); need(flat(e.group.position, P()) > 3.2 || !offer(), 'a foe on top of him, and F still offers the path');
      },
      // run to its end and down among them: they're caught looking the wrong way, the once
      land(){
        play(HOME); const p = [...R().paths].sort((a, b) => b.stones.length - a.stones.length)[0], st = p.stones, n = st.length, z = st[n - 1], d = [z[0] - st[n - 2][0], z[1] - st[n - 2][1]], l = Math.hypot(...d); routes.reset();
        let at = 0; const run = () => { put(...st[0]); face(...st[1]); player.force = 100; need(until(() => offer(), 700), 'it is not offered'); tap('f'); hold('w'); at = 0; };
        run(); const L = bring(['blaster', 'blaster', 'grunt'], [[3, 5], [-3, 5], [0, 7]].map(([u, v]) => [z[0] + (d[0] * v - d[1] * u) / l, z[1] + (d[1] * v + d[0] * u) / l])); let caught = 0;
        need(until(() => at === n - 1 && !player.ride && player.grounded && P().y < 1.2, 500, () => { if (player.ride && player.ride.n) at = player.ride.n.k; const q = at < n - 1 ? st[at + 1] : [z[0] + d[0], z[1] + d[1]]; if (Math.hypot(q[0] - P().x, q[1] - P().z) > 0.6) face(...q); }), 'he never came down off its end'); step(1); free('w');
        for (const e of L) if (e.state === 'stagger' && e.st > 1.2) caught++; need(caught, 'he came down among them, and nobody was caught out (' + L.map(e => e.state + ' ' + flat(e.group.position, P()).toFixed(1) + ' m').join(', ') + ')'); note(caught + ' caught out');
      },
      // every way off it: the jump, the cut in the air, off the side
      off(){
        play(HOME); const p = [...R().paths].sort((a, b) => b.stones.length - a.stones.length)[0], st = p.stones, n = st.length, d = [st[1][0] - st[0][0], st[1][1] - st[0][1]], l = Math.hypot(...d);
        const start = () => { quiet(); routes.reset(); step(2); put(st[0][0] - d[0] / l * 1.4, st[0][1] - d[1] / l * 1.4); face(...st[1]); player.hang = player.mantle = null; player.force = player.stam = 100; for (const k in player.cds) player.cds[k] = 0; need(until(() => offer(), 200), 'it is not offered again'); tap('f'); hold('w'); };
        const toStone = (k, u) => { let at = 0; return until(() => player.ride && player.ride.n && player.ride.n.k === k && player.ride.u >= u, 300, () => { if (player.ride && player.ride.n) at = player.ride.n.k; const q = st[Math.min(n - 1, at + 1)]; if (Math.hypot(q[0] - P().x, q[1] - P().z) > 1) face(...q); }); };
        start(); need(toStone(2, 0.4), 'he never got to the third stone'); tap(' '); need(!player.ride && player.vy > 4, 'SPACE does not jump out of a leap (' + player.vy.toFixed(1) + ')'); need(until(() => player.grounded, 200), 'he never came down');
        start(); need(toStone(3, 0.2), 'he never got to the fourth stone (at ' + P().toArray().map(v => v.toFixed(1)) + ', offered ' + offer() + ', ' + JSON.stringify(player.ride && { k: player.ride.kind, n: player.ride.n && player.ride.n.k }) + ')'); const y = G.yaw, at = P().clone(); at.set(P().x + Math.sin(y) * 5 + Math.cos(y) * 2, 0, P().z + Math.cos(y) * 5 - Math.sin(y) * 2); GAME.spawnEnemy('grunt', at); const e = enemies.at(-1); e.state = 'chase'; e.hp = e.maxHp = 400;
        T.down(); step(1); T.up(); need(player.airCut || until(() => player.airCut, 10), 'a cut in the air does not go off a leap'); need(until(() => player.grounded && !player.airCut, 200), 'the cut never landed'); need(e.hp < 400, 'the cut hit nobody'); note('cut took ' + (400 - e.hp).toFixed(0));
        start(); toStone(2, 0.9); free('w'); hold('d'); need(until(() => player.grounded && P().y < 1, 300), 'he cannot get off the side of it'); free('d');
        start(); until(() => !player.ride && P().y > 1, 200); free('w'); need(until(() => P().y < 0.4, 500), 'stood still on a stone, and it holds him for ever');
      },
      // a row of them close by a wall: he comes down on the next stone, and never off along the wall instead
      wall(){
        GAME.startSandbox(); G.mode = 'play'; step(20); clear(); GAME.buildArena(GAME.mapLevels().hall); step(2); let n = 0;
        for (const p of R().paths) for (const st of [p.stones, [...p.stones].reverse()]){
          const last = st.length - 1; let at = 0, ran = false; routes.reset(); player.ride = null; player.force = 100; put(...st[0]); face(...st[1]); step(3); need(offer(), 'path ' + p.i + ' is not offered'); tap('f'); hold('w');
          const got = until(() => at === last && !player.ride && player.grounded, 300, () => { if (player.ride && player.ride.n) at = player.ride.n.k; if (player.wallRun) ran = true; const q = st[Math.min(last, at + 1)]; if (Math.hypot(q[0] - P().x, q[1] - P().z) > 0.5) face(...q); });
          free('w'); need(!ran, 'path ' + p.i + ': he ran off along the wall'); need(got, 'path ' + p.i + ': he got to stone ' + (at + 1) + ' of ' + (last + 1)); n++;
        }
        note(n + ' runs');
      },
    },

    trooper: {
      // looked at and tapped: the likeliest man goes, and comes back when he's called
      send(){
        play(HOME); const al = squad.allies, q = R().posts; need(al.length >= 2, 'only ' + al.length + ' with him');
        const s = R().stops[0]; put(s.x, s.z); step(40); const info = () => GAME.routes.posts(), mine = info().figs.filter(f => f.p != null); need(mine.length >= 2, 'only ' + mine.length + ' figures at the first stop');
        let p = null; for (const f of mine){ const t = q[f.p]; if (until(() => info().aimed === f.p, 60, () => aim({ x: t.x, y: t.y || 0, z: t.z }, 0.8))){ p = t; break; } } need(p, 'none of them can be picked by looking at it');
        step(2); const name = info().man, el = document.getElementById('routep'); need(el && el.classList.contains('on') && el.textContent.includes(name), 'no prompt with his name'); player.cp = 20; tap('h'); const a = al.find(o => o.name === name);
        need(a.ord.kind === 'post' && a.ord.p === p, 'the tap sent ' + name + ' on ' + a.ord.kind); need(until(() => a.on, 1500), name + ' never got there'); step(30); need(squad.orderLabel(a) === routes.POST.kinds[p.kind].name, 'his order reads ' + squad.orderLabel(a)); need(a.kneelOne > 0.9 || p.low, 'he stands there'); need(player.cp > 20, 'no command points for it');
        need(!info().figs.some(f => f.p === p.i && f.show > 0.05), 'the figure is still there with him'); face(P().x * 2 - p.x, P().z * 2 - p.z); step(20); face(P().x * 2 - p.x, P().z * 2 - p.z); step(10); need(info().aimed == null, 'it still means a position behind him'); tap('h'); step(5); need(a.ord.kind === 'follow', 'a tap at nothing does not bring him back'); note(name + ', ' + p.kind);
      },
      // up a mast on his line, down on one knee, over what they hide behind, and nobody with a blade goes after him
      high(){
        play(HOME); const al = squad.allies, a = al[0], p = R().posts.find(q => q.kind === 'high'), s = R().stops[p.stop]; put(s.x, s.z); step(20); need(squad.giveOrder('post', 0, null, p), 'the order was refused'); let line = false;
        need(until(() => a.on, 1500, () => { if (a.line) line = true; }), 'he never got up there'); need(line, 'he went up without a line'); need(Math.abs(a.group.position.y - R().masts[p.mast].h) < 0.05, 'he is at ' + a.group.position.y); step(40); need(a.kneelOne > 0.9, 'he is not down on his knee');
        const d = Math.hypot(s.x - p.x, s.z - p.z), L = bring(['blaster', 'grunt'], [[s.x + (s.x - p.x) / d * 2, s.z + (s.z - p.z) / d * 2], [s.x, s.z]]), hp = L.map(e => e.hp); let melee = 0; for (let i = 0; i < 600; i++){ step(1); if (L[1].allyTgt === a) melee++; } need(L.some((e, i) => e.hp < hp[i] - 5), 'ten seconds up there, and nobody is hurt'); need(!melee, 'the one with a blade went after him');
        // beaten up there: he goes off the edge, and down where he can be got to
        for (let i = 0; i < 12 && a.state !== 'down'; i++) squad.hurtAlly(a, 60, L[0]); need(a.state === 'down', 'he cannot be beaten'); need(until(() => a.group.position.y < 0.05, 200), 'he lies up there at ' + a.group.position.y.toFixed(1));
      },
      // on the floor: his fire pins, and two on one place have whoever is there between them
      floor(){
        play(HOME); const al = squad.allies, s = R().stops[0], [lane, flank] = ['lane', 'flank'].map(k => R().posts.find(p => p.stop === 0 && p.kind === k)); need(lane && flank, 'the first stop has no gun line or no flank'); put((lane.x + s.x) / 2, (lane.z + s.z) / 2); step(20);
        squad.giveOrder('post', 0, null, lane); need(until(() => al[0].on, 1500), 'he never got to the gun line'); const L = bring(['blaster', 'blaster', 'grunt'], [[s.x - 2, s.z], [s.x + 2, s.z - 2], [s.x, s.z + 1]]); let pin = 0, n = 0;
        for (let i = 0; i < 480; i++){ step(1); for (const e of L){ n++; if (e.suppT > G.gt) pin++; } } need(pin / n > 0.1, 'the gun line kept them pinned ' + (pin / n * 100).toFixed(0) + '% of the time'); note('pinned ' + (pin / n * 100).toFixed(0) + '%');
        routes.reset(); squad.giveOrder('post', 1, null, flank); need(until(() => al[1].on, 1500), 'he never got to the flank'); let cross = 0, stun = false; n = 0; for (let i = 0; i < 240; i++){ step(1); for (const e of L){ n++; if (e.crossT > G.gt) cross++; if (e.state === 'stagger') stun = true; } }
        need(cross / n > 0.3, 'two on one place, and nobody is between them (' + (cross / n * 100).toFixed(0) + '%)'); note('crossfire ' + (cross / n * 100).toFixed(0) + '%, ' + (stun ? 'caught' : 'not caught') + ' as it closed');
        // the fight has moved on, and so has he: they come along
        quiet(); const far = R().stops.reduce((b, q) => flat(q, s) > flat(b, s) ? q : b); put(far.x, far.z); need(until(() => al[0].ord.kind === 'follow' && al[1].ord.kind === 'follow', 900), 'he has moved on, and they are still there');
      },
    },

    /* the lesson on it, passed by hand */
    lessons: Object.fromEntries([['jedi', 'path'], ['mando', 'line'], ['trooper', 'posts']].map(([hero, id]) => [hero, () => {
      const card = () => document.querySelector(`#lessonboard [data-lesson="${id}"]`), passed = () => localStorage.getItem('sw_lesson_' + hero + '_' + id) === '1', on = (n) => until(() => GAME.trainingProgress().lesson === n, 200);
      G.hero = hero; GAME.setHero(hero); GAME.sandboxClear(); GAME.startTutorial(); const run = (n, each) => { for (let i = 0; i < n; i++){ G.paused = false; player.hp = Math.max(player.hp, 100); __frame(); if (each && each(i)) return true; } return false; };
      need(run(600, () => document.getElementById('lessonboard').classList.contains('open')), 'the lesson board never opened'); need(card(), 'it is not on the board'); card().click(); run(120); need(GAME.trainingProgress().total > 1, 'it did not start');
      const r = R(); need(hero === 'jedi' ? r.paths.length && !r.masts.length : r.masts.length && !r.paths.length, 'the room has another hero\'s route'); step(90);
      if (hero === 'jedi'){
        const go = () => { const near = [...r.paths].flatMap(p => [p.stones, [...p.stones].reverse()]).sort((a, b) => Math.hypot(a[0][0] - P().x, a[0][1] - P().z) - Math.hypot(b[0][0] - P().x, b[0][1] - P().z))[0]; hold('w'); until(() => offer(), 200, () => face(...near[0])); need(offer(), 'the path was never offered'); tap('f');
          for (let i = 0, at = 0; i < 300; i++){ if (player.ride && player.ride.n) at = player.ride.n.k; const q = near[Math.min(near.length - 1, at + 1)]; if (Math.hypot(q[0] - P().x, q[1] - P().z) > 0.6) face(...q); step(1); if (i > 40 && !player.ride && player.grounded && P().y < 0.6) break; } free('w'); };
        go(); need(on(2), 'run to its end, and the step did not pass'); step(120); go(); step(200);
      } else if (hero === 'mando'){
        const m = [...r.masts].sort((a, b) => flat(a, P()) - flat(b, P()))[0]; hold('w'); until(() => offer(), 300, () => face(m.x, m.z)); free('w'); tap('f'); need(on(2), 'winched up, and the step did not pass'); step(60);
        const go = (each) => { const { c, to } = ride(r.masts.find(q => flat(q, P()) < 1.6)); for (let i = 0; i < 5; i++){ face(to.x, to.z); step(1); } tap('f'); need(player.ride, 'he did not take the line'); for (let i = 0; i < 300 && player.ride; i++){ each(i, c); step(1); } };
        go((i) => { const e = [...live()].sort((a, b) => flat(a.group.position, P()) - flat(b.group.position, P()))[0]; if (e) aim(e.group.position); if (i % 6 === 5) click(); }); step(40); need(on(3), 'a target shot off the line, and the step did not pass'); step(30);
        go((i, c) => { if (player.ride && player.ride.s > c.len * 0.45) tap(' '); }); step(120);
      } else {
        need(squad.allies.length === 3, squad.allies.length + ' came along for it');
        for (const k of [2, 3]){ const f = GAME.routes.posts().figs.filter(q => q.p != null && !q.man); need(f.some(q => { const p = r.posts[q.p]; return until(() => GAME.routes.posts().aimed === q.p, 60, () => aim({ x: p.x, y: p.y || 0, z: p.z }, 0.8)); }), 'no figure can be picked'); step(2); tap('h'); need(until(() => GAME.trainingProgress().lesson === k, 900), 'a man sent, and the step did not pass'); step(20); }
        const s = r.stops[GAME.routes.posts().stop]; for (let i = 0; i < 40; i++){ face(P().x * 2 - s.x, P().z * 2 - s.z); step(1); } tap('h'); step(30);
      }
      need(until(passed, 200), 'the lesson did not pass'); need(run(700, () => document.getElementById('lessonboard').classList.contains('open')), 'the board never came back'); need(!squad.allies.length, 'the squad stayed on after the lesson');
    }])),

    /* every mode that builds a map has them; the ones that shouldn't, don't */
    modes: {
      sandbox(){ G.hero = 'mando'; GAME.setHero('mando'); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(40); need(R() && R().masts.length && R().paths.length && R().posts.length, 'the sandbox hangar has none'); const m = R().masts[0]; put(m.x + 1.7, m.z); step(4); need(offer() === 'WINCH UP', 'nothing at the foot of its mast'); },
      dojo(){ G.hero = 'jedi'; GAME.setHero('jedi'); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; step(40); need(GAME.arena().layout === 'dojo', 'the Jedi\'s sandbox room is ' + GAME.arena().layout); need(!R(), 'the dojo has routes'); step(30); need(!offer(), 'and offers one'); },
      arcade(){ const id = GAME.arcadeId(), d = GAME.missionById(id); need(d, 'no arcade mission'); GAME.startMission(id); need(on(id), 'the arcade\'s ' + id + ' never started'); const none = routes.routePlan(d).none || !routes.hasRoutes(d.level); need(none ? !R() : !!R(), 'the arcade\'s ' + id + (none ? ' has routes and should not' : ' has none')); note(id); },
      chase(){ GAME.startMission('pursuit'); need(on('pursuit'), 'the chase never started'); need(!R(), 'the long chase has routes'); step(30); need(!offer(), 'and offers one'); },
      survival(){
        GAME.startEndless(); G.mode = 'play'; const bad = [];
        for (let r = 0; r < GAME.ENDLESS_ARENAS.length; r++){ if (r){ G.endlessWave = r * 5; GAME.startEndlessWave(); } until(() => false, 90); const q = R(); if (!q || !q.masts.length || !q.paths.length || q.posts.length < 3) bad.push(r + ': ' + (q ? q.masts.length + ' masts, ' + q.paths.length + ' paths, ' + q.posts.length + ' positions' : 'none')); }
        need(!bad.length, 'arena ' + bad.join(' · ')); note(GAME.ENDLESS_ARENAS.length + ' arenas');
      },
    },
  };
};

/* ---------- out here ---------- */
const PARTS = [['mando', 'mando'], ['jedi', 'jedi'], ['trooper', 'trooper'], ['jedi', 'lessons'], ['mando', 'modes'], ['jedi', 'maps']];
const only = (process.env.ONLY || '').split(',').filter(Boolean), parts = (process.env.HERO || '').split(',').filter(Boolean);
const browser = await launchSimBrowser();
let failed = false;
const say = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
async function run([hero, part]){
  const errors = [], page = await steppedPage(browser, hero, errors);
  await page.evaluate(install);
  const names = (await page.evaluate((k) => Object.keys(CHECKS[k]), part)).filter(n => !only.length || only.includes(n));
  for (const name of names){
    const n0 = errors.length;
    const r = await page.evaluate(([part, name]) => { T.notes.length = 0; try { CHECKS[part][name](); return { ok: true, notes: [...T.notes] }; } catch(e){ return { ok: false, why: e.message + (/^\w*Error/.test(String(e)) && e.constructor !== Error ? '\n' + e.stack : ''), notes: [...T.notes] }; } }, [part, name]).catch(e => ({ ok: false, why: e.message.split('\n')[0], notes: [] }));
    const bad = errors.slice(n0);
    say(r.ok && !bad.length, `${part} · ${name}${r.notes.length ? ' (' + r.notes.join('; ') + ')' : ''}${r.ok ? '' : ': ' + r.why}${bad.length ? '\n  ' + bad.slice(0, 3).join('\n  ') : ''}`);
  }
  await page.close();
}
// two pages at a time
const jobs = PARTS.filter(([, p]) => !parts.length || parts.includes(p));
await Promise.all([0, 1].map(async () => { while (jobs.length) await run(jobs.shift()); }));
await browser.close();
process.exit(failed ? 1 : 0);

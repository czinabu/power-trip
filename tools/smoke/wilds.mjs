// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BEASTS (data/beasts.js, data/wilds.js; docs/level-design.md, "Creatures as a third side"), on the BUILT game, frames
// stepped by hand with the drawing off (tools/stepped-page.mjs): each fights both sides, every answer to it works, the troops
// turn on it, and none of it is ever in the way: no wave, mission or battle waits for one, and they clear off before a duel.
// Then where they turn up, and every hero's whole keyboard on each of them. ONLY=hounds,modes runs just those.
//   npm run build && npm run smoke:wilds

import { readFileSync } from 'fs';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, enemies, solids, bolts, beasts } = GAME, T = window.T, { P, live, step, until, put, need, note } = T;
  const V = (x, z) => P().clone().set(x, 0, z), at = (e) => e.group.position, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const wipe = () => { for (const e of [...enemies]) if (e.t.beast){ e.hp = 0; } GAME.sandboxClear(); for (const b of bolts) b.life = 0; step(2); };
  let packs = 500;
  const room = (map = 'room') => { if (!G.sandbox || GAME.shared.placeLayout !== (map === 'room' ? 'dojo' : map) && map !== 'room'){ GAME.setSandboxMap(map); GAME.startSandbox(); G.mode = 'play'; step(20); } wipe(); T.tough = true; G.seenTypes = {}; player.lockTarget = null; put(0, 0); G.yaw = 0; G.pitch = 0.05; };
  const beast = (type, x, z, o = {}) => { const e = GAME.spawnEnemy(type, V(x, z), { pack: o.pack || ++packs, packN: o.packN || 1 }); e.st = 0; step(2); e.group.position.set(x, 0, z); return e; };
  const troop = (type, x, z) => { GAME.spawnEnemy(type, V(x, z), { plain: true }); const e = enemies.at(-1); e.st = 0; e.home = { x, z }; return e; };
  const wait = (fn, s, why, each) => { if (!until(fn, Math.round(s * 60), each)) throw new Error((typeof why === 'function' ? why() : why)); };
  const doing = (e) => e.b && e.b.do, hero = () => ({ kind: 'hero', o: null });
  const still = () => { player.vel.set(0, 0, 0); };
  const hit = (e, d, k = 1) => GAME.damageEnemy(e, d, P().clone().set(0, 0, 1), k);
  // what it costs him: topped up every frame, so he never falls
  const lost = (fn) => { let l = 0; T.tough = false; const f = window.__frame; window.__frame = () => { player.hp = 100; f(); if (player.hp < 100) l += 100 - player.hp; }; try { fn(); } finally { window.__frame = f; T.tough = true; } return l; };

  window.CHECKS = {
    hounds(){
      room(); const pk = ++packs, L = [[-3, 12], [0, 13], [3, 12], [5, 14]].map(([x, z]) => beast('hound', x, z, { pack: pk, packN: 4 }));
      let most = 0; const l = lost(() => { until(() => false, 900, () => { put(0, 0); most = Math.max(most, L.filter(e => ['coil', 'leap', 'bite'].includes(doing(e))).length); }); });
      need(l > 8, 'fifteen seconds stood still in a pack cost ' + l.toFixed(0)); need(most <= 2, most + ' of them at once'); note('15 s stood still costs ' + l.toFixed(0));
      // step aside and the leap goes by
      let missed = 0, tries = 0; for (; tries < 6; tries++){ wait(() => L.some(e => doing(e) === 'leap'), 12, 'no leap', () => put(0, 0)); const e = L.find(e => doing(e) === 'leap'), d = e.b.dir; const c = lost(() => { put(P().x + d.z * 3.4, P().z - d.x * 3.4); until(() => doing(e) !== 'leap', 60, still); }); if (c < 1) missed++; put(0, 0); step(20); }
      need(missed >= 3, 'stepped aside ' + tries + ' times and ' + (tries - missed) + ' still caught him');
      // half of them down: the rest have had enough, and go
      hit(L[0], 999); hit(L[1], 999); step(3); need(L[2].quits && L[3].quits, 'half the pack is down and the rest fight on');
      wait(() => !enemies.includes(L[2]) && !enemies.includes(L[3]), 32, () => 'they never left: ' + L.slice(2).filter(e => enemies.includes(e)).map(e => doing(e) + ' at ' + at(e).x.toFixed(1) + ',' + at(e).z.toFixed(1))); note('two down, two gone');
    },
    parry(){
      room(); const e = beast('hound', 0, 7); let how = '';
      for (let i = 0; i < 8 && how !== 'over'; i++){
        wait(() => doing(e) === 'leap', 14, 'no leap', () => { put(0, 0); const p = at(e); G.yaw = player.faceYaw = Math.atan2(p.x, p.z); e.hp = e.maxHp; });
        until(() => doing(e) !== 'leap', 40, () => { still(); player.stam = 100; player.blockHeld = true; player.parryT = player.parryOpen = 0.6; player.parryLockT = 0; const p = at(e); G.yaw = player.faceYaw = Math.atan2(p.x - P().x, p.z - P().z); }); player.blockHeld = false; player.parryT = 0;
        how = doing(e) === 'reel' && e.b.over ? 'over' : doing(e); step(20);
      }
      need(how === 'over', 'a parried leap ends in ' + how); note('a parried leap: over on its back');
    },
    greathorn(){
      room(); const f = () => [[-1, 9], [1, 12], [0, 15]].map(([x, z]) => { const e = troop('grunt', x, z); e.dummy = true; return e; });
      // let alone, it lets you alone
      put(0, -20); let e = beast('greathorn', 0, 22); let c = lost(() => step(600, () => put(0, -20))); need(c === 0 && doing(e) === 'graze', 'nobody touched it and it is at ' + doing(e) + ', cost ' + c.toFixed(0));
      // hit it from behind the troops: it goes through them to get at him
      put(0, 0); const men = f(); hit(e, 40); need(doing(e) === 'hunt', 'struck, and it goes on with ' + doing(e));
      wait(() => doing(e) === 'charge', 14, () => 'it never charged: ' + doing(e), () => { put(0, 0); if (doing(e) === 'paw') men.forEach((m, i) => { const a = e.group.rotation.y, d = 5 + i * 4; at(m).set(at(e).x + Math.sin(a) * d, 0, at(e).z + Math.cos(a) * d); m.home = { x: at(m).x, z: at(m).z }; }); }); put(6, 0); wait(() => doing(e) !== 'charge', 4, 'it never stopped', () => put(6, 0));
      const down = men.filter(m => m.dead || m.hp < m.maxHp).length; need(down >= 2, 'its charge went through ' + down + ' of the three in its way'); note('lured through ' + down + ' of 3 men');
      // into a wall
      wipe(); put(0, 0); e = beast('greathorn', 0, 20); const S = { x: 0, z: -7, r: 2.4, h: 4 }; solids.push(S); hit(e, 40); const hp = e.hp;
      wait(() => doing(e) === 'charge', 14, 'no charge at a man before a wall', () => put(0, 0)); put(7, 0); const got = until(() => doing(e) === 'daze', 180, () => put(7, 0)); solids.splice(solids.indexOf(S), 1);
      need(got, 'it hit the wall and went on with ' + doing(e)); need(e.hp < hp, 'the wall did not hurt it'); const h1 = e.hp; hit(e, 50); need(h1 - e.hp > 60, 'dazed, a blow of 50 does ' + (h1 - e.hp).toFixed(0)); note('into a wall: dazed, blows land ' + ((h1 - e.hp) / 50).toFixed(1) + ' times as hard');
    },
    longarm(){
      room(); put(0, -26); const e = beast('longarm', 0, 10); let c = lost(() => step(400, () => put(0, -26))); need(c === 0 && doing(e) === 'graze', 'it left its patch for nobody (' + doing(e) + ', cost ' + c.toFixed(0) + ')');
      const seen = {}; c = lost(() => step(1500, () => { put(0, 7); seen[doing(e)] = 1; })); need(seen.roar && (seen.swipe || seen.slam), 'on its patch it only ' + Object.keys(seen)); need(c > 30, 'twenty-five seconds in front of it cost ' + c.toFixed(0)); note('on its patch: ' + Object.keys(seen).filter(k => ['roar', 'swipe', 'slam'].includes(k)).join(', ') + ', ' + c.toFixed(0) + ' lost');
      // over the ring as both fists come down (a new one each time: one already landing can't be jumped, and one that has landed is no test)
      let over = 0, n = 0; for (let i = 0; i < 40 && n < 3; i++){ until(() => doing(e) !== 'slam', 200, () => put(0, 6)); put(0, 6); if (!until(() => doing(e) === 'slam', 6000, () => put(0, 6))) break; n++; const l = lost(() => { until(() => e.b.n > 0 || doing(e) !== 'slam', 90, () => put(0, 6, e.b.t < 0.2 ? 2.4 : 0)); step(4, () => put(0, 6, 2.4)); }); if (l < 1) over++; }
      need(n === 3 && over === n, 'jumped ' + n + ' slams, cleared ' + over);
      // off its patch it lets him be
      put(0, -26); wait(() => doing(e) === 'graze', 25, () => 'he is long gone and it is still at ' + doing(e), () => put(0, -26));
      // a man of theirs, thrown (they can take a slam: it kills the three of them at once, and then there is nobody to throw)
      const men = [[2, 12], [-3, 13], [9, 16]].map(([x, z]) => { const m = troop('grunt', x, z); m.dummy = true; m.home = { x, z }; m.hp = m.maxHp = 9999; return m; }); let held = false; const did = {}; wait(() => { did[doing(e) + (e.b.tgt ? ':' + e.b.tgt.kind : '')] = 1; held = held || doing(e) === 'hurl'; return held; }, 40, () => 'it never threw anybody: ' + Object.keys(did) + ' ' + men.map(m => m.state + (m.dead ? ' dead' : '') + flat(at(m), at(e)).toFixed(0)), () => { put(0, -26); for (const m of men) if (!m.dead) m.hp = m.maxHp; }); note('throws a man');
    },
    // the troops: they turn on it, and their fire stops in it
    troops(){
      room('grassland'); put(0, -30); const e = beast('longarm', 0, 14), L = [[-4, 22], [4, 22], [0, 24]].map(([x, z]) => troop('blaster', x, z)); L[0].hp = L[0].maxHp; const h0 = e.hp;
      wait(() => e.hp < h0 - 20, 30, () => 'none of them shoots at it (' + L.map(m => m.state) + ', it is at ' + doing(e) + ')', () => { put(0, -30); for (const m of L) if (!m.dead) m.hp = m.maxHp; }); note('shot at');
      wipe(); put(0, 0); const w = beast('greathorn', 0, 8); w.sootheT = G.gt + 99; const g = troop('blaster', 0, 16); g.dummy = true; const h1 = w.hp; 
      // a bolt meant for the hero, with the greathorn in between
      const c = lost(() => { for (let i = 0; i < 3; i++){ const p = at(g).clone(); p.y = 1.2; const d = P().clone().setY(1.2).sub(p).normalize(); GAME.fireBolt(p, d, 30, 8, false, true, g); step(60, () => { put(0, 0); at(g).set(0, 0, 16); }); } });
      need(w.hp < h1 && w.hp > h1 - 120, 'three bolts of 8 cost it ' + (h1 - w.hp)); need(w.hp < h1, 'three bolts at the hero went through the greathorn standing between'); need(c === 0, 'the hero was hit through the greathorn for ' + c.toFixed(0)); need(w.b.grudge || doing(w) !== 'graze', 'shot, and it does not mind'); note('bolts stop in it: ' + (h1 - w.hp).toFixed(0));
    },
    // fire, a hand held out, and the powers
    answers(){
      room('grassland'); let e = beast('hound', 0, 9); e.fireT = G.gt + 2; step(4); need(doing(e) === 'flee', 'alight and it ' + doing(e)); const d0 = flat(at(e), P()); step(90); need(flat(at(e), P()) > d0 + 3, 'it did not run from the fire'); wipe();
      const pk = ++packs, L = [[-2, 9], [2, 9]].map(([x, z]) => beast('hound', x, z, { pack: pk, packN: 2 })); need(beasts.soothe(L[0]), 'not calmed'); let how = ''; const c = lost(() => step(600, (i) => { if (!how && i && G.gt - (player.lastHurt || -9) < 0.05) how = ' (' + i + ': ' + live().map(q => q.type + ' ' + (doing(q) || q.state) + ' at ' + flat(at(q), P()).toFixed(1) + ', calm ' + ((q.sootheT || 0) - G.gt).toFixed(1)) + ')'; put(0, 0); })); need(c === 0, 'calmed, and they still cost ' + c.toFixed(0) + how); need(L.every(q => q.sootheT > G.gt), 'only one of the pack was calmed');
      const m = troop('grunt', 1, 7); wait(() => m.dead || m.hp < m.maxHp, 14, 'calmed, they leave the enemy alone too', () => put(0, 0)); note('calmed: the hero is let be, the enemy is not'); hit(L[0], 5); need(!(L[0].sootheT > G.gt), 'struck, and it is still calm');
      for (const [s, st] of [['knockdown', 1], ['ragdoll', 0], ['stagger', 1], ['stasis', 1]]) for (const type of ['hound', 'greathorn', 'longarm']){ wipe(); const q = beast(type, 0, 8); q.state = s; q.st = st; q.vel.set(0, 0, 6); step(260, () => put(0, 0)); need(q.dead || (q.state === 'beast' && Number.isFinite(at(q).x)), type + ' after ' + s + ': ' + q.state); }
    },
    // the whole keyboard, on each of them
    moves(){
      const keys = [['e', 'KeyE'], ['f', 'KeyF'], ['q', 'KeyQ'], ['c', 'KeyC'], ['x', 'KeyX'], ['v', 'KeyV'], ['g', 'KeyG'], ['r', 'KeyR'], ['t', 'KeyT'], ['z', 'KeyZ'], ['1', 'Digit1'], ['2', 'Digit2'], ['3', 'Digit3'], ['y', 'KeyY'], [' ', 'Space'], ['shift', 'ShiftLeft']];
      room('grassland'); GAME.sandboxKitAll(true); let n = 0;
      for (const type of ['hound', 'greathorn', 'longarm']) for (const [k, code] of keys) for (const hold of [2, 45]){
        wipe(); put(0, 0); player.force = 100; if (player.jet !== undefined) player.jet = player.jetMax; for (const c in player.cds) player.cds[c] = 0; const e = beast(type, 0, type === 'hound' ? 2.6 : 4); e.hp = e.maxHp = 5000; G.yaw = player.faceYaw = 0; G.skillSelect = false;
        document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code, bubbles: true })); step(hold); document.dispatchEvent(new KeyboardEvent('keyup', { key: k, code, bubbles: true })); T.press(3); step(50); n++;
        if (e.state !== 'beast') until(() => e.state === 'beast', 300); need(e.dead || e.state === 'beast', k + ' left a ' + type + ' in ' + e.state); need(Number.isFinite(at(e).x + at(e).y + at(e).z) && at(e).y < 6, k + ' sent a ' + type + ' to ' + at(e).y);
      }
      wipe(); note(n + ' tries');
    },
  };

  window.MODES = {
    // on each map: the one that stays keeps off the mission's places, the pack comes in over the edge, and neither counts as the enemy
    mission([id, stays, comes]){
      need(T.start(id, 0) !== false, 'it never started'); step(30); const st = live().find(e => e.stays); need(!!st === !!stays && (!st || st.type === stays), 'on the map: ' + (st ? st.type : 'nobody'));
      if (st){ const d = flat(at(st), P()); need(d > 12, 'it stands ' + d.toFixed(0) + ' m from where the hero starts'); note(stays + ' ' + d.toFixed(0) + ' m off'); }
      let came = 0, far = 1e9; const ok = until(() => live().some(e => e.came), 60 * 100, () => { GAME.hurryWilds(); const f = live().filter(e => !e.t.beast && e.state !== 'spawn'); if (f.length && flat(at(f[0]), P()) > 20) T.by(f[0], 9); f.forEach((e, i) => { if (i < 8) e.hp = e.maxHp; else T.hit(e, 9999, 0); }); });
      need(ok === !!comes, comes ? 'no pack ever came' : 'a pack came'); if (!ok) return; const L = live().filter(e => e.came); came = L.length; far = Math.min(...L.map(e => flat(at(e), P()))); need(far > 12, 'they came in ' + far.toFixed(0) + ' m from him');
      need(until(() => L.some(e => e.b.tgt), 60 * 14), 'they found nobody: ' + L.map(doing)); note(came + ' came, ' + far.toFixed(0) + ' m off');
    },
    // a duel is no place for them
    duel(){
      need(T.start('holdfast', 0) !== false, 'no mission'); step(60); need(live().some(e => e.t.beast), 'nothing wild to begin with'); for (let i = 0; i < 60 && !(T.M().o && T.M().o.kind === 'duel'); i++){ GAME.skipObjective(); step(60); T.clear(e => e.t.beast); }
      need(T.M().o && T.M().o.kind === 'duel', 'never got to the duel'); const ok = until(() => !live().some(e => e.t.beast), 60 * 30); need(ok, 'still there in the duel: ' + live().filter(e => e.t.beast).map(doing)); note('gone before the duel');
    },
    // Survival: they come, and no wave waits for one
    survival(){
      GAME.startEndless(); G.mode = 'play'; step(30); G.arenaRot = 2; G.endlessWave = 15; GAME.shared.levelPhase === 'fighting' && T.clear(); need(until(() => GAME.shared.placeLayout === 'grassland', 1500, () => T.clear(e => e.t.beast)), 'never reached the Grass Sea');
      need(until(() => live().some(e => e.stays), 900), 'nothing lives there'); need(live().filter(e => e.stays).length === 1, 'two of them'); const w = G.endlessWave; need(until(() => G.endlessWave > w + 1, 60 * 60, () => T.clear(e => e.t.beast)), 'the waves wait for the beast'); need(live().some(e => e.stays), 'it did not last the wave'); note('two waves cleared round it');
    },
    campaign(){ GAME.startLevel(2); G.mode = 'play'; T.tough = true; const ok = until(() => live().some(e => e.came), 60 * 60, () => { GAME.hurryWilds(); for (const e of live()) if (!e.t.beast) e.hp = e.maxHp; }); need(ok, 'no pack in the wave battles'); note(live().filter(e => e.came).length + ' came'); },
    none(){
      GAME.startTutorial && GAME.startTutorial(); step(300, () => GAME.hurryWilds()); need(!live().some(e => e.t.beast), 'one in training'); room(); step(400, () => GAME.hurryWilds()); need(!live().some(e => e.t.beast), 'one in the sandbox nobody called in');
      T.start('order66', 1); step(1500, () => GAME.hurryWilds()); need(!live().some(e => e.t.beast), 'one on that night'); T.start('academy', 0); step(900, () => GAME.hurryWilds()); need(!live().some(e => e.t.beast), 'one in the temple halls');
    },
    zones(){
      GAME.zone.startZone('ruins'); step(60); put(-80, 80); need(until(() => live().some(e => e.stays), 1200), 'no den in the barrow field'); need(until(() => live().some(e => e.came), 60 * 60, () => { GAME.hurryWilds(); for (const e of live()) if (!e.t.beast) e.hp = e.maxHp; }), 'no pack hears the patrol'); note('a den and a pack in the ruins');
      const den = live().find(e => e.stays); put(90, -90); need(until(() => !enemies.includes(den), 600), 'the den is still there from across the city');
    },
    sandbox(){
      GAME.setSandboxMap('icefront'); GAME.startSandbox(); G.mode = 'play'; step(20); wipe(); put(0, 0); for (const id of ['hound', 'greathorn', 'longarm']){ GAME.sandboxSpawn(id); step(30); need(live().some(e => e.type === id && e.coat === (id === 'longarm' || id === 'hound' || id === 'greathorn' ? 'snow' : '')), 'no ' + id + ' by the panel, or not in its snow coat'); wipe(); }
      const nm = document.getElementById('sbfoes').textContent; T.key('b', 'KeyB'); step(3); need(/RIDGEBACK HOUND/.test(document.getElementById('sbfoes').textContent + nm), 'the panel does not name them'); T.key('b', 'KeyB'); step(3);
      // a battle: they are nobody's side, unless they are all there is
      const B = GAME.battle; B.clear(); const go = () => { B.BS.armed = true; B.replay(); G.mode = 'play'; step(20); }, pl = (id, x, z) => B.BS.plan.push({ kind: 'foe', id, x, z }); pl('grunt', 0, 14); pl('greathorn', 24, 24); go(); need(live().some(e => e.t.beast) && live().some(e => !e.t.beast), 'the battle has ' + live().map(e => e.type)); T.clear(e => e.t.beast); step(20); need(B.BS.won, 'the battle waits for the beast');
      B.clear(); pl('hound', 0, 14); go(); need(!B.BS.won, 'a battle against beasts is won before it starts'); hit(live()[0], 999); step(20); need(B.BS.won, 'the last beast is down and nobody has won'); note('panel, coats and battles');
    },
    // the beasts' file never loaded: the game is all there but for them
    missing(){
      need(window.__refused, 'the file was never asked for, so this proves nothing'); GAME.sandboxSpawn('hound'); step(30); need(!live().length, 'a hound with no body'); GAME.sandboxSpawn('grunt'); step(30); need(live().length === 1, 'nor a trooper by the panel');
      need(T.start('holdfast', 0) !== false, 'no mission'); step(900, () => GAME.hurryWilds()); need(!live().some(e => e.t.beast), 'one is on the map'); need(live().length, 'and nobody else is either'); document.getElementById('cxtoggle').click(); const now = [...document.querySelectorAll('#cxtabs [data-tab]')]; for (const t of now) t.click(); need(now.length > 3 && !now.some(t => t.dataset.tab === 'beasts'), 'the codex has a page for what is not there: ' + now.map(t => t.dataset.tab)); note('the game starts and plays without them');
    },
  };
  const all = { ...window.CHECKS, ...window.MODES };
  window.runCheck = (name, arg) => { T.notes.length = 0; T.tough = true; try { all[name](arg); return { ok: true, say: T.notes.join(' · ') }; } catch(e){ return { ok: false, say: (e.message || e) + (T.notes.length ? ' (' + T.notes.join(' · ') + ')' : '') + (/is not|undefined|null/.test(e.message) ? '\n' + e.stack : '') }; } };
};

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, HERO = process.env.HERO || 'jedi';
// 'missing' plays with the beasts' own file refusing to load (told by its first bytes: it is packed into the page)
const HEAD = readFileSync(new URL('../../src/beasts/beasts.glb', import.meta.url)).toString('base64').slice(0, 400);
const noBeasts = (page) => page.addInitScript((head) => { const real = window.fetch; window.fetch = (r, o) => String(r.url || r).slice(0, 600).includes(head) ? (window.__refused = true, Promise.reject(new TypeError('Failed to fetch'))) : real(r, o); }, HEAD);
let jobs = ['hounds', 'parry', 'greathorn', 'longarm', 'troops', 'answers'].map(n => [HERO, n]);
for (const h of ['jedi', 'mando', 'trooper']) jobs.push([h, 'moves']);
for (const m of [['grassland', 'greathorn', 1], ['icefront', null, 1], ['strike', null, 1], ['graveyard', 'greathorn', 1], ['holdfast', 'greathorn', 1], ['salthollow', null, 1], ['warcamp', null, 1]]) jobs.push([HERO, 'mission', m]);
for (const n of ['duel', 'survival', 'campaign', 'none', 'zones', 'sandbox', 'missing']) jobs.push([HERO, n]);
if (ONLY) jobs = jobs.filter(([h, n, a]) => ONLY.includes(n) || ONLY.includes(h + ':' + n) || (a && ONLY.includes(a[0])));
const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
await Promise.all([0, 1].map(async (k) => {
  if (k && jobs.length < 3) return;
  let page = null, who = '';
  while (jobs.length){
    const [h, n, arg] = jobs.shift(), t0 = Date.now(), e0 = errors.length; const as = n === 'missing' ? 'missing' : h;
    if (as !== who){ if (page) await page.close(); page = await steppedPage(browser, h, errors, n === 'missing' ? noBeasts : null); await page.evaluate(install); who = as; }
    const r = await page.evaluate(([n, a]) => runCheck(n, a), [n, arg]), bad = !r.ok || errors.length > e0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + (n + (arg ? ' ' + arg[0] : n === 'moves' ? ' ' + h : '')).padEnd(20) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]'); if (errors.length > e0) console.log('     ' + [...new Set(errors.slice(e0))].slice(0, 3).join('\n     ').slice(0, 900));
  }
  if (page) await page.close();
}));
await browser.close();
console.log(failed || !ran ? '\nWILDS SMOKE FAILED: ' + failed + ' of ' + ran : '\nall ' + ran + ' checks of the beasts pass');
process.exit(failed || !ran ? 1 : 0);

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// COOL WITHOUT TRYING (src/game/aura.js), on the BUILT game stepped by hand, with every hero and in that hero's own way: the last foe of
// a fight stands until you turn your back on him (the Mandalorian: until the gun goes down; the trooper: until the charge lands), and what
// is left of a squad backs away from whoever has just cut through the rest (bolts break on the beskar, the trooper is surrendered to).
//   ONLY=still,dread runs just those
//   npm run build && npm run smoke:aura
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, HERO = process.env.HERO, browser = await launchSimBrowser(), errors = [];
let failed = false;
const setup = () => {
  const { G, squad, enemies, player } = GAME, V = (x, z) => T.P().clone().set(x, 0, z), A = GAME.aura;
  window.K = { A, D: A.AURA,
    room(){ GAME.startSandbox(); G.mode = 'play'; T.step(30); T.clear(); T.step(200); G.spawnQueue.length = 0; squad.clearSquad(); T.put(0, 6); G.yaw = Math.PI; G.pitch = 0; T.step(60); A.clear(); },
    foe(kind, x, z){ GAME.spawnEnemy(kind, V(x, z), {}); const e = enemies.at(-1); T.until(() => e.state !== 'spawn', 200); e.group.position.set(x, 0, z); return e; },
    kill(e){ GAME.damageEnemy(e, 9999, V(0, -1), 6, false, false, {}); },
    turn(y){ player.faceYaw = player.group.rotation.y = y; },
  };
};
const PARTS = {
  still: () => {
    const hero = GAME.G.hero, gun = hero !== 'jedi', Z = gun ? -2 : 3.4, P = GAME.player;
    K.room(); let e = K.foe('grunt', 0, Z); K.turn(Math.PI); K.kill(e);
    T.need(e.dead && e.still, 'he does not stand'); T.need(e.still.way === { jedi: 'blade', mando: 'gun', trooper: 'blast' }[hero], 'not this hero\'s way: ' + e.still.way); T.step(3, () => { K.turn(Math.PI); P.lastShotT = GAME.G.gt; }); const at = e.group.position.clone();   // (up on the low crate, if there is one there)
    // (a gun still on him is a fight still on)
    T.step(40, () => { K.turn(Math.PI); if (hero === 'mando') P.lastShotT = GAME.G.gt; });
    T.need(e.still && Math.abs(e.group.rotation.x) < 0.1 && e.group.position.distanceTo(at) < 0.1, 'he is not standing still'); T.need(!P.cool, 'his hands are busy too soon');
    let did = null; T.until(() => !e.still, 130, () => { if (hero !== 'mando') K.turn(0); if (P.cool) did = P.cool.kind; }); T.need(!e.still, hero === 'mando' ? 'the gun going down does nothing' : 'turning away does nothing');
    T.need(did === { jedi: null, mando: 'twirl', trooper: 'toss' }[hero], 'his hands: ' + did); if (hero === 'trooper') T.need(e.group.position.distanceTo(at) > 0.5 || e.vel.length() > 5, 'the charge did nothing to him');
    T.need(T.until(() => Math.abs(e.group.rotation.x) > 1.2 || e.state === 'fade', 200), 'he never falls');
    // not twice in a row, and never one of several, nor one out of reach (a gun's: too near)
    T.step(200); e = K.foe('grunt', 0, Z); K.kill(e); T.need(!e.still, 'again at once'); T.step(200);
    K.A.clear(); e = K.foe('grunt', 0, Z); const f = K.foe('grunt', 6, -8); K.kill(e); T.need(!e.still, 'with others still up'); K.A.clear(); if (gun) f.group.position.set(0, 0, P.group.position.z - 2); K.kill(f); T.need(!f.still, gun ? 'right by him' : 'from across the room');
    // left alone he goes by himself, and one who comes in ends it
    T.step(200); K.A.clear(); T.put(0, 6); e = K.foe('grunt', 0, Z); K.kill(e); T.need(e.still, 'not standing the third time'); T.need(T.until(() => !e.still, 60 * K.D.still.most + 30, () => { K.turn(Math.PI); if (hero === 'mando') P.lastShotT = GAME.G.gt; }), 'stands for ever');
    // a blade's cut waits for him to fall
    if (hero === 'jedi'){ T.step(200); K.A.clear(); e = K.foe('grunt', 0, 3.4); K.kill(e); const before = e.cut || 0; GAME.scars.severLimbs(e, T.P().clone().set(0, 0, -1), 1, { travel: T.P().clone().set(1, 0, 0) }); T.need((e.cut || 0) === before, 'cut before he fell'); T.until(() => !e.still, 200, () => K.turn(0)); T.need((e.cut || 0) !== before, 'never cut'); }
    // and the Mandalorian with the darksaber out does it the blade's way
    if (hero === 'mando'){ T.step(200); K.A.clear(); const w = P.weapon; P.weapon = 'darksaber'; e = K.foe('grunt', 0, 3.4); K.kill(e); T.need(e.still && e.still.way === 'blade', 'the darksaber is a gun'); K.A.clear(); P.weapon = w; }
  },
  dread: () => {
    const hero = GAME.G.hero, P = GAME.player;
    K.room(); const L = [-3, -1, 1, 3].map((x, i) => K.foe(hero === 'mando' && i % 2 ? 'blaster' : 'grunt', x, -4)), H = K.foe('brute', 5, -5), O = [0, 1, 2].map(i => K.foe('grunt', i * 2 - 2, 9));
    const pin = () => { [...L, H].forEach((e, i) => { e.group.position.set(i < 4 ? i * 2 - 3 : 5, 0, -4); }); };
    O.forEach(K.kill); T.need(K.A.state().open > 0, 'three down and nobody noticed');
    T.step(50, pin); P.lastStrikeT = -9; const walk = () => { P.lastStrikeT = -9; };
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', bubbles: true }));
    const ok = T.until(() => L.some(e => K.A.awed(e)), 120, () => { GAME.G.yaw = Math.PI; walk(); if (!L.some(e => K.A.awed(e))) pin(); });
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true }));
    T.need(ok, 'nobody backs off'); T.need(!K.A.awed(H), 'a brute was scared'); P.vel.set(0, 0, 0);
    const down = L.filter(e => e.state === 'spared').length; T.need(down === (hero === 'trooper' ? 2 : 0), down + ' gave up'); if (hero === 'trooper') T.need(P.aiming > 1, 'his gun is not on them');
    if (hero === 'mando'){   // they shoot as they go and none of it hurts; his own shot ends that
      T.need(P.scornT > GAME.G.gt, 'no beskar'); GAME.damageEnemy(H, 9999, T.P().clone().set(0, 0, -1), 0); P.lastStrikeT = -9; T.put(0, 6); P.hp = 60; let rung = 0, was = 0, low = 60;
      T.step(150, () => { T.put(0, 6); const j = P.guardJolt || 0; if (j > was + 0.2) rung++; was = j; low = Math.min(low, P.hp); });
      T.need(rung > 1, 'only ' + rung + ' bolts broke on him'); T.need(low >= 60, 'hurt through it: ' + low.toFixed(0)); P.lastShotT = GAME.G.gt; T.step(3); T.need(!(P.scornT > GAME.G.gt), 'still proof against bolts while he shoots');
    } else T.put(0, 5);
    const e = L.find(q => K.A.awed(q)); T.need(e, 'nobody left backing off');
    if (hero !== 'mando'){ const d0 = T.dist(e.group.position); T.step(60); T.need(T.dist(e.group.position) > d0 + 0.8, 'he does not give ground: ' + d0.toFixed(1) + ' ' + T.dist(e.group.position).toFixed(1)); }
    T.put(e.group.position.x, e.group.position.z + 2); T.step(3); T.need(e.routT > GAME.G.gt, 'caught up with, he stands there');
    T.need(T.until(() => L.every(q => q.dead || !K.A.awed(q)), 400), 'afraid for ever'); T.need(K.A.state().wait > 15, 'ready again at once');
  },
  // kills alone don't do it, nor walking alone
  quiet: () => {
    K.room(); const L = [-2, 0, 2].map(x => K.foe('grunt', x, -4)); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', bubbles: true })); T.step(60); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true }));
    T.need(!L.some(e => K.A.awed(e)), 'afraid of nothing'); GAME.startEndless(); GAME.G.mode = 'play'; T.step(60); T.need(!K.A.state().still && !(K.A.state().open > 0), 'it came along to the next place');
  },
};
const jobs = ['jedi', 'mando', 'trooper'].filter(h => !HERO || h === HERO).flatMap(h => Object.keys(PARTS).filter(k => !ONLY || ONLY.includes(k)).map(k => [h, k]));
await Promise.all([0, 1].map(async () => {
  while (jobs.length){
    const [hero, name] = jobs.shift(), page = await steppedPage(browser, hero, errors), t = Date.now();
    await page.evaluate(setup);
    const why = await page.evaluate(`(() => { try { (${PARTS[name]})(); return ''; } catch(e){ return e.message + (/is not|undefined/.test(e.message) ? e.stack : ''); } })()`);
    console.log((why ? '✗ ' : '✓ ') + hero + ' ' + name + (why ? ': ' + why : '') + ' · ' + ((Date.now() - t) / 1000).toFixed(1) + ' s'); if (why) failed = true;
    await page.close();
  }
}));
await browser.close();
if (errors.length){ console.log('errors:\n' + [...new Set(errors)].slice(0, 6).join('\n')); failed = true; }
console.log(failed ? 'AURA: FAILED' : 'AURA: ok'); process.exit(failed ? 1 : 0);

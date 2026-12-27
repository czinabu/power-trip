// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// COOL WITHOUT TRYING (src/game/aura.js), on the BUILT game stepped by hand, with every hero: the last foe of a fight stands until you
// turn your back on him, and what is left of a squad backs away from whoever has just cut through the rest.   ONLY=still,dread runs just those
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
    K.room(); let e = K.foe('grunt', 0, 3.4); K.turn(Math.PI); K.kill(e);
    T.need(e.dead && e.still, 'he does not stand'); const at = e.group.position.clone(); T.step(40, () => K.turn(Math.PI));
    T.need(e.still && Math.abs(e.group.rotation.x) < 0.1 && e.group.position.distanceTo(at) < 0.1, 'he is not standing still');
    T.until(() => !e.still, 90, () => K.turn(0)); T.need(!e.still, 'turning away does nothing'); T.need(T.until(() => Math.abs(e.group.rotation.x) > 1.2 || e.state === 'fade', 200), 'he never falls');
    // not twice in a row, and never one of several
    T.step(200); e = K.foe('grunt', 0, 3.4); K.kill(e); T.need(!e.still, 'again at once'); T.step(200);
    K.A.clear(); e = K.foe('grunt', 0, 3.4); const f = K.foe('grunt', 6, -8); K.kill(e); T.need(!e.still, 'with others still up'); K.A.clear(); K.kill(f); T.need(!f.still, 'from across the room');
    // left alone he goes by himself, and one who comes in ends it
    T.step(200); K.A.clear(); e = K.foe('grunt', 0, 3.4); K.kill(e); T.need(e.still, 'not standing the third time'); T.need(T.until(() => !e.still, 60 * (3.4) + 30, () => K.turn(Math.PI)), 'stands for ever');
    // a blade's cut waits for him to fall
    if (GAME.G.hero === 'jedi'){ T.step(200); K.A.clear(); e = K.foe('grunt', 0, 3.4); K.kill(e); const before = e.cut || 0; GAME.scars.severLimbs(e, T.P().clone().set(0, 0, -1), 1, { travel: T.P().clone().set(1, 0, 0) }); T.need((e.cut || 0) === before, 'cut before he fell'); T.until(() => !e.still, 200, () => K.turn(0)); T.need((e.cut || 0) !== before, 'never cut'); }
  },
  dread: () => {
    K.room(); const L = [-3, -1, 1, 3].map(x => K.foe('grunt', x, -4)), H = K.foe('brute', 5, -5), O = [0, 1, 2].map(i => K.foe('grunt', i * 2 - 2, 9));
    const pin = () => { [...L, H].forEach((e, i) => { e.group.position.set(i < 4 ? i * 2 - 3 : 5, 0, -4); }); };
    O.forEach(K.kill); T.need(K.A.state().open > 0, 'three down and nobody noticed');
    T.step(50, pin); GAME.player.lastStrikeT = -9; const walk = () => { GAME.player.lastStrikeT = -9; };
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', bubbles: true }));
    const ok = T.until(() => L.some(e => K.A.awed(e)), 120, () => { GAME.G.yaw = Math.PI; walk(); if (!L.some(e => K.A.awed(e))) pin(); });
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true }));
    T.need(ok, 'nobody backs off'); T.need(!K.A.awed(H), 'a brute was scared'); T.put(0, 5); GAME.player.vel.set(0, 0, 0);
    const e = L[1], d0 = T.dist(e.group.position); T.step(60); T.need(T.dist(e.group.position) > d0 + 0.8, 'he does not give ground: ' + d0.toFixed(1) + ' ' + T.dist(e.group.position).toFixed(1));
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

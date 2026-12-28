// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CLEAR FIELD SMOKE TEST (game/mopup.js) on the BUILT game, frames stepped by hand: a mission isn't won, no duel begins and no
// ship leaves while the last fight still has people in it, and the people being saved board first.
//   last     a hold that ends its mission: held up by whoever is left, won once they are down, and nobody else is sent
//   duel     a hold that leads into a duel: the same, and the duel begins on an empty field
//   hot      one that is left under fire goes on at once
//   stuck    somebody nobody can reach runs, in the end; a beast and a guard who saw nothing never count
//   retry    a fall while clearing begins the next objective, not the whole hold again
//   line     an evacuation's ship waits for the last of its line
//   pens     the ship is down, the field is cleared, the child goes up the ramp, and only then the hero
// ONLY=last,pens runs just those.   npm run build && npm run smoke:mopup
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [];
const browser = await launchSimBrowser();
let failed = false;
const PARTS = {
  last: ['trooper', () => {
    T.start('drowned', 2); T.clear(); T.M().s.prog = T.M().o.time - 0.05; T.crowd(3); T.step(60);
    need(T.M().o && !T.M().won, 'won with three still up');
    T.step(600); need(T.live().length === 3, 'more were sent, or some went: ' + T.live().length); need(!T.M().won, 'won with three still up, later');
    need(/3 LEFT/.test(T.hud()), 'the count: ' + T.hud());
    const t = GAME.missionHud.target(); need(t && T.live().some(e => e.group.position.distanceTo(t) < 0.1), 'the waypoint is on nobody');
    T.clear(); T.step(5); need(T.M().won, 'not won on an empty field');
  }],
  duel: ['trooper', () => {
    T.start('order66', 3); T.clear(); T.M().s.prog = T.M().o.time - 0.05; T.crowd(2); T.step(300);
    need(T.M().i === 3, 'the duel began with two still up'); T.clear();
    need(T.until(() => T.M().i === 4, 60), 'the duel never came');
  }],
  hot: ['mando', () => { T.start('salthollow', 2); T.clear(); { const o = T.M().o; T.put(o.at[0], o.at[1]); T.M().s.prog = o.time; } T.crowd(2); T.step(10); need(T.M().won, 'a getaway was held up: ' + T.hud()); }],
  stuck: ['trooper', () => {
    T.start('killhouse', 4); T.clear(); T.M().s.prog = T.M().o.time - 0.05; T.crowd(2); const [a, b] = T.live();
    b.patrol = { pts: [[0, 0]], k: 0, dir: 1, wait: 99 }; T.step(30); need(/ONE LEFT/.test(T.hud()), 'a guard who saw nothing counts: ' + T.hud());
    need(T.until(() => T.M().won, 60 * 60, () => { a.group.position.set(T.P().x + 40, 0, T.P().z); a.vel && a.vel.set(0, 0, 0); }), 'one nobody can reach held it for ever');
  }],
  retry: ['trooper', () => {
    T.start('order66', 3); T.clear(); T.M().s.prog = T.M().o.time - 0.05; T.crowd(2); T.step(30); need(/LEFT/.test(T.hud()), 'not clearing');
    GAME.missionHud.retry(); T.step(5); need(T.M().i === 4, 'the retry is at ' + T.M().i);
  }],
  line: ['jedi', () => {
    T.start('refuge', 0); T.clear(); const s = T.M().s; s.prog = T.M().o.time - 0.05; T.step(30);
    need(T.M().i === 0 && T.M().o, 'the ship left without them');
    need(T.until(() => T.M().i === 1, 60 * 14, () => { T.clear(); const o = T.M().o; if (o && o.kind === 'hold') T.put(o.at[0], o.at[1]); }), 'it never left');
  }],
  pens: ['jedi', () => {
    T.start('pens', 3); const E = GAME.endings(), s = T.M().s, o = T.M().o; T.clear(); T.put(o.prize.at[0], o.prize.at[1] + 1);
    need(T.until(() => s.phase === 'run', 400), 'she was not taken'); T.put(0, 24); s.t = o.time - 5.2;
    need(T.until(() => E.st === 2, 900, () => T.put(0, 22)), 'no ship'); T.step(60); if (!T.live().length) T.crowd(2); T.put(0, 26.6); T.step(240);
    need(E.st === 2 && !E.kid, 'she boarded, or it left, with foes up'); T.clear();
    need(T.until(() => E.kid === 1, 400, () => { T.clear(); T.put(0, 26.6); }), 'she never set off'); need(E.st === 2, 'it left without her');
    need(T.until(() => E.st === 3, 700, () => T.put(0, 26.6)), 'it never left'); need(E.kid === 2 && E.prize.in, 'it left before she was in');
  }],
};
for (const [name, [hero, run]] of Object.entries(PARTS)){
  if (ONLY && !ONLY.includes(name)) continue;
  const page = await steppedPage(browser, hero, errors);
  try {
    await page.evaluate(() => {
      window.need = (ok, why) => { if (!ok) throw new Error(why); };
      T.hud = () => { const c = GAME.missionHud.list(), it = c && c.items.find(i => i.now); return it ? it.text + ' ' + (it.sub || []).join(' ') : ''; };
      { const was = T.clear; T.clear = (k) => { for (const e of T.live()) e.hp = Math.min(e.hp, 50); was(k); }; }
      T.crowd = (n) => { for (let i = 0; i < n; i++){ GAME.spawnEnemy('grunt', T.P().clone().set(T.P().x + 5 + i * 1.5, 0, T.P().z + 3)); const e = GAME.enemies[GAME.enemies.length - 1]; e.hp = e.maxHp = 1e6; } };   // (more than a squad gets through)
    });
    await page.evaluate(`(${run})()`);
    console.log('ok   ' + name);
  } catch(e){ failed = true; console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); }
  await page.close();
}
await browser.close();
if (errors.length){ failed = true; console.log('page errors:\n' + [...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'MOPUP: FAILED' : 'MOPUP: ok'); process.exit(failed ? 1 : 0);

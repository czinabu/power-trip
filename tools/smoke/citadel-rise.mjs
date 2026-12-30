// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE RISE ON THE CITADEL ROAD (game/twists/getup.js, data/missions.js strike-exegol), on the BUILT game stepped by hand:
//   · in the last stand they crowd him, the clock stops, he is beaten down and gets up three Force Levels stronger, and it is shown
//   · nothing of the hold is lost by it: the clock goes on, the warden comes after it and not into it
//   · gone past with F he has the strength all the same; a retry doesn't play it again, a fresh start does
//   · it is his to keep: the chapter's close brings the same to whoever hasn't it
//   · the Force then throws him who only skidded before
//   npm run build && npm run smoke:citadel-rise        SHOTS=<dir>: pictures of it too
import { mkdirSync } from 'fs';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const errors = [], SHOTS = process.env.SHOTS, browser = await launchSimBrowser(); let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; };
const setup = () => {
  const { G } = GAME, hand = () => GAME.hand.state(), F = (d) => document.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true }));
  window.R = { hand, F,
    begin(lv = 7){ T.need(T.start('strike-exegol', 2), 'the last stand never began'); G.forceLevel = lv; T.put(-2, -30, 1); },
    stay(){ T.P().x = -2; T.P().z = -30; },
    down(){ return T.until(() => hand().id === 'rise', 2400, R.stay); } };
};
const run = async (fn) => { const page = await steppedPage(browser, 'jedi', errors); await page.setViewportSize(SHOTS ? { width: 960, height: 540 } : { width: 320, height: 180 }); await page.evaluate(setup); const out = await fn(page); await page.close(); return out; };
const shoot = async (page, name) => { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); await page.evaluate(() => { for (const id of ['menubar', 'loading']){ let e = document.getElementById(id); while (e && e.parentElement !== document.body) e = e.parentElement; if (e) e.style.display = 'none'; } document.body.classList.remove('in-menu'); __drawn(() => __frame()); }); await page.screenshot({ path: `${SHOTS}/${name}.png` }); };

await Promise.all([run(async (page) => {
  const a = await page.evaluate(() => {
    const { G, player } = GAME; R.begin(); const s = T.M().s, o = T.M().o; let crowdAt = null;
    const came = T.until(() => { if (GAME.twistState().s.st === 'crowd' && crowdAt == null) crowdAt = s.prog / o.time; return R.hand().id === 'rise'; }, 2400, R.stay);
    const prog = s.prog; T.step(60); player.hp = 40;
    return { came, crowdAt, ring: GAME.enemies.filter(e => e.aiHold && !e.dead).length, knees: !!(player.rise && player.rise.k === 1), still: s.prog === prog, boss: !!s.boss, prog };
  });
  check(a.came && a.crowdAt >= 0.19 && a.crowdAt < 0.3, `they come in a crowd (${a.crowdAt && a.crowdAt.toFixed(2)} of the hold) and he goes down`);
  check(a.knees && a.ring === 15, `on his knees, ${a.ring} of them round him`); check(a.still && !a.boss, 'the clock waits, and so does the warden');
  await shoot(page, '1-knees'); await page.evaluate(() => T.step(110)); await shoot(page, '2-ring');
  const b = await page.evaluate(() => { const up = T.until(() => R.hand().shot === 'up', 900), lv = GAME.G.forceLevel; R.F(1); T.step(130); return { up, lv }; });
  await shoot(page, '3-up');
  const c = await page.evaluate(() => { const go = T.until(() => R.hand().shot === 'go', 500); R.F(0); T.step(14); return go; }); check(b.up && b.lv === 7 && c, 'HOLD F, and he gets up'); await shoot(page, '4-out');
  const d = await page.evaluate(() => {
    const { G, player } = GAME; const over = T.until(() => !R.hand().id, 900), s = T.M().s, prog = s.prog, lv = G.forceLevel, hp = player.hp; T.step(100, R.stay);
    const shown = T.until(() => /FORCE LEVEL 10/i.test((document.getElementById('forcetoast') || {}).textContent || ''), 600, R.stay);
    return { over, lv, hp, shown, text: (document.getElementById('forcetoast') || {}).textContent, moved: s.prog > prog, free: !player.rise && !GAME.shared.handsFull && !G.calm };
  });
  check(d.over && d.free && d.lv === 10 && d.hp > 60, `he is up, his own again, at Force Level ${d.lv}`); check(d.shown, 'and it is shown: ' + d.text); check(d.moved, 'the hold goes on'); await shoot(page, '5-after');
  const e = await page.evaluate(() => { const s = T.M().s; const boss = T.until(() => s.boss, 1800, (i) => { R.stay(); if (i % 60 === 0) T.clear((e) => e.champion); }); const won = T.until(() => !T.M().on || T.M().won || GAME.G.mode !== 'play', 4200, (i) => { if (T.M().o) R.stay(); if (i % 60 === 0) T.clear(); }); return { boss: !!boss, won, lv: GAME.G.forceLevel }; });
  check(e.boss && e.won, 'the warden comes after it, and the stand is won'); check(e.lv === 10, 'he keeps it');
}), run(async (page) => {
  const a = await page.evaluate(() => {
    const { G } = GAME; R.begin(); R.down(); const id = R.hand().id; R.F(1); const past = T.until(() => !R.hand().id, 300); R.F(0); const lv = G.forceLevel;
    GAME.missionHud.retry(); T.until(() => T.M().o && T.M().i === 2 && T.M().s, 900); T.step(30); const st = GAME.twistState().s.st;
    let again = false; T.put(-2, -30, 1); T.until(() => T.M().s.prog > T.M().o.time * 0.35, 1800, (i) => { R.stay(); again = again || !!R.hand().id; if (i % 60 === 0) T.clear(); });
    R.begin(); const fresh = GAME.twistState().s.st; return { id, past, lv, st, again, fresh };
  });
  check(a.id === 'rise' && a.past && a.lv === 10, 'gone past, the strength is his all the same'); check(a.st === 'done' && !a.again, 'a retry does not play it again'); check(a.fresh === 'wait', 'a fresh start does');
  const p = await page.evaluate(() => {
    const F = GAME.force, L = F.FORCE_LEVELS; return { max: F.FORCE_MAX, close: 1 + L.length, before: 1 + L.filter(u => u.chapter !== 'spearhead').length, knock: [7, 10].map(lv => F.growPower('push', { knock: 21 }, lv, 0.6).knock) };
  });
  check(p.before === 7 && p.close === 10 && p.max === 10, 'the story: 7 on the road, 10 when he gets up, and that is the top'); check(p.knock[1] > p.knock[0] * 1.12, `a Push lands harder: ${p.knock.map(n => n.toFixed(1)).join(' to ')}`);
})]);
check(!errors.length, 'no errors ' + errors.slice(0, 3).join('\n'));
await browser.close(); console.log(failed ? '\nCITADEL RISE FAILED' : '\nCITADEL RISE OK'); process.exit(failed ? 1 : 0);

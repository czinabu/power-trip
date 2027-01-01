// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// EITHER SIDE, ANYWHERE (src/game/side-pick.js), on the BUILT game stepped by hand, for a Jedi and for Six:
//   · before they have changed sides in a story, the profile says nothing about it, and a mission hands out their own half of each pair
//   · afterwards both sets are on the profile; the one picked is what a mission hands out, and it is still picked when the game is opened again
//   · a story of their own hands out its own, whatever is picked
//   npm run build && npm run smoke:side-pick
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

let failed = false;
const errors = [], check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; }, browser = await launchSimBrowser();
try {
  const page = await steppedPage(browser, 'jedi', errors);
  const r = await page.evaluate(() => {
    const { G, PROFILE } = GAME, out = {}, q = (s) => document.querySelector(s);
    const own = () => { const U = G.unlocked; return [U.barrier || U.mend || U.judge ? 'light' : '', U.dread || U.drain || U.lightning ? 'dark' : ''].filter(Boolean).join('+'); };
    const shut = () => { const b = q('#pfclose'); if (b) b.click(); }, mission = () => { shut(); T.start('warcamp', 0); T.step(5); return own(); };
    const who = (h) => { G.who = h === 'six' ? 'six' : null; G.mode = 'menu'; G.hub = false; G.sandbox = false; G.chapter = -1; G.storyHero = null; GAME.setHero('jedi'); };
    const tile = () => { GAME.sidePage(); const t = q('#profile .pf-side'); return t ? t.querySelector('.on').dataset.side : null; };
    const press = (s) => { q('#profile .pf-side [data-side="' + s + '"]').click(); return q('#profile .pf-side .on').dataset.side; };
    for (const [h, end] of [['jedi', 'knight-steps'], ['six', 'other-side']]){
      const o = out[h] = {}; who(h); const p = PROFILE.profileOf('jedi'); for (const c of GAME.chapters()) p.cleared[c.id] = 1; delete p.cleared[end]; p.forks = { j_arm: 'barrier', j_util: 'mend', j_ult: 'judge' };
      o.before = tile(); o.first = mission(); who(h);
      p.cleared[end] = 1; o.after = tile(); const other = o.after === 'light' ? 'dark' : 'light'; o.pressed = press(other); o.kept = JSON.parse(JSON.stringify(PROFILE.profileOf('jedi'))).side; o.then = mission(); o.busy = (() => { G.mode = 'play'; GAME.sidePage(); q('#profile .pf-side [data-side="' + o.after + '"]').click(); return q('#profile .pf-side .on').dataset.side; })();
      who(h); G.chapter = 3; G.storyHero = h === 'six' ? 'six' : null; G.unlocked = {}; o.story = GAME.sithStore(h === 'six') ? 'dark' : 'light'; who(h);
    }
    return out;
  });
  for (const [h, mine, other] of [['jedi', 'light', 'dark'], ['six', 'dark', 'light']]){
    const o = r[h];
    check(o.before === null, `${h}: nothing about it before they have changed sides (${o.before})`);
    check(o.first === mine, `${h}: and a mission hands out their own half (${o.first})`);
    check(o.after === mine && o.pressed === other && o.kept === other, `${h}: afterwards either can be picked (${o.after}, ${o.pressed}, ${o.kept})`);
    check(o.then === other, `${h}: and a mission hands that one out (${o.then})`);
    check(o.busy === other, `${h}: not in the middle of a mission (${o.busy})`);
    check(o.story === mine, `${h}: a story of their own hands out its own (${o.story})`);
  }
  check(!errors.length, 'no page or console errors' + (errors.length ? '\n  ' + errors.slice(0, 4).join('\n  ') : ''));
} catch(e){ check(false, 'it ran to the end: ' + String(e.message).slice(0, 600)); }
await browser.close(); console.log(failed ? 'EITHER SIDE: problems' : 'EITHER SIDE: all good'); process.exit(failed ? 1 : 0);

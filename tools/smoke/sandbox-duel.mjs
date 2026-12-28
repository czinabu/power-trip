// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE INQUISITORS IN THE SANDBOX (src/data/sandbox-duellists.js), on the BUILT game stepped by hand, as each hero: called in
// from the panel they come as themselves, sit between an acolyte and Vexis, sharpen near the end and fall; the panel's rank
// and elite picks count; a battle setup keeps them through a replay and a save; and each stays locked until the story has shown it.
//   npm run build && npm run smoke:sandbox-duel      HEROES=jedi for one hero
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const errors = [], browser = await launchSimBrowser();
let bad = 0;
const run = () => {
  const { G, enemies } = GAME, out = {}, $ = (id) => document.getElementById(id), last = () => enemies.at(-1);
  const names = { warden: 'THE WARDEN', inquisitor: 'THE INQUISITOR', grandinq: 'THE GRAND INQUISITOR' };
  const panel = (fn) => { T.key('b', 'KeyB'); const r = fn(); T.key('b', 'KeyB'); return r; };
  const fresh = () => { GAME.sandboxClear(); T.step(5); T.put(0, -8); G.yaw = 0; };
  const click = (q) => { const el = document.querySelector(q); T.need(el, 'no ' + q); el.click(); };
  fresh(); GAME.sandboxSpawn('acolyte'); const base = last().maxHp;
  let was = base;
  for (const id in names){
    fresh(); panel(() => click(`[data-foe="${id}"]`)); const e = last();
    T.need(e && e.callName === names[id] && e.look, id + ' did not come as itself');
    T.need(e.maxHp > was && e.maxHp < 1300, id + ' is out of step: ' + was + ' then ' + e.maxHp); was = e.maxHp;
    T.need(e.rank === (id === 'grandinq' ? 'master' : 'knight'), id + ' fights at ' + e.rank);
    out[id] = e.maxHp + ' ' + e.ff + ' ' + e.rank;
    T.until(() => e.state !== 'spawn', 400); T.by(e, 3); T.step(240);
    const feint = e.dp.feint; e.hp = e.maxHp * 0.4; T.step(5);
    T.need(!!e.sbRaged === (id !== 'warden'), id + ' sharpened: ' + !!e.sbRaged);
    if (e.sbRaged) T.need(e.part === 3 && e.dp.feint !== feint, id + ' sharpened in name only');
    for (let i = 0; i < 40 && !e.dead; i++){ e.hp = Math.min(e.hp, 1); T.hit(e, 9999); T.step(10); }
    T.need(e.dead, id + ' would not fall');
  }
  // the panel's picks
  G.sbFoeRank = 'master'; fresh(); GAME.sandboxSpawn('inquisitor'); T.need(last().rank === 'master', 'the rank pick was ignored'); G.sbFoeRank = null;
  panel(() => { click('#sbelite'); click('[data-n="3"]'); }); fresh(); GAME.sandboxSpawn('warden');
  T.need(enemies.filter(e => e.sbId === 'warden' && e.elite).length === 3, 'three elite ones did not come'); panel(() => { click('#sbelite'); click('[data-n="1"]'); });
  // the battle simulator takes them off the floor as themselves, and keeps them
  fresh(); GAME.sandboxSpawn('grandinq'); T.step(5);
  T.key('b', 'KeyB'); $('sbbsim').click(); $('sbbattle').click();
  T.need(enemies.some(e => !e.dead && e.sbId === 'grandinq'), 'the battle setup turned the Grand Inquisitor into somebody else');
  T.key('Enter', 'Enter'); T.step(30); T.key('b', 'KeyB'); $('sbbsim').click(); click('[data-save="0"]');
  T.need(JSON.parse(localStorage.getItem('sw_battle_setups'))[0].units.some(u => u.id === 'grandinq'), 'the saved setup lost them');
  $('sbreplay').click(); T.step(10); T.need(enemies.filter(e => !e.dead && e.sbId === 'grandinq').length === 1, 'the replay lost them');
  // the story so far: Act I shows the Inquisitor and neither of the others
  fresh();
  const ids = ['order', 'last-lesson', 'finding', 'finding-day'];
  for (const h of ['jedi', 'mando', 'trooper']) localStorage.removeItem('sw_camp_' + h);
  localStorage.setItem('sw_camp_ch_jedi', JSON.stringify([...ids, 'refuge'])); GAME.startSandbox(); G.mode = 'play'; T.step(10);
  out.open = panel(() => Object.keys(names).filter(id => !document.querySelector(`[data-foe="${id}"]`).classList.contains('locked')));
  T.need(out.open.join() === 'inquisitor', 'open after the refuge: ' + out.open);
  return out;
};
for (const h of (process.env.HEROES || 'jedi,mando,trooper').split(',')){
  try { const page = await steppedPage(browser, h, errors); console.log('ok   ' + h + ' ' + JSON.stringify(await page.evaluate(run))); await page.close(); }
  catch(e){ bad++; console.log('FAIL ' + h + ': ' + e.message.split('\n')[0]); }
}
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nSANDBOX DUEL SMOKE: FAILED' : '\nSANDBOX DUEL SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);

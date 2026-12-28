// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// JAR'KAI'S SECOND SABER (data/saber-parts.js OFF_SABERS) on the BUILT game with the drawing off: a shoto unless the player picked the
// full length, what cuts is as long as what shows, both lock into the staff at one length, its follow-up still lands, and a
// co-op partner sees the one you carry.
//   npm run build && npm run smoke:shoto        (ONLY=solo|coop)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { coopPair, need } from '../coop-pair.mjs';

const ONLY = process.env.ONLY, errors = [];
let failed = false;
const near = (a, b, d = 0.02) => Math.abs(a - b) < d;
const part = async (name, run) => { try { console.log('ok   ' + name + ' ' + JSON.stringify(await run())); } catch(e){ failed = true; console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); } };
const wear = (id) => (page) => page.addInitScript((id) => { try { localStorage.setItem('sw_look', JSON.stringify(id ? { jedi: { offhand: id } } : {})); } catch(e){ /* no storage: the default */ } }, id);
// how long the off blade shows and cuts, against the main one
const measure = () => { const P = GAME.player, V = P.group.position.constructor, a = new V(), b = new V(), O = P.offSaber, tip = (o) => o.position.y + 0.775 * o.scale.y;
  const cuts = GAME.duel.offBladeSegment(a, b) ? P.offSaber.root.worldToLocal(b.clone()).y : null;
  return { shows: O.node.visible, share: O.blade.scale.y / P.blade.blade.scale.y, tip: tip(O.blade), cuts, base: O.blade.position.y - 0.775 * O.blade.scale.y }; };

if (ONLY !== 'coop'){
  const browser = await launchSimBrowser();
  for (const [pick, share] of [[null, 0.66], ['shoto', 0.66], ['full', 1]]) await part('solo ' + (pick || 'as it comes'), async () => {
    const page = await steppedPage(browser, 'jedi', errors, wear(pick));
    const r = await page.evaluate(`(() => { const measure = ${measure}; const { G, player: P } = GAME, out = {};
      const stand = (id) => { G.stanceCd = 0; GAME.switchStance(id); T.step(60); };
      GAME.setLoadout(['jarkai', 'staff', null]); GAME.switchStance('jarkai', true); G.sandboxGod = true; T.step(30); if (P.unlit){ T.key('5'); T.step(60); }
      out.held = measure(); G.stanceCd = 0; GAME.switchStance('staff'); for (let i = 0; i < 30; i++){ T.step(1); const m = measure(); if (m.shows) out.joining = m; } T.step(60); stand('jarkai'); out.split = measure();
      GAME.sandboxClear && GAME.sandboxClear(); GAME.spawnEnemy('grunt', P.group.position.clone().setZ(P.group.position.z + 2)); const e = GAME.enemies.at(-1); e.maxHp = e.hp = 1e5; T.step(60); out.off = 0;
      for (let i = 0; i < 8; i++){ T.by(e, 1.4); let sw = null; T.press(3); T.step(45, () => { if (P.swing) sw = P.swing; }); if (sw && sw.offCut && sw.offCut.has(e)) out.off++; }
      return out; })()`);
    await page.close();
    for (const k of ['held', 'split']){ need(r[k].shows, 'no second saber ' + k); need(near(r[k].share, share), `${k}: ${r[k].share.toFixed(2)} of the first, not ${share}`); need(near(r[k].tip, r[k].cuts, 0.08), `${k}: it shows ${r[k].tip.toFixed(2)} m and cuts ${r[k].cuts.toFixed(2)}`); need(near(r[k].base, 0.17), k + ': it has left its emitter'); }
    need(near(r.joining.share, 1), 'the two halves of the staff are not one length: ' + r.joining.share.toFixed(2));
    need(r.off >= 3, 'its follow-up landed in ' + r.off + ' of 8 cuts');
    return { share: +r.held.share.toFixed(2), landed: r.off + '/8' };
  });
  await browser.close();
}
if (ONLY !== 'solo'){
  const pair = await coopPair({ port: +(process.env.PEER_PORT || 9127), errors, missions: ['warcamp'] });
  await part('coop', async () => {
    await pair.start('warcamp', 1, ['jedi', 'jedi']);
    const { host, guest, until } = pair;
    await host.evaluate(() => { localStorage.setItem('sw_look', JSON.stringify({ jedi: { offhand: 'full' } })); });   // (the picks go over again every few beats)
    for (const p of [host, guest]) await p.evaluate(() => { GAME.setLoadout(['jarkai', null, null]); GAME.switchStance('jarkai', true); if (GAME.player.unlit) document.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true })); });
    const sees = (len) => `(() => { for (let s = 0; s < 4; s++){ const m = (GAME.partnerMate(s) || {}).puppet; if (m && m.offSaber && m.offSaber.node.visible && Math.abs(m.offSaber.blade.scale.y - ${len}) < 0.02) return true; } return false; })()`;
    await until(host, sees(0.66), 20, 'the host seeing a shoto'); await until(guest, sees(1), 20, 'the guest seeing a full blade');
    return { host: 'sees a shoto', guest: 'sees a full length' };
  });
  await pair.close();
}
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
process.exit(failed || errors.length ? 1 : 0);

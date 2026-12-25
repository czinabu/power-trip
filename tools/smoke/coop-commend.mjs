// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP COMMENDATIONS SMOKE TEST (game/commendations.js, ui/commendations-ui.js): on the BUILT game with the drawing off,
//   · mission   two players: the host gets the guest back up and the guest does the shooting. Both results screens say the same
//               of each, the guest presses THANK, the host sees it and keeps it, and a friend who leaves can't be thanked
//   · chapter   a campaign chapter closes: the lines are on the upgrade page, or on the next chapter's card if it had nothing to upgrade
// ONLY=mission runs just that; PEER_PORT=… the signalling port (to run two copies side by side).
// (A Survival run's end, and thanks from one guest to another: tools/smoke/coop-four.mjs)
//   npm run build && npm run smoke:coop-commend
import { coopPair, need } from '../coop-pair.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, errors = [];
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9064), errors, install: () => {
  C.fall = () => { C.tough = false; const { player } = GAME; player.hp = 1; player.iframes = 0; GAME.hurtPlayer(9999, null, { unblockable: true }); };
  // the lines as this screen has them, whoever is reading: who, what for, how much
  C.lines = () => { const s = GAME.commend.sheetNow(); return s && s.rows.map(r => [r.slot, r.k, r.n]).sort((a, b) => a[0] - b[0]); };
  C.box = (where) => { const b = document.querySelector(where + ' .cm-box'); return b && b.isConnected ? b.innerText.replace(/\s+/g, ' ') : ''; };
} });
const { until } = pair, same = (a) => a.every(x => JSON.stringify(x) === JSON.stringify(a[0]));
const together = (p) => until(p, () => [...GAME.commend.tallyNow().with.values()].filter(s => s > 5.5).length >= GAME.partnerInfo().all.length, 40, 'the players having been in it together');

const PLAYS = {
  mission: async () => {
    await pair.start('refuge', 0, ['jedi', 'trooper']); const { host, guest } = pair;
    await together(host); await together(guest);
    // the guest goes down, and the host stands over them until they are up
    await guest.evaluate(() => C.fall()); await until(guest, () => !!GAME.player.downed, 5, 'the guest going down');
    await pair.each(host, '() => { const p = GAME.partnerMate(1).pos; C.put(p.x, p.z + 1); }');
    await until(guest, () => !GAME.player.downed, 15, 'the guest being got up'); await guest.evaluate(() => { C.tough = true; }); await pair.each(host, null);
    await until(host, () => GAME.commend.tallyNow().up[1] === 1, 5, 'the host being told whose doing it was');
    // three foes for the guest, one for the host: each screen counts its own
    const before = await Promise.all([host, guest].map(p => p.evaluate(() => GAME.G.stats.kills)));
    const ids = await host.evaluate(() => { const q = C.P(); return [0, 1, 2, 3].map(i => { const at = q.clone(); at.x += i - 2; at.z -= 6; GAME.spawnEnemy('grunt', at); return GAME.enemies.at(-1); }).map(e => e.nid ?? (e.nid = 9000 + Math.floor(Math.random() * 1e4))); });
    await until(guest, `${JSON.stringify(ids)}.every(id => C.foe(id) && C.foe(id).state !== 'spawn')`, 20, 'the foes on the guest\'s screen');
    await guest.evaluate((ids) => ids.slice(0, 3).forEach(id => C.hit(C.foe(id), 900)), ids); await until(guest, `GAME.G.stats.kills >= ${before[1] + 3}`, 6, 'the guest\'s own kills being counted');
    need(await host.evaluate(() => GAME.G.stats.kills) === before[0], 'the host was given the guest\'s kills');
    for (let i = 0; i < 90 && !(await host.evaluate(() => GAME.G.mode === 'victory')); i++){ await host.evaluate(() => { if (GAME.G.cutscene) GAME.cutscene.skipScene(); C.clear(); if (GAME.missionState().o) GAME.skipObjective(); }); await host.waitForTimeout(200); }
    for (const p of [host, guest]) await until(p, () => /YOUR TEAM/.test(C.box('#runsummary')), 25, 'the team on the results');
    const lines = await Promise.all([host, guest].map(p => p.evaluate(() => C.lines()))); need(lines[0].length === 2 && same(lines), 'the two screens differ: ' + JSON.stringify(lines)); need(lines[0][0][1] === 'up', 'the host got them up, and is told ' + JSON.stringify(lines[0]));
    const says = await guest.evaluate(() => C.box('#runsummary')); need(/Got you back up/.test(says), 'the guest reads: ' + says);
    // the first press only shows what the run paid, all at once
    await guest.waitForFunction(() => !document.querySelector('.rs-pay.hold, .rs-pay.go'), null, { timeout: 20000, polling: 100 });
    await guest.evaluate(() => document.querySelector('.cm-box [data-thank="0"]').click());
    await until(host, () => /thanks you/.test(C.box('#runsummary')), 6, 'the thanks on the host\'s line');
    need(await guest.evaluate(() => /THANKED/.test(C.box('#runsummary')) && !document.querySelector('.cm-box [data-thank]')), 'the guest can thank them again');
    const kept = await host.evaluate(() => ({ p: GAME.PROFILE.profileOf('jedi').thanks, tile: GAME.commend.tile('jedi') })); need(kept.p && kept.p.length === 1 && /You got them back up/.test(kept.tile), 'what the host keeps: ' + JSON.stringify(kept));
    need(await host.evaluate(() => !!document.querySelector('.cm-box [data-thank="1"]')), 'the host has nobody to thank'); await guest.evaluate(() => document.getElementById('coopleave').click());
    await until(host, () => !document.querySelector('.cm-box [data-thank]'), 15, 'the button of a friend who left going'); need(await host.evaluate(() => C.lines().length === 2), 'their line went with them');
    await pair.part(); return says;
  },
  chapter: async () => {
    await pair.start('refuge', 0, ['mando', 'trooper']); const { host, guest } = pair;
    await host.evaluate(() => { GAME.startCampaign(); GAME.G.mode = 'play'; });
    await guest.evaluate(() => Object.assign(GAME.G, { coopGuest: false, coopWasGuest: true, mode: 'play', chapter: 0 }));
    await until(host, () => GAME.G.chapter >= 0 && !!GAME.missionState().o, 40, 'the chapter beginning'); await until(guest, () => GAME.G.coopGuest && GAME.G.chapter >= 0 && !!GAME.missionState().o, 40, 'the guest following into it');
    await together(host); await together(guest);
    for (let i = 0; i < 80 && !(await host.evaluate(() => /aftermath|chapterdone/.test(GAME.shared.levelPhase))); i++){ await host.evaluate(() => { if (GAME.G.cutscene) GAME.cutscene.skipScene(); if (GAME.missionState().o) GAME.skipObjective(); }); await host.waitForTimeout(250); }
    // the host has a point to spend, so their upgrade page comes up; the guest has nothing, and reads it on the next chapter's card
    await host.evaluate(() => { GAME.G.skillPoints = 2; });
    const look = (where) => `(() => { for (const s of ['#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#armory.open [data-go]']){ const b = document.querySelector(s); if (b) b.click(); } if (GAME.G.cutscene) GAME.cutscene.skipScene(); return C.box('${where}'); })()`;   // (not pair.until: it presses the card away)
    const says = [];
    for (const [p, where] of [[host, '#skilltree'], [guest, '#chapcard']]){
      let got = ''; for (const t0 = Date.now(); !/YOUR TEAM.*THANK/.test(got) && Date.now() - t0 < 45000;){ for (const o of [host, guest]) if (o !== p) await o.evaluate(look('none')); got = await p.evaluate(look(where)); await p.waitForTimeout(80); }
      need(/YOUR TEAM.*THANK/.test(got), 'no lines at ' + where + ': ' + JSON.stringify(got) + ' ' + await p.evaluate(() => JSON.stringify([GAME.G.chapter, GAME.shared.levelPhase, GAME.commend.lastSheet()?.key]))); says.push(got);
      if (p === host) await p.evaluate(() => document.getElementById('continueBtn').click());
    }
    await guest.evaluate(() => document.querySelector('#chapcard .cm-box [data-thank]').click()); for (const t0 = Date.now(); !(await host.evaluate(() => (GAME.PROFILE.profileOf('mando').thanks || []).length)) && Date.now() - t0 < 6000;) await host.waitForTimeout(80);
    need(await host.evaluate(() => (GAME.PROFILE.profileOf('mando').thanks || []).length === 1 && /FINDING|FOUNDLING|THE /i.test(GAME.commend.tile('mando'))), 'the thanks from the card not kept');
    await pair.part(); return says[1];
  },
};
let failed = false;
for (const id in PLAYS){
  if (ONLY && !ONLY.includes(id)) continue;
  try { console.log('ok   ' + id + ': ' + await PLAYS[id]()); } catch(e){ failed = true; console.log('FAIL ' + id + ': ' + e.message); await pair.part(); }
}
await pair.close();
if (errors.length){ failed = true; console.log('errors on the pages:\n' + [...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'COOP COMMEND FAILED' : 'COOP COMMEND OK'); process.exit(failed ? 1 : 0);

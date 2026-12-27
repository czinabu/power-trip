// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST BLOW FOR TWO: a final boss beaten in a shared campaign (boss/last-blow.js), on the BUILT game with the drawing off.
// A Jedi hosts the story's last chapter with a Mandalorian in it, and Darth Vexis goes down on his knees on both screens:
//   strike   both are asked what becomes of him, then the GUEST walks up and ends it: the same ending on both. The host was on the
//            upgrade page as he fell, and holds nobody up
//   spare    both pick mercy: nobody strikes, and he lives on both screens
//   handoff  the host leaves him kneeling: the guest has the room now, he is on his knees again there, and it ends him
//   npm run build && npm run smoke:coop-lastblow [strike|spare|handoff]

import { bossPair, need } from '../boss-pair.mjs';

const R = await bossPair(+(process.env.PEER_PORT || 9051)), { pages, errors, until, atTheThrone } = R;
const stage = (s) => `GAME.lastBlowState() && GAME.lastBlowState().stage === '${s}'`;

// he is beaten: on his knees on both screens, out of the fight, and nobody has won anything yet
async function beaten({ host, guest }){
  await host.evaluate(() => GAME.finaleMove('defeat', 3));
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, stage('wait'), 40, 'Vexis on his knees on the ' + n);
  need(await guest.evaluate(() => GAME.finale && GAME.finale.beaten && !GAME.finale.dead && GAME.G.mode === 'play'), 'the guest\'s fight ended before the last blow');
}
async function bothPick(pages, key){
  for (const [p, n] of [[pages.host, 'host'], [pages.guest, 'guest']]){
    await until(p, () => !!document.querySelector('#chapcard.open .cc-choice'), 30, 'the ' + n + ' being asked what becomes of him');
    need(await p.evaluate((k) => { const o = document.querySelector('#chapcard.open [data-go="' + k + '"]'); if (o) o.click(); return !!o; }, key), 'no ' + key + ' on the ' + n + '\'s card');
  }
  for (const p of [pages.host, pages.guest]) await until(p, () => { const b = document.querySelector('#chapcard.open [data-go="go"], #chapcard.open .gv-go'); if (b) b.click(); return !document.querySelector('#chapcard.open'); }, 40, 'the group\'s pick settling');
}
const strike = async (page) => {   // up to him, and one press
  await until(page, () => { const e = GAME.finale, p = GAME.player.group.position, q = e && e.group.position; if (!e) return false;
    p.set(q.x + Math.sin(e.group.rotation.y) * 2.3, p.y, q.z + Math.cos(e.group.rotation.y) * 2.3); GAME.G.yaw = Math.atan2(q.x - p.x, q.z - p.z);
    return document.getElementById('lastblowp').classList.contains('on') && GAME.lastBlowState().up > 1; }, 30, 'the prompt');
  for (const type of ['mousedown', 'mouseup']) await page.evaluate((type) => document.dispatchEvent(new MouseEvent(type, { button: 0, bubbles: true })), type);
};
const wonBoth = async (pages, ending) => {
  for (const [p, n] of Object.entries(pages).map(([k, p]) => [p, k])){
    // (the story ends in one you play, game/dawn.js: gone past, on both screens. smoke:coop-ilsa plays it)
    await until(p, () => { const D = GAME.dawn; if (!GAME.G.coopGuest && D.state().st === D.WALK) D.begin(); if (!GAME.G.coopGuest && GAME.hand.state().id === 'dawn') GAME.hand.finish(); return GAME.G.mode === 'victory'; }, 90, 'the ' + n + '\'s victory');
    const s = await p.evaluate(() => GAME.G.story && GAME.G.story.vexis);
    need(s === ending, 'the ' + n + '\'s story says ' + s + ', not ' + ending);
  }
};

const CASES = {
  async strike(){
    const P = await atTheThrone();
    await P.host.evaluate(() => { const q = GAME.finale.group.position; GAME.player.group.position.set(q.x, 0, q.z + 4); GAME.G.skillSelect = true; });   // (near enough for a shot of it)
    await beaten(P); await P.host.evaluate(() => { GAME.G.skillSelect = false; });
    await bothPick(P, 'ended');
    await until(P.guest, () => GAME.lastBlowState() && GAME.lastBlowState().armed, 20, 'the guest being told he can be ended');
    need(!(await P.guest.evaluate(() => GAME.lastBlowState().can.spare)), 'the guest was offered mercy after the vote');
    await strike(P.guest);
    await until(P.host, () => { const s = GAME.lastBlowState(); return !s || s.stage === 'fell' || s.stage === 'over'; }, 15, 'the guest\'s blow reaching the host');
    await wonBoth(P, 'ended');
    return 'both chose his end, the guest\'s blow was the last one, and both stories say so';
  },
  async spare(){
    const P = await atTheThrone(); await beaten(P);
    await bothPick(P, 'vael');
    for (const [p, n] of [[P.host, 'host'], [P.guest, 'guest']]) await until(p, () => { const s = GAME.lastBlowState(); return !s || s.stage === 'spare' || s.stage === 'over'; }, 15, 'the ' + n + ' sparing him');
    await wonBoth(P, 'vael');
    return 'both chose mercy: no blow, and he lives in both stories';
  },
  async handoff(){
    const P = await atTheThrone(); await beaten(P);
    await until(P.guest, () => !!document.querySelector('#chapcard.open .cc-choice'), 30, 'the guest being asked');
    const was = await P.guest.evaluate(() => { const p = GAME.finale.group.position; return [p.x, p.z]; });
    await P.host.evaluate(() => document.getElementById('coopleave').click()); delete pages.host;
    await until(P.guest, () => !GAME.G.coopGuest && !!GAME.finale && !GAME.finale.net, 60, 'the guest having the fight');
    const now = await P.guest.evaluate(() => { const p = GAME.finale.group.position; return [p.x, p.z]; });
    need(Math.hypot(now[0] - was[0], now[1] - was[1]) < 1.5, 'he is kneeling somewhere else: ' + was + ' and now ' + now);
    // (the card it already had is answered first, with nobody left to count it; then the end of him is this player's)
    await until(P.guest, () => { const o = document.querySelector('#chapcard.open [data-go="ended"], #chapcard.open [data-go="go"]'); if (o) o.click(); const s = GAME.lastBlowState(); return s && s.stage === 'wait' && s.armed && !document.querySelector('#chapcard.open'); }, 60, 'him on his knees again there');
    need(await P.guest.evaluate(() => GAME.finale.beaten && GAME.finale.fin.phase === 3), 'he came back to fight');
    await strike(P.guest);
    await wonBoth({ guest: P.guest }, 'ended');
    return 'the host left him kneeling, and the guest ended it';
  },
};
const only = process.argv.slice(2).filter(k => CASES[k]);
for (const k of only.length ? only : Object.keys(CASES)){
  try { console.log('ok   ' + k + ': ' + await CASES[k]()); } catch(e){ errors.push(k + ': ' + e.message); }
  if (errors.length) break;
}
await R.close();
if (errors.length){ console.error('\nCO-OP LAST BLOW FAILED:\n' + [...new Set(errors)].slice(0, 20).join('\n')); process.exit(1); }
console.log('\nthe last blow holds for two');
process.exit(0);

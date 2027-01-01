// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HELD STRIKE FOR TWO (src/game/held-strike.js), on the BUILT game with the drawing off. A Jedi hosts Tarn's trial with a Mandalorian
// in it, and the blow that beats him is stopped short on both screens:
//   guest    the guest's blow: it is their knife at his neck, both are asked, both say kill, and he is dead on both
//   spare    the host's blow: both let him live
//   npm run build && npm run smoke:coop-held [guest|spare]   (each starts its own pair, so two can run side by side on their own PEER_PORT)
import { bossPair, need } from '../boss-pair.mjs';

const R = await bossPair(+(process.env.PEER_PORT || 9087)), { errors, until, atTheThrone } = R;
const both = (P) => [[P.host, 'host'], [P.guest, 'guest']];
const stage = (...s) => `GAME.heldState() && ${JSON.stringify(s)}.includes(GAME.heldState().stage)`;

// that player walks up to him and lands the blow that beats him
async function beat(P, page, name){
  const at = `(() => { const e = GAME.enemies.find(e => e.named || e.champion); if (!e) return false; const p = GAME.player.group.position, q = e.group.position, a = Math.atan2(p.x - q.x, p.z - q.z); p.set(q.x + Math.sin(a) * 2, q.y, q.z + Math.cos(a) * 2); GAME.G.yaw = Math.atan2(q.x - p.x, q.z - p.z); return true; })()`;
  await until(page, at, 20, 'him in front of the ' + name);
  await until(page, `(() => { if (GAME.heldState()) return true; const e = GAME.enemies.find(e => e.named || e.champion); if (!e) return false; ${at}; GAME.damageEnemy(e, 99999, GAME.player.group.position.clone().set(0, 0, 1), 1, false, false, { melee: true }); return !!GAME.heldState(); })()`, 30, 'the ' + name + '\'s winning blow');
  for (const [p, n] of both(P)) await until(p, () => !!GAME.heldState(), 15, 'him beaten on the ' + n);
  need(await page.evaluate(() => GAME.heldState().mine), 'it isn\'t the ' + name + '\'s to end');
  need(!(await (page === P.host ? P.guest : P.host).evaluate(() => GAME.heldState().mine)), 'it is both of theirs');
  for (const [p, n] of both(P)) await until(p, stage('hold', 'give', 'ask'), 30, 'the blow held on the ' + n);
  need(await P.host.evaluate(() => { const e = GAME.enemies.find(e => e.named || e.champion); return e && !e.dead && e.hp > 0; }), 'the blow killed him');
}
async function pick(P, key){
  for (const [p, n] of both(P)){
    await until(p, () => !!document.querySelector('#chapcard.open .cc-choice'), 40, 'the ' + n + ' being asked');
    need(await p.evaluate((k) => { const o = document.querySelector('#chapcard.open [data-go="' + k + '"]'); if (o) o.click(); return !!o; }, key), 'no ' + key + ' on the ' + n + '\'s card');
  }
  for (const [p] of both(P)) await until(p, () => { const b = document.querySelector('#chapcard.open [data-go="go"], #chapcard.open .go'); if (b) b.click(); return !document.querySelector('#chapcard.open'); }, 40, 'the group\'s pick settling');
}
async function ended(P, key){
  for (const [p, n] of both(P)){
    await until(p, () => !GAME.heldState(), 30, 'the ' + n + ' letting go of it');
    need(!(await p.evaluate(() => document.body.classList.contains('lastblow') || GAME.shared.sceneAsk)), 'something of it is left on the ' + n + '\'s screen');
    await until(p, `GAME.G.story && GAME.G.story.tarn === '${key}'`, 20, 'the ' + n + '\'s story saying ' + key);
  }
  await until(P.host, () => GAME.missionState().won || GAME.shared.levelPhase !== 'mission', 40, 'the trial being won');
}
const CASES = {
  async guest(){ const P = await atTheThrone({ named: true, chapter: 'trial-first' }); await beat(P, P.guest, 'guest'); await pick(P, 'struck'); await ended(P, 'struck'); return 'the guest\'s knife stopped short, both chose, and he died on both screens'; },
  async spare(){ const P = await atTheThrone({ named: true, chapter: 'trial-first' }); await beat(P, P.host, 'host'); await pick(P, 'spared'); await ended(P, 'spared'); return 'the host\'s blade stopped short, both chose, and he lives in both stories'; },
};
const only = process.argv.slice(2).filter(k => CASES[k]);
for (const k of only.length ? only : Object.keys(CASES)){
  try { console.log('ok   ' + k + ': ' + await CASES[k]()); } catch(e){ errors.push(k + ': ' + e.message); }
  if (errors.length) break;
}
await R.close();
if (errors.length){ console.error('\nCO-OP HELD STRIKE FAILED:\n' + [...new Set(errors)].slice(0, 20).join('\n')); process.exit(1); }
console.log('\nthe held strike holds for two');
process.exit(0);

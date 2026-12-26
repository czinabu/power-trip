// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DARTH VEXIS FOR TWO: what only his fight has (boss/vexis-finale.js), in a shared campaign, on the BUILT game with the drawing
// off (tools/boss-pair.mjs). A Jedi hosts the story's last chapter:
//   carry    his last storm is on the PARTNER, a Jedi too: they walk it in on their own screen, and on both it goes back into him.
//            (Right up against him as each phase ends, they are clear of him with their blade in every staged shot they are shown)
//   leaves   ...and in the middle of it they leave: he takes up his blade again, and the host can finish him
//   handoff  ...or the host does: the partner has the fight now, from phase III, in the hall as it was, and can walk
//   late     somebody comes in during phase III: the stone that is down is down on their screen too, and the lights are out
//   drops    ...and their link drops: he is theirs alone until they are back, and then the host's again, in the same hall
//   npm run build && npm run smoke:coop-vexis [carry|leaves|handoff|late|drops]

import { bossPair, need } from '../boss-pair.mjs';
import { bladeKit } from '../boss-page.mjs';

const R = await bossPair(+(process.env.PEER_PORT || 9061)), { pages, errors, until, atTheThrone } = R;
const both = (P) => [[P.host, 'host'], [P.guest, 'guest']];
const storming = (at) => `(() => { const s = GAME.vexisStorm.stormInfo(); return !!s && s.at === '${at}'; })()`;
const waits = `GAME.lastBlowState() && GAME.lastBlowState().stage === 'wait'`;
const room = () => ({ up: GAME.vexisRoom.roomPillars().map(p => p.at === 'up' ? 'up' : p.at === 'down' ? 'down' : 'moving').join(), stones: GAME.solids.filter(c => c.fallen).length, dark: GAME.atmos.MOOD.k });

// into phase p by the blow that takes him there, and the stone it brings down on the floor
async function turn(host, p){
  await host.evaluate((p) => { const e = GAME.finale; GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = Math.min(e.hp, Math.ceil(e.maxHp * e.fin.def.phaseAt[p - 2])); }, p);
  await until(host, `GAME.finale.fin.phase === ${p} && !(GAME.finale.fin.sig && GAME.finale.fin.sig.id === 'beat') && !GAME.vexisRoom.roomPillars().some(p => p.at === 'crack' || p.at === 'tip')`, 30, 'phase ' + p);
}
// his last storm, pouring on the partner, who has their guard up and walks into it
async function onTheGuest(){
  const P = await atTheThrone({ guest: 'jedi' });
  for (const [p] of both(P)) await p.evaluate(() => { window.saw = {}; setInterval(() => { const s = GAME.vexisStorm.stormInfo(); if (s){ saw[s.at] = true; saw.s = Math.min(saw.s ?? 99, s.s); } }, 20); });
  await P.guest.evaluate(bladeKit);
  await P.guest.evaluate(() => { const { KC } = GAME.killcam, p = GAME.player.group.position; saw.near = 99; saw.shown = 0; window.closeIn = true; GAME.switchStance('shiicho', true);
    setInterval(() => { const e = GAME.finale; if (!e || !window.closeIn) return; const q = e.group.position; if (KC.w){ saw.shown++; saw.near = Math.min(saw.near, bladeGap(e)); } else if (!GAME.killcam.on()){ p.set(q.x, p.y, q.z + 1.4); GAME.G.yaw = GAME.player.faceYaw = Math.PI; } }, 20); });
  await turn(P.host, 2); await turn(P.host, 3); await P.guest.evaluate(() => { window.closeIn = false; });
  await P.guest.evaluate(() => { document.dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', bubbles: true })); });
  await P.host.evaluate(() => { const e = GAME.finale, p = GAME.heroes.find(p => !p.local); GAME.finaleMove(null); e.fin.queue.length = 0; e.pick = () => p.here ? p : GAME.heroes.find(q => q.local); e.hero = p; e.hp = e.hpFloor; });
  for (const [p, n] of both(P)) await until(p, storming('pour'), 20, 'his last storm on the ' + n + '\'s screen');
  need(await P.guest.evaluate(() => GAME.vexisStorm.stormInfo().mine) && !(await P.host.evaluate(() => GAME.vexisStorm.stormInfo().mine)), 'the storm is not on the partner');
  return P;
}
const sameHall = async (P) => { const h = await P.host.evaluate(room), g = await P.guest.evaluate(room); need(g.up === h.up && g.stones === h.stones, 'the host has ' + JSON.stringify(h) + ' and they have ' + JSON.stringify(g)); };
const leave = async (P, who) => { await P[who].evaluate(() => document.getElementById('coopleave').click()); delete pages[who]; };

const CASES = {
  async carry(){
    const P = await onTheGuest();
    for (const [p, n] of both(P)){ await until(p, waits, 40, 'Vexis on his knees on the ' + n + '\'s screen'); need(await p.evaluate(() => saw.back && !GAME.vexisStorm.stormInfo() && GAME.player.stormMove === undefined), 'on the ' + n + '\'s screen it did not go back into him, or some of it is left: ' + JSON.stringify(await p.evaluate(() => saw))); }
    need(await P.guest.evaluate(() => saw.s < 3), 'he fell before they had walked into it');
    const near = await P.guest.evaluate(() => [saw.shown, saw.near]); need(near[0] > 20 && near[1] > 1.1, 'in the shots of his two turns on the partner\'s screen their blade came ' + near[1].toFixed(2) + ' m from the middle of him (' + near[0] + ' looks)');
    return 'the partner walked it back into him, and both saw it';
  },
  async leaves(){
    const P = await onTheGuest(); await P.host.waitForTimeout(800); await leave(P, 'guest');
    await until(P.host, () => !GAME.vexisStorm.stormInfo() && !GAME.finale.unlit && GAME.finale.group.userData.saber.visible, 20, 'the storm ending with nobody in it');
    need(await P.host.evaluate(() => !GAME.finale.fin.over && GAME.finale.hpFloor <= 1), 'he cannot be finished now');
    await until(P.host, () => { const e = GAME.finale; GAME.finaleMove(null); GAME.damageEnemy(e, 60, null, 0); return e.fin.over; }, 30, 'the host finishing him'); await until(P.host, waits, 20, 'Vexis on his knees');
    return 'they left in the middle of it, and the host finished him';
  },
  async handoff(){
    const P = await onTheGuest(), was = await P.guest.evaluate(room); await P.host.waitForTimeout(800); await leave(P, 'host');
    await until(P.guest, () => !GAME.G.coopGuest && !!GAME.finale && !GAME.finale.net, 60, 'the partner having the fight');
    await until(P.guest, () => GAME.atmos.MOOD.k > 0.98, 20, 'the dark');
    const now = await P.guest.evaluate(room); need(now.up === was.up, 'the pillars were ' + was.up + ' and now ' + now.up); need(was.up.includes('down'), 'no pillar had come down');
    need(await P.guest.evaluate(() => GAME.finale.fin.phase === 3 && !GAME.finale.fin.over && !GAME.vexisStorm.stormInfo() && GAME.player.stormMove === undefined && !GAME.finale.unlit), 'something of the old storm is left');
    await P.guest.evaluate(() => GAME.finaleMove('defeat')); await until(P.guest, waits, 20, 'Vexis on his knees there');
    return 'the host left in the middle of it, and the partner fights on in the same hall';
  },
  async late(){
    const P = await atTheThrone({ before: async (host) => { await turn(host, 2); await turn(host, 3); } }), h = await P.host.evaluate(room);
    need(h.up.includes('down'), 'no pillar had come down: ' + h.up);
    await until(P.guest, () => GAME.atmos.MOOD.k > 0.98, 20, 'the dark on their screen');
    await sameHall(P); return 'they found ' + (await P.guest.evaluate(room)).up;
  },
  async drops(){
    const P = await atTheThrone(); await turn(P.host, 2); await turn(P.host, 3); await sameHall(P);
    // (they are back within about 3 s, sooner than a slow machine gets round to asking: their own page keeps watch)
    await P.guest.evaluate(() => { window.alone = false; setInterval(() => { if (!GAME.G.coopGuest && GAME.finale && !GAME.finale.net && GAME.finale.fin.phase === 3) window.alone = true; }, 20); GAME.coopDrop(); });
    await until(P.guest, () => window.alone, 20, 'Vexis still there with the link down');
    await until(P.guest, () => GAME.G.coopGuest && !!GAME.finale && GAME.finale.net && GAME.atmos.MOOD.k > 0.98, 60, 'the host\'s Vexis again');
    await sameHall(P); need(await P.guest.evaluate(() => GAME.enemies.filter(e => e.fin || e.finId).length === 1), 'there are two of him');
    return 'he fought on while they were cut off, and is the host\'s again';
  },
};
const only = process.argv.slice(2).filter(k => CASES[k]);
for (const k of only.length ? only : Object.keys(CASES)){
  try { console.log('ok   ' + k + ': ' + await CASES[k]()); } catch(e){ errors.push(k + ': ' + e.message); }
  if (errors.length) break;
}
await R.close();
if (errors.length){ console.error('\nCO-OP VEXIS FAILED:\n' + [...new Set(errors)].slice(0, 20).join('\n')); process.exit(1); }
console.log('\nhis fight holds for two');
process.exit(0);

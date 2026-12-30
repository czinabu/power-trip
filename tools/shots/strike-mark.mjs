// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STRIKE MARK (testing only), as you see it in play: a duellist makes each of its cuts at the hero, and the frame is taken
// near the end of the wind-up, with the real camera and the HUD.
//   npm run build && node tools/shots/strike-mark.mjs <out-dir>    (HERO=mando · FOE=acolyte · FORM=niman · CUTS=flatR,diagL · GUARD=1: the guard up · CUES=always: DUEL CUES · AT=0.2: s before it lands)
import { mkdirSync } from 'fs';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const out = process.argv[2] || 'out', errors = [], E = process.env;
const CUTS = (E.CUTS || 'flatR,diagR,overhead,diagL,flatL,riseL,sweepLo,riseR,thrust').split(',');
mkdirSync(out, { recursive: true });
const browser = await launchSimBrowser(), page = await steppedPage(browser, E.HERO || 'jedi', errors);
await page.setViewportSize({ width: 960, height: 540 });
await page.evaluate(({ foe, form, cues }) => {
  const { G, player: P } = GAME, V = P.group.position.constructor;
  window.dispatchEvent(new Event('resize')); G.sandboxGod = true; G.diff = 'knight'; G.guardRings = cues;
  for (const o of [...GAME.enemies]) o.dead = true; T.step(100); T.put(0, 0); G.yaw = 0;
  G.sbFoeForm = form; G.sbFoeRank = 'knight'; GAME.spawnEnemy(foe, new V(0, 0, 2.6), { plain: true });
  const e = window.__e = GAME.enemies.at(-1); e.hp = e.maxHp = 1e6; T.until(() => e.state !== 'spawn', 400);
}, { foe: E.FOE || 'acolyte', form: E.FORM || 'niman', cues: E.CUES || 'fading' });
await page.evaluate(() => { document.body.classList.remove('in-menu'); document.getElementById('overlay').style.display = 'none'; });
for (const cut of CUTS){
  const said = await page.evaluate(({ cut, guard, at }) => {
    const { G, player: P, duel, gfx } = GAME, e = __e, g = e.group, u = g.userData, a = u.staff || u.weaponArm, c = duel.FOE_CUTS[cut];
    const still = () => { P.lastHurt = G.gt; T.put(0, 0); G.yaw = 0; e.hp = e.maxHp; if (guard){ P.blockHeld = true; P.stam = 100; } };
    e.plan = null; e.state = 'recover'; e.st = 9; T.step(70, () => { still(); g.position.set(0, g.position.y, 2.6); g.rotation.y = Math.PI; e.st = 9; });
    const wu = e.t.windup * (c.fin ? 0.8 * c.wind : 1); e.state = 'windup'; e.wu = e.wuBase = e.st = wu; e.struck = false; e.troop = null;
    e.plan = { side: c.line, cut, c, feint: false, hold: 0, chain: 0, thrust: cut === 'thrust', n: 1, w0: u.staff ? [a.rotation.z, a.rotation.x] : [a.rotation.x, a.rotation.z, a.rotation.y], hitK: c.hitK || 0.5, swingMul: c.swing || 1, dmg: 1, fin: !!c.fin };
    T.until(() => { const m = duel.strikeMark(); return e.state !== 'windup' || (m && m.eta <= at); }, 200, () => { still(); return false; });
    __drawn(() => __frame()); const w = new P.group.position.constructor(); P.rig.head.getWorldPosition(w); return JSON.stringify({ ...duel.strikeMark(), head: w.y });
  }, { cut, guard: !!E.GUARD, at: +(E.AT || 0.2) });
  await page.screenshot({ path: path.join(out, cut + '.png') }); console.log(cut, said);
}
await browser.close(); for (const e of errors.slice(0, 5)) console.log('page error: ' + e);

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SOLO TEAM-UP SMOKE TEST (game/teamup.js) — the BUILT game stepped by hand, each hero in the sandbox with one squadmate:
// every move a squadmate has the other half of is offered when the fight sets it up and not before, holds steady, lands
// on one press of 4 without holstering, leaves the hero free to move, and then stays off the screen until it's ready again.
//   npm run build && npm run smoke:teamup        ONLY=jedi runs one hero
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

// [move, foe, where they stand (the hero at 0,0 looking down +z), what opens it up, the squadmate's place]
const KNOT = (z) => [[-1.5, z], [1.5, z], [-1, z + 2], [1.2, z + 2], [0, z + 1]];
const PLAYS = {
  jedi: [['pin', 'duelist', [[0, 6]], 'half', [3, -2]], ['backs', 'grunt', [[0, 3], [3, 0], [-3, 0], [0, -4]], '', [1.5, -1]]],
  mando: [['cross', 'brute', [[0, 7]], '', [0, 14]], ['mark', 'grunt', KNOT(12), '', [2, -1]]],
  trooper: [['sweep', 'grunt', KNOT(8), '', [3, 0]], ['barrage', 'grunt', KNOT(17), '', [3, 0]]],
};
const errors = [], browser = await launchSimBrowser();
await Promise.all(Object.keys(PLAYS).filter(h => !process.env.ONLY || process.env.ONLY === h).map(async (hero) => {
  const page = await steppedPage(browser, hero, errors);
  for (const play of PLAYS[hero]){
    try {
      console.log('ok   ' + hero + ' ' + play[0] + ': ' + await page.evaluate(([k, type, spots, open, mate]) => {
        const { G, player, enemies, squad } = GAME, info = () => GAME.teamup.info(), foes = [];
        const key = (t, k) => document.body.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true, cancelable: true }));
        T.clear(); T.step(60); G.yaw = 0; player.faceYaw = 0; T.put(0, 0); player.hp = 1000;
        while (squad.allies.length) squad.allies.pop().group.visible = false;
        squad.addSquadmate(T.P().clone().set(mate[0], 0, mate[1])); const a = squad.allies[0];
        for (const [x, z] of spots){ GAME.spawnEnemy(type, T.P().clone().set(x, 0, z)); const e = enemies.at(-1); e.hp = e.maxHp = 5000; e.dummy = true; e.home = { x, z }; foes.push([e, x, z]); }
        // everyone kept on their marks until the press
        const pose = () => { foes.forEach(([e, x, z]) => { e.group.position.x = x; e.group.position.z = z; }); a.group.position.x = mate[0]; a.group.position.z = mate[1]; a.hp = a.maxHp || 100; G.yaw = 0; player.faceYaw = 0; T.put(0, 0); };
        GAME.teamup.reset();
        if (open){ T.step(40, pose); T.need(!info().cand, k + ' was offered before the fight had set it up'); foes[0][0].hp = 2500; }
        T.need(T.until(() => info().cand && info().cand.k === k, 120, pose), k + ' was never offered: ' + JSON.stringify([info(), foes.map(f => [f[0].state, f[0].hp])]));
        let gaps = 0; T.step(120, () => { pose(); if (!info().cand) gaps++; }); T.need(!gaps, 'the offer flickered');
        const armed = !!player.holstered, hp = foes.map(f => f[0].hp), done = info().done;
        key('keydown', '4'); key('keyup', '4'); T.step(2); key('keydown', '4'); key('keyup', '4'); key('keydown', 'a');
        T.need(info().done === done + 1, 'the press was not taken'); const x0 = T.P().x;
        T.step(110); key('keyup', 'a');
        const hit = foes.filter((f, i) => f[0].dead || f[0].hp < hp[i] - 15).length; T.need(hit > 0, 'it hurt nobody');
        T.need(!!player.holstered === armed, 'the key holstered as well');
        T.need(k === 'pin' || Math.abs(T.P().x - x0) > 1.5, 'the hero was held in place');
        T.need(info().cd > 0 && !info().cand && !/on/.test(info().prompt), 'the wait for the next one should show nothing');
        return hit + ' of ' + foes.length + ' hit';
      }, play));
    } catch (e){ errors.push(hero + ' ' + play[0] + ': ' + e.message.split('\n')[0]); }
  }
}));
await browser.close();
if (errors.length){ console.error('FAIL solo team-ups\n' + errors.join('\n')); process.exit(1); }
process.exit(0);

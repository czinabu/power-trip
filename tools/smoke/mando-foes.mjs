// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE MANDALORIANS YOU FIGHT use Mandalorian arms (data/mando-foes.js, enemies/beskar.js), for two players on the BUILT game with
// the drawing off (tools/boss-pair.mjs). For Kael, Skye, Brakka and the Iron Warden: the weapon in hand is the same on both
// screens; every move of theirs starts, shows on the partner's screen, ends by itself and leaves nothing behind; what the cord, the
// fire and the rocket do reaches the partner they are aimed at; and left alone they use a gun or a gadget of their own accord.
//   npm run build && npm run smoke:mando-foes [hunter|ace|champion|warden]

import { bossPair, need } from '../boss-pair.mjs';

const R = await bossPair(+(process.env.PEER_PORT || 9078)), { errors, until } = R;
const FOES = {
  hunter:   { mission: 'trial-wall',    weapon: 'disruptor', moves: ['shot', 'cord'] },
  ace:      { mission: 'trial-acrobat', weapon: 'blasters',  moves: ['burst'] },
  champion: { mission: 'trial-knight',  weapon: 'repeater',  moves: ['spray', 'det'] },
  warden:   { mission: 'iron-road',     weapon: 'warspear',  moves: ['flame', 'rocket'] },
};
const REACHES = { cord: 7, flame: 3, rocket: 8 };   // m in front of it the partner stands, for the ones that must hurt them
const foe = `GAME.enemies.find(e => e.t.kit)`;
let ok = false;
try {
  for (const kit of process.argv[2] ? [process.argv[2]] : Object.keys(FOES)){
    const F = FOES[kit], { host, guest } = await R.atTheThrone({ host: 'mando', guest: 'mando', mission: F.mission, named: true });
    for (const [p, who] of [[host, 'host'], [guest, 'guest']]){
      const t = await p.evaluate(`(() => { const e = ${foe}; return e && [e.t.kit, e.t.weapon, e.gun, e.group.userData.model]; })()`);
      need(t && t[0] === kit && t[1] === F.weapon && t[2] && t[3] === 'mandalorian', kit + ' on the ' + who + '\'s screen is ' + JSON.stringify(t));
    }
    // (a mission entered at its duel starts its heroes at its own beginning: over to the foe)
    for (const [p, dx] of [[host, 0], [guest, 3]]) await p.evaluate(`(() => { const p = ${foe}.group.position; GAME.player.group.position.set(p.x + ${dx}, 0, p.z + 9); })()`);
    // (they fight of their own accord: one of the moves comes by itself, with the heroes standing off)
    await until(host, `(() => { const e = ${foe}, h = GAME.player.group.position, p = e.group.position; e.hp = e.maxHp; if (e.gm) return true;
      e.lungeCd = 9; GAME.G.yaw = Math.atan2(p.x - h.x, p.z - h.z);   // (looking at it: nothing is shot at a hero from behind their camera)
      if (e.state === 'chase' && Math.hypot(p.x - h.x, p.z - h.z) < 5) p.set(h.x + Math.sin(GAME.G.yaw) * 8, 0, h.z + Math.cos(GAME.G.yaw) * 8);
      return false; })()`, 60, kit + ' using any of it');
    await host.evaluate(`${foe}.gearCd = 99`);
    for (const id of F.moves){
      await until(host, `!${foe}.gm && ['chase', 'recover'].includes(${foe}.state)`, 40, kit + ' being done');
      const far = REACHES[id];
      if (far) await guest.evaluate(`(() => { const e = ${foe}, p = e.group.position, g = GAME.player.group.position; const a = Math.atan2(g.x - p.x, g.z - p.z); g.set(p.x + Math.sin(a) * ${far}, 0, p.z + Math.cos(a) * ${far}); window.__was = GAME.player.lastHurt; })()`);
      await guest.waitForTimeout(500);
      // it goes for the partner: hold that target through the move
      await host.evaluate(`(() => { const e = ${foe}; e.gearCd = 99; e.lungeCd = 99; e.pick = () => GAME.heroes.find(p => !p.local); e.hero = e.pick(); GAME.foeGear(e, '${id}'); })()`);
      await until(guest, `(() => { const e = ${foe}; return e.gv && e.gv.id === '${id}'; })()`, 15, 'the partner seeing ' + id);
      if (far) await until(guest, `GAME.player.lastHurt !== window.__was`, 20, id + ' reaching the partner');
      await until(host, `!${foe}.gm`, 20, id + ' ending');
      await until(guest, `(() => { const e = ${foe}; return !e.gv && !e.gearFire && !e.gearCord; })()`, 15, id + ' being put away on the partner\'s screen');
      console.log(kit + ': ' + id + ' ok');
    }
  }
  need(!errors.length, 'page errors: ' + errors.slice(0, 5).join(' · '));
  ok = true;
} catch(e){ console.error('FAIL:', e.message); if (errors.length) console.error(errors.slice(0, 5).join('\n')); }
await R.close();
console.log(ok ? 'MANDO FOES SMOKE OK' : 'MANDO FOES SMOKE FAILED');
process.exit(ok ? 0 : 1);

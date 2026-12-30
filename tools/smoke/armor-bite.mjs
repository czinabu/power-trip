// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A LIGHTSABER AGAINST ARMOUR (src/enemies/armor.js, src/data/armor-bite.js), on the BUILT game stepped by hand:
//   feel    robes and droids don't slow the blade, a trooper's plates do, and a trooper takes the same cut either way
//   brute   a light cut on the chest glances, one at the legs or a heavy goes through, and worn plates stop nothing
//   beskar  the chest turns the blade and throws it back; the legs, the back and a staggered foe don't
//   wood    wooden sabers know no armour
//   npm run build && npm run smoke:armor-bite       (ONLY=brute,beskar runs just those)
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const setup = () => {
  const { G, player, enemies } = GAME, KAEL = { model: 'mandalorian', color: 0x5f6e45, eye: 0xffb04a, cloth: 0x7b6b52 };
  GAME.setLoadout(['niman', null, null]); GAME.switchStance('niman', true); G.sandboxGod = true;
  /* one cut at one foe who stands still, not guarding. o: pitch the view's tilt, state his, heavy a held cut, hp his share of health, back: from behind */
  window.cutAt = (kind, o = {}) => {
    for (const e of enemies) if (e.maxHp > 9e4) e.hp = 1; T.clear(); T.step(50); T.put(0, 0); G.yaw = 0; const at = T.P().clone(); at.set(0, 0, 2.2);
    GAME.spawnEnemy(kind, at, { plain: true, arm: kind === 'brute' ? 'maul' : undefined, dress: o.beskar ? KAEL : undefined }); const e = enemies.at(-1); T.until(() => e.state !== 'spawn', 300);
    e.maxHp = 1e5; e.hp = 1e5 * (o.hp || 1); e.dp = null; e.aiHold = true; e.home = { x: 0, z: 2.2 };
    const hold = () => { if (!e.dead){ e.state = o.state || 'recover'; e.st = 2; } e.group.position.set(0, 0, 2.2); e.group.rotation.y = o.back ? 0 : Math.PI; G.pitch = o.pitch ?? 0.05; G.yaw = 0; };
    T.step(8, hold); player.comboStep = 0; player.stam = 100; player.lockTarget = null; const hp = e.hp; let sw = null, bite = 0, back = false;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', bubbles: true }));
    T.press(o.heavy ? 20 : 2); T.step(60, () => { hold(); const s = player.swing; if (s && (!sw || s === sw)){ sw = s; bite = Math.max(bite, s.bite || 0); if (s.recoil) back = true; } });
    document.dispatchEvent(new KeyboardEvent('keyup', { key: 'a', code: 'KeyA', bubbles: true }));
    const met = sw && sw.hitAt && sw.hitAt.get(e);
    T.need(e.hp < hp, kind + ' ' + JSON.stringify(o) + ': the cut never landed');
    return { dmg: hp - e.hp, bite, back, zone: met && met.zone, h: sw.h };
  };
};
const PARTS = {
  feel: () => {
    const robe = cutAt('acolyte'), droid = cutAt('duelist'), plate = cutAt('grunt');
    T.need(robe.bite === 0 && droid.bite === 0, 'robes or droids slow the blade: ' + robe.bite + ', ' + droid.bite); T.need(plate.bite > 0.02 && plate.bite < 0.08, 'a trooper drags it for ' + plate.bite.toFixed(3) + ' s');
    T.need(Math.abs(plate.dmg - robe.dmg) < robe.dmg * 0.02 && !plate.back, 'his armour saves him: ' + plate.dmg.toFixed(1) + ' against ' + robe.dmg.toFixed(1)); T.note('a trooper drags the blade for ' + plate.bite.toFixed(3) + ' s');
  },
  brute: () => {
    const chest = cutAt('brute'), legs = cutAt('brute', { pitch: 0.45 }), heavy = cutAt('brute', { heavy: true }), worn = cutAt('brute', { hp: 0.4 }), back = cutAt('brute', { back: true });
    T.note('chest ' + chest.dmg.toFixed(0) + ', legs ' + legs.dmg.toFixed(0) + ', heavy ' + heavy.dmg.toFixed(0) + ', worn ' + worn.dmg.toFixed(0) + ', back ' + back.dmg.toFixed(0));
    T.need(chest.dmg < worn.dmg * 0.75, 'the plates turn nothing aside'); T.need(legs.dmg > worn.dmg * 1.1 && back.dmg > worn.dmg * 1.1, 'no gap at the legs or the back'); T.need(heavy.dmg > worn.dmg * 1.3, 'a heavy glances'); T.need(!chest.back, 'the plates threw the blade back');
  },
  beskar: () => {
    const chest = cutAt('duelist', { beskar: true }), legs = cutAt('duelist', { beskar: true, pitch: 0.45 }), back = cutAt('duelist', { beskar: true, back: true });
    T.note('chest ' + chest.dmg.toFixed(0) + ', legs ' + legs.dmg.toFixed(0) + ', back ' + back.dmg.toFixed(0));
    T.need(chest.back, 'beskar did not throw the blade back'); T.need(!legs.back && !back.back, 'a gap threw the blade back: legs ' + JSON.stringify(legs) + ', back ' + JSON.stringify(back)); T.need(legs.dmg > chest.dmg * 3 && back.dmg > chest.dmg * 3, 'the gaps are worth too little');
  },
  wood: () => {
    GAME.wood.setWood(true); const b = cutAt('duelist', { beskar: true }); GAME.wood.setWood(false); T.need(!b.back, 'a wooden saber rang off beskar');
  },
};
const errors = [], browser = await launchSimBrowser(), jobs = Object.keys(PARTS).filter(k => !process.env.ONLY || process.env.ONLY.split(',').includes(k)); let failed = false;
await Promise.all([0, 1].map(async () => {
  while (jobs.length){
    const part = jobs.shift(), page = await steppedPage(browser, 'jedi', errors); await page.evaluate(setup);
    const why = await page.evaluate(`(() => { try { (${PARTS[part]})(); return ''; } catch(e){ return e.message; } })()`);
    console.log((why ? '✗ ' : '✓ ') + part + (why ? ': ' + why : '') + '\n   ' + await page.evaluate(() => T.notes.join(' · '))); if (why) failed = true; await page.close();
  }
}));
await browser.close();
if (errors.length){ console.log('errors:\n' + [...new Set(errors)].slice(0, 6).join('\n')); failed = true; }
console.log(failed ? 'ARMOUR: FAILED' : 'ARMOUR: ok'); process.exit(failed ? 1 : 0);

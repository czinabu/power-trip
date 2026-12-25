// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DARTH VEXIS, ACT BY ACT: what only his fight has (boss/vexis-finale.js), on the BUILT game with the drawing off and its clock
// in the test's hands (tools/boss-page.mjs):
//   pillars   phase II: he raises four where there are none, each pour of his lightning brings one down and one is always left
//             standing; a fallen length between the two of you is cover from it
//   dark      phase III: the lamps and the light go, and a win puts every one of them back, with nothing of him left on the floor
//   storm     his last storm, walked into on a held guard, or quicker with a press at each surge: it goes back into him, he is
//             on his knees with nothing in his hands, and the last blow is still yours
//   spent     nobody walks into it: he runs dry, lies open, and fights on with his blade lit, and can be finished
//   bare      no guard: it burns, and drives you back. A Force Push into it wins ground
//   hall      the story's own hall: it is its five pillars that fall. Fall in the storm yourself, and the retry is phase III, in
//             the dark, with the hall whole again and the storm still to come
//   gun       a hero with a gun has his last charge to dodge instead
//   apart     the cut that ends a phase lands at arm's length, in the form whose guard reaches furthest and with the way forward
//             still held down: in the staged shot of it the blade is nowhere near him
//   sinking   he is beaten, and what he raised goes back into the floor: until it has, no shot can be cut to from behind it
//   npm run build && npm run smoke:vexis [pillars|dark|storm|spent|bare|hall|gun|apart|sinking]

import { launchSimBrowser } from '../sim-browser.mjs';
import { bossPage, play } from '../boss-page.mjs';

// in the page: his fight on the training floor, the guard and the walk, and how the place looks
function more(){
  const { G, player } = GAME, room = GAME.vexisRoom, scene = GAME.gfx.scene;
  const rmb = (type) => document.dispatchEvent(new MouseEvent(type, { button: 2, bubbles: true }));
  Object.assign(T, {
    storm: () => GAME.vexisStorm.stormInfo(), pillars: () => room.roomPillars(), standing: () => room.roomPillars().filter(p => p.at === 'up').length,
    still: () => room.roomPillars().every(p => p.at === 'up' || p.at === 'down'),
    guard: (on) => rmb(on ? 'mousedown' : 'mouseup'),
    fight(){ GAME.sandboxClear(); T.step(30); const e = GAME.spawnFinale('vexis', { x: 0, z: -6 }); T.put(0, 3); T.step(60, () => T.face(e)); GAME.finaleMove(null); return e; },
    // to the blow that brings his last storm on, by his own turns; and it is there
    toStorm(e){ if (e.fin.phase < 2) T.turn(e, 2); if (e.fin.phase < 3) T.turn(e, 3); T.step(20); GAME.finaleMove(null); e.fin.queue.length = 0; e.hp = e.hpFloor; T.need(T.until(T.storm, 600), 'his last storm never came'); },
    // guard up and forward until it turns on him: s it took. press: the guard pressed again as each surge lands
    walkIn(press){
      let d = 0, s, n = 0;
      T.guard(true); T.go(true);
      T.until(() => !(s = T.storm()) || s.at === 'back' || s.at === 'spent', 60 * 25, () => {
        s = T.storm(); if (!s || s.at !== 'pour') return; n++;
        if (press && s.next < 0.12 && !d){ T.guard(false); d = 1; } else if (d === 1 && s.next < 0.06){ T.guard(true); d = 2; } else if (s.next > 0.5) d = 0;
      });
      T.need(s && s.at === 'back', 'it never turned on him: ' + JSON.stringify(s)); T.go(false); T.guard(false);
      return n / 60;
    },
    knees(e){ T.need(T.until(() => T.stage() === 'wait', 600), 'he never went to his knees'); T.need(e.beaten && !e.dead && !T.storm(), 'something of the storm is left over his fall'); },
    // the light, the fog and every material of the place, as text
    light: () => { const out = []; scene.traverse(o => { if (o.isHemisphereLight || o.isDirectionalLight) out.push(o.type + ' ' + o.intensity.toFixed(2) + ' ' + o.color.getHexString()); }); if (scene.fog) out.push('fog ' + scene.fog.color.getHexString() + ' ' + scene.fog.near.toFixed(0) + ' ' + scene.fog.far.toFixed(0)); return out.join(', '); },
    lit: () => { const m = new Map(); GAME.shared.arenaGroup.traverse(o => { for (const k of [].concat(o.material || [])) if (!m.has(k)) m.set(k, [k.color && k.color.getHexString(), k.emissive && k.emissive.getHexString(), k.emissiveIntensity && k.emissiveIntensity.toFixed(2), (k.opacity ?? 1).toFixed(2)].join()); }); return m; },
  });
}

const CASES = {
  pillars(){
    const { G, player } = GAME, e = T.fight(), half = GAME.shared.arenaHalf - 2;
    T.need(!T.pillars().length, 'pillars stand before phase II');
    T.turn(e, 2); T.need(T.pillars().length === 4, 'he raised ' + T.pillars().length + ' pillars, not four'); T.need(T.until(T.still, 600), 'they never settled');
    // where he and the hero stand for it, clear of the stone
    const at = (x, z, hx, hz) => { e.group.position.set(x, 0, z); T.put(hx, hz); T.face(e); };
    const pour = () => { GAME.finaleMove(null); e.fin.queue.length = 0; GAME.finaleMove('lightning'); T.until(() => !e.fin.sig, 600, () => { T.face(e); e.fin.queue.length = 0; }); T.until(T.still, 300); };
    let pours = 0;
    for (const want of [T.standing(), 4, 4, 4]){ if (T.standing() === 1) break; const was = T.standing(); at(0, -4, 0, 4); pour(); pours++; T.need(T.standing() === was - 1, 'a pour left ' + T.standing() + ' of ' + was + ' standing'); }
    T.need(T.standing() === 1, T.standing() + ' stand after ' + pours + ' pours'); at(0, -4, 0, 4); pour(); T.need(T.standing() === 1, 'he brought down the last of them');
    // cover: him and the hero either side of a fallen length, and then with nothing between
    const lens = GAME.solids.filter(c => c.fallen); T.need(lens.length >= 3, 'only ' + lens.length + ' fallen lengths lie there');
    const free = (x, z, m) => Math.abs(x) < half && Math.abs(z) < half && !GAME.solids.some(c => c.r && Math.hypot(c.x - x, c.z - z) < c.r + m);
    const burnt = (d) => { for (const c of lens) for (let i = 0; i < 24; i++){ const a = i * Math.PI / 12, x = Math.sin(a), z = Math.cos(a), h = c.r + d;
        if (!free(c.x + x * 6, c.z + z * 6, 1) || !free(c.x - x * h, c.z - z * h, 0.4) || (d > 2 && !free(c.x + x * 3, c.z + z * 3, 1))) continue;
        const from = d > 2 ? -1 : 1;   // (with nothing between: both of them on the same side of it)
        at(c.x + x * 6 * from, c.z + z * 6 * from, d > 2 ? c.x - x * (6 + 6) : c.x - x * h, d > 2 ? c.z - z * (6 + 6) : c.z - z * h);
        const p = T.P(), px = p.x, pz = p.z; if (d > 2 && !free(px, pz, 0.6)) continue;
        T.tough = false; player.hp = 100; pour(); const lost = 100 - player.hp; T.tough = true;
        return lost; }
      return -1; };
    const hid = burnt(0.7), open = burnt(2.6);
    T.need(hid === 0, 'behind fallen stone his lightning did ' + hid.toFixed(1)); T.need(open > 5, 'in the open it did only ' + open.toFixed(1));
    return pours + ' pours, 0 hurt behind stone and ' + open.toFixed(0) + ' in the open';
  },
  dark(){
    const { MOOD } = GAME.atmos; GAME.sandboxClear(); T.step(60);
    const light = T.light(), stones = GAME.solids.length, was = T.lit(), e = T.fight();
    T.turn(e, 2); T.until(T.still, 600); GAME.vexisRoom.fell(T.pillars()[0], 0, 0, e); T.step(150); T.need(MOOD.k === 0, 'it is dark in phase II');
    T.turn(e, 3); T.step(90); T.need(MOOD.k > 0.98 && T.light() !== light, 'the lights are still on in phase III');
    T.beat(e); GAME.lastBlow('strike'); T.need(T.until(() => !GAME.finale, 1200), 'he never fell'); T.step(420);
    const now = T.lit(), off = [...was].filter(([m, v]) => now.has(m) && now.get(m) !== v);
    T.need(MOOD.k === 0 && T.light() === light, 'the light did not come back: ' + T.light() + ', and it was ' + light);
    T.need(!off.length, off.length + ' of ' + was.size + ' materials stayed as he left them: ' + off.slice(0, 2).map(([m, v]) => m.type + ' ' + v + ' now ' + now.get(m)));
    T.need(GAME.solids.length === stones, 'he left ' + (GAME.solids.length - stones) + ' stones in the way'); T.need(!T.standing(), 'his pillars still stand');
    return was.size + ' materials as they were';
  },
  storm(){
    const took = [];
    for (const press of [false, true]){
      const e = T.fight(); T.toStorm(e); T.need(T.storm().mine, 'the storm is on somebody else');
      took.push(T.walkIn(press)); T.knees(e); T.step(60); T.need(e.unlit, 'there is a blade in his hand again as he kneels');
      T.by(e, 2.5); T.face(e); T.step(60); T.press(2); T.need(T.until(() => e.dead, 600), 'the last blow did not end him'); T.until(() => !GAME.finale, 900);
      T.need(GAME.player.stormMove === undefined, 'the hero still walks as in the storm');
    }
    T.need(took[1] < took[0], 'pressing at the surges took ' + took[1].toFixed(1) + ' s, and only holding ' + took[0].toFixed(1));
    // the floor cleared as he falls, with the way forward still held down: the hero is not left rooted to it
    const e = T.fight(); T.toStorm(e); T.walkIn(true); T.go(true); T.until(() => !T.storm(), 300); T.step(5); GAME.sandboxClear(); T.step(5); T.go(false);
    T.need(GAME.player.stormMove === undefined, 'cleared away as he fell, he left the hero unable to walk');
    return took.map(t => t.toFixed(1) + ' s').join(' held, ') + ' with the surges pressed';
  },
  spent(){
    const e = T.fight(), F = e.fin; T.toStorm(e); T.guard(true);
    T.need(T.until(() => T.storm() && T.storm().at === 'spent', 60 * 25), 'it never ran dry'); T.guard(false); T.step(5);
    T.need(e.openUntil > GAME.G.gt && !e.hyper, 'he does not lie open'); T.need(T.until(() => !T.storm(), 600), 'it never ended');
    T.step(60); T.need(!F.over && !e.unlit && e.group.userData.saber.visible, 'he does not fight on with his blade lit'); T.need(e.hpFloor <= 1 && GAME.player.stormMove === undefined, 'he still cannot be finished');
    T.until(() => { GAME.finaleMove(null); GAME.damageEnemy(e, 60, null, 0); T.step(5); return F.over; }, 300); T.need(F.over, 'he would not go down'); T.knees(e);
  },
  bare(){
    const { player } = GAME, e = T.fight(); T.toStorm(e); T.tough = false; player.hp = 100; T.go(true);
    T.need(T.until(() => T.storm() && T.storm().at === 'pour' && T.storm().t > 0.2, 300), 'it never came'); const s0 = T.storm().s, hp0 = player.hp;
    T.step(150); const s = T.storm(); T.need(!s || !s.caught, 'it was caught with no guard up'); const lost = hp0 - player.hp; T.need(lost > 5, 'it did ' + lost.toFixed(1) + ' to a hero with no guard'); T.need(!s || s.s > s0 - 0.01, 'they walked into it with no guard up');
    // guarded again, and a Force Push into it
    T.tough = true; T.go(false); T.guard(true); T.step(20); const a = T.storm(); T.need(a && a.at === 'pour', 'it was over before the push');
    player.force = 100; T.key('f', 'KeyF'); T.step(24); const b = T.storm(); T.need(b && b.s < a.s - 0.6, 'a Force Push won ' + (b ? (a.s - b.s).toFixed(2) : 'no') + ' m'); T.guard(false);
    return lost.toFixed(0) + ' hurt';
  },
  hall(){
    const { G, player } = GAME; G.diff = 'knight';
    const e = T.throne(); T.need(e.fin.id === 'vexis' && T.pillars().length === 5 && T.standing() === 5, 'the hall has ' + T.standing() + ' of its five pillars up');
    T.turn(e, 2); T.until(T.still, 600); T.need(T.standing() === 4, 'the turn into phase II should bring one down: ' + T.standing() + ' stand');
    T.turn(e, 3); T.until(T.still, 600); T.toStorm(e); T.tough = false;
    for (let i = 0; i < 900 && G.mode === 'play'; i++){ player.hp = Math.min(player.hp, 12); T.step(1); }
    T.need(G.mode === 'dead', 'the hero would not fall in it'); T.step(200); T.tough = true;
    const go = document.getElementById('goText'); T.need(go.textContent === 'RETRY FROM PHASE III', 'the button says ' + go.textContent); go.click();
  },
  again(){
    const e = T.toBoss(); T.need(e.fin.phase === 3, 'he came back in phase ' + e.fin.phase); T.step(60);
    T.need(T.pillars().length === 5 && T.standing() === 5 && !GAME.solids.some(c => c.fallen), 'the hall is not whole again: ' + T.pillars().map(p => p.at)); T.need(GAME.atmos.MOOD.k > 0.98, 'the lights are on');
    T.toStorm(e); T.need(Math.hypot(T.storm().x - GAME.shared.throneFloor.x, T.storm().z - GAME.shared.throneFloor.z) < 0.1, 'he does not stand before his throne'); T.walkIn(true); T.knees(e);
  },
  gun(){
    const e = T.fight(), F = e.fin; T.turn(e, 2); T.turn(e, 3); GAME.finaleMove(null); F.queue.length = 0; e.hp = e.hpFloor;
    T.need(T.until(() => F.used.lastStand, 900), 'he never made his last charge'); T.need(F.sig && F.sig.id === 'lastStand' && !T.storm(), 'the storm was poured on a hero with no blade');
    T.until(() => !F.sig, 900); T.need(e.hpFloor <= 1, 'he still cannot be finished');
  },
  apart(){
    const { KC } = GAME.killcam, told = [];
    for (const p of [2, 3]) for (const wall of [false, true]){
      const e = T.fight(), half = GAME.shared.arenaHalf; GAME.switchStance('shiicho', true); GAME.finaleMove(null, p - 1); e.fin.queue.length = 0;
      // (in the open, and with his back to the wall)
      e.group.position.set(0, 0, wall ? 1.6 - half : -6); T.put(0, e.group.position.z + 1.4); T.face(e); T.go(true); T.press(2); T.step(8);
      e.hp = Math.ceil(e.maxHp * e.fin.def.phaseAt[p - 2]); T.need(T.until(() => e.fin.sig && e.fin.sig.id === 'beat', 60), 'phase ' + p + ' never opened');
      let near = 99, high = -9, shown = 0; T.until(() => !(e.fin.sig && e.fin.sig.id === 'beat'), 900, () => { if (KC.w){ shown++; near = Math.min(near, T.blade(e)); high = Math.max(high, bladeTip()); } }); T.go(false);
      T.need(shown > 60, 'there was no shot of phase ' + p + (wall ? ' at the wall' : '')); T.need(near > 1.1, 'in the shot of phase ' + p + (wall ? ' at the wall' : '') + ' the blade came ' + near.toFixed(2) + ' m from the middle of him'); told.push(near.toFixed(1));
      T.need(p !== 2 || high < 1.2, 'his arm goes up in the shot of phase 2 with the blade held out across it, ' + high.toFixed(1) + ' m high');
    }
    return told.join(', ') + ' m';
  },
  sinking(){
    const e = T.fight(); T.turn(e, 2); T.until(T.still, 600);
    const up = T.pillars().filter(p => p.at === 'up'), inWay = (p) => GAME.sightClear(p.x - 3, 2, p.z, p.x + 3, 2, p.z) < 1; let seen = 0, lost = 0;
    T.need(up.length > 2 && up.every(inWay), 'the camera does not have his standing pillars'); GAME.finaleMove('defeat');
    T.need(T.until(() => up.every(p => p.at === 'off'), 1500, () => { for (const p of up) if (p.at === 'sink' && p.solid.h > 2.6){ seen++; if (!inWay(p)) lost++; } }), 'they never went back into the floor');
    T.need(seen > 60 && !lost, 'on their way down the camera lost sight of them for ' + lost + ' of ' + seen + ' looks'); T.need(!up.some(inWay), 'they are gone, and the camera still has one there');
    return seen + ' looks';
  },
};
const WHAT = { pillars: 'his lightning brings the pillars down, and they are cover from it', dark: 'he puts the lights out, and they are back when he falls', storm: 'his last storm goes back into him, held or pressed',
  spent: 'held out to its end, he lies open and the fight goes on', bare: 'no guard burns, and a Force Push wins ground', hall: 'fallen in the storm in the story\'s hall: phase III again, and the hall whole', gun: 'a hero with a gun has his last charge instead', sinking: 'what he raised goes back into the floor as he is beaten, and is in the camera\'s way until it has', apart: 'cut down to a knee at arm\'s length, he is clear of the blade in the shot of it' };

const only = process.argv.slice(2).filter(k => WHAT[k]), names = only.length ? only : Object.keys(WHAT), browser = await launchSimBrowser();
let failed = false;
const run = async (name) => {
  const errs = [], page = await bossPage(browser, name === 'gun' ? 'mando' : 'jedi', errs);
  try {
    await page.evaluate(more);
    let r = await play(page, CASES[name]);
    if (name === 'hall'){
      for (let i = 0; i < 40 && !(await page.evaluate(() => GAME.G.mode === 'play' && !GAME.G.paused)); i++){ await page.waitForTimeout(20); await page.evaluate(() => { for (let k = 0; k < 10; k++) __frame(); }); }   // (the click asks for the mouse, and the answer comes on the page's own time)
      r = await play(page, CASES.again);
    }
    if (errs.length) throw new Error('errors: ' + [...new Set(errs)].slice(0, 4).join(' | '));
    console.log('ok   ' + name + ': ' + WHAT[name] + (r ? ' (' + r + ')' : ''));
  } catch(e){ failed = true; console.log('FAIL ' + name + ': ' + WHAT[name] + '\n     ' + String(e.message).split('\n')[0]); }
  await page.close();
};
// (a few at a time: each is a whole game)
const queue = names.slice(); await Promise.all([0, 1, 2].map(async () => { while (queue.length) await run(queue.shift()); }));
await browser.close();
if (failed){ console.log('\nVEXIS SMOKE: FAILED'); process.exit(1); }
console.log('\nVEXIS SMOKE: PASSED');

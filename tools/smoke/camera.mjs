// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE CAMERA DOES BY ITSELF, on the BUILT game as every hero: a place opens on its first picture and the lens comes in from it
// to the play view (src/game/first-picture.js), and with nobody to fight the view settles lower and closer (src/engine/calm-view.js).
// Measured on the lens each frame is drawn with, the frames stepped by hand with the drawing off (tools/stepped-page.mjs): it never
// jumps, a touch gets the view back at once, whatever aims does it from the play view all along, the calm view never turns
// the view, and COMFORT has neither.
//   npm run build && npm run smoke:camera            (HERO=jedi,mando runs just those heroes)

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, camera, gfx, enemies } = GAME, T = window.T, { P, need, note } = T, DEG = 180 / Math.PI;
  document.getElementById('boot').hidden = true;   // (it lifts on real frames, and there are none here)
  const lens = () => ({ p: camera.position.clone(), f: camera.getWorldDirection(camera.position.clone()) });
  let drawn = null; gfx.composer.render = () => { drawn = lens(); };   // (once it is drawn, the camera goes back to where play has it: playLens)
  const frame = () => { drawn = null; G.paused = false; G.skillSelect = false; player.hp = Math.max(player.hp, 100); __frame(); return drawn || lens(); };
  const run = (n, stop) => { const L = []; for (let i = 0; i < n; i++){ L.push(frame()); if (stop && stop()) break; } return L; };
  const moved = (a, b) => a.p.distanceTo(b.p), turned = (a, b) => Math.acos(Math.min(1, a.f.dot(b.f))) * DEG;
  const most = (L, by) => L.slice(1).reduce((m, l, i) => Math.max(m, by(L[i], l)), 0);
  const picture = () => GAME.picture.now(), stage = () => picture().stage;
  const hold = (key, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key, code: 'Key' + key.toUpperCase(), bubbles: true }));
  // a mission off the list, up to the first frame of its picture
  const place = (going) => { hold('w', !!going); if (G.cutscene) GAME.cutscene.skipScene(); GAME.startMission('refuge', 0); G.mode = 'play'; run(90, () => stage() === 'hold'); return stage() === 'hold'; };
  // two views at rest, in an empty room: nobody about, and somebody there but too far off to do anything else to the lens
  const room = () => { GAME.setSandboxMap('grassland'); GAME.startSandbox(); G.mode = 'play'; GAME.shared.opening.stop(); return run(30).pop(); };
  const foe = (d) => { GAME.spawnEnemy('grunt', { x: P().x + Math.sin(G.yaw) * d, y: 0, z: P().z + Math.cos(G.yaw) * d }); enemies.at(-1).stunT = 99; };

  window.PLAYS = {
    'a new place opens on its picture'(){
      need(place(), 'refuge opened on the play view'); const squad = GAME.squad.allies.map(a => a.group.position), were = squad.map(p => p.clone());
      const far = Math.max(0, ...squad.map(p => p.distanceTo(P()))); need(far < 7, 'the squad was left behind, ' + far.toFixed(0) + ' m away');
      const L = run(200, () => stage() !== 'hold'), low = L[5].p.y - P().y; need(low < 2, 'the lens is ' + low.toFixed(1) + ' m up'); need(camera.position.distanceTo(L.at(-1).p) > 1, 'what aims, aims from the picture');
      need(squad.every((p, i) => p.distanceTo(were[i]) < 1), 'the squad was still on its way to its places');
      need(L.length > 100 && L.length < 135, 'it held for ' + L.length + ' frames'); need(document.body.classList.contains('pic-on'), 'the HUD is over it');
      const E = [L.at(-1), ...run(200, () => !stage()), ...run(30)]; need(!stage(), 'it never let go'); need(!document.body.classList.contains('pic-on'), 'the HUD never came back');
      const j = most(E, moved), t = most(E, turned); need(j < 0.2 && t < 1.2, 'the way in jumps ' + j.toFixed(2) + ' m, ' + t.toFixed(1) + ' degrees'); note('in ' + (E.length - 31) + ' frames, at most ' + j.toFixed(2) + ' m a frame' + (squad.length ? ', ' + squad.length + ' in place' : ''));
    },
    'a key gets the view back'(){
      need(place(), 'no picture'); run(30); hold('w', true); const L = run(60, () => !stage()); hold('w', false);
      need(L.length < 27, 'it took ' + L.length + ' frames'); need(most(L, moved) < 0.6, 'it jumps ' + most(L, moved).toFixed(2) + ' m'); note(L.length + ' frames');
      need(!place(true), 'a picture for someone already running'); hold('w', false);
    },
    'a story opening ends in it'(){
      GAME.startCampaign(); GAME.startChapter(GAME.chapters().findIndex(c => c.id === 'lothal')); G.mode = 'play'; run(20);
      const go = document.querySelector('#chapcard.open [data-go]'); if (go) go.click(); run(60, () => G.cutscene); need(G.cutscene, 'no opening');
      const L = run(6000, () => !G.cutscene); need(!G.cutscene, 'the opening never ended'); need(stage() === 'ease', 'it cut to play');
      const E = [...L.slice(-8), ...run(150, () => !stage()), frame()], j = most(E, moved); need(j < 0.2, 'a cut of ' + j.toFixed(2) + ' m'); note((L.length / 60).toFixed(0) + ' s of scene, then at most ' + j.toFixed(2) + ' m a frame');
    },
    'the view settles with nobody to fight'(){
      const calm = room(); foe(30); const up = run(120), fight = up.at(-1), drop = fight.p.y - calm.p.y; need(drop > 0.35, 'only ' + drop.toFixed(2) + ' m lower');
      need(moved(up[54], fight) < 0.08, 'not back up in 0.9 s'); need(most(up, moved) < 0.12, 'it jumps up ' + most(up, moved).toFixed(2) + ' m'); need(turned(calm, fight) < 0.3, 'it turned the view ' + turned(calm, fight).toFixed(1) + ' degrees');
      T.clear(); const L = run(840); need(moved(L[240], fight) < 0.05, 'down again too soon'); need(moved(L.at(-1), calm) < 0.08, 'it never settled again'); note(drop.toFixed(2) + ' m lower');
    },
    'COMFORT has neither'(){
      const was = G.camStyle; G.camStyle = 'comfort';
      try { need(!place(), 'a picture'); const a = room(); foe(30); const b = run(120).pop(); need(moved(a, b) < 0.02, 'the view moved ' + moved(a, b).toFixed(2) + ' m'); } finally { G.camStyle = was; T.clear(); }
    },
  };
  window.playOne = (name) => { T.notes.length = 0; try { PLAYS[name](); return { ok: true, say: T.notes.join(', ') }; } catch(e){ hold('w', false); return { ok: false, say: (e.message || e) + '   (' + JSON.stringify({ stage: stage(), w: picture().w, me: P().toArray().map(v => +v.toFixed(1)), foes: enemies.length }) + ')' }; } };
};

const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
for (const hero of (process.env.HERO || 'jedi,mando,trooper').split(',')){
  const page = await steppedPage(browser, hero, errors); await page.evaluate(install);
  for (const name of await page.evaluate(() => Object.keys(PLAYS))){
    const t0 = Date.now(), e0 = errors.length, r = await page.evaluate(n => playOne(n), name), bad = !r.ok || errors.length > e0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + hero.padEnd(8) + name.padEnd(40) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
    if (errors.length > e0) console.log('     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900));
  }
  await page.close();
}
await browser.close();
console.log(failed || !ran ? '\nCAMERA SMOKE FAILED: ' + failed + ' of ' + ran : '\nall ' + ran + ' camera checks hold');
process.exit(failed || !ran ? 1 : 0);

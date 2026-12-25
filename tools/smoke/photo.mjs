// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// PHOTO MODE (src/ui/photo-mode.js), on the BUILT game: it opens from the pause screen and with F2 in every mode, the fight stands
// still under it, the camera flies free but keeps out of the ground and on its leash, the picture has no HUD, bars or markers in it
// and is really cut to its frame, a pad drives all of it, and leaving puts the very same view back.
//   npm run build && npm run smoke:photo            (HERO=jedi,mando runs just those heroes, ONLY=pad the checks with that in their name)

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, camera, gfx, enemies, photo, shared } = GAME, T = window.T, { P, need, note } = T;
  document.getElementById('boot').hidden = true;
  const ov = document.getElementById('overlay'), el = document.getElementById('photo');
  let drawn = null; gfx.composer.render = () => { drawn = { bars: enemies.filter(e => e.hpBar && e.hpBar.visible).length, marks: camera.layers.isEnabled(5), hero: player.group.visible, foes: enemies.filter(e => e.group.visible).length,
    ex: gfx.renderer.toneMappingExposure, p: camera.position.clone(), fov: camera.fov }; };
  const frame = (n = 1) => { for (let i = 0; i < n; i++) __frame(); return drawn; };
  const key = (k, on) => { for (const t of on == null ? ['keydown', 'keyup'] : [on ? 'keydown' : 'keyup']) document.body.dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true, cancelable: true })); };
  const now = () => photo.now(), L = () => now().lens, at = () => camera.position.clone();
  const shut = () => { if (photo.on()) photo.close(); ov.style.display = 'none'; G.paused = false; document.body.classList.remove('photo-out'); };
  const room = () => { shut(); if (G.cutscene) GAME.cutscene.skipScene(); GAME.setSandboxMap('grassland'); GAME.startSandbox(); G.mode = 'play'; shared.opening.stop(); T.step(20); };
  const foe = (d) => { GAME.spawnEnemy('grunt', { x: P().x + Math.sin(G.yaw) * d, y: 0, z: P().z + Math.cos(G.yaw) * d }); T.step(5); };
  const snap = () => { key('F2'); frame(2); need(photo.on(), 'F2 did not open it'); };
  const lens = (x, y, z) => { photo.lens.pos.set(x, y, z); photo.lens.vel.set(0, 0, 0); };
  const PLACES = {
    'the sandbox': () => room(),
    'a story mission': () => { shut(); T.start('refuge', 0); },
    'survival': () => { shut(); GAME.startEndless(); G.mode = 'play'; T.step(20); },
    'training': () => { shut(); GAME.startTutorial(); G.mode = 'play'; T.step(20); },
    'the hub': () => { shut(); GAME.hub.startHub(); G.mode = 'play'; T.step(20); },
    'an open zone': () => { shut(); GAME.zone.startZone('jedha'); G.mode = 'play'; T.step(20); },
  };

  window.PLAYS = {
    'from the pause screen and back to it'(){
      room(); foe(6); frame(); const was = at(), q = camera.quaternion.clone();
      ov.style.display = 'flex'; G.paused = true; GAME.setOverlayState('pause'); frame(30); need(at().distanceTo(was) > 0.5, 'the pause screen shows no shots of its own');
      const b = document.getElementById('photoBtn'); need(b.offsetParent, 'no button'); b.click(); frame(2); need(photo.on(), 'the button did nothing');
      need(at().distanceTo(was) < 0.01, 'it starts ' + at().distanceTo(was).toFixed(2) + ' m from the view the game was paused on');
      need(getComputedStyle(ov).opacity === '0' && getComputedStyle(document.getElementById('hud')).opacity === '0', 'the menu or the HUD is over the picture');
      const t = G.gt, e = enemies.at(-1).group.position.clone(), hp = player.hp; key('d', true); frame(60); key('d', false); frame(40);
      need(at().distanceTo(was) > 3, 'it only flew ' + at().distanceTo(was).toFixed(1) + ' m'); need(G.gt === t && enemies.at(-1).group.position.distanceTo(e) === 0 && player.hp === hp, 'the fight went on');
      const s = at(); frame(20); need(at().distanceTo(s) < 0.02, 'it drifts'); note('flew ' + s.distanceTo(was).toFixed(1) + ' m in a second');
      key('Escape'); frame(2); need(!photo.on() && ov.style.display === 'flex' && getComputedStyle(ov).opacity !== '0', 'BACK did not lead to the pause screen');
      G.paused = false; ov.style.display = 'none'; __frame(); need(at().distanceTo(was) < 0.6 && camera.quaternion.angleTo(q) < 0.05, 'the view came back ' + at().distanceTo(was).toFixed(2) + ' m off');
    },
    'F2 in every mode'(){
      for (const n of Object.keys(PLACES)){ PLACES[n](); if (G.cardUp || G.skillSelect) T.step(30); need(G.mode === 'play', n + ' did not start'); snap(); key('w', true); frame(10); key('w', false); need(G.paused, n + ' goes on'); shut(); T.step(3); }
      note(Object.keys(PLACES).join(', '));
    },
    'and in the middle of a scene'(){
      shut(); GAME.startCampaign(); GAME.startChapter(0); G.mode = 'play'; for (let i = 0; i < 20; i++) __frame();
      const go = document.querySelector('#chapcard.open [data-go]'); if (go) go.click(); for (let i = 0; i < 400 && !G.cutscene; i++) __frame(); need(G.cutscene, 'no scene'); frame(60);
      const was = at(); snap(); need(at().distanceTo(was) < 0.6, 'it jumped ' + at().distanceTo(was).toFixed(2) + ' m'); const i = JSON.stringify(GAME.cutscene.shotNow()); key('d', true); frame(60); key('d', false); key('Enter', true); key(' '); frame(60);
      need(G.cutscene && JSON.stringify(GAME.cutscene.shotNow()) === i, 'the scene went on under it: ' + i + ', now ' + JSON.stringify(GAME.cutscene.shotNow())); shut(); frame(3); need(G.cutscene, 'the scene was lost'); GAME.cutscene.skipScene(); T.step(5);
    },
    'out of the ground and on its leash'(){
      room(); snap(); photo.lens.pitch = -1.4; key('w', true); key('Shift', true); frame(200); key('w', false); const low = at().y; need(low > 0.1 && low < 1.5, 'it ended up at ' + low.toFixed(2) + ' m');
      photo.lens.pitch = 0; key('w', true); frame(1500); key('w', false); key('Shift', false); const d = at().distanceTo(P()); need(d > 30 && d < 60, 'it got ' + d.toFixed(0) + ' m away'); note('no lower than ' + low.toFixed(2) + ' m, no further than ' + d.toFixed(0) + ' m'); shut();
    },
    'nothing in the picture but the world'(){
      room(); foe(6); foe(8); GAME.spawnChampion(); T.step(90); need(enemies.some(e => e.hpBar && e.hpBar.visible), 'no health bar to hide'); snap(); const d = frame();
      need(d.bars === 0, d.bars + ' health bars in it'); need(!d.marks, 'the friends\' rings and tags are in it'); need(d.hero && d.foes >= 2, 'someone is missing');
      need(camera.layers.isEnabled(5) && enemies.some(e => e.hpBar && e.hpBar.visible), 'they were not put back after the draw');
      photo.set('hero', false); photo.set('foes', false); const h = frame(); need(!h.hero && h.foes === 0, 'hidden, they still show'); need(player.group.visible, 'the hero stays hidden outside the draw');
      photo.set('bright', 10); const b = frame(); need(Math.abs(b.ex / d.ex - 2) < 0.01, 'brightness +10 is not twice the light'); need(Math.abs(gfx.renderer.toneMappingExposure - d.ex) < 1e-6, 'the light was left changed'); shut(); T.step(3);
    },
    'its keys never reach the game'(){
      room(); const cam = G.camStyle; snap(); const q = localStorage.getItem('jpt_quality'), yaw = G.yaw; for (const k of ['p', 'm', 'b', 'x', 'g', '4', 'i']) key(k); frame(5);
      need(localStorage.getItem('jpt_quality') === q && !document.getElementById('sandbox').classList.contains('open') && G.yaw === yaw && G.camStyle === cam, 'one of them did');
      key('h'); need(el.classList.contains('bare'), 'H left the panel up'); key('h'); key('z'); frame(); need(Math.abs(L().roll) > 0.01, 'Z does not tilt'); key('r'); frame(); need(Math.abs(L().roll) < 1e-6, 'R does not put it straight');
      key('ArrowDown'); key('ArrowDown'); key('ArrowRight'); need(now().set.blur === 5, 'the arrows do not work the panel'); shut();
    },
    'the passes stand only while they are wanted'(){
      room(); const off = () => Object.values(photo.passes()).every(v => !v); T.step(2); need(off(), 'on in play'); snap(); frame(); need(off(), 'on with nothing asked for');
      photo.set('blur', 50); photo.set('filter', 'noir'); frame(); const p = photo.passes(); need(p.blur && p.far && p.look && p.depth, 'not on: ' + JSON.stringify(p)); shut(); T.step(2); need(off(), 'left on after');
      snap(); need(now().set.blur === 0 && now().set.filter === 'noir', 'the blur should start over and the filter stay'); photo.set('filter', 'none'); shut();
    },
    'the focus stays on its subject'(){
      room(); snap(); const a = now().focus; key('s', true); frame(90); key('s', false); frame(30); const b = now().focus; need(b > a + 2, 'it stayed at ' + b.toFixed(1) + ' m as the lens drew back');
      photo.set('focus', 20); key('s', true); frame(60); key('s', false); need(now().set.focus === 20, 'moved by hand, it still followed'); note(a.toFixed(1) + ' to ' + b.toFixed(1) + ' m'); shut();
    },
    'a lamp of your own'(){
      room(); snap(); photo.set('lamp', 'warm'); frame(); const a = now().lamp; need(a && a.i > 0, 'no light'); photo.set('stand', true); frame(2); lens(P().x + 4, 2, P().z); frame(); const b = now().lamp; need(Math.hypot(a.x - b.x, a.z - b.z) < 0.2, 'left standing, it still follows'); photo.set('stand', false); frame();
      need(Math.hypot(now().lamp.x - at().x, now().lamp.z - at().z) < 1.2, 'it does not come back to the lens'); shut(); frame(); need(!now().lamp, 'it burns on in play');
    },
    async 'the saved picture'(){
      room(); foe(6); snap(); gfx.composer.render = window.__stub; const pr = gfx.renderer.getPixelRatio(), out = [];
      const take = async (o) => { for (const k in o) photo.set(k, o[k]); const p = photo.save(); __drawn(() => __frame()); gfx.composer.render = window.__stub; const s = await p; need(s, 'none'); const b = await createImageBitmap(s.blob), c = new OffscreenCanvas(32, 18), x = c.getContext('2d'); x.drawImage(b, 0, 0, 32, 18); const d = x.getImageData(0, 0, 32, 18).data; let lo = 255, hi = 0, col = 0; for (let i = 0; i < d.length; i += 4){ lo = Math.min(lo, d[i + 1]); hi = Math.max(hi, d[i + 1]); col = Math.max(col, Math.abs(d[i] - d[i + 2])); } return { ...s, lo, hi, col }; };
      const a = await take({ frame: 'cine' }); need(Math.abs(a.w / a.h - 2.39) < 0.03, 'cut to ' + a.w + ' x ' + a.h); need(a.w > 600, 'only ' + a.w + ' wide'); need(a.hi - a.lo > 60 && a.col > 15, 'it is blank: ' + [a.lo, a.hi, a.col]); need(/^power-trip-\d{4}-\d\d-\d\d-\d+(-\d+)?\.png$/.test(a.name), a.name);
      const b = await take({ frame: 'square', filter: 'noir' }); need(b.w === b.h, 'cut to ' + b.w + ' x ' + b.h); need(b.col < 6 && b.hi - b.lo > 60, 'black and white has colour in it: ' + b.col);
      need(gfx.renderer.getPixelRatio() === pr && innerWidth * pr === gfx.renderer.domElement.width, 'the screen was left at the picture\'s size'); photo.set('filter', 'none'); photo.set('frame', 'full'); shut(); note(a.w + ' x ' + a.h + ' and ' + b.w + ' x ' + b.h);
    },
    'the blur really softens what is far'(){
      room(); snap(); gfx.composer.render = window.__stub;
      const read = () => __drawn(() => { __frame(); const g = document.createElement('canvas'); g.width = 320; g.height = 180; const x = g.getContext('2d', { willReadFrequently: true }); x.drawImage(gfx.renderer.domElement, 0, 0, 320, 180); const d = x.getImageData(0, 0, 320, 70).data; let s = 0; for (let y = 1; y < 70; y++) for (let i = 4; i < 1280; i += 4) s += Math.abs(d[y * 1280 + i + 1] - d[y * 1280 + i - 3]); return s / 1e3; });
      const a = read(); photo.set('blur', 100); read(); const b = read(); gfx.composer.render = window.__stub; need(b < a * 0.6, 'the far land is as sharp as before: ' + a.toFixed(0) + ' and ' + b.toFixed(0)); note('its edges ' + a.toFixed(0) + ', then ' + b.toFixed(0)); shut();
    },
    'a pad does all of it'(){
      room(); const b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), ax = [0, 0, 0, 0], real = navigator.getGamepads; navigator.getGamepads = () => [{ connected: true, id: 'xbox', buttons: b, axes: ax, mapping: 'standard' }];
      const hit = (i, n = 2) => { b[i] = { pressed: true, value: 1 }; frame(n); b[i] = { pressed: false, value: 0 }; frame(2); };
      try {
        snap(); const s = at(), y = L().yaw; ax[1] = -1; frame(40); ax[1] = 0; frame(20); need(at().distanceTo(s) > 1.5, 'the left stick does not fly it'); ax[2] = 1; frame(20); ax[2] = 0; need(L().yaw < y - 0.2, 'the right stick does not turn it to the right');
        const h = at().y; hit(7, 30); need(at().y > h + 0.5, 'RT does not lift it'); hit(5, 20); need(L().roll < -0.1, 'RB does not tilt it'); hit(13); hit(13); hit(15); need(now().set.blur === 5, 'the D-pad does not work the panel');
        hit(3); need(el.classList.contains('bare'), 'Y does not hide the panel'); hit(3); hit(1); need(!photo.on(), 'B does not leave');
      } finally { navigator.getGamepads = real; shut(); T.step(5); }
    },
    'it goes when the run moves on without you'(){
      room(); snap(); G.skillSelect = true; frame(); need(!photo.on() && el.hidden && !document.body.classList.contains('photo'), 'still up over a card'); G.skillSelect = false; shut();
      snap(); G.paused = false; frame(); need(!photo.on(), 'still up with the fight going'); need(!G.photo, 'still marked'); shut(); need(!GAME.photo.open(), 'it opened with nothing paused');
    },
  };
  window.__stub = gfx.composer.render;
  window.playOne = async (name) => { T.notes.length = 0; gfx.composer.render = window.__stub; try { await PLAYS[name](); return { ok: true, say: T.notes.join(', ') }; } catch(e){ const say = (e.message || e) + '   (' + JSON.stringify({ mode: G.mode, paused: G.paused, on: photo.on() }) + ')'; shut(); return { ok: false, say }; } };
};

const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
for (const hero of (process.env.HERO || 'jedi,mando,trooper').split(',')){
  const page = await steppedPage(browser, hero, errors); await page.evaluate(install);
  for (const name of await page.evaluate(() => Object.keys(PLAYS))){
    if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
    const t0 = Date.now(), e0 = errors.length, r = await page.evaluate(n => playOne(n), name), bad = !r.ok || errors.length > e0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + hero.padEnd(8) + name.padEnd(46) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
    if (errors.length > e0) console.log('     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900));
  }
  await page.close();
}
await browser.close();
console.log(failed || !ran ? '\nPHOTO SMOKE FAILED: ' + failed + ' of ' + ran : '\nall ' + ran + ' photo mode checks hold');
process.exit(failed || !ran ? 1 : 0);

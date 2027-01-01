// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// YOUR TURN TO LIGHT YOUR BLADE (testing only): films a duel's entrance from the foe's draw on into the fight, with the ignite key pressed in
// your moment of it (game/cutscene.js yourShot), on a clock stepped by hand at 50 frames a second: every frame as a jpg, for a gif.
//   npm run build && node tools/shots/duel-light.mjs <out-dir> [form]
//   PRESS=30 frames into your moment (-1: never) · FOE='THE WARDEN' FORM=djemso who you face and its form · BOSS=vexis his arrival
//   EVERY=6 one frame in six, for a quick look · REST=40 frames of the fight after it
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
const E = process.env, out = process.argv[2] || 'duel-light', errors = [];
mkdirSync(out, { recursive: true });
const browser = await launchSimBrowser(), page = await steppedPage(browser, 'jedi', errors);
await page.evaluate(() => { window.__ms = 20; });
const r = await page.evaluate(({ form, press, foe, ffoe, boss, every, rest }) => {
  const { G, player: P, gfx } = GAME, W = 720, H = 405, bar = Math.round(H * 0.11), c = document.createElement('canvas'), x = c.getContext('2d'), imgs = [], log = [];
  const step = () => { G.paused = false; P.hp = 100; __frame(); }, kind = () => (GAME.cutscene.shotNow() || {}).kind;
  G.sandboxGod = true; for (const o of GAME.enemies) o.dead = true; T.step(60); T.put(0, 0); G.yaw = 0; GAME.setLoadout([form, null, null]); GAME.switchStance(form, true); T.step(60);
  if (boss){ GAME.spawnFinale(boss, { x: 0, z: 9 }, {}); GAME.cutscene.playBossIntro(); }
  else GAME.cutscene.playDuelIntro({ mid: 'film' + Math.random(), foe: 'acolyte', form: ffoe, name: foe, kicker: 'DUEL', scale: 1.05, at: [0, 7], tint: 0x8a2a30, line: 'On your feet.' });
  for (let i = 0; i < 3000 && kind() !== 'draw'; i++) step();
  gfx.renderer.setPixelRatio(2); gfx.composer.setPixelRatio(2); gfx.renderer.setSize(W, H, false); gfx.composer.setSize(W, H); c.width = W; c.height = H;
  let yours = -1, play = 0, was = '';
  for (let i = 0; i < 900 && play < rest; i++){
    if (yours < 0 && kind() === 'yours') yours = i;
    if (yours >= 0 && press >= 0 && i === yours + press) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }));
    step(); if (!G.cutscene) play++;
    const now = [kind() || (G.cutscene ? 'shot' : 'play'), P.unlit ? 'unlit' : 'lit', P.salute ? 'flourish' : ''].join(' '); if (now !== was) log.push(i + ' ' + (was = now));
    if (i % every === 0) __drawn(() => { gfx.composer.render(); x.drawImage(gfx.renderer.domElement, 0, 0, W, H);
      if (G.cutscene){ x.fillStyle = '#000'; x.fillRect(0, 0, W, bar); x.fillRect(0, H - bar, W, bar); }
      if (document.querySelector('#cutscene .cs-draw').classList.contains('on')){ const y = H - bar - 30; x.fillStyle = 'rgba(8,11,18,.7)'; x.fillRect(W / 2 - 44, y, 26, 20); x.fillStyle = '#fff'; x.font = '600 13px sans-serif'; x.fillText('Z', W / 2 - 35, y + 15); x.fillText('Ignite', W / 2 - 10, y + 15); }
      imgs.push(c.toDataURL('image/jpeg', 0.92)); });
  }
  return { imgs, log };
}, { form: process.argv[3] || 'soresu', press: +(E.PRESS || 30), foe: E.FOE || 'THE WARDEN', ffoe: E.FORM || 'djemso', boss: E.BOSS || '', every: +(E.EVERY || 1), rest: +(E.REST || 40) });
r.imgs.forEach((s, i) => writeFileSync(path.join(out, String(i).padStart(3, '0') + '.jpg'), Buffer.from(s.split(',')[1], 'base64')));
console.log(r.log.join('\n'), '\n' + r.imgs.length, 'pictures', errors.slice(0, 4));
await browser.close();

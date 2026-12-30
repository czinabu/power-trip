// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CUTSCENES SMOKE TEST — the campaign's in-engine scenes (game/cutscene.js) on the BUILT game, as both heroes:
//   · a chapter's opening plays when its card closes, holds the fight still, and hands back to play on its own
//   · a tap of Space moves a scene on a line, holding Space skips it, and a chapter's talk plays on set in its opening
//   · watched or skipped, it hands back play facing the way the chapter set the hero down, with every squadmate in sight
//   · a mission duel's entrance plays before its foe, and the foe steps in once it ends
//   · co-op: the host's duel entrance plays for the guest too; a skip is a vote: the guest's alone shows the host
//     "<NAME> WANTS TO SKIP" and keeps both watching, and the host's agreeing ends it for both
//   npm run build && npm run smoke:cutscenes

import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9021';
const server = PeerServer({ port: 9021, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const poll = { timeout: 120000, polling: 250 };   // a slow runner's sim crawls: a mission takes a while to reach its duel

async function open(name){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url);
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  return page;
}
async function play(page, hero){
  await page.$eval('#hero-' + hero, el => el.click()); await page.$eval('#mode-campaign', el => el.click());
  for (let i = 0; i < 5 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){
    if (await page.isVisible('#goText')) await page.click('#goText', { timeout: 2000 }).catch(() => {});
    if (await page.isVisible('#forms [data-go]')) await page.click('#forms [data-go]', { timeout: 2000 }).catch(() => {});   // the Jedi's forms page before the fight: FIGHT
    await page.waitForTimeout(800);
  }
}
const begin = (page) => page.evaluate(() => { const b = document.querySelector('#chapcard.open [data-go]'); if (b) b.click(); });
const fail = (msg) => { throw new Error(msg); };
const yawOf = (page) => page.evaluate(() => GAME.G.yaw);
// a scene is over: the hero looks the way they did before it, and nobody it kept out of sight (a squadmate whose own figure talked) is still gone
async function handedBack(page, hero, set, how){
  const r = await page.evaluate((y) => ({ off: Math.round(Math.abs(Math.atan2(Math.sin(GAME.G.yaw - y), Math.cos(GAME.G.yaw - y))) * 180 / Math.PI), gone: GAME.squad.allies.filter(a => a.group && !a.group.visible).map(a => a.def.name) }), set);
  if (r.off > 3) fail(`${hero}: an opening ${how} handed back play facing ${r.off} degrees off`);
  if (r.gone.length) fail(`${hero}: still out of sight after an opening ${how}: ${r.gone.join(', ')}`);
}

let ok = false;
try {
  /* ---------- solo, both heroes ---------- */
  for (const hero of ['jedi', 'mando']){
    const page = await open(hero);
    await play(page, hero);
    await page.waitForFunction(() => document.querySelector('#chapcard.open'), null, poll);
    const set1 = await yawOf(page);
    await begin(page);
    if (!(await page.evaluate(() => GAME.G.cutscene && document.getElementById('cutscene').classList.contains('on')))) fail(hero + ': chapter 1 opened without its scene');
    const gt = await page.evaluate(() => GAME.G.gt);
    await page.waitForTimeout(1500);
    if (await page.evaluate((g) => GAME.G.gt !== g, gt)) fail(hero + ': the fight ran on under the opening scene');
    // it ends on its own, shot by shot: the limit is on each shot, not the whole scene (over a minute of frames, more than
    // a slow runner draws in one limit), so a scene that sticks on a shot still fails
    const shotNow = () => page.evaluate(() => GAME.G.cutscene ? GAME.cutscene.shotInfo().split(':')[0] : null);
    for (let at = await shotNow(); at !== null; at = await shotNow())
      await page.waitForFunction(was => !GAME.G.cutscene || GAME.cutscene.shotInfo().split(':')[0] !== was, at, poll);
    if (await page.evaluate(() => document.body.classList.contains('cutscene'))) fail(hero + ': the letterbox stayed up');
    await handedBack(page, hero, set1, 'watched to its end');
    if (hero === 'jedi' && !(await page.evaluate(() => GAME.G.talkStaged === 'last-lesson'))) fail(hero + ': chapter 1\'s scene with Ilsa was not staged in the opening');
    // ...and holding Space skips one (chapter 2's opening, with the Inquisitor or VX-7 watching)
    await page.evaluate(() => GAME.startChapter(1)); const set2 = await yawOf(page); await begin(page);
    if (!(await page.evaluate(() => GAME.G.cutscene))) fail(hero + ': chapter 2 opened without its scene');
    // a tap of Space moves it on a line, and doesn't throw the scene away
    await page.waitForTimeout(1500);   // (past the scene's first moment, where a mashed jump doesn't count)
    const shot = () => page.evaluate(() => +GAME.cutscene.shotInfo().split(':')[0]);
    const before = await shot();
    await page.keyboard.press(' ');
    await page.waitForTimeout(200);
    if (!(await page.evaluate(() => GAME.G.cutscene))) fail(hero + ': a tap of Space skipped the scene');
    if (!((await shot()) > before)) fail(hero + ': a tap of Space did not move the scene on');
    await page.keyboard.down(' '); await page.waitForTimeout(1200); await page.keyboard.up(' ');
    if (await page.evaluate(() => GAME.G.cutscene)) fail(hero + ': holding Space did not skip the scene');
    await handedBack(page, hero, set2, 'skipped');
    // a mission duel: its entrance, then the foe
    await page.evaluate(() => GAME.startMission('trial-knight', 0));
    await page.waitForFunction(() => GAME.G.cutscene, null, poll);
    if (await page.evaluate(() => GAME.enemies.some(e => e.champion))) fail(hero + ': the duel foe stepped in before its entrance');
    await page.evaluate(() => GAME.cutscene.skipScene());
    await page.waitForFunction(() => GAME.enemies.some(e => e.champion), null, poll);
    // a retry after a death doesn't replay it
    await page.evaluate(() => GAME.startMission('trial-knight', 0, false, { retry: true }));
    await page.waitForFunction(() => GAME.enemies.some(e => e.champion) || GAME.G.cutscene, null, poll);
    if (await page.evaluate(() => GAME.G.cutscene)) fail(hero + ': the duel entrance replayed') ;
    await page.close();
    console.log(hero + ': opening, skip and duel entrance OK');
  }

  /* ---------- co-op: the host's duel entrance reaches the guest; the guest's skip ends both ---------- */
  const host = await open('host'), guest = await open('guest');
  // nobody plays either hero: on a slow machine the host fell before the guest had loaded in, and then there was no mission left to join
  for (const p of [host, guest]) await p.evaluate(() => { setInterval(() => { if (GAME.G.mode === 'play') GAME.player.hp = GAME.player.maxHp; }, 100); });
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  for (const p of [host, guest]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await host.click('#coopclose'); await guest.click('#coopclose');
  await host.evaluate(() => localStorage.setItem('sw_mission_refuge_jedi', '1'));   // missions stay locked until the campaign clears them
  await host.$eval('#hero-jedi', el => el.click()); await host.$eval('#mode-mission', el => el.click()); await host.click('#msn-refuge');
  for (let i = 0; i < 5 && !(await host.evaluate(() => GAME.G.mode === 'play')); i++){
    if (await host.isVisible('#goText')) await host.click('#goText', { timeout: 2000 }).catch(() => {});
    if (await host.isVisible('#forms [data-go]')) await host.click('#forms [data-go]', { timeout: 2000 }).catch(() => {});   // the Jedi's forms page before the fight: FIGHT
    await host.waitForTimeout(800);
  }
  await guest.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
  await guest.$eval('#hero-mando', el => el.click()); await guest.click('#mode-coop'); await guest.click('#coopjoinrun');
  for (let i = 0; i < 5 && !(await guest.evaluate(() => GAME.G.mode === 'play')); i++){
    if (await guest.isVisible('#goText')) await guest.click('#goText', { timeout: 2000 }).catch(() => {});
    if (await guest.isVisible('#forms [data-go]')) await guest.click('#forms [data-go]', { timeout: 2000 }).catch(() => {});   // the Jedi's forms page before the fight: FIGHT
    await guest.waitForTimeout(800);
  }
  if (!(await guest.evaluate(() => GAME.G.coopGuest && GAME.G.mission))) fail('the guest did not join the host\'s mission');
  await host.evaluate(() => GAME.startMission('refuge', 2));   // straight on to the duel (the guest follows the restart)
  await host.waitForFunction(() => GAME.G.cutscene, null, poll);
  await guest.waitForFunction(() => GAME.G.cutscene, null, poll);
  await host.waitForFunction(() => GAME.coopRun.guestScene, null, poll);   // the host's foes hold for the guest's scene too
  await guest.bringToFront();   // (a tab in the background gets no frames, and a hold is timed by them)
  await guest.keyboard.down(' '); await guest.waitForTimeout(1200); await guest.keyboard.up(' ');   // the guest asks to skip: nothing ends until the host agrees
  await host.waitForFunction(() => /WANTS TO SKIP/.test(document.querySelector('#cutscene .cs-vote').textContent), null, poll);
  if (!(await host.evaluate(() => GAME.G.cutscene)) || !(await guest.evaluate(() => GAME.G.cutscene))) fail('one player\'s skip ended a co-op scene alone');
  if (!/WAITING FOR YOUR PARTNER/.test(await guest.evaluate(() => document.querySelector('#cutscene .cs-vote').textContent))) fail('the guest is not told it is waiting on the host');
  if (process.env.SHOT) await host.screenshot({ path: process.env.SHOT });
  await host.bringToFront();
  await host.keyboard.down(' '); await host.waitForTimeout(1200); await host.keyboard.up(' ');   // the host agrees: both scenes end
  await host.waitForFunction(() => !GAME.G.cutscene, null, poll);
  await guest.waitForFunction(() => !GAME.G.cutscene, null, poll);
  await host.waitForFunction(() => !GAME.coopRun.guestScene, null, poll);
  await host.waitForFunction(() => GAME.enemies.some(e => e.champion), null, poll);
  console.log('co-op: shared duel entrance and skip vote OK');

  if (errors.length) fail('page errors:\n  ' + errors.slice(0, 8).join('\n  '));
  ok = true;
  console.log('CUTSCENES SMOKE OK');
} catch(e){
  console.error('CUTSCENES SMOKE FAILED: ' + e.message);
  if (errors.length) console.error(errors.slice(0, 8).join('\n'));
}
await browser.close();
server.close && server.close();
process.exit(ok ? 0 : 1);

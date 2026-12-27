// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP CAMPAIGN SMOKE TEST — the shared campaign fight: two browsers on the BUILT game, the host starts the campaign, the
// guest joins it from the co-op panel; then the guest must be on the same level with the host's foes as puppets, and
// follow the host's wave clear.
//   npm run build && npm run smoke:coop-campaign

import { chromium } from 'playwright';
import { waitGame } from './game-wait.mjs';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9019';
const server = PeerServer({ port: 9019, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const poll = { timeout: 120000, polling: 250 };   // on a timer (only one page is in the foreground), and long: on a slow runner two to four browsers run the sim at a fraction of real time

async function open(name){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
          localStorage.setItem('sw_camp_jedi', '1'); localStorage.setItem('sw_camp_mando', '1'); } catch(e){}   // Survival unlocked
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  return page;
}
const connected = (page) => page.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);

let ok = false;
try {
  const host = await open('host'), guest = await open('guest');
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  await Promise.all([connected(host), connected(guest)]);
  await host.click('#coopclose');
  // the host starts Survival
  await host.$eval('#hero-jedi', el => el.click()); await host.$eval('#mode-campaign', el => el.click());
  for (let i = 0; i < 5 && !(await host.evaluate(() => GAME.G.mode === 'play')); i++){
    if (await host.isVisible('#goText')) await host.click('#goText', { timeout: 2000 }).catch(() => {});
    if (await host.isVisible('#forms [data-go]')) await host.click('#forms [data-go]', { timeout: 2000 }).catch(() => {});   // the Jedi's forms page before the fight: FIGHT
    await host.waitForTimeout(800);
  }
  const begin = (page) => page.evaluate(() => { const b = document.querySelector('#chapcard.open [data-go]'); if (b) b.click(); GAME.cutscene.skipScene(); });   // the chapter card, and its opening scene (tools/smoke/cutscenes.mjs tests those)
  await host.waitForFunction(() => document.querySelector('#chapcard.open'), null, poll); await begin(host);
  // the Jedi's story opens on its prologue, a one-on-one sparring duel: go on to chapter 1, the siege's waves
  await host.evaluate(() => GAME.startChapter(1)); await begin(host);
  await host.evaluate(() => GAME.squad.clearSquad());   // (Master Vael fights on the steps beside the host: only the foes' sync is tested here, so he doesn't thin the wave out first)
  // (nobody plays the host while the guest comes in, and its first foes can end the run before the guest is there)
  await host.evaluate(() => { setInterval(() => { if (GAME.G.mode === 'play' && !GAME.player.downed) GAME.player.hp = 9999; }, 100); });
  // the guest sees the run and joins it
  await guest.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
  await guest.click('#coopclose'); await guest.$eval('#hero-mando', el => el.click());
  await guest.click('#mode-coop'); await guest.click('#coopjoinrun');
  for (let i = 0; i < 5 && !(await guest.evaluate(() => GAME.G.mode === 'play')); i++){
    if (await guest.isVisible('#goText')) await guest.click('#goText', { timeout: 2000 }).catch(() => {});
    if (await guest.isVisible('#forms [data-go]')) await guest.click('#forms [data-go]', { timeout: 2000 }).catch(() => {});   // the Jedi's forms page before the fight: FIGHT
    await guest.waitForTimeout(800);
  }
  if (!(await guest.evaluate(() => GAME.G.coopGuest))) throw new Error('the guest did not join the host\'s run');
  if (!(await guest.evaluate(() => GAME.G.chapter === 1 && document.querySelector('#chapcard.open')))) throw new Error('the guest did not join the host\'s chapter');
  await begin(guest);
  if (!(await guest.evaluate(() => GAME.G.coopGuest))) throw new Error('the guest did not join the host\'s campaign');
  if (await guest.evaluate(() => GAME.G.endless)) throw new Error('the guest joined Survival, not the campaign');
  await waitGame(host, () => GAME.enemies.length >= 3, null, { what: 'three foes on the host' });   // (they drop in on the game's clock: game-wait.mjs)
  await guest.waitForFunction(() => GAME.enemies.filter(e => e.net).length >= 3, null, poll);
  if (await guest.evaluate(() => GAME.enemies.some(e => !e.net))) throw new Error('the guest is running foes of its own');
  // the host's wave clears mid-chapter: the guest gets its own clear bonus (XP toward its next skill point), no upgrade screen
  const w0 = await host.evaluate(() => GAME.G.wave), xp0 = await guest.evaluate(() => GAME.G.xpEarned || 0);
  await host.evaluate(() => { for (const e of GAME.enemies) GAME.damageEnemy(e, 99999, null, 0, false, false); GAME.G.spawnQueue.length = 0; });
  // (the wave's clear lands a short beat of GAME time after the last foe falls: game-wait.mjs)
  await waitGame(guest, (x) => (GAME.G.xpEarned || 0) > x, xp0, { clock: host, what: 'the guest\'s clear bonus' });
  await waitGame(host, (w) => GAME.G.wave === w + 1, w0, { what: 'the host\'s next wave' });
  if (await guest.evaluate(() => GAME.G.skillSelect)) throw new Error('the guest\'s upgrade screen opened mid-chapter');
  // the host moves on to a mission chapter: the guest follows it there, shown the host's objectives
  await guest.evaluate(() => { document.getElementById('skilltree').style.display = 'none'; GAME.G.skillSelect = false; });
  await host.evaluate(() => GAME.startChapter(3)); await begin(host);
  await guest.waitForFunction(() => GAME.G.chapter === 3 && GAME.G.mission && GAME.G.coopGuest && GAME.missionState().def.id === 'refuge', null, poll);
  await begin(guest);
  // the story's voice lines: what the host's chapter says, the guest hears too (game/story.js comms)
  await host.evaluate(() => GAME.storyBeat('escape'));
  await guest.waitForFunction(() => /looked at the transport|foundlings come first/.test(document.querySelector('#comms .cm-say').textContent), null, poll);
  // the host moves on to the next level: the guest follows, still a guest
  await guest.evaluate(() => { document.getElementById('skilltree').style.display = 'none'; GAME.G.skillSelect = false; });
  await host.evaluate(() => GAME.startLevel(1, { resume: true }));
  await guest.waitForFunction(() => GAME.G.levelIdx === 1 && GAME.G.coopGuest, null, poll);
  // (on that level) the final boss: the Jedi's is Darth Vexis, a duellist foe with the final boss layer on it (boss/finale.js).
  // The guest gets his puppet as its finale; its blows reach the host's boss; his blows reach across; a phase turn and his
  // defeat show on the guest's screen too
  await guest.evaluate(() => { document.getElementById('skilltree').style.display = 'none'; GAME.G.skillSelect = false; });
  await host.evaluate(() => { for (const e of GAME.enemies) GAME.damageEnemy(e, 99999, null, 0, false, false); GAME.G.spawnQueue.length = 0; GAME.shared.levelPhase = 'bossfight'; GAME.spawnBoss(); });
  // (every wait from here on follows the host's game clock: on a slow runner two minutes is only a few seconds of the fight)
  const onHostClock = { clock: host };
  await waitGame(guest, () => GAME.finale && GAME.finale.net, null, { ...onHostClock, what: 'the boss on the guest' });
  // (the share of his health left, not the points: a guest counted in only after he spawned scales him up, boss/duo.js)
  const bhp = await host.evaluate(() => GAME.finale.hp / GAME.finale.maxHp);
  await guest.evaluate(() => GAME.damageEnemy(GAME.finale, 60, null, 0, false, false));
  await waitGame(host, (h) => GAME.finale && GAME.finale.hp / GAME.finale.maxHp < h - 0.005, bhp, { what: 'the guest\'s blow on the host\'s boss' });
  const ghp = await guest.evaluate(() => GAME.player.hp);
  await host.evaluate(() => { const b = GAME.finale; GAME.coopHooks.hurt(b, 7, b.group.position, 'bossmelee', false); });
  await waitGame(guest, (h) => GAME.player.hp < h, ghp, { ...onHostClock, what: 'the boss\'s blow on the guest' });
  await host.bringToFront();   // the beat and the defeat run on the host's frames, which a background page does not get
  await host.evaluate(() => GAME.finaleMove('beat'));
  await waitGame(guest, () => /PHASE II/.test((document.getElementById('bossphase') || {}).textContent || ''), null, { ...onHostClock, what: 'phase II on the guest\'s screen' });
  // the host's boss falls: the guest's fight ends too
  await host.evaluate(() => { GAME.finaleMove('repulse', 3); GAME.finale.hp = 1; });
  await waitGame(guest, () => { const s = GAME.lastBlowState(); return s && s.stage === 'wait' && s.armed; }, null, { ...onHostClock, what: 'the boss on his knees on the guest\'s screen' });
  await host.evaluate(() => GAME.lastBlow('strike'));   // (he waits there until one of them ends it: boss/last-blow.js)
  await waitGame(guest, () => GAME.G.mode !== 'play' && !GAME.finale, null, { ...onHostClock, what: 'the end of the guest\'s fight' });
  ok = true;
  console.log('ok   co-op campaign: the guest joined the host\'s level, shows its foes as puppets, and followed the wave clear');
} catch(e){ errors.push(e.message); for (const p of browser.contexts().flatMap(c => c.pages())) errors.push(JSON.stringify(await p.evaluate(() => ({ mode: GAME.G.mode, guest: GAME.G.coopGuest, lv: GAME.G.levelIdx, wave: GAME.G.wave, phase: GAME.shared.levelPhase, chapter: GAME.G.chapter, gt: +GAME.G.gt.toFixed(1), foes: GAME.enemies.map(e => [e.nid, !!e.net]), boss: GAME.finale ? [GAME.finale.state, GAME.finale.hp, !!GAME.finale.net] : null, status: document.getElementById('coopstatus').textContent })).catch(x => x.message))); }
await browser.close(); server.close?.();
if (!ok || errors.length){ console.error('FAIL co-op campaign\n' + errors.join('\n')); process.exit(1); }
process.exit(0);

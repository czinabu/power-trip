// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST BLOW FOR TWO: a final boss beaten in a shared campaign (boss/last-blow.js), on the BUILT game with the drawing off.
// A Jedi hosts the story's last chapter with a Mandalorian in it, and Darth Vexis goes down on his knees on both screens:
//   strike   both are asked what becomes of him, then the GUEST walks up and ends it: the same ending on both
//   spare    both pick mercy: nobody strikes, and he lives on both screens
//   handoff  the host leaves him kneeling: the guest has the room now, he is on his knees again there, and it ends him
//   npm run build && npm run smoke:coop-lastblow [strike|spare|handoff]

import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = +(process.env.PEER_PORT || 9051);
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
const poll = { timeout: 60000, polling: 200 };
const server = PeerServer({ port: PORT, host: '127.0.0.1', path: '/' });
const browser = await launchSimBrowser(), errors = [];
let pages = {};

async function open(name){
  const page = await (await browser.newContext({ viewport: { width: 480, height: 270 } })).newPage();
  page.on('pageerror', e => errors.push(name + ': ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1');
      for (const h of ['jedi', 'mando', 'trooper']) localStorage.setItem('sw_trained_' + h, '1');
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {};
    setInterval(() => { if (GAME.G.mode === 'play') GAME.player.hp = Math.max(GAME.player.hp, 100); }, 20); });
  return page;
}
// scenes, upgrades and pop-ups out of the way, but never a story's choice: that one is the test's to make
const past = () => { const { G } = GAME; if (G.cutscene) GAME.cutscene.skipScene();
  for (const sel of ['#chapcard.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open [data-next]', '#meditate.open [data-go]', '#armorypick.open [data-go]', '#armory.open [data-go]']){
    const b = document.querySelector(sel); if (b && !b.closest('.cc-choice')) b.click(); }
  if (G.skillSelect && document.getElementById('skilltree').style.display.includes('flex')) document.getElementById('continueBtn').click(); };
const info = () => ({ mode: GAME.G.mode, guest: !!GAME.G.coopGuest, ch: GAME.G.chapter, story: GAME.G.story, last: GAME.lastBlowState(), cut: !!GAME.G.cutscene, card: (document.querySelector('#chapcard.open') || { innerText: '' }).innerText.replace(/\s+/g, ' ').slice(0, 90), up: [...document.querySelectorAll('.open')].map(x => x.id || x.className).join(' '),
  boss: GAME.finale ? [GAME.finale.state, Math.round(GAME.finale.hp), !!GAME.finale.dead, !!GAME.finale.beaten] : null });
async function until(page, fn, seconds, what){
  for (const t0 = Date.now(); Date.now() - t0 < seconds * 1000;){
    for (const p of Object.values(pages)) await p.evaluate(past);
    const v = await page.evaluate(fn); if (v) return v;
    await page.waitForTimeout(120);
  }
  const at = []; for (const k in pages) at.push(k + ' ' + JSON.stringify(await pages[k].evaluate(info).catch(e => e.message)));
  throw new Error(what + ' never happened · ' + at.join(' · '));
}
const need = (ok, why) => { if (!ok) throw new Error(why); };
const stage = (s) => `GAME.lastBlowState() && GAME.lastBlowState().stage === '${s}'`;

// a pair in the Jedi's last chapter, at the boss
async function atTheThrone(){
  for (const k in pages) await pages[k].context().close();
  pages = {};
  const host = await open('host'), guest = await open('guest');
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  for (const p of [host, guest]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  await host.click('#coopclose');
  const intoPlay = async (page) => { for (let i = 0; i < 20 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){ if (await page.isVisible('#goText')) await page.click('#goText', { timeout: 2000 }).catch(() => {}); await page.waitForTimeout(500); } };
  await host.$eval('#mode-campaign', el => el.click()); await host.$eval('#hero-jedi', el => el.click()); await intoPlay(host);
  pages.host = host;
  await until(host, () => GAME.G.mode === 'play' && !GAME.G.cardUp, 30, 'the host\'s campaign');
  // (his checkpoint at the boss, as a fall to him leaves it: straight to the throne)
  await host.evaluate(() => { const { G } = GAME, list = GAME.chapters(), pos = list.length - 1; G.checkpoint = { idx: list[pos].level, ch: pos, waveTotal: 24, boss: true, bossWaveTotal: 28 }; GAME.startChapter(pos, { retry: true }); });
  await guest.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
  await guest.click('#coopclose'); await guest.$eval('#hero-mando', el => el.click());
  await guest.click('#mode-coop'); await guest.click('#coopjoinrun'); await intoPlay(guest);
  pages.guest = guest;
  await until(host, () => !!GAME.finale && !GAME.G.cutscene, 90, 'the boss on the host');
  await until(guest, () => !!GAME.finale && GAME.finale.net && !GAME.G.cutscene, 60, 'the boss on the guest');
  need(await host.evaluate(() => GAME.finale.fin.id === 'vexis'), 'it is not Darth Vexis in the Jedi\'s last chapter');
  return { host, guest };
}
// he is beaten: on his knees on both screens, out of the fight, and nobody has won anything yet
async function beaten({ host, guest }){
  await host.evaluate(() => GAME.finaleMove('defeat', 3));
  for (const [p, n] of [[host, 'host'], [guest, 'guest']]) await until(p, stage('wait'), 40, 'Vexis on his knees on the ' + n);
  need(await guest.evaluate(() => GAME.finale && GAME.finale.beaten && !GAME.finale.dead && GAME.G.mode === 'play'), 'the guest\'s fight ended before the last blow');
}
async function bothPick(pages, key){
  for (const [p, n] of [[pages.host, 'host'], [pages.guest, 'guest']]){
    await until(p, () => !!document.querySelector('#chapcard.open .cc-choice'), 30, 'the ' + n + ' being asked what becomes of him');
    need(await p.evaluate((k) => { const o = document.querySelector('#chapcard.open [data-go="' + k + '"]'); if (o) o.click(); return !!o; }, key), 'no ' + key + ' on the ' + n + '\'s card');
  }
  for (const p of [pages.host, pages.guest]) await until(p, () => { const b = document.querySelector('#chapcard.open [data-go="go"], #chapcard.open .gv-go'); if (b) b.click(); return !document.querySelector('#chapcard.open'); }, 40, 'the group\'s pick settling');
}
const strike = async (page) => {   // up to him, and one press
  await until(page, () => { const e = GAME.finale, p = GAME.player.group.position, q = e && e.group.position; if (!e) return false;
    p.set(q.x + Math.sin(e.group.rotation.y) * 2.3, p.y, q.z + Math.cos(e.group.rotation.y) * 2.3); GAME.G.yaw = Math.atan2(q.x - p.x, q.z - p.z);
    return document.getElementById('lastblowp').classList.contains('on') && GAME.lastBlowState().up > 1; }, 30, 'the prompt');
  for (const type of ['mousedown', 'mouseup']) await page.evaluate((type) => document.dispatchEvent(new MouseEvent(type, { button: 0, bubbles: true })), type);
};
const wonBoth = async (pages, ending) => {
  for (const [p, n] of Object.entries(pages).map(([k, p]) => [p, k])){
    await until(p, () => GAME.G.mode === 'victory', 90, 'the ' + n + '\'s victory');
    const s = await p.evaluate(() => GAME.G.story && GAME.G.story.vexis);
    need(s === ending, 'the ' + n + '\'s story says ' + s + ', not ' + ending);
  }
};

const CASES = {
  async strike(){
    const P = await atTheThrone(); await beaten(P);
    await bothPick(P, 'ended');
    await until(P.guest, () => GAME.lastBlowState() && GAME.lastBlowState().armed, 20, 'the guest being told he can be ended');
    need(!(await P.guest.evaluate(() => GAME.lastBlowState().can.spare)), 'the guest was offered mercy after the vote');
    await strike(P.guest);
    await until(P.host, () => { const s = GAME.lastBlowState(); return !s || s.stage === 'fell' || s.stage === 'over'; }, 15, 'the guest\'s blow reaching the host');
    await wonBoth(P, 'ended');
    return 'both chose his end, the guest\'s blow was the last one, and both stories say so';
  },
  async spare(){
    const P = await atTheThrone(); await beaten(P);
    await bothPick(P, 'vael');
    for (const [p, n] of [[P.host, 'host'], [P.guest, 'guest']]) await until(p, () => { const s = GAME.lastBlowState(); return !s || s.stage === 'spare' || s.stage === 'over'; }, 15, 'the ' + n + ' sparing him');
    await wonBoth(P, 'vael');
    return 'both chose mercy: no blow, and he lives in both stories';
  },
  async handoff(){
    const P = await atTheThrone(); await beaten(P);
    await until(P.guest, () => !!document.querySelector('#chapcard.open .cc-choice'), 30, 'the guest being asked');
    const was = await P.guest.evaluate(() => { const p = GAME.finale.group.position; return [p.x, p.z]; });
    await P.host.evaluate(() => document.getElementById('coopleave').click()); delete pages.host;
    await until(P.guest, () => !GAME.G.coopGuest && !!GAME.finale && !GAME.finale.net, 60, 'the guest having the fight');
    const now = await P.guest.evaluate(() => { const p = GAME.finale.group.position; return [p.x, p.z]; });
    need(Math.hypot(now[0] - was[0], now[1] - was[1]) < 1.5, 'he is kneeling somewhere else: ' + was + ' and now ' + now);
    // (the card it already had is answered first, with nobody left to count it; then the end of him is this player's)
    await until(P.guest, () => { const o = document.querySelector('#chapcard.open [data-go="ended"], #chapcard.open [data-go="go"]'); if (o) o.click(); const s = GAME.lastBlowState(); return s && s.stage === 'wait' && s.armed && !document.querySelector('#chapcard.open'); }, 60, 'him on his knees again there');
    need(await P.guest.evaluate(() => GAME.finale.beaten && GAME.finale.fin.phase === 3), 'he came back to fight');
    await strike(P.guest);
    await wonBoth({ guest: P.guest }, 'ended');
    return 'the host left him kneeling, and the guest ended it';
  },
};
const only = process.argv.slice(2).filter(k => CASES[k]);
for (const k of only.length ? only : Object.keys(CASES)){
  try { console.log('ok   ' + k + ': ' + await CASES[k]()); } catch(e){ errors.push(k + ': ' + e.message); }
  if (errors.length) break;
}
await browser.close(); server.close?.();
if (errors.length){ console.error('\nCO-OP LAST BLOW FAILED:\n' + [...new Set(errors)].slice(0, 20).join('\n')); process.exit(1); }
console.log('\nthe last blow holds for two');
process.exit(0);

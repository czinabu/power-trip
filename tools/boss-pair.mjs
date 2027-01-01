// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TWO PLAYERS AT THE LAST BOSS: two browsers joined over a local PeerServer, on the BUILT game with the drawing off, for the tests
// of those fights in co-op.
//   const R = await bossPair(port)
//   R.atTheThrone({ guest, before, host, boss })   a Jedi (or `host`: and then his `boss`) hosts the story's last chapter, up to its boss, with a partner in it ('mando' unless
//                                      told otherwise) → { host, guest }. before(host): what the fight has been through by the time
//                                      the partner comes in
//                                      (mission: that mission by itself instead, up to its boss · named: up to its last named duel instead ·
//                                      chapter: with named, that chapter of the story, by its id)
//   R.until(page, fn, seconds, what)   waits for it on that page, with whatever pops up by itself put away on both (never a story's
//                                      choice: that is the test's to make)
//   R.pages, R.errors, R.close()
// Neither hero can fall: their health is topped up all the while.
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import { launchSimBrowser } from './sim-browser.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), poll = { timeout: 60000, polling: 200 };
export const need = (ok, why) => { if (!ok) throw new Error(why); };
const past = () => { const { G } = GAME; if (G.cutscene) GAME.cutscene.skipScene();
  for (const sel of ['#chapcard.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open [data-next]', '#meditate.open [data-go]', '#armorypick.open [data-go]', '#armory.open [data-go]']){
    const b = document.querySelector(sel); if (b && !b.closest('.cc-choice')) b.click(); }
  if (G.skillSelect && document.getElementById('skilltree').style.display.includes('flex')) document.getElementById('continueBtn').click(); };
const info = () => ({ mode: GAME.G.mode, guest: !!GAME.G.coopGuest, ch: GAME.G.chapter, story: GAME.G.story, last: GAME.lastBlowState(), storm: GAME.vexisStorm.stormInfo(), cut: !!GAME.G.cutscene, card: (document.querySelector('#chapcard.open') || { innerText: '' }).innerText.replace(/\s+/g, ' ').slice(0, 90), up: [...document.querySelectorAll('.open')].map(x => x.id || x.className).join(' '),
  boss: GAME.finale ? [GAME.finale.state, Math.round(GAME.finale.hp), !!GAME.finale.dead, !!GAME.finale.beaten] : null });

export async function bossPair(port){
  const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + port;
  const server = PeerServer({ port, host: '127.0.0.1', path: '/' }), browser = await launchSimBrowser(), errors = [], pages = {};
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
  async function until(page, fn, seconds, what){
    for (const t0 = Date.now(); Date.now() - t0 < seconds * 1000;){
      for (const p of Object.values(pages)) await p.evaluate(past);
      const v = await page.evaluate(fn); if (v) return v;
      await page.waitForTimeout(120);
    }
    const at = []; for (const k in pages) at.push(k + ' ' + JSON.stringify(await pages[k].evaluate(info).catch(e => e.message)));
    throw new Error(what + ' never happened · ' + at.join(' · '));
  }
  async function atTheThrone({ guest: hero = 'mando', before = null, host: lead = 'jedi', boss = 'vexis', mission = null, named = false, chapter = null } = {}){
    for (const k in pages){ await pages[k].context().close(); delete pages[k]; }
    const host = await open('host'), guest = await open('guest');
    await host.click('#mode-coop'); await host.click('#coophost');
    await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
    const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
    await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
    for (const p of [host, guest]) await p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
    await host.click('#coopclose');
    const intoPlay = async (page) => { for (let i = 0; i < 20 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){ if (await page.isVisible('#goText')) await page.click('#goText', { timeout: 2000 }).catch(() => {}); await page.waitForTimeout(500); } };
    await host.$eval('#mode-campaign', el => el.click()); await host.$eval('#hero-' + lead, el => el.click()); await intoPlay(host);
    pages.host = host;
    await until(host, () => GAME.G.mode === 'play' && !GAME.G.cardUp, 30, 'the host\'s campaign');
    // (his checkpoint at the boss, as a fall to him leaves it: straight to the throne)
    if (chapter) await host.evaluate((id) => { GAME.G.story = {}; GAME.startChapter(GAME.chapters().findIndex(c => c.id === id)); }, chapter);
    else if (mission) await host.evaluate(([id, named]) => { GAME.G.missionId = id; GAME.startMission(id, GAME.missionById(id).objectives.findIndex(o => named ? o.kind === 'duel' : o.finale)); GAME.G.mode = 'play'; }, [mission, named]);
    else await host.evaluate(() => { const { G } = GAME, list = GAME.chapters(), pos = list.length - 1; if (list[pos].kind !== 'mission') G.checkpoint = { idx: list[pos].level, ch: pos, waveTotal: 24, boss: true, bossWaveTotal: 28 }; GAME.startChapter(pos, { retry: true }); });
    // (a mission's chapter: on through what comes before him)
    const up = () => named ? until(host, () => !GAME.G.cutscene && GAME.enemies.some(e => e.champion), 90, 'the duel on the host') : until(host, () => { const M = GAME.missionState(); if (GAME.G.mission && !GAME.finale && !GAME.G.cutscene && M.o && !M.o.finale) GAME.skipObjective(); return !!GAME.finale && !GAME.G.cutscene; }, 90, 'the boss on the host');
    if (before){ await up(); await before(host); }
    await guest.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
    await guest.click('#coopclose'); await guest.$eval('#hero-' + hero, el => el.click());
    await guest.click('#mode-coop'); await guest.click('#coopjoinrun'); await intoPlay(guest);
    pages.guest = guest;
    await up();
    if (named){ await until(guest, () => !GAME.G.cutscene && GAME.enemies.some(e => e.named), 60, 'the duel on the guest'); return { host, guest }; }
    await until(guest, () => !!GAME.finale && GAME.finale.net && !GAME.G.cutscene, 60, 'the boss on the guest');
    need(await host.evaluate(() => GAME.finale.fin.id) === boss, 'it is not ' + boss + ' in the ' + lead + '\'s last chapter');
    return { host, guest };
  }
  return { pages, errors, until, atTheThrone, close: async () => { await browser.close(); server.close?.(); } };
}

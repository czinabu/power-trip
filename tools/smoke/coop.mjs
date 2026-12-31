// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP SMOKE TEST — runs a local PeerServer, opens two browsers on the BUILT game (dist/index.html), hosts in one,
// joins from the other with the room code, has the guest join the host's campaign run from the co-op panel and checks
// each sees the other's hero, posed from the network and raising dust as they dash, and that enemies go after both heroes.
//   npm run build && npm run smoke:coop

import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9017';
const server = PeerServer({ port: 9017, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];

async function open(name){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 30000, polling: 250 });
  return page;
}
// poll on a timer: only one of the two pages is in the foreground, and the other gets no animation frames
const connected = (page) => page.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, { timeout: 30000, polling: 250 });

let ok = false;
try {
  const host = await open('host'), guest = await open('guest');
  // display names: typed in the panel, junk filtered, kept for next time; a blank one falls back to the seat
  await host.click('#mode-coop'); await host.fill('#coopname', '  Kit<>  Fisto!!'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, { timeout: 20000, polling: 250 });
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code);   // (this guest sets no name)
  await guest.click('#coopjoin');
  await Promise.all([connected(host), connected(guest)]);
  await host.waitForFunction(() => /KIT FISTO/.test(document.getElementById('cooproster').textContent) && /PLAYER 2/.test(document.getElementById('cooproster').textContent), null, { timeout: 15000, polling: 250 });
  await guest.waitForFunction(() => /KIT FISTO/.test(document.getElementById('cooproster').textContent), null, { timeout: 15000, polling: 250 });
  if (process.env.SHOT) await host.screenshot({ path: process.env.SHOT });
  if (await host.evaluate(() => localStorage.getItem('sw_coop_name')) !== 'Kit Fisto') throw new Error('the name should be saved, filtered, for next time');
  // the host starts the campaign, and the guest joins that run from its co-op panel. (Each hero opens on its own story's
  // first chapter now, so two separate starts no longer land in the same fight: joining is the only way in.)
  const begin = (page) => page.evaluate(() => { const b = document.querySelector('#chapcard.open [data-go]'); if (b) b.click(); GAME.cutscene.skipScene(); });   // the chapter card, and its opening scene
  const play = async (page) => {
    for (let i = 0; i < 40; i++){   // (a busy machine takes half a minute over the first load)
      if (await page.evaluate(() => GAME.G.mode === 'play')) break;
      if (await page.isVisible('#goText')) await page.click('#goText', { timeout: 2000 }).catch(() => {});
      if (await page.isVisible('#forms [data-go]')) await page.click('#forms [data-go]', { timeout: 2000 }).catch(() => {});   // the Jedi's forms page before the fight: FIGHT
      await page.waitForTimeout(800);
    }
  };
  await host.click('#coopclose'); await host.$eval('#mode-campaign', el => el.click()); await host.$eval('#hero-jedi', el => el.click()); await play(host); await begin(host);
  // (nobody plays either of them: a host left standing in the opening duel fell before a slow machine's guest had joined)
  for (const page of [host, guest]) await page.evaluate(() => { setInterval(() => { if (GAME.G.mode === 'play' && !GAME.player.downed) GAME.player.hp = 9999; }, 100); });
  await guest.click('#coopclose'); await guest.$eval('#hero-mando', el => el.click());
  await guest.click('#mode-coop');
  await guest.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, { timeout: 20000, polling: 250 });
  await guest.click('#coopjoinrun'); await play(guest); await begin(guest);
  // the Jedi's story opens on its prologue, a sparring duel with Ilsa: the guest (a Mando) joins that too
  if (!(await guest.evaluate(() => GAME.G.coopGuest && GAME.G.chapter === 0 && GAME.missionState().def.id === 'last-lesson'))) throw new Error('the guest did not join the host\'s prologue');
  // ...then the host goes on to the siege, a crowd for both heroes, and the guest follows
  await host.evaluate(() => GAME.startChapter(1)); await begin(host);
  await guest.waitForFunction(() => GAME.G.coopGuest && GAME.G.chapter === 1, null, { timeout: 60000, polling: 250 }); await begin(guest);
  await host.evaluate(() => GAME.player.group.position.set(5, 0, 3));
  await guest.waitForFunction(() => GAME.partnerShown(), null, { timeout: 15000, polling: 250 });
  await host.waitForFunction(() => GAME.partnerShown(), null, { timeout: 15000, polling: 250 });
  // PHASE 1 — the partner is posed from the network (its arm moves as the other side's animation runs), counts as
  // being in the same fight, and enemies split between the two heroes
  const hp = await host.evaluate(() => { const p = GAME.player.group.position; return { x: p.x, z: p.z }; });
  await guest.evaluate((p) => GAME.player.group.position.set(p.x + 2, 0, p.z + 1), hp);
  for (const page of [host, guest]) await page.waitForFunction(() => GAME.partnerInfo().posed && GAME.partnerInfo().here, null, { timeout: 15000, polling: 250 });
  // (every joint a drawn body bends by is in the scene: one that isn't stays where the figure was built, and the skin that leans
  // on it is drawn all the way back to there, in long streaks. player/model/slim.js)
  for (const [name, page] of [['host', host], ['guest', guest]]){
    const loose = await page.evaluate(() => { let top = GAME.player.group, n = 0; while (top.parent) top = top.parent; top.traverse(o => { if (o.isSkinnedMesh && o.layers.mask & 1) for (const b of o.skeleton.bones){ let r = b; while (r.parent) r = r.parent; if (r !== top) n++; } }); return n; });
    if (loose) throw new Error(loose + ' joints of a figure on the ' + name + '\'s screen are out of the scene');
  }
  const arm0 = await guest.evaluate(() => GAME.partnerInfo().armR);
  await host.evaluate(() => { try { GAME.tryAttack(); } catch(e){} });   // the host (Jedi) swings
  await guest.waitForFunction((a) => JSON.stringify(GAME.partnerInfo().armR) !== JSON.stringify(a), arm0, { timeout: 15000, polling: 250 });
  // a dash of theirs throws the floor's dust up on this screen too (net/partner-moves.js): the push, then a boot down, each heard of once
  const moved = await guest.evaluate(() => GAME.partnerInfo().moved);
  const keys = (type) => host.evaluate(t => { const p = GAME.player; p.force = 100; p.stam = 130; for (const key of ['d', 'Shift']) document.dispatchEvent(new KeyboardEvent(t, { key, bubbles: true })); }, type);
  await host.waitForFunction(() => GAME.G.mode === 'play' && GAME.player.grounded && !GAME.player.flip && !(GAME.player.atkT > 0), null, { timeout: 15000, polling: 100 });
  await keys('keydown');
  await guest.waitForFunction((n) => GAME.partnerInfo().moved >= n + 2 && GAME.partnerInfo().dust > 0, moved, { timeout: 15000, polling: 50 }).catch(async () => { throw new Error('the partner\'s dash raised no dust here: ' + JSON.stringify(await guest.evaluate(() => GAME.partnerInfo())) + ' was ' + moved); });
  await keys('keyup');
  if (await guest.evaluate(() => document.querySelector('.partnertag').textContent) !== 'KIT FISTO · PADAWAN') throw new Error('the partner tag should carry their name and rank');
  // The siege's first foes only drop in a few GAME seconds into the chapter, and on a slow software-GL runner two
  // browsers can run the game at a tenth of real time (the frame step is capped), so a wall-clock wait here was a coin
  // toss. Wait on the host's game clock instead: some foe must be on the partner within 20 game seconds.
  const hunted = await (async () => {
    const gt0 = await host.evaluate(() => GAME.G.gt), wall = Date.now() + 240000;
    for (;;){
      for (const [name, page] of [['host', host], ['guest', guest]]) if (await page.evaluate(() => GAME.partnerInfo().hunters > 0)) return name;
      const gt = await host.evaluate(() => GAME.G.gt);
      if (gt - gt0 > 20 || Date.now() > wall) throw new Error('no foe went after the partner in ' + (gt - gt0).toFixed(1) + ' game seconds');
      await host.waitForTimeout(250);
    }
  })();
  ok = true;
  console.log('ok   co-op: connected with code ' + code + ', each side sees the other, the partner animates, and enemies on the ' + hunted + ' side go after the partner');
} catch(e){ errors.push(e.message); for (const p of browser.contexts().flatMap(c => c.pages())) errors.push(JSON.stringify(await p.evaluate(() => ({ roster: document.getElementById('cooproster').textContent, nm: localStorage.getItem('sw_coop_name'), info: GAME.partnerInfo(), mode: GAME.G.mode, status: document.getElementById('coopstatus').textContent })).catch(x => x.message))); }
await browser.close(); server.close?.();
if (!ok || errors.length){ console.error('FAIL co-op\n' + errors.join('\n')); process.exit(1); }
process.exit(0);

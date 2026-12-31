// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP HOME TELLS THE STORY SMOKE TEST — the party stands in the HOST's hub, so it is the host's story that lives there
// (data/home-folk.js, game/home-folk.js, game/home-talk.js). Two browsers on the BUILT game, the guest playing another hero
// with another story behind them:
//   · the guest meets who the host has won over, and the empty places of whoever the host has lost, never their own;
//   · what the hero himself says at an empty place comes under the host's hero, on both screens;
//   · the host's story moves on, and the room changes for the guest too;
//   · nothing of it is written in the guest's own save, and their questline says nothing of it.
//   npm run build && npm run smoke:coop-home-story   (HOST=jedi|mando|trooper|six)

import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9047';
const server = PeerServer({ port: 9047, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const poll = { timeout: 90000, polling: 250 };   // on a timer: only one of the two pages is in the foreground
const step = (what) => console.log('ok   ' + what);
const HOST = process.env.HOST || 'trooper', GUEST = HOST === 'jedi' ? 'mando' : 'jedi';
const HUB = { jedi: 'temple', mando: 'covert', trooper: 'kamino', six: 'academy' };
// the host's story while somebody is missing, and after they are home: the wing it shows in, who, and the chapters
const TALE = { jedi: ['hall', 'vael', 'mustafar', 'chains', 'THE JEDI'], mando: ['clan', 'rook', 'refuge', 'exegol', 'THE MANDALORIAN'], trooper: ['deck', 'captain', 'mustafar', 'chase', 'THE TROOPER'],
  six: ['longroom', 'lamp', 'other-door', 'ash-road', 'SITH', 'sefa'] }[HOST];   // (nobody is missing from the Sith's long room: it fills up. The last is who to look for then)
const W = { hub: HUB[HOST], hall: { jedi: 'hall', mando: 'forge', trooper: 'deck', six: 'hall' }[HOST] };

async function open(name){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript(() => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['temple', 'kamino', 'covert', 'academy']) localStorage.setItem('sw_hubwelcome_' + h, '1');   // (the hubs' first-visit welcome: game/hub-welcome.js has its own suite)
          localStorage.setItem('sw_camp_jedi', '1'); localStorage.setItem('sw_camp_mando', '1'); localStorage.setItem('sw_camp_trooper', '1'); } catch(e){}   // Survival unlocked
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  await page.goto(url);
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  return page;
}
const connected = (page) => page.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
const inHub = (page, wing) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), wing, poll);

const tale = (page, hero, chapters) => page.evaluate(([hero, ids]) => { GAME.PROFILE.profileOf(hero).tales = { [hero]: { did: Object.fromEntries(ids.map(c => [c, 1])), picks: {}, got: {} } }; }, [hero, chapters]);
const who = (page) => page.evaluate(() => GAME.hub.home().map(q => q.P.id + ':' + q.P.n + (q.F ? '' : ' (empty)')).join(', '));
const go = async (page, w) => { await page.evaluate((w) => GAME.hub.goWing(w), w); await inHub(page, w); };
let ok = false;
try {
  const host = await open('host'), guest = await open('guest');
  await tale(host, HOST, [TALE[2]]); await tale(guest, GUEST, [GUEST === 'jedi' ? 'trial-knight' : 'mustafar']);
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.click('#mode-coop'); await guest.fill('#coopcode', code); await guest.click('#coopjoin');
  await Promise.all([connected(host), connected(guest)]);
  await host.click('#coopclose');
  step('connected');

  // the host walks into the temple; the guest's co-op panel offers to join them there
  await host.$eval('#hero-' + HOST, el => el.click()); await host.click('#mode-temple'); await host.click('#goText');
  await inHub(host, W.hall);
  await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
  await guest.$eval('#hero-' + GUEST, el => el.click());
  await guest.click('#coopjointemple');
  await inHub(guest, W.hall);
  await guest.waitForFunction((h) => GAME.G.hubId === h, W.hub, poll);
  step(`the guest (${GUEST}) joins the host (${HOST}) in the host's hub: ${W.hub}`);
  await guest.waitForFunction(() => GAME.partnerShown(), null, poll);
  await host.waitForFunction(() => GAME.partnerShown(), null, poll);
  step('each sees the other in the grand hall');

  const [wing, id, , back, name, then = id] = TALE;
  await go(host, wing); await go(guest, wing);
  await guest.waitForFunction((id) => GAME.hub.home().some(q => q.P.id === id && q.P.gone && !q.F), id, poll);
  const a = await who(host), b = await who(guest); if (a !== b) throw new Error(`the guest meets ${b}, the host ${a}`);
  step(`the guest stands in the host's story: ${b}`);

  // the empty place, looked at by the guest: the words are the host's hero's
  await guest.evaluate((id) => { const { G, player } = GAME, P = GAME.hub.home().find(q => q.P.id === id).P, dx = P.face[0] - P.at[0], dz = P.face[1] - P.at[1], d = Math.hypot(dx, dz), x = P.at[0] + dx / d * 2.3, z = P.at[1] + dz / d * 2.3;
    const q=GAME.hub.point(G.hubWing,x,z); player.group.position.set(q.x,0.6,q.z); player.vel.set(0,0,0); G.yaw=player.faceYaw=Math.atan2(P.at[0]-x,P.at[1]-z); }, id);
  await guest.waitForFunction((name) => { const c = document.getElementById('comms'); return c.classList.contains('on') && c.querySelector('.cm-who').textContent.toUpperCase().includes(name); }, name, poll);
  step(`at the empty place the guest hears ${name}`);

  // the host plays on, and whoever was missing is home
  await tale(host, HOST, [TALE[2], back]); await host.evaluate(() => GAME.hub.startHub()); await inHub(host);
  await guest.waitForFunction((id) => GAME.hub.home().some(q => q.P.id === id && !q.P.gone && q.F), then, poll);
  step(`the host's story moves on, and the room changes round the guest: ${await who(guest)}`);

  const own = await guest.evaluate(([hub]) => ({ quests: JSON.stringify(localStorage.getItem('sw_hubquest_' + hub) || ''), said: Object.keys(localStorage).filter(k => /"h:/.test(localStorage.getItem(k))) }), [W.hub]);
  if (/home:/.test(own.quests) || own.said.length) throw new Error('written in the guest\'s own save: ' + JSON.stringify(own));
  step('and none of it is written in the guest\'s own save');
  ok = !errors.length;
} catch(e){ console.log('FAIL ' + e.message); }
if (errors.length) console.log('errors:\n  ' + [...new Set(errors)].slice(0, 10).join('\n  '));
await browser.close(); server.close?.();
console.log(ok ? 'PASS co-op home tells the story' : 'FAIL co-op home tells the story');
process.exit(ok ? 0 : 1);

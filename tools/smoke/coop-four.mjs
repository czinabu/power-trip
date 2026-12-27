// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP FOUR-PLAYER SMOKE TEST — a host and three guests on the BUILT game: all join the host's Survival run, each sees the
// other three as partners and the host's foes as puppets, a foe's blow reaches only the guest it was meant for, a guest's
// blow reaches the host's foe, and when one guest leaves the others drop them. Then the run ends, and each reads what the others did in it.
//   npm run build && npm run smoke:coop-four

import { chromium } from 'playwright';
import { waitGame } from './game-wait.mjs';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9021';
const server = PeerServer({ port: 9021, host: '127.0.0.1', path: '/' });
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
    // messages a test can hold back (window.holding: which ones). In place before the game connects: in Chromium before 149
    // webrtc-adapter keeps each channel's own copy of send, so one swapped in later is never called
    const send = RTCDataChannel.prototype.send, held = [];
    RTCDataChannel.prototype.send = function(x){ if (window.holding && window.holding(x)) held.push([this, x]); else send.call(this, x); };
    window.letGo = () => { window.holding = null; for (const [c, x] of held) send.call(c, x); return held.splice(0).length; };
  });
  // four pages share the runner's CPU, and the three already open keep rendering their menus: the last one can take well
  // over the default 30 s to load the 5 MB game, so give each its own longer allowance
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, { ...poll, timeout: 120000 });
  // nothing here looks at the picture, and four of them drawn in software run the game at a thirtieth of its speed (17 minutes on
  // GitHub's slowest machines, with heroes falling to whole volleys in one frame): the drawing is off
  await page.evaluate(() => { const { composer, renderer } = GAME.gfx; composer.render = () => {}; renderer.render = () => {}; });
  return page;
}
const connected = (page) => page.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
const play = async (page) => {
  for (let i = 0; i < 40 && !(await page.evaluate(() => GAME.G.mode === 'play')); i++){   // (four pages loading a level at once can take a while)
    if (await page.isVisible('#goText')) await page.click('#goText', { timeout: 2000 }).catch(() => {});
    if (await page.isVisible('#forms [data-go]')) await page.click('#forms [data-go]', { timeout: 2000 }).catch(() => {});   // the Jedi's forms page before the fight: FIGHT
    await page.waitForTimeout(800);
  }
  // (four slow headless pages leave heroes standing in the fight for a long while: keep them up)
  await page.evaluate(() => { setInterval(() => { if (GAME.G.mode === 'play' && GAME.player.hp < 50) GAME.player.hp = 100; }, 100); });
};

let ok = false;
try {
  const host = await open('host'), guests = [await open('guest1'), await open('guest2'), await open('guest3')];
  await host.bringToFront(); await host.waitForSelector('#mode-coop', { state: 'visible', timeout: 60000 });
  await host.click('#mode-coop'); await host.click('#coophost');
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  for (const g of guests){
    await g.bringToFront(); await g.waitForSelector('#mode-coop', { state: 'visible', timeout: 60000 });
    await g.click('#mode-coop'); await g.fill('#coopcode', code); await g.click('#coopjoin');
    await connected(g);
  }
  await host.waitForFunction(() => /4 of 4 players/.test(document.getElementById('coopstatus').textContent), null, poll);
  await host.click('#coopclose');
  await host.$eval('#hero-jedi', el => el.click()); await host.$eval('#mode-endless', el => el.click());
  await play(host);
  for (const g of guests){
    await g.waitForFunction(() => document.getElementById('coopjoinrun').style.display !== 'none', null, poll);
    await g.click('#coopclose'); await g.$eval('#hero-mando', el => el.click());
    await g.click('#mode-coop'); await g.click('#coopjoinrun');
    await play(g);
    if (!(await g.evaluate(() => GAME.G.coopGuest))) throw new Error('a guest did not join the host\'s run');
  }
  // everyone sees the other three, posed
  for (const [name, page] of [['host', host], ...guests.map((g, i) => ['guest' + (i + 1), g])])
    await page.waitForFunction(() => { const a = GAME.partnerInfo().all; return a.length === 3 && a.every(p => p.shown && p.posed); }, null, poll)
      .catch(async () => { throw new Error(name + ' does not see three posed partners: ' + JSON.stringify(await page.evaluate(() => GAME.partnerInfo().all))); });
  // the host's foes are on every guest's screen
  await waitGame(host, () => GAME.enemies.length >= 3, null, { what: 'three foes on the host' });   // (they drop in on the game's clock: game-wait.mjs)
  for (const g of guests) await g.waitForFunction(() => GAME.enemies.filter(e => e.net).length >= 3, null, poll);
  if (await guests[2].evaluate(() => GAME.enemies.some(e => !e.net))) throw new Error('a guest is running foes of its own');
  // a blow lands on exactly the guest it was meant for: the second one
  // (the wave's own foes are fighting all this while, so what they send across is held back until this one blow is measured)
  await host.evaluate(() => { const H = GAME.coopHooks; H.kept = { hurt: H.hurt, bolt: H.bolt, blast: H.blast }; H.hurt = H.bolt = H.blast = () => {}; });
  const heldAt = await host.evaluate(() => GAME.G.gt);
  await waitGame(host, (t) => GAME.G.gt > t + 2, heldAt, { what: 'the shots already in the air to land' });
  // (all of them well first: a blow that took one below 50 would be healed by the line that keeps them up before anybody had looked)
  const hps = await Promise.all(guests.map(g => g.evaluate(() => (GAME.player.hp = Math.max(GAME.player.hp, 100)))));
  await host.evaluate(() => {
    const info = GAME.partnerInfo().all.find(p => p.slot === 2), e = GAME.enemies[0];
    e.hero = GAME.partnerMate(2); GAME.coopHooks.kept.hurt(e, 6, e.group.position, 'melee', true);
  });
  await guests[1].waitForFunction((hp) => GAME.player.hp < hp, hps[1], poll);
  await host.waitForTimeout(800);
  const after = await Promise.all(guests.map(g => g.evaluate(() => GAME.player.hp)));
  if (after[0] < hps[0] || after[2] < hps[2]) throw new Error('a blow meant for the second guest hurt another: ' + hps + ' -> ' + after);
  await host.evaluate(() => { const H = GAME.coopHooks; Object.assign(H, H.kept); delete H.kept; });
  // a guest's blow reaches the host's foe
  const target = await guests[2].evaluate(() => GAME.enemies.find(e => e.net).nid);
  const hp0 = await host.evaluate((n) => GAME.enemies.find(e => e.nid === n).hp, target);
  await guests[2].evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); GAME.damageEnemy(e, 15, null, 0, false, false); }, target);
  await host.waitForFunction(([n, hp]) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || e.hp < hp; }, [target, hp0], poll);
  // two guests with an upgrade screen open hold the host's next wave until both close it
  for (const g of [guests[0], guests[1]]) await g.evaluate(() => { GAME.G.skillSelect = true; });
  // (both must have told the host first: on a slow machine the second one's word can come after the first has closed again)
  await host.waitForFunction(() => GAME.coopRun.guestPicks === 2, null, poll);
  await guests[0].evaluate(() => { GAME.G.skillSelect = false; });
  await host.waitForFunction(() => GAME.coopRun.guestPicks < 2, null, poll);
  await host.waitForTimeout(800);
  if (!(await host.evaluate(() => GAME.coopRun.guestPicking))) throw new Error('the host stopped waiting when only one of two guests closed their upgrade screen');
  await guests[1].evaluate(() => { GAME.G.skillSelect = false; });
  await host.waitForFunction(() => !GAME.coopRun.guestPicking, null, poll);
  // a guest leaves: the host and the others drop them
  await guests[2].evaluate(() => document.getElementById('coopleave').click());
  for (const page of [host, guests[0], guests[1]])
    await page.waitForFunction(() => GAME.partnerInfo().all.filter(p => p.shown).length === 2, null, poll);
  // the run ends with everybody down: what each of them did is on every screen, the same on all (the one who left isn't
  // waited for), and one guest's thanks to another reaches everyone and is kept by the one it was for (game/commendations.js)
  const left = [host, guests[0], guests[1]];
  // (nobody may fall before it is time: a page that draws a frame every few seconds takes a whole volley at once)
  for (const page of left) await page.evaluate(() => { const t = setInterval(() => { if (window.falling) clearInterval(t); else if (GAME.G.mode === 'play') GAME.player.hp = 1e5; }, 30); });
  // (the last one's numbers don't get out of that browser until the others have their lines without it: numbers that come in
  // late have to end in the same lines as the rest. Everything else it sends goes through, so the others know it has fallen)
  await guests[1].evaluate(() => {
    GAME.commend.deed('hurt', 5000);   // (and theirs is the line the other two would take)
    const text = (x) => typeof x === 'string' ? x : new TextDecoder('latin1').decode(x);
    window.holding = (x) => !(x instanceof Blob) && text(x).includes('deeds');
  });
  // (it only counts as a shared run after 5 s of the game's clock side by side, which takes minutes on a slow runner)
  for (const page of left) await waitGame(page, () => [0, 1, 2].every(s => s === GAME.coopNet.slot || GAME.commend.tallyNow().with.get(s) > 5.2), null, { what: 'five seconds in the fight together' });
  for (const [i, page] of left.entries()) if (await page.evaluate(() => GAME.G.mode !== 'play' || !!GAME.player.downed)) throw new Error('player ' + i + ' was out of the run before its end');
  const fall = (page) => page.evaluate(() => { window.falling = true; setInterval(() => { if (GAME.G.mode === 'play'){ GAME.player.hp = Math.min(GAME.player.hp, 1); GAME.hurtPlayer(999, null, true, false, false, { unblockable: true }); } }, 60); });
  await fall(guests[1]);
  await Promise.all([host, guests[0]].map(fall));
  for (const page of [host, guests[0]]) await page.waitForFunction(() => { const s = GAME.commend.sheetNow(); return s && s.given && s.rows.length === 2; }, null, poll);
  await guests[1].waitForFunction(() => GAME.commend.lastSheet(), null, poll);
  if (await guests[1].evaluate(() => window.letGo()) !== 1) throw new Error('the last guest\'s numbers were not held back');
  const lines = await Promise.all(left.map(page => page.waitForFunction(() => { const s = GAME.commend.sheetNow(); return GAME.G.mode === 'dead' && document.querySelectorAll('#runsummary .cm-box li').length === 3 && JSON.stringify(s.rows.map(r => [r.slot, r.k, r.n])); }, null, poll).then(h => h.jsonValue())));
  if (process.env.SHOW) console.log(lines);
  if (new Set(lines).size !== 1) throw new Error('the screens tell it differently: ' + lines.join(' · '));
  await guests[0].evaluate(() => GAME.commend.thank(2));
  for (const [i, page] of left.entries()) await page.waitForFunction((mine) => { const t = document.querySelector('#runsummary .cm-box').textContent; return mine === 2 ? /thanks you/.test(t) : mine === 1 ? /THANKED/.test(t) : /Thanked by/.test(t); }, i, poll);
  if ((await Promise.all(left.map(page => page.evaluate(() => (GAME.PROFILE.profileOf().thanks || []).length)))).join() !== '0,0,1') throw new Error('the thanks was kept by somebody else');
  ok = true;
  console.log('ok   co-op four: a host and three guests share a Survival run, see each other, take blows meant for them, drop a guest who leaves, and read what each did at the end');
} catch(e){ errors.push(e.message + ' (at ' + ((e.stack || '').match(/coop-four\.mjs:\d+/) || ['?'])[0] + ')'); for (const p of browser.contexts().flatMap(c => c.pages())) errors.push(JSON.stringify(await p.evaluate(() => ({ mode: GAME.G.mode, guest: GAME.G.coopGuest, partners: GAME.partnerInfo().all.length, foes: GAME.enemies.length, gt: Math.round(GAME.G.gt), down: !!GAME.player.downed, beside: [...GAME.commend.tallyNow().with], sheet: (GAME.commend.lastSheet() || { rows: [] }).rows.map(r => [r.slot, r.k]), box: document.querySelectorAll('#runsummary .cm-box li').length, status: document.getElementById('coopstatus').textContent })).catch(x => x.message))); }
await browser.close(); server.close?.();
if (!ok || errors.length){ console.error('FAIL co-op four\n' + errors.join('\n')); process.exit(1); }
process.exit(0);

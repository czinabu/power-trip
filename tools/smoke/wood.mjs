// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WOODEN SABERS (src/game/wood.js), on the BUILT game stepped by hand. The Jedi in the sandbox: the panel's switch carves both
// blades and puts them back; a saber foe beaten yields and leaves, anyone else goes down in one piece, nobody is marked, and a
// beaten hero gets up again. The lesson board has the switch, for the Jedi only; the practice ring takes it. Nothing of it
// reaches a mission, or another hero. PARTS=solo,coop (coop: two browsers, a duel called with wooden sabers)
//   npm run build && npm run smoke:wood
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const errors = [], browser = await launchSimBrowser(), PARTS = (process.env.PARTS || 'solo,coop').split(',');
let bad = 0;
const part = async (name, fn) => { try { console.log('ok   ' + name + ' ' + JSON.stringify(await fn() ?? '')); } catch(e){ bad++; console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); } };

const jedi = () => {
  const { G, enemies, player, wood } = GAME, last = () => enemies.at(-1), $ = (id) => document.getElementById(id);
  const rods = (root) => { let n = 0; root.traverse(o => { if (o.name === 'woodRod') n++; }); return n; };
  const hidden = (root) => { let n = 0; root.traverse(o => { if (o.layers.mask === 0) n++; }); return n; };
  const flip = () => { T.key('b', 'KeyB'); $('sbwood').click(); T.key('b', 'KeyB'); T.step(20); };
  const call = (id, d = 2) => { GAME.sandboxClear(); T.step(5); T.put(0, -8); G.yaw = 0; GAME.sandboxSpawn(id); const e = last(); T.until(() => e.state !== 'spawn', 400); T.by(e, d); T.step(20); return e; };
  T.need(!wood.woodOn() && !rods(player.group), 'wooden before anybody asked');
  flip(); T.need(wood.woodOn(), 'the panel did not switch it on');
  const e = call('acolyte'); T.need(rods(player.group) > 0 && rods(e.group) > 0, 'a blade was left burning');
  T.need(hidden(player.group) > 0, 'the glow still shows');
  e.hp = 2; T.hit(e, 50); T.step(2); T.need(e.spared && e.state === 'spared', 'a beaten partner did not yield: ' + e.state);
  T.need(T.until(() => !enemies.includes(e), 400), 'who yielded never left');
  const g = call('grunt'); g.hp = 2; T.hit(g, 50); T.step(5); T.need(g.dead && !g.spared, 'a grunt would not go down');
  const sure = (x) => { for (let i = 0, V = player.group.position.constructor; i < 30; i++){ const m = GAME.scars.severLimbs(x, new V(0, 0, 1), 1, { travel: new V(1, 0, 0) }); if (m) return m; } return 0; };
  T.need(!sure(g), 'a limb came off to a wooden saber'); wood.setWood(false); T.need(sure(g), 'the same blow with a lightsaber takes nothing: this test proves nothing'); wood.setWood(true); T.step(20);
  G.sandboxGod = false; T.tough = false; player.hp = 2; player.lastHurt = -99; GAME.hurtPlayer(60, new player.group.position.constructor(0, 0, 0)); T.step(5); T.tough = true;
  T.need(G.mode === 'play' && player.hp > 50, 'a beaten hero did not get up: ' + G.mode + ' ' + player.hp);
  GAME.sandboxClear(); T.step(10);
  // a mission is fought with the real thing, whatever the switch says
  T.need(T.start('vault', 0), 'the mission did not start'); T.step(30);
  T.need(!wood.woodOn() && !rods(player.group) && !hidden(player.group), 'wooden sabers in a mission');
  GAME.startSandbox(); G.mode = 'play'; T.step(30); T.need(wood.woodOn() && rods(player.group) > 0, 'lost on the way back');
  flip(); T.need(!wood.woodOn() && !rods(player.group) && !hidden(player.group), 'the blades did not come back');
};
const board = (hero) => {
  const { G, wood } = GAME, sw = () => document.querySelector('#lessonboard [data-wood]');
  GAME.startTutorial(); T.step(30); GAME.openLessonBoard(); T.step(5);
  T.need(document.getElementById('lessonboard').classList.contains('open'), 'no lesson board');
  if (hero !== 'jedi'){ T.need(!sw(), 'the ' + hero + ' was offered a wooden saber'); wood.setWood(true); T.need(!wood.woodOn(), 'the ' + hero + ' trains in wood'); wood.setWood(false); return; }
  T.need(sw(), 'no switch on the lesson board'); sw().click(); T.need(wood.woodWanted() && /ON/.test(sw().textContent), 'the board did not switch it on');
  T.need(G.training && wood.woodOn(), 'not wooden in training');
  GAME.startSandbox(); G.mode = 'play'; T.step(20); GAME.duel.practice(); T.step(200);
  T.need(G.duel && G.duel.wood && wood.woodOn(), 'the practice ring did not take it');
  GAME.duel.leave(); wood.setWood(false); T.step(20);
};
if (PARTS.includes('solo')){
  await part('the sandbox and a mission', async () => { const p = await steppedPage(browser, 'jedi', errors); await p.evaluate(jedi); await p.close(); });
  for (const h of ['jedi', 'mando', 'trooper']) await part('lessons, ' + h, async () => { const p = await steppedPage(browser, h, errors); await p.evaluate(board, h); await p.close(); });
}

if (PARTS.includes('coop')) await part('a friendly duel', async () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), poll = { timeout: 90000, polling: 250 };
  const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9071';
  PeerServer({ port: 9071, host: '127.0.0.1', path: '/' });
  const tap = (p, q) => p.$eval(q, el => el.click());
  const open = async (name) => {
    const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
    p.on('pageerror', e => errors.push(name + ': ' + e.message));
    await p.addInitScript(() => {
      try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_hubwelcome_temple', '1'); } catch(e){}
      Element.prototype.requestPointerLock = () => Promise.reject(new DOMException('smoke test', 'NotSupportedError'));
    });
    await p.goto(url); await p.waitForFunction(() => window.GAME && GAME.G, null, poll); return p;
  };
  const inHub = (p, wing) => p.waitForFunction(w => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), wing, poll);
  const linked = (p) => p.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
  const rods = (p) => p.evaluate(() => { let n = 0; GAME.gfx.scene.traverse(o => { if (o.name === 'woodRod') n++; }); return n; });
  {
    const host = await open('host'), guest = await open('guest');
    await tap(host, '#mode-coop'); await host.fill('#coopname', 'Kira'); await tap(host, '#coophost');
    await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
    const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
    await tap(guest, '#mode-coop'); await guest.fill('#coopname', 'Tal'); await guest.fill('#coopcode', code); await tap(guest, '#coopjoin');
    const at = (s) => process.env.SAY && console.log('     ' + s);
    await Promise.all([linked(host), linked(guest)]); await tap(host, '#coopclose');
    await tap(host, '#hero-jedi'); await tap(host, '#mode-temple'); await tap(host, '#goText'); await inHub(host);
    await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
    await tap(guest, '#hero-jedi'); await tap(guest, '#coopjointemple'); await inHub(guest);
    at('both home');
    for (const p of [host, guest]) await p.evaluate(() => GAME.hub.goWing('training'));
    await Promise.all([inHub(host, 'training'), inHub(guest, 'training')]);
    for (const p of [host, guest]) await p.waitForFunction(() => GAME.partnerShown(), null, poll);
    at('training wing');
    await host.evaluate(() => { GAME.duel.open(1, "Tal"); }); await host.waitForSelector('#duelpanel [data-a="blade:wood"]', { state: 'attached', timeout: 30000 });
    await tap(host, '#duelpanel [data-a="blade:wood"]'); await tap(host, '#duelpanel [data-a="send"]');
    await guest.waitForFunction(() => /WOODEN SABERS/i.test(document.getElementById('duelpanel').textContent) && document.querySelector('#duelpanel [data-a="yes"]'), null, poll);
    at('asked');
    await tap(guest, '#duelpanel [data-a="yes"]');
    for (const p of [host, guest]) await p.waitForFunction(() => GAME.G.duel && GAME.duel.info().M.ph === 'fight', null, poll);
    for (const [n, p] of [['host', host], ['guest', guest]]){
      await p.waitForFunction(() => GAME.wood.woodOn() && GAME.wood.woodInfo().length >= 2, null, { timeout: 30000 }).catch(() => { throw new Error('the ' + n + ' does not see two wooden sabers'); });
    }
    at('fighting');
    await host.evaluate(() => GAME.duel.leave());
    for (const p of [host, guest]) await p.waitForFunction(() => !GAME.G.duel && !GAME.wood.woodOn() && !GAME.wood.woodInfo().length, null, poll);
    return { left: [await rods(host), await rods(guest)] };
  }
});
await browser.close();
for (const e of errors.slice(0, 5)) console.log('page error: ' + e.slice(0, 600));
console.log(bad || errors.length ? '\nWOODEN SABERS SMOKE: FAILED' : '\nWOODEN SABERS SMOKE: PASSED');
process.exit(bad || errors.length ? 1 : 0);

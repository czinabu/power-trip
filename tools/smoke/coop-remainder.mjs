// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP, THE LAST PAGE, SMOKE TEST: two browsers on the BUILT game go aboard Auditor Marrow's ship together (data/remainder.js). It is the host's war:
// whoever the HOST has set free is there for both, and the guest needs no world of their own. The guest does the work at the doors; the stacks stand in the
// same places on both screens; both hear her out, the host chooses, and both are told how it ended. A guest who has set four free keeps it; one who has not does not.
//   npm run build && npm run smoke:coop-remainder   (HOST=jedi|trooper|mando|six, HOW=carry|burn)
import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9094';
const server = PeerServer({ port: 9094, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const poll = { timeout: 90000, polling: 250 };   // on a timer: only one of the two pages is in the foreground
const step = (what) => console.log('ok   ' + what);
const HOST = process.env.HOST || 'jedi', GUEST = HOST === 'trooper' ? 'mando' : 'trooper';
const COUNCIL = { jedi: 'council', trooper: 'warroom', mando: 'clan' }[HOST];

// cleared: the chapters this save has closed, per hero (the host has closed Act I, which opens Jedha: game/zone-gate.js;
// a guest on a brand-new save still goes along with them)
async function open(name, cleared = {}){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(name + ': ' + m.text()); });
  await page.addInitScript((cleared) => {
    try { for (const h in cleared) localStorage.setItem('sw_camp_ch_' + h, JSON.stringify(cleared[h])); localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); for (const h of ['temple', 'kamino', 'covert']) localStorage.setItem('sw_hubwelcome_' + h, '1'); } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, cleared);
  await page.goto(url);
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, poll);
  await page.evaluate(() => { GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });   // (off before the hub loads: twice as quick)
  return page;
}
const connected = (page) => page.waitForFunction(() => /Connected/.test(document.getElementById('coopstatus').textContent), null, poll);
const inHub = (page, wing) => page.waitForFunction((w) => GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && (!w || GAME.G.hubWing === w), wing, poll);
const inZone = (page) => page.waitForFunction(() => GAME.G.mode === 'play' && GAME.G.zone === 'remainder' && !GAME.G.hub && !GAME.G.paused, null, poll);
const stand = (page, x, z, yaw = Math.PI, y = 0.6) => page.evaluate(([x, z, yaw, y]) => { const { G, player } = GAME, q = G.hub ? GAME.hub.point(G.hubWing,x,z) : {x,z}; player.group.position.set(q.x, y, q.z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); G.yaw = player.faceYaw = yaw; }, [x, z, yaw, y]);
// is the chunk under (x, z) built on this screen
const builtAt = (page, x, z) => page.evaluate(([x, z]) => { const S = GAME.zone.zoneStream(); const c = S.chunks.find(c => x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1); return !!(c && c.grp); }, [x, z]);

let ok = false;
try {
  const host = await open('host', { [HOST]: ['siege', 'archive', 'refuge', 'trial-first', 'exegol'] }), guest = await open('guest');
  await host.$eval('#mode-coop', el => el.click()); await host.$eval('#coophost', el => el.click());
  await host.waitForFunction(() => document.querySelector('#coopstatus .code'), null, poll);
  const code = await host.evaluate(() => document.querySelector('#coopstatus .code').textContent);
  await guest.$eval('#mode-coop', el => el.click()); await guest.fill('#coopcode', code); await guest.$eval('#coopjoin', el => el.click());
  await Promise.all([connected(host), connected(guest)]);
  await host.$eval('#coopclose', el => el.click());
  step('connected');

  const E = { orvane: 'crust', kesh: 'quiet', kheldar: 'fall', thane: 'worth', tessaril: 'full', vell: 'over', vorran: 'weigh', jakku: 'light' }, FREE = ['orvane', 'vorran', 'thane', 'vell'];
  await host.evaluate(([E, F]) => { const R = GAME.war.record(); for (const z of F) (R.zones[z] ||= { quests: {}, deeds: {} }).quests[E[z]] = 1; }, [E, FREE]);
  // both into the host's hub
  await host.$eval('#hero-' + HOST, el => el.click()); await host.$eval('#mode-temple', el => el.click()); await host.$eval('#goText', el => el.click());
  await inHub(host);
  await guest.waitForFunction(() => getComputedStyle(document.getElementById('coopjointemple')).display !== 'none', null, poll);
  await guest.$eval('#hero-' + GUEST, el => el.click());
  await guest.$eval('#coopjointemple', el => el.click());
  await inHub(guest);
  step(`the guest (${GUEST}) joins the host (${HOST}) in the hub`);

  // the host picks her ship; the ready check goes round
  await host.evaluate((w) => GAME.hub.goWing(w), COUNCIL); await inHub(host, COUNCIL); await stand(host, 0, 7);
  const gt = await host.evaluate(() => GAME.G.gt); await host.waitForFunction((gt) => GAME.G.gt > gt + 0.15 && document.getElementById('hubp').classList.contains('on'), gt, poll);
  await host.keyboard.press('f'); await host.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, poll);
  await host.locator('#hubpanel .hb-o', { hasText: 'THE REMAINDER' }).first().click();
  await guest.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open') && /REMAINDER/.test(document.getElementById('hubpanel').textContent), null, poll);
  await guest.locator('#hubpanel .hb-o', { hasText: 'READY' }).first().click(); await inZone(host); await inZone(guest); step('both are on her dock');
  for (const p of [host, guest]) await p.evaluate(() => { GAME.G.sandboxGod = true; GAME.gfx.composer.render = () => {}; GAME.gfx.renderer.render = () => {}; });
  const both = [host, guest], until = async (p, f, t = 120000) => { try { await p.waitForFunction(`(() => { const N = GAME.remainder.now(), D = GAME.remainder; return ${f}; })()`, null, { ...poll, timeout: t }); } catch(e){ throw new Error(`${p === host ? 'host' : 'guest'} never saw ${f}: ` + await p.evaluate(() => JSON.stringify([GAME.remainder.now(), GAME.enemies.filter(e => !e.dead).length, document.getElementById('zoneqp').textContent, !!GAME.G.cutscene]).slice(0, 1200))); } }, all = (f, t) => Promise.all(both.map(p => until(p, f, t)));
  const put = (p, x, z, y = 0) => p.evaluate(([x, y, z]) => { const { player } = GAME; player.group.position.set(x, y + 0.03, z); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; }, [x, y, z]), hold = async (p, s) => { await p.keyboard.down('f'); await p.waitForTimeout(s * 1000); await p.keyboard.up('f'); };
  const HOW = process.env.HOW || 'carry'; for (const p of both) await p.evaluate(() => { setInterval(() => { GAME.player.hp = 100; }, 100); }); const clear = () => host.evaluate(() => { for (const e of [...GAME.enemies]) if (!e.dead) GAME.damageEnemy(e, 99999); });
  await all("N.step === 'rdock' && N.free.join() === 'orvane,thane,vell,vorran' && N.men.length === 4"); step('the same four people are there on both screens, though the guest has set nobody free'); await clear();
  // the guest cuts the plate out
  const C = await host.evaluate(() => { const { CHALK, DOCK, HALL, OFFICE, DESK, OUT, ROWS, ROPE } = GAME.remainder; return { CHALK, DOCK, HALL, OFFICE, DESK, OUT, ROWS, ROPE }; }); await put(guest, C.CHALK.x, C.DOCK.z0 + 1.7); await guest.waitForTimeout(700); for (let i = 0; i < 5 && !(await guest.evaluate(() => GAME.remainder.now().doors.chalk)); i++) await hold(guest, 5); await all('N.doors.chalk && N.at.chalk === 1'); step('the guest cuts the plate out, and it is out on both');
  await put(guest, C.CHALK.x, C.DOCK.z0 - 5); await all("N.step === 'rhall'"); await put(host, 0, 108); await put(guest, 6, 108); let worst = 0; for (let i = 0; i < 8; i++){ const [a, b] = await Promise.all(both.map(p => p.evaluate(() => { const n = GAME.remainder.now(); return [n.t, ...n.gaps.map(g => g.x)]; }))); worst = Math.max(worst, Math.abs(a[0] - b[0])); await host.waitForTimeout(500); } if (worst > 1.5) throw new Error(`the stacks are ${worst.toFixed(2)} s apart`); step(`the stacks roll together (${worst.toFixed(2)} s apart at the most)`);
  await put(guest, C.ROPE.a[0], C.ROPE.a[2]); await until(guest, "/ROPE/.test(document.getElementById('zoneqp').textContent)"); await hold(guest, 0.15); await until(guest, "N.ride === 'line'"); await until(guest, '!N.ride', 180000); step('the guest goes over the top of it on the rope');
  // the Purge, for both
  await all("N.step === 'rguard' && N.wave === 1"); await put(host, 0, -112); await until(host, 'N.dark'); await until(guest, 'N.dark'); step('the lamps go out for both'); for (let i = 0; i < 40 && (await host.evaluate(() => GAME.remainder.now().step)) === 'rguard'; i++){ await clear(); await host.waitForTimeout(1500); } await all("N.step === 'rdesk' && N.at.hers === 1"); step('the Purge are beaten, and her door opens on both');
  // her desk: the guest asks, both hear it, the host chooses
  await put(guest, 0, C.DESK.z + 4, C.OFFICE.y); await until(guest, "/HER DESK/.test(document.getElementById('zoneqp').textContent)"); await hold(guest, 0.15); await all('GAME.G.cutscene'); step('she says it to both of them'); const skip = async (p, w = '!GAME.G.cutscene') => { for (let i = 0; i < 60 && !(await p.evaluate(w)); i++){ await p.keyboard.down(' '); await p.waitForTimeout(1300); await p.keyboard.up(' '); await p.waitForTimeout(150); } };
  await Promise.all(both.map(p => skip(p))); await host.waitForFunction((h) => !!document.querySelector('.cc-opt[data-go="' + h + '"]'), HOW, poll); if (await guest.evaluate(() => !!document.querySelector('.cc-opt'))) throw new Error('the guest is asked as well'); await host.evaluate((h) => document.querySelector('.cc-opt[data-go="' + h + '"]').click(), HOW); await all('GAME.G.cutscene'); await Promise.all(both.map(p => skip(p))); await all(`N.mode === '${HOW}'`); step(`the host chooses to ${HOW}, for both`);
  const war = await Promise.all(both.map(p => p.evaluate(() => GAME.war.warEnd()))); if (war[0] !== HOW || war[1]) throw new Error('whose war is over: ' + war); step('it is the host\'s war that is over');
  // out: the host runs ahead, the guest is late, and is let through
  if (HOW === 'carry'){ await put(host, 0, 60); await put(guest, 0, C.HALL.z0 + 4); await until(guest, 'N.k[7] > 0.3', 180000); await until(guest, 'N.k[7] === 1', 180000); await put(guest, 0, C.ROWS[7].z - 4.6); await guest.waitForTimeout(500); for (let i = 0; i < 6 && (await guest.evaluate(() => GAME.remainder.now().k[7])) === 1; i++) await hold(guest, 6); await all('N.k[7] < 0.1'); step('it shuts on the guest, who winds it open, on both'); }
  else { await put(host, 0, 100); await put(guest, 0, -60); await guest.waitForTimeout(6000); const f = await Promise.all(both.map(p => p.evaluate(() => GAME.remainder.now().fire))); if (f.some(v => v > -60 - 12)) throw new Error('the fire is on the guest: ' + f); step(`the fire waits for the last of them (${f.map(v => v.toFixed(0))})`); }
  await put(host, 0, 118); await put(guest, 3, 118); await host.waitForTimeout(1500); await clear(); await put(host, 0, C.OUT.home + 3); await put(guest, 3, C.OUT.home + 3); await all("N.mode === 'over'"); await all('GAME.G.cutscene'); await Promise.all(both.map(p => skip(p, "!!document.querySelector('.cc-title')"))); await Promise.all(both.map(p => p.waitForFunction(() => /./.test((document.querySelector('.cc-title') || {}).textContent || ''), null, poll))); step('both see the end of it'); await guest.evaluate(() => document.querySelector('[data-go="home"]').click()); await guest.waitForFunction(() => GAME.G.zone !== 'remainder', null, poll); await host.evaluate(() => { const b = document.querySelector('[data-go="home"]'); if (b) b.click(); }); await Promise.all(both.map(p => p.waitForFunction(() => GAME.G.zone !== 'remainder' && GAME.G.mode === 'play', null, poll))); step('and both get home');
  if (errors.length) throw new Error('page errors: ' + [...new Set(errors)].slice(0, 5).join(' | '));
  ok = true;
} catch (e){ console.error('FAIL ' + e.message + (errors.length ? '\n' + [...new Set(errors)].slice(0, 5).join('\n') : '')); }
await browser.close(); server.close?.(); process.exit(ok ? 0 : 1);

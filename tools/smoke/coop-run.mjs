// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP RUN SMOKE TEST — the shared Survival fight (co-op phase 2): two browsers on the BUILT game, the host starts a
// Survival run, the guest joins it from the co-op panel; then the guest must show the host's foes as puppets (the same
// numbers), and a blow the guest lands on one must reach the host's copy of it.
//   npm run build && npm run smoke:coop-run

import { chromium } from 'playwright';
import { waitGame } from './game-wait.mjs';
import { PeerServer } from 'peer';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=9018';
const server = PeerServer({ port: 9018, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const errors = [];
const poll = { timeout: 120000, polling: 250 };   // on a timer (only one page is in the foreground), and long: on a slow runner two to four browsers run the sim at a fraction of real time

async function open(name){
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  page.setDefaultTimeout(120000);   // (a click waits for two still frames, and a slow runner draws the menus at one every few seconds)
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
  await host.$eval('#hero-jedi', el => el.click()); await host.$eval('#mode-endless', el => el.click());
  for (let i = 0; i < 5 && !(await host.evaluate(() => GAME.G.mode === 'play')); i++){
    if (await host.isVisible('#goText')) await host.click('#goText', { timeout: 2000 }).catch(() => {});
    if (await host.isVisible('#forms [data-go]')) await host.click('#forms [data-go]', { timeout: 2000 }).catch(() => {});   // the Jedi's forms page before the fight: FIGHT
    await host.waitForTimeout(800);
  }
  // (nobody plays the host while the guest comes in, and its first wave can end the run before the guest is there)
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
  // the host's foes appear on the guest as puppets with the same numbers
  const ids = (page, puppets) => page.evaluate((p) => GAME.enemies.filter(e => !!e.net === p).map(e => e.nid).sort((a, b) => a - b), puppets);
  await waitGame(host, () => GAME.enemies.length >= 3, null, { what: 'three foes on the host' });   // (they drop in on the game's clock: game-wait.mjs)
  await guest.waitForFunction(() => GAME.enemies.filter(e => e.net).length >= 3, null, poll);
  const [h, g] = [await ids(host, false), await ids(guest, true)];
  const shared = g.filter(n => h.includes(n));
  if (shared.length < 3) throw new Error('puppets do not match the host\'s foes: host ' + h + ' guest ' + g);
  if (await guest.evaluate(() => GAME.enemies.some(e => !e.net))) throw new Error('the guest is running foes of its own');
  // a blow the guest lands reaches the host's copy
  const target = shared[0];
  const hp0 = await host.evaluate((n) => GAME.enemies.find(e => e.nid === n).hp, target);
  await guest.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); GAME.damageEnemy(e, 15, null, 0, false, false); }, target);
  await host.waitForFunction(([n, hp]) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || e.hp < hp; }, [target, hp0], poll);
  // (the foe that shoots and strikes below is in a live fight: on a slow runner it was beaten and gone before its blow, and
  // the check then had nobody to strike with, so it is kept standing until the blow has landed)
  const life = await host.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n), was = [e.hp, e.maxHp]; e.hp = e.maxHp = 9999; return was; }, target);
  // a foe's shot: the host fires one at where the guest stands; the guest flies its own copy, takes the hit itself, and the host's copy is dropped
  // (the guest can be shoved off the spot by the foes crowding it while the shot is in the air, so it is aimed afresh
  // at where the guest stands, up to three times; the shot flies on the GAME's clock: game-wait.mjs)
  let gp;
  for (let shot = 0; ; shot++){
    gp = await guest.evaluate(() => { const p = GAME.player.group.position; return [p.x, p.y, p.z, GAME.player.hp]; });
    await host.evaluate(([x, y, z, n]) => {
      const e = GAME.enemies.find(o => o.nid === n), m = new GAME.camera.position.constructor(x + 7, y + 1.4, z), d = new m.constructor(-1, 0, 0);
      GAME.fireBolt(m, d, 14, 9, false, true, e);
    }, [...gp.slice(0, 3), target]);
    const hit = await waitGame(guest, (hp) => GAME.player.hp < hp, gp[3], { clock: host, gameSeconds: 6, what: 'the foe\'s shot hurting the guest' }).then(() => true, (e) => { if (shot >= 2) throw e; return false; });
    if (hit) break;
  }
  await waitGame(host, () => !GAME.bolts.some(b => b.bid), null, { what: 'the host dropping its copy of the shot' });
  // a melee blow: sent to the guest, taken there, and answered
  const hp1 = await guest.evaluate(() => GAME.player.hp);
  await host.evaluate(([x, y, z, n]) => { const e = GAME.enemies.find(o => o.nid === n); GAME.coopHooks.hurt(e, 6, { x: x + 1, y, z }, 'melee', true); }, [...gp.slice(0, 3), target]);
  await guest.waitForFunction((hp) => GAME.player.hp < hp, hp1, poll);
  await host.evaluate(([n, was]) => { const e = GAME.enemies.find(o => o.nid === n); [e.hp, e.maxHp] = was; }, [target, life]);
  // from here on the guest only has to stay standing: a long run of checks in a live Survival fight (wave 4 by the end) can
  // otherwise kill it, and a dead guest fails everything after (topped up far past full: the page in the
  // background gets its timer only about once a second, long enough for a wave to kill 100 vitality)
  for (const page of [host, guest]) await page.evaluate(() => { setInterval(() => { if (GAME.G.mode === 'play' && !GAME.player.downed && GAME.player.hp < 500) GAME.player.hp = 9999; }, 100); });
  // a power on the guest's side (a foe floored there) lands on the host's real foe
  const t2 = shared[1];
  await guest.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); e.state = 'knockdown'; e.st = 3; }, t2);
  await host.waitForFunction((n) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || e.state === 'knockdown'; }, t2, poll);
  // a foe the guest holds in the Force grasp is placed on the host where the guest holds it
  const t3 = shared[2];
  await guest.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); e.state = 'grasped'; e.group.position.set(3, 2, 3); }, t3);
  await host.waitForFunction((n) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || (e.state === 'grasped' && Math.abs(e.group.position.y - 2) < 0.3); }, t3, poll);
  // ...and held up as a HUMAN SHIELD (enemies/bolts.js): a foe's shot through it stops in it on both screens, and the
  // holder's copy lands the damage, once (the host's copy only stops)
  const sh0 = await host.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); return e && !e.dead ? e.hp : null; }, t3);
  if (sh0 != null){
    await host.evaluate((n) => {
      const src = GAME.enemies.find(o => o.nid !== n && !o.dead) || null, V = GAME.camera.position.constructor;
      GAME.fireBolt(new V(10, 2.8, 3), new V(-1, 0, 0), 14, 9, false, true, src);
    }, t3);
    await host.waitForFunction(([n, hp]) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || e.hp < hp; }, [t3, sh0], poll);
    await host.waitForTimeout(1500);   // time for a second (wrong) hit to arrive, if both copies landed one
    const sh1 = await host.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); return e && !e.dead ? e.hp : null; }, t3);
    const one = await host.evaluate(() => Math.max(GAME.CFG.abilities.grasp.shieldMin, 9 * GAME.CFG.abilities.grasp.shieldMul));
    if (sh1 != null && Math.abs(sh0 - sh1 - one) > 0.5) throw new Error(`the held foe took ${sh0 - sh1} from one bolt, not ${one}`);
    if (await guest.evaluate(() => GAME.bolts.some(b => !b.friendly && b.bid))) throw new Error('the bolt flew on through the held foe on the guest');
  }
  await guest.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); e.state = 'knockdown'; e.st = 1; }, t3);
  // a guest's Force shoves are judged on the host's foe as its own would be: a duellist falls to the first, only skids
  // for the second and braces for the third, which the guest sees (enemies/brace.js)
  {
    const fn = await host.evaluate(() => {
      const p = GAME.player.group.position; GAME.spawnEnemy('duelist', new GAME.camera.position.constructor(p.x - 4, 0, p.z)); const e = GAME.enemies[GAME.enemies.length - 1]; e.hp = e.maxHp = 9999; e.state = 'chase'; e.st = 0;
      // (its falls are counted as they happen: a quarter of a second after the shove it is up against the wall behind it, no
      // longer falling, and on a quick machine a look taken after the wait below came too late to see it)
      let st = e.state; window.__falls = 0; Object.defineProperty(e, 'state', { get: () => st, set: (v) => { if (v === 'knockdown') window.__falls++; st = v; }, enumerable: true, configurable: true });
      return e.nid;
    });
    await guest.waitForFunction((n) => GAME.enemies.some(o => o.nid === n), fn, poll);
    const saw = [];
    for (let i = 1; i <= 3; i++){
      // (stood still first: still skidding from the last shove, a slow runner lets it hit a wall before the next blow
      // arrives, and a foe broken open against a wall forgets the shoves it had learnt, so the count never gets to three)
      await host.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); e.state = 'chase'; e.st = 0; e.digAt = e.digN ? GAME.G.gt : -99; e.group.position.y = 0; e.vel.set(0, 0, 0); e.skid = null; e.wallT = 0; }, fn);
      await guest.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); GAME.damageEnemy(e, 1, new GAME.camera.position.constructor(-1, 0, 0), 24, false, false, { slide: true, power: 'push' }); }, fn);
      await host.waitForFunction(([n, i]) => GAME.enemies.find(o => o.nid === n).digN === i, [fn, i], poll);
      saw.push(await host.evaluate(() => { const fell = window.__falls > 0; window.__falls = 0; return fell; }));
      if (i === 3) await guest.waitForFunction((n) => GAME.enemies.find(o => o.nid === n).digT > 0, fn, poll);
    }
    if (saw.join() !== 'true,false,false') throw new Error('a guest\'s three shoves floored the host\'s duellist: ' + saw);
    await host.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); GAME.damageEnemy(e, 1e5, new GAME.camera.position.constructor(-1, 0, 0), 4); }, fn);
    console.log('ok: a guest\'s shoves: the host\'s duellist falls once, then digs in');
  }
  // the marksman's laser sight and the lancer's line are drawn on the guest
  // (sent over and over, as a real foe does: each shows for a fifth of a second, less than one frame on a slow runner. From whichever foe
  // is alive: the fight goes on round this, and the one the shield was tried on is hurt already and can fall before the guest looks)
  await host.evaluate((n) => { window.__lines = setInterval(() => {
    const up = GAME.enemies.filter(o => o.nid != null && !o.dead), e = up.find(o => o.nid === n) || up[0]; if (!e) return;
    const p = e.group.position; GAME.coopHooks.aim(e, p, { x: p.x + 5, y: p.y, z: p.z }, 0.5); GAME.coopHooks.lunge(e, p, 0, 6, true, 0.5);
  }, 100); }, t3);
  await guest.waitForFunction(() => GAME.enemies.some(e => e.aimLine && e.aimLine.visible && e.lungeLine && e.lungeLine.visible), null, poll);
  await host.evaluate(() => clearInterval(window.__lines));
  // the partner's shots are drawn on the other screen
  // (shot after shot, until one is seen: a single one can have hit something before the guest's screen is looked at)
  await host.evaluate(() => { window.__shots = setInterval(() => GAME.spawnBlasterBolt(new GAME.camera.position.constructor(0, 1.5, 0), new GAME.camera.position.constructor(1, 0, 0), 5, 0x66ccff, 1, {}), 300); });
  await guest.waitForFunction(() => GAME.bolts.some(b => b.ghost), null, poll);
  await host.evaluate(() => clearInterval(window.__shots));
  // LIGHT AND DARK (game/alignment.js): a duellist the host beats yields on both screens, the guest spares it, and the
  // mercy moves the guest's own meter, not the host's
  {
    const yn = await host.evaluate(() => { const p = GAME.player.group.position, V = GAME.camera.position.constructor; GAME.spawnEnemy('duelist', new V(p.x - 5, 0, p.z)); const e = GAME.enemies[GAME.enemies.length - 1];
      e.state = 'chase'; e.st = 0; e.hp = e.maxHp * 0.25; GAME.damageEnemy(e, e.maxHp * 0.1, new V(1, 0, 0), 0); return e.state === 'yield' ? e.nid : null; });
    if (!yn) throw new Error('the beaten duellist did not yield on the host');
    await guest.waitForFunction((n) => { const e = GAME.enemies.find(o => o.nid === n); return e && e.state === 'yield'; }, yn, poll);
    const hostA = await host.evaluate(() => GAME.PROFILE.alignOf()), guestA = await guest.evaluate(() => GAME.PROFILE.alignOf());
    await guest.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n), q = e.group.position; GAME.player.group.position.set(q.x + 1.5, 0.2, q.z); GAME.player.vel.set(0, 0, 0); }, yn);
    await guest.waitForFunction(() => document.getElementById('mercyp').classList.contains('on'), null, poll);
    await guest.keyboard.press('f');
    await host.waitForFunction((n) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.spared; }, yn, poll);
    await guest.waitForFunction((a) => GAME.PROFILE.alignOf() > a, guestA, poll);
    if (await host.evaluate(() => GAME.PROFILE.alignOf()) !== hostA) throw new Error('the guest\'s mercy moved the host\'s meter');
    console.log('ok: a guest spares the host\'s yielded duellist, and only the guest\'s meter moves');
  }
  // a duellist's guard reaches the guest: its puppet carries the guard, and a blow the guest's screen turns on it strains the host's posture
  const dn = await host.evaluate(() => { const p = GAME.player.group.position; GAME.spawnEnemy('duelist', new GAME.camera.position.constructor(p.x + 4, 0, p.z)); return GAME.enemies[GAME.enemies.length - 1].nid; });
  await guest.waitForFunction((n) => { const e = GAME.enemies.find(o => o.nid === n); return e && Array.isArray(e.ng); }, dn, poll);
  const post0 = await host.evaluate((n) => GAME.enemies.find(o => o.nid === n).posture, dn);
  const turned = await guest.evaluate((n) => {
    const e = GAME.enemies.find(o => o.nid === n), p = GAME.player.group.position, g = e.group;
    e.ng[1] = 1; e.ng[6] = 0;   // guard up on its line, squared up to the guest
    g.rotation.y = Math.atan2(p.x - g.position.x, p.z - g.position.z);
    e.dp.dodge = 0; e.dp.parry = 0;   // (no dice: an agile duellist may otherwise slip the blow before its guard turns it)
    const rnd = Math.random; Math.random = () => 0;   // (no dice either way: a low rank's sealed guard can be beaten, foeform.js sealOf)
    try { const r = GAME.duel.duelDefend(e, ['L', 'R', 'H', 'Lo'][e.ng[0]], 'punch', false); e.dpKey = ''; return r; } finally { Math.random = rnd; }
  }, dn);
  if (turned !== 'block') throw new Error('the guest\'s blow on the duellist\'s guarded line was not turned: ' + turned);
  await host.waitForFunction(([n, p0]) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || e.posture > p0 || e.state === 'stagger'; }, [dn, post0], poll);
  // ...a cut it slips on the guest's screen is a real step back on the host (on its own line: it only slips a cut it sees coming)
  const slipped = await guest.evaluate((n) => {
    const e = GAME.enemies.find(o => o.nid === n), p = GAME.player.group.position, g = e.group;
    e.ng[1] = 1; e.ng[7] = 0; e.dp.dodge = 1; g.rotation.y = Math.atan2(p.x - g.position.x, p.z - g.position.z);
    const rnd = Math.random; Math.random = () => 0;   // (no dice: the slip is a roll against the difficulty, which can miss)
    try { const r = GAME.duel.duelDefend(e, ['L', 'R', 'H', 'Lo'][e.ng[0]], 'cut', false); e.dpKey = ''; return r; } finally { Math.random = rnd; }
  }, dn);
  if (slipped !== 'dodge') throw new Error('the duellist did not slip the guest\'s cut: ' + slipped);
  await host.waitForFunction((n) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || e.dodgeT > 0 || e.state === 'recover'; }, dn, poll);
  // ...and blade to blade: a saber lock the guest starts binds the host's foe, and won on the guest it reels there
  await host.waitForFunction((n) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || e.state === 'chase'; }, dn, poll);
  const bound = await guest.evaluate((n) => { const e = GAME.enemies.find(o => o.nid === n); return e.dp && e.dp.lock ? GAME.duel.startLock(e, 'mid') : 'no lock in its profile'; }, dn);
  if (bound !== true) throw new Error('the guest could not lock blades with the duellist: ' + bound);
  await host.waitForFunction((n) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || e.state === 'lock'; }, dn, poll);
  await guest.evaluate(() => { GAME.duel.LOCK.bal = 2; });   // won outright (at exactly 1, its own push that frame takes it back under before the check)
  await guest.waitForFunction(() => !GAME.duel.LOCK.foe, null, poll);
  await host.waitForFunction((n) => { const e = GAME.enemies.find(o => o.nid === n); return !e || e.dead || e.state === 'stagger' || e.state === 'recover'; }, dn, poll);
  // a kill on the host pays the guest XP too
  const xp0 = await guest.evaluate(() => GAME.G.xp || 0);
  const killed = await host.evaluate(() => { const e = GAME.enemies.find(o => !o.dead); if (e) GAME.damageEnemy(e, 99999, null, 0, false, false); return !!e; });   // any foe still up (the earlier ones may be dead by now)
  if (!killed) throw new Error('no foe left up on the host to kill');
  await guest.waitForFunction((x) => (GAME.G.xp || 0) > x, xp0, poll);
  // the host waits in the lull while the guest's upgrade screen is open, and goes on a moment after it closes
  // (the upgrade page opens every third wave in survival: make this the host's third)
  await host.evaluate(() => { GAME.G.endlessWave = 3; });   // (the host's foes are still up, so this wave stays on)
  await guest.waitForFunction(() => GAME.G.endlessWave === 3, null, poll);
  const w0 = 3;
  await host.evaluate(() => { GAME.shared.levelPhase = 'between'; GAME.shared.phaseT = 1.5; });
  await guest.waitForFunction(() => GAME.G.skillSelect, null, poll);
  await host.waitForFunction(() => GAME.coopRun.guestPicking, null, poll);
  await host.waitForTimeout(2500);
  if (await host.evaluate((w) => GAME.G.endlessWave !== w, w0)) throw new Error('the host started the next wave while the guest was still picking');
  await guest.evaluate(() => { document.getElementById('skilltree').style.display = 'none'; GAME.G.skillSelect = false; });
  await waitGame(host, (w) => GAME.G.endlessWave !== w, w0, { what: 'the next wave once the guest has picked' });   // (the lull runs on the game's clock)
  // a pause on one side does not freeze the other's fight: the host's foes keep moving while the guest's pause is up
  await guest.evaluate(() => { GAME.G.paused = true; });
  const gt0 = await host.evaluate(() => GAME.G.gt);
  await host.waitForFunction((t) => GAME.G.gt > t + 1, gt0, poll);
  await guest.waitForFunction(() => { window.__gt0 = window.__gt0 || GAME.G.gt; return GAME.G.gt > window.__gt0 + 0.5; }, null, poll);
  await guest.evaluate(() => { GAME.G.paused = false; });
  // a guest that falls out of the shared fight (dies and retries, restarts) is put back into it, its own foes gone
  await guest.evaluate(() => { GAME.startEndless(); });
  await guest.waitForFunction(() => GAME.G.coopGuest && GAME.enemies.length > 0 && GAME.enemies.every(e => e.net), null, poll);
  // a ping: the host marks what's under its crosshair, and the guest sees it in the host's seat
  await host.evaluate(() => GAME.pingHere());
  await guest.waitForFunction(() => GAME.pingInfo().some(p => p.slot === 0), null, poll);
  // pinging it again takes it down, for the guest too (a few tries: a foe walking into the crosshair makes a new ping instead)
  for (let i = 0; i < 4 && await host.evaluate(() => GAME.pingInfo().some(p => p.slot === 0)); i++){
    const pt = await host.evaluate(() => GAME.G.gt);
    await host.waitForFunction((t) => GAME.G.gt > t + 0.7, pt, poll);
    await host.evaluate(() => GAME.pingHere());
  }
  await guest.waitForFunction(() => !GAME.pingInfo().some(p => p.slot === 0), null, poll);
  // the guest goes down: the host sees the revive ring under them and the chip saying how long they have
  await guest.evaluate(() => { GAME.player.downed = { bleed: 9, prog: 0.4, need: 3, by: null, t: 0 }; });
  await host.waitForFunction(() => GAME.partnerInfo().all.some(p => p.dn && p.ring && p.chip), null, poll);
  await guest.evaluate(() => { GAME.player.downed = null; });
  await host.waitForFunction(() => GAME.partnerInfo().all.every(p => !p.ring && !p.chip), null, poll);
  // the guest's link drops (not a leave): it gets back into the room by itself, and back into the host's fight
  await guest.evaluate(() => GAME.coopDrop());
  await guest.waitForFunction(() => GAME.coopNet.status === 'reconnecting', null, poll);
  await guest.waitForFunction(() => GAME.coopNet.status === 'connected' && GAME.G.coopGuest && GAME.enemies.some(e => e.net), null, { ...poll, timeout: 45000 });
  ok = true;
  console.log('ok   co-op run: the guest joined the host\'s Survival run, shows ' + shared.length + '+ of its foes as puppets, a blow on one reached the host, and a shot and a blow from one hurt the guest, a power, the partner shots and shared XP work');
} catch(e){ errors.push(e.message + ' (at ' + ((e.stack || '').match(/coop-run\.mjs:\d+/) || ['an unknown step'])[0] + ')'); for (const p of browser.contexts().flatMap(c => c.pages())) errors.push(JSON.stringify(await p.evaluate(() => ({ mode: GAME.G.mode, guest: GAME.G.coopGuest, foes: GAME.enemies.map(e => [e.nid, !!e.net]), status: document.getElementById('coopstatus').textContent })).catch(x => x.message))); }
await browser.close(); server.close?.();
if (!ok || errors.length){ console.error('FAIL co-op run\n' + errors.join('\n')); process.exit(1); }
process.exit(0);

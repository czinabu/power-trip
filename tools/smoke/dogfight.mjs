// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// SPACE COMBAT SMOKE TEST (docs/flight.md) — boots the BUILT game and, for each hero, from their ship's helm:
//   · DOGFIGHT starts in space with a patrol on its way; there is no map, no landing and no jump until it is over;
//   · the guns fire from the mouse, run hot and lock, and cool; the crosshair's own shots bring an enemy down;
//   · the enemy's pilots find her, fire, and hurt her: the shield first, then the hull;
//   · shot down, F tries again from the same wave; the last of the last wave won, space is hers again;
//   · G gives the helm back with nothing of the fight left behind;
//   · (one hero) a controller fires, Tab holds the fight still, and a plain flight has no fight in it.
// The flight's clock is run by hand (GAME.flight.run). How the fight plays is tools/shots/dogfight.mjs's business.
//   npm run build && npm run smoke:dogfight        HEROES=jedi,mando,trooper
import { chromium } from 'playwright';
import { existsSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!existsSync(path.join(root, 'dist/index.html'))){ console.error('dist/index.html missing: run `npm run build` first'); process.exit(1); }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const HEROES = (process.env.HEROES || 'jedi,mando,trooper').split(',');

for (const hero of HEROES){
  const errors = [], first = hero === HEROES[0], HUB = { jedi: 'temple', mando: 'covert', trooper: 'kamino' }[hero];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript((hub) => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_hubwelcome_' + hub, '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
    } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  }, HUB);
  page.on('pageerror', e => errors.push('page error: ' + (e.stack || e.message)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console error: ' + m.text()); });
  const inHub = (wing) => page.waitForFunction((w) => { const b = document.querySelector('#armory [data-go]'); if (b && b.offsetParent) b.click(); return GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && !GAME.G.skillSelect && (!w || GAME.G.hubWing === w); }, wing, { timeout: 120000, polling: 300 });
  const run = (s, pic = false) => page.evaluate(([s, pic]) => GAME.flight.run(s, pic), [s, pic]);
  const S = () => page.evaluate(() => { const K = GAME.flight.fight(), F = GAME.flight.state; return { on: GAME.flight.on(), phase: F.phase, say: document.querySelector('.fl-say').textContent, K: K && { phase: K.phase, wave: K.wave, n: K.foes.length, hull: K.hull, shield: K.shield, heat: K.heat, lock: K.lock, shots: K.shots, landed: K.landed, kills: K.kills } }; });
  const trigger = (on) => page.evaluate((on) => document.body.dispatchEvent(new MouseEvent(on ? 'mousedown' : 'mouseup', { button: 0, bubbles: true })), on);
  // her nose held on the one the guns are for, seconds at a time
  const onIt = (secs) => page.evaluate((secs) => GAME.flight.run(secs, false, (F) => { const K = GAME.flight.fight(), L = K && K.foes.length && (K.lead || K.foes[0]); if (!L) return; const d = (K.lead && K.leadAt ? K.leadAt : L.pos).clone().sub(F.S.pos).normalize(); F.S.q.setFromUnitVectors(d.clone().set(0, 0, -1), d); F.S.stick.x = F.S.stick.y = 0; }), secs);
  try {
    await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href);
    await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 60000 });
    await page.$eval('#hero-' + hero, el => el.click()); await page.$eval('#mode-temple', el => el.click()); await page.$eval('#goText', el => el.click());
    await inHub(''); await page.evaluate(() => GAME.hub.goWing('ship')); await inHub('ship');
    await page.waitForTimeout(1500); await page.evaluate(() => { const { G, player } = GAME; player.group.position.set(0, 0.6, -6.8); player.vel.set(0, 0, 0); G.yaw = Math.PI; });
    await page.waitForFunction(() => document.getElementById('hubp').classList.contains('on'), null, { timeout: 30000 });
    await page.keyboard.press('f'); await page.waitForFunction(() => document.getElementById('hubpanel').classList.contains('open'), null, { timeout: 15000 });
    await page.evaluate(() => { GAME.flight.state.byHand = true; });
    await page.evaluate(() => [...document.querySelectorAll('#hubpanel .hb-o')].find(o => /DOGFIGHT/.test(o.textContent)).click());
    await page.waitForFunction(() => GAME.flight.on(), null, { timeout: 15000 }); await run(0.4, true);
    let s = await S(); check(s.phase === 'fly' && s.K && s.K.phase === 'wait', `${hero}: DOGFIGHT at the helm puts her in space with a patrol on its way (${s.phase}, ${s.K && s.K.phase})`);
    await run(2); s = await S(); check(s.K.phase === 'on' && s.K.n === 2, `${hero}: two of them come in`);
    await page.keyboard.press('m'); await run(0.1); await page.keyboard.press('f'); await run(0.1); s = await S(); check(s.phase === 'fly' && !(await page.evaluate(() => document.getElementById('hubpanel').classList.contains('open'))), `${hero}: no map, landing or jump with them about`);
    // the guns: they run hot, lock, and cool
    await trigger(true); await run(1); s = await S(); check(s.K.shots > 4 && s.K.heat > 0.1, `${hero}: the mouse fires her guns (${s.K.shots} shots, ${(s.K.heat * 100).toFixed(0)}% hot)`);
    await page.evaluate(() => { GAME.flight.fight().heat = 0.97; }); await run(0.5); const a = await S(); await run(0.5); s = await S(); check(a.K.lock && s.K.shots === a.K.shots, `${hero}: too hot, they lock`);
    await trigger(false); await run(3.5); s = await S(); check(!s.K.lock && s.K.heat < 0.2, `${hero}: ...and they cool`);
    // one shot down
    await trigger(true); for (let i = 0; i < 20 && !(s = await S()).K.kills; i++){ await onIt(2); await page.evaluate(() => { const K = GAME.flight.fight(); K.heat = 0; K.lock = false; K.hull = K.shield = 100; }); } await trigger(false);
    check(s.K.kills > 0 && s.K.landed > 2, `${hero}: shots on the lead mark bring one down (${s.K.landed} of ${s.K.shots} hit)`);
    // they find her too: held still, she is hit, shield first
    await page.evaluate(() => { GAME.flight.wave(1); }); await run(2); await page.keyboard.down('x'); let took = null;
    // (they ram her too, and go up with it: with none of them left she is mended and the next wave is on its way, so it is this one again)
    for (let i = 0; i < 90; i++){ await run(1); s = await S(); if (s.K.phase !== 'lost' && (s.K.wave !== 1 || !s.K.n)){ await page.evaluate(() => { GAME.flight.wave(1); }); await run(2); continue; } if (s.K.shield < 100 && !took) took = [s.K.shield, s.K.hull]; if (s.K.phase === 'lost') break; }
    await page.keyboard.up('x'); check(took && took[1] === 100, `${hero}: they hurt her, the shield first (${took && took.map(v => v.toFixed(0))})`); check(s.K.phase === 'lost', `${hero}: standing still, she is shot down`);
    await run(2.5, true); s = await S(); check(/Try again/.test(s.say), `${hero}: and it says how to try again (${s.say})`);
    await page.keyboard.press('f'); await run(0.6, true); s = await S(); check(s.K.wave === 1 && s.K.hull === 100 && await page.evaluate(() => GAME.flight.state.ship.hold.visible), `${hero}: F is another go at the same wave, in a whole ship`);
    // the last wave, won
    await page.evaluate(() => { GAME.flight.wave(2); }); await run(2); s = await S(); check(s.K.n === 3, `${hero}: the last wave has its leader`);
    await trigger(true); for (let i = 0; i < 60 && (s = await S()).K && s.K.phase !== 'won'; i++){ await onIt(2); await page.evaluate(() => { const K = GAME.flight.fight(); if (K && K.phase === 'on'){ K.heat = 0; K.lock = false; K.hull = K.shield = 100; for (const F of K.foes) F.hp = Math.min(F.hp, 2); } }); } await trigger(false);
    check(s.K && s.K.phase === 'won', `${hero}: with the last of them down, it is won`);
    await run(7); s = await S(); check(!s.K && s.phase === 'fly' && /course|Land/i.test(s.say), `${hero}: and space is hers again (${s.say})`);
    // a rock dead ahead in a fight, hands off: she goes round it and on
    const past = await page.evaluate(() => { GAME.flight.wave(0); const F = GAME.flight.state, r = F.place().solids.filter(r => r.r > 20).sort((a, b) => a.r - b.r)[0], out = []; for (const gap of [45, 120, 250]){ F.S.pos.copy(r.p); F.S.pos.z += r.r + gap; F.S.q.set(0, 0, 0, 1); F.S.vel.set(0, 0, 0); F.S.stick.x = F.S.stick.y = 0; F.S.throttle = 0; GAME.flight.fight().gap = 1e9; GAME.flight.run(9); out.push(Math.round(r.p.z - r.r - F.S.pos.z)); } return out; });
    check(past.every(d => d > 0), `${hero}: a rock dead ahead doesn't hold her up in a fight (${past.join(', ')} m past it)`);
    if (first){
      await page.evaluate(() => { GAME.flight.wave(0); }); await run(2);
      const pad = await page.evaluate(() => { const P = GAME.flight.pad, b = Array(16).fill(false); b[7] = true; const n = GAME.flight.fight().shots; P(b, () => false, 0, 0, 0, 0, 0.016); GAME.flight.run(0.6); const o = [GAME.flight.fight().shots - n, GAME.flight.state.S.boost]; P(Array(16).fill(false), () => false, 0, 0, 0, 0, 0.016); GAME.flight.run(0.1); return o; });
      check(pad[0] > 2 && !pad[1], `${hero}: a controller's trigger fires (${pad[0]} shots)`);
      const still = () => page.evaluate(() => GAME.flight.fight().foes.map(F => F.pos.toArray().join()).join()); await page.keyboard.press('Tab'); const p0 = await still(); await run(0.5); check(await page.evaluate(() => GAME.G.paused) && await still() === p0, `${hero}: Tab holds the fight still`); await page.keyboard.press('Tab'); await page.waitForTimeout(300);
      await page.evaluate(() => { GAME.G.paused = false; document.getElementById('overlay').style.display = 'none'; });
    }
    await page.evaluate(() => { if (!GAME.flight.fight()) GAME.flight.wave(0); }); await run(2); await page.keyboard.press('g'); await run(0.5); s = await S();
    check(!s.on && !s.K && await page.evaluate(() => GAME.G.hubWing === 'ship' && !GAME.G.flying && !GAME.G.dogfight), `${hero}: G gives the helm back, and nothing of the fight is left`);
    if (first){ await page.evaluate(() => GAME.flight.start()); await run(3, true); s = await S(); check(s.on && !s.K, `${hero}: a plain flight has no fight in it`); }
  } catch(e){ check(false, `${hero}: ${e.stack || e}`); }
  check(!errors.length, `${hero}: no errors` + (errors.length ? '\n' + [...new Set(errors)].slice(0, 5).join('\n') : ''));
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);

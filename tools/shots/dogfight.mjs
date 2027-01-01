// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FIGHT IN SPACE, FLOWN BY A PILOT WITH A PERSON'S HANDS (docs/flight.md): sees things a quarter of a second late, aims a little off,
// and lets go of the trigger when the guns run hot. Says how each fight went; with FILM=dir it also draws one, a frame at a time.
//   npm run build && node tools/shots/dogfight.mjs [hero,hero] [fights each]
//   FILM=dir FPS=20 W=960 H=540 SECS=30 FROM=4 node tools/shots/dogfight.mjs jedi 1     (then ffmpeg -framerate 20 -i %04d.jpg)
//   TRACE=1 says every five seconds who they are after, and how it stands
//   WAVE=2 starts at the last wave · LAG=0.25 how late they see · DIFF=padawan|knight|master
import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const heroes = (process.argv[2] || 'jedi').split(','), runs = +(process.argv[3] || 3), E = process.env, FILM = E.FILM, FPS = +(E.FPS || 20);
if (FILM) mkdirSync(FILM, { recursive: true });
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const hero of heroes){
  const HUB = { jedi: 'temple', mando: 'covert', trooper: 'kamino' }[hero], page = await browser.newPage({ viewport: { width: +(E.W || 960), height: +(E.H || 540) }, deviceScaleFactor: +(E.DPR || 1) });
  page.on('pageerror', e => console.log('page error: ' + e.stack)); page.on('console', m => { if (m.type() === 'error') console.log('console: ' + m.text()); else if (m.text().startsWith('T ')) console.log(m.text()); });
  await page.addInitScript(([q, hub, at]) => {
    try { localStorage.setItem('jpt_quality', q); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_ship_at', JSON.stringify({ [hub]: at })); localStorage.setItem('sw_hubwelcome_' + hub, '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); } } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('film', 'NotSupportedError')); };
    const t = setInterval(() => { const g = window.GAME && GAME.gfx; if (!g || !g.composer) return; clearInterval(t); const c = g.composer, r = c.render.bind(c); c.render = (...a) => { if (window.FILMING) r(...a); }; }, 20);
  }, [E.QUALITY || (FILM ? 'high' : 'low'), HUB, E.AT || 'jedha']);
  await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href); await page.waitForFunction(() => window.GAME && GAME.G, null, { timeout: 60000 });
  await page.$eval('#hero-' + hero, el => el.click()); await page.$eval('#mode-temple', el => el.click()); await page.$eval('#goText', el => el.click());
  const inHub = (w) => page.waitForFunction((w) => { const b = document.querySelector('#armory [data-go]'); if (b && b.offsetParent) b.click(); return GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && !GAME.G.skillSelect && (!w || GAME.G.hubWing === w); }, w, { timeout: 90000, polling: 300 });
  await inHub(''); await page.evaluate(() => GAME.hub.goWing('ship')); await inHub('ship'); await page.waitForTimeout(1200);
  await page.evaluate(([lag, diff, E_TRACE]) => {
    if (diff) GAME.G.diff = diff; const press = (k, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k }));
    const P = window.PILOT = { seen: [], fire: false, boost: false, t: 0, wob: [0, 0], lined: 0, view: 0, near: 0, frames: 0, held: 0, longest: 0 };
    P.fly = (F) => {
      const K = GAME.flight.fight(), S = F.S; if (!K || K.phase === 'lost') return; P.t += 1 / 60; P.frames++;
      P.wob[0] += (-P.wob[0] * 1.5 + (Math.random() - 0.5) * 0.9) / 60 * 4; P.wob[1] += (-P.wob[1] * 1.5 + (Math.random() - 0.5) * 0.9) / 60 * 4;
      const L = K.lead || K.foes[0]; let x = 0, y = 0, off = 9, d = 0, boost = false;
      if (L){   // what they saw `lag` ago, carried on by how it was moving: people know what their own hands have done since, and lead a little
        const at = (K.lead && K.leadAt ? K.leadAt : L.pos).clone().sub(S.pos); d = at.length(); at.normalize(); P.seen.push(at); const n = Math.round(lag * 60), i = Math.max(0, P.seen.length - 1 - n), o = P.seen[i], b = P.seen[Math.max(0, i - 12)]; if (P.seen.length > n + 20) P.seen.shift();
        const go = o.clone().sub(b).multiplyScalar(5), inv = S.q.clone().invert(), to = o.clone().addScaledVector(go, lag * 0.8).normalize().applyQuaternion(inv); go.applyQuaternion(inv); off = Math.acos(Math.max(-1, Math.min(1, -at.clone().applyQuaternion(inv).z)));
        const r = Math.hypot(to.x, to.y) || 1, e = Math.acos(Math.max(-1, Math.min(1, -to.z))), full = 1.85 * GAME.flight.state.H.turn; x = (to.x / r * e * 2.6 + go.x * 0.7) / full + P.wob[0] * 0.12; y = -(to.y / r * e * 2.6 + go.y * 0.7) / full + P.wob[1] * 0.12; const l = Math.hypot(x, y); if (l > 1){ x /= l; y /= l; } boost = d > 620 && off < 0.3; }
      const mv = (v, to) => Math.max(-0.09, Math.min(0.09, to - v)) * 560 / GAME.G.mouseSens; window.dispatchEvent(new MouseEvent('mousemove', { movementX: mv(S.stick.x, x), movementY: mv(S.stick.y, y) }));
      const fire = off < 0.11 && d < 640 && K.heat < (P.fire ? 0.9 : 0.6) && K.phase === 'on'; if (fire !== P.fire){ P.fire = fire; document.body.dispatchEvent(new MouseEvent(fire ? 'mousedown' : 'mouseup', { button: 0, bubbles: true })); }
      if (boost !== P.boost){ P.boost = boost; press('Shift', boost); }
      if (L && K.phase === 'on'){ P.view += K.lead && K.lead.seen ? 1 : 0; P.on = (P.on || 0) + 1; if (E_TRACE && K.age - (P.tr || -9) > 5){ P.tr = K.age; const F = K.lead || K.foes[0]; console.log('T ' + [K.age | 0, 'w' + K.wave, F.T.name.slice(-6), F.state, F.hurt, F.attacker ? 'att' : 'circ', 'd' + (d | 0), 'off' + off.toFixed(2), 'me' + (S.vel.length() | 0), 'it' + (F.vel.length() | 0), 'hp' + F.hp.toFixed(1), 'heat' + K.heat.toFixed(1), 'sh' + (K.shield | 0), K.foes.length].join(' ')); } if (K.hot){ P.lined++; P.held++; P.longest = Math.max(P.longest, P.held); } else P.held = 0; }
    };
  }, [+(E.LAG || 0.25), E.DIFF || '', !!E.TRACE]);
  for (let r = 0; r < runs; r++){
    await page.evaluate((wave) => { window.FILMING = false; GAME.flight.state.byHand = true; GAME.flight.start(true); GAME.flight.run(0.3); document.body.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); if (wave) GAME.flight.wave(wave); Object.assign(PILOT, { fire: false, boost: false, seen: [], tr: -9, lined: 0, view: 0, on: 0, longest: 0, held: 0 }); }, +(E.WAVE || 0));
    if (FILM){
      await page.evaluate((s) => { GAME.flight.run(s, false, PILOT.fly); window.FILMING = true; GAME.flight.run(1 / 60, true, PILOT.fly); }, +(E.FROM || 0)); await page.waitForTimeout(600);
      for (let i = 1; i <= +(E.SECS || 20) * FPS; i++){ await page.evaluate((dt) => { GAME.flight.run(dt, true, PILOT.fly); for (const a of document.getAnimations()){ a.pause(); a.currentTime = (a.currentTime || 0) + dt * 1000; } }, 1 / FPS); await page.screenshot({ path: path.join(FILM, String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90 }); }
      continue;
    }
    const out = await page.evaluate(() => { const at = []; let K = GAME.flight.fight(), w = K.wave, t0 = 0, low = [100, 100]; for (let i = 0; i < 300 && K && K.phase !== 'won' && K.phase !== 'lost'; i++){ GAME.flight.run(1, false, PILOT.fly); K = GAME.flight.fight(); low = [Math.min(low[0], K.shield), Math.min(low[1], K.hull)]; if (K.wave !== w || K.phase === 'won'){ at.push(Math.round(K.age - t0)); t0 = K.age; w = K.wave; } }
      const o = { end: K.phase, wave: K.wave + 1, secs: Math.round(K.age), waves: at.join('/'), hull: Math.round(K.hull), lowShield: Math.round(low[0]), hits: Math.round(100 * K.landed / Math.max(1, K.shots)) + '%', shots: K.shots, inView: Math.round(100 * PILOT.view / PILOT.on) + '%', linedUp: Math.round(100 * PILOT.lined / PILOT.on) + '%', longest: +(PILOT.longest / 60).toFixed(1) }; GAME.flight.end(); GAME.flight.run(0.5); return o; });
    console.log(hero + ' ' + JSON.stringify(out));
  }
  await page.close();
}
await browser.close();

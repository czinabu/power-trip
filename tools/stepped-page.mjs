// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A PAGE STEPPED BY HAND: the BUILT game with the drawing off and its clock in the test's hands, so a minute of play takes
// a second or two. The hero stands in the sandbox when it's handed over, and `T` in the page is what the test plays with:
//   step(n, each) · until(fn, n, each)   frames go by (each: run every frame; step stops early when it returns true)
//   start(mission, objective)            that objective, live, with its scenes skipped
//   put(x, z, y) · by(foe, d) · walk(x, z, speed)   stand the hero somewhere, or walk him there round the walls, a frame a call
//   press(frames) · key(k) · hit(foe, dmg) · clear(keep)   the attack, a key, a blow, everybody down
//   tough: false lets him be hurt · need(ok, why) throws · note(text) is kept for the report
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export async function steppedPage(browser, hero, errors, before){   // (before: something of the test's own to do to the page ahead of the game loading)
  const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
  page.on('pageerror', e => errors.push(e.stack || e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    try {
      localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_sandbox_map', 'room');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); }
    } catch(e){}
    let vt = 1000, bad = 0; const q = [];
    performance.now = () => vt;
    window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
    window.__frame = () => { vt += window.__ms || 16.67; for (const cb of q.splice(0)){ try { cb(vt); } catch(e){ if (++bad < 4) console.error('frame: ' + (e.stack || e.message)); if (bad > 40) throw new Error('too many frame errors'); } } };
    const pump = setInterval(() => window.__frame(), 30); window.__own = () => clearInterval(pump);
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
  });
  if (before) await before(page);
  await page.goto(pathToFileURL(path.resolve(root, process.env.GAME_DIST || 'dist/index.html')).href, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.G, null, { timeout: 90000, polling: 200 });
  await page.evaluate((h) => {
    const { G, gfx } = GAME;
    const comp = gfx.composer, r = gfx.renderer, real = [comp.render.bind(comp), r.render];
    const off = () => { comp.render = () => {}; r.render = () => {}; };
    window.__drawn = (fn) => { [comp.render, r.render] = real; window.__drawAll = 1; try { return fn(); } finally { window.__drawAll = 0; off(); } };   // (a frame or two really drawn, for what has to be seen. __drawAll: every one of them, tools/smoke/draw-less.mjs)
    off();
    document.getElementById('overlay').style.display = 'none'; document.body.classList.remove('in-menu');   // the home menu closed, as BEGIN does it: left open, its 1 2 3 4 pick another hero (ui/menubar.js)
    G.hero = h; GAME.setHero(h); GAME.setSandboxMap('room'); GAME.startSandbox(); G.mode = 'play'; G.paused = false;
  }, hero);
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    __own();
    const { G, player, enemies } = GAME, P = () => player.group.position, M = () => GAME.missionState(), notes = []; let blind = 0, still = null;
    GAME.shared.lockFallback = true;   // (no pointer lock here: the mouse still counts)
    const mouse = (type) => document.dispatchEvent(new MouseEvent(type, { button: 0, bubbles: true }));
    const T = window.T = {
      P, M, notes, tough: true, S: () => GAME.twistState().s, kind: () => GAME.twistState().kind, foe: () => M().s && M().s.foe,
      live: () => enemies.filter(e => !e.dead),
      step(n = 1, each){
        for (let i = 0; i < n; i++){
          if (G.cutscene) GAME.cutscene.skipScene();
          G.paused = false; G.skillSelect = false; if (T.tough) player.hp = Math.max(player.hp, 100);
          __frame(); if (each && each(i)) return true;
        }
        return false;
      },
      until(fn, n = 900, each){ for (let i = 0; i < n; i++){ if (fn()) return true; T.step(1, each); } return !!fn(); },
      start(id, i){ GAME.startMission(id, i); G.mode = 'play'; G.paused = false; T.tough = true; return T.until(() => { const m = M(); return m.o && m.s && Object.keys(m.s).length > 0; }, 900); },
      put(x, z, y = 0){ P().set(x, y, z); player.vel.set(0, 0, 0); },
      by(e, d){ const p = e.group ? e.group.position : e, a = Math.atan2(P().x - p.x, P().z - p.z); T.put(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d); },
      dist: (p) => Math.hypot(P().x - p.x, P().z - p.z),
      walk(x, z, sp = 6, near = 1){
        if (Math.hypot(P().x - x, P().z - z) < near) return true;
        // (however far it is: a foe gives up looking sooner)
        const k = x.toFixed(1) + ',' + z.toFixed(1); if (!T.way || T.way.k !== k) T.way = { k, r: GAME.navRoute(P().x, P().z, x, z, 0, 60000) || [[x, z]] };
        const q = T.way.r[0]; if (!q){ T.way = null; return false; }
        const d = Math.hypot(q[0] - P().x, q[1] - P().z), v = Math.min(d, sp / 60);
        if (d < 0.15){ T.way.r.shift(); return false; }
        // (a way for the squad can lead over low cover, which they climb: held up by it, he jumps it as a player would, and still held up after that he looks for a way from where he stands)
        const w = T.way, on = Math.hypot(P().x - (w.x ?? 1e9), P().z - (w.z ?? 1e9)) > 0.02; w.n = on ? 0 : (w.n || 0) + 1; w.x = P().x; w.z = P().z; if (sp > 0 && w.n > 30 && G.mode === 'play' && !G.cardUp){ w.n = 0; if (w.hop){ T.way = null; return false; } w.hop = true; T.key(' ', 'Space'); }
        P().x += (q[0] - P().x) / d * v; P().z += (q[1] - P().z) / d * v; player.vel.x = player.vel.z = 0; return false;
      },
      key(k, code){ for (const type of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(type, { key: k, code, bubbles: true })); },
      down: () => mouse('mousedown'), up: () => mouse('mouseup'), press(n = 2){ mouse('mousedown'); T.step(n); mouse('mouseup'); },
      hit(e, dmg, pow = 1){ GAME.damageEnemy(e, dmg, P().clone().set(0, 0, 1), pow); },
      // (they drop where they stand: a body thrown by the blow bowls over whoever it hits)
      clear(keep){ for (const e of [...enemies]) if (!e.dead && !e.rails && e.state !== 'spawn' && !(keep && keep(e))) GAME.damageEnemy(e, 9999, P().clone().set(0, 0, 1), 0, false, false, { launch: false }); },
      // on the mark, when the work prompt (game/handwork.js) is up
      work(){ const w = GAME.work(); if (w.at && !(w.rest > 0) && !w.crowd && Math.abs(w.needle - w.mark) < 0.05){ T.key('f', 'KeyF'); return true; } return false; },
      note: (t) => { notes.push(t); }, need(ok, why){ if (!ok) throw new Error(why); },
      // what a scene is waiting for is ON THE SCREEN, with the key that answers it: a prompt that is there and can't be seen is a game that
      // hangs. waits: what is asked of you this frame, or null. Call it every frame of a scene (it looks twice a second)
      prompt(waits, where){
        if (!waits) return void (blind = 0); if (++blind % 30) return;
        if (!still) document.head.appendChild(still = Object.assign(document.createElement('style'), { textContent: '*{transition:none !important}' })); document.body.classList.remove('in-menu');
        const seen = (e) => { const r = e.getBoundingClientRect(); if (!r.width || r.top < 0 || r.left < 0 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) return false; for (let n = e; n; n = n.parentElement){ const c = getComputedStyle(n); if (+c.opacity < 0.9 || c.visibility === 'hidden' || c.display === 'none') return false; } return true; };
        if (![...document.querySelectorAll('#handp.on, #lastblowp.on')].some(e => e.querySelector('kbd') && seen(e))) throw new Error(where + ' is waiting for "' + waits + '", and nothing on the screen says so');
      },
    };
  });
  return page;
}

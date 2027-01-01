// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// NOTHING YOU READ LIES OVER YOUR OWN SHIP (docs/flight.md) — flies the BUILT game's ships and measures, on the screen, the ship's own
// outline against every part of the display: in a straight line, with the stick hard over each way, in a boost, rolling, and in a dogfight, at three
// window sizes. Says which part was over the ship, how often and by how much. The crosshair's dot and the enemy's own marks count too.
//   npm run build && npm run smoke:flight-clear      HEROES=jedi,mando,trooper  SIZES=1920x1080,1280x720,1000x1100  SAY=1 prints it all
import { chromium } from 'playwright';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), E = process.env;
const browser = await chromium.launch({ executablePath: E.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let failed = false; const check = (ok, what) => { console.log((ok ? 'ok: ' : 'FAIL: ') + what); if (!ok) failed = true; };
const SIZES = (E.SIZES || '1920x1080,1280x720,1000x1100').split(',').map(s => s.split('x').map(Number));
for (const hero of (E.HEROES || 'jedi,mando,trooper').split(',')){
  const HUB = { jedi: 'temple', mando: 'covert', trooper: 'kamino' }[hero], page = await browser.newPage({ viewport: { width: SIZES[0][0], height: SIZES[0][1] } }), errors = [];
  page.on('pageerror', e => errors.push(e.stack || e.message));
  await page.addInitScript(([hub]) => {
    try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); localStorage.setItem('sw_ship_at', JSON.stringify({ [hub]: 'jedha' })); localStorage.setItem('sw_hubwelcome_' + hub, '1');
      for (const h of ['jedi', 'mando', 'trooper']){ localStorage.setItem('sw_camp_' + h, '1'); localStorage.setItem('sw_trained_' + h, '1'); } } catch(e){}
    Element.prototype.requestPointerLock = function(){ return Promise.reject(new DOMException('smoke test', 'NotSupportedError')); };
    const t = setInterval(() => { const g = window.GAME && GAME.gfx; if (!g || !g.composer) return; clearInterval(t); g.composer.render = () => {}; }, 20);
  }, [HUB]);
  try {
    await page.goto(pathToFileURL(path.join(root, 'dist/index.html')).href); await page.waitForFunction(() => window.GAME && GAME.G, null, { timeout: 60000 });
    await page.$eval('#hero-' + hero, el => el.click()); await page.$eval('#mode-temple', el => el.click()); await page.$eval('#goText', el => el.click());
    const inHub = (w) => page.waitForFunction((w) => { const b = document.querySelector('#armory [data-go]'); if (b && b.offsetParent) b.click(); return GAME.G.mode === 'play' && GAME.G.hub && !GAME.G.paused && !GAME.G.skillSelect && (!w || GAME.G.hubWing === w); }, w, { timeout: 120000, polling: 300 });
    await inHub(''); await page.evaluate(() => GAME.hub.goWing('ship')); await inHub('ship'); await page.waitForTimeout(1000);
    await page.evaluate(() => {
      const M = window.CLEAR = { seen: {}, n: 0, gap: 1e9 };
      // points spread over the ship's skin, in her own frame
      M.skin = () => { const F = GAME.flight.state, hull = F.ship.hull, out = []; hull.updateWorldMatrix(true, true); const inv = hull.matrixWorld.clone().invert(), tri = [], v = [0, 1, 2].map(() => hull.position.clone()); let all = 0;
        hull.traverse(m => { if (!m.isMesh || !m.visible || !m.geometry || (m.material && m.material.transparent)) return; const p = m.geometry.attributes.position, ix = m.geometry.index, T = inv.clone().multiply(m.matrixWorld), n = ix ? ix.count : p.count;
          for (let i = 0; i < n; i += 3){ const t = v.map((_, k) => _.clone().fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(T)), a = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).length(); tri.push([t, a]); all += a; } });
        for (const [t, a] of tri){ const n = Math.max(1, Math.round(a / all * 5000)); if (a < 1e-5) continue; for (let i = 0; i < n; i++){ let r = (i * 0.618 + 0.33) % 1, s = (i * 0.414 + 0.33) % 1; if (r + s > 1){ r = 1 - r; s = 1 - s; } out.push(t[0].clone().multiplyScalar(1 - r - s).addScaledVector(t[1], r).addScaledVector(t[2], s)); } }
        return out; };
      M.look = (what) => {
        const F = GAME.flight.state, L = GAME.flight.lens, hull = F.ship.hull, W = innerWidth, H = innerHeight, S = 6, cells = new Set(); M.pts ||= M.skin(); hull.updateWorldMatrix(true, false); L.updateMatrixWorld();
        const T = L.projectionMatrix.clone().multiply(L.matrixWorldInverse).multiply(hull.matrixWorld), q = M.pts[0].clone(); let top = 1e9;
        for (const p of M.pts){ q.copy(p).applyMatrix4(T); const x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * H; if (x < 0 || y < 0 || x > W || y > H) continue; cells.add((x / S | 0) + ',' + (y / S | 0)); top = Math.min(top, y); }
        const over = (x0, y0, x1, y1) => { for (let x = x0 / S | 0; x <= (x1 / S | 0); x++) for (let y = y0 / S | 0; y <= (y1 / S | 0); y++) if (cells.has(x + ',' + y)) return true; return false; };
        const shown = (e) => { for (; e && e.id !== 'flight'; e = e.parentElement){ const c = getComputedStyle(e); if (c.display === 'none' || +c.opacity < 0.05 || c.visibility === 'hidden') return false; } return true; };
        const hit = (k, yes) => { const s = M.seen[k] ||= { n: 0, over: 0, by: {} }; s.n++; if (yes){ s.over++; s.by[what] = (s.by[what] || 0) + 1; } };
        for (const p of document.querySelectorAll('#flight .fl-ring svg path, #flight .fl-ring svg circle')){ if (!shown(p)) continue; const m = p.getScreenCTM(), n = p.getTotalLength(); let yes = false; for (let i = 0; i <= 24; i++){ const a = p.getPointAtLength(n * i / 24), x = a.x * m.a + a.y * m.c + m.e, y = a.x * m.b + a.y * m.d + m.f; if (over(x - 1, y - 1, x + 1, y + 1)){ yes = true; break; } } hit('ring ' + (p.getAttribute('class') || ''), yes); }
        for (const [k, q] of [['speed', '.fl-v'], ['say', '.fl-say.on'], ['name', '.fl-name.on'], ['keys', '.fl-keys span'], ['wave', '.fi-left'], ['foe marks', '.fi-foe.on i'], ['foe range', '.fi-foe.on.main b'], ['lead', '.fi-lead.on'], ['arrows', '.fi-to.on i'], ['course', '.fl-course.on i, .fl-course.on b'], ['course arrow', '.fl-arrow.on i, .fl-arrow.on b']])
          for (const e of document.querySelectorAll('#flight ' + q)){ if (!shown(e)) continue; const r = e.getBoundingClientRect(); if (k === 'lead'){ hit(k, over(r.left - 11, r.top - 11, r.left + 11, r.top + 11)); continue; } if (r.width && e.textContent !== '' || r.width && e.tagName === 'I') hit(k, over(r.left, r.top, r.right, r.bottom)); }
        const ring = new DOMMatrix(document.querySelector('.fl-ring').style.transform); for (const e of document.querySelectorAll('#flight .fi-from')){ if (!shown(e)) continue; const m = ring.multiply(new DOMMatrix(e.style.transform)); let yes = false; for (let a = -0.34; a <= 0.35; a += 0.085){ const q = m.transformPoint(new DOMPoint(Math.cos(a) * 70, Math.sin(a) * 70)); yes ||= over(q.x - 1, q.y - 1, q.x + 1, q.y + 1); } hit('where a hit came from', yes); }
        M.n++; M.nose = F.ship && { top: Math.round(top), ring: document.querySelector('.fl-ring').style.transform };
      };
      M.fly = (secs, what, stick, keys = []) => { const press = (k, on) => window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k })); for (const k of keys) press(k, true); let i = 0; GAME.flight.run(secs, false, (F) => { const s = typeof stick === 'function' ? stick(F) : stick; F.S.stick.x = s[0]; F.S.stick.y = s[1]; if (++i % 10 === 0) M.look(what); }); for (const k of keys) press(k, false); };
      M.chase = (F) => { const K = GAME.flight.fight(), L = K && (K.lead || K.foes[0]); if (!L) return [0, 0]; const d = (K.lead && K.leadAt ? K.leadAt : L.pos).clone().sub(F.S.pos).applyQuaternion(F.S.q.clone().invert()).normalize(), r = Math.hypot(d.x, d.y) || 1, k = Math.min(1, Math.acos(Math.max(-1, Math.min(1, -d.z))) * 1.5); return [d.x / r * k, -d.y / r * k]; };
    });
    for (const [w, h] of SIZES){
      await page.setViewportSize({ width: w, height: h });
      const r = await page.evaluate(() => {
        const M = CLEAR; M.seen = {}; M.pts = null; GAME.flight.state.byHand = true; GAME.flight.start(); GAME.flight.run(1.2, true); if (GAME.flight.state.phase !== 'fly'){ GAME.flight.skip(); GAME.flight.run(1, true); } GAME.flight.run(0.5); GAME.flight.state.S.pos.set(0, 3000, 0);
        M.fly(2, 'straight', [0, 0]); const nose = M.nose;
        for (const [n, x, y] of [['right', 1, 0], ['left', -1, 0], ['down', 0, 1], ['up', 0, -1], ['down right', 0.7, 0.7], ['up left', -0.7, -0.7]]){ M.fly(1.2, n, [x, y]); M.fly(0.6, 'let go', [0, 0]); }
        M.fly(1.5, 'boost', [0, 0], ['Shift']); M.fly(1, 'roll', [0, 0], ['q']); GAME.flight.end(); GAME.flight.run(0.5);
        GAME.flight.start(true); GAME.flight.run(1); M.pts = null; for (const wave of [1, 2]){ GAME.flight.wave(wave); M.fly(14, 'fight', M.chase); } GAME.flight.end(); GAME.flight.run(0.5); return { seen: M.seen, n: M.n, nose };
      });
      if (E.SAY) console.log(hero, w + 'x' + h, JSON.stringify(r.nose));
      const bad = Object.entries(r.seen).filter(([, s]) => s.over).map(([k, s]) => k + ' ' + (100 * s.over / s.n).toFixed(1) + '% of ' + s.n + ' (' + Object.entries(s.by).map(([a, b]) => a + ' ' + b).join(', ') + ')');
      check(!bad.length, `${hero} at ${w}x${h}: nothing lies over the ship (${Object.keys(r.seen).length} parts, ${r.n} looks)` + bad.map(b => '\n     ' + b).join(''));
    }
  } catch(e){ check(false, hero + ': ' + (e.stack || e)); }
  check(!errors.length, hero + ': no errors ' + errors.slice(0, 2).join('\n')); await page.close();
}
await browser.close(); process.exit(failed ? 1 : 0);

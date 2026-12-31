// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE CURIOSITIES (data/curios.js), on the BUILT game, frames stepped by hand with the drawing off (tools/stepped-page.mjs): on
// every map that has one it found room, stands clear of the walls and can be walked up to from where you start; F says what it is,
// for each hero, never with a foe close by; its page opens in the codex, and nothing there gives away that there are others.
//   npm run build && npm run smoke:curios      ONLY=mantra,hat just those · SHOTS=dir a picture of each · HERO=mando

import { mkdirSync, writeFileSync } from 'fs';
import path from 'path';
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';
import { CURIOS } from '../../src/data/curios.js';

const ONLY = process.env.ONLY && process.env.ONLY.split(','), SHOTS = process.env.SHOTS, HERO = process.env.HERO || 'jedi', SCALE = +(process.env.SCALE || 1);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const install = () => {
  const { G, player, solids } = GAME, T = window.T, { P, step, put, need } = T;
  const bar = () => document.getElementById('curiop');
  const LEVELS = {}; for (const L of [...Object.values(GAME.mapLevels()), ...Object.values(GAME.MISSIONS || {}).map(m => m.level)]) if (L && L.layout && !L.cut && !LEVELS[L.layout]) LEVELS[L.layout] = L;
  window.go = (layout) => {
    if (/^zo/.test(layout)){ GAME.zone.startZone({ zoKesh: 'kesh', zoRuins: 'ruins', zoKheldar: 'kheldar' }[layout] || layout); G.mode = 'play'; step(5); }
    else { if (!G.sandbox){ GAME.setSandboxMap('room'); GAME.startSandbox(); } GAME.sandboxClear(); need(LEVELS[layout], 'no level for ' + layout); GAME.buildArena(LEVELS[layout]); G.mode = 'play'; step(3); }
  };
  window.check = (E, layout) => {
    go(layout); const c = GAME.curios.placed().find(q => q.id === E.id), dropped = GAME.shared.curios.dropped;
    need(c, 'no room for it (' + dropped + ')'); const [x0, x1, z0, z1] = c.box, fx = Math.sin(c.face), fz = Math.cos(c.face);
    const front = [(x0 + x1) / 2 + fx * ((x1 - x0) / 2 + 1), (z0 + z1) / 2 + fz * ((z1 - z0) / 2 + 1)];
    // walked up to, from the start of the map
    const Z = G.zone && /^zo/.test(layout) ? null : 1;
    if (Z){   // (a long map's rooms open one after another: from the start of any of its objectives will do)
      const S = GAME.findClearSpawn(0, GAME.shared.arenaHalfZ * 0.5, 1.2), from = [[S.x, S.z]]; for (const m of Object.values(GAME.MISSIONS)) if (m.level && m.level.layout === layout) for (const o of [m, ...(m.objectives || [])]) if (Array.isArray(o.start)) from.push(o.start);
      need(from.some(([x, z]) => { const way = GAME.navRoute(x, z, front[0], front[1], 0, 200000), end = way && (way.at(-1) || [x, z]); return end && Math.hypot(end[0] - front[0], end[1] - front[1]) < 2.5; }), 'no way to it');
    }
    GAME.sandboxClear(); G.seenTypes = {}; put(front[0], front[1], c.y); step(6);
    need(bar().classList.contains('on') && bar().textContent.includes(E.label), 'stood in front of it and nothing is offered: ' + bar().textContent);
    need(Math.hypot(P().x - front[0], P().z - front[1]) < 0.6, 'pushed off the ground in front of it by ' + Math.hypot(P().x - front[0], P().z - front[1]).toFixed(1) + ' m');
    T.key('f', 'KeyF'); step(2);
    const said = document.getElementById('bannerp').textContent; need(document.getElementById('bannerh').textContent === E.title && said.startsWith(E.line), 'F says ' + said);
    need(!E.byHero || !E.byHero[G.hero] || said.endsWith(E.byHero[G.hero]), 'not what this hero would say: ' + said);
    need(JSON.parse(localStorage.getItem('sw_codex'))['curio-' + E.id], 'no page in the codex');
    put(front[0] + fx * 5, front[1] + fz * 5, c.y); step(6); need(!bar().classList.contains('on'), 'still offered five metres off');
    return { at: [c.x, c.z].map(Math.round), face: c.face, front, y: c.y, box: c.box };
  };
  // a foe close by, the codex, and a guest's or a cut map: once is enough
  window.rules = () => {
    go('temple'); const c = GAME.curios.placed()[0], [x0, x1, z0, z1] = c.box, at = [(x0 + x1) / 2 + Math.sin(c.face) * ((x1 - x0) / 2 + 1), (z0 + z1) / 2 + Math.cos(c.face) * ((z1 - z0) / 2 + 1)];
    put(...at); step(6); need(bar().classList.contains('on'), 'not offered'); GAME.spawnEnemy('grunt', P().clone().set(at[0] + 5, 0, at[1] + 5), { plain: true }); step(90, () => put(...at)); need(!bar().classList.contains('on'), 'offered in the middle of a fight'); GAME.sandboxClear(); step(3);
    const menu = document.getElementById('overlay'); menu.style.display = 'flex';   // (the codex is a page of the menu: up while it is read)
    localStorage.setItem('sw_codex', '{}'); document.getElementById('cxtoggle').click(); const tab = () => { document.querySelector('#cxtabs [data-tab="holocrons"]').click(); return document.getElementById('codex').innerText; };
    const none = tab(), n0 = document.getElementById('cxcount').textContent; need(!/CURIOSIT/i.test(none), 'the codex says there are curiosities before one is found');
    document.getElementById('cxclose').click(); step(3); G.mode = 'play'; G.paused = false; put(...at); step(6); T.key('f', 'KeyF'); step(2); document.getElementById('cxtoggle').click(); const one = tab(), n1 = document.getElementById('cxcount').textContent;
    need(/CURIOSITIES\s*\n(?!\s*\d)/i.test(one), 'no heading, or a count on it'); need(document.querySelectorAll('#cxlist [data-id^="curio-"]').length === 1, 'more than the one seen is listed'); need(n0.replace(/^\d+/, '') === n1.replace(/^\d+/, ''), 'the count gives it away: ' + n0 + ' / ' + n1);
    document.querySelector('#cxlist [data-id^="curio-"]').click(); need(document.getElementById('cxinfo').innerText.length > 80, 'an empty page'); document.getElementById('cxclose').click(); step(2); menu.style.display = 'none';
  };
};
const errors = [], browser = await launchSimBrowser(); let failed = 0;
const jobs = CURIOS.filter(c => !ONLY || ONLY.includes(c.id)).flatMap(c => c.on.map(l => [c, l])); if (!ONLY) jobs.push(null);
await Promise.all([0, 1].map(async () => {
  const page = await steppedPage(browser, HERO, errors); await page.evaluate(install);
  if (SHOTS) await page.setViewportSize({ width: 960 * SCALE, height: 540 * SCALE });
  while (jobs.length){
    const job = jobs.shift(), e0 = errors.length, t0 = Date.now(); let say = '', ok = true, r = null;
    try { r = await page.evaluate((j) => j ? check(...j) : rules(), job); if (r) say = 'at ' + r.at; } catch(e){ ok = false; say = e.message.split('\n')[0]; }
    if (errors.length > e0){ ok = false; say += ' ' + errors.slice(e0).join(' | ').slice(0, 600); } if (!ok) failed++;
    console.log((ok ? 'ok   ' : 'FAIL ') + (job ? job[0].id + ' ' + job[1] : 'the rules').padEnd(24) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
    if (SHOTS && r) for (const [name, back, up, off] of [['near', +(process.env.BACK || 1.6), 2.0, 0.9], ['far', 11, 4.2, 5]]){
      const url = await page.evaluate(([r, back, up, off]) => {
        const c = GAME.camera, fx = Math.sin(r.face), fz = Math.cos(r.face), mx = (r.box[0] + r.box[1]) / 2, mz = (r.box[2] + r.box[3]) / 2, big = Math.max(r.box[1] - r.box[0], r.box[3] - r.box[2]);
        T.step(20); GAME.player.group.visible = false; c.position.set(r.front[0] + fx * (back + big * 0.3) + fz * off, r.y + up, r.front[1] + fz * (back + big * 0.3) - fx * off); c.lookAt(mx, r.y + 1.05, mz); c.fov = 58; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.updateMatrixWorld();
        return __drawn(() => { GAME.gfx.composer.render(); GAME.gfx.composer.render(); GAME.player.group.visible = true; return GAME.gfx.renderer.domElement.toDataURL('image/jpeg', 0.9); });
      }, [r, back, up, off]);
      writeFileSync(path.join(SHOTS, job[0].id + '-' + job[1] + '-' + name + '.jpg'), Buffer.from(url.split(',')[1], 'base64'));
    }
  }
}));
await browser.close();
console.log(failed ? '\nCURIOS SMOKE FAILED: ' + failed : '\nevery curiosity stands where it can be found');
process.exit(failed ? 1 : 0);

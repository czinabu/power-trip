// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN IS EVERY PLAYER'S JEDI AND SITH (player/model/newman/), on the BUILT game stepped by hand. When a file of his can't be had the hero before him
// steps in without a word, as he is meant to. So were he gone for everybody, every other test would pass with that one and nobody would know:
//   · the Jedi, the Jedi in nearly all there is to put on, and the Sith: he stands there, the hero beneath him goes undrawn, his clothes move by their own thread
//   · the customizer's other body, the woman, the same: as the Jedi, and as the Sith
//   · the browser keeps the game's matrices as plain numbers with his files open (`numbers` in files.js). Kept as lists of anything they cost 3 ms a picture
//   · with his files missing the hero before him stands there, drawn, and the game goes on
//   npm run build && npm run smoke:new-man
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

let failed = false;
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; };
const CASES = [
  ['the Jedi', {}],
  ['the Jedi in plates, robe, hood, shoulder guard and scarf', { look: { jedi: { outfit: 'halfplate', outerRobe: 'on', hood: 'up', guard: 'battle', neck: 'scarf' } } }],
  ['the Sith', { pick: 'six' }],
  ['the woman, as the Jedi', { look: { jedi: { body: 'her', herhair: 'bob', outerRobe: 'on' } }, her: true }],
  ['the woman, as the Sith', { pick: 'six', look: { six: { body: 'her' } }, her: true }],
  ['his files missing', { gone: true }],
];
const browser = await launchSimBrowser(['--js-flags=--allow-natives-syntax']);      // (it says how a list is kept)
async function look(name, { look, pick, gone, her }){
  const errors = [], page = await steppedPage(browser, 'jedi', errors, page => page.addInitScript(([look, gone]) => {
    if (look) localStorage.setItem('sw_look', JSON.stringify(look));
    const real = window.fetch; window.__refused = 0;      // (his files are the only ones of this kind in the page: vite.config.js)
    if (gone) window.fetch = (url, ...a) => /^data:application\/octet-stream|\.bin$/.test(String(url).slice(0, 200)) ? (window.__refused++, Promise.reject(new TypeError('no such file'))) : real(url, ...a);
  }, [look, gone]));
  if (pick) await page.evaluate(h => { document.getElementById('hero-' + h).click(); GAME.startSandbox(); GAME.G.mode = 'play'; GAME.G.paused = false; }, pick);
  // he walks: a few steps at a time, for his clothes' thread answers only between them (on a slow machine seldom: then he walks on)
  const cloth = () => page.evaluate(() => { const M = GAME.player.man; return M ? M.clothes.mesh.geometry.attributes.position.version : 0; }), before = await cloth();
  for (let i = 0; i < 25 || !gone && i < 150 && await cloth() - before <= 5; i++){ await page.evaluate(() => { const p = GAME.player; p.vel.set(0, 0, -4); T.step(6); }); await page.waitForTimeout(40); }
  const r = await page.evaluate(() => {
    const M = GAME.player.man, any = new Function('a', 'return %HasObjectElements(a)'), drawn = { his: 0, before: 0 }; let matrices = 0, kept = 0;
    GAME.player.group.traverseVisible(o => { if (!o.isSkinnedMesh || !o.layers.test(GAME.camera.layers)) return; let n = o; while (n && !(M && n === M.root)) n = n.parent; drawn[n ? 'his' : 'before']++; });
    GAME.gfx.scene.traverse(o => { matrices++; if (any(o.matrixWorld.elements)) kept++; });
    return { man: !!M, her: !!M && M.her, drawn, matrices, kept, ready: !!M && M.clothes.ready, refused: window.__refused, who: GAME.G.who, playing: GAME.G.mode === 'play' };
  });
  const moved = await cloth() - before; console.log('     ' + name + ': ' + JSON.stringify({ ...r, moved }));
  if (gone) check(!r.man && r.refused > 0 && r.drawn.before > 0 && r.playing, name + ': the hero before him stands there, and the game goes on');
  else {
    check(r.man && r.drawn.his > 0 && r.her === !!her, name + `: ${her ? 'she' : 'he'} stands there`); check(r.drawn.before === 0, name + ': the hero beneath him is not drawn');
    check(r.ready && moved > 5, name + ': his clothes move'); check(r.matrices > 500 && r.kept === 0, name + ': the matrices are kept as numbers');
  }
  if (pick) check(r.who === pick, name + ': picked'); check(!errors.length, name + ': no errors ' + errors.slice(0, 2).join(' | ')); await page.close();
}
try { const todo = CASES.filter(([name]) => !process.env.ONLY || name.includes(process.env.ONLY)); await Promise.all([0, 1].map(async () => { while (todo.length) await look(...todo.shift()); })); }
catch (e){ console.error(e); failed = true; }
await browser.close();
console.log(failed ? 'NEW MAN SMOKE FAILED' : 'NEW MAN SMOKE PASSED'); process.exitCode = failed ? 1 : 0;

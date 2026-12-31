// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A REAL MOUSE ON THE BUILT GAME: Chrome in a window of its own on a virtual screen, the cursor really held, and the mouse pushed steadily one
// way, as when you go round a foe. Chrome now and then lets its own move of the hidden cursor through as if the hand had made it, which no made-up
// event does (src/engine/mouse-clean.js takes it out). Says how far the view ever went back against the hand, and how much of the hand was lost.
//   npm run build && node tools/shots/real-mouse.mjs        needs Linux with Xvfb and xdotool · GAME_DIST=<index.html> another build
//   (nothing is drawn, or a machine with no graphics card would show 4 frames a second: DRAW=1 draws it)
//   STEP=5 px a move · GAP=1 ms between them · MOVES=24000 · SCREEN=1920x1080 · DISPLAY_NO=77
import { chromium } from 'playwright';
import { spawn, execFileSync } from 'child_process';
import { createServer } from 'http';
import { readFileSync, existsSync, statSync } from 'fs';
import path from 'path';

const env = process.env, STEP = +env.STEP || 5, GAP = +env.GAP || 1, MOVES = +env.MOVES || 24000, [W, H] = (env.SCREEN || '1920x1080').split('x').map(Number), no = +env.DISPLAY_NO || 77, D = ':' + no;
const file = path.resolve(env.GAME_DIST || 'dist/index.html'), dir = path.dirname(file), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = createServer((q, r) => { const f = path.join(dir, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(dir) || !existsSync(f) || !statSync(f).isFile()){ r.statusCode = 404; return r.end(); } r.setHeader('content-type', TYPE[path.extname(f)] || 'application/octet-stream'); r.end(readFileSync(f)); }).listen(9000 + no, '127.0.0.1');
const screen = spawn('Xvfb', [D, '-screen', '0', W + 'x' + H + 'x24'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 1500));
const own = { env: { ...env, DISPLAY: D } }, mouse = (...a) => execFileSync('xdotool', a, own);
let browser;
try {
  browser = await chromium.launch({ headless: false, executablePath: env.PW_CHROMIUM || env.CHROMIUM || undefined, ...own, args: ['--window-size=' + W + ',' + H, '--window-position=0,0', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: null })).newPage(); page.on('pageerror', e => console.log('error: ' + e.message));
  await page.addInitScript(() => { for (const [k, v] of [['jpt_quality', 'low'], ['sw_fullscreen', '0'], ['sw_readcard', '1'], ['sw_sandbox_map', 'room'], ['sw_camp_jedi', '1'], ['sw_trained_jedi', '1']]) localStorage.setItem(k, v); });
  await page.goto('http://127.0.0.1:' + (9000 + no) + '/'); await page.waitForFunction(() => window.GAME && GAME.G && document.getElementById('boot').hidden, null, { timeout: 90000, polling: 250 });
  await page.evaluate((draw) => { const { G, gfx } = GAME; document.getElementById('overlay').style.display = 'none'; document.body.classList.remove('in-menu'); G.hero = 'jedi'; GAME.setHero('jedi'); GAME.startSandbox(); G.mode = 'play'; G.paused = false; G.sandboxGod = true;
    if (!draw) gfx.composer.render = gfx.renderer.render = () => {};
    window.M = []; document.addEventListener('mousemove', e => { if (document.pointerLockElement) M.push([e.movementX, G.yaw]); });
    gfx.renderer.domElement.addEventListener('mousedown', () => { if (!document.pointerLockElement) gfx.renderer.domElement.requestPointerLock(); }); }, !!env.DRAW);
  mouse('mousemove', String(W >> 1), String(H * 0.6 | 0)); mouse('click', '1'); await page.waitForTimeout(2500);
  if (!await page.evaluate(() => !!document.pointerLockElement)) throw new Error('the cursor was not held');
  await page.evaluate(() => { GAME.G.paused = false; document.getElementById('overlay').style.display = 'none'; M.length = 0; window.y0 = GAME.G.yaw; });
  execFileSync('xdotool', ['-'], { ...own, input: `mousemove_relative -- ${STEP} 0 sleep ${GAP / 1000}\n`.repeat(MOVES) });
  await page.waitForTimeout(800);
  const r = await page.evaluate((way) => { let back = 0, n = 0, was = y0; const px = 0.0023 * GAME.G.mouseSens; for (const [, y] of M){ const d = (y - was) / px * way; if (d > 5){ n++; back = Math.max(back, d); } was = y; }
    return { back, n, went: -(GAME.G.yaw - y0) / px, events: M.length, deg: px * 180 / Math.PI, report: GAME.viewReport() }; }, Math.sign(STEP));
  console.log(`${r.events} movements, the hand ${STEP * MOVES} px one way\nthe view went back against it ${r.n} times, at most ${(r.back * r.deg).toFixed(0)} degrees · turned ${(r.went / (STEP * MOVES) * 100).toFixed(2)}% of what the hand did`);
  console.log(r.report || 'nothing noted'); if (r.n) process.exitCode = 1;
} finally { if (browser) await browser.close(); screen.kill(); srv.close(); }

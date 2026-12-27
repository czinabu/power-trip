// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DRAW LESS — loaded ahead of a smoke suite by tools/smoke/run.mjs (node --import). With no graphics card the drawing is most
// of a suite's time: a frame takes a third of a second, and the game, which caps its step, crawls. So the play view is drawn
// only for about a tenth of the time, however slow the machine is: after a frame that took 300 ms, the next is drawn 2.7 s
// later. Every frame is still PLAYED, and what the game draws is still drawn often enough for a broken shader or a missing
// picture to show up as an error. (Reading one pixel back waits for the frame to be finished: the drawing goes on in another
// process, so without it a frame looks free, and unfinished ones pile up by the gigabyte.) While a screenshot is taken everything is drawn as usual, and a suite that turns the
// drawing off itself still does. One that reads the picture itself sets window.__drawAll = 1 while it does.
import { chromium } from 'playwright';

const SHARE = +(process.env.DRAW_SHARE || 0.1);
function less(share){
  const now = performance.now.bind(performance); let game;   // (kept from the start: a stepped page swaps the clock)
  window.__drawAll = 0;
  const wrap = () => {
    const c = game && game.gfx && game.gfx.composer; if (!c) return;
    const draw = c.render, gl = GAME.gfx.renderer.getContext(), px = new Uint8Array(4); let next = 0;
    c.render = function(...a){
      const t = now(); if (t < next && !window.__drawAll) return;
      try { draw.apply(this, a); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } finally { const e = now(); next = e + (e - t) * (1 / share - 1); }
    };
  };
  Object.defineProperty(window, 'GAME', { configurable: true, enumerable: true, get: () => game, set(v){ game = v; queueMicrotask(wrap); } });   // (a microtask: the rest of main.js has run by then)
}
async function ready(page){
  const shoot = page.screenshot.bind(page), all = (n) => page.evaluate((n) => new Promise(ok => { window.__drawAll = Math.max(0, (window.__drawAll || 0) + n); n > 0 ? requestAnimationFrame(() => requestAnimationFrame(ok)) : ok(); }), n).catch(() => {});
  page.screenshot = async (...a) => { await Promise.race([all(1), new Promise(ok => setTimeout(ok, 5000))]); try { return await shoot(...a); } finally { await all(-1); } };   // (a stepped page has no frames of its own)
  return page;
}
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const browser = await launch(...a), context = browser.newContext.bind(browser);
  browser.newContext = async (...o) => {
    const c = await context(...o), open = c.newPage.bind(c); await c.addInitScript(less, SHARE);
    c.newPage = async () => ready(await open()); return c;
  };
  // (as Playwright's own: a page that takes its context with it when it closes)
  browser.newPage = async (...o) => { const c = await browser.newContext(...o), page = await c.newPage(), close = page.close.bind(page); page.close = async (...x) => { await close(...x); await c.close(); }; return page; };
  return browser;
};

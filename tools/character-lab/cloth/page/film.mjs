// A film of the live page, one picture after the other: CHROMIUM=... node film.mjs <address> <out folder> '[{"move":"stand","frames":60},{"move":"run","frames":120}]' [wide] [high] [turn per picture] [first turn] [every so many 60ths]
import { chromium } from 'playwright'; import { mkdirSync, writeFileSync } from 'node:fs';
const [,, at, out, list, wide = 720, high = 800, spin = .004, yaw0 = -.5, every = 2] = process.argv; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: +wide, height: +high } }); page.on('pageerror', e => console.log('uncaught:', String(e.stack || e).slice(0, 400)));
await page.goto(at); await page.waitForFunction(() => window.__page?.done, null, { timeout: 60000 }); await page.evaluate(() => { window.__page.auto = false; }); let n = 0, yaw = +yaw0;
for (const q of JSON.parse(list)) for (let i = 0; i < q.frames; i += +every){
  const pic = await page.evaluate(async ([m, every, yaw, q]) => { const p = window.__page; if (m) p.press(m); for (let k = 0; k < every; k++){ while (!p.done) await new Promise(r => setTimeout(r, 0)); p.take(); if (k < every - 1){ p.step(1 / 60); p.ask(1 / 60); } } Object.assign(p.eye, { yaw, up: q.up ?? .06, far: q.far ?? 6.8, high: q.high ?? 1.3, side: 0 }); Object.assign(p.to, p.eye); const s = p.shot(.92); p.step(1 / 60); p.ask(1 / 60); return s; }, [i ? null : q.move, +every, yaw, q]);
  writeFileSync(`${out}/${String(n++).padStart(4, '0')}.jpg`, Buffer.from(pic.split(',')[1], 'base64')); yaw += +spin * +every;
}
console.log(n, 'pictures'); await browser.close();

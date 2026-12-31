// Pictures and films of her live page, frame by frame (a rented machine draws too slowly to watch it): CHROMIUM=... node shots.mjs <address> <out folder> <lists.json#name> [wide] [high] [film pictures from, how many]
// The list: [{ name, move, hair, wind, slow, frames, yaw, up, far, high, side, film }]. A picture is taken `frames` 60ths of a second after the last one. With `film` that stretch is taken as a film instead, 30 pictures a second, all numbered on (yaw, up, far, high, side may go from one number to another: [from, to]; `lead`: so many 60ths are played first, unseen);
// a long film is made a part at a time: only the pictures of the part are drawn, the rest is played through. FIRST='...' is run on the page before anything else (the man's page has another floor).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const [,, at, out, list, wide = 900, high = 900, from = 0, many = 1e9] = process.argv, { chromium } = createRequire(import.meta.url)('playwright'), [file, which] = list.split('#'), lists = JSON.parse(readFileSync(file)), shots = which ? lists[which] : lists; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: +wide, height: +high } });
page.on('pageerror', e => console.log('uncaught:', String(e.stack || e).slice(0, 600))); await page.goto(at); await page.waitForFunction(() => window.__page?.done || document.getElementById('say')?.textContent, null, { timeout: 60000 }); const trouble = await page.evaluate(() => document.getElementById('say').textContent); if (trouble){ console.log('it says:', trouble); process.exit(1); }
await page.evaluate(() => {
  const p = window.__page; let asked = true; const ready = async () => { while (asked && !p.done) await new Promise(r => setTimeout(r, 0)); if (asked) p.take(); asked = false; }; p.auto = false;          // (her body is always a step ahead of the cloth asked for: a picture is taken once that cloth is there)
  const from = eye => { Object.assign(p.eye, { yaw: 0, up: .05, far: 6.9, high: 1.22, side: 0 }, eye); Object.assign(p.to, p.eye); };          // (she looks at whoever stands before her, so that is said first)
  window.__on = async (n, dt, eye) => { from(eye); for (let i = 0; i < n; i++){ await ready(); p.step(dt); p.ask(dt); asked = true; } }; window.__pic = async (eye, q) => { await ready(); from(eye); return p.shot(q); };
});
if (process.env.FIRST) await page.evaluate(process.env.FIRST);
const save = (name, u) => writeFileSync(`${out}/${name}`, Buffer.from(u.split(',')[1], 'base64')), VIEW = ['yaw', 'up', 'far', 'high', 'side'], look = (q, t) => Object.fromEntries(VIEW.filter(v => q[v] !== undefined).map(v => [v, Array.isArray(q[v]) ? q[v][0] + (q[v][1] - q[v][0]) * t : q[v]])); let last = '', n = 0;
for (const q of shots){
  await page.evaluate(async ([hair, move, wind]) => { const p = window.__page; if (hair && p.hairdo) await p.hairdo(hair); if (move) p.press(move); if (wind !== null) p.wind = wind; }, [q.hair, q.move !== last ? q.move : null, q.wind ?? null]); last = q.move || last; const dt = (q.slow || 1) / 60;
  if (!q.film){ await page.evaluate(([k, dt, e]) => window.__on(k, dt, e), [q.frames ?? 1, dt, look(q, 0)]); save(q.name + '.jpg', await page.evaluate(([e]) => window.__pic(e, .93), [look(q, 0)])); console.log(q.name); continue; }
  if (q.lead) await page.evaluate(([k, e]) => window.__on(k, 1 / 60, e), [q.lead, look(q, 0)]); const pics = Math.round(q.frames / 2); for (let i = 0; i < pics && n < +from + +many; i++, n++){ const e = look(q, i / Math.max(1, pics - 1)); await page.evaluate(([k, dt, e]) => window.__on(k, dt, e), [2, dt, e]); if (n >= +from) save(String(n).padStart(4, '0') + '.jpg', await page.evaluate(([e]) => window.__pic(e, .93), [e])); }
  if (n >= +from + +many) break;
}
if (n) console.log(n, 'pictures of film'); await browser.close();

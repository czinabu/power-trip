// Opens the lab's stage (stage.js) in the game's line-up page: open(address of the dev server (vite.config.mjs), him.json, options for __stage.build)
import { createRequire } from 'node:module'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), here = path.dirname(new URL(import.meta.url).pathname);
export async function open(url, file, opts = {}, view = { width: 640, height: 640 }){
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-component-update'] }), p = await b.newPage({ viewport: view }); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => /error/i.test(m.type()) && console.log('page:', m.text().slice(0, 300)));
  await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, r => r.abort());      // (nothing from outside: a font that never comes held a page up for two minutes)
  for (let go = 0; ; go++) try { await p.goto(`${url}/tools/shots/lineup/?row=heroes&only=jedi`, { timeout: 25000, waitUntil: 'commit' }); await p.waitForFunction(() => window.__ready, null, { timeout: 25000 }); break; } catch (e){ if (go > 2) throw e; console.log('the page did not open, again'); }
  await p.addScriptTag({ type: 'module', url: `${url}/@fs${here}/stage.js?v=${Date.now()}` }); await p.waitForFunction(() => window.__stageReady, null, { timeout: 60000 });
  await p.route('**/him.json', r => r.fulfill({ path: file, contentType: 'application/json' })); console.log(JSON.stringify(await p.evaluate(async o => __stage.build(await (await fetch('/him.json')).json(), o), opts))); return { b, p };
}

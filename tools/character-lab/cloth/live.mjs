// What the whole chain costs in a browser, his joints to the points that are drawn: node live.mjs <folder from live.py> [small steps] [rounds]. Needs clang with wasm32 and CHROMIUM (or Playwright's own).
import { execFileSync } from 'node:child_process'; import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const dir = process.argv[2], steps = +(process.argv[3] || 0), rounds = +(process.argv[4] || 3), here = dirname(fileURLToPath(import.meta.url));
export function build(out){ execFileSync('clang', ['--target=wasm32', '-O3', '-ffast-math', '-msimd128', '-mbulk-memory', '-nostdlib', '-Wl,--no-entry', ...['off', 'begin', 'frame', 'draw', 'shift', '__heap_base'].map(n => '-Wl,--export=' + n), '-Wl,--import-memory', '-Wl,-z,stack-size=131072', '-w', '-o', out, join(here, 'live.c')]); }
if (process.argv[1] === fileURLToPath(import.meta.url)){
  const { chromium } = createRequire(import.meta.url)('playwright'); build(join(dir, 'live.wasm'));
  const srv = createServer((q, r) => { try { const n = q.url.slice(1) || 'index.html'; r.setHeader('content-type', n.endsWith('.js') ? 'text/javascript' : n.endsWith('.wasm') ? 'application/wasm' : 'text/html'); r.end(n === 'index.html' ? '<!doctype html>' : readFileSync(join(n === 'runtime.js' ? here : dir, n))); } catch { r.statusCode = 404; r.end(); } }).listen(0), port = await new Promise(k => srv.on('listening', () => k(srv.address().port)));
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), p = await b.newPage(); p.on('pageerror', e => console.log('error', e.message)); await p.goto(`http://localhost:${port}/`);
  console.log(await p.evaluate(async ([steps, rounds]) => {
    const { wear } = await import('/runtime.js'), get = async n => (await fetch(n)).arrayBuffer(), kit = await (await fetch('live.json')).json(), bin = await get('live.bin'), code = await get('live.wasm'), out = {};
    for (const name of Object.keys(kit.moves)){
      const L = await wear(kit, bin, code), m = L.move(name), nj = kit.nums.L.nj, a = [], d = []; let bad = 0;
      const S = L.move('idle'); for (let k = 0; k < 20; k++){ L.pose(S.turns.subarray(0, nj * 4), S.places.subarray(0, nj * 3)); L.frame(1 / 60, steps || undefined); }
      for (let go = 0; go < rounds; go++) for (let k = 0; k < Math.min(m.frames, 240); k++){ const x = m.places.slice(k * nj * 3, (k + 1) * nj * 3); for (let j = 0; j < nj; j++) for (let c = 0; c < 3; c++) x[j * 3 + c] += m.step[c] * go; L.pose(m.turns.subarray(k * nj * 4, (k + 1) * nj * 4), x); const t0 = performance.now(); L.frame(1 / 60, steps || undefined); const t1 = performance.now(); L.draw(); const t2 = performance.now(); a.push(t1 - t0); d.push(t2 - t1); }
      for (const q of L.places) if (!(Math.abs(q) < 100)) bad++; const at = (q, k) => +q.slice().sort((x, y) => x - y)[Math.floor(q.length * k)].toFixed(2); out[name] = { 'cloth ms': at(a, .5), 'slowest in twenty': at(a, .95), 'drawing ms': at(d, .5), bad };
    }
    return { points: kit.nums.C.n, steps: steps || kit.steps, ...out };
  }, [steps, rounds])); await b.close(); srv.close();
}

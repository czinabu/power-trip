// The solver in a browser: node cost.mjs <folder from cost.py> [times]. Needs clang with wasm32 and CHROMIUM (or Playwright's own).
import { execFileSync } from 'node:child_process'; import { createServer } from 'node:http'; import { readFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), dir = process.argv[2], times = +(process.argv[3] || 3), here = dirname(fileURLToPath(import.meta.url));
execFileSync('clang', ['--target=wasm32', '-O3', '-ffast-math', '-msimd128', '-mbulk-memory', '-nostdlib', '-Wl,--no-entry', '-Wl,--export=step', '-Wl,--import-memory', '-Wl,--initial-memory=16777216', '-Wl,--max-memory=1073741824', '-o', join(dir, 'solver.wasm'), join(here, 'solver.c')]);
const srv = createServer((q, r) => { try { const n = q.url.slice(1) || 'index.html'; r.setHeader('content-type', n.endsWith('.wasm') ? 'application/wasm' : 'text/html'); r.end(n === 'index.html' ? '<!doctype html>' : readFileSync(join(dir, n))); } catch { r.statusCode = 404; r.end(); } }).listen(0), port = await new Promise(k => srv.on('listening', () => k(srv.address().port)));
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {}), p = await b.newPage(); await p.goto(`http://localhost:${port}/`);
console.log(await p.evaluate(async times => {
  const t = await (await fetch('tape.json')).json(), bin = await (await fetch('tape.bin')).arrayBuffer(), code = await (await fetch('solver.wasm')).arrayBuffer(), size = Math.max(...t.frames.map(f => f.s[1])) * 4 + 64, pages = Math.ceil((bin.byteLength + size) / 65536) + 512, memory = new WebAssembly.Memory({ initial: pages, maximum: 16384 }), { instance } = await WebAssembly.instantiate(code, { env: { memory } });
  const base = 16777216, U = new Uint8Array(memory.buffer), F = new Float32Array(memory.buffer), I = new Int32Array(memory.buffer), at = 8388608, ms = []; let off = 0;
  for (let go = 0; go < times; go++){
    U.set(new Uint8Array(bin), base);
    t.frames.forEach((f, k) => {
      let w = at >> 2; const ptr = n => f[n] ?? t.still[n] ?? t.first[n];
      for (const [n, kind] of t.fields){ if (kind === 'p') I[w++] = base + ptr(n)[0]; else if (kind === 'i') I[w++] = n === 'nc' ? f.nc : n === 'ns' ? f.ns : t.counts[n]; else if (kind === 'f') F[w++] = f.num[n]; else for (const v of f.num[n]) F[w++] = v; }
      const t0 = performance.now(); instance.exports.step(at, 1 / 60, t.subs); const d = performance.now() - t0; if (go) ms.push(d);
      if (!go){ const x = (base + t.first.x[0]) >> 2, y = (base + f.after[0]) >> 2; let m = 0; for (let i = 0; i < f.after[1]; i++) m += Math.abs(F[x + i] - F[y + i]); if (k === 0 || k === t.frames.length - 1) off = Math.max(off, m / f.after[1]); }
    });
  }
  ms.sort((a, b) => a - b); return { points: t.counts.n, steps: t.subs, frames: t.frames.length, 'ms a frame, typical': +ms[ms.length >> 1].toFixed(2), 'slowest in twenty': +ms[Math.floor(ms.length * .95)].toFixed(2), 'off the lab by (mm, on average)': +(off * 1000).toFixed(2) };
}, times)); await b.close(); srv.close();

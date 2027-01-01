// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// node tools/newman/pack-cloth.mjs: builds the cloth program (live.c, solver.c) and puts it into cloth.bin, where the game takes it from. Needs clang with wasm-ld.
// How its records lie (`fields`) is left as it is: a field more or less in Cloth or Live and the clothes have to be packed anew in the lab (README.md).
import { execFileSync } from 'node:child_process'; import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
const here = import.meta.dirname, file = join(here, '../../src/player/model/newman/bin/cloth.bin'), dir = mkdtempSync(join(tmpdir(), 'cloth-')), wasm = join(dir, 'live.wasm');
execFileSync('clang', ['--target=wasm32', '-O3', '-ffast-math', '-msimd128', '-mbulk-memory', '-nostdlib', '-Wl,--no-entry', ...['off', 'begin', 'frame', 'draw', 'shift', 'shape', 'tuck', 'give', '__heap_base'].map(f => '-Wl,--export=' + f),
  '-Wl,--import-memory', '-Wl,-z,stack-size=131072', '-w', '-o', wasm, join(here, 'live.c')], { stdio: 'inherit' });
const code = readFileSync(wasm), was = gunzipSync(readFileSync(file)), n = was.readUInt32LE(4), head = JSON.parse(was.subarray(8, 8 + n)); rmSync(dir, { recursive: true });
let text = JSON.stringify({ ...head, code: { a: ['u1', 0, code.length] } }); while ((8 + Buffer.byteLength(text)) % 8) text += ' ';      // (the arrays begin on a multiple of eight)
const size = Buffer.alloc(4); size.writeUInt32LE(Buffer.byteLength(text)); writeFileSync(file, gzipSync(Buffer.concat([Buffer.from('NMAN'), size, Buffer.from(text), code]), { level: 9 })); console.log('cloth.bin:', code.length, 'bytes of program');

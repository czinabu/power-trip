// Films clips of a GLB from the lab: node film.mjs <file.glb> <out folder> <clip[:from-to]> <view,view> [--fps 30] [--w 480] [--h 640] [--speed m/s] [--sheet n] [--look night] [--orbit degrees a second] [--rise share of his height followed] [--loop 0.6 --secs 5 plays one stride of 0.6 s, from the start of the range, for 5 s] [--keep 1 leaves the frames, no film]
// A view is a turn round him in degrees, or front, back, left, right, q (front quarter), b (rear quarter), game (over the shoulder). Writes one strip or a video a clip.
import { chromium } from 'playwright';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { execFileSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A.splice(i, 2)[1]; };
const fps = +opt('fps', 30), w = +opt('w', 480), h = +opt('h', 640), sheet = +opt('sheet', 0), speed = opt('speed', ''), follow = opt('follow', '1') === '1', far = +opt('far', 0), at = opt('at', ''), up = opt('up', ''), slow = +opt('slow', 1), label = opt('label', ''), look = opt('look', 'day'), orbit = +opt('orbit', 0), rise = +opt('rise', 0), ratio = +opt('ratio', 1), keep = opt('keep', '') === '1', loop = +opt('loop', 0), secs = +opt('secs', 0);
const [file, out, what, views] = A, V = { front: 0, left: 90, back: 180, right: 270, q: 38, b: 142 };
const [clip, range] = what.split(':'); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 64, height: 64 } });
p.on('pageerror', e => console.log('page error', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.route('http://lab/**', r => { const u = new URL(r.request().url()).pathname; if (u === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><script type="importmap">{"imports":{"three":"http://lab/m/three/build/three.module.js","three/examples/":"http://lab/m/three/examples/"}}</script><canvas id="c"></canvas>' });
  if (u === '/glb') return r.fulfill({ body: readFileSync(file) }); const f = u.startsWith('/m/') ? path.join(root, 'node_modules', u.slice(3)) : path.join(here, u); r.fulfill({ contentType: 'text/javascript', body: readFileSync(f) }); });
await p.goto('http://lab/');
const N = views.split(',').length, dur = await p.evaluate(async ([w, h, clip, look, ratio]) => { const { stage } = await import('http://lab/stage.js'); window.S = await stage(document.getElementById('c'), await (await fetch('/glb')).arrayBuffer(), { size: [w, h], look, ratio }); return S.clips[clip].duration; }, [w, h, clip, look, ratio]);
const [t0, t1] = range ? range.split('-').map(Number) : [0, dur], n = sheet || Math.round((secs || t1 - t0) * fps * slow), dir = path.join(out, '_' + (label || clip) + '-' + views.replace(/,/g, '_')); mkdirSync(dir, { recursive: true });
const shots = views.split(',').map(v => v === 'game' ? { turn: 180, up: 9, far: 5, at: [0, 1.05, 0] } : { turn: V[v] ?? +v, up: 4, far: 4.7 }).map(s => ({ ...s, ...(far && { far }), ...(at && { at: at.split('/').map(Number) }), ...(up && { up: +up }) }));
for (let i = 0; i < n; i++){
  const on = (secs || t1 - t0) * i / n, t = t0 + (loop ? on % loop : on), pic = await p.evaluate(([clip, t, shots, w, h, follow, speed, N1, orbit, rise, t0, ratio, on]) => { S.play(clip, t); const P = new S.THREE.Vector3(); S.root.getWorldPosition(P); if (speed) S.floor.position.z = -((speed * (t0 + on)) % 1); if (follow) S.floor.position.x = 0;
    const o = document.createElement('canvas'); const tall = N1; o.width = (tall ? w : w * shots.length) * ratio; o.height = (tall ? h * shots.length : h) * ratio; const x = o.getContext('2d'); shots.forEach((s, k) => { const a = s.at || [0, 0.95, 0]; S.look({ ...s, turn: s.turn + orbit * on, at: follow ? [P.x + a[0], a[1] + rise * (P.y - 0.93), P.z + a[2]] : a }); S.draw(); x.drawImage(S.gl.domElement, (tall ? 0 : k * w) * ratio, (tall ? k * h : 0) * ratio, w * ratio, h * ratio); }); return o.toDataURL('image/jpeg', 0.95); }, [clip, t, shots, w, h, follow, +speed || 0, !!sheet, orbit, rise, t0, ratio, on]);
  writeFileSync(path.join(dir, String(i).padStart(4, '0') + '.jpg'), Buffer.from(pic.split(',')[1], 'base64'));
}
await b.close(); const name = path.join(out, (label || clip) + '-' + views.replace(/,/g, '_'));
if (sheet) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, '%04d.jpg'), '-vf', `tile=${n}x1`, '-frames:v', '1', '-q:v', '2', name + '.jpg']);
else if (!keep) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, '%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', name + '.mp4']);
console.log(name, n, 'frames', dur.toFixed(2) + ' s long');

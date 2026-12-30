// Frames for a film of both heroes: node film.mjs <address> <him.json> <out folder> <scenes.json> <scene name> [options for the stage, as JSON]
// Each hero is taken by himself with the camera straight before him, so both are seen from exactly the same side: <scene>/old/0000.jpg and <scene>/new/0000.jpg.
// scenes: { name: { clip, from, to, every, turn: [at the start, at the end], loops, eye, at, fov, w, h, who: ['old', 'new'] } }. One scene is played in one go, so the cloth never jumps; run several scenes side by side.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { open } from './open.mjs';
const [url, file, out, list, name, opts] = process.argv.slice(2), s = { who: ['old', 'new'], from: 0, every: 2, turn: [0, 0], loops: 1, w: 640, h: 720, fov: 28, eye: [0, 1.5, 7], at: [0, 1.32, 0], ...JSON.parse(readFileSync(list))[name] };
const { b, p } = await open(url, file, opts ? JSON.parse(opts) : {}); for (const w of s.who) mkdirSync(`${out}/${name}/${w}`, { recursive: true });
await p.evaluate(([c, f]) => { __stage.start(c, f); for (let i = 0; i < 40; i++) __stage.step(f); }, [s.clip, s.from]);
const all = (s.to - s.from) * s.loops; let n = 0, t0 = Date.now();
for (let k = 0; k < all; k++){
  const i = s.from + k % (s.to - s.from), q = { ...s, turn: s.turn[0] + (s.turn[1] - s.turn[0]) * k / all };
  if (k % s.every){ await p.evaluate(i => __stage.step(i), i); continue; }
  const two = await p.evaluate(([i, q]) => { __stage.step(i); return [['old', __stage.H], ['new', __stage.M]].filter(([w]) => q.who.includes(w)).map(([w, o]) => { __stage.show(w); return __stage.shoot({ ...q, eye: [q.eye[0] + o.x, q.eye[1], q.eye[2]], at: [q.at[0] + o.x, q.at[1], q.at[2]] }); }); }, [i, q]);
  two.forEach((u, w) => writeFileSync(`${out}/${name}/${s.who[w]}/${String(n).padStart(4, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64'))); n++;
}
console.log(name, n, 'frames', ((Date.now() - t0) / 1000).toFixed(0) + ' s'); await b.close();

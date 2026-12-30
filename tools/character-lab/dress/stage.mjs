// Pictures from the lab's stage: node stage.mjs <address of the dev server (vite.config.mjs)> <him.json> <out folder> <shots.json> [options for the stage, as JSON]
// shots: [{ clip, frame, name, turn, eye, at, fov, w, h, which }]. A clip is played from its start to the frame, cloth and all.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { open } from './open.mjs';
const [url, file, out, list, opts] = process.argv.slice(2), shots = JSON.parse(readFileSync(list)); mkdirSync(out, { recursive: true });
const { b, p } = await open(url, file, opts ? JSON.parse(opts) : {}); let on = null, at = 0;
for (const s of shots){
  if (on !== s.clip || s.frame < at){ await p.evaluate(([c, f]) => __stage.start(c, f), [s.clip, s.from ?? Math.max(0, s.frame - 60)]); on = s.clip; at = s.from ?? Math.max(0, s.frame - 60); }
  await p.evaluate(([a, z]) => { for (let i = a + 1; i <= z; i++) __stage.step(i); }, [at, s.frame]); at = s.frame;
  const u = await p.evaluate(q => { __stage.show(q.which); return __stage.shoot(q); }, { w: 900, h: 900, eye: [0, 1.5, 7], at: [0, 1.32, 0], fov: 28, ...s }); writeFileSync(`${out}/${s.name}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
}
await b.close();

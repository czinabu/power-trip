// What comes through what, both heroes: node through.mjs <address> <him.json> <every> <clip> ...
// The points that lie covered when he stands still, and how many of them stand more than 1 mm out of their cover in each move (middle of the frames, worst frame, furthest).
import { open } from './open.mjs';
const [url, file, every, ...clips] = process.argv.slice(2), { b, p } = await open(url, file);
console.log(await p.evaluate(([every, clips]) => {
  const S = __stage, mm = 1000 * 0.837896689736497 / 1.18, lines = []; S.start('hands idle', 0, 0.02); const C = S.covers(), t0 = performance.now(); lines.push('points: ' + JSON.stringify(C.map(o => o.map(c => c ? c.pts.length : -1))) + ' named ' + S.H.named.length + ' ' + S.M.named.length);
  for (const clip of clips){ const n = S.start(clip, 0, 0.02), got = C.map(o => o.map(() => [])); for (let k = 0; k < n; k += +every){ S.pose(k); C.forEach((o, h) => o.forEach((c, i) => c && got[h][i].push(S.out(c)))); }
    S.PAIRS.forEach((q, i) => { const say = h => { const c = C[h][i], g = got[h][i]; if (!c) return '-'; const s = g.map(x => x[0]).sort((a, b) => a - b); return `${(s[s.length >> 1] / c.pts.length * 100).toFixed(1)}% worst ${(s[s.length - 1] / c.pts.length * 100).toFixed(1)}% ${(Math.max(...g.map(x => x[1])) * mm).toFixed(0)} mm`; }; lines.push(`${clip} | ${q[2]} | today ${say(0)} | new ${say(1)}`); }); }
  return lines.join('\n') + '\n' + ((performance.now() - t0) / 1000).toFixed(1) + ' s'; }, [every, clips]));
await b.close();

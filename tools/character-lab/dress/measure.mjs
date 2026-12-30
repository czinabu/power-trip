// How badly skirt and tails run into the legs, both heroes, over a move: node measure.mjs <address> <him.json> <clip> <from> <to> <every> [options for the stage, as JSON] ...
// Prints, for today's hero and the new man, the share of the skirt's squares that a leg cuts through, the tails' cut by a leg or by the skirt, and how far the skirt is pushed up over its own top edge.
import { open } from './open.mjs';
const [url, file, clip, from, to, every, ...tries] = process.argv.slice(2), sets = tries.length ? tries.map(t => JSON.parse(t)) : [{}];
const { b, p } = await open(url, file, sets[0]);
for (const [i, o] of sets.entries()){
  if (i) await p.evaluate(async o => { __stage.build(__stage.him, o); }, o);
  const t0 = Date.now(), r = await p.evaluate(([clip, from, to, every]) => {
    const add = [[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]]; const low = [[0, 0, 0], [0, 0, 0]]; let frames = 0; const up = [0, 0], high = [0, 0]; __stage.start(clip, from); const S = __stage.M.cloth[0]; S.map = new Float32Array(S.n); const worst = [0, 0];
    for (let k = from + 1; k <= to; k++){ __stage.step(k); if ((k - from) % every || k < from + 20) continue; frames++; __stage.rise().forEach((x, h) => { up[h] = Math.max(up[h], x); high[h] += x > 3 ? 1 : 0; }); __stage.hang().forEach((q, h) => q.forEach((x, k) => { low[h][k] += x; })); __stage.torn().forEach((q, h) => { const s = q[0][0] / q[0][2]; add[h][0] += s; worst[h] = Math.max(worst[h], s); add[h][1] += s > .04 ? 1 : 0; add[h][2] += q.slice(1).reduce((a, x) => a + x[0] / x[2], 0) / 4; add[h][3] += q.slice(1).reduce((a, x) => a + x[1] / x[2], 0) / 4; }); }
    const map = Array.from({ length: S.Hn - 1 }, (_, r) => Array.from(S.map.subarray((r + 0) * S.W, (r + 1) * S.W - 1)).map(x => { const y = x / frames; return y > .3 ? '#' : y > .1 ? '+' : y > 0 ? '.' : ' '; }).join('')); window.__map = map.join('\n');
    return add.map((a, h) => `skirt cut ${(a[0] / frames * 100).toFixed(1)}% (worst ${(worst[h] * 100).toFixed(0)}%, over 4% in ${(a[1] / frames * 100).toFixed(0)}% of frames) tails by leg ${(a[2] / frames * 100).toFixed(1)}% by skirt ${(a[3] / frames * 100).toFixed(1)}%; hangs down front ${(low[h][0] / frames * 100).toFixed(0)} side ${(low[h][1] / frames * 100).toFixed(0)} back ${(low[h][2] / frames * 100).toFixed(0)}% of its length; stands over its top edge by ${up[h].toFixed(1)} cm at most, over 3 cm in ${(high[h] / frames * 100).toFixed(0)}% of frames`);
  }, [clip, +from, +to, +every]);
  if (process.env.MAP) console.log((await p.evaluate(() => __map)).split('\n').map(l => '      |' + l + '|').join('\n'));
  console.log(clip, JSON.stringify(o), '\n  today ', r[0], '\n  new   ', r[1], ((Date.now() - t0) / 1000).toFixed(1) + ' s');
}
await b.close();

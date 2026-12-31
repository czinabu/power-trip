// Her face held in eight moods and mouth shapes
const D = window.__her, u = 1 / 0.71, o = {}; __head.say(null); __head.rest(null); delete __head.master().acting;
const c = (t, tall, y, w, h, d = 6) => __head.shoot({ eye: [0, y * u + .1, d], at: [0, y * u, 0], fov: 2 * Math.atan(tall * u / 2 / d) * 180 / Math.PI, w, h, turns: [t], q: .95 });
__head.clear(); await __head.load(D, { hair: 'tied', colors: { skin: 0xe0ac86, hair: 0x3a2414, eyes: 0x5a3316 } }); __head.move(0, 'stand', 0); let i = 0;
for (const f of [{ feel: 'calm' }, { feel: 'warm' }, { feel: { smile: 1.05, wide: .6, low: .9, brow: .25, jaw: .55 }, mouth: [.75, .6, 0, 0, 0] }, { feel: 'calm', mouth: [.75, 0, .9, 0, 0] }, { feel: 'angry' }, { feel: 'sad' }, { feel: 'afraid', mouth: [.3, .1, 0, 0, 0] }, { feel: 'calm', shut: 1 }]){ __head.face(0, f); o['f' + i++] = c(-.32, .31, 1.625, 720, 760); }
return o;

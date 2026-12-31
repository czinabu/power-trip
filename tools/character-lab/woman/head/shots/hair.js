// Her three hairstyles from five sides
const D = window.__her, u = 1 / 0.71, o = {}; __head.say(null); __head.rest(null); delete __head.master().acting;
const c = (t, tall, y, w, h, d = 6) => __head.shoot({ eye: [0, y * u + .15, d], at: [0, y * u, 0], fov: 2 * Math.atan(tall * u / 2 / d) * 180 / Math.PI, w, h, turns: [t], q: .95 });
const sand = { skin: 0xe0ac86, hair: 0x3a2414, eyes: 0x5a3316 };
for (const hair of ['tied', 'bob', 'curls']){ __head.clear(); await __head.load(D, { hair, colors: sand }); __head.move(0, 'stand', 0); __head.face(0, { feel: { smile: .16, low: .15 } }); let i = 0; for (const t of [0, -.65, -1.57, -2.45, 3.14159]) o[`${hair}${i++}`] = c(t, .47, 1.60, 720, 810); }
return o;

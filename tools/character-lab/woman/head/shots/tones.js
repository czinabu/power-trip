// Eight of the game's own skin tones, each with a colour of hair
const D = window.__her, u = 1 / 0.71, o = {}; __head.say(null); __head.rest(null); delete __head.master().acting;
const c = (t, tall, y, w, h, d = 6) => __head.shoot({ eye: [0, y * u + .15, d], at: [0, y * u, 0], fov: 2 * Math.atan(tall * u / 2 / d) * 180 / Math.PI, w, h, turns: [t], q: .95 });
const L = [['Pale', 0xf1c9a5, 'bob', 0xb89656, 0x4a6a4a], ['Sand', 0xe0ac86, 'tied', 0x6a2c16, 0x3f6a86], ['Olive', 0xc58c64, 'bob', 0x3a2414, 0x5a3316], ['Bronze', 0x8a5536, 'curls', 0x140e0a, 0x4a2a14], ['Umber', 0x5c3826, 'tied', 0x140e0a, 0x5a3316], ['Ebony', 0x3f261a, 'curls', 0x140e0a, 0x3a2010], ['Mirialan', 0x8aa66a, 'tied', 0x140e0a, 0x4a6a9a], ['Pantoran', 0x6f9fc8, 'bob', 0xd8d4cc, 0xc8922a]];
let i = 0; for (const [n, skin, hair, hc, eyes] of L){ __head.clear(); await __head.load(D, { hair, colors: { skin, hair: hc, eyes } }); __head.move(0, 'stand', 0); __head.face(0, { feel: { smile: .12, low: .12 }, look: { x: [.08, -.08][i % 2], y: 0 } }); o['t' + i] = c([-.42, .42][i % 2], .45, 1.605, 720, 760); i++; }
return o;

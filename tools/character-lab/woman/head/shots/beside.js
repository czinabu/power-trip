// Her beside the new man of the game, whole and close
const D = window.__her, u = 1 / 0.71, o = {}; __head.say(null); __head.rest(null); delete __head.master().acting; __head.clear();
await __head.load(D, { hair: 'tied', colors: { skin: 0xe0ac86, hair: 0x3a2414, eyes: 0x5a3316 } }, { x: -.62, turn: .22 }); __head.move(0, 'stand', 0); __head.face(0, { feel: { smile: .16, low: .15 } });
__head.hero({ jedi: { parts: { hair: 'short' }, palette: { skin: 0xe0ac86, hair: 0x3a2414 } } }, { x: .72, turn: -.22 }); o.man = !!__head.figs[1].T.man; o.settled = await __head.settle(1, 1.6);
o['b0'] = __head.shoot({ eye: [.03 * u, .95 * u + .5, 9], at: [.03 * u, .93 * u, 0], fov: 2 * Math.atan(2.05 * u / 2 / 9) * 180 / Math.PI, w: 1080, h: 1080, q: .95 });
__head.figs[0].group.position.x = -.36; __head.figs[1].group.position.x = .40; for (const f of __head.figs) f.group.updateMatrixWorld(true); await __head.settle(1, 1, false);
o['b1'] = __head.shoot({ eye: [.02 * u, 1.62 * u + .3, 9], at: [.02 * u, 1.60 * u, 0], fov: 2 * Math.atan(.62 * u / 2 / 9) * 180 / Math.PI, w: 1290, h: 1080, q: .95 });
return o;

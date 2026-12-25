// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LOADING SCREEN'S FIGURES (index.html #boot, styles/boot.css), drawn from the game's own models: each hero's head and
// shoulders, its colours and which way every surface faces. tools/shots/boot-art.py then lights them by the loading blade.
//   npx vite --port 5181 &   node tools/shots/boot-art.mjs 5181 [out folder]      then python3 tools/shots/boot-art.py boot-art
import { launchSimBrowser } from '../sim-browser.mjs';
import { mkdirSync, writeFileSync } from 'fs';
const [port, out = 'boot-art'] = process.argv.slice(2);
const b = await launchSimBrowser(), p = await b.newPage({ viewport: { width: 640, height: 360 } });
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/`);
await p.waitForFunction(() => window.GAME && document.getElementById('boot').hidden, null, { timeout: 240000, polling: 500 });
mkdirSync(out, { recursive: true });
for (const hero of ['jedi', 'mando', 'trooper']){
  const shots = await p.evaluate(async (hero) => {
    GAME.gfx.renderer.setAnimationLoop(null); window.requestAnimationFrame = () => 0;
    const THREE = await import('/node_modules/.vite/deps/three.js');
    const { photograph } = await import('/src/ui/showcase.js'), { lookOf } = await import('/src/player/mesh.js');
    const WEAR = { jedi: { hood: 'up', outerRobe: 'on', skin: 'tan' }, mando: { cape: 'full', armor: 'beskar' }, trooper: {} };
    const VIEW = { on: 'head', off: [0, -0.02, 0], turn: 0, high: -0.06, tall: 0.96 };
    const look = lookOf({ [hero]: WEAR[hero] }), res = {};
    // the figure in its own colours on black and on white (the difference is its outline), then the way each surface faces
    const flat = (L) => { L.stage.overrideMaterial = null; L.hemi.intensity = 2; L.key.intensity = 3; L.key.position.set(0, 0.5, 6); L.spot.intensity = L.rimL.intensity = L.rimR.intensity = 0; };
    const faces = (L) => { L.stage.overrideMaterial = new THREE.MeshNormalMaterial(); L.stage.traverse(o => { if (o.isMesh && [].concat(o.material).some(m => m.side === THREE.BackSide || m.transparent)) o.visible = false; }); };
    for (const [k, light, col] of [['black', flat, 0x000000], ['white', flat, 0xffffff], ['faces', faces, 0x000000]]){
      const [c] = photograph({ hero, look, size: 1400, views: [VIEW], light: (L) => { L.stage.background = L.key.color.clone().setHex(col); light(L); } });
      res[k] = c.toDataURL('image/png');
    }
    return res;
  }, hero);
  for (const [k, url] of Object.entries(shots)) writeFileSync(`${out}/${hero}-${k}.png`, Buffer.from(url.split(',')[1], 'base64'));
  console.log(hero);
}
await b.close();

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// TROOPER SHEET (testing only): the playable trooper in any locker look, posed and framed from the outside. Loads the
// game once, then window.sheet({ look, turn, view, pose }) redraws, so a whole set of looks costs one page load.
//   look: a trooper look (appearance.js), e.g. { parts: { helmet: 'phase2' } } · turn: radians · view: full|upper|head|legs
//   pose: stand (default) | aim | crouch | stride. tools/shots/trooper-sheet.mjs lays the shots out on one sheet.
import * as THREE from 'three';
{ const html = await (await fetch('/index.html')).text(), doc = new DOMParser().parseFromString(html, 'text/html');
  for (const n of [...doc.body.children]) if (n.tagName !== 'SCRIPT'){ n.style && (n.style.visibility = 'hidden'); document.body.appendChild(document.importNode(n, true)); }
  for (const l of doc.querySelectorAll('link[rel=stylesheet], style')) document.head.appendChild(document.importNode(l, true)); }
window.requestAnimationFrame = () => 0;   // (the game's loop never runs: this page draws its own scene)
await import('../../../src/main.js');
const { renderer, camera, composer, renderPass, aoPass, hemi, sun, rim } = await import('../../../src/engine/renderer.js');
const { buildHeroModel } = await import('../../../src/player/model/index.js');
const { settleCloth } = await import('../../../src/player/model/cloth.js');
const scene = new THREE.Scene();
for (const l of [hemi, sun, rim]) if (l){ scene.add(l); if (l.target) scene.add(l.target); }
renderPass.scene = scene; if (aoPass) aoPass.scene = scene;
scene.background = new THREE.Color(0x4a5260);
const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0x59606c, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const POSES = {
  stand(R){ for (const A of [R.armL, R.armR]){ A.sh.rotation.z += 0.16 * A.side; A.el.rotation.x = -0.12; } },
  aim(R){ R.armR.sh.rotation.x = -1.35; R.armR.el.rotation.x = -0.3; R.armL.sh.rotation.x = -1.1; R.armL.sh.rotation.y = 0.5; R.armL.el.rotation.x = -0.9; R.chest.rotation.y = 0.25; },
  crouch(R){ for (const L of [R.legL, R.legR]){ L.hip.rotation.x = -1.2; L.knee.rotation.x = 1.6; L.ank.rotation.x = -0.4; } R.hips.position.y -= 0.42; R.torso.rotation.x = 0.35; this.aim(R); },
  stride(R){ R.legL.hip.rotation.x = -0.8; R.legL.knee.rotation.x = 0.5; R.legR.hip.rotation.x = 0.5; R.legR.knee.rotation.x = 0.9; R.armL.sh.rotation.x = 0.7; R.armL.el.rotation.x = -1; R.armR.sh.rotation.x = -0.8; R.armR.el.rotation.x = -1.2; },
};
const VIEWS = { full: [1.42, 3.15], upper: [2.2, 1.5], head: [2.62, 0.8], legs: [0.6, 1.4] };   // [look-at height, metres shown]
let held = null, key = '';
window.sheet = ({ look = {}, turn = 0, view = 'full', pose = 'stand' } = {}) => {
  const id = JSON.stringify([look, pose]);
  if (id !== key){
    if (held) scene.remove(held);
    key = id;
    const T = { cloth: [] }, vis = buildHeroModel(T, { trooper: look });
    held = new THREE.Group(); held.add(vis);
    for (const m of [...(T.mandoParts || []), ...(T.headBare || [])]) m.visible = false;
    for (const m of T.trooperParts) m.visible = true;
    if (T.rig.skirt) T.rig.skirt.visible = false;
    for (const k of ['saberHand', 'darksaberMesh']) if (T[k]) T[k].visible = false;
    if (T.pistols) T.pistols.L.visible = T.pistols.R.visible = false;
    vis.traverse(o => { if (o.userData && o.userData.weapon || o.isLight) o.visible = false; });
    POSES[pose](T.rig);
    scene.add(held); held.updateMatrixWorld(true);
    settleCloth(T, 1.5);
  }
  held.rotation.y = turn; held.updateMatrixWorld(true);
  const [y, h] = VIEWS[view];
  camera.fov = 22; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  const d = h / 2 / Math.tan(THREE.MathUtils.degToRad(11));
  camera.position.set(0, y + d * 0.06, d); camera.lookAt(0, y, 0);
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  composer.render();
  return renderer.domElement.toDataURL('image/jpeg', 0.92);   // (in the same task as the draw, while its pixels are still there)
};
window.lights = () => { const o = []; scene.traverse(l => { if (l.isLight) o.push([l.type, l.intensity, l.visible, l.position.toArray()]); }); return o; };
window.__ready = true;

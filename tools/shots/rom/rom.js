// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// RANGE OF MOTION (testing only): one hero, built by the game's own model code, held in a pose that bends the body
// hard (a wrist turned over, an elbow folded shut, an arm raised overhead, an upper arm rolled, a knee drawn up), close
// on the joint. ?hero=jedi|mando|trooper&pose=<name>&turn=<radians> (&body=bare for the body alone).
// tools/shots/rom.mjs shoots every pose. The look of a skinned joint is what this is for: compare with
// ?body=old, or before and after a change to tools/blender/deform.py.
import * as THREE from 'three';
{ const html = await (await fetch('/index.html')).text(), doc = new DOMParser().parseFromString(html, 'text/html');
  for (const n of [...doc.body.children]) if (n.tagName !== 'SCRIPT'){ n.style && (n.style.visibility = 'hidden'); document.body.appendChild(document.importNode(n, true)); }
  for (const l of doc.querySelectorAll('link[rel=stylesheet], style')) document.head.appendChild(document.importNode(l, true)); }
window.requestAnimationFrame = () => 0;
await import('../../../src/main.js');
const { renderer, camera, composer, renderPass, aoPass, hemi, sun, rim } = await import('../../../src/engine/renderer.js');
const scene = new THREE.Scene();
for (const l of [hemi, sun, rim]) if (l){ scene.add(l); if (l.target) scene.add(l.target); }
renderPass.scene = scene; if (aoPass) aoPass.scene = scene;
scene.background = new THREE.Color(0x2a2f38);
const { buildHeroModel } = await import('../../../src/player/model/index.js');
const q = new URLSearchParams(location.search), which = q.get('hero') || 'mando';
const target = { cloth: [] }, vis = buildHeroModel(target, {});
const show = (list, on) => { for (const m of list || []) m.visible = on; };
show(target.mandoParts, which === 'mando'); show(target.trooperParts, which === 'trooper'); show(target.headBare, which === 'jedi');
if (target.rig.skirt) target.rig.skirt.visible = which === 'jedi';
for (const k of ['saberHand', 'darksaberMesh']) if (target[k]) target[k].visible = false;
if (target.pistols) target.pistols.L.visible = target.pistols.R.visible = false;
vis.traverse(o => { if (o.userData && o.userData.weapon) o.visible = false; });
const g = new THREE.Group(); g.add(vis); scene.add(g);
const R = target.rig;
// the poses: [what to do to the rig, the joint to look at, how far back]
const both = f => { for (const A of [R.armL, R.armR]) f(A, A.side); };
const POSES = {
  rest: [() => {}, () => R.chest, 1.9],
  twist: [() => both((A, s) => { A.sh.rotation.set(-1.1, 0, -0.12 * s); A.el.rotation.x = -1.5; A.wr.rotation.y = 2.6 * s; }), () => R.armR.el, 1.2],
  elbow: [() => both((A, s) => { A.sh.rotation.set(-0.5, 0, -0.3 * s); A.el.rotation.x = -2.5; }), () => R.armR.el, 1.2],
  raise: [() => both((A, s) => { A.sh.rotation.set(0, 0, -2.7 * s); A.el.rotation.x = -0.2; }), () => R.armR.sh, 1.3],
  roll: [() => both((A, s) => { A.sh.rotation.set(-1.3, 1.5 * s, 0); A.el.rotation.x = -1.3; }), () => R.armR.sh, 1.3],
  knee: [() => { R.legR.hip.rotation.x = -1.6; R.legR.knee.rotation.x = 2.3; R.legL.hip.rotation.x = 0.5; R.legL.knee.rotation.x = 0.6; }, () => R.legR.knee, 1.4],
};
const [pose, look, back] = POSES[q.get('pose') || 'rest'];
pose();
scene.traverse(o => { if (o.isMesh) o.castShadow = true; });
g.rotation.y = +(q.get('turn') || 0.6);
scene.updateMatrixWorld(true);
const at = look().getWorldPosition(new THREE.Vector3());
camera.fov = 35; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
camera.position.set(at.x, at.y + 0.2, at.z + back * 1.9); camera.lookAt(at);
renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
composer.render();
window.__ready = true;

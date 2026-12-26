// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// BODY LINEUP (testing only): the heroes, every foe type, the bosses, a squadmate and the civilians, built by the game's
// own model code and lit by its own renderer, standing in rows on a plain floor. ?row=heroes|foes|bosses|allies|civ
// &side=1 turns them side on. tools/shots/bodies.mjs shoots each row.
import * as THREE from 'three';
// the game's modules look up its page (HUD, menus) as they load: lay the game's own markup in first, out of sight
{ const html = await (await fetch('/index.html')).text(), doc = new DOMParser().parseFromString(html, 'text/html');
  for (const n of [...doc.body.children]) if (n.tagName !== 'SCRIPT'){ n.style && (n.style.visibility = 'hidden'); document.body.appendChild(document.importNode(n, true)); }
  for (const l of doc.querySelectorAll('link[rel=stylesheet], style')) document.head.appendChild(document.importNode(l, true)); }
// the whole game loads (its modules expect their load order: src/main.js), but its loop never runs: the page draws its
// own scene through the game's renderer and post passes, lit by the game's own lights
window.requestAnimationFrame = () => 0;
await import('../../../src/main.js');
const RND = await import('../../../src/engine/renderer.js');
const { renderer, camera, composer, renderPass, aoPass, hemi, sun, rim } = RND;
const scene = new THREE.Scene();
for (const l of [hemi, sun, rim]) if (l){ scene.add(l); if (l.target) scene.add(l.target); }
renderPass.scene = scene; if (aoPass) aoPass.scene = scene;
const { buildHeroModel, HERO_FRAME } = await import('../../../src/player/model/index.js');
const { settleCloth } = await import('../../../src/player/model/cloth.js');
// &frame=<json>: try other hero proportions (model/index.js HERO_FRAME), e.g. {"waist":0.8}
try { Object.assign(HERO_FRAME, JSON.parse(new URLSearchParams(location.search).get('frame') || '{}')); } catch(e){}
const { buildEnemyMesh } = await import('../../../src/enemies/mesh.js');
const { buildBoss } = await import('../../../src/boss/mesh.js');
const { buildCivilian, CIV_LOOKS } = await import('../../../src/enemies/civilian.js');
const { ENEMY_TYPES } = await import('../../../src/data/enemies.js');
const q = new URLSearchParams(location.search);
// &style=ink|forged|shard and &crease=<0..1> (0: smooth shading) for look experiments
{ const { STYLE_DEFS } = await import('../../../src/player/model/styles.js'); if (q.get('crease') != null) for (const d of Object.values(STYLE_DEFS)) d.crease = +q.get('crease'); if (q.get('outline') === '0') for (const d of Object.values(STYLE_DEFS)) d.outline = 0; }
const row = q.get('row') || 'heroes', side = q.get('side') === '1';
scene.background = new THREE.Color(0x2a2f38);
scene.fog = null;
const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.MeshStandardMaterial({ color: 0x3a3f48, roughness: 0.9 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

const items = [];
const put = (g, label) => { scene.add(g); items.push({ g, label }); };
const hero = (which, look = JSON.parse(q.get('look') || '{}')) => {   // &look=<json>: a partial look (model/appearance.js)
  const target = { cloth: [] }, vis = buildHeroModel(target, q.get('style') ? { style: q.get('style'), ...look } : look);
  const g = new THREE.Group(); g.add(vis); g.userData.target = target;
  const show = (list, on) => { for (const m of list || []) m.visible = on; };
  show(target.mandoParts, which === 'mando'); show(target.trooperParts, which === 'trooper'); show(target.headBare, which === 'jedi');
  if (target.rig.skirt) target.rig.skirt.visible = which === 'jedi';
  for (const k of ['saberHand', 'darksaberMesh']) if (target[k]) target[k].visible = false;
  if (target.pistols) { target.pistols.L.visible = target.pistols.R.visible = false; }
  vis.traverse(o => { if (o.userData && o.userData.weapon) o.visible = false; });
  // &relax=1: the arms let out from the rest pose to hang as they do in play, and the cloth settled over two seconds
  if (q.get('relax')){
    const R = target.rig;
    for (const A of [R.armL, R.armR]){ A.sh.rotation.z += 0.16 * A.side; A.el.rotation.x = -0.12; }
    scene.add(g); g.updateMatrixWorld(true);
    settleCloth(target, 2);
  }
  return g;
};

// &body=1: the new Blender body (model/hero-body.glb) standing beside the heroes, in the Ink style
if (row === 'heroes' && q.get('body')){
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { makeStyle } = await import('../../../src/player/model/styles.js');
  const url = (await import('../../../src/player/model/hero-body.glb?url')).default;
  const gl = await new GLTFLoader().loadAsync(url);
  let geo; gl.scene.traverse(o => { if (o.isMesh && !geo) geo = o.geometry; });
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', geo.attributes.position); g2.setIndex(geo.index); g2.computeVertexNormals();
  const vis = new THREE.Group(); makeStyle('ink').add(g2, q.get('body') === 'suit' ? 'suit' : 'skin', vis); vis.scale.set(-1.18, 1.18, 1.18);
  const g = new THREE.Group(); g.add(vis); put(g, 'new body');
}
if (row === 'heroes') for (const h of ['jedi', 'mando', 'trooper']) if (!q.get('only') || q.get('only') === h) put(hero(h), h);
if (row === 'foes') for (const [k, t] of Object.entries(ENEMY_TYPES)) { try { put(buildEnemyMesh(t, { seed: 3, wear: 0.1 }), k); } catch (e) { console.log('foe ' + k + ': ' + e.message); } }
if (row === 'bosses') for (const k of ['sith', 'mando']) { try { const b = buildBoss(k); put(b.group || b, k); } catch (e) { console.log('boss ' + k + ': ' + e.message); } }
if (row === 'allies'){
  put(buildEnemyMesh({ model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2a5aa8, scale: 1, ranged: true }, { variant: 0, wear: 0.05, seed: 7 }), 'clone');
  put(buildEnemyMesh({ model: 'clone', color: 0xe4e7ea, eye: 0x5ab8ff, cloth: 0x2a5aa8, scale: 1, ranged: true }, { variant: 4, wear: 0.05, seed: 7 }), 'clone (bare)');
  try { put(buildEnemyMesh({ model: 'mandalorian', color: 0x6a7a8a, eye: 0x9fe0ff, scale: 1, ranged: true }, { seed: 7, wear: 0.1 }), 'mandalorian'); } catch (e) { console.log('mandalorian: ' + e.message); }
}
if (row === 'civ') for (const kind of Object.keys(CIV_LOOKS)) { try { put(buildCivilian(kind, 1), kind); } catch (e) { console.log('civ ' + kind + ': ' + e.message); } }

const gap = row === 'bosses' ? 3.2 : row === 'heroes' ? 1.3 : 1.5;
items.forEach(({ g }, i) => { g.position.set((i - (items.length - 1) / 2) * gap, 0, 0); g.rotation.y = side ? Math.PI / 2 : +(q.get('turn') || 0); });
scene.traverse(o => { if (o.isMesh) o.castShadow = true; });
const half = !items.length ? 2 : (items.length - 1) / 2 * gap + 0.7;
const aspect = innerWidth / innerHeight;
camera.fov = 30; camera.aspect = aspect; camera.updateProjectionMatrix();
const H = row === 'bosses' ? 4.4 : 3.0, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
const dist = Math.max(half / (t * aspect), (H / 2) / t) * 1.05;
camera.position.set(0, H * 0.5, dist); camera.lookAt(0, H * 0.47, 0);
// &focus=upper: closer on the heads and shoulders (model detail shots)
if (q.get('focus') === 'upper'){ camera.position.set(0, 2.45, 2.1); camera.lookAt(0, 2.3, 0); }
// labels under each body
const labels = document.createElement('div'); labels.style.cssText = 'position:fixed;inset:0;pointer-events:none;font:600 13px system-ui;color:#cfd6e2;letter-spacing:.08em';
document.body.appendChild(labels);
renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
composer.render();
for (const { g, label } of items){
  const p = g.position.clone(); p.y = -0.15; p.project(camera);
  const d = document.createElement('div'); d.textContent = label.toUpperCase();
  d.style.cssText = `position:absolute;left:${(p.x * 0.5 + 0.5) * innerWidth}px;top:${(-p.y * 0.5 + 0.5) * innerHeight}px;transform:translateX(-50%)`;
  labels.appendChild(d);
}
// one page, many pictures (tools/shots/hero-sheet.mjs): the hero built again in another look, seen from anywhere
// face: { m: the mouth [open, wide, round, press, bite], E: an expression (data/feelings.js FACE names), hurt }
// pose: { 'armR.sh': [x, y, z], ... } turns joints first
const { express, blink } = await import('../../../src/player/model/life.js');
window.__shoot = ({ which, look, turn = 0, eye, at, fov = 30, face, pose }) => {
  if (look){ for (const { g } of items) scene.remove(g); items.length = 0; labels.replaceChildren(); put(hero(which, look), which); }
  for (const { g } of items){
    g.rotation.y = turn; const T = g.userData.target; if (!T) continue;
    if (face){
      const E = Object.fromEntries(['brow', 'tilt', 'knit', 'lid', 'low', 'smile', 'side', 'wide', 'press', 'jaw'].map(k => [k, 0]));
      T.acting = { idle: false, m: face.m || [0, 0, 0, 0, 0], E: { ...E, ...face.E }, w: 0, gaze: { x: 0, y: 0 } };
      for (let i = 0; i < 60; i++) express(T, 1 / 30, { hurt: face.hurt || 0 });
      blink(T, 1 / 1000);
    }
    for (const [n, r] of Object.entries(pose || {})){ const [a, b] = n.split('.'); (b ? T.rig[a][b] : T.rig[a]).rotation.set(...r); }
  }
  camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(...eye); camera.lookAt(...at); composer.render();
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
};
/* any units in a row, seen from anywhere (tools/shots/npc-sheet.mjs): units [{ t: an enemy type's id or a whole def, o:
   buildEnemyMesh's options, boss, civ }], built again when `fresh` */
window.__units = (units, { turn = 0, eye, at, fov = 30, gap = 1.2 }, fresh) => {
  if (fresh){
    for (const { g } of items) scene.remove(g); items.length = 0; labels.replaceChildren();
    for (const u of units) put(u.boss ? buildBoss(u.boss) : u.civ ? buildCivilian(u.civ, u.seed || 1) : u.hero ? hero(u.hero, u.look || {}) : buildEnemyMesh(typeof u.t === 'string' ? ENEMY_TYPES[u.t] : { scale: 1, ...u.t }, { seed: 3, ...(/officer|acolyte/.test(u.t.model || u.t) ? {} : { wear: 0.1 }), ...u.o }), '');
  }
  units.forEach((u, i) => { const f = items[i].g.userData; if (f.lids) f.lids.scale.y = u.shut ? 1 : 0.2; if (f.jaw) f.jaw.rotation.x = u.say || 0; });   // (shut: eyes closed · say: the jaw's turn)
  items.forEach(({ g }, i) => { g.position.set((i - (items.length - 1) / 2) * gap, 0, 0); g.rotation.y = turn; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); });
  camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(...eye); camera.lookAt(...at); composer.render();
  return renderer.domElement.toDataURL('image/jpeg', 0.92);
};
window.__items = items;   // (for a script that moves them)
window.__ready = true;

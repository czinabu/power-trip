// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// GEAR BENCH (testing only): the heroes' weapons, built by the game's own weapon code (model/weapons.js, hilt.js,
// gear.js) and lit by its own renderer, laid out side on. ?set=sidearms|longguns|sabers|hilts|packs, the long ladders'
// hilts2|packs2|rifles2|blasters2, blades (lit), or what the heroes find on the maps: finds (each kind, as it stands and
// once it's taken), beskar and brothers (every record's) with &map=<layout> for its ground. &gear=0 for the
// procedural shapes (before). &turn=<rad> turns each piece about its vertical axis; &zoom= scales the view, &high= tips it
// down, &only=a,b keeps the ones whose label has one of those in it.
import * as THREE from 'three';
{ const html = await (await fetch('/index.html')).text(), doc = new DOMParser().parseFromString(html, 'text/html');
  for (const n of [...doc.body.children]) if (n.tagName !== 'SCRIPT'){ n.style && (n.style.visibility = 'hidden'); document.body.appendChild(document.importNode(n, true)); }
  for (const l of doc.querySelectorAll('link[rel=stylesheet], style')) document.head.appendChild(document.importNode(l, true)); }
window.requestAnimationFrame = () => 0;
{ const st = document.createElement('style'); st.textContent = 'body > *:not(canvas):not(.gear-labels):not(:has(canvas)){display:none!important}'; document.head.appendChild(st); }
await import('../../../src/main.js');
const RND = await import('../../../src/engine/renderer.js');
const { renderer, camera, composer, renderPass, aoPass, hemi, sun, rim } = RND;
const scene = new THREE.Scene();
for (const l of [hemi, sun, rim]) if (l){ scene.add(l); if (l.target) scene.add(l.target); }
renderPass.scene = scene; if (aoPass) aoPass.scene = scene;
const { makeStyle } = await import('../../../src/player/model/styles.js');
const { WEAPON_MODELS } = await import('../../../src/player/model/weapons.js');
const q = new URLSearchParams(location.search);
const set = q.get('set') || 'sidearms', turn = +(q.get('turn') || 0), zoom = +(q.get('zoom') || 1);
scene.background = new THREE.Color(0x2a2f38); scene.fog = null;
const S = makeStyle('ink');

const items = [];
const put = (g, label) => { const p = new THREE.Group(); p.add(g); scene.add(p); items.push({ g: p, label }); };
const strip = g => g.traverse(o => { if (o.isPointLight) o.intensity = 0; });
// a gun lies side on, muzzle to the right: undo its mount's tilt so the barrel runs level
const gun = (id, opts, pick) => {
  const w = WEAPON_MODELS[id].build(S, opts); strip(w.group);
  if (pick) pick(w);
  w.group.rotation.y = -Math.PI / 2 + turn;
  return w.group;
};
if (set === 'sidearms') for (const look of ['blaster', 'duals', 'dc17']) put(gun('pistol', undefined, w => { for (const k in w.looks) w.looks[k].visible = k === look; }), look);
if (set === 'longguns'){
  for (const id of ['disruptor', 'carbine', 'repeater']) put(gun(id), id);
  for (const mod of ['burst', 'auto', 'marksman']) put(gun('dc15', {}, w => { for (const k in w.mods) w.mods[k].visible = k === mod; }), 'dc15 ' + mod);
}
// the long ladders' rifles (a stock or a finish each) and the forge's finishes on the Mando's guns
if (set === 'rifles2') for (const [stock, finish] of [['cheek', 'shark'], ['carved', 'scorched'], ['cheek', 'gate'], ['carved', 'scavenged']])
  put(gun('dc15', { stock, finish }, w => { for (const k in w.mods) w.mods[k].visible = k === 'burst'; }), `${stock} · ${finish}`);
if (set === 'blasters2') for (const f of ['bone', 'night', 'gilded', 'heirloom']) for (const id of ['blaster', 'duals', 'carbine'])
  put(gun(id === 'carbine' ? id : 'pistol', f, w => { if (w.looks) for (const k in w.looks) w.looks[k].visible = k === id; }), `${f} · ${id}`);
if (set === 'sabers'){
  const sab = WEAPON_MODELS.saber.build(S, {}); strip(sab.group); sab.blade.visible = sab.glow.visible = false; sab.group.rotation.set(0, turn, -Math.PI / 2); put(sab.group, 'saber');
  const dk = WEAPON_MODELS.darksaber.build(S); strip(dk.group); for (const b of dk.blades) b.visible = false; dk.group.rotation.set(0, turn, -Math.PI / 2); put(dk.group, 'darksaber');
}
// blades lit: the crystals that burn their own way (fx/blade-glow.js), a plain one beside them, and the crossguard's own two
if (set === 'blades') for (const [col, hilt] of [[0x35c8ff, {}], [0xff5b21, { body: 'frame', emitter: 'fang', pommel: 'talon' }], [0x8d4dff, { body: 'serpent', emitter: 'halo', pommel: 'codex' }], [0x58ffc4, { body: 'pilgrim', emitter: 'lotus', pommel: 'tassel' }], [0xff3a30, { body: 'ancient', emitter: 'crossguard', pommel: 'lantern' }]]){
  const sab = WEAPON_MODELS.saber.build(S, hilt); strip(sab.group); sab.glow.material.color.setHex(col);
  sab.group.rotation.set(0, turn, -Math.PI / 2); put(sab.group, '#' + col.toString(16));
}
// bounds of what shows (hidden modules, blades and glows left out)
const seen = g => { const b = new THREE.Box3(); g.updateMatrixWorld(true);
  g.traverse(o => { if (!o.isMesh || o.material?.side === THREE.BackSide) return; for (let p = o; p; p = p.parent) if (!p.visible) return; b.expandByObject(o); }); return b; };
if (set === 'hilts' || set === 'hilts2'){
  // every saber builder part, a saber per row of the parts list: body i, emitter i, pommel i (hilts2: the long ladders' parts)
  const { BODY_IDS, EMITTER_IDS, POMMEL_IDS } = set === 'hilts2'
    ? { BODY_IDS: ['frame', 'warden', 'pilgrim', 'serpent', 'ancient'], EMITTER_IDS: ['fang', 'swept', 'lotus', 'halo', 'crossguard'], POMMEL_IDS: ['tassel', 'lantern', 'coronet', 'codex', 'talon'] }
    : { BODY_IDS: ['apprentice', 'guardian', 'sentinel', 'duelist', 'temple', 'exile', 'grandmaster'],
      EMITTER_IDS: ['plain', 'shroud', 'crown', 'bell', 'vented', 'seeker', 'ascendant'], POMMEL_IDS: ['cap', 'ring', 'flanged', 'weighted', 'spike', 'holocron', 'starfall'] };
  BODY_IDS.forEach((body, i) => {
    const sab = WEAPON_MODELS.saber.build(S, { body, emitter: EMITTER_IDS[i], pommel: POMMEL_IDS[i] }); strip(sab.group);
    sab.blade.visible = sab.glow.visible = false; sab.group.rotation.set(0, turn, -Math.PI / 2);
    put(sab.group, `${body} · ${EMITTER_IDS[i]} · ${POMMEL_IDS[i]}`);
  });
}
if (set === 'packs' || set === 'packs2'){
  // the Mando's gadgets on him: each jetpack (the winged and heavy forge packs too) and both vambrace gadgets, seen from
  // behind over his left shoulder; only his upper half is framed
  const { buildHeroModel } = await import('../../../src/player/model/index.js');
  const { resolveLook } = await import('../../../src/player/model/appearance.js');
  for (const [jetpack, vambrace] of set === 'packs2' ? [['racer', 'grapple'], ['falcon', 'shield'], ['gate', 'darts'], ['cargo', 'grapple']]
    : [['standard', 'whistler'], ['boba', 'flame'], ['winged', 'whistler'], ['heavy', 'flame']]){
    const target = { cloth: [] }, look = resolveLook({ mando: { parts: { jetpack, vambrace } } });
    const vis = buildHeroModel(target, look);
    for (const m of target.mandoParts || []) m.visible = true;
    for (const m of [...(target.trooperParts || []), ...(target.headBare || [])]) m.visible = false;
    if (target.rig.skirt) target.rig.skirt.visible = false;
    vis.traverse(o => { if (o.userData && o.userData.weapon) o.visible = false; });
    strip(vis);
    const g = new THREE.Group(); g.add(vis); g.rotation.y = Math.PI + 0.6 + turn;
    vis.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
    put(g, `${jetpack} · ${vambrace}`);
  }
}
const FINDS_ = ['finds', 'beskar', 'brothers'].includes(set);
if (FINDS_){
  const { findProp } = await import('../../../src/world/find-props.js'), { BESKAR, BROTHERS } = await import('../../../src/data/finds.js'), { themeFor } = await import('../../../src/data/worlds.js');
  const theme = themeFor({ layout: q.get('map') || 'temple' }), show = (P, label, taken) => { P.anim(1.2); if (taken){ P.take(); P.anim(1.2); P.anim(1.2 + taken); } P.anim(1.25 + (taken || 0)); P.g.rotation.y = turn; put(P.g, label); };
  if (set === 'finds') for (const [hero, kind, page, record] of [['jedi', 'holocron', 'holo-refuge'], ['jedi', 'holocron', 'holo-exegol'], ['jedi', 'cave'], ['mando', 'holocron', '', BESKAR[0]], ['mando', 'cave'], ['trooper', 'holocron', '', BROTHERS[0]], ['trooper', 'cave']])
    for (const taken of [0, 0.7, 4]) show(findProp(hero, kind, { theme, page, record }), `${hero} ${kind} ${taken || ''}`, taken);
  else for (const record of set === 'beskar' ? BESKAR : BROTHERS) show(findProp(record.hero, 'holocron', { theme, record }), record.name);
  const only = (q.get('only') || '').toLowerCase().split(',');
  for (let i = items.length - 1; i >= 0; i--) if (!only.some(w => items[i].label.toLowerCase().includes(w))){ scene.remove(items[i].g); items.splice(i, 1); }
}
const packs = set.startsWith('packs'), hilts = set.startsWith('hilts') || set === 'blades';
const cols = +(q.get('cols') || 0) || (set === 'finds' ? 3 : FINDS_ ? 6 : packs ? 4 : set === 'sidearms' || set === 'blasters2' ? 3 : hilts ? 1 : 2);
const wMax = Math.max(...items.map(({ g }) => seen(g).getSize(new THREE.Vector3()).x)), hMax = Math.max(...items.map(({ g }) => seen(g).getSize(new THREE.Vector3()).y));
const gapX = wMax + 0.15, gapY = hMax + (hilts ? 0.06 : 0.12);
items.forEach(({ g }, i) => {
  const c = seen(g).getCenter(new THREE.Vector3());
  g.children[0].position.sub(c);
  g.position.set((i % cols - (Math.min(cols, items.length) - 1) / 2) * gapX, -Math.floor(i / cols) * gapY, 0);
});
const all = new THREE.Box3(); for (const { g } of items) all.union(seen(g));
const ctr = all.getCenter(new THREE.Vector3()), size = all.getSize(new THREE.Vector3());
if (packs){ ctr.y = all.max.y - size.y * 0.25; size.y *= 0.56; }   // (the upper half)
const aspect = innerWidth / innerHeight;
camera.fov = 20; camera.aspect = aspect; camera.near = 0.05; camera.updateProjectionMatrix();
const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
const dist = Math.max((size.x / 2 + 0.06) / (t * aspect), (size.y / 2 + 0.1) / t) / zoom;
const high = +(q.get('high') || (FINDS_ ? 0.24 : 0.08));
camera.position.set(ctr.x, ctr.y + dist * high, ctr.z + dist); camera.lookAt(ctr);
sun.position.set(ctr.x + 3, ctr.y + 6, ctr.z + 5); if (sun.target){ sun.target.position.copy(ctr); }
const labels = document.createElement('div'); labels.className = 'gear-labels'; labels.style.cssText = 'position:fixed;inset:0;pointer-events:none;font:600 13px system-ui;color:#cfd6e2;letter-spacing:.08em';
document.body.appendChild(labels);
renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
composer.render();
for (const { g, label } of items){
  const b = seen(g), p = new THREE.Vector3((b.min.x + b.max.x) / 2, packs ? b.max.y + 0.08 : b.min.y - 0.03, 0).project(camera);   // (the packs: over the heads, their feet are out of frame)
  const d = document.createElement('div'); d.textContent = label.toUpperCase();
  d.style.cssText = `position:absolute;left:${(p.x * 0.5 + 0.5) * innerWidth}px;top:${(-p.y * 0.5 + 0.5) * innerHeight}px;transform:translateX(-50%)`;
  labels.appendChild(d);
}
window.__ready = true;

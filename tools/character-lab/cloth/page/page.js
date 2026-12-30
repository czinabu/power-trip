// THE LIVE PAGE: the new man in the game's own light and materials, his clothes worked out while you watch, on a second thread. A picture is drawn when the cloth for that very pose is there, so the two are never out of step.
import './first.js';
import * as THREE from 'three';
import { renderer, camera, composer, scene, sun, setSceneGlow, drawFrame } from '/src/engine/renderer.js';
import { WEAPON_MODELS } from '/src/player/model/weapons.js'; import { makeStyle } from '/src/player/model/styles.js'; import { resolveLook } from '/src/player/model/appearance.js';
import { raw, build } from '../../dress/man.js';
const $ = id => document.getElementById(id), say = t => { $('say').textContent = t; $('say').hidden = !t; }, LIGHT = [-9, 14, 16];
const saber = look => { const l = resolveLook(look); return WEAPON_MODELS.saber.build(makeStyle(l.style, { ...l.jedi.palette, ...l.mando.palette }), l.jedi.hilt); };
const worker = new Worker(new URL('./worker.js', location.href), { type: 'module' }), told = new Promise((yes, no) => { worker.onmessage = ({ data: d }) => d.ready ? yes(d.ready) : no(new Error(d.failed)); worker.onerror = e => no(new Error(e.message || 'the second thread did not start')); });
worker.postMessage({ clothes: new URL('./clothes.json', location.href).href });
const [man, W] = await Promise.all([fetch('./man.json').then(r => r.json()), told]).catch(e => { say('This browser could not start the clothes: ' + e.message); throw e; });

/* the clothes: one mesh to a cloth, its points refreshed every picture */
const cloths = [], k = man.unit, K = k / 1.18;
function worn(S, vis){
  for (const [name, m] of Object.entries(W.mesh)){
    const geo = new THREE.BufferGeometry(), dyn = () => new THREE.BufferAttribute(new Float32Array(m.count * 3), 3).setUsage(THREE.DynamicDrawUsage), still = new Float32Array(m.count * 3), R = W.rest; for (let i = 0; i < m.count; i++){ const o = (m.first + i) * 3; still[i * 3] = R[o] / k; still[i * 3 + 1] = R[o + 2] / k; still[i * 3 + 2] = -R[o + 1] / k; }
    geo.setAttribute('position', dyn()); geo.setAttribute('normal', dyn()); geo.setAttribute('color', dyn()); geo.setAttribute('still', new THREE.BufferAttribute(still, 3)); geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(m.idx), 1));
    // (the weave and the wear are drawn by where a spot lies on the cloth as it was cut, so they go with it)
    const mat = S.mat(name, { paint: 1, worn: 1 }), before = mat.onBeforeCompile, key = mat.customProgramCacheKey ? mat.customProgramCacheKey() : ''; mat.onBeforeCompile = (sh, r) => { before && before.call(mat, sh, r); sh.vertexShader = 'attribute vec3 still;\n' + sh.vertexShader.replace('vDetP = position;', 'vDetP = still;'); }; mat.customProgramCacheKey = () => key + ' worn';
    const mesh = new THREE.Mesh(geo, mat), o = S.outline(); mesh.castShadow = true; mesh.frustumCulled = false;
    if (o){ const g2 = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color', 'still']) g2.setAttribute(n, geo.attributes[n]); g2.setIndex(new THREE.BufferAttribute(Uint32Array.from(m.ink), 1)); const hull = new THREE.Mesh(g2, o); hull.frustumCulled = false; mesh.add(hull); }
    vis.add(mesh); cloths.push({ mesh, geo, ...m });
  } return cloths.map(c => ({ mesh: c.mesh }));
}
const M = build(man, {}, { saber, worn }); scene.add(M.group); setSceneGlow(.8);
M.group.traverse(m => { if (m.isMesh && !m.userData.mergedHero && m.material.side !== THREE.BackSide) m.castShadow = !!m.castShadow; });
const back = new THREE.Color(0x8f969e); scene.background = back; scene.fog = null;
const grid = document.createElement('canvas'); grid.width = grid.height = 256; { const c = grid.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#d3d6da'; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256); }
const tex = new THREE.CanvasTexture(grid); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(80, 80); tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0xa0a5ab, roughness: .9, map: tex })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

/* how he moves: each move his joints' turns at every 60th of a second; one goes over into the next, and into its own beginning, within a third of a second */
const moves = Object.fromEntries(Object.entries(man.moves).map(([n, m]) => [n, { ...m, root: raw(m.root), g: raw(m.g), q: Object.fromEntries(Object.entries(m.q).map(([j, q]) => [j, raw(q)])) }])), OVER = 20, joints = Object.keys(M.J).filter(n => Object.values(moves).some(m => m.q[n])), a = new THREE.Quaternion(), b = new THREE.Quaternion(), c = new THREE.Quaternion(), v = new THREE.Vector3(), pos = new THREE.Vector3();
let now = { m: moves.stand, t: 0 }, was = null, mix = 1, slow = false, wind = .05, time = 0;
const at = (q, i, o) => o.set(q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3], q[i * 4]);
function turn(s, j, o){ const q = s.m.q[j]; if (!q) return o.identity(); const i = Math.min(Math.floor(s.t), s.m.n - 1), i2 = Math.min(i + 1, s.m.n - 1); at(q, i, o); return i2 > i && s.t > i ? o.slerp(at(q, i2, c), s.t - i) : o; }
const place = (s, A, d) => { const i = Math.min(Math.floor(s.t), s.m.n - 1), i2 = Math.min(i + 1, s.m.n - 1), f = s.t - i; return A[i * 3 + d] * (1 - f) + A[i2 * 3 + d] * f; }, pace = (s, d) => { const i = Math.min(Math.floor(s.t), s.m.n - 2); return s.m.g[i * 3 + 3 + d] - s.m.g[i * 3 + d]; };
function begin(m, t = 0){ was = now; now = { m, t }; mix = 0; }
function step(dt){
  const f = dt * 60; time += dt; now.t += f; if (was) was.t = Math.min(was.t + f, was.m.n - 1); mix = Math.min(mix + f / OVER, 1); if (mix >= 1) was = null; const e = mix * mix * (3 - 2 * mix); if (now.t >= now.m.n - 1 - OVER && !was) begin(now.m, now.m.lap ? now.t - now.m.lap : 0);
  for (const j of joints){ turn(now, j, a); if (was) a.slerp(turn(was, j, b), 1 - e); M.J[j].quaternion.copy(a); }
  const mixed = (get) => was ? get(now) * e + get(was) * (1 - e) : get(now); M.J.hips.position.set(...[0, 1, 2].map(d => mixed(s => place(s, s.m.root, d)))); pos.x += mixed(s => pace(s, 0)) * f; pos.z += mixed(s => pace(s, 2)) * f;
  M.saberHand.visible = (e > .5 || !was ? now : was).m.armed; M.group.position.copy(pos); M.group.updateMatrixWorld(true);
}
/* what the other thread is told: his joints in its own axes (metres, z up, facing -y) */
const nj = W.joints.length, bones = W.joints.map(n => M.J[n]), base = new THREE.Vector3(); let turns = new Float32Array(nj * 4), places = new Float32Array(nj * 3), room = null, waiting = false, done = null;
function ask(dt){
  let shift = null; if (pos.length() > 40){ shift = [-pos.x * K, pos.z * K, 0]; base.add(pos); M.group.position.sub(pos); pos.set(0, 0, 0); M.group.updateMatrixWorld(true); }          // (he never gets far from the middle, where numbers are fine)
  bones.forEach((o, i) => { const e = o.matrixWorld; e.decompose(v, a, S1); turns[i * 4] = a.w; turns[i * 4 + 1] = a.x; turns[i * 4 + 2] = -a.z; turns[i * 4 + 3] = a.y; places[i * 3] = v.x * K; places[i * 3 + 1] = -v.z * K; places[i * 3 + 2] = v.y * K; });
  const g = wind * 14 * (1 + .35 * Math.sin(time * 1.7) + .25 * Math.sin(time * 4.1 + 1)), w = [g * .45, g * .85, g * .06 * Math.sin(time * 2.3)];
  waiting = true; worker.postMessage({ turns, places, room, dt, steps: Math.max(2, Math.round(dt * 60 * W.steps)), wind: w, to: [1 / k, pos.x * K, -pos.z * K, 0], shift }, [turns.buffer, places.buffer, ...(room ? [room.buffer] : [])]);
}
const S1 = new THREE.Vector3(), ms = [], gaps = [];
worker.onmessage = ({ data: d }) => { if (d.failed){ say('The clothes stopped: ' + d.failed); return; } done = d; };
function hang(d){
  const n = W.count * 3; for (const q of cloths) for (const [name, o] of [['position', 0], ['normal', n], ['color', n * 2]]){ const A = q.geo.attributes[name]; A.array.set(d.room.subarray(o + q.first * 3, o + (q.first + q.count) * 3)); A.needsUpdate = true; }
  room = d.room; turns = d.turns; places = d.places; waiting = false; ms.push(d.ms); if (ms.length > 90) ms.shift();
}

/* looking at him: drag turns, the wheel (or two fingers) comes closer to whatever is under the pointer */
const FAR = 7.2, MID = 1.3, FOV = 26, TAN = Math.tan(FOV / 2 * Math.PI / 180), view = new THREE.Vector3(0, MID, 0), eye = { yaw: -.5, up: .05, far: FAR, high: MID, side: 0 }, to = { ...eye }, held = new Map(); let pinch = 0;
const el = renderer.domElement; el.style.touchAction = 'none'; el.addEventListener('pointerdown', e => { held.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { held.delete(e.pointerId); pinch = 0; });
function near(f, x, y){
  const far = Math.max(1.3, Math.min(13, to.far * f)), h = TAN * to.far * (1 - far / to.far), free = Math.max(0, Math.min(1, (FAR + .4 - far) / 3)), wide = innerWidth / innerHeight; to.high += (1 - 2 * y / innerHeight) * h; to.side += (2 * x / innerWidth - 1) * h * wide; to.far = far;
  to.high = Math.max(MID - 1.15 * free, Math.min(MID + 1.2 * free, to.high)); to.side = Math.max(-.75 * free, Math.min(.75 * free, to.side));
}
el.addEventListener('pointermove', e => { const h = held.get(e.pointerId); if (!h) return; const dx = e.clientX - h[0], dy = e.clientY - h[1]; held.set(e.pointerId, [e.clientX, e.clientY]); if (held.size === 2){ const [p, q] = [...held.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) near(pinch / d, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); pinch = d; return; } to.yaw -= dx * .008; to.up = Math.max(-.15, Math.min(1.35, to.up + dy * .006)); });
el.addEventListener('wheel', e => { e.preventDefault(); near(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * .0014), e.clientX, e.clientY); }, { passive: false });
function look(dt){
  const e = 1 - Math.exp(-dt * 12); for (const n in eye) eye[n] += (to[n] - eye[n]) * e; const cy = Math.cos(eye.yaw), sy = Math.sin(eye.yaw), cu = Math.cos(eye.up), tall = innerWidth < 700 ? 1.12 : 1, far = eye.far * tall; view.set(pos.x + cy * eye.side, eye.high, pos.z - sy * eye.side);
  camera.fov = FOV; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.position.set(view.x + sy * cu * far, Math.max(.12, view.y + Math.sin(eye.up) * far), view.z + cy * cu * far); camera.lookAt(view);
  floor.position.set(Math.round(pos.x), 0, Math.round(pos.z)); tex.offset.set((base.x + floor.position.x) % 1, -(base.z + floor.position.z) % 1); sun.position.set(pos.x + LIGHT[0], LIGHT[1], pos.z + LIGHT[2]); sun.target.position.set(pos.x, 0, pos.z); sun.target.updateMatrixWorld();
}
/* the buttons */
const press = name => { for (const o of document.querySelectorAll('[data-move]')) o.setAttribute('aria-pressed', o.dataset.move === name); begin(moves[name]); }; document.querySelectorAll('[data-move]').forEach(o => o.addEventListener('click', () => press(o.dataset.move)));
$('wind').addEventListener('input', () => { wind = +$('wind').value / 100; }); $('slow').addEventListener('click', () => { slow = !slow; $('slow').setAttribute('aria-pressed', slow); });
const middle = q => q.slice().sort((x, y) => x - y)[q.length >> 1];
setInterval(() => { if (ms.length > 20){ $('ms').textContent = middle(ms).toFixed(1); $('fps').textContent = Math.round(1000 / middle(gaps)); } }, 400);

if (sun.target.parent !== scene) scene.add(sun.target); step(0); ask(1 / 60); let last = 0; window.__page = { camera, moves, step, ask, hang, M, W, cloths, press, eye, to, get ms(){ return ms; }, get done(){ return done; }, set auto(x){ auto = x; }, set wind(x){ wind = x; }, look, draw: () => drawFrame(), take(){ const d = done; done = null; if (d) hang(d); return !!d; }, shot(q = .9){ look(1); composer.render(); return el.toDataURL('image/jpeg', q); }, get pos(){ return pos; } }; let auto = true;
function go(t){
  requestAnimationFrame(go); if (!auto) return; if (!done) return;          // (his body is already in the pose asked for: nothing is drawn until its cloth is there)
  const gap = Math.min(.1, (t - last) / 1000 || 1 / 60), d = done; last = t; done = null; hang(d); gaps.push(gap * 1000); if (gaps.length > 60) gaps.shift(); look(gap); drawFrame(); step(dt(gap)); ask(dt(gap)); if ($('wait')) $('wait').remove(); ease();
}
const dt = gap => Math.max(1 / 240, Math.min(1 / 24, gap)) * (slow ? .2 : 1);
/* a graphics card that can't keep up gets fewer pixels, as in the game */
let fine = renderer.getPixelRatio(), since = 0; function ease(){ if (++since < 90 || fine <= .75 || gaps.length < 60) return; if (middle(gaps) > 21){ fine = fine > 1 ? Math.max(1, fine * .75) : .75; renderer.setPixelRatio(fine); composer.setPixelRatio(fine); gaps.length = 0; } since = 0; }
requestAnimationFrame(go);

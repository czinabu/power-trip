// THE LIVE PAGE OF HER CLOTHES: she as her head round left her (../../head/stage.js: face, hair, neck, hands), in the Jedi's clothes cut to her, which a second thread works out while you watch (../../../cloth/).
// Two figures stand in one place. `M` wears the clothes and was cut with her arms held out (dress/closet.py LIFT); `her` has her own skin and hangs her arms. Every pose is laid on M and turned over to her, joint by joint.
// A picture is drawn when the cloth for that very pose is there, so nothing is ever out of step.
import '../../head/page/puppet.js'; import '../../head/stage.js';
import * as THREE from 'three'; import { her as herFigure } from '../../head/page/her.js'; import { raw, build } from '../../../dress/man.js';
import { renderer, camera, composer, scene, sun, setSceneGlow, drawFrame } from '/src/engine/renderer.js';
import { WEAPON_MODELS } from '/src/player/model/weapons.js'; import { makeStyle } from '/src/player/model/styles.js'; import { resolveLook } from '/src/player/model/appearance.js';
const $ = id => document.getElementById(id), H = window.__head, LIGHT = [-9, 14, 16], say = t => { $('say').textContent = t; $('say').hidden = !t; }, Q = (...a) => new THREE.Quaternion(...a), V = (...a) => new THREE.Vector3(...a);
const lim = (v, a) => Math.max(-a, Math.min(a, v)), lerp = (a, b, t) => a + (b - a) * t, soft = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const saber = look => { const l = resolveLook(look); return WEAPON_MODELS.saber.build(makeStyle(l.style, { ...l.jedi.palette, ...l.mando.palette }), l.jedi.hilt); };
const worker = new Worker(new URL('./worker.js', location.href), { type: 'module' }), told = new Promise((yes, no) => { worker.onmessage = ({ data: d }) => d.ready ? yes(d.ready) : no(new Error(d.failed)); worker.onerror = e => no(new Error(e.message || 'the second thread did not start')); });
worker.postMessage({ clothes: new URL('./clothes.json', location.href).href });
const [dress, D, W] = await Promise.all([fetch('./dress.json').then(r => r.json()), herFigure(), told]).catch(e => { say('This browser could not start her clothes: ' + e.message); throw e; });

/* the clothes: one mesh to a cloth, its points refreshed every picture */
const cloths = [], k = dress.unit, K = k / 1.18;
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
const M = build(dress, {}, { saber, worn });
for (const { mesh: { material: m } } of cloths){ const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('vHRest = position;', 'vHRest = still;'); }; m.customProgramCacheKey = () => key + ' kept'; }          // (his wear is put on last, in build)
scene.add(M.group); setSceneGlow(.8); scene.background = new THREE.Color(0x8f969e); scene.fog = new THREE.Fog(0x8f969e, 13, 42);
const grid = document.createElement('canvas'); grid.width = grid.height = 256; { const c = grid.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#d3d6da'; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256); }
const tex = new THREE.CanvasTexture(grid); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(80, 80); tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0xb0a8a0, roughness: .95, map: tex })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

/* how she moves: each move her joints' turns at every 60th of a second; one goes over into the next, and into its own beginning, within a third of a second.
   `loose`: how much of the move's own looking about is left (stage.js live); `mood`: how her face is at rest in it */
const WAYS = { stand: { loose: .12, mood: ['warm', .3] }, walk: { loose: .5, mood: ['warm', .3] }, run: { loose: .5, mood: ['firm', .35] }, fight: { loose: .92, mood: ['firm', .9] } }, OVER = 20;
const moves = Object.fromEntries(Object.entries(dress.moves).map(([n, m]) => [n, { ...m, ...WAYS[n], name: n, root: raw(m.root), g: raw(m.g), q: Object.fromEntries(Object.entries(m.q).map(([j, q]) => [j, raw(q)])) }]));
const rest = dress.joints.map(q => Q(...q.rest)), joints = dress.joints.map((q, i) => ({ n: q.n, own: q.own, q: Q(), before: q.p < 0 ? Q() : rest[q.p].clone().invert(), after: rest[i] }));      // (q: the joint's own turn on M; before and after: what makes it hers)
const a = Q(), b = Q(), c = Q(), v = V(), S1 = V(), pos = V(), gaze = { x: 0, y: 0 };
let now = { m: moves.stand, t: 0 }, was = null, mix = 1, slow = false, wind = .05, time = 0, air = V();
const at = (q, i, o) => o.set(q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3], q[i * 4]);
function turn(s, j, o){ const q = s.m.q[j]; if (!q) return o.identity(); const i = Math.min(Math.floor(s.t), s.m.n - 1), i2 = Math.min(i + 1, s.m.n - 1); at(q, i, o); return i2 > i && s.t > i ? o.slerp(at(q, i2, c), s.t - i) : o; }
const place = (s, A, d) => { const i = Math.min(Math.floor(s.t), s.m.n - 1), i2 = Math.min(i + 1, s.m.n - 1), f = s.t - i; return A[i * 3 + d] * (1 - f) + A[i2 * 3 + d] * f; }, pace = (s, d) => { const i = Math.min(Math.floor(s.t), s.m.n - 2); return s.m.g[i * 3 + 3 + d] - s.m.g[i * 3 + d]; };
function begin(m, t = 0){ was = now; now = { m, t }; mix = 0; }
function step(dt){
  const f = dt * 60; time += dt; now.t += f; if (was) was.t = Math.min(was.t + f, was.m.n - 1); mix = Math.min(mix + f / OVER, 1); if (mix >= 1) was = null; if (now.t >= now.m.n - 1 - OVER && !was) begin(now.m, now.m.lap ? now.t - now.m.lap : 0); const e = mix * mix * (3 - 2 * mix);
  for (const j of joints){ turn(now, j.n, a); if (was) a.slerp(turn(was, j.n, b), 1 - e); j.q.copy(a); }
  const mixed = get => was ? get(now) * e + get(was) * (1 - e) : get(now); M.J.hips.position.set(...[0, 1, 2].map(d => mixed(s => place(s, s.m.root, d)))); pos.x += mixed(s => pace(s, 0)) * f; pos.z += mixed(s => pace(s, 2)) * f;
  M.saberHand.visible = (e > .5 || !was ? now : was).m.armed; const g = wind * 14 * (1 + .35 * Math.sin(time * 1.7) + .25 * Math.sin(time * 4.1 + 1)); air.set(g * .45, g * .06 * Math.sin(time * 2.3), -g * .85); lay(dt, mixed(s => s.m.loose));
}
/* the pose on both of them. Her face, blinks, breath and tail are worked out on her (stage.js live); how that turns her chest, neck and head goes back to the clothes */
const pose = f => { for (const j of joints) if (f.J[j.own]) f.J[j.own].quaternion.copy(j.before).multiply(j.q).multiply(j.after); f.J.hips.position.copy(M.J.hips.position).multiplyScalar(k); };
function lay(dt, loose){
  const f = H.figs[0], yaw = Math.atan2(Math.sin(eye.yaw), Math.cos(eye.yaw)), sees = now.m === moves.stand && Math.abs(yaw) < 1.05 ? 1 : 0, e = 1 - Math.exp(-dt * 5); gaze.x += (yaw * sees - gaze.x) * e; gaze.y += (-eye.up * sees - gaze.y) * e; const h = lim(gaze.x * .45, .3), n = lim(gaze.y * .3, .1);      // (standing, she looks at whoever stands before her, eyes first)
  for (const j of joints) M.J[j.n].quaternion.copy(j.q); M.group.position.copy(pos); f.group.position.copy(pos);
  H.live(H.figs.indexOf(f), dt, { pose, loose, head: [n, h, 0], aim: [lim(gaze.x - h, .38) * .85, lim(gaze.y - n, .2) * .6], wind: air.toArray() }); for (const q of ['chest', 'neck', 'head']) M.J[q].quaternion.copy(f.J[q].quaternion); M.group.updateMatrixWorld(true);
}
/* another hairstyle: made ready first, then it takes the old one's place */
let hair = 'tied', busy = null; async function wear(){
  if (busy) return busy.again = true; busy = {}; do { busy.again = false; await H.load(D, { hair, colors: { skin: 0xe0ac86, hair: 0x3a2414, eyes: 0x5a4220 } }, { back: dress.back }); while (H.figs.length > 1){ const f = H.figs.shift(); scene.remove(f.group); f.group.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); } if (joints[0].q.lengthSq()) for (let i = 30; i > 0; i--) lay(1 / 30, now.m.loose); } while (busy.again); busy = null;
}

/* what the other thread is told: her joints in its own axes (metres, z up, facing -y) */
const nj = W.joints.length, bones = W.joints.map(n => M.J[n]), base = V(); let turns = new Float32Array(nj * 4), places = new Float32Array(nj * 3), room = null, done = null;
function ask(dt){
  let shift = null; if (pos.length() > 40){ shift = [-pos.x * K, pos.z * K, 0]; base.add(pos); v.copy(pos).negate(); pos.set(0, 0, 0); for (const o of [M.group, H.figs[0].group]){ o.position.copy(pos); o.updateMatrixWorld(true); } if (H.figs[0].hang) H.figs[0].hang.shift(v); }          // (she never gets far from the middle, where numbers are fine)
  bones.forEach((o, i) => { o.matrixWorld.decompose(v, a, S1); turns[i * 4] = a.w; turns[i * 4 + 1] = a.x; turns[i * 4 + 2] = -a.z; turns[i * 4 + 3] = a.y; places[i * 3] = v.x * K; places[i * 3 + 1] = -v.z * K; places[i * 3 + 2] = v.y * K; });
  worker.postMessage({ turns, places, room, dt, steps: Math.max(2, Math.round(dt * 60 * W.steps)), wind: [air.x, -air.z, air.y], to: [1 / k, pos.x * K, -pos.z * K, 0], shift }, [turns.buffer, places.buffer, ...(room ? [room.buffer] : [])]);
}
const ms = [], gaps = [];
worker.onmessage = ({ data: d }) => { if (d.failed){ say('Her clothes stopped: ' + d.failed); return; } done = d; };
function hang(d){
  const n = W.count * 3; for (const q of cloths) for (const [name, o] of [['position', 0], ['normal', n], ['color', n * 2]]){ const A = q.geo.attributes[name]; A.array.set(d.room.subarray(o + q.first * 3, o + (q.first + q.count) * 3)); A.needsUpdate = true; }
  room = d.room; turns = d.turns; places = d.places; ms.push(d.ms); if (ms.length > 90) ms.shift();
}

/* looking at her: drag turns, the wheel (or two fingers) comes closer to whatever is under the pointer; close to her face the view goes along with it */
const FAR = 6.9, MID = 1.22, FOV = 26, FACE = 2.26, TAN = Math.tan(FOV / 2 * Math.PI / 180), view = V(0, MID, 0), head = V(), eye = { yaw: -.5, up: .05, far: FAR, high: MID, side: 0 }, to = { ...eye }, held = new Map(); let pinch = 0;
const el = renderer.domElement; el.style.touchAction = 'none'; el.addEventListener('pointerdown', e => { held.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { held.delete(e.pointerId); pinch = 0; });
function near(f, x, y){
  const far = Math.max(1.3, Math.min(13, to.far * f)), h = TAN * to.far * (1 - far / to.far), free = Math.max(0, Math.min(1, (FAR + .4 - far) / 3)), wide = innerWidth / innerHeight; to.high += (1 - 2 * y / innerHeight) * h; to.side += (2 * x / innerWidth - 1) * h * wide; to.far = far;
  to.high = Math.max(MID - 1.1 * free, Math.min(MID + 1.15 * free, to.high)); to.side = Math.max(-.75 * free, Math.min(.75 * free, to.side));
}
el.addEventListener('pointermove', e => { const h = held.get(e.pointerId); if (!h) return; const dx = e.clientX - h[0], dy = e.clientY - h[1]; held.set(e.pointerId, [e.clientX, e.clientY]); if (held.size === 2){ const [p, q] = [...held.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) near(pinch / d, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); pinch = d; return; } to.yaw -= dx * .008; to.up = Math.max(-.15, Math.min(1.35, to.up + dy * .006)); });
el.addEventListener('wheel', e => { e.preventDefault(); near(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * .0014), e.clientX, e.clientY); }, { passive: false });
function look(dt){
  const e = 1 - Math.exp(-dt * 12); for (const n in eye) eye[n] += (to[n] - eye[n]) * e; const cy = Math.cos(eye.yaw), sy = Math.sin(eye.yaw), cu = Math.cos(eye.up), thin = innerWidth < 700, tall = thin ? 1.22 : 1, far = eye.far * tall, by = soft((3 - eye.far) / 1.5) * soft((eye.high - 1.6) / .5); H.figs[0].J.head.getWorldPosition(head);
  view.set(pos.x + cy * eye.side + (head.x - pos.x) * by, eye.high + (head.y + .07 - FACE) * by - (thin ? .045 * far : 0), pos.z - sy * eye.side + (head.z - pos.z) * by); camera.fov = FOV; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.position.set(view.x + sy * cu * far, Math.max(.12, view.y + Math.sin(eye.up) * far), view.z + cy * cu * far); camera.lookAt(view);
  floor.position.set(Math.round(pos.x), 0, Math.round(pos.z)); tex.offset.set((base.x + floor.position.x) % 1, -(base.z + floor.position.z) % 1); sun.position.set(pos.x + LIGHT[0], LIGHT[1], pos.z + LIGHT[2]); sun.target.position.set(pos.x, 0, pos.z); sun.target.updateMatrixWorld();
}
/* the buttons */
const mark = (n, x) => { for (const o of document.querySelectorAll(`[data-${n}]`)) o.setAttribute('aria-pressed', String(o.dataset[n] === x)); }, each = (n, go) => document.querySelectorAll(`[data-${n}]`).forEach(o => o.addEventListener('click', () => { mark(n, o.dataset[n]); go(o.dataset[n]); }));
const press = name => { mark('move', name); H.rest(...moves[name].mood); begin(moves[name]); }; each('move', press); each('hair', x => { hair = x; wear().catch(e => say('That hairstyle did not load: ' + e.message)); });
$('wind').addEventListener('input', () => { wind = +$('wind').value / 100; }); $('slow').addEventListener('click', () => { slow = !slow; $('slow').setAttribute('aria-pressed', slow); });
$('face').addEventListener('click', () => { Object.assign(to, { far: 1.75, high: FACE, side: 0, up: .03 }); }); $('whole').addEventListener('click', () => { Object.assign(to, { far: FAR, high: MID, side: 0, up: .05 }); });
const middle = q => q.slice().sort((x, y) => x - y)[q.length >> 1];
setInterval(() => { if (ms.length > 20 && gaps.length){ $('ms').textContent = middle(ms).toFixed(1); $('fps').textContent = Math.round(1000 / middle(gaps)); } }, 400);

if (sun.target.parent !== scene) scene.add(sun.target); H.rest(...moves.stand.mood); await wear().catch(e => { say('She could not be drawn here: ' + e.message); throw e; }); for (let i = 0; i < 40; i++) step(1 / 60); now.t = 0; ask(1 / 60); let last = 0, auto = true;
window.__page = { camera, moves, step, ask, hang, M, W, H, cloths, press, eye, to, renderer, hairdo(x){ hair = x; mark('hair', x); return wear(); }, get ms(){ return ms; }, get done(){ return done; }, set auto(x){ auto = x; }, set wind(x){ wind = x; }, look, draw: () => drawFrame(), take(){ const d = done; done = null; if (d) hang(d); return !!d; }, shot(q = .9){ look(1); composer.render(); return el.toDataURL('image/jpeg', q); }, get pos(){ return pos; }, get now(){ return now; } };
const dt = gap => Math.max(1 / 240, Math.min(1 / 24, gap)) * (slow ? .2 : 1);
function go(t){
  requestAnimationFrame(go); if (!auto || !done) return;          // (her body is already in the pose asked for: nothing is drawn until its cloth is there)
  const gap = Math.min(.1, (t - last) / 1000 || 1 / 60), d = done; last = t; done = null; hang(d); gaps.push(gap * 1000); if (gaps.length > 60) gaps.shift(); look(gap); drawFrame(); step(dt(gap)); ask(dt(gap)); if ($('wait')) $('wait').remove(); ease();
}
/* a graphics card that can't keep up gets fewer pixels, as in the game */
let fine = renderer.getPixelRatio(), since = 0; function ease(){ if (++since < 90 || fine <= .75 || gaps.length < 60) return; if (middle(gaps) > 21){ fine = fine > 1 ? Math.max(1, fine * .75) : .75; renderer.setPixelRatio(fine); composer.setPixelRatio(fine); gaps.length = 0; } since = 0; }
requestAnimationFrame(go);

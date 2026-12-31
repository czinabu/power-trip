// THE LIVE PAGE OF HER HEAD: her in the game's own materials, ink and light, her face moved by the game's own moods, speech and blinks (../stage.js), her tail by what she does. Turned, looked at close and recoloured by whoever watches
import '../../../cloth/page/first.js'; import './puppet.js'; import '../stage.js';
import * as THREE from 'three'; import { renderer, camera, composer, scene, sun, setSceneGlow, drawFrame } from '/src/engine/renderer.js';
const $ = id => document.getElementById(id), H = window.__head, U = 1 / 0.71, LIGHT = [-9, 14, 16], KIND = { u1: Uint8Array, u2: Uint16Array, u4: Uint32Array, f4: Float32Array };
const fail = e => { $('wait').hidden = false; $('wait').textContent = 'She could not be drawn here: ' + (e.message || e); throw e; };
/* her figure: a list and its blocks of numbers (pack.py) */
async function her(){
  const b = await (await fetch('./her.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), D = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  const back = ([k, at, size, lo, span], real) => { const a = new KIND[k](b, 4 + n + at, size); if (!real) return a; const f = new Float32Array(size); for (let i = 0; i < size; i++) f[i] = lo + a[i] * span; return f; };
  for (const p of D.parts){ for (const k of ['P', 'N', 'C', 'uv', 'uv1', 'ink', 'w']) if (p[k]) p[k] = back(p[k], true); if (p.w) for (let i = 0; i < p.w.length; i += 4){ const s = p.w[i] + p.w[i + 1] + p.w[i + 2] + p.w[i + 3] || 1; for (let j = 0; j < 4; j++) p.w[i + j] /= s; } p.T = back(p.T); if (p.wi) p.wi = Uint16Array.from(back(p.wi)); }
  for (const L of Object.values(D.moves)) for (const c of L){ c.t = back(c.t, true); c.v = back(c.v, true); } return D;
}
const D = await her().catch(fail), look = { hair: 'tied', skin: 0xe0ac86, tone: 0x3a2414, eyes: 0x5a4220 }, now = { move: 'idle', t: 0, mood: 'calm', slow: false };
setSceneGlow(.8); scene.background = new THREE.Color(0x6d737c); scene.fog = null;
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0x868b92, roughness: .95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); sun.position.set(...LIGHT); if (sun.target.parent !== scene) scene.add(sun.target);
/* put on: a new hairstyle or colour is made ready first, then takes the old one's place */
let busy = null; async function wear(){
  if (busy) return busy.again = true; busy = {}; do { busy.again = false; const i = await H.load(D, { hair: look.hair, colors: { skin: look.skin, hair: look.tone, eyes: look.eyes } }); while (H.figs.length > 1){ const f = H.figs.shift(); scene.remove(f.group); f.group.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); } settle(); } while (busy.again); busy = null;
}
const GO = { idle: [0, .12, 0], walk: [1.35, .5, .6], run: [3.6, .4, .6] };      // the air about her (metres a second), how much of the move's own looking about is left, when a step begins
function settle(){ for (let i = 40; i > 0; i--) live(1 / 30, false); }
const eye = { yaw: -.45, up: .02, far: 1.15 }, to = { ...eye }, gaze = { x: 0, y: 0 }, mix = (a, b, t) => a + (b - a) * t, soft = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, lim = (v, a) => Math.max(-a, Math.min(a, v));
/* a moment of her: standing, she looks at whoever stands before her, eyes first; from the side she looks ahead */
function live(dt, on = true){
  const f = H.figs[0]; if (!f) return; if (on) now.t += dt; const [wind, loose] = GO[now.move], yaw = Math.atan2(Math.sin(eye.yaw), Math.cos(eye.yaw)), sees = now.move === 'idle' && Math.abs(yaw) < 1.05 ? 1 : 0, e = 1 - Math.exp(-dt * 5); gaze.x += (yaw * sees - gaze.x) * e; gaze.y += (-eye.up * sees - gaze.y) * e;
  const h = lim(gaze.x * .45, .3), v = lim(gaze.y * .3, .1); H.live(0, dt, { move: now.move, t: now.t % f.clips[now.move].duration, loose, head: [v, h, 0], aim: [lim(gaze.x - h, .38) * .85, lim(gaze.y - v, .2) * .6], wind: wind && [0, 0, -wind] });
}
/* lines of the game's own story, one after the other, in the mood they are said in */
const LINES = ['You have my word.', 'I feel it. You cannot have it.']; let said = 0, quiet = 0;
function talk(){ const say = LINES[said++ % LINES.length]; H.say(null); H.say({ who: 'YOU', say, room: 2.6 }); $('line').textContent = say; quiet = 3.1; }
function mood(m){ now.mood = m; H.rest(...(m === 'calm' ? ['warm', .3] : [m, 1])); mark('mood', m); }

/* looking at her: drag turns, the wheel or two fingers come closer, from her whole figure to her face */
const FOV = 26, NEAR = .62, FAR = 6, view = new THREE.Vector3(0, 1.6 * U, 0), head = new THREE.Vector3(), held = new Map(), el = renderer.domElement; let pinch = 0; el.style.touchAction = 'none';
el.addEventListener('pointerdown', e => { held.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, e => { held.delete(e.pointerId); pinch = 0; });
const near = k => { to.far = Math.max(NEAR, Math.min(FAR, to.far * k)); };
el.addEventListener('pointermove', e => { const h = held.get(e.pointerId); if (!h) return; const dx = e.clientX - h[0], dy = e.clientY - h[1]; held.set(e.pointerId, [e.clientX, e.clientY]); if (held.size === 2){ const [p, q] = [...held.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) near(pinch / d); pinch = d; return; } to.yaw -= dx * .008; to.up = Math.max(-.3, Math.min(1.2, to.up + dy * .006)); });
el.addEventListener('wheel', e => { e.preventDefault(); near(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * .0016)); }, { passive: false });
function stand(dt){
  const k = 1 - Math.exp(-dt * 12), f = H.figs[0]; for (const n in eye) eye[n] += (to[n] - eye[n]) * k; const tall = innerWidth < 700 ? 1.25 : 1, far = eye.far * tall * U, w = soft((eye.far - 1.2) / 3.2); if (f) f.J.head.getWorldPosition(head); const g = 1 - Math.exp(-dt * 6);
  view.x += (head.x * (1 - w) - view.x) * g; view.y += (mix(head.y + .055 * U, .86 * U, w) - view.y) * g; view.z += (mix(head.z + .03 * U, 0, w) - view.z) * g; const cu = Math.cos(eye.up);
  camera.fov = FOV; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.position.set(view.x + Math.sin(eye.yaw) * cu * far, Math.max(.12, view.y + Math.sin(eye.up) * far), view.z + Math.cos(eye.yaw) * cu * far); camera.lookAt(view);
}
/* the buttons and colours */
const mark = (k, v) => { for (const o of document.querySelectorAll(`[data-${k}]`)) o.setAttribute('aria-pressed', String(o.dataset[k] === String(v))); };
const each = (k, go) => document.querySelectorAll(`[data-${k}]`).forEach(o => o.addEventListener('click', () => { go(o.dataset[k]); mark(k, o.dataset[k]); }));
for (const [k, L] of Object.entries({ skin: [['Pale', 0xf1c9a5], ['Sand', 0xe0ac86], ['Olive', 0xc58c64], ['Tan', 0xa86b45], ['Bronze', 0x8a5536], ['Umber', 0x5c3826], ['Ebony', 0x3f261a], ['Mirialan', 0x8aa66a], ['Pantoran', 0x6f9fc8]], tone: [['Black', 0x140e0a], ['Brown', 0x3a2414], ['Auburn', 0x6a2c16], ['Blond', 0xb89656], ['Grey', 0x85817c], ['White', 0xd8d4cc]], eyes: [['Brown', 0x2a1a10], ['Hazel', 0x5a4220], ['Green', 0x2f5a34], ['Blue', 0x2c5a8a], ['Grey', 0x5e6670]] })) for (const [name, c] of L){ const b = document.createElement('button'); b.className = 'dot'; b.dataset[k] = c; b.title = name; b.setAttribute('aria-label', name); b.style.setProperty('--c', '#' + c.toString(16).padStart(6, '0')); $(k).append(b); }
for (const k of ['skin', 'tone', 'eyes']){ each(k, v => { look[k] = +v; wear().catch(fail); }); mark(k, look[k]); }
each('hair', v => { look.hair = v; wear().catch(fail); }); each('move', v => { now.move = v; now.t = GO[v][2]; }); each('mood', mood); $('talk').addEventListener('click', talk);
$('face').addEventListener('click', () => { to.far = 1.15; to.up = .02; }); $('whole').addEventListener('click', () => { to.far = 5.3; to.up = .03; });

mood('calm'); await wear().catch(fail); let last = 0, auto = true; const gaps = []; $('wait').hidden = true;
window.__page = { eye, to, now, look, wear, talk, mood, live, stand, set auto(v){ auto = v; }, get line(){ return quiet; }, shot(q = .92){ stand(1); composer.render(); return el.toDataURL('image/jpeg', q); } };
/* a graphics card that can't keep up gets fewer pixels, as in the game */
let fine = renderer.getPixelRatio(), since = 0; const middle = q => q.slice().sort((x, y) => x - y)[q.length >> 1]; function ease(){ if (++since < 90 || fine <= .75 || gaps.length < 60) return; if (middle(gaps) > 21){ fine = fine > 1 ? Math.max(1, fine * .75) : .75; renderer.setPixelRatio(fine); composer.setPixelRatio(fine); gaps.length = 0; } since = 0; }
function go(t){ requestAnimationFrame(go); if (!auto) return; const gap = Math.min(.1, (t - last) / 1000 || 1 / 60); last = t; gaps.push(gap * 1000); if (gaps.length > 60) gaps.shift(); if (quiet > 0 && (quiet -= gap) <= 0){ H.say(null); $('line').textContent = ''; mood(now.mood); } live(Math.max(1 / 240, Math.min(1 / 24, gap))); stand(gap); drawFrame(); ease(); }
requestAnimationFrame(go);

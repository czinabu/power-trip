// THE LIVE PAGE OF HER CLOTHES: she as her head round left her (../../head/stage.js: face, hair, neck, hands), in all that is cut to her: the Jedi's tunic, the plain one or one of the four armours, over it the outer robe, its hood up or down, or the hood
// by itself, and with any of these the arm wraps, the battlemaster's shoulder guard, and the traveller's scarf or the shadow's veil.
// They move by the game's own code and files (src/player/model/newman/clothes.js; ../../../game/pack_over.py writes hers), worked out on a second thread while you watch, and hang on her joints as in the game: what is seen here is what the game would show.
// Two figures stand in one place. `M` wears the clothes and was cut with her arms held out (dress/closet.py LIFT); `H.figs[0]` has her own skin and hangs her arms. Every pose is laid on M and turned over to her, joint by joint.
import '../../head/page/text.js'; import '../../head/page/puppet.js'; import '../../head/stage.js';
import * as THREE from 'three'; import { her as herFigure } from '../../head/page/her.js'; import { raw, build } from '../../../dress/man.js'; import { press as pressHair, behind } from './hair.js';
import { renderer, camera, composer, scene, sun, hemi, setSceneGlow, drawFrame } from '/src/engine/renderer.js';
import { WEAPON_MODELS } from '/src/player/model/weapons.js'; import { makeStyle } from '/src/player/model/styles.js'; import { resolveLook } from '/src/player/model/appearance.js';
import { openFile } from '/src/player/model/newman/file.js'; import { CLOTH, makeClothes, readyClothes, outfitOf, overOf, strapped } from '/src/player/model/newman/clothes.js'; import { looseEnds } from '/src/player/model/newman/ends.js'; import { stepCloth, carryCloth } from '/src/player/model/cloth.js'; import { setBreeze, stepWind, windAt } from '/src/fx/wind.js';
const $ = id => document.getElementById(id), H = window.__head, LIGHT = [-9, 14, 16], say = t => { $('say').textContent = t; $('say').hidden = !t; }, Q = (...a) => new THREE.Quaternion(...a), V = (...a) => new THREE.Vector3(...a);
const lim = (v, a) => Math.max(-a, Math.min(a, v)), lerp = (a, b, t) => a + (b - a) * t, soft = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const saber = look => { const l = resolveLook(look); return WEAPON_MODELS.saber.build(makeStyle(l.style, { ...l.jedi.palette, ...l.mando.palette }), l.jedi.hilt); };
CLOTH.skirt = [.02, .008, 1.237, 1.207];          // (her waist, where his is 1.225 and 1.195)
const [dress, D, robe, tunic, plain, armour, prizes] = await Promise.all([fetch('./dress.json').then(r => r.json()), herFigure(), ...['robe', 'tunic', 'plain', 'armour', 'prizes'].map(n => openFile(`./${n}.bin`))]).catch(e => { say('Her clothes did not load: ' + e.message); throw e; });
await readyClothes(tunic.clothes, robe, prizes, { tunic, plain, armour }).catch(e => { say('This browser could not start her clothes: ' + e.message); throw e; });
for (const p of dress.pieces) for (const n of ['P', 'T', 'N', 'i', 'w', 'color', 'inkWide', 'inkBias']) if (p[n]) p[n] = raw(p[n]);

/* WHAT SHE CAN PUT ON: the picks of the game's own customizer, and some of its colours (data/customize.js) */
const SUITS = { tunic: { torso: 'tunic' }, plain: { torso: 'plain' }, general: { torso: 'armour', plate: 'general' }, clone: { torso: 'armour', plate: 'clone' }, siege: { torso: 'armour', plate: 'siege' }, half: { torso: 'armour', plate: 'half' } }, OVERS = { none: {}, robe: { robe: 'outer' }, up: { robe: 'outer', head: 'hood' }, hood: { head: 'hood' } };
const PLATE = { general: { clonewar: 0xdedbd2, cwmark: 0x9c2a22 }, clone: { clonewar: 0xdedbd2, cwmark: 0x2c5fae }, siege: { clonewar: 0x5a626c, cwmark: 0xd07a24 }, half: { clonewar: 0x8a673a } }, CLOTHS = { earth: { robe: 0x3b2a1e, tabard: 0x6b4f37 }, sand: { robe: 0x8c7656, tabard: 0xb39d78 }, ash: { robe: 0x4a4b50, tabard: 0x6b6c72 }, temple: { robe: 0x1e2a4a, tabard: 0x34466e } };
const LINED = .034; const goes = (when, parts) => !when || when.split('&').every(t => { const no = t[0] === '!', [slot, picks] = t.slice(no).split('-'); return picks.split('+').includes(parts[slot]) !== no; }), k = dress.unit, K = k / 1.18;
const ON = dress.joints.map(j => j.n).filter(n => n !== 'saber');
function dressed({ suit, over, colour, arms, guard, neck, veil }){
  const look = { jedi: { parts: { ...SUITS[suit], ...OVERS[over], arms, guard, neck }, palette: { ...CLOTHS[colour], ...PLATE[suit] } } }, parts = resolveLook(look).jedi.parts, robed = !!overOf(parts), hung = robed && neck === 'scarf'; let C = null, ends = [];
  const hard = [...armour.pieces, ...prizes.pieces].filter(p => goes(p.when, parts)).map(p => ({ ...p, name: `jedi__${p.mat}__${p.name}__torso`, mat: p.mat === 'cwmark' && !look.jedi.palette.cwmark ? 'clonewar' : p.mat, last: robed && /^guard/.test(p.when) })), pieces = [...dress.pieces.filter(p => goes(p.when, parts)), ...hard];
  const M = build({ ...dress, pieces }, look, { saber, worn(S, vis, all, made){          // (what hangs loose of a scarf lies on her clothes and plates, not on the scarf itself)
    const bones = all.filter((_, i) => dress.joints[i].n !== 'saber'), solid = pieces.flatMap((p, i) => /^(torso-armour|guard-battle)/.test(p.when) ? [made[i]] : []); C = makeClothes(outfitOf(parts), S, bones, vis);
    ends = looseEnds({ knot: neck === 'scarf' ? { ...prizes.knot[parts.torso === 'armour' ? 'armour' : 'tunic'], on: 'chest' } : veil && !hard.some(p => /throat/.test(p.name)) && { ...dress.veil[veil], on: 'head' }, parts, S, root: vis, bones, joint: n => ON.indexOf(n), on: veil ? C.outer.slice(0, 1) : [...C.outer, ...solid] }); return [...C.meshes, ...ends.map(E => E.mesh)].map(mesh => ({ mesh })); } }); M.cloth.push(...ends); C.wornOver();
  for (const m of [...M.last, ...hung ? ends.flatMap(E => [E.mesh, ...E.mesh.children]) : []]) if (m.userData.mergedHero || !m.isSkinnedMesh) m.material = strapped(m.material, C.pressed);          // (what lies on a robe is drawn a little nearer than it is, as in the game)
  for (const m of C.meshes) if (m.material.userData.robe > 0) for (const ink of m.children) if (ink.isMesh) ink.material = strapped(ink.material, -CLOTH.strapped - LINED);          // (the game's own ink goes round a robe a little nearer than its inside is drawn, and covers that: a black lining. Here it is drawn further off than the inside)
  // for her hair: all of it as it hangs on her at rest, in metres
  const lies = (P, T) => ({ P: Float32Array.from(P, x => x * k), T }), rest = [...C.first.map(d => lies(new Float32Array(d.first.slice(0, d.nv * 12)), d.index)), ...hard.map(p => lies(p.P, p.T))]; return { M, C, back: behind(rest), hood: over === 'up' || over === 'hood' ? rest[1].P : null };
}
let M = null, C = null, bones = [], on = null;

scene.background = new THREE.Color(0x8f969e); scene.fog = new THREE.Fog(0x8f969e, 13, 42); setSceneGlow(.8); sun.intensity = 2; hemi.color.setHex(0xb4c4dc); hemi.groundColor.setHex(0x8a7468); hemi.intensity = .8;          // (a clear day: a dark robe shows its folds)
const grid = document.createElement('canvas'); grid.width = grid.height = 256; { const c = grid.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#d3d6da'; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256); }
const tex = new THREE.CanvasTexture(grid); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(80, 80); tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: 0xb0a8a0, roughness: .95, map: tex })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

/* how she moves: each move her joints' turns at every 60th of a second; one goes over into the next, and into its own beginning, within a third of a second.
   `loose`: how much of the move's own looking about is left (stage.js live); `mood`: how her face is at rest in it */
const WAYS = { stand: { loose: .12, mood: ['warm', .3] }, walk: { loose: .5, mood: ['warm', .3] }, run: { loose: .5, mood: ['firm', .35] }, fight: { loose: .92, mood: ['firm', .9] } }, OVER = 20;
const moves = Object.fromEntries(Object.entries(dress.moves).map(([n, m]) => [n, { ...m, ...WAYS[n], name: n, root: raw(m.root), g: raw(m.g), q: Object.fromEntries(Object.entries(m.q).map(([j, q]) => [j, raw(q)])) }]));
const rest = dress.joints.map(q => Q(...q.rest)), joints = dress.joints.map((q, i) => ({ n: q.n, own: q.own, q: Q(), before: q.p < 0 ? Q() : rest[q.p].clone().invert(), after: rest[i] }));      // (q: the joint's own turn on M; before and after: what makes it hers)
const a = Q(), b = Q(), c = Q(), v = V(), S1 = V(), pos = V(), base = V(), hips = V(), gaze = { x: 0, y: 0 }, blows = [0, 0, 0];
let now = { m: moves.stand, t: 0 }, was = null, mix = 1, slow = false, wind = .05, air = V();
const at = (q, i, o) => o.set(q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3], q[i * 4]);
function turn(s, j, o){ const q = s.m.q[j]; if (!q) return o.identity(); const i = Math.min(Math.floor(s.t), s.m.n - 1), i2 = Math.min(i + 1, s.m.n - 1); at(q, i, o); return i2 > i && s.t > i ? o.slerp(at(q, i2, c), s.t - i) : o; }
const place = (s, A, d) => { const i = Math.min(Math.floor(s.t), s.m.n - 1), i2 = Math.min(i + 1, s.m.n - 1), f = s.t - i; return A[i * 3 + d] * (1 - f) + A[i2 * 3 + d] * f; }, pace = (s, d) => { const i = Math.min(Math.floor(s.t), s.m.n - 2); return s.m.g[i * 3 + 3 + d] - s.m.g[i * 3 + d]; };
function begin(m, t = 0){ was = now; now = { m, t }; mix = 0; }
const FROM = Math.atan2(-.85, .45), GALE = 36;          // (the slider's few hundredths are the breeze of the game's open worlds)
function step(dt){
  const f = dt * 60; now.t += f; if (was) was.t = Math.min(was.t + f, was.m.n - 1); mix = Math.min(mix + f / OVER, 1); if (mix >= 1) was = null; if (now.t >= now.m.n - 1 - OVER && !was) begin(now.m, now.m.lap ? now.t - now.m.lap : 0); const e = mix * mix * (3 - 2 * mix);
  for (const j of joints){ turn(now, j.n, a); if (was) a.slerp(turn(was, j.n, b), 1 - e); j.q.copy(a); }
  const mixed = get => was ? get(now) * e + get(was) * (1 - e) : get(now); hips.set(...[0, 1, 2].map(d => mixed(s => place(s, s.m.root, d)))); pos.x += mixed(s => pace(s, 0)) * f; pos.z += mixed(s => pace(s, 2)) * f;
  M.saberHand.visible = (e > .5 || !was ? now : was).m.armed; setBreeze(FROM, wind * GALE); stepWind(dt); windAt(base.x + pos.x, 1.6, base.z + pos.z, blows); air.fromArray(blows).multiplyScalar(K); lay(dt, mixed(s => s.m.loose));
}
/* the pose on both of them. Her face, blinks, breath and tail are worked out on her (stage.js live); how that turns her chest, neck and head goes back to the clothes */
const pose = f => { for (const j of joints) if (f.J[j.own]) f.J[j.own].quaternion.copy(j.before).multiply(j.q).multiply(j.after); f.J.hips.position.copy(hips).multiplyScalar(k); };
function lay(dt, loose){
  const f = H.figs[0], yaw = Math.atan2(Math.sin(eye.yaw), Math.cos(eye.yaw)), sees = now.m === moves.stand && Math.abs(yaw) < 1.05 ? 1 : 0, e = 1 - Math.exp(-dt * 5); gaze.x += (yaw * sees - gaze.x) * e; gaze.y += (-eye.up * sees - gaze.y) * e; const h = lim(gaze.x * .45, .3), n = lim(gaze.y * .3, .1);      // (standing, she looks at whoever stands before her, eyes first)
  for (const j of joints) M.J[j.n].quaternion.copy(j.q); M.J.hips.position.copy(hips); M.group.position.copy(pos); f.group.position.copy(pos);
  H.live(H.figs.indexOf(f), dt, { pose, loose, head: [n, h, 0], aim: [lim(gaze.x - h, .38) * .85, lim(gaze.y - n, .2) * .6], wind: air.toArray() }); for (const q of ['chest', 'neck', 'head']) M.J[q].quaternion.copy(f.J[q].quaternion); M.group.updateMatrixWorld(true);
}

/* other clothes or another hairstyle: made ready first, then they take the old ones' place. Under a raised hood her hair is swept back and pressed flat, and what hangs down is tucked in */
const want = { suit: 'tunic', over: 'robe', colour: 'sand', hair: 'tied', arms: 'sleeves', guard: 'none', neck: 'none' }, OFF = { arms: 'sleeves', guard: 'none', neck: 'none' }, TUCKED = ['tail', 'band']; let busy = null, worn = null;
const gone = o => { scene.remove(o); o.traverse(q => { if (q.isMesh && q.geometry) q.geometry.dispose(); }); };
async function change(){
  if (busy) return busy.again = true; busy = {}; do {
    busy.again = false; const { hair, neck, colour } = want, veil = neck === 'veil' ? hair === 'tied' ? 'over' : 'under' : '', now_ = { ...want, veil }, next = on && Object.keys(now_).every(n => n === 'hair' || on[n] === now_[n]) ? worn : dressed(now_); await H.load(D, { hair, veil, knot: next.hood ? '' : 'yes', colors: { skin: 0xe0ac86, hair: 0x3a2414, eyes: 0x5a4220, robe: CLOTHS[colour].robe } }, { back: next.back });          // (the veil is hers as her hair is: it goes with her face. Over hair that is swept back, under any other)
    const f = H.figs[H.figs.length - 1];
    if (next.hood){ for (const n of TUCKED) if (f.parts[n]) f.parts[n].visible = false; f.hang = null; f.pressed = pressHair(Object.values(f.parts).filter(m => m.isMesh && m.visible && HAIRS.includes(m.name)), next.hood); }
    if (next !== worn){ const old = M; worn = next; M = next.M; C = next.C; bones = dress.joints.filter(j => j.n !== 'saber').map(j => M.J[j.n]); scene.add(M.group); if (old) gone(old.group); } while (H.figs.length > 1) gone(H.figs.shift().group);
    on = now_; if (joints[0].q.lengthSq() && hips.y) for (let i = 30; i > 0; i--) lay(1 / 30, now.m.loose); if (hips.y) ask(1 / 60);
  } while (busy.again); busy = null;
}
const HAIRS = [...new Set(D.parts.filter(p => p.when).map(p => p.name))];

/* what her clothes are told: her joints in their own axes (metres, z up, facing -y), counted from `from` */
const where = (turns, places, from) => bones.forEach((o, i) => { o.matrixWorld.decompose(v, a, S1); turns[i * 4] = a.w; turns[i * 4 + 1] = a.x; turns[i * 4 + 2] = -a.z; turns[i * 4 + 3] = a.y; places[i * 3] = (v.x + base.x) * K - from.x; places[i * 3 + 1] = -(v.z + base.z) * K - from.y; places[i * 3 + 2] = v.y * K - from.z; });
function ask(dt){
  if (pos.length() > 40){ const was = M.group.matrixWorld.clone(); base.add(pos); v.copy(pos).negate(); pos.set(0, 0, 0); for (const o of [M.group, H.figs[0].group]){ o.position.copy(pos); o.updateMatrixWorld(true); } carryCloth(M, M.group, was); if (H.figs[0].hang) H.figs[0].hang.shift(v); }          // (she never gets far from the middle, where numbers are fine)
  C.tick(dt, 0, K, where, [0, 0]); if (M.cloth.length) stepCloth(M, dt, 0);
}
const ms = [], gaps = [];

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
  const e = 1 - Math.exp(-dt * 12); for (const n in eye) eye[n] += (to[n] - eye[n]) * e; const cy = Math.cos(eye.yaw), sy = Math.sin(eye.yaw), cu = Math.cos(eye.up), thin = auto && innerWidth <= 760, tall = thin ? 1.36 : 1, far = eye.far * tall, by = soft((3 - eye.far) / 1.5) * soft((eye.high - 1.6) / .5); H.figs[0].J.head.getWorldPosition(head);
  view.set(pos.x + cy * eye.side + (head.x - pos.x) * by, eye.high + (head.y + .07 - FACE) * by - (thin ? .06 * far : 0), pos.z - sy * eye.side + (head.z - pos.z) * by); camera.fov = FOV; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); camera.position.set(view.x + sy * cu * far, Math.max(.12, view.y + Math.sin(eye.up) * far), view.z + cy * cu * far); camera.lookAt(view);
  floor.position.set(Math.round(pos.x), 0, Math.round(pos.z)); tex.offset.set((base.x + floor.position.x) % 1, -(base.z + floor.position.z) % 1); sun.position.set(pos.x + LIGHT[0], LIGHT[1], pos.z + LIGHT[2]); sun.target.position.set(pos.x, 0, pos.z); sun.target.updateMatrixWorld();
}
/* the buttons */
const mark = (n, x) => { for (const o of document.querySelectorAll(`[data-${n}]`)) o.setAttribute('aria-pressed', String(o.dataset[n] === x)); }, each = (n, go) => document.querySelectorAll(`[data-${n}]`).forEach(o => o.addEventListener('click', () => { mark(n, o.dataset[n]); go(o.dataset[n]); }));
const marks = () => { for (const n of ['suit', 'over', 'colour', 'hair']) mark(n, want[n]); for (const o of document.querySelectorAll('[data-with]')){ const [n, x] = o.dataset.with.split(':'); o.setAttribute('aria-pressed', String(want[n] === x)); } }, put = q => { Object.assign(want, q); marks(); return change(); };
for (const o of document.querySelectorAll('[data-with]')) o.addEventListener('click', () => { const [n, x] = o.dataset.with.split(':'); put({ [n]: want[n] === x ? OFF[n] : x }).catch(e => say('That did not load: ' + e.message)); });          // (each of these on or off; a scarf and a veil take turns)
const press = name => { mark('move', name); H.rest(...moves[name].mood); begin(moves[name]); }; each('move', press); for (const n of ['suit', 'over', 'colour', 'hair']) each(n, x => { want[n] = x; change().catch(e => say('That did not load: ' + e.message)); });
$('wind').addEventListener('input', () => { wind = +$('wind').value / 100; }); $('slow').addEventListener('click', () => { slow = !slow; $('slow').setAttribute('aria-pressed', slow); });
$('face').addEventListener('click', () => { Object.assign(to, { far: 1.75, high: FACE, side: 0, up: .03 }); }); $('whole').addEventListener('click', () => { Object.assign(to, { far: FAR, high: MID, side: 0, up: .05 }); });
const middle = q => q.slice().sort((x, y) => x - y)[q.length >> 1];
setInterval(() => { if (ms.length > 20 && gaps.length){ $('ms').textContent = middle(ms).toFixed(1); $('fps').textContent = Math.round(1000 / middle(gaps)); } }, 400);

if (sun.target.parent !== scene) scene.add(sun.target); H.rest(...moves.stand.mood); await change().catch(e => { say('She could not be drawn here: ' + e.message); throw e; }); for (let i = 0; i < 40; i++) step(1 / 60); now.t = 0; ask(1 / 60); let last = 0, auto = true;
window.__page = { camera, composer, moves, step, ask, H, press, eye, to, renderer, armour, wearing: put, get M(){ return M; }, get C(){ return C; }, get on(){ return on; }, get ms(){ return ms; }, get done(){ return C.ready && !C.busy; }, set auto(x){ auto = x; }, set wind(x){ wind = x; }, look, draw: () => drawFrame(), take: () => true, shot(q = .9){ look(1); composer.render(); return el.toDataURL('image/jpeg', q); }, get pos(){ return pos; }, get now(){ return now; } };
const dt = gap => Math.max(1 / 240, Math.min(1 / 24, gap)) * (slow ? .2 : 1);
function go(t){
  requestAnimationFrame(go); if (!auto) return;          // (as in the game: her clothes are asked for the pose she is in, and the newest there are hang on her joints as they are now)
  const gap = Math.min(.1, (t - last) / 1000 || 1 / 60); last = t; gaps.push(gap * 1000); if (gaps.length > 60) gaps.shift(); step(dt(gap)); ask(dt(gap)); look(gap); drawFrame(); if (C.ms){ ms.push(C.ms); if (ms.length > 90) ms.shift(); } if ($('wait')) $('wait').remove(); ease();
}
/* a graphics card that can't keep up gets fewer pixels, as in the game */
let fine = renderer.getPixelRatio(), since = 0; function ease(){ if (++since < 90 || fine <= .75 || gaps.length < 60) return; if (middle(gaps) > 21){ fine = fine > 1 ? Math.max(1, fine * .75) : .75; renderer.setPixelRatio(fine); composer.setPixelRatio(fine); gaps.length = 0; } since = 0; }
requestAnimationFrame(go);

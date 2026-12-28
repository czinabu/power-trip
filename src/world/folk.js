// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* WHO LIVES OUT THERE, for a world with a `land` (data/lands.js): people on the roads past the edge, a caravan of pack beasts
   crossing the far flats, skiffs running with their dust behind them, dust devils, windmill sails, and the shadows of clouds.
   The people know a fight when it starts: they run for the end of the road, and drift back once it is quiet. All of it is past the
   edge or far out, seen and never touched: no collision, nothing here is a foe or a friend. It is drawn in instances, so a
   whole town pays for a dozen draws, and Low drops the far half of it. */
import * as THREE from 'three';
import { rand } from '../utils.js';
import { shared, enemies } from '../state.js';
import { LOOK } from '../engine/render-look.js';
import { qualityLevel } from '../engine/quality.js';
import { crowdOf, CELL, FOLK_CLIPS } from '../fx/crowd.js';
import { buildCivilian } from '../enemies/civilian.js';
import { farHaze, inkHull, toonUnique } from './ink.js';
import { bar, box, loft, rod, yard } from './craft/kit.js';
import { BRINE } from './salt.js';
import { saltY } from '../data/zone-orvane.js';

const PI = Math.PI, S = { on: false };
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- shapes ---------- */
/* a pack beast of the flats, 3 m at the hump: a shaggy barrel on splayed feet, a low heavy head with horns curled back, its load
   slung down both sides (a line of such beasts is how anything heavy has always crossed a desert out here) */
function beast(o){
  const Y = yard(17), L = o.load;
  Y.add(loft([{ z: -2.0, w: 0.45, h: 0.5, y: 1.75 }, { z: -1.4, w: 0.95, h: 0.95, y: 1.8 }, { z: 0.2, w: 1.05, h: 1.1, y: 1.95 }, { z: 1.3, w: 0.85, h: 0.95, y: 1.95 }, { z: 1.9, w: 0.5, h: 0.6, y: 1.9 }]), 'hide');
  Y.add(loft([{ z: -1.7, w: 0.9, h: 0.3, y: 1.15 }, { z: 0, w: 1.1, h: 0.35, y: 1.15 }, { z: 1.5, w: 0.85, h: 0.3, y: 1.2 }]), 'hair');                            // its fringe
  Y.add(loft([{ z: 1.6, w: 0.5, h: 0.6, y: 1.8 }, { z: 2.5, w: 0.42, h: 0.5, y: 1.5 }, { z: 3.2, w: 0.26, h: 0.3, y: 1.15 }]), 'hide');
  for (const s of [-1, 1]){
    Y.add(new THREE.TorusGeometry(0.42, 0.12, 6, 9, PI * 1.4).rotateY(PI / 2), 'horn', s * 0.5, 1.6, 2.35);
    for (const z of [-1.25, 1.1]) Y.add(new THREE.CylinderGeometry(0.24, 0.32, 1.3, 7), 'hair', s * 0.6, 0.65, z);
  }
  Y.add(box(2.5, 0.12, 1.7), 'cloth', 0, 2.98, -0.1); for (const s of [-1, 1]){ Y.add(box(0.1, 1.1, 1.7), 'cloth', s * 1.22, 2.45, -0.1); for (const z of [-0.6, 0.35]) Y.add(box(0.5, 0.8, 0.8), 'salt', s * 1.5, 2.25, z); }
  Y.add(box(1.2, 0.55, 1.2), 'salt', 0, 3.3, -0.1);
  return Y.bake({ hide: o.hide, hair: o.hair, horn: 0xd8c8b0, salt: L[0], cloth: L[1] });
}
/* a desert skiff: a long open deck a man's height off the ground, a rail, a fan at the stern, two riders and their cargo */
function skiff(){
  const Y = yard(23);
  Y.add(loft([{ z: -4.6, w: 0.9, h: 0.24 }, { z: -3.6, w: 1.25, h: 0.36 }, { z: 2.4, w: 1.2, h: 0.34 }, { z: 5.0, w: 0.35, h: 0.14, y: 0.3 }]), 'hull'); Y.add(box(1.5, 0.3, 6), 'dark', 0, -0.4, -0.6);
  for (const s of [-1, 1]){ Y.fine(bar([s * 1.15, 1.15, -3.4], [s * 1.0, 1.15, 2.6], 0.07), 'dark'); for (const z of [-3.4, -1.4, 0.6, 2.6]) Y.fine(bar([s * 1.15, 0.2, z], [s * 1.1, 1.15, z], 0.07), 'dark'); Y.add(rod(0.34, 0.42, 2.2, 8), 'trim', s * 1.5, 0, -3.4); }
  Y.add(new THREE.ConeGeometry(0.9, 2.4, 3).scale(0.12, 1, 1), 'hull', 0, 1.6, -4.3);
  Y.add(box(1.4, 0.9, 1.6), 'cargo', 0, 0.75, 0.9); for (const z of [-2.4, -0.9]){ Y.add(new THREE.CylinderGeometry(0.2, 0.34, 1.35, 7), 'robe', 0.2, 1.0, z); Y.add(new THREE.SphereGeometry(0.22, 7, 5), 'dark', 0.2, 1.85, z); }
  return Y.bake({ hull: 0xffffff, dark: 0x5a4a44, trim: 0xb0a8a0, cargo: 0xe8dcd0, robe: 0x8a7a68 });
}
const geos = new Map(), once = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };
// the body, and its outline: both are the same instances
function herdOf(B, n, legs){
  const paint = toonUnique(0xffffff); paint.vertexColors = true; const mat = farHaze(paint), ink = farHaze(inkHull(0.045, 40));
  const time = { value: 0 }, step = m => { if (!legs) return m; const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m = m.clone();   // the legs swing at the hip, opposite corners together
    m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.uniforms.uStep = time; sh.vertexShader = 'uniform float uStep;\n' + sh.vertexShader.replace('#include <project_vertex>', `
  if (position.y < 1.32){ float fall = 1.32 - position.y, a = sin(uStep + (position.x * position.z > 0.0 ? 0.0 : 3.14159) + float(gl_InstanceID) * 1.7) * 0.34; transformed.z += sin(a) * fall; transformed.y += (1.0 - cos(a)) * fall; }
#include <project_vertex>`); };
    m.customProgramCacheKey = () => key + '|legs'; return m; };
  const a = new THREE.InstancedMesh(B.geo, step(mat), n), b = new THREE.InstancedMesh(B.ink, step(ink), n); b.instanceMatrix = a.instanceMatrix; a.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for (const x of [a, b]){ x.frustumCulled = false; x.userData.keepGeo = true; } S.grp.add(a, b);
  return { im: a, time, set(i, x, y, z, yaw, s = 1, pitch = 0, bank = 0){ a.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(pitch, yaw, bank, 'YXZ')), _s.setScalar(s))); }, flush(){ a.instanceMatrix.needsUpdate = true; } };
}

/* DUST: one mesh of soft clumps that always face you: a skiff's wake, a dust devil's column */
function dustOf(n){
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aAt', at); g.setAttribute('aTint', tint);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 aAt, aTint; varying vec4 vT; varying vec2 vU; varying float vI;
void main(){ vT = aTint; vU = uv * 2.0 - 1.0; vI = float(gl_InstanceID); vec4 mv = viewMatrix * vec4(aAt.xyz, 1.0); mv.xy += position.xy * aAt.w; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec4 vT; varying vec2 vU; varying float vI;
void main(){ float a = atan(vU.y, vU.x), r = length(vU) * (1.0 + 0.1 * sin(a * 3.0 + vI) + 0.07 * sin(a * 5.0 - vI * 2.3)), k = 0.5 * smoothstep(1.0, 0.45, r) + 0.5 * smoothstep(0.86, 0.6, r);
  if (k < 0.01) discard; gl_FragColor = vec4(vT.rgb * (0.9 + 0.16 * vU.y), vT.a * k);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.userData.noAO = true; mesh.renderOrder = 2; S.grp.add(mesh);
  return { set(i, x, y, z, size, c, a){ at.setXYZW(i, x, y, z, size); tint.setXYZW(i, c.r, c.g, c.b, a); }, flush(){ at.needsUpdate = tint.needsUpdate = true; } };
}

/* the tall things of a backdrop, as circles, read before it is baked into one: what a skiff steers round */
export function noteTall(back){
  const out = [], b = new THREE.Box3();
  for (const o of back.children){ b.setFromObject(o); if (b.isEmpty() || b.max.y < 5 || b.max.y - b.min.y < 4) continue; out.push({ x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, r: Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) * 0.4 }); }
  return out;
}

export function clearFolk(){ if (S.crowds) for (const c of S.crowds) c.C.dispose(); LOOK[27] = 0; Object.assign(S, { on: false, grp: null, crowds: null, people: null, herd: null, skiffs: null, devils: null, sails: null, dust: null }); }

export function buildFolk(T, L, back, tall){
  const A = T.land; if (!A) return;
  const low = qualityLevel() === 'low', half = (A.inner || L.arena) / 2, halfZ = (A.inner || L.arenaZ || L.arena) / 2, grp = new THREE.Group(); grp.userData.noBake = grp.userData.noSolid = true; shared.arenaGroup.add(grp);
  const west = !!(A.open && A.open.includes('w'));
  Object.assign(S, { on: true, grp, A, t: rand(0, 500), half, halfZ, tall, alarm: 0, crowds: [], people: [], low, wind: T.ground ? T.ground.wind ?? 0.5 : 0.5 });
  BRINE.uBrineTop.value.set(T.sky.mid ?? T.sky.top); BRINE.uBrineLow.value.set(T.sky.horizon);
  LOOK[26] = 1 / 64; LOOK[27] = low ? 0 : A.clouds || 0;

  // THE PEOPLE: each look is one crowd (fx/crowd.js), its people dealt out to the roads in turn
  const F = A.folk;
  if (F){
    const n = Math.round(F.n * (low ? 0.6 : 1)), K = F.looks.length, C = F.looks.map((id, i) => ({ C: crowdOf(null, Math.ceil(n / K), { body: () => buildCivilian('townsfolk', i), id: 'folk' + i, cell: qualityLevel() === 'high' ? FINE : CELL.near, clips: FOLK_CLIPS }) }));
    for (const c of C) grp.add(c.C.group); S.crowds = C;
    const sides = ['w', 's', 'e', 'n'];
    for (let i = 0; i < n; i++){
      const side = sides[i % 4], pair = i % 8 >= 4 && i + 4 < n + 4, d = rand(8, 60);
      S.people.push({ c: C[i % K].C, i: Math.floor(i / K), side, d, u: (i & 1 ? 1 : -1) * rand(1.0, 3.6), way: Math.random() < 0.5 ? 1 : -1, st: pair ? 'stand' : 'walk', t: rand(3, 14), ph: Math.random(), pace: rand(0.92, 1.12), size: rand(0.95, 1.05), v: 0, yaw: null, nerve: rand(0, 1.2), far: rand(44, 78) });
    }
  }
  // THE CARAVAN, and the two who walk with it
  if (A.herd && !low){ const H = A.herd; S.herd = { ...herdOf(once('beast' + H.hide, () => beast(H)), H.n, true), n: H.n, s: rand(0, 1) }; const c = new THREE.Color(); for (let i = 0; i < H.n; i++) S.herd.im.setColorAt(i, c.setHex(0xffffff).lerp(new THREE.Color(H.load[1 + i % 2]), 0.14)); }
  // THE SKIFFS
  const nS = A.skiffs ? (low ? 1 : A.skiffs.n) : 0, nD = A.devils ? (low ? 1 : A.devils.n) : 0;
  if (nS){
    const K = A.skiffs, c = new THREE.Color(); S.skiffs = { ...herdOf(once('skiff', skiff), nS), list: [], c: new THREE.Color(K.plume) };
    for (let i = 0; i < nS; i++){ S.skiffs.im.setColorAt(i, c.setHex(K.hull[i % K.hull.length])); S.skiffs.list.push({ ...spotOut(west), yaw: rand(0, 6.28), v: rand(17, 24), to: spotOut(west), bank: 0, trail: [], drop: 0 }); }
  }
  if (nD){ S.devils = { list: [], c: new THREE.Color(A.devils.color) }; for (let i = 0; i < nD; i++) S.devils.list.push({ ...spotOut(west, 40, 170), to: spotOut(west, 40, 170), h: rand(16, 34), k: 0, t: rand(0, 8), ph: rand(0, 9) }); }
  if (nS || nD) S.dust = dustOf(nS * WAKE + nD * COLUMN);
  // THE SAILS: six triangles of cloth on a wheel
  addSails(back.userData.sails);
  updateFolk(0.016);
}
/* more tall things the skiffs steer round: [{ x, z, r }] */
export function steerRound(list){ if (S.on) S.tall = [...(S.tall || []), ...list]; }
/* the sails of the windmills at [{ x, y, z, ry, r }]: turned here, whoever built the mills (a backdrop, or an open zone's own: zones/orvane-sets.js) */
export function addSails(sails){
  if (!S.on) return; const grp = S.grp;
  if (sails && sails.length){
    const pos = [], add = (...p) => pos.push(...p.flat());
    for (let i = 0; i < 6; i++){ const a = i / 6 * PI * 2, b = a + 0.62, P = (q, r, z) => [Math.cos(q) * r, Math.sin(q) * r, z]; add(P(a, 0.12, 0), P(a, 1, 0), P(b, 0.8, -0.1)); add(P(a - 0.012, 0.0, 0.02), P(a - 0.012, 1.04, 0.02), P(a + 0.012, 1.04, 0.02)); add(P(a - 0.012, 0, 0.02), P(a + 0.012, 1.04, 0.02), P(a + 0.012, 0, 0.02)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const col = []; for (let i = 0; i < pos.length / 3; i++) col.push(...(i % 9 < 3 ? [0.86, 0.74, 0.62] : [0.2, 0.1, 0.07])); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = toonUnique(0xffffff); m.vertexColors = true; m.side = THREE.DoubleSide; const im = new THREE.InstancedMesh(g, farHaze(m), sails.length); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); grp.add(im); S.sails = { im, at: sails };
  }
}

const FINE = [0.054, 0.038];   // (how coarsely the people are thinned: they are seen from ten metres)
const WAKE = 16, COLUMN = 11;
// a spot out on the open flats: past the west side if that is where the town looks out, or anywhere round
function spotOut(west, a = 110, b = 260){
  for (let i = 0; i < 20; i++){
    const an = west ? PI + rand(-0.95, 0.95) : rand(0, PI * 2), r = S.half * (west ? 1.7 : 1.1) + rand(a, b), x = Math.cos(an) * r, z = Math.sin(an) * r;
    if (!S.tall.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 14)) return { x, z };
  }
  return { x: -S.half - 150, z: 0 };
}
const onRoad = (side, u, d) => side === 'w' ? [-S.half - d, u, -PI / 2] : side === 'e' ? [S.half + d, u, PI / 2] : side === 's' ? [u, S.halfZ + d, 0] : [u, -S.halfZ - d, PI];

export function updateFolk(dt){
  if (!S.on || !(dt > 0)) return;
  const t = S.t += dt; BRINE.uBrineT.value = t;
  LOOK[24] = t * 3.1 * Math.cos(S.wind); LOOK[25] = t * 3.1 * Math.sin(S.wind);

  // ---- the people ----
  S.alarm = enemies.length ? 7 : Math.max(0, S.alarm - dt);
  for (const c of S.crowds) c.C.step(dt);
  for (const p of S.people){
    let want = 0, clip = 'stand', turn = null;
    p.t -= dt;
    if (S.alarm > 0 && (p.nerve -= dt) < 0){                                           // off down the road, and down behind something at the end of it
      if (p.d < p.far){ want = 3.9; p.way = 1; } else clip = 'cower';
    } else if (S.alarm > 0) clip = 'look';
    else {
      if (p.nerve < 0) { p.nerve = rand(0.1, 1.2); p.st = 'walk'; p.way = -1; p.t = rand(10, 30); p.v = -rand(0, 3); }
      if (p.t <= 0){ p.st = p.st === 'walk' ? (Math.random() < 0.5 ? 'talk' : 'stand') : 'walk'; p.t = p.st === 'walk' ? rand(12, 40) : rand(4, 12); if (Math.random() < 0.4) p.way *= -1; }
      if (p.st === 'walk') want = 1.25 * p.pace; else { clip = p.st; turn = p.u > 0 ? PI / 2 : -PI / 2; }
      if (p.d > 92) p.way = -1; if (p.d < 6) p.way = 1;
    }
    p.v = p.v < 0 ? p.v + dt : p.v + (want - p.v) * Math.min(1, dt * 5);
    const v = Math.max(0, p.v); p.d += v * p.way * dt;
    const [x, z, out] = onRoad(p.side, p.u, p.d), face = turn != null ? out + turn * (p.side === 'w' || p.side === 's' ? 1 : -1) + PI : p.way > 0 ? out : out + PI;
    p.yaw = p.yaw == null ? face : p.yaw + wrap(face - p.yaw) * Math.min(1, dt * 6);
    if (v > 0.25){ clip = v > 2.2 ? 'hurry' : 'walk'; p.ph += v * dt / p.c.look.strides[clip]; } else p.ph += dt * 0.3;
    if (S.low && p.d > 60) p.c.hide(p.i); else p.c.set(p.i, x, -0.03, z, p.yaw, clip, p.ph, p.size);
  }
  for (const c of S.crowds) c.C.flush();

  // ---- the caravan: a long lazy line, across the open side and back, or round the map, nose to tail ----
  if (S.herd){
    const H = S.herd, ring = S.A.herd.ring, W = !!S.A.open, R = ring ? (ring[2] + ring[3]) / 2 : W ? 62 : S.half + 92; H.s = (H.s + dt * 1.15 / (R * PI * 2)) % 1; H.time.value = t * 2.3;
    for (let i = 0; i < H.n; i++){
      const a = -(H.s * PI * 2) + i * 10.5 / R, r = R + Math.sin(a * 7) * (W ? 2 : 9), kx = W ? 0.28 : 1, kz = W ? 1.5 : 1, x = ring ? ring[0] + Math.cos(a) * ring[2] : Math.cos(a) * r * kx - (W ? S.half + 122 : 0), z = ring ? ring[1] + Math.sin(a) * ring[3] : Math.sin(a) * r * kz;
      const hid = S.tall.some(q => Math.hypot(q.x - x, q.z - z) < q.r);
      H.set(i, x, Math.abs(Math.sin(t * 2.3 + i * 1.7)) * 0.07 - 0.05 + (ring ? saltY(x, z) : 0), z, ring ? Math.atan2(Math.sin(a) * ring[2], -Math.cos(a) * ring[3]) : Math.atan2(Math.sin(a) * kx, -Math.cos(a) * kz), hid ? 0 : 1.6 - (i === H.n - 1 ? 0.6 : 0));
    }
    H.flush();
  }

  // ---- the skiffs: from one far spot to the next, leaning into the turn, round whatever is in the way ----
  let k = 0; const D = S.dust;
  if (S.skiffs){
    const K = S.skiffs;
    K.list.forEach((s, i) => {
      if (Math.hypot(s.to.x - s.x, s.to.z - s.z) < 26) s.to = spotOut(!!S.A.open);
      let hx = s.to.x - s.x, hz = s.to.z - s.z; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l;
      for (const q of S.tall){ const dx = s.x - q.x, dz = s.z - q.z, d = Math.hypot(dx, dz) - q.r; if (d < 40){ const f = (1 - Math.max(0, d) / 40) * 2.4, sd = Math.sign(hx * dz - hz * dx) || 1; hx += (dx / (d + q.r + 1)) * f - sd * dz / (d + q.r + 1) * f * 0.5; hz += (dz / (d + q.r + 1)) * f + sd * dx / (d + q.r + 1) * f * 0.5; } }
      const near = Math.max(Math.abs(s.x) - S.half, Math.abs(s.z) - S.halfZ); if (near < 104){ const f = (104 - near) / 24; hx += s.x / 100 * f; hz += s.z / 100 * f; }
      if (S.A.inner && l > 1) { const q = Math.max(Math.abs(s.x), Math.abs(s.z)) - shared.arenaHalf + 40; if (q > 0){ hx -= s.x / 4000 * q; hz -= s.z / 4000 * q; } }   // (in a country you can cross, they keep to it)
      const w = Math.max(-0.8, Math.min(0.8, wrap(Math.atan2(hx, hz) - s.yaw) * 1.4)); s.yaw += w * dt; s.bank += (-w * 0.4 - s.bank) * Math.min(1, dt * 3);
      s.x += Math.sin(s.yaw) * s.v * dt; s.z += Math.cos(s.yaw) * s.v * dt;
      K.set(i, s.x, 1.15 + Math.sin(t * 1.9 + i) * 0.12 + (S.A.inner ? saltY(s.x, s.z) : 0), s.z, s.yaw, 1.15, 0, s.bank);
      if ((s.drop -= dt) <= 0){ s.drop = 0.16; s.trail.unshift({ x: s.x - Math.sin(s.yaw) * 5, z: s.z - Math.cos(s.yaw) * 5, t: 0 }); s.trail.length = Math.min(s.trail.length, WAKE); }
      for (let j = 0; j < WAKE; j++){ const q = s.trail[j]; if (!q){ D.set(k++, 0, -50, 0, 0, K.c, 0); continue; } q.t += dt; const a = q.t / (WAKE * 0.16); D.set(k++, q.x, 0.4 + a * 2.6, q.z, 1.8 + a * 6.5, K.c, Math.min(1, q.t * 8) * 0.55 * Math.max(0, 1 - a)); }
    });
    K.flush();
  }
  if (S.devils) for (const v of S.devils.list){
    v.t += dt; const life = 26, a = v.t % life / life; if (v.t > life){ v.t = 0; Object.assign(v, spotOut(!!S.A.open, 40, 170)); v.to = spotOut(!!S.A.open, 40, 170); v.h = rand(16, 34); }
    const l = Math.hypot(v.to.x - v.x, v.to.z - v.z) || 1; v.x += (v.to.x - v.x) / l * 3.2 * dt; v.z += (v.to.z - v.z) / l * 3.2 * dt;
    const up = Math.min(1, Math.sin(a * PI) * 2.2);
    for (let j = 0; j < COLUMN; j++){ const y = j / (COLUMN - 1), sp = t * (3.4 - y * 1.6) + j * 2.4, w = 0.5 + y * y * 3.4; D.set(k++, v.x + Math.cos(sp) * w * 0.7 + Math.sin(t * 0.5 + v.ph) * y * 5, y * v.h * up, v.z + Math.sin(sp) * w * 0.7, (2.6 + y * 6.5) * up, S.devils.c, 0.42 * up * (1 - y * 0.75)); }
  }
  if (D) D.flush();

  if (S.sails){ S.sails.at.forEach((q, i) => S.sails.im.setMatrixAt(i, _m.compose(_p.set(q.x, q.y, q.z), _q.setFromEuler(_e.set(0, q.ry, t * (0.5 + i * 0.07) + i, 'YXZ')), _s.setScalar(q.r)))); S.sails.im.instanceMatrix.needsUpdate = true; }
}

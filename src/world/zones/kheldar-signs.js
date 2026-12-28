// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SIGNS OF KHEL DAR: every lit sign in the city, worked out from its plan (zones/kheldar-plan.js), drawn in one go; and every one of them
   again, upside down in the wet street.
     signsOf(plan)   [{ x, y, z, w, h, yaw, cell, col, s }]: boards over the shops, blades hung out over the street, great ones up the towers
     layneon(G, …)   the signs, and their light lying on the ground. The second is a true mirror: each sign's foot and head are carried down
                     through the ground and back to the lens, so it slides under your feet as you walk the way a real one does
   The writing is nobody's: sixteen boards of made-up strokes, a cup, dice, a fish, an eye, painted once on a canvas */

import * as THREE from 'three';
import { rng } from '../shapes.js';
import { farHaze } from '../ink.js';
import { TOWER } from '../../data/zone-kheldar.js';

const PI = Math.PI, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const NEON = [0xff5a3c, 0xffb038, 0x2ee6c0, 0xff3f78, 0x58c8ff, 0xffe08a, 0x7dff9a];

/* ---------------- the boards ---------------- */
const CELLS = 4;   // a side
function glyph(c, R, x, y, s){   // one made-up letter in a square s across
  c.beginPath(); const p = () => [x + [0.14, 0.5, 0.86][R() * 3 | 0] * s, y + [0.12, 0.5, 0.88][R() * 3 | 0] * s];
  const n = 2 + (R() * 2 | 0); for (let i = 0; i < n; i++){ const [a, b] = p(); let [d, e] = p(); if (a === d && b === e) d = x + (1 - (d - x) / s) * s; if (R() < 0.6) (R() < 0.5 ? d = a : e = b); c.moveTo(a, b); c.lineTo(d, e); }
  if (R() < 0.34){ c.moveTo(x + s * 0.74, y + s * 0.5); c.arc(x + s * 0.5, y + s * 0.5, s * 0.24, 0, PI * 2); } c.stroke();
}
const PICS = [
  (c, s) => { c.moveTo(-0.3 * s, -0.2 * s); c.lineTo(-0.22 * s, 0.24 * s); c.lineTo(0.22 * s, 0.24 * s); c.lineTo(0.3 * s, -0.2 * s); c.closePath(); for (const k of [-0.12, 0.08]){ c.moveTo(k * s, -0.28 * s); c.quadraticCurveTo((k + 0.1) * s, -0.36 * s, k * s, -0.44 * s); } },   // a bowl, steaming
  (c, s) => { for (const [a, b] of [[-0.18, -0.14], [0.16, 0.14]]){ c.rect((a - 0.17) * s, (b - 0.17) * s, 0.34 * s, 0.34 * s); c.moveTo((a + 0.05) * s, b * s); c.arc(a * s, b * s, 0.05 * s, 0, PI * 2); } },   // dice
  (c, s) => { c.ellipse(-0.05 * s, 0, 0.28 * s, 0.17 * s, 0, 0, PI * 2); c.moveTo(0.2 * s, 0); c.lineTo(0.42 * s, -0.17 * s); c.lineTo(0.42 * s, 0.17 * s); c.closePath(); c.moveTo(-0.16 * s, -0.03 * s); c.arc(-0.19 * s, -0.03 * s, 0.03 * s, 0, PI * 2); },   // a fish
  (c, s) => { c.moveTo(-0.4 * s, 0); c.quadraticCurveTo(0, -0.36 * s, 0.4 * s, 0); c.quadraticCurveTo(0, 0.36 * s, -0.4 * s, 0); c.moveTo(0.13 * s, 0); c.arc(0, 0, 0.13 * s, 0, PI * 2); },   // an eye
];
let tex = null;
function boards(){
  if (tex) return tex; const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S * CELLS; const c = cv.getContext('2d'), R = rng(4477);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = '#fff';
  for (let k = 0; k < CELLS * CELLS; k++){
    const x = (k % CELLS) * S, y = (k / CELLS | 0) * S; c.save(); c.beginPath(); c.rect(x + 2, y + 2, S - 4, S - 4); c.clip();
    const frame = () => { c.lineWidth = 7; c.beginPath(); c.rect(x + 11, y + 11, S - 22, S - 22); c.stroke(); };
    if (k === 15){ c.fillRect(x, y, S, S); c.restore(); continue; }                                    // (all light: a bar, a lantern)
    if (k < 4){ frame(); c.lineWidth = 13; for (let i = 0; i < 4; i++) glyph(c, R, x + 26, y + 22 + i * 54, 50), glyph(c, R, x + 102, y + 22 + i * 54, 50), glyph(c, R, x + 178, y + 22 + i * 54, 50); }   // (stretched tall on a blade: three across reads as one)
    else if (k < 8){ c.lineWidth = 20; for (let i = 0; i < 4; i++) glyph(c, R, x + 20 + i * 56, y + 62, 48); c.lineWidth = 8; c.beginPath(); c.moveTo(x + 18, y + 30); c.lineTo(x + S - 18, y + 30); c.moveTo(x + 18, y + S - 30); c.lineTo(x + S - 18, y + S - 30); c.stroke(); for (let i = 0; i < 9; i++) glyph(c, R, x + 20 + i * 24, y + 148, 20); }
    else if (k < 12){ frame(); c.lineWidth = 14; c.save(); c.translate(x + S / 2, y + S / 2); c.beginPath(); PICS[k - 8](c, S * 0.84); c.stroke(); c.restore(); }
    else { c.lineWidth = 24; glyph(c, R, x + 34, y + 20, 188); if (k === 13) frame(); if (k === 14){ c.lineWidth = 9; c.beginPath(); c.arc(x + S / 2, y + S / 2, S * 0.44, 0, PI * 2); c.stroke(); } }
    c.restore();
  }
  tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; return tex;
}

/* ---------------- where they hang ---------------- */
let made = null;
export function signsOf(plan){
  if (made && made.plan === plan) return made.list; const out = [], R = rng(9091);
  const put = (x, y, z, w, h, yaw, cell, s = R()) => out.push({ x, y, z, w, h, yaw, cell, s, col: NEON[Math.floor(R() * NEON.length)] });
  for (const p of plan.pieces){
    if (p.t === 'block'){
      for (let i = 0; i < 4; i++){
        const [nx, nz] = SIDES[i], half = nx ? p.hz : p.hx, off = nx ? p.hx : p.hz, yaw = Math.atan2(nx, nz), at = (t, o) => [p.x + nx * (off + o) + nz * t, p.z + nz * (off + o) - nx * t];
        if (p.f >> i & 1){
          for (let k = 0, n = Math.max(1, Math.round(half * 2 / 5.4)); k < n; k++) if (R() < 0.68){ const w = Math.min(4.6, half * 2 / n - 0.7), [x, z] = at(-half + (k + 0.5) * half * 2 / n, 0.42); put(x, 4.45, z, w, 1.15, yaw, 4 + (R() * 4 | 0)); }
          // the blades: out over the pavement, one above another
          for (let y = 6.2; y < Math.min(p.h - 1.5, 26); ){ const h = 3 + R() * 6; if (y + h > p.h + 1) break; if (R() < 0.62){ const w = h * (0.26 + R() * 0.1), [x, z] = at((R() * 2 - 1) * (half - 0.5), 0.5 + w / 2); put(x, y + h / 2, z, w, h, yaw + PI / 2, R() < 0.75 ? R() * 4 | 0 : 15); } y += h * (0.45 + R() * 0.8); }
          if (R() < 0.3 && p.h > 12){ const s = Math.min(5, half * 1.1), [x, z] = at((R() - 0.5) * half * 0.7, 0.35); put(x, 7.5 + R() * (p.h - 12), z, s, s, yaw, 8 + (R() * 6 | 0)); }
        }
        // a tower's own: tall as a house, and meant for people on the far side of the river
        if (p.up && p.up.h > 40 && R() < 0.34){ const u = nx ? p.up.hz : p.up.hx, o = nx ? p.up.hx : p.up.hz, w = u * (0.9 + R() * 0.5), h = R() < 0.6 ? w * (2 + R()) : w, x = p.x + nx * (o + 0.5), z = p.z + nz * (o + 0.5); put(x, Math.max(p.h + h / 2 + 1, p.up.h - h / 2 - 3 - R() * 12), z, w, h, yaw, h > w * 1.5 ? R() * 4 | 0 : 8 + (R() * 6 | 0)); }
      }
    } else if ((p.t === 'shanty' || p.t === 'stack') && p.f && R() < 0.4){ const i = [0, 1, 2, 3].find(q => p.f >> q & 1), [nx, nz] = SIDES[i], off = nx ? p.hx : p.hz, w = 0.7 + R() * 0.7, h = p.t === 'stack' ? 2.2 : 1.6; put(p.x + nx * (off + 0.6), p.t === 'stack' ? 4.2 : 3.6, p.z + nz * (off + 0.6), w, h, Math.atan2(nx, nz) + PI / 2, R() * 4 | 0); }
    else if (p.t === 'odds'){ for (let i = 0; i < 16; i++){ const a = i / 16 * PI * 2; out.push({ x: p.x + Math.sin(a) * (p.r + 0.4), y: p.h + 4.6 + (i % 2) * 1.4, z: p.z + Math.cos(a) * (p.r + 0.4), w: 5, h: 8, yaw: a, cell: i % 2 ? 9 : 3, s: 0.2, col: i % 2 ? 0xffb038 : 0xff5a3c }); } }
  }
  // the lamps are in the puddles too, and the ship's
  for (const p of plan.pieces) if (p.t === 'lamp') out.push({ x: p.x, y: p.h + 0.2, z: p.z, w: 0.5, h: 0.6, yaw: 0, cell: 15, s: 0.2, col: 0xffc888, only: true });
  for (const s of [-1, 1]) out.push({ x: TOWER.x + s * 9, y: 60, z: TOWER.z + TOWER.hz + 0.6, w: 0.9, h: 96, yaw: 0, cell: 15, s: 0.2, col: 0xff4a38 });
  made = { plan, list: out }; return out;
}

/* ---------------- drawn ---------------- */
const uT = { value: 0 };
export const neonClock = (t) => { uT.value = t; };
const FLICK = `float flick(float s, float t){ float a = 1.0; if (s > 0.9) a = step(0.32, fract(sin(floor(t * 9.0) + s * 311.0) * 43758.5)) * 0.75 + 0.25; else if (s > 0.8) a = 0.62 + 0.38 * step(0.5, fract(t * 0.7 + s * 9.0)); return a; }\n`;
export function layNeon(G, list, { groundY = 0.035 } = {}){
  const map = boards(), col = new THREE.Color(), attrs = (geo, l) => { const a = new Float32Array(l.length * 4), b = new Float32Array(l.length * 4), c = new Float32Array(l.length * 4); l.forEach((s, i) => { a.set([s.x, s.y, s.z, s.yaw], i * 4); b.set([s.w, s.h, s.cell, s.s], i * 4); col.setHex(s.col); c.set([col.r, col.g, col.b, 1], i * 4); }); for (const [k, v] of [['aAt', a], ['aBoard', b], ['aCol', c]]) geo.setAttribute(k, new THREE.InstancedBufferAttribute(v, 4)); geo.instanceCount = l.length; return geo; };
  const inst = (src) => { const g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k of Object.keys(src.attributes)) g.setAttribute(k, src.attributes[k]); return g; };
  const shown = list.filter(s => !s.only);
  // the boards: a thin box, lit on both faces, so a blade reads from up the street and from down it
  const M = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  M.onBeforeCompile = sh => { sh.uniforms.uT = uT; sh.uniforms.uMap = { value: map };
    sh.vertexShader = 'attribute vec4 aAt, aBoard, aCol; varying vec2 vS; flat varying vec4 vC; flat varying float vFace, vCell; flat varying float vSeed;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 q = position * vec3(aBoard.xy, 1.0); float cs = cos(aAt.w), sn = sin(aAt.w); vec3 transformed = vec3(q.x * cs + q.z * sn, q.y, -q.x * sn + q.z * cs) + aAt.xyz; vS = position.xy + 0.5; if (normal.z < 0.0) vS.x = 1.0 - vS.x; vFace = abs(normal.z); vC = aCol; vCell = aBoard.z; vSeed = aBoard.w;`);
    sh.fragmentShader = 'uniform float uT; uniform sampler2D uMap; varying vec2 vS; flat varying vec4 vC; flat varying float vFace, vCell, vSeed;\n' + FLICK + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 uv = (vec2(mod(vCell, 4.0), 3.0 - floor(vCell / 4.0)) + clamp(vS, 0.01, 0.99)) / 4.0; float k = texture2D(uMap, uv).r, soft = texture2D(uMap, uv, 3.0).r, f = flick(vSeed, uT);
    vec3 lit = vCell > 14.5 ? vC.rgb * 0.72 : vC.rgb * (soft * 0.5 + k * 0.95) + vec3(k * k * 0.36); diffuseColor.rgb = vFace > 0.5 ? mix(vC.rgb * 0.05 + 0.012, lit * 1.25, max(k, soft * 0.5) * f) : vC.rgb * 0.16; }`); };
  M.customProgramCacheKey = () => 'kheldar-neon';
  const m = new THREE.Mesh(attrs(inst(new THREE.BoxGeometry(1, 1, 0.22)), shown), farHaze(M));
  // …and in the wet: from the ground point its foot is seen in, to the one its head is
  const W = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uT, uMap: { value: map }, uY: { value: groundY } },
    vertexShader: FLICK + `attribute vec4 aAt, aBoard, aCol; uniform float uT, uY; varying vec2 vS; flat varying vec4 vC; flat varying float vCell; varying vec3 vP;
void main(){ vec3 e = cameraPosition; float cs = cos(aAt.w), sn = sin(aAt.w), lo = max(0.05, aAt.y - aBoard.y * 0.62), hi = aAt.y + aBoard.y * 0.95, y = position.y > 0.0 ? hi : lo, eh = max(e.y - uY, 0.05);
  float w = max(aBoard.x * 1.25, 0.8); vec2 at = aAt.xz + vec2(cs, -sn) * position.x * w; vec2 to = normalize(aAt.xz - e.xz + 1e-4), side = vec2(to.y, -to.x); float face = abs(dot(vec2(cs, -sn), side)); at = aAt.xz + side * position.x * w * max(face, 0.3) * sign(dot(vec2(cs, -sn), side) + 1e-3);
  float t = eh / (eh + y); vec2 g = e.xz + (at - e.xz) * t; vS = position.xy + 0.5; vC = aCol; vCell = aBoard.z; float d = distance(e.xz, aAt.xz); vC.a = flick(aBoard.w, uT) * smoothstep(150.0, 40.0, d) * (1.0 - smoothstep(30.0, 90.0, aAt.y) * 0.6); vP = vec3(g.x, uY, g.y);
  gl_Position = vC.a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uT; varying vec2 vS; flat varying vec4 vC; flat varying float vCell; varying vec3 vP;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main(){ float wet = smoothstep(0.34, 0.66, ns(vP.xz * 0.32) * 0.65 + ns(vP.xz * 1.3) * 0.35), r = ns(vP.xz * 5.0 + uT * 1.3) - 0.5; vec2 s = vS + vec2(r * 0.16, r * 0.03); vec2 uv = (vec2(mod(vCell, 4.0), 3.0 - floor(vCell / 4.0)) + clamp(s, 0.06, 0.94)) / 4.0;
  float k = texture2D(uMap, uv, 4.2).r * 0.9 + texture2D(uMap, uv, 2.4).r * wet * 0.4, e = smoothstep(0.0, 0.42, vS.x + r * 0.16) * smoothstep(1.0, 0.58, vS.x + r * 0.16) * smoothstep(0.0, 0.16, vS.y) * smoothstep(1.0, 0.4, vS.y); gl_FragColor = vec4(vC.rgb * k * e * vC.a * (0.1 + wet * 0.5), 1.0); }` });
  const w = new THREE.Mesh(attrs(inst(new THREE.PlaneGeometry(1, 1, 1, 1)), list), W); w.renderOrder = 2;
  for (const [o, n] of [[m, 'kheldar-neon'], [w, 'kheldar-wet']]){ o.name = n; o.frustumCulled = false; Object.assign(o.userData, { noBake: true, passThrough: true, noOutline: true, noDetail: true, noSolid: true, noLens: true }); G.add(o); }
}

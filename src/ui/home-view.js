// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE PLACE BEHIND THE HERO on the home screen (data/home-view.js): a picture of it filmed in the game, laid over a relief of how
// far off everything in it is. So it costs one draw, and as the camera drifts the near ground slides past the far cliffs as it
// would in the place itself. Air drifts through it: motes on Tython, embers in the covert, rain on Kamino.
// ui/showcase.js stands the hero in it.

import * as THREE from 'three';
import { VIEWS, LENS, PLATE, DARK } from '../data/home-view.js';

const PICS = import.meta.glob('../assets/home/*.{webp,png}', { eager: true, query: '?inline', import: 'default' });
const pic = (name) => PICS[`../assets/home/${name}`];

/* DAY OR NIGHT, by the chapter each hero's story goes on with (ui/menus.js says which as the menu is drawn; null: none under way) */
const next = {};
export function homeChapter(hero, id){ next[hero] = id; }
export const homeNight = (hero) => !!next[hero] && DARK[hero].includes(next[hero]);

/* the picture is already as the screen shows it, and everything on the stand goes through the lens's own tone curve (three's ACES,
   engine/renderer.js): so it is taken back through the curve first, and comes out the other side as it was filmed */
const BACK = `
  vec3 uncurve(vec3 y){
    vec3 v = clamp(mat3(0.64304, 0.05927, 0.00596, 0.31119, 0.93144, 0.06393, 0.04578, 0.00929, 0.93012) * y, 0.0, 0.97);
    vec3 a = v * 0.983729 - 1.0, b = v * 0.4329510 - 0.0245786, c = v * 0.238081 + 0.000090537;
    vec3 q = (-b - sqrt(max(b * b - 4.0 * a * c, 0.0))) / (2.0 * a);
    return max(mat3(1.76474, -0.14703, -0.03634, -0.67578, 1.16025, -0.16244, -0.08896, -0.01322, 1.19877) * q, 0.0) * 0.6;
  }`;

const RIM = 0.9;   // past its edges the picture is drawn out this much further (× its size), for a screen wider than it is
function relief(depth, floor){
  const { cols, rows, over, wide, x: at, near } = PLATE, T = Math.tan(LENS.fov * Math.PI / 360) * over;
  const eye = new THREE.Vector3(0, LENS.eye, LENS.back), turn = new THREE.Matrix4().lookAt(eye, new THREE.Vector3(0, LENS.look, 0), new THREE.Vector3(0, 1, 0));
  const nx = cols + 2, ny = rows + 2, pos = new Float32Array(nx * ny * 3), uv = new Float32Array(nx * ny * 2), idx = [], v = new THREE.Vector3();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){
    const c = Math.min(cols - 1, Math.max(0, i - 1)), r = Math.min(rows - 1, Math.max(0, j - 1)), n = j * nx + i;
    const u = (c + 0.5) / cols, w = (r + 0.5) / rows, out = i === 0 ? -RIM : i === nx - 1 ? RIM : 0, up = j === 0 ? -RIM : j === ny - 1 ? RIM : 0;
    const z = near * 255 / Math.max(depth[r * cols + c], 0.5);
    v.set(((u + out) - at) * 2 * T * wide, (1 - 2 * (w + up)) * T, -1).multiplyScalar(z).applyMatrix4(turn).add(eye);
    pos[n * 3] = v.x; pos[n * 3 + 1] = v.y + floor; pos[n * 3 + 2] = v.z; uv[n * 2] = u; uv[n * 2 + 1] = 1 - w;
    if (i < nx - 1 && j < ny - 1) idx.push(n, n + nx, n + 1, n + 1, n + nx, n + nx + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

const load = (name) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('no picture ' + name)); im.src = pic(name); });
const SMOOTH = 4;   // cells, to either side
function readDepth(im){
  const c = document.createElement('canvas'); c.width = PLATE.cols; c.height = PLATE.rows;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, out = new Uint8Array(c.width * c.height);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4];
  // smoothed, so a rail or a cliff's edge leans a little as the camera drifts, and never tears off what is behind it
  let from = out; const { cols, rows } = PLATE;
  for (const step of [1, cols, 1, cols]){
    const to = new Float32Array(out.length), len = step === 1 ? cols : rows;
    for (let i = 0; i < out.length; i++){
      const at = step === 1 ? i % cols : Math.floor(i / cols); let sum = 0;
      for (let k = -SMOOTH; k <= SMOOTH; k++) sum += from[i + (Math.min(len - 1, Math.max(0, at + k)) - at) * step];
      to[i] = sum / (SMOOTH * 2 + 1);
    }
    from = to;
  }
  return from;
}

/* the air: how many, how fast (m/s: across, up), how big; drawn round the hero, some of it nearer than they are */
const AIR = {
  motes:  { n: 70, wind: [0.12, 0.05], sway: 0.35, size: 0.02, glow: 0.8 },
  embers: { n: 60, wind: [0.3, 0.42], sway: 0.3, size: 0.02, glow: 1.6 },
  rain:   { n: 260, wind: [-0.9, -11], sway: 0, size: 0.006, long: 0.42, glow: 0.35 },
};
const BOX = [9, 4.4, 9];   // m: across, up, deep
function buildAir(kind, floor){
  const A = AIR[kind], pos = new Float32Array(A.n * 12), side = new Float32Array(A.n * 8), idx = [];
  let s = 41; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < A.n; i++){
    const p = [rnd(), rnd(), rnd()];
    for (let k = 0; k < 4; k++){ pos.set(p, (i * 4 + k) * 3); side.set([k & 1 ? 1 : -1, k & 2 ? 1 : -1], (i * 4 + k) * 2); }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('side', new THREE.BufferAttribute(side, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, col: { value: new THREE.Color() }, k: { value: 0 } },
    vertexShader: `uniform float t; attribute vec2 side; varying vec2 vS; varying float vA;
      void main(){
        vec3 b = vec3(${BOX.map(v => v.toFixed(1)).join(', ')}), p = position; float own = fract(p.x * 91.7 + p.z * 37.3);
        p.xy = fract(p.xy + vec2(${A.wind[0].toFixed(2)}, ${A.wind[1].toFixed(2)}) * (0.6 + 0.8 * own) * t / b.xy);
        vec3 w = vec3((p.x - 0.5) * b.x, p.y * b.y + ${floor.toFixed(2)}, p.z * b.z - 5.0);
        w.xz += ${A.sway.toFixed(2)} * vec2(sin(t * (0.3 + own * 0.5) + own * 40.0), cos(t * (0.25 + own * 0.4) + own * 23.0));
        vec4 mv = viewMatrix * vec4(w, 1.0);
        ${A.long ? `vec2 fall = normalize(vec2(${A.wind[0].toFixed(2)}, ${A.wind[1].toFixed(2)})); mv.xy += fall * side.y * ${(A.long / 2).toFixed(3)} + vec2(-fall.y, fall.x) * side.x * ${A.size.toFixed(4)};`
                 : `mv.xy += side * ${A.size.toFixed(4)} * (0.6 + own);`}
        vS = side; vA = smoothstep(0.0, 0.12, p.y) * smoothstep(1.0, 0.82, p.y) * smoothstep(0.0, 0.1, p.x) * smoothstep(1.0, 0.9, p.x) * (0.45 + 0.55 * sin(own * 50.0 + t * (0.5 + own)));
        ${A.long ? 'vA = 0.5 + 0.5 * own;' : ''}
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 col; uniform float k; varying vec2 vS; varying float vA;
      void main(){ float r = ${A.long ? 'max(abs(vS.x), 0.0)' : 'length(vS)'}; float a = max(0.0, 1.0 - r) ${A.long ? '* (1.0 - abs(vS.y))' : ''}; gl_FragColor = vec4(col * max(vA, 0.0) * a * k * ${A.glow.toFixed(2)}, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  m.frustumCulled = false;
  return m;
}

/* floor: how high the ground under the hero is on the stand. → { ready, show, step, rest } */
export function buildHomeView(stage, floor, renderer){
  const group = new THREE.Group(), views = {}; stage.add(group);
  let on = null, was = null, fade = 1;
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const hero of Object.keys(VIEWS)){
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, a: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }',   // (as far off as the lens can see, however far that is)
      fragmentShader: `uniform sampler2D map; uniform float a; varying vec2 vUv;${BACK}\n void main(){ gl_FragColor = vec4(min(uncurve(texture2D(map, vUv).rgb) / ${renderer.toneMappingExposure.toFixed(3)}, 1.3), a); }`,
      blending: THREE.CustomBlending, depthTest: false, depthWrite: false, side: THREE.DoubleSide,   // (not `transparent`: it has to be drawn before the figure, with the solid things)
    }));
    mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.visible = false;
    const air = buildAir(VIEWS[hero].air, floor); air.visible = false;
    group.add(mesh, air); views[hero] = { mesh, air, tex: {}, night: null };
  }
  const wear = (hero) => {   // the picture for the hour it is there
    const V = views[hero], n = homeNight(hero);
    if (V.night === n || !V.tex.day) return;
    V.night = n; V.mesh.material.uniforms.map.value = n ? V.tex.night : V.tex.day; V.air.material.uniforms.col.value.setHex(VIEWS[hero][n ? 'night' : 'day'].air);
  };
  const ready = Promise.all(Object.keys(VIEWS).map(async (hero) => {
    const [day, night, depth] = await Promise.all(['day.webp', 'night.webp', 'depth.png'].map(f => load(`${hero}-${f}`))), V = views[hero];
    V.mesh.geometry.dispose(); V.mesh.geometry = relief(readDepth(depth), floor);
    for (const [k, im] of [['day', day], ['night', night]]){ const t = V.tex[k] = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; }
    wear(hero);
  }));
  return {
    ready,
    group,
    textures: () => Object.values(views).flatMap(v => Object.values(v.tex)),
    light: (hero) => VIEWS[hero][homeNight(hero) ? 'night' : 'day'],
    still,
    seen: () => on && views[on].mesh.visible,
    show(hero, now){ if (hero === on) return; was = now ? null : on; on = hero; fade = now ? 1 : 0; },
    step(t, dt, swap){   // (swap: seconds a change of hero takes)
      fade = Math.min(1, fade + dt / swap);
      for (const h in views){
        const V = views[h], k = h === on ? fade : h === was && fade < 1 ? 1 : 0;
        wear(h);
        V.mesh.visible = k > 0 && !!V.tex.day; V.air.visible = V.mesh.visible && h === on;
        V.mesh.renderOrder = h === on ? -9 : -10;
        V.mesh.material.uniforms.a.value = k; V.air.material.uniforms.k.value = k; if (!still) V.air.material.uniforms.t.value = t % 3600;
      }
    },
  };
}

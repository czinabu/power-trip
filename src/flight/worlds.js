// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE WORLDS AS SEEN FROM SPACE (data/flight.js FROM_SPACE), and the sky behind them. A world's ground, its clouds and the
   nebula are each worked out once on the graphics card, into a picture wrapped round a ball, so flying past one costs no
   more than a painted ball: only its light (the day, the night, the air at its edge) is worked out as you look. */

import * as THREE from 'three';
import { renderer } from '../engine/renderer.js';

const NOISE = `
  float h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);
    return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y), mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 7; i++){ s += a * n3(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
  float ridge(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++){ s += a * (1.0 - abs(2.0 * n3(p) - 1.0)); p = p * 2.07 + 9.3; a *= 0.5; } return s; }`;
const AROUND = 'float lon = vUv.x * 6.2831853, lat = (vUv.y - 0.5) * 3.14159265; vec3 d = vec3(-cos(lon) * cos(lat), sin(lat), sin(lon) * cos(lat));';   // (as three.js wraps a ball)

const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene().add(quad), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
function bake(w, body, uniforms, half = false){
  const rt = new THREE.WebGLRenderTarget(w, w / 2, { depthBuffer: false, type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const mat = quad.material = new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 vUv;\n' + NOISE + body });
  const was = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(qs, qc); renderer.setRenderTarget(was); mat.dispose();
  return rt;
}

const KIND = { sea: 0, land: 1, ice: 2, dust: 3, fire: 4, storm: 5, rock: 6 };
// (colours are kept as their square roots, so a byte a channel holds the dark ones)
const GROUND = `
  uniform vec3 c0, c1, c2, c3; uniform float kind, seed, share; uniform vec3 cc;
  void main(){ ${AROUND}
    vec3 p = d * 2.1 + seed; vec3 w = vec3(fbm(p + 3.1), fbm(p + 7.7), fbm(p + 1.9)) - 0.5;
    float h = fbm(p + w * 1.5), fine = fbm(d * 13.0 + seed + w * 2.0), rg = ridge(d * 4.2 + seed + w), hot = 0.0, wet = 0.0; vec3 c;
    if (kind < 1.5){ float sea = kind < 0.5 ? 0.565 : 0.485, e = h + (fine - 0.5) * 0.1 - sea; wet = 1.0 - smoothstep(-0.004, 0.004, e);
      vec3 land = mix(c1, c2, smoothstep(0.0, 0.11, e + (fine - 0.5) * 0.09)); land = mix(land, c3, smoothstep(0.62, 0.78, rg) * smoothstep(0.05, 0.13, e));
      c = mix(land * (0.8 + 0.4 * fine), mix(c0 * 0.62, c0 * 1.25, smoothstep(-0.14, 0.0, e)), wet); }
    else if (kind < 2.5){ float crack = smoothstep(0.7, 0.8, ridge(d * 6.0 + seed + w * 1.6)); c = mix(c1, c2, smoothstep(0.38, 0.6, h)); c = mix(c, c3, smoothstep(0.5, 0.66, fine)); c = mix(c, c0, crack * 0.8); }
    else if (kind < 3.5){ float dune = 0.5 + 0.5 * sin((d.y * 34.0 + w.x * 26.0 + fine * 6.0)); c = mix(c0, c1, smoothstep(0.33, 0.47, h)); c = mix(c, c2, smoothstep(0.45, 0.6, h + (fine - 0.5) * 0.2)); c = mix(c, c3, smoothstep(0.66, 0.8, rg) * 0.7); c *= 0.9 + 0.12 * dune + 0.25 * (fine - 0.5);
      float gash = smoothstep(0.745, 0.8, ridge(d * 2.6 + seed * 1.7 + w * 0.8)); c = mix(c, c0 * 0.5, gash * 0.75); }
    else if (kind < 4.5){ c = mix(c1, c2, smoothstep(0.4, 0.6, h)); c = mix(c, c3, smoothstep(0.55, 0.7, fine)); hot = smoothstep(0.7, 0.8, ridge(d * 4.6 + seed + w * 1.4)) * smoothstep(0.62, 0.42, h) + smoothstep(0.4, 0.32, h) * (0.35 + 0.65 * fine); hot = clamp(hot, 0.0, 1.0); c = mix(c, c0, hot); }
    else if (kind < 5.5){ float b = d.y * 7.0 + w.x * 5.0 + w.y * 3.0, s = 0.5 + 0.5 * sin(b * 2.0 + fine * 2.0); c = mix(c0, c1, s); c = mix(c, c2, smoothstep(0.5, 0.64, fbm(vec3(d.x * 2.5, d.y * 9.0, d.z * 2.5) + seed + w * 2.4))); c = mix(c, c3, smoothstep(0.58, 0.7, fine) * 0.55); wet = 0.5; }
    else { c = mix(c0, c1, smoothstep(0.35, 0.55, h)); c = mix(c, c2, smoothstep(0.48, 0.6, fine)); c = mix(c, c3, smoothstep(0.7, 0.8, rg) * 0.6);
      for (int i = 0; i < 3; i++){ float f = 5.0 + float(i) * 6.0; vec3 q = d * f + seed * 2.0, g = floor(q); float best = 9.0; for (int a = -1; a < 2; a++) for (int b = -1; b < 2; b++) for (int e = -1; e < 2; e++){ vec3 o = g + vec3(a, b, e); best = min(best, length(q - o - vec3(h3(o), h3(o + 5.0), h3(o + 9.0))) / (0.25 + 0.5 * h3(o + 2.0))); }
        c *= 1.0 - 0.35 * smoothstep(0.75, 0.3, best); c += c1 * 0.5 * smoothstep(0.12, 0.0, abs(best - 0.85)); } }
    gl_FragColor = vec4(sqrt(max(c, 0.0)), kind > 3.5 && kind < 4.5 ? 0.5 + hot * 0.5 : wet * 0.45); }`;
const CLOUD = `
  uniform float seed, share, storm;
  void main(){ ${AROUND}
    vec3 p = d * vec3(2.4, 3.8, 2.4) + seed * 1.3, w = vec3(fbm(p + 2.2), fbm(p + 8.1), fbm(p + 5.5)) - 0.5;
    for (int i = 0; i < 4; i++){ vec3 e = normalize(vec3(sin(seed * 3.1 + float(i) * 2.4), sin(seed + float(i) * 4.7) * 0.6, cos(seed * 2.3 + float(i) * 2.4))); float r = distance(d, e), k = exp(-r * r * 22.0) * (0.6 + storm * 2.6), s = sin(k * 5.0), c = cos(k * 5.0); vec3 q = d - e; d = e + q * c + cross(e, q) * s; }   // (storms turn what is round them)
    float n = fbm(d * vec3(2.6, 4.6, 2.6) + seed + w * 2.3), f = fbm(d * 11.0 + seed + w * 3.0);
    float a = smoothstep(0.74 - share * 0.5, 0.92 - share * 0.42, n + (f - 0.5) * 0.34 + 0.08);
    gl_FragColor = vec4(a, f, n, 1.0); }`;
const NEBULA = `
  uniform vec3 a, b; uniform float seed;
  void main(){ ${AROUND}
    vec3 p = d * 1.7 + seed, w = vec3(fbm(p), fbm(p + 4.4), fbm(p + 9.2)) - 0.5;
    float n = fbm(p * 1.3 + w * 2.6), m = fbm(p * 1.1 + 21.0 - w * 2.0), v = fbm(d * 5.0 + seed + w * 3.0);
    float lane = exp(-pow(dot(d, normalize(vec3(0.25, 1.0, -0.35))) * 3.4 + w.x * 1.1, 2.0));                 // the galaxy itself, edge on
    vec3 c = a * pow(smoothstep(0.42, 0.78, n), 1.7) * 0.3 + b * pow(smoothstep(0.44, 0.8, m), 1.8) * 0.26;
    c += mix(a, vec3(1.0, 0.86, 0.7), 0.55) * lane * smoothstep(0.32, 0.72, v) * 0.2; c *= 1.0 - 0.72 * smoothstep(0.5, 0.66, fbm(d * 3.4 + seed * 2.0 + w * 2.5)) * (0.4 + 0.6 * lane);
    gl_FragColor = vec4(c + a * 0.012, 1.0); }`;

const col = (h) => new THREE.Color(h), U = (o) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
export const seedOf = (id) => [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 7) / 9.97;

/* the nebula: a ball to stand inside */
export function buildSky(id, F, wide){
  const rt = bake(wide, NEBULA, U({ a: col(F.sky[0]), b: col(F.sky[1]), seed: seedOf(id) }), true);
  const m = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 32), new THREE.MeshBasicMaterial({ map: rt.texture, side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: true, fog: false }));
  m.renderOrder = -10; m.frustumCulled = false; m.userData.drop = () => { rt.dispose(); m.geometry.dispose(); m.material.dispose(); };
  return m;
}

/* a world: a group at its own middle, r across its radius. step(dt) turns it */
export function buildWorld(id, F, r, sun, wide, ringed){
  const g = new THREE.Group(), seed = seedOf(id), junk = [];
  const ground = bake(wide, GROUND, U({ c0: col(F.c[0]), c1: col(F.c[1]), c2: col(F.c[2]), c3: col(F.c[3]), kind: KIND[F.kind], seed }));
  const cloud = bake(wide, CLOUD, U({ seed, share: F.cloud[1], storm: F.kind === 'storm' ? 1 : 0 })); junk.push(ground, cloud);
  const uni = U({ ground: ground.texture, cloud: cloud.texture, sun, air: col(F.air), cloudC: col(F.cloud[0]), share: F.cloud[1] > 0 ? 1 : 0, fire: F.kind === 'fire' ? 1 : 0, drift: 0, flash: 0, t: 0, texel: new THREE.Vector2(1 / wide, 2 / wide) });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 128, 80), new THREE.ShaderMaterial({ uniforms: uni,
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vP; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: NOISE + `
      uniform sampler2D ground, cloud; uniform vec3 sun, air, cloudC; uniform float share, fire, drift, flash, t; uniform vec2 texel; varying vec2 vUv; varying vec3 vN, vP;
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vP); vec4 s = texture2D(ground, vUv); vec3 c = s.rgb * s.rgb; vec2 cu = vUv + vec2(drift, 0.0);
        float hot = fire * max(0.0, s.a - 0.5) * 2.0, wet = fire > 0.5 ? 0.0 : s.a / 0.45;
        // the ground's own relief: how the light falls across a change in it
        float e = dot(texture2D(ground, vUv + texel * 1.5).rgb - texture2D(ground, vUv - texel * 1.5).rgb, vec3(0.6));
        float l = dot(n, sun), day = smoothstep(-0.12, 0.42, l + e * 0.35 * (1.0 - wet));
        float a = texture2D(cloud, cu).r * share, sh = texture2D(cloud, cu + vec2(0.0035, 0.002)).r * share;
        c *= 1.0 - 0.45 * sh; vec3 lit = c * (day * 1.16 + 0.01);
        lit += vec3(1.0, 0.93, 0.8) * wet * pow(max(0.0, dot(reflect(-sun, n), v)), 38.0) * 0.55 * (1.0 - a);
        lit = mix(lit, cloudC * (day * 0.84 + 0.012) * (0.6 + 0.4 * texture2D(cloud, cu).g * 2.0), a * 0.94);
        lit += vec3(1.0, 0.3, 0.06) * hot * (1.0 - a * 0.8) * (1.1 + 0.4 * sin(t * 0.7 + vUv.x * 60.0));
        float rim = pow(1.0 - max(0.0, dot(n, v)), 2.6), dusk = smoothstep(-0.3, 0.3, l);
        lit = mix(lit, air * dusk * 1.15, clamp(rim * 0.85, 0.0, 1.0) * dusk); lit += vec3(1.0, 0.42, 0.18) * smoothstep(0.2, 0.0, abs(l - 0.05)) * 0.05 * (1.0 + share);
        if (flash > 0.0){ float b = floor(t * 3.0); vec3 q = normalize(vec3(h3(vec3(b, 1.0, 2.0)), h3(vec3(b, 5.0, 3.0)), h3(vec3(b, 8.0, 4.0))) - 0.5); lit += air * exp(-pow(distance(n, q) * 7.0, 2.0)) * a * flash * step(0.5, h3(vec3(b, 3.0, 9.0))) * fract(-t * 3.0) * 1.6; }
        gl_FragColor = vec4(lit, 1.0);
        #include <tonemapping_fragment>
      }` }));
  const tilt = new THREE.Group(); tilt.rotation.z = 0.35; tilt.add(ball); g.add(tilt); junk.push(ball.geometry, ball.material);
  // the air, standing off its edge
  const halo = new THREE.Mesh(new THREE.SphereGeometry(r * 1.045, 96, 48), new THREE.ShaderMaterial({ uniforms: { sun: uni.sun, air: uni.air, k: { value: F.kind === 'rock' ? 0.35 : 1 } }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 vN, vP; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'uniform vec3 sun, air; uniform float k; varying vec3 vN, vP; void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vP); float e = max(0.0, -dot(n, v)); gl_FragColor = vec4(air * pow(clamp(e * 3.2, 0.0, 1.0), 2.4) * smoothstep(-0.35, 0.45, dot(n, sun)) * k * 0.9, 1.0); }' }));
  g.add(halo); junk.push(halo.geometry, halo.material);
  if (ringed){
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1; const x = cv.getContext('2d'), im = x.createImageData(512, 1), c = col(F.c[3]);
    for (let i = 0; i < 512; i++){ const q = i / 511, a = Math.max(0, Math.sin(q * 41 + seed) * 0.3 + Math.sin(q * 97) * 0.2 + 0.45) * Math.min(1, q * 9, (1 - q) * 5) * (Math.abs(q - 0.62) < 0.03 ? 0.1 : 1); im.data.set([c.r * 255, c.g * 255, c.b * 255, a * 200], i * 4); }
    x.putImageData(im, 0, 0); const tex = new THREE.CanvasTexture(cv), geo = new THREE.RingGeometry(r * 1.35, r * 2.15, 160, 1), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) / r - 1.35) / 0.8, 0.5);
    const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); ring.rotation.set(-1.25, 0.25, 0); g.add(ring); junk.push(tex, geo, ring.material);
  }
  const lit = F.flash && !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  return { g, step(dt){ uni.t.value += dt; uni.drift.value += dt * 0.0006; ball.rotation.y += dt * 0.0015; uni.flash.value = lit ? 1 : 0; }, drop(){ g.removeFromParent(); for (const j of junk) j.dispose(); } };
}

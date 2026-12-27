// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A PORTRAIT FOR THE LOADING SCREEN: a hero in the look they wear, lit by the loading blade. The set pictures in
// src/assets/boot are taken by this too (tools/shots/boot-art.mjs): run that again after a change here or to the models.
//
//   dark   the figure as a black shape with a cold edge of light behind it (its outline is the picture's alpha)
//   lit    the light the loading blade throws up on them, white on black: styles/boot.css tints it and adds it on top

import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { renderer } from '../engine/renderer.js';
import { photograph } from './showcase.js';

// The figure's square is the head and chest. The picture is that with room round it, in shares of the square:
// a shoulder guard, a sleeve, a jetpack's wings, a banner on its pole all reach past it (styles/boot.css .bt-fig lays it out:
// change one and change the other, and FRAME in index.html, so that pictures kept from before are taken again)
const SIDE = 0.175, OVER = 0.35, WHOLE = 1 + OVER;
const DRAWN = 1600, SIZE = 1080;   // px, square: as drawn, and as kept (on LOW graphics, a SMALL share of both: the smoothing keeps its reach)
const SMALL = 0.65;
const VIEW = { on: 'head', off: [0, -0.02, 0], turn: 0, high: -0.06, tall: 0.96 };
// soft: how far the surfaces' slopes are smoothed (px) · shine: how much bare metal gleams · top: the brightest band, held back
// on white plate · gain: how much light in all
const HOW = { jedi: { soft: 2, shine: 0, top: 0.56, gain: 1.5 }, mando: { soft: 2, shine: 1, top: 0.56, gain: 1.1 }, trooper: { soft: 5, shine: 0, top: 0.12, gain: 1.5 } };

const val = (value) => ({ value });
const quad = (uniforms, main) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tBlack, tWhite, tFaces, tSoft; uniform vec2 dir; uniform float soft, shine, top, gain; uniform bool dark;
    vec3 seen(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }   // (the targets read back linear: as the page shows it)
    float solid(vec2 p, vec3 black){ return clamp(1.0 - dot(seen(texture2D(tWhite, p).rgb) - black, vec3(1.0 / 3.0)), 0.0, 1.0); }
    ${main}` }));

// which way every surface faces, smoothed, and in alpha the figure's outline, smoothed (across, then down)
const softQuad = () => quad({ tBlack: val(null), tWhite: val(null), tFaces: val(null), tSoft: val(null), dir: val(new THREE.Vector2()), soft: val(2) }, `
    void main(){
      vec3 n = vec3(0.0); float a = 0.0, wn = 0.0, wa = 0.0;
      for (int i = -8; i <= 8; i++){
        float k = float(i), g = exp(-k * k / 18.0), b = step(abs(k), soft + 0.5); vec2 p = vUv + dir * k;
        if (dir.y == 0.0){
          vec3 f = texture2D(tFaces, p).rgb;
          n += b * (dot(f, vec3(1.0)) < 0.004 ? vec3(0.5, 0.5, 1.0) : f); a += g * solid(p, seen(texture2D(tBlack, p).rgb));
        } else { vec4 s = texture2D(tSoft, p); n += b * s.rgb; a += g * s.a; }
        wn += b; wa += g;
      }
      gl_FragColor = vec4(n / wn, a / wa);
    }`);
const lightQuad = () => quad({ tBlack: val(null), tWhite: val(null), tSoft: val(null), dark: val(false), shine: val(0), top: val(0.5), gain: val(1.5) }, `
    float to(float a, float b, float x){ return smoothstep(a, b, x); }
    vec4 one(vec2 p){
      vec3 black = seen(texture2D(tBlack, p).rgb); vec4 s = texture2D(tSoft, p);
      float alpha = solid(p, black), y = (1.0 - p.y) * ${WHOLE.toFixed(3)} - ${OVER.toFixed(3)};   // (y: down the figure's square)
      vec3 n = s.rgb * 2.0 - 1.0; n /= max(length(n), 1e-4);
      float line = 1.0 - to(0.03, 0.13, max(black.r, max(black.g, black.b)));   // (the ink stays ink)
      if (!dark){
        // the blade: under them and a little in front, in two hard bands the way the models are shaded
        float d = dot(n, normalize(vec3(0.0, -0.8, 0.6)));
        float band = 0.1 * to(-0.25, -0.2, d) + 0.34 * to(0.3, 0.36, d) + top * to(0.62, 0.7, d);
        band *= 0.2 + 0.8 * to(0.2, 0.6, n.z);   // (a ledge's underside is hidden from it)
        float near = 0.5 + 0.8 * to(0.2, 0.95, y);
        float gleam = shine * (to(0.95, 0.975, dot(n, normalize(vec3(0.0, -0.5, 0.85)))) * 0.55 + to(0.965, 0.985, dot(n, normalize(vec3(0.45, -0.62, 0.62)))) * 0.5);
        vec3 lit = gain * pow(black, vec3(1.1)) * band * near + gleam * near * (1.0 - line);
        return vec4(clamp(lit * alpha * (1.0 - to(0.8, 1.0, y)), 0.0, 1.0), 1.0);
      }
      // behind them: a cold light over each shoulder...
      float side = max(dot(n, normalize(vec3(-0.86, 0.42, -0.12))), dot(n, normalize(vec3(0.86, 0.42, -0.12))));
      float edge = to(0.66, 0.78, side) * (1.0 - to(0.3, 0.62, n.z)) * (1.0 - 0.8 * line) * (1.0 - to(0.25, 1.0, y) * 0.6);
      // ...which draws a thin line along the top of the whole outline too, ink or not
      vec2 over = p + vec2(0.0, ${(9 / 1400 / WHOLE).toFixed(7)});
      float crown = alpha * to(0.12, 0.75, 1.0 - (over.y > 1.0 ? 0.0 : texture2D(tSoft, over).a)) * (1.0 - 0.55 * to(0.35, 1.0, y));
      vec3 px = vec3(0.008, 0.014, 0.03) + black * vec3(0.03, 0.042, 0.07) + edge * (0.25 + 0.75 * black) * vec3(0.5, 0.72, 1.0) + crown * vec3(0.62, 0.82, 1.0);
      return vec4(clamp(px, 0.0, 1.0), alpha * (1.0 - to(0.92, 1.0, y)));
    }
    void main(){   // (four looks a pixel: it is drawn bigger than it is kept)
      vec4 sum = vec4(0.0);
      for (int i = 0; i < 4; i++){ vec4 c = one(vUv + (vec2(mod(float(i), 2.0), floor(float(i) / 2.0)) - 0.5) * ${(0.5 / SIZE).toFixed(7)}); sum += vec4(c.rgb * c.a, c.a); }
      gl_FragColor = vec4(sum.rgb / max(sum.a, 1e-4), sum.a / 4.0);
    }`);

/* the two pictures of this hero in this look (player/mesh.js lookOf), as { dark, lit } canvases, or null when this machine
   gave nothing usable back. It holds the page while it draws: ui/portrait.js picks the moment */
export function portrait(hero, look, small = false){
  const drawnAt = small ? Math.round(DRAWN * SMALL) : DRAWN, size = small ? Math.round(SIZE * SMALL) : SIZE;
  const reach = 1 / 1400 / WHOLE;   // (one step of the smoothing)
  const how = HOW[hero], bin = [], keep = (x) => { bin.push(x); return x; };
  const target = (n, opts) => keep(new THREE.WebGLRenderTarget(n, n, { type: THREE.UnsignedByteType, ...opts }));
  try {
    const [out] = photograph({ hero, look, views: [VIEW], develop({ stage, cam, figure, lights: { key, rimL, rimR, spot } }){
      key.intensity = 3; key.position.set(0, 0.5, 6); spot.intensity = rimL.intensity = rimR.intensity = 0;
      cam.setViewOffset(1, 1, -SIDE, -OVER, WHOLE, WHOLE);
      const drawn = (paper) => {
        const rt = target(drawnAt, { samples: 4, colorSpace: THREE.SRGBColorSpace });
        stage.background = new THREE.Color(paper);
        renderer.setRenderTarget(rt); renderer.clear(); renderer.render(stage, cam);
        return rt.texture;
      };
      // the figure in its own colours on black and on white (the difference is its outline), then the way each surface faces
      const black = drawn(0x000000), white = drawn(0xffffff);
      figure.traverse(o => { if (o.isMesh && [].concat(o.material).some(m => m.side === THREE.BackSide || m.transparent)) o.visible = false; });   // (the figure is this picture's own)
      stage.overrideMaterial = keep(new THREE.MeshNormalMaterial());
      const faces = drawn(0x000000);
      stage.overrideMaterial = null;

      const pass = (q, rt, set) => { for (const k in set) q.material.uniforms[k].value = set[k]; renderer.setRenderTarget(rt); q.render(renderer); return rt; };
      const soft = keep(softQuad()), light = keep(lightQuad()); bin.push(soft.material, light.material);
      const across = pass(soft, target(drawnAt), { tBlack: black, tWhite: white, tFaces: faces, soft: how.soft, dir: new THREE.Vector2(reach, 0) });
      const both = pass(soft, target(drawnAt), { tSoft: across.texture, dir: new THREE.Vector2(0, reach) });
      const end = target(size), px = new Uint8Array(size * size * 4);
      const take = (dark) => {
        pass(light, end, { tBlack: black, tWhite: white, tSoft: both.texture, dark, shine: how.shine, top: how.top, gain: how.gain });
        renderer.readRenderTargetPixels(end, 0, 0, size, size, px);
        return usable(px, dark) && onCanvas(px, size);
      };
      return [{ dark: take(true), lit: take(false) }];
    } });
    return out && out.dark && out.lit ? out : null;
  } finally { for (const x of bin) x.dispose(); }
}
// is there a figure in it? One that fills some of the picture and not all of it, and some light on them
function usable(px, dark){
  let n = 0, all = 0;
  for (let i = 0; i < px.length; i += 4 * 97){ all++; if (dark ? px[i + 3] > 128 : px[i] + px[i + 1] + px[i + 2] > 24) n++; }
  return n > all * (dark ? 0.1 : 0.005) && n < all * 0.95;
}
function onCanvas(px, size){
  const c = document.createElement('canvas'), row = size * 4; c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), im = x.createImageData(size, size);
  for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * row, (size - y) * row), y * row);   // (a target reads bottom up)
  x.putImageData(im, 0, 0);
  // (a browser set to resist tracking hands back noise for a canvas: no picture is better than that one)
  const y = size >> 1, was = im.data.subarray(y * row, (y + 1) * row), now = x.getImageData(0, y, size, 1).data;
  let off = 0; for (let i = 3; i < row; i += 4) off += Math.abs(now[i] - was[i]);
  return off < size * 8 ? c : null;
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE WOMAN'S SKIN AND HAIR ARE DRAWN WITH (head.js): the game's own skin and hair, lit in the same bands (styles.js), with pictures of hers laid over
// them, which come in her file (tools/newman). Her face's: red is light and dark, green the blood under her skin, blue where a brow's hairs lie on it. The fine shape of her
// skin is another, and the folds a smile, a frown or raised brows draw (red, green, blue) a third. Her hair has its strands, its tight curls a picture of their own.
// So they are one surface each and keep their own draws. All else on her head goes into the one surface of what she wears (merge.js).

import * as THREE from 'three';
import { renderer } from '../../../engine/renderer.js';

/* her pictures, made ready as her file is opened (files.js). Without loss, their first row the lowest, so nothing has to turn them over */
const REPEATS = ['strand', 'curl'];
export async function herPictures(f){
  await Promise.all(Object.entries(f.pics).map(async ([name, bytes]) => {
    const b = new Blob([bytes], { type: 'image/webp' }), t = new THREE.Texture(await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).catch(() => createImageBitmap(b)));
    t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (REPEATS.includes(name)) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (name === 'normal') t.channel = 1;
    t.needsUpdate = true; f.pics[name] = t; renderer.initTexture(t);
  }));
}

/* a material changed once more on its way to the graphics card. change(shader): its source and uniforms; key: one word for what was done, so that everybody drawn so shares one program */
function more(m, key, change){
  const was = m.onBeforeCompile, k = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); change(sh); }; m.customProgramCacheKey = () => `${k} ${key}`; m.needsUpdate = true; return m;
}

const BARE = `vec3 pic = texture2D(map, vMapUv).rgb; gRimPic = smoothstep(0.33, 0.43, pic.r) * (1.0 - smoothstep(0.22, 0.45, pic.g * 2.0 - 1.0)) * smoothstep(0.024, 0.298, vQuiet); float blood = pic.g * 2.0 - 1.0;
  diffuseColor.rgb *= pic.r * 2.0 * (blood > 0.0 ? mix(vec3(1.0), uLip, blood) : mix(vec3(1.0), vec3(0.95, 0.99, 1.05), -blood));
  diffuseColor.rgb *= 1.0 + dot(texture2D(uFold, vMapUv).rgb - 0.501961, uFolds) * 2.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, uHairC * min(1.0, pic.r * 2.0), pic.b);`;
/* a soft light on what turns to the lamp (forehead, cheekbones, the bridge of her nose, collarbones): faint on light skin, stronger the darker it is, where the bands alone would swallow her forms */
const SOFT = `
  { vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), sd = up;
      #if NUM_DIR_LIGHTS > 0
        sd = directionalLights[0].direction;
      #endif
    float nh = max(dot(normalize(gBandN), normalize(normalize(sd + up * 0.45) + vv)), 0.0), wide = smoothstep(0.78, 1.0, nh), dark = 1.0 - smoothstep(0.015, 0.34, dot(diffuse, vec3(0.3333)));
    float lamp = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 1e-3), 0.0, 1.2);
    surf += (mix(uSky, vec3(1.0, 0.86, 0.74), 0.7) * 0.5 + diffuse * 1.6) * (wide * wide * 0.75 + smoothstep(0.965, 0.998, nh) * 0.45) * mix(0.035, 0.13, dark) * (0.25 + 0.75 * lamp); }
  outgoingLight += surf;`;
/* where no edge of light runs across her neck: from under her chin to her collarbones, in front (metres: top and bottom, each from there to there, and how far to the side) */
const NECK = { top: [1.540, 1.505], low: [1.385, 1.43], side: [0.125, 0.085] };
/* marks on her face, for those of the story's who have them (data/cast.js): laid on by where a spot is on her, seen from in front (metres: across, and up from the floor). The customizer offers her none */
const MARKS = {
  // a Mirialan's: small diamonds in a row over each cheekbone, one on her chin and three on her brow
  mirialan: `float dot_ = 9.0; vec2 f = vec2(abs(mk.x), mk.y);
    for (int i = 0; i < 4; i++){ vec2 d = abs(f - vec2(0.0235 + float(i) * 0.0092, 1.6145 + float(i) * 0.0028)); dot_ = min(dot_, d.x / 0.0034 + d.y / 0.0044); }
    vec2 d1 = abs(f - vec2(0.0, 1.5475)), d2 = abs(f - vec2(0.0, 1.6935)), d3 = abs(f - vec2(0.0105, 1.6965)); dot_ = min(dot_, min(d1.x / 0.0034 + d1.y / 0.0052, min(d2.x / 0.0036 + d2.y / 0.0052, d3.x / 0.0030 + d3.y / 0.0042)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.037, 0.112), (1.0 - smoothstep(1.0 - min(0.5, fwidth(dot_)), 1.0 + min(0.5, fwidth(dot_)), dot_)) * 0.9 * step(0.03, vDetP.z));`,
  // an old cut, from over one brow down across the cheek
  scar: `vec2 a_ = vec2(0.045, 1.688), b_ = vec2(0.033, 1.583) - a_; float k_ = clamp(dot(mk - a_, b_) / dot(b_, b_), 0.0, 1.0), far = length(mk - a_ - b_ * k_ - vec2(0.0022 * sin(k_ * 7.0), 0.0)), wide = 0.0019 * (0.35 + 0.65 * sin(3.1416 * clamp(k_, 0.04, 0.96)));
    if (vDetP.z > 0.03){ diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.5, 0.5), (1.0 - smoothstep(wide, wide + 0.0024, far)) * 0.75); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.75 + vec3(0.05, 0.03, 0.03), 1.0 - smoothstep(wide * 0.5, wide, far)); }`,
};
/* her skin, one piece from her hair to her collar, and her hands. unit: metres to one of her own units; folds: how much of each fold shows (face.js) */
export function skinOf(S, { pics, unit }, folds, marks){
  const marked = MARKS[marks] ? `\n  { vec2 mk = vDetP.xy * ${unit.toFixed(4)}; ${MARKS[marks]} }` : '';
  const at = ([a, b], x) => `smoothstep(${(a / unit).toFixed(4)}, ${(b / unit).toFixed(4)}, ${x})`, m = S.mat('skin', { hers: 1 }), hair = S.mat('hair').color;
  m.map = pics.face; m.normalMap = pics.normal;
  return more(m, marked ? 'her skin ' + marks : 'her skin', sh => {
    Object.assign(sh.uniforms, { uLip: { value: new THREE.Color(1.03, 0.70, 0.70) }, uHairC: { value: hair }, uFold: { value: pics.fold }, uFolds: { value: folds } });
    sh.vertexShader = 'attribute float inkWide;\nvarying float vQuiet;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vQuiet = inkWide;');      // (no rim of light either where her ink is quiet: a crease, not an edge)
    sh.fragmentShader = 'uniform vec3 uLip, uHairC, uFolds;\nuniform sampler2D uFold;\nfloat gRimPic;\nvarying float vQuiet;\n' + sh.fragmentShader.replace('#include <map_fragment>', BARE + marked).replace('outgoingLight += surf;', SOFT)
      .replace('band * uRim * uRimK', `band * uRim * uRimK * gRimPic * smoothstep(-0.62, 0.0, inverseTransformDirection(nn, viewMatrix).y) * (1.0 - 0.92 * ${at(NECK.top, 'vDetP.y')} * ${at(NECK.low, 'vDetP.y')} * ${at(NECK.side, 'abs(vDetP.x)')})`);
  });
}

/* the sheen that lies across hair: it follows the light and the eye, not the shape alone, so it slides as she turns her head. Which way each hair runs is read off its picture's own layout */
const SHEEN = `
  { vec3 hx = dFdx(-vViewPosition), hy = dFdy(-vViewPosition); vec2 sx = dFdx(vMapUv), sy = dFdy(vMapUv); vec3 ht = hy * sx.x - hx * sy.x; float hl = length(ht);
    if (hl > 1e-12){ ht /= hl; vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), sunDir = up;
      #if NUM_DIR_LIGHTS > 0
        sunDir = directionalLights[0].direction;
      #endif
      vec3 hh = normalize(normalize(sunDir + up * 0.9) + vv), hn = normalize(gBandN); ht = normalize(ht - hn * dot(ht, hn)); float side = clamp(dot(hn, hh) * 1.5, 0.0, 1.0);
      float a = dot(normalize(ht + hn * (gStrand * 0.9)), hh), b1 = sqrt(max(0.0, 1.0 - a * a)); float g = smoothstep(0.84, 1.0, b1); g = g * g * (0.55 + 0.9 * (gStrand + 0.5)) * side;
      float lamp = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 1e-3), 0.0, 1.2);
      surf += (diffuseColor.rgb * 2.2 + mix(uSky, vec3(1.0, 0.92, 0.84), 0.6) * 0.036) * g * uSheen * (0.35 + 0.65 * lamp); } surf += diffuseColor.rgb * diffuse * 0.42 * gFair; }
  outgoingLight += surf;`;
/* hair with fine strands of its own: they are darker and lighter, and the edge of each band of light runs in and out along them. two: seen from within as well; sheen: how much of that */
export function strandsOf(S, { pics }, two, sheen){
  const m = S.mat('hair', { hers: 1, paint: 1, ...two ? { side: THREE.DoubleSide } : {} }); m.map = pics.strand;
  return more(m, 'her hair', sh => {
    sh.uniforms.uSheen = { value: sheen };
    sh.fragmentShader = 'uniform float uSheen;\nfloat gStrand, gFair;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec3 pic = texture2D(map, vMapUv).rgb; gFair = smoothstep(0.05, 0.42, dot(diffuse, vec3(0.3333))); diffuseColor.rgb *= mix(pic.r * 1.22, 0.45 + pic.r * 0.68, gFair); gStrand = pic.g - 0.5;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= pow(max(vColor.r, 0.05), -0.55 * gFair);').replace('gBias = 0.0;', 'gBias = gStrand * 0.55;').replace('outgoingLight += surf;', SHEEN);
  });
}
/* tight curls: their picture is laid on from three sides by where a spot is on her head at rest, so it needs no layout of its own (metres: the middle of her skull, and how big the picture is) */
const CURLS = { at: [0, 1.655, 0.062], size: 0.064 };
export function curlsOf(S, { pics, unit }){
  const m = S.mat('hair', { hers: 2, paint: 1 }), n = x => (x / unit).toFixed(4); m.map = pics.curl;
  return more(m, 'her curls', sh => {
    sh.fragmentShader = 'float gStrand;\n' + sh.fragmentShader.replace('#include <map_fragment>', `vec3 cw = pow(abs(normalize(vDetP - vec3(${CURLS.at.map(n).join()}))), vec3(9.0)); cw /= cw.x + cw.y + cw.z; vec3 cp = vDetP / ${n(CURLS.size)};
    vec3 pic = texture2D(map, cp.zy).rgb * cw.x + texture2D(map, cp.xz + 0.37).rgb * cw.y + texture2D(map, cp.xy + 0.71).rgb * cw.z; diffuseColor.rgb *= 0.34 + 2.05 * pow(pic.r, 1.5); gStrand = pic.g - 0.5;`).replace('gBias = 0.0;', 'gBias = gStrand * 0.7;');
  });
}
/* the ink round hair is a deep shade of the hair itself, near black on dark hair: black between the locks of fair hair reads as dirt. And none at all where its width runs out, for a sheet of hair is seen from within too */
export function hairInk(S){
  const o = S.outline().userData.wide(), c = S.mat('hair').color, m = o.clone(), fair = Math.min(1, (c.r + c.g + c.b) * 2); m.onBeforeCompile = o.onBeforeCompile; m.customProgramCacheKey = o.customProgramCacheKey; m.userData = { ...o.userData };
  m.color.lerp(new THREE.Color(c.r * 0.30, c.g * 0.24, c.b * 0.20), fair);
  return more(m, 'her hair', sh => { sh.vertexShader = 'varying float vInkW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vInkW = inkWide;'); sh.fragmentShader = 'varying float vInkW;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (vInkW < 0.0143) discard;'); });
}

/* the white of her eyes, a little deeper in a dark face, where it would glow; and the brows of fair and white hair, which are darker than it */
export const white = S => { const c = S.mat('skin').color, k = Math.min(1, Math.max(0, (0.16 - (c.r + c.g + c.b) / 3) / 0.14)); return new THREE.Color(0xe2dbd0).multiplyScalar(1 - 0.34 * k).getHex(); };
export const browed = S => { const h = S.mat('hair').color, k = Math.min(1, Math.max(0, ((h.r + h.g + h.b) / 3 - 0.04) / 0.3)); return new THREE.Color(h.r * (1 - 0.42 * k), h.g * (1 - 0.52 * k), h.b * (1 - 0.50 * k)).getHex(); };

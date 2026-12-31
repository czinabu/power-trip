// HER IN THE GAME'S OWN MATERIALS, INK AND LIGHT: runs in the game's line-up page (tools/shots/lineup), opened by serve.mjs, and changes nothing in the game. Her figure comes from figure.py
import * as THREE from 'three';
const { makeStyle } = await import('/src/player/model/styles.js'), { renderer, camera, composer, renderPass, sun, setSceneGlow } = await import('/src/engine/renderer.js'), { buildHeroModel } = window.__puppet ? {} : await import('/src/player/model/index.js');      // (the live page has a puppet in the hero's place: page/puppet.js)
const scene = renderPass.scene, KIND = { f4: Float32Array, u2: Uint16Array, u4: Uint32Array, u1: Uint8Array };
const raw = q => { if (ArrayBuffer.isView(q)) return q; const s = atob(q.b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new KIND[q.k](a.buffer); };
/* the face's picture on the game's own skin: red light and dark, green the blood, blue the hair's colour */
const FACE = `vec3 pic = texture2D(map, vMapUv).rgb; gRimPic = smoothstep(0.33, 0.43, pic.r) * (1.0 - smoothstep(0.22, 0.45, pic.g * 2.0 - 1.0)) * smoothstep(0.02, 0.25, vQuiet); float blood = pic.g * 2.0 - 1.0;
  diffuseColor.rgb *= pic.r * 2.0 * (blood > 0.0 ? mix(vec3(1.0), uLip, blood) : mix(vec3(1.0), vec3(0.95, 0.99, 1.05), -blood));
  diffuseColor.rgb *= 1.0 + dot(texture2D(uFold, vMapUv).rgb - 0.501961, uFolds) * 2.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, uHairC * min(1.0, pic.r * 2.0), pic.b);`;
function faced(m, pic, hair, fold){
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(); m.map = pic; m.userData.lip = { value: new THREE.Color(1.03, 0.70, 0.70) }; m.userData.hair = { value: new THREE.Color(hair) }; m.userData.fold = { value: fold }; m.userData.folds = { value: new THREE.Vector3() };
  m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); sh.uniforms.uLip = m.userData.lip; sh.uniforms.uHairC = m.userData.hair; sh.uniforms.uFold = m.userData.fold; sh.uniforms.uFolds = m.userData.folds; sh.vertexShader = 'attribute float inkWide;\nvarying float vQuiet;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vQuiet = inkWide;'); sh.fragmentShader = 'uniform vec3 uLip, uHairC, uFolds;\nuniform sampler2D uFold;\nfloat gRimPic;\nvarying float vQuiet;\n' + sh.fragmentShader.replace('#include <map_fragment>', FACE).replace('band * uRim * uRimK', 'band * uRim * uRimK * gRimPic * smoothstep(-0.62, 0.0, inverseTransformDirection(nn, viewMatrix).y)'); }; m.customProgramCacheKey = () => key + ' face'; return m;
}
/* her skin, face and body alike: a soft light on what turns to the lamp (forehead, cheekbones, bridge of her nose, collarbones): faint on light skin, stronger the darker it is, where the bands alone would swallow her forms.
   And no rim of light where her ink is quiet (a crease of the neck, not an edge) */
const FLESH = `
  { vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), sd = up;
      #if NUM_DIR_LIGHTS > 0
        sd = directionalLights[0].direction;
      #endif
    float nh = max(dot(normalize(gBandN), normalize(normalize(sd + up * 0.45) + vv)), 0.0), wide = smoothstep(0.78, 1.0, nh), dark = 1.0 - smoothstep(0.015, 0.34, dot(diffuse, vec3(0.3333)));
    float lamp = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 1e-3), 0.0, 1.2);
    surf += (mix(uSky, vec3(1.0, 0.86, 0.74), 0.7) * 0.5 + diffuse * 1.6) * (wide * wide * 0.75 + smoothstep(0.965, 0.998, nh) * 0.45) * mix(uFlesh.x, uFlesh.y, dark) * (0.25 + 0.75 * lamp); }
  outgoingLight += surf;`;
function fleshed(m, face){
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(); m.userData.flesh = { value: new THREE.Vector2(0.035, 0.13) };
  m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); sh.uniforms.uFlesh = m.userData.flesh; if (!face){ sh.vertexShader = 'attribute float inkWide;\nvarying float vQuiet;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vQuiet = inkWide;'); sh.fragmentShader = 'varying float vQuiet;\n' + sh.fragmentShader.replace('band * uRim * uRimK', 'band * uRim * uRimK * smoothstep(0.02, 0.25, vQuiet)'); }
    sh.fragmentShader = 'uniform vec2 uFlesh;\n' + sh.fragmentShader.replace('band * uRim * uRimK', 'band * uRim * uRimK * (1.0 - 0.92 * smoothstep(1.540, 1.505, vDetP.y) * smoothstep(1.385, 1.43, vDetP.y) * smoothstep(0.125, 0.085, abs(vDetP.x)))').replace('outgoingLight += surf;', FLESH); }; m.customProgramCacheKey = () => key + ' flesh'; return m;
}
/* hair with fine strands of its own: they are darker and lighter, and the edge of each band of light runs in and out along them. And a sheen that lies across them, as on real hair: it follows the light and the eye,
   not the shape alone, so it slides as she turns her head. The way each hair runs is read off its picture's own layout */
const SHEEN = `
  { vec3 hx = dFdx(-vViewPosition), hy = dFdy(-vViewPosition); vec2 sx = dFdx(vMapUv), sy = dFdy(vMapUv); vec3 ht = hy * sx.x - hx * sy.x; float hl = length(ht);
    if (hl > 1e-12){ ht /= hl; vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), sunDir = up;
      #if NUM_DIR_LIGHTS > 0
        sunDir = directionalLights[0].direction;
      #endif
      vec3 hh = normalize(normalize(sunDir + up * 0.9) + vv), hn = normalize(gBandN); ht = normalize(ht - hn * dot(ht, hn)); float side = clamp(dot(hn, hh) * 1.5, 0.0, 1.0);
      float a = dot(normalize(ht + hn * (gStrand * uSheen.y)), hh), b1 = sqrt(max(0.0, 1.0 - a * a)); float g = smoothstep(uSheen.z, 1.0, b1); g = g * g * (0.55 + 0.9 * (gStrand + 0.5)) * side;
      float lamp = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 1e-3), 0.0, 1.2);
      surf += (diffuseColor.rgb * 2.2 + mix(uSky, vec3(1.0, 0.92, 0.84), 0.6) * 0.036) * g * uSheen.x * (0.35 + 0.65 * lamp); } surf += diffuseColor.rgb * diffuse * 0.42 * gFair; }
  outgoingLight += surf;`;
function stranded(m, pic, lean = 0.55, sheen = [0.5, 0.9, 0.84]){
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(); m.map = pic; m.userData.sheen = { value: new THREE.Vector3(...sheen) };
  m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); sh.uniforms.uSheen = m.userData.sheen; sh.fragmentShader = 'uniform vec3 uSheen;\nfloat gStrand, gFair;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec3 pic = texture2D(map, vMapUv).rgb; gFair = smoothstep(0.05, 0.42, dot(diffuse, vec3(0.3333))); diffuseColor.rgb *= mix(pic.r * 1.22, 0.45 + pic.r * 0.68, gFair); gStrand = pic.g - 0.5;').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= pow(max(vColor.r, 0.05), -0.55 * gFair);').replace('gBias = 0.0;', `gBias = gStrand * ${lean.toFixed(2)};`).replace('outgoingLight += surf;', SHEEN); }; m.customProgramCacheKey = () => key + ' strands2' + lean; return m;
}
/* tight curls: their picture is laid on from three sides by where a spot is on her head at rest, so it needs no layout of its own */
function curled(m, pic){
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(); m.map = pic;
  m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); sh.fragmentShader = 'float gStrand;\n' + sh.fragmentShader.replace('#include <map_fragment>', `vec3 cw = pow(abs(normalize(vDetP - vec3(0.0, 1.655, 0.062))), vec3(9.0)); cw /= cw.x + cw.y + cw.z; vec3 cp = vDetP / 0.064;
    vec3 pic = texture2D(map, cp.zy).rgb * cw.x + texture2D(map, cp.xz + 0.37).rgb * cw.y + texture2D(map, cp.xy + 0.71).rgb * cw.z; diffuseColor.rgb *= 0.34 + 2.05 * pow(pic.r, 1.5); gStrand = pic.g - 0.5;`).replace('gBias = 0.0;', 'gBias = gStrand * 0.7;'); }; m.customProgramCacheKey = () => key + ' curls'; return m;
}
/* the ink round hair is a deep shade of the hair itself, near black on dark hair: black between the locks of fair hair reads as dirt */
function hairInk(o, c){ const m = o.clone(); m.onBeforeCompile = (sh, r) => { o.onBeforeCompile.call(m, sh, r); sh.vertexShader = 'varying float vInkW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vInkW = inkWide;'); sh.fragmentShader = 'varying float vInkW;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (vInkW < 0.012) discard;'); }; m.customProgramCacheKey = () => o.customProgramCacheKey() + ' hair';      // (and none at all where its width runs out: a sheet of hair is seen from within too)
  m.userData = { ...o.userData }; const g = (c.r + c.g + c.b) / 3; m.color.copy(o.color).lerp(new THREE.Color(c.r * .30, c.g * .24, c.b * .20), Math.min(1, g * 6)); return m; }
const pics = new Map(); async function picture(url, linear = true){ if (pics.has(url)) return pics.get(url); const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.flipY = true; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; pics.set(url, t); return t; }
/* the white of her eyes, a little deeper in a dark face, where it would glow */
const white = skin => { const c = new THREE.Color(skin), k = Math.min(1, Math.max(0, (.16 - (c.r + c.g + c.b) / 3) / .14)); return new THREE.Color(0xe2dbd0).multiplyScalar(1 - .34 * k).getHex(); };
async function figure(D, look = {}){
  const S = makeStyle('ink', { skin: 0xc98f6b, hair: 0x4b2c1b, eyes: 0x5a3316, sclera: white(look.colors?.skin ?? 0xc98f6b), ...(look.colors || {}) }), root = new THREE.Group(), group = new THREE.Group(), J = {}, bones = []; group.add(root); root.scale.setScalar(1 / 0.71);
  for (const b of D.bones){ const g = new THREE.Group(); g.name = b.n.replace(/\./g, ''); g.position.set(...b.t); (b.p < 0 ? root : bones[b.p]).add(g); bones.push(g); J[b.n] = g; } root.updateMatrixWorld(true); const parts = {};
  for (const q of D.parts){
    if (q.when && !q.when.split(',').every(w => { const [k, v] = w.split('='); return (look[k] || '') === v; })) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(raw(q.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(raw(q.N), 3)); g.setIndex(new THREE.BufferAttribute(raw(q.T), 1)); const n = g.attributes.position.count;
    if (q.C) g.setAttribute('color', new THREE.BufferAttribute(raw(q.C), 3)); if (q.uv) g.setAttribute('uv', new THREE.BufferAttribute(raw(q.uv), 2)); if (q.uv1) g.setAttribute('uv1', new THREE.BufferAttribute(raw(q.uv1), 2)); if (q.ink) g.setAttribute('inkWide', new THREE.BufferAttribute(raw(q.ink), 1));
    const si = q.wi ? raw(q.wi) : new Uint16Array(n * 4), sw = q.w ? raw(q.w) : new Float32Array(n * 4).map((_, i) => i % 4 ? 0 : 1); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const over = { ...(q.C ? { paint: 1 } : {}), ...(q.over || {}), ...(q.pic ? { pic: D.pics[q.pic].slice(-40) } : {}), ...(q.strand ? { strand: q.name === 'curls' ? 2 : 1 } : {}), ...(q.curl ? { curl: 1 } : {}) }; if (q.mat === 'hair' && q.name.startsWith('brow')){ const h = S.mat('hair').color, g = (h.r + h.g + h.b) / 3, k = Math.min(1, Math.max(0, (g - .04) / .3)); over.c = new THREE.Color(h.r * (1 - .42 * k), h.g * (1 - .52 * k), h.b * (1 - .50 * k)).getHex(); }      // (fair and white hair goes with darker brows)
    let m = S.mat(q.mat, over);
    if (q.pic && !m.userData.faced){ faced(m, await picture(D.pics[q.pic]), S.mat('hair').color, await picture(D.pics.fold)); fleshed(m, true); m.userData.faced = 1; m.needsUpdate = true; } if (q.name === 'body' && !m.userData.fleshed){ fleshed(m); m.userData.fleshed = 1; m.needsUpdate = true; } if (q.strand && !m.userData.stranded){ const t = await picture(D.pics[q.strand]); t.wrapS = t.wrapT = THREE.RepeatWrapping; stranded(m, t, 0.55, q.name === 'curls' ? [0.16, 0.9, 0.84] : undefined); m.userData.stranded = 1; m.needsUpdate = true; } if (q.curl && !m.userData.curled){ const t = await picture(D.pics[q.curl]); t.wrapS = t.wrapT = THREE.RepeatWrapping; curled(m, t); m.userData.curled = 1; m.needsUpdate = true; } if (q.normal && !look.plain && !m.normalMap){ const t = await picture(D.pics[q.normal]); m.normalMap = q.channel ? t.clone() : t; m.normalMap.channel = q.channel || 0; if (q.channel) m.normalMap.needsUpdate = true; m.normalScale.setScalar(look.fine ?? 1); m.needsUpdate = true; }
    const sk = new THREE.Skeleton(bones), bind = (mm, to) => { mm.frustumCulled = false; to.add(mm); mm.updateMatrixWorld(true); mm.bind(sk, mm.matrixWorld); return mm; }, mesh = bind(new THREE.SkinnedMesh(g, m), root); mesh.castShadow = q.shadow !== false; mesh.name = q.name;
    if (q.ink || q.line){ let o = q.ink ? S.outline().userData.wide() : S.outline(); if (q.mat === 'hair') o = S.hairInk || (S.hairInk = hairInk(o, S.mat('hair').color)); const h = bind(new THREE.SkinnedMesh(g, o), mesh); h.castShadow = false; }
    parts[q.name] = mesh; if (m.userData.folds) parts.folds = m.userData.folds.value;
  }
  scene.add(group); const f = { group, root, J, bones, S, parts, D, clips: {} };
  for (const [n, L] of Object.entries(D.moves || {})) f.clips[n] = new THREE.AnimationClip(n, -1, L.map(c => new (c.path === 'rotation' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(c.n.replace(/\./g, '') + (c.path === 'rotation' ? '.quaternion' : '.position'), raw(c.t), raw(c.v))));
  f.mixer = new THREE.AnimationMixer(root); return f;
}
/* HER FACE MOVES AS THE HERO'S DOES: the game works out his joints (life.js, face.js, acting.js); hers are put where his are, by her own measures. TUNE: how much of each move she takes, [x, y, z] of the way it goes, and of its turn */
const { blink, express } = await import('/src/player/model/life.js'), { takeLine, endLine, stepActing, restAs, actOn, actOff } = await import('/src/player/anim/acting.js'), { FEELINGS } = await import('/src/data/feelings.js'), { MUSCLES } = await import('/src/player/model/face.js');
const TUNE = { cor: [[2.3, 1], [0.62, 0.60], [1, 2.6]], chk: [1, 1.15, 1.6], lipU: [1, [1.35, 1], 1], lipD: [1, 1, 1], low: 1, brow: [1, 0.9, 1], turn: 0.8, jaw: 1, wide: 0.55, tight: 1, follow: 0.55, rest: 0.09, oh: 0.006 };      // (two numbers: the way out, up or forward, and the way back)
const faceOf = T => { for (const h of T.rig.head.children) if (h.userData.faceJoints) return h.userData; };
function wear(f, T, tune = {}){
  const U = faceOf(T), J = f.J, D = f.D, K = D.K, F = { ...TUNE, ...tune }, by = 1 / (T.headBy || 1), rest = f.rest || (f.rest = Object.fromEntries(Object.entries(J).map(([n, g]) => [n, g.position.clone()])));
  const by2 = (v, t, s = 1) => Array.isArray(t) ? t[v * s >= 0 ? 0 : 1] : t, go = (n, dx, dy, dz, t) => J[n].position.set(rest[n].x + dx * K * by2(dx, t[0], Math.sign(rest[n].x) || 1), rest[n].y + dy * K * by2(dy, t[1]), rest[n].z + dz * K * by2(dz, t[2]));
  for (const n of Object.keys(MUSCLES)){ const g = U.muscles[n], r = g.userData.rest, t = F[n.slice(0, 3)] || F[n]; if (Array.isArray(t)) go(n, g.position.x - r.x, g.position.y - r.y, g.position.z - r.z, t); }
  J.jaw.rotation.x = U.jaw.rotation.x * F.jaw;
  /* a round mouth is as round above as below: its corners go down with the jaw, half as far as the lower lip */
  for (const s of ['L', 'R']){ const g = U.muscles['cor' + s], r = g.userData.rest, inwards = Math.max(0, (Math.abs(r.x) - Math.abs(g.position.x)) / 0.0115); J['cor' + s].position.y -= F.oh * K * Math.min(1, inwards) * Math.min(1, Math.max(0, U.jaw.rotation.x) / 0.13); }
  /* the lines it draws on her face, read off the same joints: a smile's, a frown's, those of raised brows */
  if (f.parts.folds){ const c = s => U.muscles['cor' + s].position.y - U.muscles['cor' + s].userData.rest.y, B = s => U.faceJoints['brow' + s], br = s => B(s).userData.rest, cl = v => Math.max(0, Math.min(1, v)), up = (B('L').position.y - br('L').y + B('R').position.y - br('R').y) / 2, inw = Math.abs(B('R').position.x - (br('R').x ?? B('R').position.x)), tilt = br('R').side * B('R').rotation.z;
    f.parts.folds.set(cl((c('L') + c('R')) / 2 / 0.0115), cl(inw / 0.0045 * 0.75 + Math.max(0, tilt) * 0.9 - up / 0.02), cl(up / 0.0105)); }
  for (const s of ['L', 'R']){
    const b = U.faceJoints['brow' + s], r = b.userData.rest; go('brow' + s, b.position.x - (r.x ?? b.position.x), b.position.y - r.y, 0, F.brow); J['brow' + s].rotation.z = (b.rotation.z - r.z) * F.turn;
    J['low' + s].rotation.x = U.muscles['low' + s].rotation.x * F.low; const e = U.muscles['eye' + s].rotation; J['eye' + s].rotation.copy(e);
    /* the lid: from open to shut as his; thrown wide, half as far; and it goes along when she looks up or down */
    const l = U.faceJoints['lid' + s], [open, shut] = l.userData.roll, k = (l.rotation.x - open) / (shut - open), shuts = Math.max(0, k), lies = e.x * F.follow * (1 - Math.min(1, shuts)); J['lid' + s].rotation.x = k > 0 ? Math.max(lies, 0) * (1 - k) + Math.min(lies, 0) * (1 - k) + D.shut * k * F.tight : k * (shut - open) * F.wide + lies; J['lid' + s].rotation.x += D.shut * F.rest * (k >= 0 ? 1 - Math.min(1, k) : Math.max(0, 1 + k * 5));      /* (at ease the lid lies over the top of the iris) */
  }
}
/* one face held: feel (data/feelings.js) or its numbers, mouth [open, wide, round, press, bite], look { x, y }, shut 0..1 */
function held(T, { feel = 'calm', by = 1.3, mouth = [0, 0, 0, 0, 0], look = { x: 0, y: 0 }, shut = 0 } = {}){
  const E = Object.fromEntries(['brow', 'tilt', 'knit', 'lid', 'low', 'smile', 'side', 'wide', 'press', 'jaw', 'nod', 'roll', 'chest', 'lift', 'turn', 'tremor'].map((k, i) => [k, ((typeof feel === 'string' ? FEELINGS[feel] : feel)[k] || 0) * (i < 7 ? by : 1)]));
  T.acting = { idle: false, on: true, E, m: mouth, w: 0, gaze: look, turned: 0, tipped: 0 }; T.face = null; for (let i = 0; i < 40; i++) express(T, 0.1, {}); T.blink = { t: 99, k: 0.14 * Math.asin(shut) / Math.PI + 1e-4, twice: false }; blink(T, 1e-4);
}
/* THE TAIL OF HER HAIR HANGS AND SWINGS: one weight on a string at the band, thrown about by whatever her head does and by the air; the row of links down the tail takes its swing, more towards the tip and a moment later,
   so it always lies in one clean curve. `bend`: past here (the cosine of the angle it is lifted by) her hair pushes it back, or a hard drop leaves it standing on end; `nape`: nor does it swing on through her neck; `curl`: no link turns further than this. It is kept off her skull, neck and back. In the world, so any move of hers moves it; wind: the air about her (metres a second) */
const TAIL = { long: .21, stiff: 18, calm: .20, thrown: 1.1, most: 16, bend: .35, back: 420, nape: .16, curl: 1.9, air: .95, share: [0, .36, .90, 1.30, 1.52, 1.66], late: .021, thick: .021, keep: [1, .97, .75, .55, .45, .4] };
const BACK = [[1.50, .037, 0], [1.47, .053, .044], [1.44, .068, .075], [1.40, .079, .085], [1.36, .082, .085], [1.32, .078, .08], [1.27, .062, .075], [1.23, .052, .06]];      // her neck and back from behind: height, how far back, how wide (f.back: as she is dressed)
function tailOf(f){
  const D = f.D, name = D.tail && D.tail[0]; if (!name) return null; const B = D.bones, u = 1 / 0.71, V = (...a) => new THREE.Vector3(...a), J = name.map(i => f.bones[i]), n = J.length, at = i => { const p = V(); for (let k = i; k >= 0; k = B[k].p) p.add(V(...B[k].t)); return p; }, head = f.J.head, hp = at(B.findIndex(b => b.n === 'head')), R = name.map(i => at(i).sub(hp)), off = R.map((r, i) => i ? r.clone().sub(R[i - 1]) : r.clone()), L = off.map(o => o.length() * u);
  const chest = f.J.chest, neck = f.J.neck, cp = at(B.findIndex(b => b.n === 'chest')), np = at(B.findIndex(b => b.n === 'neck')), balls = [[head, V(0, 1.655, .046).sub(hp), .088]]; for (const [h, y, w] of f.back || BACK) for (const x of w ? [-w, -w / 2, 0, w / 2, w] : [0]){ const r = h > 1.48 ? .055 : .085, on = h > 1.48 ? neck : chest; balls.push([on, V(x, h, -(y - r)).sub(on === neck ? np : cp), r]); }
  const p = R.map(() => V()), e = R.map(() => V()), T0 = V(), T1 = V(), C0 = balls.map(() => V()), C1 = balls.map(() => V()), a = V(), d = V(), b = V(), f_ = V(), was = V(), now = V(), acc = V(), speed = V(), down = V(0, -1, 0), s_ = V(0, -1, 0), v = V(), Hq = new THREE.Quaternion(), last = new THREE.Quaternion(), HQ = new THREE.Quaternion(), H0 = new THREE.Quaternion(), yaw = new THREE.Quaternion(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), one = new THREE.Quaternion(), dirs = off.map(o => o.clone().normalize()), past = []; let begun = false;
  const look = () => { T1.copy(R[0]).applyMatrix4(head.matrixWorld); balls.forEach((x, i) => C1[i].copy(x[1]).applyMatrix4(x[0].matrixWorld)); head.getWorldQuaternion(Hq); };
  const turned = (Q, k) => { const ang = 2 * Math.acos(Math.min(1, Math.abs(Q.w))), sn = Math.sqrt(Math.max(0, 1 - Q.w * Q.w)); if (sn < 1e-5) return w.identity(); a.set(Q.x, Q.y, Q.z).multiplyScalar((Q.w < 0 ? -1 : 1) / sn); return w.setFromAxisAngle(a, TAIL.curl * Math.tanh(ang * k / TAIL.curl)); };
  const place = () => { a.set(0, 0, 1).applyQuaternion(Hq); yaw.setFromAxisAngle(b.set(0, 1, 0), Math.atan2(a.x, a.z)); p[0].copy(T1); for (let i = 1; i < n; i++){ const K = TAIL.keep[i]; b.copy(dirs[i]).applyQuaternion(Hq).multiplyScalar(K).add(d.copy(dirs[i]).applyQuaternion(yaw).multiplyScalar(1 - K)).normalize(); const then = past[Math.min(past.length - 1, Math.round(i * TAIL.late * 240))] || one; e[i].copy(b).applyQuaternion(turned(then, TAIL.share[i])); p[i].copy(p[i - 1]).addScaledVector(e[i], L[i]);
      if (i > 1) for (let x = 0; x < balls.length; x++){ a.copy(p[i]).sub(C1[x]); const far = a.length(), r = (balls[x][2] + TAIL.thick * (x ? 1 : .8)) * u; if (far < r){ p[i].copy(C1[x]).addScaledVector(a, r / far); e[i].copy(p[i]).sub(p[i - 1]).normalize(); p[i].copy(p[i - 1]).addScaledVector(e[i], L[i]); } } }
    q.copy(Hq); for (let i = 0; i < n - 1; i++){ b.copy(dirs[i + 1]).applyQuaternion(q); w.setFromUnitVectors(b, e[i + 1]); H0.copy(q).invert(); q.premultiply(w); J[i].quaternion.copy(H0).multiply(q); } J[n - 1].quaternion.identity(); J[0].updateMatrixWorld(true); };
  return { p, e, reset(){ begun = false; }, shift(d){ T0.add(d); for (const q of p) q.add(d); }, step(dt, wind){ look(); if (!begun){ begun = true; T0.copy(T1); speed.set(0, 0, 0); v.set(0, 0, 0); s_.copy(down); past.length = 0; last.copy(Hq); place(); return; }
    const N = Math.max(1, Math.round(dt * 240)), h = dt / N, len = TAIL.long * u, W = Math.sqrt(TAIL.stiff + 9.8 / TAIL.long);
    for (let s = 1; s <= N; s++){ const k = s / N; HQ.slerpQuaternions(last, Hq, k); now.copy(T1).sub(T0).divideScalar(dt); acc.copy(now).sub(speed).multiplyScalar(Math.min(1, h * 40)); speed.add(acc); acc.divideScalar(h);      // (the head's own speed, without the steps between two pictures)
      a.copy(down).applyQuaternion(HQ).add(down).normalize(); acc.clampLength(0, TAIL.most * u); const c = a.dot(s_); f_.copy(a).multiplyScalar(TAIL.stiff + (c < TAIL.bend ? (TAIL.bend - c) * TAIL.back / Math.sqrt(Math.max(.02, 1 - c * c)) : 0)).addScaledVector(s_, -TAIL.stiff); b.set(0, 0, 1).applyQuaternion(HQ); const n_ = s_.dot(b) - TAIL.nape; if (n_ > 0) f_.addScaledVector(b, -n_ * 900 - Math.max(0, v.dot(b)) * 40); f_.addScaledVector(d.set(0, -9.8 * u, 0).addScaledVector(acc, -TAIL.thrown), 1 / len).addScaledVector(v, -2 * TAIL.calm * W); if (wind) d.copy(wind).multiplyScalar(u); else d.set(0, 0, 0); f_.addScaledVector(d.sub(speed), TAIL.air / len); f_.addScaledVector(s_, -f_.dot(s_)); v.addScaledVector(f_, h); s_.addScaledVector(v, h).normalize(); v.addScaledVector(s_, -v.dot(s_)); past.unshift(new THREE.Quaternion().setFromUnitVectors(down, s_)); if (past.length > 60) past.pop(); }
    T0.copy(T1); last.copy(Hq); place(); } };
}
let figs = [], hem = null, model = null;
const master = () => { if (model) return model; if (window.__puppet) return model = window.__puppet(); const T = { cloth: [] }; buildHeroModel(T, undefined, 'jedi'); T.rig.head.updateMatrixWorld(true); return model = T; };
window.__head = {
  async load(D, look, place = {}){ const f = await figure(D, look); f.back = place.back; f.group.position.set(place.x || 0, place.y || 0, place.z || 0); f.group.rotation.y = place.turn || 0; f.group.updateMatrixWorld(true); figs.push(f); return figs.length - 1; },
  hero(look, place = {}){ const T = { cloth: [] }, vis = buildHeroModel(T, look, 'jedi', { own: true }), group = new THREE.Group(); group.add(vis); for (const m of T.headBare) m.visible = true; for (const k of ['darksaberMesh', 'saberHand']) if (T[k]) T[k].visible = false; if (T.pistols) T.pistols.L.visible = T.pistols.R.visible = false; if (T.offSaber) T.offSaber.node.visible = false; vis.traverse(o => { if (o.userData.weapon) o.visible = false; });
    group.position.set(place.x || 0, 0, place.z || 0); group.rotation.y = place.turn || 0; scene.add(group); figs.push({ group, T }); return figs.length - 1; },
  /* today's hero (or the new man) for a while: his arms hang, his clothes come to rest; the new man's are moved by a second thread, which needs the page's own time */
  async settle(i, s = 1.5, relax = true){ const T = figs[i].T, { stepCloth, settleCloth } = await import('/src/player/model/cloth.js'); if (relax) for (const A of [T.rig.armL, T.rig.armR]){ A.sh.rotation.z += 0.16 * A.side; A.el.rotation.x = -0.12; } figs[i].group.updateMatrixWorld(true); if (!T.man){ settleCloth(T, s); return 0; } for (let t = 0; t < s; t += 1 / 60){ figs[i].group.updateMatrixWorld(true); stepCloth(T, 1 / 60, 0); await new Promise(r => setTimeout(r, 14)); } return 1; },
  /* figure i in a move at t seconds */
  move(i, name, t = 0){ const f = figs[i]; if (f.now !== name){ f.mixer.stopAllAction(); f.act = f.mixer.clipAction(f.clips[name]); f.act.play(); f.now = name; } f.mixer.setTime(t); f.group.updateMatrixWorld(true); return f.clips[name].duration; },
  /* one moment of film: her move, what her head does on top of it, her face as the game's hero acts it, and her hair. o: move, t (seconds into it), head [nod, turn, tilt], aim [x, y] (where the eyes look besides), wind [x, y, z]; pose(f): lays her joints itself, in place of a move (../dress/page) */
  live(i, dt, o = {}){ const f = figs[i], T = master(); if (o.pose){ o.pose(f); f.group.updateMatrixWorld(true); } else { for (const n of ['chest', 'neck', 'head']) f.J[n].quaternion.identity(); this.move(i, o.move || 'idle', o.t || 0); } stepActing(T, dt); express(T, dt, {}); blink(T, dt); const rig = T.rig, H = rig.head.rotation, C = rig.chest.rotation; actOff(rig); const h0 = [H.x, H.y, H.z], c0 = [C.x, C.y, C.z]; actOn(rig, T, { hands: { R: 0, L: 0 } });
    const e = o.head || [0, 0, 0], E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), Q = () => new THREE.Quaternion(); f.J.chest.quaternion.multiply(E((C.x - c0[0]) * .6, (C.y - c0[1]) * .6, 0)); f.group.updateMatrixWorld(true);
    /* her head is held where the scene wants it, seen from her body; `loose`: how much of the recorded move's own looking about is left; the neck goes half the way */
    { const G = f.group.getWorldQuaternion(Q()), W = f.J.chest.getWorldQuaternion(Q()), own = G.clone().invert().multiply(f.J.head.getWorldQuaternion(Q())), to = G.multiply(E(e[0] + (H.x - h0[0]) * .8, e[1] + H.y - h0[1], e[2] + H.z - h0[2])).multiply(Q().slerp(own, o.loose ?? .12)), half = W.clone().slerp(to, .5); f.J.neck.quaternion.copy(W.invert().multiply(half)); f.J.head.quaternion.copy(half.clone().invert().multiply(to)); }
    wear(f, T); if (o.aim) for (const s of 'LR'){ f.J['eye' + s].rotation.x += o.aim[1]; f.J['eye' + s].rotation.y += o.aim[0]; f.J['lid' + s].rotation.x += o.aim[1] * .5; } f.group.updateMatrixWorld(true); f.hang = f.hang === undefined ? tailOf(f) : f.hang; if (f.hang && f.parts.tail){ f.hang.step(dt, o.wind && new THREE.Vector3(...o.wind)); f.group.updateMatrixWorld(true); } },
  say(o){ const T = master(); if (o) takeLine(T, { speaking: true, room: 4, ...o }); else endLine(T); return T.acting; }, rest(feel, by){ restAs(master(), feel, by); },
  face(i, o, tune){ const T = master(); held(T, o); wear(figs[i], T, tune); figs[i].group.updateMatrixWorld(true); }, master, wear, held, life: { blink, express, takeLine, endLine, stepActing }, TUNE,
  clear(){ for (const f of figs){ scene.remove(f.group); f.group.traverse(o => { if (o.isMesh && o.geometry && f.D) o.geometry.dispose(); }); } figs = []; }, get figs(){ return figs; },
  set({ back = 0x6d737c, floor = 0x868b92, light = [-9, 14, 16], bright = .8 } = {}){ setSceneGlow(bright); for (const q of [...window.__items]) scene.remove(q.g); window.__items.length = 0; document.querySelectorAll('body > div').forEach(d => { if (/fixed/.test(d.style.cssText)) d.style.display = 'none'; }); scene.background = new THREE.Color(back); scene.traverse(o => { if (o.isMesh && o.geometry.type === 'CircleGeometry') o.material.color.setHex(floor); }); if (sun) sun.position.set(...light); },
  shoot({ eye, at, fov = 28, w = 800, h = 800, turns = null, q = .92 }){
    if (renderer.domElement.width !== w || renderer.domElement.height !== h){ renderer.setPixelRatio(1); renderer.setSize(w, h, false); composer.setPixelRatio && composer.setPixelRatio(1); composer.setSize(w, h); }
    if (turns) figs.forEach((f, i) => { f.group.rotation.y = turns[i % turns.length]; f.group.updateMatrixWorld(true); });
    camera.fov = fov; camera.aspect = w / h; camera.updateProjectionMatrix(); camera.position.set(...eye); camera.lookAt(...at); composer.render(); return renderer.domElement.toDataURL('image/jpeg', q);
  }, scene, THREE, sun, renderer,
};
window.__headReady = true;

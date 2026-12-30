// The clay studio, moving: the lab's body on a plain floor with a metre grid that passes under him at the speed he really goes. `night`: a dark room, for a lit blade.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const LOOKS = {
  day: { back: 0xdcdcde, floor: '#d2d2d5', line: '#8f8f97', key: 2.7, fill: 0.5, rim: 1.5, sky: 0.75, clay: 0x8a8886 },
  night: { back: 0x1d1f24, floor: '#33363d', line: '#4b4f59', key: 3.3, fill: 0.42, rim: 2.8, sky: 0.36, clay: 0x9d9a97 },
};
const BLADE = { from: 0.105, to: 1.19, colour: 0x3f86ff };      // along the saber joint, metres

export async function stage(canvas, data, { size = [720, 900], ratio = 1, shadows = 2048, look: L0 = 'day', soft = 5 } = {}){
  const LK = LOOKS[L0], gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(ratio); gl.setSize(size[0], size[1], false);
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.NoToneMapping;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(LK.back); sc.fog = new THREE.Fog(LK.back, 7, 20);
  const cam = new THREE.PerspectiveCamera(26, size[0] / size[1], 0.1, 60);
  // one big soft lamp: several small ones close together, so an edge of a shadow blurs with its distance
  const keys = Array.from({ length: soft }, (_, i) => { const l = new THREE.DirectionalLight(0xffffff, LK.key / soft); l.castShadow = true; l.shadow.mapSize.set(shadows, shadows); l.shadow.radius = 4; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.014;
    Object.assign(l.shadow.camera, { left: -1.9, right: 1.9, top: 1.9, bottom: -1.9, near: 0.5, far: 12 }); const a = i / soft * Math.PI * 2; l.off = soft > 1 ? [Math.cos(a) * 0.34, Math.sin(a) * 0.34] : [0, 0]; sc.add(l, l.target); return l; });
  const fill = new THREE.DirectionalLight(0xdfe6f2, LK.fill), rim = new THREE.DirectionalLight(0xffffff, LK.rim); sc.add(fill, fill.target, rim, rim.target, new THREE.HemisphereLight(0xffffff, 0x9a9aa0, LK.sky));
  // the floor: a line every metre, so a foot that slides shows
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = LK.floor; x.fillRect(0, 0, 512, 512); x.strokeStyle = LK.line; x.lineWidth = 9; x.strokeRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(60, 60); tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; sc.add(floor);
  const g = await new Promise((ok, no) => new GLTFLoader().parse(data, '', ok, no)); sc.add(g.scene);
  g.scene.traverse(o => { if (!o.isMesh) return; const blade = o.name === 'blade'; o.castShadow = !blade; o.receiveShadow = !blade; o.frustumCulled = false; if (blade) o.material = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); else if (/^(skin|eye)/.test(o.name)) o.material.color.setHex(LK.clay); });
  const mix = new THREE.AnimationMixer(g.scene), clips = Object.fromEntries(g.animations.map(a => [a.name, a])), root = g.scene.getObjectByName('hips'), saber = g.scene.getObjectByName('saber'); let on = null, now = 0;
  const set = t => { mix.setTime(t); g.scene.updateMatrixWorld(true); };
  /* the blade's light: a glow that faces the lens, the smear of its path over the last few hundredths of a second, and what it throws on him */
  let glow = null; const ends = () => [saber.localToWorld(new THREE.Vector3(0, BLADE.from, 0)), saber.localToWorld(new THREE.Vector3(0, BLADE.to, 0))];
  if (saber && g.scene.getObjectByName('blade')){
    const mat = frag => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(BLADE.colour) } }, vertexShader: 'attribute vec3 k; varying vec3 v; void main(){ v = k; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform vec3 col; varying vec3 v; void main(){ ${frag} }` });
    const strip = (n, m) => { const b = new THREE.BufferGeometry(), I = []; b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); b.setAttribute('k', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); b.setIndex(I); const o = new THREE.Mesh(b, m); o.frustumCulled = false; o.renderOrder = 5; sc.add(o); return o; };
    const halo = strip(2, mat('float r = length(vec2(v.x, max(0.0, abs(v.y) - v.z) * 1.0)); float a = exp(-r * r * 30.0) * 1.3 + exp(-r * r * 5.0) * 0.42; gl_FragColor = vec4(col * a, 1.0);')), smear = strip(18, mat('float a = pow(1.0 - v.x, 1.8) * smoothstep(0.0, 0.35, v.y); gl_FragColor = vec4(mix(col, vec3(0.75, 0.86, 1.0), a * a * 0.7) * a * 0.4, 1.0);'));
    const lamps = [0.3, 0.9].map(k => { const l = new THREE.PointLight(BLADE.colour, 1.25, 3.0, 1.6); l.k = k; sc.add(l); return l; });
    glow = { halo, smear, lamps };
  }
  const shine = () => { if (!glow || !glow.halo.visible) return; const N = 18, back = 0.05, S = glow.smear.geometry.attributes, t = now; for (let i = N - 1; i >= 0; i--){ set(Math.max(0, t - back * i / (N - 1))); const [a, b] = ends(); S.position.setXYZ(i * 2, a.x, a.y, a.z); S.position.setXYZ(i * 2 + 1, b.x, b.y, b.z); S.k.setXYZ(i * 2, i / (N - 1), 0, 0); S.k.setXYZ(i * 2 + 1, i / (N - 1), 1, 0); } S.position.needsUpdate = S.k.needsUpdate = true;
    const [a, b] = ends(), d = b.clone().sub(a), len = d.length(), w = 0.2; d.normalize(); const m = a.clone().add(b).multiplyScalar(0.5), side = m.clone().sub(cam.position).cross(d).normalize(), H = glow.halo.geometry.attributes, half = len / 2, A = m.clone().addScaledVector(d, -half - w), B = m.clone().addScaledVector(d, half + w);
    [[A, -1], [B, 1]].forEach(([p, e], i) => [-1, 1].forEach((s, j) => { const q = p.clone().addScaledVector(side, s * w); H.position.setXYZ(i * 2 + j, q.x, q.y, q.z); H.k.setXYZ(i * 2 + j, s, e * (half + w) / w, half / w); })); H.position.needsUpdate = H.k.needsUpdate = true; for (const l of glow.lamps) l.position.lerpVectors(a, b, l.k); };
  // a file may hold several moves and one saber: it is only there in the moves that swing it
  const arm = on => { for (const o of [g.scene.getObjectByName('hilt'), g.scene.getObjectByName('blade'), glow && glow.halo, glow && glow.smear, ...(glow ? glow.lamps : [])]) if (o) o.visible = on; };
  const play = (name, t) => { if (on !== name){ mix.stopAllAction(); mix.clipAction(clips[name]).reset().play(); on = name; arm(clips[name].tracks.some(k => /^saber\./.test(k.name))); } now = t; set(t); };
  /* the lens: `turn` degrees round him (0 from in front, 90 from his left, 180 from behind), on the point `at`; the light keeps its side of the lens */
  const look = ({ turn = 0, up = 6, far = 6.2, at = [0, 0.95, 0], lens = 26 }) => {
    const a = turn * Math.PI / 180, e = up * Math.PI / 180, T = new THREE.Vector3(...at), put = (l, yaw, h, d) => { l.position.set(T.x + Math.sin(a + yaw) * d, h, T.z + Math.cos(a + yaw) * d); l.target.position.set(T.x, 0.9, T.z); l.target.updateMatrixWorld(); };
    cam.fov = lens; cam.position.set(T.x + Math.sin(a) * Math.cos(e) * far, T.y + Math.sin(e) * far, T.z + Math.cos(a) * Math.cos(e) * far); cam.lookAt(T); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); for (const l of keys) put(l, -0.65 + l.off[0] * 0.35, 5 + l.off[1] * 1.6, 3.4); put(fill, 0.9, 1.8, 4); put(rim, 2.6, 3.4, 4);
  };
  return { THREE, gl, sc, cam, clips, root, play, look, floor, draw: () => { shine(); gl.render(sc, cam); }, size: (w, h) => { gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } };
}

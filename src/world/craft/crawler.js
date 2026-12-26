// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SALVAGE CRAWLER (an escort that isn't a person: game/mission.js): a rust-streaked hauler on two running tracks, a
   lit cab up front, a crane folded over the bed, and the cores it carries strapped down behind, still glowing. About 2.4 m
   wide and 3.6 m long, facing +z, its tracks on the ground at y = 0. Seen from arm's length, so unlike the ships in the sky
   its paint is worn in the shader.
     userData.roll(dt)   turns the tracks by how far it has really gone, and rocks the load */

import * as THREE from 'three';
import { ball, band, bar, box, lathe, loft, plate, rod, yard } from './kit.js';
import { hullGeo, inkHull, toonUnique } from '../ink.js';

const PI = Math.PI, LINKS = 26, WR = 0.33, HALF = 1.2, TX = 0.93;   // links a track · the track's bend, half its straight, how far out it runs
const LOOP = HALF * 4 + PI * 2 * WR;

/* paint gone to rust: blotches and long runs down the sides, in the mesh's own space, so they ride along with it */
export function worn(color, o = {}){
  const m = toonUnique(color, o); m.vertexColors = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r);
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWp = position; vWn = normal;');
    sh.fragmentShader = `varying vec3 vWp; varying vec3 vWn;
      float wH(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float wN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
        return mix(mix(mix(wH(i), wH(i+vec3(1,0,0)), f.x), mix(wH(i+vec3(0,1,0)), wH(i+vec3(1,1,0)), f.x), f.y), mix(mix(wH(i+vec3(0,0,1)), wH(i+vec3(1,0,1)), f.x), mix(wH(i+vec3(0,1,1)), wH(i+vec3(1,1,1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float side = 1.0 - abs(vWn.y), run = wN(vec3(vWp.x * 9.0, vWp.y * 1.3, vWp.z * 9.0)), blot = wN(vWp * 3.4) * 0.65 + wN(vWp * 9.0) * 0.35;
        float rust = max(smoothstep(0.66, 0.69, blot), side * smoothstep(0.72, 0.75, run)) * step(diffuseColor.b, diffuseColor.r * 1.6);   // (never on glass)
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.13, 0.05) * (0.7 + 0.6 * wN(vWp * 14.0)), rust * 0.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.42, 0.22), 0.55 * smoothstep(1.0, 0.15, vWp.y + blot * 0.5));   // (sand thrown up its flanks)
        diffuseColor.rgb *= 0.9 + 0.2 * wN(vWp * 5.0 + 4.0); }`); };
  m.customProgramCacheKey = () => 'worn';
  return m;
}

// where along the loop a link is (u in metres from the bottom's middle, going aft underneath): [y, z, turn about x]
function along(u){
  u = ((u % LOOP) + LOOP) % LOOP; const arc = PI * WR, y0 = WR + 0.05;
  if (u < HALF) return [y0 - WR, -u, PI];
  if ((u -= HALF) < arc){ const a = u / WR; return [y0 - Math.cos(a) * WR, -HALF - Math.sin(a) * WR, PI + a]; }
  if ((u -= arc) < HALF * 2) return [y0 + WR, -HALF + u, 0];
  if ((u -= HALF * 2) < arc){ const a = u / WR; return [y0 + Math.cos(a) * WR, HALF + Math.sin(a) * WR, a]; }
  return [y0 - WR, HALF - (u - arc), PI];
}

let made = null;
function shapes(){
  if (made) return made;
  const Y = yard(17), L = yard(3), C = yard(29), G = yard(5);
  // the frame between the tracks, the guards over them, their skirts
  Y.add(box(1.36, 0.46, 3.0), 'dark', 0, 0.62, 0); Y.add(box(1.5, 0.2, 0.3), 'dark', 0, 0.5, 1.62); for (const s of [-1, 1]) Y.add(new THREE.TorusGeometry(0.1, 0.035, 6, 12), 'steel', s * 0.42, 0.48, 1.8);
  const B = [{ z: -1.72, w: 0.98, h: 0.2, y: 1.04, c: 0.3 }, { z: -1.6, w: 1.04, h: 0.27, y: 1.08, c: 0.3 }, { z: 0.9, w: 1.04, h: 0.27, y: 1.08, c: 0.3 }, { z: 1.5, w: 0.94, h: 0.22, y: 1.03, c: 0.4 }, { z: 1.78, w: 0.76, h: 0.12, y: 0.94, c: 0.5 }];
  Y.add(loft(B), 'hull'); for (const z of [-0.98, 0.0, 0.78]) Y.fine(band(B, z, z + 0.035, 0.012), 'dark'); Y.fine(band(B, 1.2, 1.36, 0.012), 'mark');
  for (const s of [-1, 1]){
    Y.add(plate([[-0.31, -1.66], [0.31, -1.66], [0.31, 1.5], [0.2, 1.7], [-0.31, 1.7]].map(([x, z]) => [x * s, z]), 0.07), 'hull', s * 0.95, 0.82, 0);
    Y.add(box(0.05, 0.2, 2.5), 'hull', s * 1.25, 0.72, -0.1); for (let i = 0; i < 5; i++) Y.fine(box(0.07, 0.24, 0.06), 'dark', s * 1.25, 0.72, -1.2 + i * 0.55); Y.fine(box(0.06, 0.06, 2.46), 'mark', s * 1.252, 0.79, -0.1);
    for (const z of [-1.5, 1.6]) Y.fine(box(0.5, 0.2, 0.03), 'rubber', s * 0.95, 0.68, z + Math.sign(z) * 0.08);                                     // mud flaps
    // what's bolted along its flanks: a tank, a locker, a coil of hose, a ladder
    if (s > 0){ Y.add(lathe([[-0.48, 0], [-0.44, 0.14], [-0.36, 0.18], [0.36, 0.18], [0.44, 0.14], [0.48, 0]], 12), 'steel', 1.1, 1.06, -0.62); for (const z of [-0.86, -0.38]) Y.fine(new THREE.TorusGeometry(0.185, 0.022, 5, 14), 'dark', 1.1, 1.06, z); Y.fine(rod(0.03, 0.03, 0.9, 6), 'dark', 1.2, 0.92, 0.3); }
    else { Y.add(box(0.24, 0.3, 0.7), 'mark', -1.1, 1.04, -1.0); Y.fine(box(0.03, 0.05, 0.16), 'steel', -1.23, 1.06, -1.0); Y.add(new THREE.TorusGeometry(0.15, 0.05, 6, 14).rotateY(PI / 2), 'rubber', -1.12, 1.08, -0.38); }
    for (const x of [1.07, 1.23]) Y.fine(box(0.03, 0.7, 0.03), 'steel', s * x, 1.18, 0.98, { rz: s * 0.16 }); for (let i = 0; i < 3; i++) Y.fine(box(0.2, 0.03, 0.03), 'steel', s * (1.18 - i * 0.03), 0.95 + i * 0.2, 0.98);
  }
  // the cab: a tall box with a slanted brow, windows on three sides, a rack and lamps on its roof
  const K = [{ z: 0.12, w: 0.8, h: 0.5, y: 1.82, t: 0.88, c: 0.16 }, { z: 0.98, w: 0.82, h: 0.5, y: 1.82, t: 0.88, c: 0.16 }, { z: 1.4, w: 0.76, h: 0.3, y: 1.62, t: 0.9, c: 0.2 }];
  Y.add(loft(K), 'hull'); Y.fine(band(K, 0.2, 0.32, 0.012), 'mark'); Y.fine(band(K, 0.62, 0.65, 0.01), 'dark');
  Y.add(box(1.52, 0.09, 1.02), 'dark', 0, 2.33, 0.56); Y.add(box(1.36, 0.06, 0.34), 'hull', 0, 2.31, 1.14, { rx: 0.3 });                                 // its roof, and a visor over the glass
  { const a = [0, 2.16, 1.115], b = [0, 1.86, 1.40]; Y.fine(bar(a, b, 1.3, 0.05), 'dark'); L.add(bar([0, 2.13, 1.165], [0, 1.9, 1.385], 1.14, 0.04), 'lit', 0, 0.005, 0.012); for (const x of [-0.29, 0.29]) Y.fine(bar([x, 2.17, 1.15], [x, 1.86, 1.44], 0.06, 0.07), 'hull'); }
  for (const s of [-1, 1]){ Y.fine(box(0.05, 0.4, 0.46), 'dark', s * 0.775, 1.98, 0.86, { rz: s * 0.1 }); L.add(box(0.05, 0.29, 0.34), 'lit', s * 0.79, 1.98, 0.86, { rz: s * 0.1 }); Y.fine(box(0.03, 0.06, 0.14), 'steel', s * 0.83, 1.66, 0.42);
    Y.add(rod(0.1, 0.13, 0.12, 12), 'steel', s * 0.62, 1.36, 1.48); L.add(rod(0.1, 0.1, 0.03, 12), 'lit', s * 0.62, 1.36, 1.55);                         // headlamps, and two more on the roof
    Y.add(rod(0.09, 0.12, 0.14, 10), 'steel', s * 0.42, 2.46, 0.96); L.add(rod(0.09, 0.09, 0.03, 10), 'lit', s * 0.42, 2.46, 1.04); L.add(box(0.12, 0.07, 0.03), 'tail', s * 0.8, 1.04, -1.74);
    Y.add(new THREE.CylinderGeometry(0.075, 0.075, 1.2, 9), 'steel', s * 0.72, 1.92, 0.0); Y.fine(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 9), 'dark', s * 0.72, 1.86, 0.0); Y.fine(new THREE.CylinderGeometry(0.06, 0.09, 0.14, 9), 'dark', s * 0.72, 2.56, -0.02, { rx: -0.4 }); }   // the stacks
  Y.add(new THREE.CylinderGeometry(0.2, 0.23, 0.08, 12), 'steel', -0.25, 2.4, 0.42); Y.add(box(0.44, 0.14, 0.4), 'mark', 0.35, 2.44, 0.4); Y.fine(rod(0.035, 0.035, 0.7, 6), 'steel', 0, 2.42, 0.1, { ry: PI / 2 });
  Y.fine(new THREE.CylinderGeometry(0.012, 0.02, 1.0, 5), 'dark', -0.62, 2.85, 0.16); Y.fine(plate([[0, 0], [0, 0.2], [0.02, 0.2], [0.02, 0]], 0.3), 'mark', -0.62, 3.22, -0.06);
  for (let i = 0; i < 5; i++) Y.fine(box(0.66, 0.025, 0.03), 'dark', 0, 1.42 - i * 0.045, 1.49 + i * 0.012);                                            // the grille
  // the bed: rails, posts, a tailgate, the crane's foot
  for (const s of [-1, 1]){ for (const y of [1.5, 1.68]) Y.fine(rod(0.028, 0.028, 1.62, 6), 'steel', s * 0.94, y, -0.84); for (let i = 0; i < 4; i++) Y.add(box(0.06, 0.42, 0.06), 'dark', s * 0.94, 1.52, -1.62 + i * 0.52); }
  Y.add(box(1.84, 0.36, 0.07), 'hull', 0, 1.5, -1.68); for (let i = 0; i < 6; i++) Y.fine(box(0.16, 0.36, 0.08), i % 2 ? 'mark' : 'dark', -0.75 + i * 0.3, 1.5, -1.683, { k: 1 }); Y.fine(box(1.76, 0.05, 1.56), 'dark', 0, 1.36, -0.84);
  Y.add(new THREE.CylinderGeometry(0.13, 0.16, 0.74, 10), 'mark', -0.72, 1.7, -0.18); Y.add(ball(0.15, 10, 7), 'steel', -0.72, 2.12, -0.18); Y.add(bar([-0.72, 2.12, -0.18], [-0.3, 2.42, -1.1], 0.14, 0.18), 'mark'); Y.add(ball(0.11, 9, 6), 'steel', -0.3, 2.42, -1.1);
  Y.add(bar([-0.3, 2.42, -1.1], [-0.02, 2.24, -1.52], 0.1, 0.13), 'mark'); Y.fine(bar([-0.6, 1.94, -0.4], [-0.42, 2.26, -0.84], 0.06), 'steel'); Y.fine(bar([-0.02, 2.24, -1.52], [-0.02, 1.99, -1.52], 0.025), 'dark'); Y.fine(new THREE.TorusGeometry(0.06, 0.02, 5, 10), 'steel', -0.02, 1.94, -1.52);   // a crane, folded over the load
  for (let i = 0; i < 16; i++) Y.fine(box(0.035, 0.035, 0.035), 'steel', (i % 2 ? 1 : -1) * 1.045, 0.98 + (i % 4 > 1 ? 0.18 : 0), -1.5 + (i >> 1) * 0.36);   // rivets
  // the cores: three glass hearts in steel cages, lying across the bed, strapped
  for (let i = 0; i < 3; i++){ const z = -1.34 + i * 0.48, y = 1.6, q = { ry: PI / 2 };
    for (const x of [-0.6, 0, 0.6]) C.add(rod(0.22, 0.22, x ? 0.16 : 0.1, 8), 'steel', x, y, z, q); G.add(rod(0.155, 0.155, 1.1, 10), 'core', 0, y, z, q); for (let k = 0; k < 4; k++){ const a = k * PI / 2 + PI / 4; C.fine(rod(0.025, 0.025, 1.2, 5), 'dark', 0, y + Math.sin(a) * 0.19, z + Math.cos(a) * 0.19, q); }
    C.fine(box(0.03, 0.14, 0.14), 'mark', 0.69, y, z); C.add(box(1.3, 0.08, 0.3), 'dark', 0, 1.4, z); }
  for (const x of [-0.32, 0.32]){ C.fine(bar([x, 1.845, -1.5], [x, 1.845, -0.2], 0.07, 0.03), 'strap'); C.fine(bar([x, 1.845, -1.5], [x, 1.4, -1.64], 0.07, 0.03), 'strap'); C.fine(bar([x, 1.845, -0.2], [x, 1.4, -0.08], 0.07, 0.03), 'strap'); }
  // a link of the track (two pads and a bar), a road wheel
  const K1 = yard(1); K1.add(box(0.46, 0.06, 0.2), 'rubber', 0, 0, 0); K1.fine(box(0.46, 0.05, 0.07), 'steel', 0, 0.045, 0); K1.fine(box(0.1, 0.05, 0.24), 'dark', 0, -0.02, 0);
  const W = yard(2); W.add(new THREE.CylinderGeometry(0.27, 0.27, 0.34, 14).rotateZ(PI / 2), 'rubber'); for (const s of [-1, 1]){ W.fine(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 14).rotateZ(PI / 2), 'steel', s * 0.17); W.fine(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 8).rotateZ(PI / 2), 'mark', s * 0.2); for (let k = 0; k < 5; k++) W.fine(box(0.05, 0.05, 0.05), 'dark', s * 0.2, Math.cos(k * 1.257) * 0.13, Math.sin(k * 1.257) * 0.13); }
  return (made = { Y, L, C, G, K1, W });
}

export function buildCrawler(d = {}){
  const S = shapes(), col = d.color ?? 0x9a7a4e, eye = d.eye ?? 0xffa040, g = new THREE.Group();
  const dim = k => new THREE.Color(col).multiplyScalar(k).getHex();
  const P = { hull: col, dark: 0x4a4440, steel: 0x8c8880, mark: 0xb8552c, rubber: 0x35302e, strap: dim(1.35) };
  const body = worn(0xffffff), link = toonUnique(0xffffff); link.vertexColors = true;
  const lit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), ink = inkHull(0.018, 9);
  const mesh = (Y, mat, into, line = true) => { const b = Y.bake(P), m = new THREE.Mesh(b.geo, mat); m.castShadow = m.receiveShadow = !mat.isMeshBasicMaterial; into.add(m); if (line) into.add(new THREE.Mesh(b.ink, ink)); return m; };
  mesh(S.Y, body, g);
  Object.assign(P, { lit: new THREE.Color(eye).lerp(new THREE.Color(0xffe0a0), 0.45).getHex(), tail: 0xff3a24, core: eye }); mesh(S.L, lit, g, false);
  const load = new THREE.Group(); mesh(S.C, body, load); mesh(S.G, lit, load, false); g.add(load);
  // the running gear: every link of both tracks in one draw, every wheel in another
  const lk = S.K1.bake(P).geo, wh = S.W.bake(P).geo, links = new THREE.InstancedMesh(lk, link, LINKS * 2), wheels = new THREE.InstancedMesh(wh, link, 10);
  for (const m of [links, wheels]){ m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); }
  // (a dark loop behind the links, so the track has an outline and no daylight through it)
  { const sh = new THREE.Shape(); sh.absarc(HALF, 0, WR + 0.045, -PI / 2, PI / 2); sh.absarc(-HALF, 0, WR + 0.045, PI / 2, PI * 1.5); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.44, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.22).rotateY(PI / 2);
    for (const s of [-1, 1]){ const h = new THREE.Mesh(hullGeo(geo), ink); h.position.set(s * TX, WR + 0.05, 0); g.add(h); } }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), X = new THREE.Vector3(1, 0, 0);
  g.rotation.order = 'YXZ';
  let gone = 0, was = null, t = 0, rock = 0;
  const lay = () => {
    for (let i = 0; i < LINKS * 2; i++){ const [y, z, a] = along(i * LOOP / LINKS + gone); links.setMatrixAt(i, m4.compose(p.set(i < LINKS ? -TX : TX, y, z), q.setFromAxisAngle(X, a), one)); }
    for (let i = 0; i < 10; i++) wheels.setMatrixAt(i, m4.compose(p.set(i < 5 ? -TX : TX, WR + 0.05, -HALF + (i % 5) * HALF / 2), q.setFromAxisAngle(X, gone / 0.27), one));
    links.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = true;
  };
  lay();
  g.userData.roll = (dt) => {
    const at = g.position, d = was ? Math.min(0.5, Math.hypot(at.x - was.x, at.z - was.z)) / (g.scale.x || 1) : 0; (was ||= new THREE.Vector3()).copy(at); t += dt; rock += ((d > dt * 0.1 ? 1 : 0) - rock) * Math.min(1, dt * 4);
    if (d > 1e-5){ gone += d; lay(); }
    load.rotation.z = Math.sin(t * 3) * 0.02 * rock; load.position.y = Math.abs(Math.sin(t * 7)) * 0.015 * rock;
    g.rotation.x = Math.sin(t * 2.3) * 0.012 * rock; lit.color.setScalar(0.94 + 0.1 * Math.sin(t * 2.2));
  };
  g.scale.setScalar(d.scale || 1);
  return g;
}

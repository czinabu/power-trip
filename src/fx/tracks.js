// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* TRACKS: what crosses soft ground leaves a mark that stays a while. A world turns it on with `land.tracks` in data/lands.js
   ({ color, life }: on Orvane the salt is a crust, and every step breaks through to the red under it). EVERY track in the
   game goes through track(), whoever makes it, so a hunter reading a trail and a runner laying one use the same marks.

     track(pos, yaw, { kind: 'foot' | 'skid', size, k })   kind: a boot, or a dragged scrape (a skid, a runner, a heavy
                                                          thing) · size: m long · k: how deep, 0..1
   One instanced mesh draws them all, the oldest given up first, and they fade on the graphics card by their age, so a mark
   costs nothing after it is made. */
import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { groundAt } from '../world/collision.js';
import { qualityLevel } from '../engine/quality.js';

const MAX = 260, LIFE = 75, KIND = { foot: 0, skid: 1 };
function atlas(){
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128);
  const rag = (cx, cy, rx, ry, f, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 26; i++){ const a = i / 26 * Math.PI * 2, k = f * (1 + 0.13 * Math.sin(i * 2.4 + rx) + 0.08 * Math.sin(i * 5.1)); x.lineTo(cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k); } x.fill(); };
  for (const [f, col] of [[1.35, '#4a4a4a'], [1, '#fff']]){ rag(32, 46, 15, 26, f, col); rag(32, 97, 12, 14, f, col); }      // a boot: the sole, the heel, a broken lip round both
  for (const [f, col] of [[1.2, '#444'], [0.95, '#ddd'], [0.5, '#fff']]) rag(96, 64, 19, 50, f, col);                       // a scrape
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
let mesh = null, born = null, U = null, head = 0, now = 0, T = null;
function make(){
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  born = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); born.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aBorn', born);   // when, which kind, how deep
  U = { uNow: { value: 0 }, uLast: { value: LIFE } };
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, map: atlas(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec3 aBorn;\nuniform float uNow, uLast;\nvarying float vDeep;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
  vMapUv = vec2(vMapUv.x * 0.5 + aBorn.y * 0.5, vMapUv.y); vDeep = aBorn.z * (1.0 - smoothstep(0.65, 1.0, (uNow - aBorn.x) / uLast));`);
    sh.fragmentShader = 'varying float vDeep;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'float mk = smoothstep(0.12, 0.7, texture2D(map, vMapUv).r) * vDeep; if (mk < 0.02) discard; diffuseColor.a *= mk;');
  };
  m.customProgramCacheKey = () => 'tracks';
  mesh = new THREE.InstancedMesh(g, m, MAX); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.userData.noAO = true; mesh.count = 0;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/* a new arena: nobody has walked here. t: the land's tracks, or nothing for ground that takes none */
export function setTracks(t){
  T = t || null; head = 0; now = 0;
  if (mesh){ mesh.count = 0; scene.remove(mesh); }
  if (!T) return;
  if (!mesh) make();
  mesh.material.color.set(T.color); U.uLast.value = T.life ?? LIFE; scene.add(mesh);
}
export function track(pos, yaw, o = {}){
  if (!T || pos.y > 0.6 || groundAt(pos.x, pos.z, pos.y + 0.3) > 0.05) return;   // (a crate, a pad and a roof take none. pos may be an ankle's)
  const max = qualityLevel() === 'low' ? 110 : MAX, i = head % max, len = o.size ?? 0.34, kind = KIND[o.kind] ?? 0; head++;
  mesh.setMatrixAt(i, _m.compose(_p.set(pos.x, 0.012, pos.z), _q.setFromAxisAngle(UP, yaw + Math.PI), _s.set(len * (kind ? 0.55 : 0.9), 1, len * 1.12)));
  born.setXYZ(i, now, kind, o.k ?? 0.8);
  mesh.count = Math.min(max, Math.max(mesh.count, i + 1)); mesh.instanceMatrix.needsUpdate = born.needsUpdate = true;
}
export function updateTracks(dt){ if (T && dt > 0){ now += dt; U.uNow.value = now; } }

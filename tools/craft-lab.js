// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Craft lab (dev only: `npm run dev`, then open /tools/craft-lab.html): every ship that flies past (src/world/craft) on its
// own, turning, under a plain sun. ?kind=<name> shows one · &yaw=, &pitch= hold it still · window.LAB.shot(kind, yaw, pitch)
// gives a picture, LAB.count() the triangles in each.
import * as THREE from 'three';
import { craftMesh, trafficGeo, craftMat, flameMat } from '../src/world/craft/index.js';
import { destroyer, cruiser, portGeo } from '../src/world/craft/capital.js';
import { buildCrawler } from '../src/world/craft/crawler.js';
import { buildTruck } from '../src/world/craft/truck.js';

const q = new URLSearchParams(location.search);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x8fa8bc); scene.fog = new THREE.Fog(0x8fa8bc, 1e4, 2e4);
const sun = new THREE.DirectionalLight(0xfff0dc, 2.2); sun.position.set(-0.6, 1, 0.5); scene.add(sun, new THREE.HemisphereLight(0xbcd4f0, 0x6a6470, 1.3));
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 5000);
const cap = (Y, P, glow) => { const s = Y.bake(P, glow), g = new THREE.Group(); g.add(new THREE.Mesh(s.geo, craftMat), new THREE.Mesh(s.eng, flameMat)); if (Y.ports) g.add(new THREE.Mesh(portGeo(Y.ports), new THREE.MeshBasicMaterial({ color: 0xd8ecff }))); return g; };
const lane = k => { const g = new THREE.Group(); g.add(new THREE.Mesh(trafficGeo()[k], craftMat)); return g; };
const KINDS = Object.fromEntries([...['tie', 'xwing', 'gunship', 'dropship', 'freighter', 'lighter'].map(k => [k, () => craftMesh(k)]), ...['racer', 'cab', 'hauler'].map(k => [k, () => lane(k)]),
  ['crawler', () => buildCrawler()], ['truck', () => buildTruck(1)],
  ['destroyer', () => cap(destroyer(), { hull: 0x9aa0a8, dark: 0x5c626c, seam: 0x767c86, deep: 0x2a2e36, trim: 0x7a808a }, 0x9ad8ff)],
  ['cruiser', () => cap(cruiser(), { hull: 0xc8c0b0, dark: 0x8a6a5a, mark: 0xa05a40, seam: 0x988e80, deep: 0x2e2a2a, trim: 0x9a9082 }, 0xffb070)]]);
let on = null;
function show(kind){ if (on) scene.remove(on.g); const g = KINDS[kind](), b = new THREE.Box3().setFromObject(g.children[0]), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2; on = { g, c, R, kind }; scene.add(g); }
function look(yaw, pitch){ const d = on.R / Math.sin(cam.fov * Math.PI / 360) * 0.92; cam.position.set(on.c.x + Math.sin(yaw) * Math.cos(pitch) * d, on.c.y + Math.sin(pitch) * d, on.c.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(on.c); r.render(scene, cam); }
window.LAB = { kinds: Object.keys(KINDS), shot(kind, yaw, pitch){ show(kind); look(yaw, pitch); return r.domElement.toDataURL('image/jpeg', 0.9); },
  count: () => Object.fromEntries(Object.keys(KINDS).map(k => { let n = 0; KINDS[k]().traverse(m => { if (m.isMesh && m.material.side !== THREE.BackSide) n += (m.geometry.index || m.geometry.attributes.position).count / 3 * (m.count || 1); }); return [k, n]; })) };
show(q.get('kind') || 'xwing'); let t = 0;
if (!q.has('still')) (function spin(){ requestAnimationFrame(spin); look(q.has('yaw') ? +q.get('yaw') : (t += 0.006), +(q.get('pitch') || 0.3)); })();

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* OPEN COUNTRY SEEN FROM FAR OFF, for a zone with `far` (data/zones.js). world/zone-stream.js only builds the ground round a hero, which
   a city's streets hide and a valley does not: from a hilltop there would be bare floor past eighty metres.
     · farChunk: every chunk's tall things (trees, rocks, columns) as one plain mesh, there whenever the chunk itself isn't built. Same
       places, sizes and colours, few corners, no ink and no shadow, so the change-over is hard to see.
     · layHills: the hills (data/zone-tython.js HILLS), one mesh in the floor's own surface, so the grass, the light and the paths painted on
       the floor run straight up and over them. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { shared } from '../../state.js';
import { qualityLevel } from '../../engine/quality.js';
import { toonUnique } from '../ink.js';
import { butte, rng } from '../shapes.js';
import { elderArms, elderCrown, farPine } from './tython-look.js';
import { broadleafSilhouette } from './tython-nature.js';
import { terrainGrid } from '../../data/zone-tython.js';

const PI = Math.PI, cyl = (r0, r1, h, n = 5) => new THREE.CylinderGeometry(r0, r1, h, n, 1, true).translate(0, h / 2, 0), pick = (R, l) => l[R() * l.length | 0];
// each kind far off: [geometry, colour]…, its foot on the group's zero
const FAR = {
  pine: (p,C,R) => [[cyl(.014*p.h,.03*p.h,p.h*.88),C.bark], [farPine(p.r,p.h*.84,p.s,qualityLevel()==='low').translate(0,p.h*.2,0), [C.leaf,C.pine,C.pineD][R()*3|0]]],
  broadleaf: (p,C,R) => [[cyl(.31,.61,p.h*.62,7),C.bark], ...broadleafSilhouette(p,0).map(([q,tone])=>[q,[C.pine,C.leaf,C.leafL][tone]])],
  elder: (p,C) => [[cyl(p.r*.5,p.r*1.4,p.h*.8,7),C.bark], ...elderArms(p).map(([a,y,l])=>[cyl(p.r*.14,p.r*.34,l,4).rotateX(.95).rotateY(a).translate(0,y,0),C.bark]), ...elderCrown(p,1).map((q,i)=>[q,[C.leafL,C.leaf,C.pine][i%3]])],
  spire: (p, C) => [[butte(p.r * 0.98, p.h, p.s % 991, { slim: 0.95, seg: 12, flat: 1, skirt: 0.2 }), C.rock]],
  tythonspire:(p,C)=>[[butte(p.r*.98,p.h,p.s%991,{slim:.95,seg:12,flat:1,skirt:.2}),C.rock]],
  crag: (p, C) => p.h < 3 ? [] : [[butte(p.r * 0.98, p.h, p.s % 991, { slim: 0.35, seg: 10, flat: 1, skirt: 0.12 }), C.rock]],
  column: (p, C) => [[cyl(p.r * 0.88, p.r, p.h, 8), C.stone]],
  forgecolumn: (p,C)=>[[cyl(p.r*.88,p.r,p.h,8),C.stone]],
  forgehearth:(p,C)=>[[cyl(p.r,p.r,.5,12),C.stoneD??C.stone],[cyl(p.r*.55,p.r*.55,.7,12).translate(0,.5,0),C.stone]],
  ridgetent: (p, C) => [[new THREE.CylinderGeometry(1.7, 1.7, 3.9, 3, 1).rotateZ(PI / 2).rotateY(PI / 2).scale(1, 0.82, 1).translate(0, 0.72, 0).rotateY(p.yaw), p.s % 3 === 1 ? C.canvasD : C.canvas]],
  barrack: (p, C) => { const al = p.hx > p.hz, w = al ? p.hz : p.hx, l = al ? p.hx : p.hz, g = new THREE.CylinderGeometry(w, w, l * 2, 10, 1, false, 0, PI).rotateZ(PI / 2).rotateY(PI / 2).scale(1, p.h / w, 1); return [[al ? g.rotateY(PI / 2) : g, C.imp]]; },
  dwelling: (p, C) => [[new THREE.BoxGeometry(p.hx * 2, p.h, p.hz * 2).translate(0, p.h / 2, 0), C.adobe]],
  shanty: (p, C) => [[new THREE.BoxGeometry(p.hx * 2, p.h, p.hz * 2).translate(0, p.h / 2, 0), [C.wood, C.woodD, C.metal, C.wood, C.red, C.tile][p.tone]], [new THREE.BoxGeometry(p.hx * 2 + 0.9, 0.2, p.hz * 2 + 0.9).translate(0, p.h, 0), C.metalD]],
  shed: (p, C) => [[new THREE.BoxGeometry(p.hx * 2, p.h, p.hz * 2).translate(0, p.h / 2, 0), [C.wallB || C.metal, C.impM, C.metal][p.tone % 3]]],
  stack: (p, C) => [[new THREE.BoxGeometry(p.hx * 2, Math.min(2, p.n) * 2.7, p.hz * 2).translate(0, Math.min(2, p.n) * 1.35, 0), [C.red, C.tile, C.gold, C.impM, C.goldD, C.metal][p.tone]], ...(p.n > 2 ? [[new THREE.BoxGeometry(p.hx * 1.6, (p.n - 2) * 2.7, p.hz * 1.6).translate(0, p.n * 1.35 + 2.7, 0), [C.tile, C.gold, C.impM, C.red, C.metal, C.goldD][p.tone]]] : [])],
  house: (p, C) => p.ruined || !C.wallA ? [] : [[new THREE.BoxGeometry(p.hx * 2, p.h + 0.77, p.hz * 2).translate(0, p.h / 2 + 0.38, 0), [C.clay1, C.clay2, C.clay3][p.tone % 3]], ...(p.dome ? [[new THREE.SphereGeometry(p.dome, 10, 5, 0, PI * 2, 0, PI / 2).translate(0, p.h + 0.8, 0), C.tile]] : [])],
  blind: (p, C) => [[new THREE.BoxGeometry(p.hx * 2, p.h, p.hz * 2).translate(0, p.h / 2, 0), C.wall]],
  bunker: (p, C) => [[new THREE.BoxGeometry(p.hx * 2, p.h, p.hz * 2).translate(0, p.h / 2, 0), C.wall]],
  pod: (p, C) => [[new THREE.BoxGeometry(p.hx * 2, 4, p.hz * 2).translate(0, 2, 0), C.impD]],
  slab: (p, C) => [[new THREE.BoxGeometry(p.hx * 2, p.h, p.hz * 2).translate(0, p.h / 2, 0), C.wall]],
  vat: (p, C) => [[cyl(p.r * 0.9, p.r, p.h, 10), C.metal]],
  tank: (p, C) => [[new THREE.CylinderGeometry(p.r, p.r, p.h, 10).translate(0, p.y + p.h / 2, 0), C.metal]],
  rock: (p, C) => p.r < 1.4 ? [] : [[new THREE.DodecahedronGeometry(p.r, 0).translate(0, p.r * 0.36, 0), C.rock]],
  heap: (p, C) => [[cyl(p.r * 0.2, p.r, 1.5, 8), C.parcelD]],
  shelter: (p, C) => [[new THREE.BoxGeometry(p.hx * 2, 0.1, p.hz * 2).translate(0, 2.3, 0), [C.cloth1, C.cloth2, C.cloth3, C.cloth4][p.s % 4]]],
  pylon: (p, C) => [[cyl(0.62, 0.78, p.h, 6), C.impD]],
  // (Jakku: the plates standing in the sand, and the town, are seen from her engines)
  hullfin: (p, C) => [[new THREE.CylinderGeometry(p.w * 0.6, p.w * 1.3, p.h * 0.9, 4, 1).rotateY(PI / 4).scale(1, 1, 0.12).rotateZ(p.lean || 0).rotateY(p.yaw).translate(0, p.h * 0.45, 0), [C.skin, C.skinD, C.skin2, C.hull, C.skin][p.tone % 5]]],
  sledhouse: (p, C) => [[new THREE.BoxGeometry(p.hx * 2 + 0.4, 0.14, p.hz * 2 + 1).translate(0, p.h, 0), [C.cloth1, C.cloth2, C.cloth3, C.cloth4][p.tone % 4]], [new THREE.BoxGeometry(p.hx * 1.9, p.h - 0.3, p.hz * 1.8).translate(0, p.h / 2 + 0.1, 0), C.woodD]],
  beehive: (p, C) => [[new THREE.SphereGeometry(p.r, 12, 7, 0, PI * 2, 0, PI / 2).scale(1, 1.5, 1), C.clay2]],
  // (Vorran: the yard is looked down on from her decks, so its rows of boxes and plates are there to the edge of it)
  tin: (p, C) => Array.from({ length: p.n }, (_, i) => [new THREE.BoxGeometry(p.al ? 6 : 2.4, 2.56, p.al ? 2.4 : 6).translate(0, 1.28 + 2.6 * i, 0), C['tin' + ((p.tone + i * 2) % 5 + 1)]]),
  tinhouse: (p, C) => Array.from({ length: p.n }, (_, i) => [new THREE.BoxGeometry(6, 2.56, 2.4).translate(p.o[i], 1.28 + 2.6 * i, 0), C['tin' + ((p.tone + i * 3) % 5 + 1)]]),
  platerack: (p, C) => [[new THREE.CylinderGeometry(0.2, 1.5, 3.5, 4, 1).rotateY(PI / 4).scale(3.8, 1, 1).translate(0, 1.75, 0), [C.newplate, C.old1, C.old2, C.old3][p.tone % 4]]],
  plateheap: (p, C) => p.deck ? [] : [[new THREE.BoxGeometry(p.hx * 1.9, p.h, p.hz * 1.9).translate(0, p.h / 2, 0), [C.newplate, C.old1, C.old2, C.old3][p.tone % 4]]],
  bigtank: (p, C) => [[cyl(p.r, p.r, p.h, 16), C.pale], [new THREE.SphereGeometry(p.r, 14, 4, 0, PI * 2, 0, PI / 2).scale(1, 0.22, 1).translate(0, p.h, 0), C.metal]],
  sodium: (p, C) => [[cyl(0.16, 0.2, p.h, 5), C.metalD], [new THREE.BoxGeometry(1.8, 0.3, 0.6).translate(0, p.h, 0), C.metalD]],
  enginebell: (p, C) => [[cyl(p.r * 0.42, p.r, 9.4, 16), C.scorch || C.metalD]],
  steelhouse: (p, C) => !C.tin1 ? [] : [[new THREE.BoxGeometry(p.hx * 2, p.h, p.hz * 2).translate(0, p.h / 2, 0), C.impM], ...(p.top ? [[new THREE.BoxGeometry(p.top[2] * 2, p.top[4], p.top[3] * 2).translate(p.top[0], p.h + p.top[4] / 2, p.top[1]), C.metal]] : [])],
  namestone: (p, C) => [[new THREE.BoxGeometry(0.24, p.h, 0.8).translate(0, p.h / 2, 0), C.stone]],
};
let mat = null;
export function farChunk(c, pal, root){
  const parts = [], col = new THREE.Color();
  for (const p of c.pieces){
    const f = FAR[p.t]; if (!f) continue; const R = rng(p.s || 1);
    for (const [g0, hex] of f(p, pal, R)){
      const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count, a = new Float32Array(n * 3); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      col.setHex(hex); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g.translate(p.x, p.y || p.gy || 0, p.z));
    }
  }
  if (!parts.length) return;
  if (!mat){ mat = toonUnique(0xffffff); mat.vertexColors = true; }
  c.far = new THREE.Mesh(mergeGeometries(parts), mat); c.far.name = 'zone-far'; Object.assign(c.far.userData, { noBake: true, passThrough: true, noLens: true, noOutline: true }); root.add(c.far);
}
export function layHills(plan, root){
  if(plan.tythonTerrain&&shared.floorMesh){
    const {heights,n,step,half}=terrainGrid(),N=n+1,P=[],U=[],I=[];
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
      P.push(-half+i*step,heights[j*N+i],-half+j*step);U.push(i/n,1-j/n);
      if(i<n&&j<n){const a=j*N+i,b=a+1,c=a+N,d=c+1;I.push(a,c,b,b,c,d);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere();
    const m=new THREE.Mesh(g,shared.floorMesh.material);m.name='tython-carved-terrain';m.receiveShadow=true;m.castShadow=qualityLevel()!=='low';Object.assign(m.userData,{noBake:true,passThrough:true,noLens:true,noOutline:true});root.add(m);shared.floorMesh.visible=false;return;
  }
  const hills = plan.pieces.filter(p => p.t === 'hill'), floor = shared.floorMesh; if (!hills.length || !floor) return;
  const W = shared.arenaHalf * 2, D = (shared.arenaHalfZ || shared.arenaHalf) * 2, P = [], U = [], N = [], I = [], nr = 20, na = 56;
  for (const h of hills){
    const at = P.length / 3; for (let j = 0; j <= nr; j++) for (let i = 0; i < na; i++){
      const a = i / na * Math.PI * 2, q = j / nr, x = h.x + Math.cos(a) * h.a * q, z = h.z + Math.sin(a) * h.b * q, k = 1 - q * q, y = h.h * k * k, d = -4 * h.h * k; P.push(x, y + 0.012, z); U.push(x / W + 0.5, 0.5 - z / D);
      const n = new THREE.Vector3(-d * (x - h.x) / h.a ** 2, 1, -d * (z - h.z) / h.b ** 2).normalize(); N.push(n.x, n.y, n.z);
      if (j < nr){ const b = at + j * na + i, c = at + j * na + (i + 1) % na; I.push(b, c, b + na, c, c + na, b + na); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, floor.material); m.name = 'zone-hills'; m.receiveShadow = true; Object.assign(m.userData, { noBake: true, passThrough: true, noLens: true, noOutline: true }); root.add(m);
}

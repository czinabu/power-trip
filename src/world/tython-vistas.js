// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Tython's real valley stops at its cliffs. The land beyond is an art backdrop only:
// a dark, wooded first ridge opens into two colder ranges. Perspective, not a bigger map.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const blend = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;
// Indices go clockwise from north. Lower saddles leave the existing ship, falls
// and temple room to own the view. Each row supplies a different skyline, not
// equally spaced individual cones. Radius and height are metres at valley scale.
const RANGES = [
  { r: 430, rise: 162, span: 155, count: 280, rows: 20, seed: 3,
    heights: [0.16, 0.28, 0.84, 1.11, 0.32, 0.58, 0.8, 0.31, 0.7, 0.93, 0.82, 0.39, 0.44, 0.38, 1.0, 1.22, 0.63, 0.79, 0.96, 0.84, 0.32, 1.07, 0.78, 0.48],
    shade: 0x293f4b, sun: 0x91a18d, tree: 0x44634b, snow: 0xbfc6bb },
  { r: 850, rise: 354, span: 267, count: 264, rows: 17, seed: 7,
    heights: [0.45, 0.63, 0.85, 0.83, 1.18, 1.02, 0.49, 0.87, 0.6, 0.39, 0.79, 0.58, 0.8, 0.84, 1.0, 0.48, 0.65, 0.85, 0.65, 0.47, 0.81, 0.74, 1.07, 0.91],
    shade: 0x3c536e, sun: 0x8c9da8, tree: 0x526e65, snow: 0xd7d9cc },
  { r: 1480, rise: 730, span: 400, count: 240, rows: 15, seed: 11,
    heights: [0.62, 1.05, 0.89, 0.66, 0.82, 0.94, 1.04, 0.47, 0.63, 0.71, 1.05, 0.86, 0.88, 0.62, 0.72, 0.74, 0.98, 0.87, 0.58, 0.67, 0.84, 0.68, 0.82, 0.61],
    shade: 0x536a88, sun: 0xa1b2be, tree: 0x71899b, snow: 0xdce4e8 },
];
const along = (l, a) => {
  const u = a * l.length / TAU, i = Math.floor(u), t = u - i, n = l.length;
  const p = l[(i - 1 + n) % n], q = l[i % n], r = l[(i + 1) % n], s = l[(i + 2) % n];
  return q + .5 * t * ((r - p) + t * ((2 * p - 5 * q + 4 * r - s) + t * (3 * (q - r) + s - p)));
};
const grain = (a, q, s) => Math.sin(a * 53 + q * 18 + s) * .46 + Math.sin(a * 89 - q * 22 + s * 2) * .31 + Math.cos(a * 139 + q * 31) * .23;
const shoulder = (a, q, s) => .50 * Math.sin(a * 19 - q * 3 + s) + .34 * Math.sin(a * 31 + q * 9 - s) + .16 * Math.sin(a * 47 - q * 15 + s * 2);
const sunlight = new THREE.Vector3(.714, .476, -.508).normalize();
const material = new THREE.MeshBasicMaterial({ vertexColors: true });
// The first range rises in two weathered, forested terraces. Step heights
// vary with angular position; the far snow ranges remain steep ridges.
const BED = [0,.09,.20,.37,.42,.44,.56,.68,.69,.81,.98,1,.92,.80,.66,.56,.46,.34,.19,.08,0];
const bed = q => {const t=q*(BED.length-1), k=Math.min(BED.length-2,Math.floor(t)); return mix(BED[k],BED[k+1],t-k);};
function highForest(P,I,C,start,n,m,layer,s,scale){
  if(layer>1) return;
  const aCol=new THREE.Color(layer ? 0x627f6e : 0x385846), bCol=new THREE.Color(layer ? 0x879889 : 0x73926b);
  // Tiny grouped trees give a human-readable yardstick for the far geology.
  // Vertices are seated on the existing ridge grid (not a new surface), and
  // use the same batched silhouette and fog as the ranges.
  const rows=layer?[Math.round(m*.28)]:[4,7,10,13], color=new THREE.Color();
  for(const j of rows)for(let i=0;i<n;i+=2){
    const a=i*TAU/n, pattern=Math.sin(a*17+s)*.60 + Math.cos(a*9-s+j)*.33 + Math.sin(a*37-j)*.15;
    if(pattern<.06 || Math.sin(i*41.27+j*83.36+s)<-.48) continue;
    const k0=(start+j*n+i)*3, p=[P[k0],P[k0+1],P[k0+2]];
    const h=(8+3.8*(1+Math.sin(i*11.1+j*1.9+s)))*(layer?1.5:1)*scale;
    // Keep boughs clustered tightly over the actual shelf.
    for(let t=0;t<2;t++){
      const r=h*(.23-t*.09), y=p[1]+h*(.02+t*.30), k=P.length/3, xx=p[0]+h*.11*Math.sin(a*3.4), zz=p[2]+h*.12*Math.cos(a*2.8);
      P.push(xx,y+h*.68,zz); color.copy(bCol).multiplyScalar(.93+t*.04); C.push(color.r,color.g,color.b);
      for(let v=0;v<5;v++){
        const a1=v*TAU/5+a*13;
        P.push(xx+Math.cos(a1)*r,y,zz+Math.sin(a1)*r);
        color.copy(aCol).lerp(bCol,Math.max(0,Math.cos(a1-.50))*.28); C.push(color.r,color.g,color.b);
      }
      for(let v=0;v<5;v++) I.push(k,k+1+(v+1)%5,k+1+v);
    }
  }
}


/* A fallen high aqueduct across a cliff shelf. It belongs to the view, not
   the zone plan: two surviving arches, one torn spring, and no intact deck
   or landing. Lit into the same vertex-colored batch as the mountains. */
function fallenAqueduct(P, I, C, scale, halfZ){
  const baseZ = -Math.max(256, halfZ + 64), angle = 0.13;
  const stone = new THREE.Color(0xab9e83), slab = new THREE.Color(0x918c76), base = new THREE.Color(0x586868), moss = new THREE.Color(0x657a5b);
  const lit = new THREE.Color(), nrm = new THREE.Vector3();
  const put = (g, col, green = 0) => {
    g.rotateY(angle).translate(128 * scale, 0, baseZ);
    const at = g.attributes.position, n = g.attributes.normal, off = P.length / 3;
    for (let i = 0; i < at.count; i++){
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i);
      nrm.fromBufferAttribute(n, i);
      const sun = Math.max(0, nrm.dot(sunlight));
      const chip = Math.sin(x * 1.07 + y * .52) * Math.sin(z * 2.3 - y * .18);
      lit.copy(col).lerp(moss, green * blend(chip + nrm.y * .3, .12, 1.05));
      lit.multiplyScalar(.60 + .42 * sun + .12 * Math.max(0, nrm.y) + .072 * chip);
      P.push(x, y, z); C.push(lit.r, lit.g, lit.b);
    }
    for (let i = 0, k = g.index?.count ?? at.count; i < k; i++) I.push(off + (g.index ? g.index.getX(i) : i));
    g.dispose();
  };
  const box = (x,y,z,w,h,d,c,g=0,t=0) => put(new THREE.BoxGeometry(w,h,d).rotateZ(t).translate(x,y,z).scale(scale,scale,scale),c,g);
  // Exposed footings partly join the existing north escarpment so the columns
  // are founded on a visible shelf, not set floating on the horizon.
  for (const [x, y, sx, sy, sz, turn] of [[-56,38,20,37,21,.9],[-31,37,24,36,16,.38],[0,32,25,32,19,1.78],[29,40,28,35,18,2.33],[54,34,21,38,22,.73]]){
    put(new THREE.DodecahedronGeometry(1,1).scale(sx,sy,sz).rotateY(turn).translate(x,y,-7).scale(scale,scale,scale),base,.45);
  }
  for (const [x, h, t] of [[-58,31,.025],[-39,41,-.04],[-13,44,0],[13,44,0],[39,38,.07],[54,18,-.13]]){
    const y = 44 + h / 2;
    box(x, 46, 0, 11.5, 8, 13.5, slab, .24, t);
    box(x, y, 0, 7.4, h, 10, stone, .15, t);
    box(x, 44 + h - 2.2, .0, 9.6, 4.4, 11.6, slab, .26, t);
    if (h > 30) box(x, 44 + h - 17, 5.15, 8.2, 1.3, 1.22, slab, .15, t);
  }
  const arc = (x, a0, a1, seed) => {
    const r = 10, h = 12.4, y = 75.6, depth = 10;
    // A few tapering voussoirs read where the rim catches the light; open
    // missing segments make the fracture obvious from the playable valley.
    for (let j = a0; j < a1; j++){
      const l = j * Math.PI / 11 + .009, b = (j + 1) * Math.PI / 11 - .009;
      const q = new THREE.Shape(), ring = (a, r0, h0) => [x + Math.cos(a) * r0, y + Math.sin(a) * h0];
      q.moveTo(...ring(l, r, h));
      q.lineTo(...ring(b, r, h)); q.lineTo(...ring(b, r + 4.7, h + 4.35));
      q.lineTo(...ring(l, r + 4.7, h + 4.35)); q.closePath();
      put(new THREE.ExtrudeGeometry(q, { depth, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -depth / 2).scale(scale,scale,scale), (j + seed) % 4 ? stone : slab, (j+seed)%3 ? .14 : .43);
    }
  };
  arc(-26, 0, 11, 1); arc(0, 0, 11, 3); arc(26, 2, 11, 1);
  arc(-52, 0, 3, 1); arc(52, 8, 11, 0);
  for (const [x,y,w,t] of [[-31,95,37,.01],[-4,96,15,-.03],[11,96,12,-.09],[23,94,15,.17],[-51,90,8,-.11],[34,90,7,.23]]){
    box(x,y,0,w,3.4,12.3,slab,.33,t); box(x-0.4,y+2.15,0,w-1,.9,12.8,stone,.28,t);
  }
  // Existing pine colors on the abandoned foot, no separate tree draws.
  for (const [x,y,z,h] of [[-59,69,5,12],[-45,73,-5,13],[-39,45,14,10],[43,69,-1,14],[51,61,4,11],[55,49,8,15]]){
    for (let i=0;i<3;i++) put(new THREE.ConeGeometry(h * (.24-i*.055), h*.56, 6).translate(x,y+h*(.27+i*.20),z).scale(scale,scale,scale),moss,.34);
  }
}
/* One indexed, vertex-painted draw for all 3 ranges. Self-shading is baked in the
   vertex colors; no shadow surfaces or depth-normal pass in the distance. */
export function buildTythonVistas(parent, opts, half, halfZ){
  const scale = Math.max(opts.scale ?? 1, Math.hypot(half, halfZ) / 280);
  const P = [], I = [], C = [];
  for (const [layer, v] of RANGES.entries()){
    const { count: n, rows: m, seed: s } = v, start = P.length / 3;
    for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++){
      const a = i * TAU / n, q = j / m;
      const folded = shoulder(a, q, s);
      const ridge = along(v.heights, a) * (.99 + folded * .19 + grain(a, .5, s) * .043);
      const t = q * 2 - 1;
      const mass = layer===0 ? bed(q) : Math.pow(Math.max(0,1-Math.abs(t)), .73);
      const r = v.r + v.span * (t + Math.sin(a * (2 + layer) + s) * .24 + Math.sin(a * 7 - s) * .095 + folded * .057 * mass);
      const notch = Math.pow(Math.abs(Math.sin(a*(layer===0?43:37)+s+q*2.9)),.52);
      const crease = (.10 + layer*.03) * (notch-.67) * Math.sin(q*Math.PI);
      const squeeze = layer===0 ? 1 + .12*shoulder(a,q,s*2)*Math.sin(q*Math.PI) : 1;
      const y = v.rise * mass * (ridge + folded*.14*(1-mass) + crease) * squeeze - 7;
      const x = Math.sin(a), z = -Math.cos(a);
      // A circle can reach inside a square's corner. Leave clearance even
      // at the lowest, nearest foot so the art never overhangs a route.
      const clear = Math.min((half + 24) / Math.max(.001, Math.abs(x)), (halfZ + 24) / Math.max(.001, Math.abs(z)));
      const d = r * Math.max(scale, clear / (v.r - v.span * 1.34));
      P.push(x * d, y * scale, z * d);
    }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++){
      const a = start + j * n + i, b = start + j * n + (i + 1) % n;
      if ((i + j) % 2) I.push(a, b, a + n, b, b + n, a + n);
      else I.push(a, b, b + n, a, b + n, a + n);
    }
    // Share verts across the ridge so any texture you see comes from stone
    // strata and snow bands, never from seams between the triangles.
    const g = new THREE.BufferGeometry();
    const xyz = P.slice(start * 3);
    g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    g.setIndex(I.slice(-m * n * 6).map(k => k - start));
    g.computeVertexNormals();
    const norm = g.attributes.normal, sh = new THREE.Color(v.shade), hi = new THREE.Color(v.sun), forest = new THREE.Color(v.tree), ice = new THREE.Color(v.snow);
    const c = new THREE.Color(), normal = new THREE.Vector3();
    for (let k = 0; k < xyz.length / 3; k++){
      const [i, j] = [k % n, Math.floor(k / n)], a = i * TAU / n, q = j / m, h = xyz[k * 3 + 1] / (v.rise * scale);
      normal.fromBufferAttribute(norm, k);
      if (normal.y < 0) normal.negate(); // upward terrain surface used only for vertex lighting
      const d = Math.max(0, normal.dot(sunlight)), folded = shoulder(a, q, s), grit = grain(a, q, s);
      const strata = Math.sin(h * 29 + Math.sin(a * 13 + q * 4) * 1.9) * .64 + grain(a, q, s + 3) * .36;
      c.copy(sh).lerp(hi, blend(d + folded*.12, .05, .88));
      c.lerp(forest, (1 - blend(h + folded * .17, .18, .61)) * blend(normal.y, .20, .78) * (layer===0 ? .95 : .72));
      if (layer) c.lerp(ice, blend(h + folded * .14 + grit * .065, .48 - layer * .07, .85 - layer * .085) * blend(normal.y + .17, .2, .8) * (.52 + d * .43));
      c.multiplyScalar(1 + strata * (.30 - layer*.045) + grit*.08);
      C.push(c.r, c.g, c.b);
    }
    g.dispose();
    highForest(P,I,C,start,n,m,layer,s,scale);
  }
  if (opts.aqueduct) fallenAqueduct(P, I, C, scale, halfZ);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  geo.setIndex(I);
  geo.computeBoundingSphere();
  const vista = new THREE.Mesh(geo, material);
  vista.name = 'tython-distant-ranges';
  Object.assign(vista.userData, { noBake: true, noAO: true, noLens: true, passThrough: true, noOutline: true });
  parent.add(vista);
}

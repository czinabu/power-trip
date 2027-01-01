// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TEMPLE'S PEOPLE: the Jedi, the younglings and the archivists who live in the hidden temple on Tython (the hub's
// wings, world/arenas/tython.js). They are hero-model figures, the same as the story's cast in a cutscene (game/cast.js:
// a face that blinks, robes on the cloth sim), dressed and placed from data/temple-folk.js. They only walk their rounds,
// talk among themselves and go through their drills: nobody to fight, though each is as solid as anybody (world/persons.js). Where
// each one is comes from the game clock (G.gt), not from anything they remember, so every screen in a co-op party sees
// them in the same places. A hero figure costs far more to draw than a prop, so a wing keeps to a handful.

import { person } from '../persons.js';
import { kneel } from '../../game/kneeling.js';
import { shared, G } from '../../state.js';
import { heroSlowly, stepFigure, forgetCastFigure, joinCast } from '../../game/cast.js';
import { through } from '../../engine/slowly.js';
import { sendSlowly, cardFull } from '../../engine/send.js';
import { settleSlowly, carryCloth } from '../../player/model/cloth.js';
import { playerPos } from '../../player/helpers.js';
import { groundAt } from '../collision.js';
import { qualityLevel } from '../../engine/quality.js';
import { LINK_CORRIDOR } from '../../data/temple-link.js';
import { HUB_FOLK, FOLK_LOOKS, folkFigure } from '../../data/temple-folk.js';
import { homeIn, homeHas } from '../../game/home-folk.js';
import { HOME_TUNE } from '../../data/home-folk.js';
import { homePeople, homeSlowly, homeTrooper } from './home-figures.js';
import { homeProp, footShade } from './home-props.js';
import { commsSpeaker } from '../../game/story.js';
import { hear } from '../../game/hear.js';
import * as THREE from 'three';
import { slim } from '../../player/model/slim.js';
import { HIDDEN_LAYER } from '../../player/model/merge.js';
export { slim };   // (moved to player/model/slim.js: co-op partners slim down too)

let folk = [];   // this wing's people: { F (the live hero figure), cheap (its far figure: frames), p (data/temple-folk.js), near }
// up close a person is the live hero figure; further off, a frozen copy of it takes its place (the far figure, below) and
// the live one's cloth and face stop being worked. Only the nearest few are live at once (NEAR)

function* figure(kind, seed){
  const L = FOLK_LOOKS[kind], target = yield* heroSlowly(folkFigure(kind, seed));
  const F = { g: target.group, target, kind: 'hero', own: true, scale: L.scale || 1, walk: null, talk: false, look: null, t: seed * 1.7, gest: 0, turn: 0,
    sort: kind, seed, child: (L.scale || 1) < 0.8, helmet: L.as === 'mando' && kind !== 'foundling' };
  target.group.scale.setScalar(F.scale);
  slim(target, { wears: L.as === 'mando' ? 'mando' : null });
  // a training saber in hand and lit (the drill)
  const hilt = target.saberHand;
  if (hilt && L.drawn){ hilt.visible = true; if (target.blade){ target.blade.blade.visible = target.blade.glow.visible = true; } }
  return F;
}
// The original meshes merged into a hero outfit remain in its skeleton as
// transform drivers. Temple figures never switch outfits or reveal these
// driver layers. Retain their exact Object3D hierarchy, skeletons, material
// and transforms, but release references to mesh buffers that cannot draw.
// Do not dispose source geometry: it may still be used by a hero elsewhere.
const hiddenDriverGeo=new THREE.BufferGeometry();
hiddenDriverGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(0),3));
hiddenDriverGeo.boundingSphere=new THREE.Sphere(new THREE.Vector3(),0);
function trimTempleDrivers(F){
  if(F.kind!=='hero'||F.templeDriversTrimmed)return;
  const drivers=1<<HIDDEN_LAYER;
  F.g.traverse(o=>{
    if(!o.isMesh||(o.layers.mask|0)!==drivers)return;
    o.geometry=hiddenDriverGeo;o.userData.keepGeo=true;
  });
  F.templeDriversTrimmed=true;
}
/* the FAR FIGURE: the person's own hero figure, posed and then frozen. Every visible piece of it is folded into one mesh
   per kind of surface (in vertex colours), its outlines into one more, a lit blade into another: half a dozen draws
   where the live figure is a hundred, in the same shape and shading, so the swap between the two (NEAR) is hard to see. Whoever moves gets a few frames of it
   (FRAMES: a stride, a drill), flicked through in step with where the live figure's limbs would be */
const FRAMES = { walk: 8, drill: 8 };
/* the far figure's surfaces: one material for each way the hero model shades a surface (cloth, leather, skin, metal:
   player/model/styles.js inkSurface, its rim light and dark fill), white, coloured by the vertices instead. Shared by
   everyone in the temple */
const foldMats = new Map();
function foldMat(src){
  const key = (src.customProgramCacheKey ? src.customProgramCacheKey() : 'toon') + '|' + (src.gradientMap ? src.gradientMap.uuid : '');
  let m = foldMats.get(key);
  if (!m){
    m = src.clone(); m.color.set(0xffffff); m.vertexColors = true; m.emissive?.set(0); m.map = null;
    m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey;
    foldMats.set(key, m);
  }
  return m;
}
/* FOLD as it goes, down to what can be seen from across a hall: every point snaps to a grid of FAR_CELL metres (less
   than a pixel from where the far figure takes over), the points sharing a cell (and a colour, and a side) become one,
   and the triangles that shrink to nothing go. The live figure is some forty thousand triangles; this keeps about half */
const FAR_CELL = { body: 0.045, low: 0.06, ink: 0.05 };   // (metres: the low tier, a phone's, folds the body coarser)
const _was = new THREE.Matrix4();
// a growing run of numbers, without a JS array's boxing
const run = (T = Float32Array) => ({ a: new T(4096), n: 0 });
/* a hero's body is one merged piece whose colour, metal and detail ride on each point (player/model/merge.js), so the
   fold carries them too, with a colour the person's own material or plate tints worked out here */
const INK_AT = { inkCol: 3, inkSurf: 4, inkSel: 1, inkBias: 1 };
const inkOf = (geo) => geo.attributes.inkCol && geo.attributes.inkSel ? Object.keys(INK_AT).filter(k => geo.attributes[k]).map(k => [k, INK_AT[k], geo.attributes[k].array]) : null;
const inkTint = (sel, mat) => sel < 0.5 ? null : sel < 1.5 ? mat.color : mat.userData.plate || null;
const room = (R, k) => { if (R.n + k > R.a.length){ const b = new R.a.constructor(Math.max(R.a.length * 2, R.n + k)); b.set(R.a); R.a = b; } };
const bucket = (cell, colour) => ({ cell, key: new Map(), tones: new Map(), pos: run(), nor: run(), cnt: run(), col: colour ? run() : null, ink: null, idx: run(Uint32Array), m: 0 });
function* snapshot(F){
  // A paused room preparation may coexist with the ordinary far-pose baker.
  // Every matrix and vertex map must belong to its own generator.
  const _m=new THREE.Matrix4(), _inv=new THREE.Matrix4(), _b=new THREE.Matrix4(), _bi=new THREE.Matrix4();
  let _map = new Int32Array(4096);
  const g = F.g, shown = g.visible;
  g.visible = true; g.updateWorldMatrix(true, true);
  const pieces = []; g.traverseVisible(o => { if (o.isMesh && (!F.templeDriversTrimmed || (o.layers.mask & 1))) pieces.push(o); });
  g.visible = shown;
  _inv.copy(g.matrixWorld).invert();
  const cellB = qualityLevel() === 'low' ? FAR_CELL.low : FAR_CELL.body;
  const body = new Map(), other = new Map();   // (body: by the kind of surface, in vertex colours; other: the outlines and the glow, each on its own material)
  const M = new Float32Array(16);
  for (const o of pieces){
    const P = o.isMesh && o.geometry.attributes.position, mat = o.material;
    if (!P || Array.isArray(mat) || mat.visible === false || P.isInterleavedBufferAttribute) continue;
    const fold = mat.isMeshToonMaterial && !mat.transparent ? foldMat(mat) : null;
    const B = fold ? (body.get(fold) || body.set(fold, bucket(cellB, true)).get(fold)) : (other.get(mat) || other.set(mat, bucket(FAR_CELL.ink, false)).get(mat));
    _m.multiplyMatrices(_inv, o.matrixWorld);
    // a skinned piece: each bone's whole matrix into the figure's space, so a point is the weighted sum of a few of them
    let bones = null, si = null, sw = null;
    if (o.isSkinnedMesh && o.skeleton){
      const sk = o.skeleton; bones = new Float32Array(sk.bones.length * 16);
      si = o.geometry.attributes.skinIndex.array; sw = o.geometry.attributes.skinWeight.array;
      // (bound 'attached', the usual way, the bind's inverse is the piece's own world matrix, refreshed only as three.js
      // draws it: worked out here instead, or a figure just moved into place would fold as if still where it was built)
      const into = o.bindMode === 'attached' ? _inv : _bi.multiplyMatrices(_m, o.bindMatrixInverse);
      for (let k = 0; k < sk.bones.length; k++){
        _b.multiplyMatrices(sk.bones[k].matrixWorld, sk.boneInverses[k]).multiply(o.bindMatrix).premultiply(into);
        bones.set(_b.elements, k * 16);
      }
    } else M.set(_m.elements);
    const N = o.geometry.attributes.normal, pa = P.array, na = N && !N.isInterleavedBufferAttribute ? N.array : null, nv = P.count;
    const cell = B.cell, tone = fold ? (() => { const c = mat.color, h = c.getHex(); let t = B.tones.get(h); if (t === undefined){ t = B.tones.size; B.tones.set(h, t); } return t; })() : 0;
    if (_map.length < nv) _map = new Int32Array(nv * 2);
    room(B.pos, nv * 3); room(B.nor, nv * 3); room(B.cnt, nv); if (B.col) room(B.col, nv * 3);
    const ink = B.col ? inkOf(o.geometry) : null;
    if (ink){ B.ink = B.ink || {}; for (const [k, w] of ink) room(B.ink[k] = B.ink[k] || run(), nv * w); }
    // each point of the piece once: where it lands, and which cell (which folded point) it joins
    for (let j = 0; j < nv; j++){
      if ((j & 2047) === 2047) yield;
      const x = pa[j * 3], y = pa[j * 3 + 1], z = pa[j * 3 + 2];
      const nx = na ? na[j * 3] : 0, ny = na ? na[j * 3 + 1] : 1, nz = na ? na[j * 3 + 2] : 0;
      if (bones){   // (blend the bones' matrices for this point)
        M.fill(0);
        for (let w = 0; w < 4; w++){
          const wt = sw[j * 4 + w]; if (!wt) continue;
          const o16 = si[j * 4 + w] * 16;
          for (let q = 0; q < 16; q++) M[q] += bones[o16 + q] * wt;
        }
      }
      const e = M;
      const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
      let mx = e[0] * nx + e[4] * ny + e[8] * nz, my = e[1] * nx + e[5] * ny + e[9] * nz, mz = e[2] * nx + e[6] * ny + e[10] * nz;
      const l = Math.hypot(mx, my, mz) || 1; mx /= l; my /= l; mz /= l;
      // the cell, roughly which way the point faces (the two sides of a thin robe share cells, and mustn't share a
      // normal) and its colour, as one number
      let shade = tone;
      if (ink){   // (its own colour, in 6 steps each way)
        const c = ink[0][2], s6 = (v) => Math.min(5, Math.round(Math.sqrt(v) * 5));
        shade = (s6(c[j * 3]) * 6 + s6(c[j * 3 + 1])) * 6 + s6(c[j * 3 + 2]);
      }
      const k = ((((Math.round(X / cell) + 256) * 512 + (Math.round(Y / cell) + 256)) * 512 + (Math.round(Z / cell) + 256)) * 125
            + (Math.round(mx * 1.4) + 2) + (Math.round(my * 1.4) + 2) * 5 + (Math.round(mz * 1.4) + 2) * 25) * 256 + shade;
      let v = B.key.get(k);
      if (v === undefined){
        v = B.m++; B.key.set(k, v);
        B.pos.a[v * 3] = B.pos.a[v * 3 + 1] = B.pos.a[v * 3 + 2] = 0; B.nor.a[v * 3] = B.nor.a[v * 3 + 1] = B.nor.a[v * 3 + 2] = 0; B.cnt.a[v] = 0;
        if (B.col){ const c = mat.color; B.col.a[v * 3] = c.r; B.col.a[v * 3 + 1] = c.g; B.col.a[v * 3 + 2] = c.b; }
        if (ink){
          for (const [k, w, a] of ink) for (let q = 0; q < w; q++) B.ink[k].a[v * w + q] = a[j * w + q];
          const t = inkTint(B.ink.inkSel.a[v], mat), C = B.ink.inkCol.a;
          if (t){ C[v * 3] *= t.r; C[v * 3 + 1] *= t.g; C[v * 3 + 2] *= t.b; }
          B.ink.inkSel.a[v] = 0; B.col.a[v * 3] = B.col.a[v * 3 + 1] = B.col.a[v * 3 + 2] = 1;
        }
      }
      B.cnt.a[v]++; B.pos.a[v * 3] += X; B.pos.a[v * 3 + 1] += Y; B.pos.a[v * 3 + 2] += Z;
      B.nor.a[v * 3] += mx; B.nor.a[v * 3 + 1] += my; B.nor.a[v * 3 + 2] += mz;
      _map[j] = v;
    }
    B.pos.n = B.nor.n = B.m * 3; B.cnt.n = B.m; if (B.col) B.col.n = B.m * 3; if (B.ink) for (const k in B.ink) B.ink[k].n = B.m * INK_AT[k];
    // its triangles, onto the folded points (a mirrored piece, the left of a pair, turned round: three.js turns its
    // faces when it draws it, so the fold must too), less those that fold to nothing
    const ix = o.geometry.index ? o.geometry.index.array : null, nt = ix ? ix.length : nv, flip = _m.determinant() < 0;
    room(B.idx, nt);
    const out = B.idx.a;
    for (let i = 0; i < nt; i += 3){
      if (i % 24576 === 24573) yield;
      const a = _map[ix ? ix[i] : i], b = _map[ix ? ix[i + 1] : i + 1], c = _map[ix ? ix[i + 2] : i + 2];
      if (a === b || b === c || a === c) continue;
      out[B.idx.n++] = a; out[B.idx.n++] = flip ? c : b; out[B.idx.n++] = flip ? b : c;
    }
    yield;   // (a piece at a time: stepTempleFolk spreads a frame's baking over a few frames)
  }
  const frame = new THREE.Group();
  const mesh = (B, mat) => {
    const m = B.m, pos = B.pos.a.slice(0, m * 3), nor = B.nor.a.slice(0, m * 3), cnt = B.cnt.a;
    for (let v = 0; v < m; v++){
      pos[v * 3] /= cnt[v]; pos[v * 3 + 1] /= cnt[v]; pos[v * 3 + 2] /= cnt[v];
      const l = Math.hypot(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]) || 1;
      nor[v * 3] /= l; nor[v * 3 + 1] /= l; nor[v * 3 + 2] /= l;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (B.col) geo.setAttribute('color', new THREE.BufferAttribute(B.col.a.slice(0, m * 3), 3));
    if (B.ink) for (const k in B.ink) geo.setAttribute(k, new THREE.BufferAttribute(B.ink[k].a.slice(0, m * INK_AT[k]), INK_AT[k]));
    geo.setIndex(new THREE.BufferAttribute(m > 65535 ? B.idx.a.slice(0, B.idx.n) : new Uint16Array(B.idx.a.subarray(0, B.idx.n)), 1));
    if (!B.col) geo.setAttribute('inkWide', new THREE.BufferAttribute(new Float32Array(m).fill(1), 1));   // (the ink's own width: player/model/styles.js. Without it the outline lies on the body and shows through as black patches)
    geo.computeBoundingSphere();
    const Me = new THREE.Mesh(geo, mat); Me.castShadow = Me.receiveShadow = false; Me.matrixAutoUpdate = false;
    Me.userData.noBake = true; Me.userData.passThrough = true;
    frame.add(Me);
  };
  for (const [m, B] of [...body, ...other]) if (B.idx.n){ mesh(B, m); yield; }
  frame.userData.noBake = true; frame.userData.passThrough = true;
  return frame;
}
/* pose the figure the way frame i of its far figure shows it */
function* poseFrame(f, i){
  const { F, p } = f;
  if (p.loop){ F.walking = true; F.stride = 1; F.ph = i / f.frames.length * PI2 - 1 / 60 * 5.6; stepFigure(F, 1 / 60); }
  else stepFigure(F, 0);
  if (p.drill) drill(F, (i / f.frames.length * PI2 - (p.phase || 0)) / p.drill, p.drill, p.phase || 0);
  if (p.kneel) kneel(F);
  F.target.vis.updateWorldMatrix(true, true);
  yield* settleSlowly(F.target, p.loop || p.drill ? 0.25 : 0.6);
}
function* bakeFrame(f, i){
  yield* poseFrame(f, i);
  yield;
  const fr = yield* snapshot(f.F);
  yield* sendSlowly(fr);   // (to the graphics card now, not all of a room's people at the first sight of them)
  fr.visible = false;
  if (f.frames[i]){ f.cheap.remove(f.frames[i]); for (const M of f.frames[i].children) M.geometry.dispose(); }
  f.frames[i] = fr; f.cheap.add(fr); f.shown = -1;
}
const drain = (it) => { while (!it.next().done); };
const PI2 = Math.PI * 2;
const frameOf = (f, t) => {   // which frame of the far figure: where in its stride or its drill they are now
  const n = f.frames.length;
  if (n < 2) return 0;
  const k = f.p.loop ? walkPhase(f, t) : t * f.p.drill + (f.p.phase || 0);
  return Math.round((((k % PI2) + PI2) % PI2) / PI2 * n) % n;
};
const walkPhase = (f, t) => t * 5.6 + f.seed * 1.3;   // (the stride's phase: game/cast.js steps F.ph at 5.6 a second)
function put(F, x, z, yaw, parent = shared.arenaGroup){
  F.g.position.set(x, 0, z); F.g.rotation.y = yaw;
  F.g.traverse(o => { o.userData.noBake = true; o.userData.passThrough = true; });
  parent.add(F.g);
}

// a closed loop of points, walked at `speed` m/s, `lead` metres along it: where on it at time t, and which way it heads
function onLoop(pts, speed, lead, t){
  let L = 0; const seg = [];
  for (let i = 0; i < pts.length; i++){ const a = pts[i], b = pts[(i + 1) % pts.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, d, L]); L += d; }
  const d = ((t * speed + lead) % L + L) % L, s = seg.find(q => d >= q[3] && d < q[3] + q[2]) || seg[0], k = (d - s[3]) / (s[2] || 1);
  return [s[0][0] + (s[1][0] - s[0][0]) * k, s[0][1] + (s[1][1] - s[0][1]) * k, Math.atan2(s[1][0] - s[0][0], s[1][1] - s[0][1])];
}

/* build a wing's people (world/arenas/tython.js, covert-hub.js, inside the wing's build: they go with the arena when it's
   cleared). `st` is how far the hub has grown (game/hub-growth.js): someone with `grow` is home only once it's restored,
   someone with `ruin` only until then. Each far figure starts as one frame; the rest of a mover's frames are baked a few a
   frame after (stepTempleFolk) */
// Each deferred room owns its immutable roster, places, and explicit local parent.
// Props are static-owned: never rebuild them while resuming actor jobs.
const roomPlans = new Map();
const warmModels = new Map();
const actorKey=(room,p,n)=>[room||'local',p.home?.id||p.beside||p.kind,n].join(':');
// Same authored appearance/pose data, excluding floor sampled from geometry.
const actorSignature=({p,n,seed})=>JSON.stringify([n,seed,{...p,home:p.home?{...p.home,floor:undefined}:null}]);
const bodySlowly=({p,n,seed})=>p.does?homeSlowly(p,n):figure(p.kind,seed);
const makeBody=spec=>through(bodySlowly(spec));
function releaseActor(f, other = null){
  forgetCastFigure(f.F);
  const objects=[f.F.g,f.cheap,f.shade].filter(Boolean);
  for(const o of objects) o.removeFromParent();
  // Geometry may be shared with another actor/scene. Do not invalidate
  // shared materials or textures; cached body assets remain usable.
  const retained=other||new Set();
  if(!other) shared.arenaGroup?.traverse(o=>{if(o.geometry)retained.add(o.geometry);});
  const freed=new Set();
  for(const root of objects) root.traverse(o=>{
    if(o.geometry && !o.userData.keepGeo && !retained.has(o.geometry) && !freed.has(o.geometry)){freed.add(o.geometry);o.geometry.dispose();}
  });
}
export function clearTempleFolk(){
  for(const f of folk) forgetCastFigure(f.F);
  for(const plan of roomPlans.values()){
    for(const f of plan.staged) forgetCastFigure(f.F);
    if(plan.current) forgetCastFigure(plan.current.f.F);
  }
  for(const {F} of warmModels.values())forgetCastFigure(F);
  warmModels.clear();folk=[]; bakeQueue=[]; baking=sending=null; places=[];roomPlans.clear();
}
// Called from the synchronous local static transaction, both on first build
// and subsequent detail acquisition. No actor creation or registry changes.
export function buildTempleHomeStatic(wing, st, hub='temple'){
  const home=hub==='citadel'?'kamino':hub;
  const under=homeIn(home,wing,st).map(P=>[P,groundAt(P.at[0],P.at[1],1)]);
  return under.map(([P,floor])=>{P.floor=floor;for(const q of P.props||[])homeProp(q);return P;});
}
function roster(wing,hub,st,here){
  const done=id=>!st||st.restored.has(id),home=hub==='citadel'?'kamino':hub,has=what=>[].concat(what).some(w=>homeHas(home,st,w));
  return [...(HUB_FOLK[hub]?.[wing]||[]),...here.flatMap(q=>homePeople(q.P))]
    .map((p,n)=>({p,n,seed:p.seed??n}))
    .filter(({p})=>!(p.yields&&has(p.yields))&&!((p.grow&&!done(p.grow)&&!(p.or&&has(p.or)))||(p.ruin&&done(p.ruin))||(p.hoth!=null&&!((st?.hoth||0)>p.hoth))));
}
// Run while the initial loading screen is up, never from a live movement
// callback. Build the exact actual hero bodies for rooms not yet constructed;
// detached figures don't render, collide, appear in voice lookup or tick.
// Floor placement and frame-zero baking happen only on room preparation.
export function prewarmTempleFolkModels(st,wings){
  const start=performance.now(),times={},counts={},seen=new Set();
  for(const wing of wings){
    const plan=roomPlans.get(wing);if(plan&&(plan.ready||plan.next||plan.current))continue;
    const here=homeIn('temple',wing,st).map(P=>({P}));
    times[wing]=0;counts[wing]=0;
    for(const spec of plan?.people||roster(wing,'temple',st,here)){
      const key=actorKey(wing,spec.p,spec.n),signature=actorSignature(spec);
      seen.add(key);
      if(warmModels.get(key)?.signature===signature){counts[wing]++;continue;}
      const t=performance.now(),F=makeBody(spec);times[wing]+=performance.now()-t;
      if(!F)continue;
      trimTempleDrivers(F);forgetCastFigure(F);warmModels.set(key,{F,signature,room:wing});counts[wing]++;
    }
  }
  // A new host growth card must never promote stale appearance data.
  for(const [key,v] of warmModels)if(wings.includes(v.room)&&!seen.has(key))warmModels.delete(key);
  return {elapsed:performance.now()-start,counts,times,...templeFolkMemory()};
}
export function templeFolkMemory(){
  const geos=new Set(),mats=new Set(),textures=new Set(),roots=[];
  for(const {F} of warmModels.values())roots.push(F.g);
  for(const f of folk)roots.push(f.F.g,f.cheap,f.shade);
  for(const p of roomPlans.values()){
    for(const f of [...p.staged,...(p.current?[p.current.f]:[])])roots.push(f.F.g,f.cheap,f.shade);
  }
  let meshes=0;
  for(const root of roots)root?.traverse(o=>{if(!o.isMesh)return;meshes++;if(o.geometry)geos.add(o.geometry);for(const m of [].concat(o.material||[])){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
  let geometryBytes=0,textureImageBytes=0;
  for(const g of geos){for(const a of Object.values(g.attributes||{}))geometryBytes+=a.array?.byteLength||0;geometryBytes+=g.index?.array?.byteLength||0;}
  for(const t of textures){const i=t.image;if(i?.width&&i?.height)textureImageBytes+=i.data?.byteLength||i.width*i.height*4;}
  return {prewarmed:warmModels.size,resident:folk.length,meshes,geometries:geos.size,geometryBytes,materials:mats.size,textures:textures.size,textureImageBytes};
}
const warmed=(spec,room)=>warmModels.get(actorKey(room,spec.p,spec.n))?.signature===actorSignature(spec);
function makeFolk(spec,plan,localBuild=false,made=null){
  const {p,n,seed}=spec,{here,origin,room,parent}=plan;
  const key=actorKey(room,p,n),warm=warmModels.get(key);
  let F;
  if(warm?.signature===actorSignature(spec)){F=warm.F;warmModels.delete(key);if(p.does)joinCast(F);plan.metrics.cacheHits=(plan.metrics.cacheHits||0)+1;}
  else{if(warm)warmModels.delete(key);F=made||makeBody(spec);plan.metrics.cacheMisses=(plan.metrics.cacheMisses||0)+1;}
  if(!F)return null;
  if(room)trimTempleDrivers(F);
  const at=p.loop?onLoop(p.loop,p.speed,p.lead||0,G.gt||0):[p.x,p.z,p.face||0];
  if(p.toward)at[2]=Math.atan2(p.toward[0]-at[0],p.toward[1]-at[1]);
  const ground=(x,z,cap)=>groundAt(x+(localBuild?0:origin?.x||0),z+(localBuild?0:origin?.z||0),cap);
  put(F,at[0],at[1],at[2],parent);
  F.worldOrigin=localBuild?null:origin;
  if(p.does) F.tin=p.wears==='bucket';else F.busy=!!(p.drill||p.kneel);
  if(p.toward) F.look={x:p.toward[0],z:p.toward[1]};
  const floor=p.home?p.home.floor:null;F.floor=floor;
  // Stable logical identity is independent of any evictable mesh UUID.
  const f={F,p,seed,near:false,origin,room,key,place:p.home?here.find(q=>q.P===p.home):null};
  F.g.userData.templeFolkKey=key;
  if(F.kind!=='hero'){
    F.floor??=ground(at[0],at[1],1);F.g.position.y=F.floor;
    Object.assign(f,{body:true,yaw:at[2]});stepBody(f,1/60);return f;
  }
  const cheap=new THREE.Group();
  cheap.position.set(at[0],floor??ground(at[0],at[1],3),at[1]);cheap.rotation.y=at[2];cheap.scale.setScalar(F.scale);
  F.g.position.y=cheap.position.y;
  cheap.userData.noBake=true;cheap.userData.passThrough=true;cheap.userData.templeFolkKey=key;
  parent.add(person(cheap));
  Object.assign(f,{cheap,frames:new Array(p.loop?FRAMES.walk:p.drill?FRAMES.drill:1).fill(null),shown:-1});
  // Explicit parent, no shared.arenaGroup swap even within this job.
  if(!p.loop) f.shade=footShade(at[0],cheap.position.y,at[1],.62*F.scale,parent);
  return f;
}
function publishActor(f){
  if(f.place)f.place.F=f.F;
  if(!f.body){
    f.F.g.visible=false;f.cheap.visible=true;
    if(f.frames[0]){f.frames[0].visible=true;f.shown=0;}
    if(f.shade)f.shade.visible=true;
    for(let i=1;i<f.frames.length;i++)bakeQueue.push([f,i]);
  }else f.F.g.visible=true;
  folk.push(f);
}
export function templeFolk(wing,hub='temple',st=null,link=null){
  if(!link?.append)clearTempleFolk();
  const origin=link?.origin||null,room=link?.room||null,parent=link?.actorParent||shared.arenaGroup;
  if(room&&roomPlans.has(room))throw Error('Duplicate temple folk room: '+room);
  const homeData=link?.homeData||buildTempleHomeStatic(wing,st,hub);
  const here=homeData.map(P=>({P,F:null,host:!!st?.host,story:st?.story,origin,room}));
  places.push(...here);
  const plan={room,origin,parent,here,people:roster(wing,hub,st,here),staged:[],current:null,next:0,ready:false,resident:true,metrics:{steps:0,maxStepMs:0,modelMaxMs:0,bakeMaxMs:0,totalMs:0}};
  if(room)roomPlans.set(room,plan);
  if(link?.deferFolk){
    // The builder may still be in local collision coordinates; scheduling
    // begins only after installation of the room's world transform/records.
    plan.ready=plan.people.length===0;return;
  }
  for(const spec of plan.people){
    const f=makeFolk(spec,plan,true);if(!f)continue;
    if(!f.body)drain(bakeFrame(f,0));
    publishActor(f);
  }
  plan.next=plan.people.length;plan.ready=true;
}
export const templeFolkReady=wing=>!!roomPlans.get(wing)?.ready;
export function templeFolkStats(wing){
  const stat=p=>({resident:p.resident,ready:p.ready,roster:p.people.length,live:folk.filter(f=>f.room===p.room).length,staged:p.staged.length+(p.current?1:0),places:p.here.map(q=>({id:q.P.id,stage:q.P.n,hasBody:!!q.F})),...p.metrics});
  return wing?roomPlans.has(wing)?stat(roomPlans.get(wing)):null:Object.fromEntries([...roomPlans].map(([k,p])=>[k,stat(p)]));
}
// A body that wasn't warmed is put together a piece at a time (plan.body), like
// everything else here: no single step is long.
// Frame zero (the expensive fold/cloth work) resumes on later frames;
// construction, publication and coordinates never leak across room contexts.
export function stepTempleFolkPreparation(wing,deadline=performance.now()+3){
  const plan=roomPlans.get(wing);
  if(!plan||!plan.resident)return false;if(plan.ready)return true;
  const t0=performance.now(),m=plan.metrics;let built=false;
  try{
    while(performance.now()<deadline){
      if(plan.current){
        const t=performance.now(),job=plan.current,result=job.it.next();
        m.bakeMaxMs=Math.max(m.bakeMaxMs,performance.now()-t);
        if(result.done){plan.staged.push(job.f);plan.current=null;}
        continue;
      }
      if(plan.next===plan.people.length){
        // Publish all at once: a room either has its correct roster/places or
        // stays unavailable behind the residency gate.
        for(const f of plan.staged)publishActor(f);
        plan.staged=[];plan.ready=true;break;
      }
      if(plan.body){
        const t=performance.now(),r=plan.body.next();
        m.modelMaxMs=Math.max(m.modelMaxMs,performance.now()-t);
        if(r.done){plan.body=null;plan.made=r.value;plan.madeFor=plan.next;}
        continue;
      }
      if(built)break;
      const spec=plan.people[plan.next];
      if(plan.madeFor!==plan.next&&!warmed(spec,plan.room)){plan.body=bodySlowly(spec);continue;}
      const t=performance.now(),f=makeFolk(spec,plan,false,plan.made);plan.made=null;plan.next++;built=true;
      m.modelMaxMs=Math.max(m.modelMaxMs,performance.now()-t);
      if(!f)continue;
      f.F.g.visible=false;if(f.cheap)f.cheap.visible=false;if(f.shade)f.shade.visible=false;
      if(f.body)plan.staged.push(f);else plan.current={f,it:bakeFrame(f,0)};
      // Do not start a second body in the same tick, even when time remains.
    }
  }finally{
    const ms=performance.now()-t0;m.steps++;m.totalMs+=ms;m.maxStepMs=Math.max(m.maxStepMs,ms);
  }
  return plan.ready;
}
export function cancelTempleFolkPreparation(wing){
  const plan=roomPlans.get(wing);if(!plan||plan.ready)return false;
  plan.current?.it.return?.();plan.body?.return?.();plan.body=plan.made=null;plan.madeFor=-1;
  const pending=[...plan.staged,...(plan.current?[plan.current.f]:[])];
  for(const f of pending)releaseActor(f);
  plan.current=null;plan.staged=[];plan.next=0;return true;
}
export function setFolkRoomResident(wing,resident){
  const plan=roomPlans.get(wing);if(!plan)return false;
  if(resident){plan.resident=true;if(!plan.people.length)plan.ready=true;return plan.ready;}
  // Active room, currently speaking figures and training scenes are pinned.
  // Scheduler additionally pins local/remote players and their corridors.
  if(wing===G.hubWing||wing===shared.templeRooms?.active||folk.some(f=>f.room===wing&&f.F.name&&commsSpeaker()===f.F.name))return false;
  cancelTempleFolkPreparation(wing);
  const retiring=folk.filter(f=>f.room===wing),drop=new Set(retiring);
  if(baking&&drop.has(baking.job[0])){baking.it.return?.();baking=null;}
  bakeQueue=bakeQueue.filter(([f])=>!drop.has(f));
  folk=folk.filter(f=>!drop.has(f));
  for(const q of plan.here)q.F=null;
  for(const f of retiring)releaseActor(f);
  plan.next=0;plan.ready=false;plan.resident=false;return true;
}
let bakeQueue = [], baking = null, sending = null, places = [];
// the places of the wing in memory, and who is in each: { P (data/home-folk.js, as it is now), F (null: nobody), host, story } (game/home-talk.js)
export const homePlaces = () => places.filter(q=>!q.room||q.room===G.hubWing&&templeFolkReady(q.room));
// somebody at home: they look round at whoever comes near, and talk when their line is up
function heed(F, p, me, dt){
  if (!p.does) return;
  const g = F.g.position, d = Math.hypot(me.x - g.x, me.z - g.z), on = !!p.home && !p.home.quiet && d < HOME_TUNE.notice && d > 0.4;
  F.notice = Math.max(0, Math.min(1, (F.notice || 0) + (on ? dt : -dt) * 2.2)); (F.eyes ||= new THREE.Vector3()).set(me.x, me.y + 1.75, me.z); F.heard = d < 24;
  F.talk = !!F.name && commsSpeaker() === F.name; if (F.target) hear(F.target, F.name);
  if (p.does === 'stand' || F.kind !== 'hero') F.look = on ? F.eyes : p.toward ? { x: p.toward[0], z: p.toward[1] } : null;
}
function stepBody(f, dt){
  const { F, p } = f; if (F.step){ F.step(dt, f.yaw); F.g.position.y = F.floor; return; }
  stepFigure(F, dt); F.g.position.y = F.floor;
  const off = Math.atan2(Math.sin(F.g.rotation.y - f.yaw), Math.cos(F.g.rotation.y - f.yaw)), most = p.does === 'stand' ? 0.9 : 0;   // (turned to you, but no further than somebody standing there would)
  F.g.rotation.y = f.yaw + Math.max(-most, Math.min(most, off)); homeTrooper(F, p, dt);
}
// a scene has the floor of the training grounds (`mat`: a lesson with the Padawan, game/hub.js says so): whoever is on it steps out
const MAT = { wing: 'training', x: -6, z: -18, r: 9 };
let matTaken = false;
const inTheWay = (x, z, room) => matTaken && (!room || room === MAT.wing) && G.hubWing === MAT.wing && Math.hypot(x - MAT.x, z - MAT.z) < MAT.r;
const BAKE_MS = { low: 2, medium: 3, high: 4 };   // (a frame's time spent baking far figures, by quality tier)

/* how many are the live figure at once, and from how far: fewer on the low tier (engine/quality.js), which phones sit on */
export const NEAR = { low: { dist: 22, max: 3 }, medium: { dist: 26, max: 4 }, high: { dist: 30, max: 4 }, keep: 3 };

/* once a frame in the temple (game/hub.js updateHub) */
export function stepTempleFolk(dt, mat = false){
  matTaken = mat;
  if (!folk.length) return;
  if (!folk[0].F.g.parent){ folk = []; bakeQueue = []; baking = null; return; }   // (the wing was cleared away)
  const t = G.gt, me = playerPos(), N = NEAR[qualityLevel()] || NEAR.low;
  const localMe=f=>f.origin ? {x:me.x-f.origin.x,y:me.y,z:me.z-f.origin.z} : me;
  // The linked wing retains each person's frame zero, but does not keep an
  // unseen room's seven extra pose meshes indefinitely. Preserve active and
  // potentially visible doorway figures; restore missing frames with the
  // same existing time-budgeted baker, never rebuilding the person itself.
  for(const f of folk) if(f.origin) f.F.worldOrigin=f.origin;
  const linked=shared.templeRooms;
  if(linked){
    const atPortal=Math.abs(me.x-LINK_CORRIDOR.split)<42 && Math.abs(me.z)<28;
    for(const f of folk){
      if(!f.room || f.body || f.frames.length<2) continue;
      const p=localMe(f), dist=Math.hypot(f.cheap.position.x-p.x,f.cheap.position.z-p.z);
      // Hysteresis keeps the gallery transition from thrashing the baker.
      const dormant=f.room!==linked.active && dist>(f.bakeDormant?65:80) && !atPortal;
      if(dormant===!!f.bakeDormant) continue;
      f.bakeDormant=dormant;
      if(!dormant) continue;
      for(let i=1;i<f.frames.length;i++){
        const fr=f.frames[i]; if(!fr)continue;
        f.cheap.remove(fr);for(const M of fr.children)M.geometry.dispose();
        f.frames[i]=null;f.shown=-1;bakeQueue.push([f,i]);
      }
    }
    if(baking?.job[0].bakeDormant){bakeQueue.push(baking.job);baking=null;}
  }
  // the rest of the far figures' frames, baked a few milliseconds a frame (BAKE_MS), a piece of the figure at a time. A
  // frame is never baked for someone who is the live figure: baking poses them, so whoever comes near goes to the back
  const until = performance.now() + (BAKE_MS[qualityLevel()] ?? 2);
  do {
    // (and before those, everybody's live body goes to the graphics card while they are still their far figure: engine/send.js.
    // All of it at the first sight of them up close stopped the picture)
    if (!sending){ const f = folk.find(f => !f.sent); if (f){ f.sent = true; sending = sendSlowly(f.F.g); } }
    if (sending){ if (sending.next().done) sending = null; continue; }
    if (!baking){
      const k = bakeQueue.findIndex(([f]) => !f.near && !f.bakeDormant);
      if (k < 0) break;
      const [job] = bakeQueue.splice(k, 1);
      baking = { job, it: bakeFrame(job[0], job[1]) };
    }
    if (baking.job[0].near){ bakeQueue.push(baking.job); baking = null; continue; }
    if (baking.it.next().done) baking = null;
  } while (performance.now() < until && !cardFull());
  // who is near enough to be the live figure: the nearest few inside N.dist. Whoever is one already counts as NEAR.keep
  // metres nearer, so someone at the edge doesn't flick back and forth
  const d = folk.map(f => {const p=localMe(f);return f.body ? 1e9 : Math.hypot(f.cheap.position.x - p.x, f.cheap.position.z - p.z) - (f.near ? NEAR.keep : 0);});
  const order = folk.map((_, i) => i).filter(i => d[i] < N.dist).sort((a, b) => d[a] - d[b]).slice(0, N.max);
  folk.forEach((f, i) => {
    if (f.body) return;
    const near = order.includes(i);
    if (near !== f.near){
      f.near = near; f.F.g.visible = near; f.cheap.visible = !near;
      if (near){   // (taking up the pose the far figure showed: the same place, the same point in the stride)
        const F = f.F;
        _was.copy(F.g.matrixWorld);   // (its robe comes along as it last hung: hanging it afresh froze the picture for a moment)
        F.g.position.copy(f.cheap.position); F.g.rotation.y = f.cheap.rotation.y; carryCloth(F.target, F.g, _was);
        if (f.p.loop){ F.walking = true; F.stride = 1; F.ph = walkPhase(f, t); }
        F.target.vis.position.y = 0;
        stepFigure(F, 0);
        if (f.p.drill) drill(F, t, f.p.drill, f.p.phase || 0);
        if (f.p.kneel) kneel(F);
        F.target.vis.updateWorldMatrix(true, true);
      }
    }
  });
  for (const f of folk){
    const { F, p, cheap } = f;
    const local=localMe(f);
    heed(F, p, local, dt);
    if (f.body){
      F.g.visible = !inTheWay(F.g.position.x, F.g.position.z, f.room);
      if (Math.hypot(F.g.position.x - local.x, F.g.position.z - local.z) < N.dist) stepBody(f, dt);
      continue;
    }
    const out = inTheWay(cheap.position.x, cheap.position.z, f.room); cheap.visible = !f.near && !out; F.g.visible = f.near && !out; if (f.shade) f.shade.visible = !out;
    if (p.loop){
      const [x, z, yaw] = onLoop(p.loop, p.speed, p.lead || 0, t);
      cheap.position.x = x; cheap.position.z = z;
      // (turning a corner: the body comes round over a moment, not in one jump)
      cheap.rotation.y += Math.atan2(Math.sin(yaw - cheap.rotation.y), Math.cos(yaw - cheap.rotation.y)) * Math.min(1, dt * 6);
      cheap.position.y = groundAt(x+(f.origin?.x||0), z+(f.origin?.z||0), 3);
      F.walking = true;
    }
    if (!f.near){   // (the far figure is all that's seen: the live one rests)
      const i = f.frames[frameOf(f, t)] ? frameOf(f, t) : 0;
      if (i !== f.shown){ f.frames.forEach((fr, j) => { if (fr) fr.visible = j === i; }); f.shown = i; }
      continue;
    }
    F.g.position.x = cheap.position.x; F.g.position.z = cheap.position.z; F.g.position.y = cheap.position.y; F.g.rotation.y = cheap.rotation.y;
    // a pair in conversation takes turns: each talks for a few seconds, then listens
    if (p.talk != null) F.talk = Math.floor(t / 4.5 + p.talk) % 2 === 0;
    stepFigure(F, dt); if (F.floor != null) F.g.position.y = F.floor;
    if (p.drill) drill(F, t, p.drill, p.phase || 0);
    if (p.kneel) kneel(F);
  }
}

/* the drill: the saber arm comes up into a guard, cuts down and across, back to guard, on the master's count */
export function drill(F, t, rate, phase){
  const R = F.target.rig, k = t * rate + phase, cut = Math.sin(k), across = Math.cos(k);
  R.armR.sh.rotation.set(-1.05 - cut * 0.55, -0.25 + across * 0.3, -0.35);
  R.armR.el.rotation.set(-0.55 + cut * 0.35, 0, 0);
  R.armL.sh.rotation.set(-0.7 - cut * 0.4, 0.3, 0.35);
  R.armL.el.rotation.set(-0.9, 0, 0);
  R.torso.rotation.y = across * 0.18;
}

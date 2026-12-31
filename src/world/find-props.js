// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT STANDS AT A FIND (data/finds.js says what each hero finds, game/secrets.js places and runs it): the Jedi's holocron on
// its plinth and the kyber in its hollow, the Mandalorian's lost beskar on a cairn and his lockbox, a fallen brother's
// rifle and helmet and the army's supply cache. Modelled in Blender (tools/blender/gear/finds.py, in gear-prizes.glb); the
// helmets, the planted rifle and the frozen jetpack are the heroes' own (player/model/).
//
// WHAT IS TAKEN GOES, THE REST STAYS: the beskar, the tags or the holocron lifts away, a lid swings open, a crystal is cut
// out, and the stones, the grave or the open box stand there from then on, on every later visit too (`spent`).
//
// Each prop is { g, solids, anim(t), take(), spent }. solids: its colliders round (0, 0), `after` the height one drops to
// once the prize is off it. No light of its own: everything glows by its material, so placing one never changes the scene's
// light count (which would recompile every shader mid-mission).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeStyle, inkMergedMaterial, inkAttrs, backFaces } from '../player/model/styles.js';
import { weld } from '../player/model/weld.js';
import { addGear, hasGear } from '../player/model/gear.js';
import { BODY } from '../player/model/body.js';
import { WEAPON_MODELS } from '../player/model/weapons.js';
import { camera } from '../engine/renderer.js';
import { FINDS } from '../data/finds.js';
import { holocronProp, caveProp, holocronCube, glow } from './secret-props.js';

const SCALE = 1.18;   // the heroes are drawn at this size, and so is what was theirs
const MADE = () => hasGear('find-hollow');   // (the gear file missing: the old shapes stand in: secret-props.js)

/* ---------------- one draw for a standing thing ---------------- */
/* every ink part under `root` laid into one mesh (each part's colour and surface per vertex, as a merged hero's: styles.js
   inkMergedMaterial), and every ink hull into one more. What lights itself keeps a mesh of its own */
let SKIN = null, HULL = null;
export const findMaterials = () => {   // (engine/prewarm.js compiles the two before a fight)
  if (!SKIN){ SKIN = inkMergedMaterial({ hero: true, npc: true }); HULL = makeStyle('ink').outline().userData.wide(); }
  return [SKIN, HULL];
};
export function still(root, out = new THREE.Group()){   // (the keepsakes too: world/keepsake-props.js)
  root.updateMatrixWorld(true);
  const [skin, ink] = findMaterials(), inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), body = [], hull = [];
  const shown = o => { for (let p = o; p; p = p === root ? null : p.parent) if (!p.visible) return false; return true; };
  root.traverse(o => {
    if (!o.isMesh || !shown(o)) return;
    const m = o.material, M = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    if (m.isMeshBasicMaterial && m.side === THREE.BackSide){
      const h = o.geometry.clone().applyMatrix4(M), n = h.attributes.position.count;
      if (!h.attributes.inkWide) h.setAttribute('inkWide', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
      if (!h.index) h.setIndex([...Array(n).keys()]);
      for (const k of Object.keys(h.attributes)) if (!['position', 'normal', 'inkWide'].includes(k)) h.deleteAttribute(k);
      hull.push(h);
    } else if (m.userData.inkSurf && !(m.emissiveIntensity > 0 && m.emissive.getHex())){
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), c = g.attributes.color, bias = g.attributes.inkBias;
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.applyMatrix4(M); g.userData = c ? { shade: Float32Array.from({ length: c.count }, (_, i) => c.getX(i)) } : {};
      inkAttrs(g, m); if (bias) g.setAttribute('inkBias', bias);
      const w = weld(g); body.push(w); if (m.side === THREE.DoubleSide) body.push(backFaces(w));
    } else {   // (a lamp, a crystal, a visor's glow)
      const c = o.clone(false); M.decompose(c.position, c.quaternion, c.scale); c.userData = { keepGeo: true }; out.add(c);
    }
  });
  if (body.length){ const m = new THREE.Mesh(mergeGeometries(body), skin); m.castShadow = m.receiveShadow = true; out.add(m); }
  if (hull.length){ const m = new THREE.Mesh(mergeGeometries(hull), ink); m.castShadow = false; out.add(m); }
  return out;
}

/* ---------------- what they are made of ---------------- */
const lit = (col) => new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
/* the stones are the ground's own: a grey pulled toward this map's floor colour (theme: data/worlds.js), never so pale or so
   dark that they are lost on it */
const _c = new THREE.Color(), _h = {};
function stone(theme, k){
  _c.setHex(0x8c857a);
  if (theme && theme.floor && theme.floor.base != null) _c.lerp(new THREE.Color(theme.floor.base), 0.5);
  _c.getHSL(_h); return _c.setHSL(_h.h, Math.min(0.24, _h.s), THREE.MathUtils.clamp(_h.l, 0.34, 0.52) * k).getHex();
}
function materials(S, col, theme){
  const rough = (c, kind = 3) => S.mat('stone', { c, r: 0.95, kind });
  return {
    stone: rough(stone(theme, 1.06)), stone2: rough(stone(theme, 0.78)), rock: rough(stone(theme, 0.7)), rock2: rough(stone(theme, 0.86)),
    earth: rough(stone(theme, 0.52)), clay: rough(0x9a6448), gold: S.mat('trim', { c: 0xc9a24a }), dark: 'gunDark',
    glow: lit(col), lamp: lit(col),
    kyber: S.mat('kyber', { c: col, r: 0.2, e: col, ei: 0.75 }), kyber2: S.mat('kyber', { c: _c.setHex(col).multiplyScalar(0.72).getHex(), r: 0.2, e: col, ei: 0.45 }),
  };
}

const put = (S, id, roles, parent, at = [0, 0, 0], rot = [0, 0, 0], k = 1) => {
  const g = new THREE.Group(); addGear(S, id, g, roles);
  g.position.set(...at); g.rotation.set(...rot); g.scale.setScalar(k); parent.add(g); return g;
};
/* a hero's own helmet, off his head: its foot at the group's origin. film: a stripe of paint from another helmet of the
   same shell, worn on this one (data/finds.js `film`) */
function bucket(S, hero, variant, parent, at, rot, k = 1, film = null){
  const parts = BODY.on && BODY.data ? BODY.data.gear.filter(g => g.hero === hero && g.slot === 'helmet' && (g.variants.includes(variant) || g.piece === film)) : [];
  if (!parts.length) return null;
  const g = new THREE.Group(), inner = new THREE.Group(), b = new THREE.Box3(); g.add(inner);
  for (const p of parts){ S.add(p.geo, p.mat, inner, [0, 0, 0], [0, 0, 0], { outline: !/film$/.test(p.piece) && p.ink }); p.geo.computeBoundingBox(); b.union(p.geo.boundingBox); }
  inner.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2 + 0.01);
  g.position.set(...at); g.rotation.set(...rot); g.scale.setScalar(k); parent.add(g);
  return g;
}
// one of them by itself, painted (data/docks.js: the Marshal's, on its peg). Null if this hero's models aren't in
export function loneHelmet(hero, variant, paint, film = null){
  const g = new THREE.Group(), b = bucket(makeStyle('ink', paint), hero, variant, g, [0, 0, 0], [0, 0, 0], SCALE, film); if (!b) return null;
  g.userData.noBake = true; return g;
}
// one of the small things, by itself (game/quiet-sets.js): a kettle, a lamp, a wrench. Null if the gear file isn't in
export function looseThing(id, k = 1){
  if (!hasGear(id)) return null;
  const S = makeStyle('ink'), q = new THREE.Group(), g = new THREE.Group(); put(S, id, { ...materials(S, 0xffe0a0, null), glow: lit(0xffc060) }, q); still(q, g); g.scale.setScalar(k); g.userData.noBake = true; return g;
}
// a soldier's kit crate (game/corps.js): open(k) swings its lid, 0 shut to 1; what is packed in it is the caller's to put in `load`
export function kitCrate(mark = 0x2f7fd6){
  if (!hasGear('find-cache')) return null;
  const S = makeStyle('ink', { mark }), R = materials(S, 0xffe0a0, null), g = new THREE.Group(), lid = new THREE.Group(), load = new THREE.Group(), B = BOX.cache;
  { const q = new THREE.Group(); put(S, B.box, R, q); still(q, g); } { const q = new THREE.Group(); put(S, B.box + '-lid', { ...R, lamp: 'grey' }, q); still(q, lid); }
  lid.position.set(0, B.rim, B.back); load.position.y = B.rim + 0.01; g.add(lid, load); g.scale.setScalar(B.k); g.userData.noBake = true;
  return { g, load, open(k){ lid.rotation.x = -1.95 * k; } };
}
// what was left beside them (data/finds.js `keep`)
const KEEP = {
  bowl: (S, R, g) => put(S, 'find-bowl', R, g, [0.50, 0, 0.42], [0, -0.5, 0]),
  lamp: (S, R, g) => put(S, 'find-lamp', { ...R, glow: lit(0xffc060) }, g, [0.52, 0, 0.40], [0, 0.4, 0], 1.1),
  wrench: (S, R, g) => put(S, 'find-wrench', R, g, [-0.33, 0.13, 0.16], [0.10, 0.5, 0.34]),
  spear: (S, R, g) => { put(S, 'find-spear', R, g, [-0.24, 0.08, -0.17], [-0.10, 0, 0.13]); put(S, 'find-spearhead', R, g, [0.44, 0.03, 0.46], [Math.PI / 2, 0, 0.9]); },
  pack: (S, R, g) => { const p = put(S, 'jetpack-standard', { accent: 'accent' }, g, [0.47, 0.32, 0.30], [-0.40, 0.55, 0.10]); return p; },
  twin: null,   // (a second helmet: cairnOf)
  kettle: (S, R, g) => put(S, 'find-kettle', R, g, [0.52, 0, 0.36], [0, 0.7, 0], 1.15),
  rope: (S, R, g) => put(S, 'find-rope', R, g, [0.56, 0, 0.36], [0, 0.2, 0], 1.15),
  books: (S, R, g) => put(S, 'find-books', R, g, [0.54, 0, 0.34], [0, 0.5, 0]),
  radio: (S, R, g) => put(S, 'find-radio', { ...R, glow: lit(0x7fd8a0) }, g, [0.55, 0, 0.30], [0, 0.45, 0]),
};
const shade = (c, k) => _c.setHex(c).multiplyScalar(k).getHex();

/* ---------------- what moves ---------------- */
/* a strip of cloth pinned under a stone: a few quads that lift and fall with the wind, its edges drawn in ink like
   everything else's (the merged skin's own colours, so it draws with the same program) */
const ROWS = 9;
function strip(col, w = 0.17, l = 0.50){
  const xs = [-w / 2, -w / 2 + 0.013, -w / 2 + 0.013, w / 2 - 0.013, w / 2 - 0.013, w / 2], n = xs.length * (ROWS + 1);
  const pos = new Float32Array(n * 2 * 3), nrm = new Float32Array(n * 2 * 3), ix = [], g = new THREE.BufferGeometry();
  for (let j = 0; j < ROWS; j++) for (const i of [0, 2, 4]){
    const a = j * 6 + i, b = a + 1, c = a + 6, d = b + 6;
    ix.push(a, c, b, b, c, d, n + a, n + b, n + c, n + b, n + d, n + c);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setIndex(ix);
  inkAttrs(g, { color: new THREE.Color(col), userData: { inkSurf: { metal: 0, rough: 0.95, rimK: 1, kind: 2 } } });
  const ink = g.attributes.inkCol; for (let v = 0; v < n * 2; v++) if (![2, 3].includes(v % 6)) ink.setXYZ(v, 0.003, 0.002, 0.004);
  const m = new THREE.Mesh(g, findMaterials()[0]); m.castShadow = true; m.userData.passThrough = true;
  m.userData.blow = (t) => {
    for (let j = 0; j <= ROWS; j++){
      const k = j / ROWS, w1 = t * 2.9 - k * 5.2, w2 = t * 1.3 - k * 2.0, side = (Math.sin(w2) * 0.07 + 0.05) * k * k;
      const out = 0.03 + 0.20 * k + (Math.sin(w1) * 0.060 + Math.sin(t * 0.9) * 0.05) * k, slope = 0.32 + Math.cos(w1) * 0.62 * k, q = Math.hypot(1, slope), wide = 1 - 0.16 * k;
      for (let i = 0; i < 6; i++) for (const [o, s] of [[0, 1], [n, -1]]){
        const v = (o + j * 6 + i) * 3, x = xs[i] * wide;
        pos[v] = x + side; pos[v + 1] = -l * k * (1 - 0.12 * k) - (j === ROWS ? 0.07 * Math.abs(x) / w * 2 : 0); pos[v + 2] = out;   // (its end cut to a swallow's tail)
        nrm[v] = 0; nrm[v + 1] = s * slope / q; nrm[v + 2] = s / q;
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  };
  m.userData.blow(0); g.computeBoundingSphere(); g.boundingSphere.radius += 0.2;
  return m;
}
/* a glint off the metal, now and then: a four-pointed star that turns to the lens */
const STAR = (() => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4, r = i % 2 ? 0.055 : 0.5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } return new THREE.ShapeGeometry(s); })();
function glint(col, at, size = 0.34, every = 3.4){
  const m = new THREE.Mesh(STAR, glow(col, 0.95)); m.position.set(...at); m.userData.keepGeo = m.userData.passThrough = true; m.visible = false;
  m.userData.play = (t) => { const k = (t % every) / 0.5; m.visible = k < 1; if (m.visible){ m.scale.setScalar(size * Math.sin(k * Math.PI)); m.quaternion.copy(camera.quaternion); m.rotateZ(k * 0.9); } };
  return m;
}
const pool = (col, r, o) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2), glow(col, o)); m.position.y = 0.03; return m; };
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
// what is taken rises, turns once and is gone (k 0 → 1)
function away(g, at, k){ g.visible = k < 1; g.position.y = at + 1.1 * ease(k); g.rotation.y = (g.userData.ry ??= g.rotation.y) + 5 * k * k; g.scale.setScalar((g.userData.k0 ??= g.scale.x) * (1 - k * k * k)); }

/* a prop's shell: parts that move add a function of (time, seconds since it was taken or -1) */
function prop(g, solids, moves, spent){
  g.traverse(o => { o.userData.noBake = true; });
  const P = { g, solids, spent: !!spent, anim(t){ if (t0 === null && P.spent) t0 = spent ? -99 : t; const s = t0 === null ? -1 : t - t0; for (const f of moves) f(t, s); }, take(){ P.spent = true; } };
  let t0 = null;
  return P;
}

/* ---------------- the props ---------------- */
// the boulders of the hollow (tools/blender/gear/finds.py hollow: the same seven places), turned so its mouth is at `face`
function hollowSolids(face){
  return Array.from({ length: 7 }, (_, i) => { const a = face + Math.PI * (0.32 + i * 0.226), r = 0.95 + (i % 3) * 0.18, h = i === 0 || i === 6 ? 1.0 : 1.6 + ((i * 7) % 5) * 0.28;
    return { x: Math.sin(a) * 2.5, z: Math.cos(a) * 2.5, r: r * 0.94, h: h * 0.95 }; });
}
const turned = (list, face) => list.map(s => ({ ...s, x: s.x * Math.cos(face) + s.z * Math.sin(face), z: s.z * Math.cos(face) - s.x * Math.sin(face) }));

function holocronFind(F, o){
  const S = makeStyle('ink'), dark = o.page === 'holo-exegol', col = dark ? 0xff4a3a : F.col, R = materials(S, col, o.theme), g = new THREE.Group(), moves = [];
  { const q = new THREE.Group(); put(S, 'find-plinth', R, q); still(q, g); }
  if (!o.spent){
    const cube = holocronModel(S, R, dark), P = pool(col, 1.15, 0.15), halo = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), glow(col, 0.14));
    cube.add(halo); g.add(cube, P);
    moves.push((t, s) => {
      cube.rotation.y = t * 0.8; cube.position.y = 1.38 + Math.sin(t * 1.7) * 0.05; P.material.opacity = 0.15 * (1 - ease(s / 0.8));
      if (s >= 0){ const k = Math.min(1, s / 0.9); cube.visible = k < 1; cube.position.y += 0.9 * ease(k); cube.rotation.y += 9 * k * k; cube.scale.setScalar(1 - k * k * k); }
    });
  }
  return prop(g, [{ x: 0, z: 0, r: 0.42, h: 1.0 }], moves, o.spent);
}
function holocronModel(S, R, dark){
  const q = new THREE.Group(), tip = put(S, dark ? 'find-sith' : 'find-holocron', { ...R, kyber: lit(R.glow.color.getHex()) }, q);
  if (!dark) tip.rotation.set(Math.PI / 4, 0, Math.atan(Math.SQRT1_2));   // (stood on a corner)
  return still(q);
}

function kyberFind(F, o){
  const S = makeStyle('ink'), R = materials(S, F.col, o.theme), g = new THREE.Group(), moves = [], inner = new THREE.Group();
  inner.rotation.y = o.face; g.add(inner);
  const cut = S.mat('kyber', { c: 0x5d5668, r: 0.4 });   // (harvested: the song is out of it)
  { const q = new THREE.Group(); put(S, 'find-hollow', R, q); if (o.spent) put(S, 'find-crystals', { ...R, kyber: cut, kyber2: cut }, q); still(q, inner); }
  if (!o.spent){
    const young = new THREE.Group(), tall = new THREE.Group(), P = pool(F.col, 1.6, 0.2), halo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), glow(F.col, 0.1));
    { const q = new THREE.Group(); put(S, 'find-crystals', R, q); still(q, young); } { const q = new THREE.Group(); put(S, 'find-spar', R, q); still(q, tall); }
    halo.position.y = 0.6; inner.add(young, tall, P, halo);
    const c0 = R.kyber.color.clone(), c1 = new THREE.Color(0x5d5668), d0 = R.kyber2.color.clone();
    moves.push((t, s) => {
      const k = ease(s / 1.1), pulse = 1 + Math.sin(t * 2.2) * 0.22;
      R.kyber.emissiveIntensity = 0.75 * pulse * (1 - k); R.kyber2.emissiveIntensity = 0.45 * pulse * (1 - k); halo.scale.setScalar(1 + Math.sin(t * 1.4) * 0.08);
      P.material.opacity = 0.2 * (1 - k); halo.material.opacity = 0.1 * (1 - k); halo.visible = P.visible = k < 1;
      if (s >= 0){ away(tall, 0, Math.min(1, s / 0.9)); R.kyber.color.copy(c0).lerp(c1, k); R.kyber2.color.copy(d0).lerp(c1, k); }
    });
  }
  return prop(g, hollowSolids(o.face), moves, o.spent);
}

/* the Mandalorian's: a cairn, the helmet and three ingots on it, a strip of the clan's cloth. The helmet and the metal go
   home; the stones, the cloth and what was left beside them stay */
function cairnOf(o, bare = false){
  const E = o.record || {}, S = makeStyle('ink', { beskar: E.paint ?? 0x9aa7b5, beskar2: shade(E.paint ?? 0x9aa7b5, 0.62), accent: E.trim ?? 0xb84327 });
  const R = materials(S, FINDS.mando.holocron.col, o.theme), base = new THREE.Group(), prize = new THREE.Group();
  { const q = new THREE.Group(); put(S, 'find-cairn', R, q); if (E.keep && KEEP[E.keep]) KEEP[E.keep](S, R, q); still(q, base); }
  if (!bare){
    const q = new THREE.Group(), bars = { beskar: S.mat('beskar', { c: 0xaeb9c4 }), beskar2: S.mat('beskar2', { c: 0x5c6670 }) };
    bucket(S, 'mando', E.helmet || 'clean', q, [0, 0.515, 0], [-0.05, 0.14, 0.03], E.small ? 0.84 : 1);
    if (E.keep === 'twin') bucket(makeStyle('ink', { beskar: E.trim, beskar2: shade(E.trim, 0.62), accent: E.paint }), 'mando', E.helmet, q, [0.50, 0.03, 0.36], [-0.42, 0.62, -0.16]);
    put(S, 'find-ingots', bars, q, [-0.05, 0, 0.60], [0, 0.22, 0], 1.15); still(q, prize);
  }
  return { base, prize, cloth: E.trim ?? 0x8a3a2a };
}
function cairnFind(F, o){
  const { base, prize, cloth } = cairnOf(o, o.spent), g = new THREE.Group(), inner = new THREE.Group(), moves = [], flag = strip(cloth);
  inner.rotation.y = o.face; inner.scale.setScalar(SCALE); g.add(inner); inner.add(base, prize);
  flag.position.set(0.15, 0.50, 0.10); flag.rotation.y = 0.75; inner.add(flag); moves.push(t => flag.userData.blow(t + o.face * 3));
  if (!o.spent){
    const P = pool(F.col, 1.05, 0.15), star = glint(0xfff0d0, [0.07, 0.86, 0.17]); inner.add(P, star);
    moves.push((t, s) => { P.material.opacity = 0.15 * (1 - ease(s / 0.8)); if (s < 0) star.userData.play(t); else { star.visible = false; away(prize, 0, Math.min(1, s / 1.0)); } });
  }
  return prop(g, [{ x: 0, z: 0, r: 0.52, h: o.spent ? 0.64 : 1.12, after: 0.64 }], moves, o.spent);
}

/* the trooper's: his rifle stood on its muzzle in turned earth, his helmet on the butt, his tags on the grip. On a ship's
   deck, where nobody can dig, the helmet stands on a field crate with the rifle against it. The tags go home */
const DECKS = new Set(['deck', 'parquet']);
function graveOf(o){
  const E = o.record || {}, S = makeStyle('ink', { mark: E.mark ?? 0x7c93a4, plate: 0xdcdcd6, visor: 0x07090c }), R = materials(S, FINDS.trooper.holocron.col, o.theme);
  const base = new THREE.Group(), q = new THREE.Group(), deck = !!(o.theme && o.theme.floor && DECKS.has(o.theme.floor.kind)), hk = E.small ? 0.9 : 1;
  const w = WEAPON_MODELS.dc15.build(S, { mark: E.mark }), gun = new THREE.Group(); gun.add(w.group);
  for (const k in w.mods) w.mods[k].visible = k === 'burst';
  const lamps = []; w.group.traverse(l => { if (l.isLight || (l.material && l.material.blending === THREE.AdditiveBlending)) lamps.push(l); }); for (const l of lamps) l.parent.remove(l);
  q.add(gun);
  let tags;
  if (deck){
    put(S, 'find-cache', R, q); put(S, 'find-cache-lid', { ...R, lamp: 'grey' }, q, [0, 0.42, -0.25]);
    bucket(S, 'trooper', E.helmet || 'phase2', q, [-0.12, 0.525, 0.02], [-0.03, 0.12, 0], hk, E.film);
    gun.position.set(0.36, 0.955, 0.31); gun.rotation.set(Math.PI / 2 - 0.20, 0, 0.10);   // (leaning on the crate, its muzzle on the deck)
    tags = [0.13, 0.60, 0.27];
  } else {
    put(S, 'find-grave', R, q);
    gun.position.set(0, 0.985, -0.09); gun.rotation.set(Math.PI / 2 + 0.03, 0.10, 0.02);   // (muzzle down)
    bucket(S, 'trooper', E.helmet || 'phase2', q, [0, 0.99, 0.02], [-0.10, 0.08, 0.03], hk, E.film);
    tags = [0.045, 0.97, 0.12];
  }
  if (E.keep && KEEP[E.keep]) KEEP[E.keep](S, R, q);
  still(q, base);
  const prize = new THREE.Group(); { const t = new THREE.Group(); put(S, 'find-tags', R, t, [0, 0, 0], [0, 0, 0], 1.6); still(t, prize); } prize.position.set(...tags);
  return { base, prize, deck, top: deck ? 0.98 : 1.44 };
}
function graveFind(F, o){
  const { base, prize, deck, top } = graveOf(o), g = new THREE.Group(), inner = new THREE.Group(), moves = [], y0 = prize.position.y;
  inner.rotation.y = o.face; inner.scale.setScalar(SCALE); g.add(inner); inner.add(base);
  if (!o.spent){
    const P = pool(F.col, 1.15, 0.15), star = glint(0xe8f4ff, [prize.position.x, y0 - 0.24, prize.position.z + 0.04], 0.26, 2.8); inner.add(prize, P, star);
    moves.push((t, s) => {
      P.material.opacity = 0.15 * (1 - ease(s / 0.8)); prize.rotation.z = Math.sin(t * 1.5) * 0.10; prize.rotation.x = Math.sin(t * 1.1 + 1) * 0.06;   // (they turn a little in the wind)
      if (s < 0) star.userData.play(t); else { star.visible = false; away(prize, y0, Math.min(1, s / 1.0)); }
    });
  }
  return prop(g, turned(deck ? [{ x: 0, z: 0, r: 0.56, h: top }] : [{ x: 0, z: 0, r: 0.26, h: top * SCALE }], o.face), moves, o.spent);
}

/* a box in the hollow (the lockbox, the cache): the lid swings up, what is in it comes out, and it stays open */
const BOX = { lockbox: { box: 'find-lockbox', rim: 0.343, back: -0.20, k: 1.55, r: 0.55, h: 0.72 }, cache: { box: 'find-cache', rim: 0.42, back: -0.25, k: 1.35, r: 0.66, h: 0.72 } };
function boxFind(F, o){
  const B = BOX[F.prop], S = makeStyle('ink', { beskar: 0x9aa0a6, beskar2: 0x5c626a, accent: 0xb84327, mark: 0xd08a2c }), R = materials(S, F.col, o.theme), g = new THREE.Group(), inner = new THREE.Group(), moves = [];
  inner.rotation.y = o.face; g.add(inner);
  { const q = new THREE.Group(); put(S, 'find-hollow', R, q); still(q, inner); }
  const crate = new THREE.Group(), lid = new THREE.Group(); crate.scale.setScalar(B.k); crate.rotation.y = 0.22; crate.position.set(-0.05, 0, -0.15); inner.add(crate); crate.add(lid);
  { const q = new THREE.Group(); put(S, B.box, R, q); still(q, crate); } { const q = new THREE.Group(); put(S, B.box + '-lid', o.spent ? { ...R, lamp: 'suit' } : R, q); still(q, lid); }
  lid.position.set(0, B.rim, B.back); lid.rotation.x = o.spent ? -1.95 : 0;
  if (!o.spent){
    const load = new THREE.Group(), P = pool(F.col, 1.6, 0.18), up = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12).scale(1, 0.62, 0.7).translate(0, B.rim + 0.06, 0), glow(F.col, 0));
    { const q = new THREE.Group(); put(S, B.box + '-load', R, q); still(q, load); } load.visible = false; up.visible = false; crate.add(load, up); inner.add(P);
    const star = glint(0xffe8c8, [0, B.rim + 0.02, -B.back + 0.10], 0.24, 2.4); crate.add(star);
    moves.push((t, s) => {
      P.material.opacity = (0.18 + Math.sin(t * 2.2) * 0.03) * (1 - ease((s - 1.4) / 0.8)); P.visible = s < 2.3;
      if (s < 0) return star.userData.play(t);
      star.visible = false; const k = Math.min(1, s / 0.55); lid.rotation.x = -1.95 * (1 - (1 - k) ** 3 * Math.cos(k * 7));   // (it bounces once on its hinge)
      load.visible = s < 1.9; up.visible = s < 1.9; up.material.opacity = 0.30 * ease(s / 0.3) * (1 - ease((s - 1.1) / 0.7));   // (what was shut in there, lit)
      if (s > 0.9) away(load, 0, Math.min(1, (s - 0.9) / 0.9));
      R.lamp.color.setHex(F.col).multiplyScalar(1 - 0.8 * ease(s / 1.6));
    });
  }
  return prop(g, [...hollowSolids(o.face), ...turned([{ x: -0.05, z: -0.15, r: B.r, h: B.h }], o.face)], moves, o.spent);
}

const BUILD = { holocron: holocronFind, kyber: kyberFind, cairn: cairnFind, grave: graveFind, lockbox: boxFind, cache: boxFind };
/* the prop for a hero's find. o: { face (the way it looks: radians), theme (the map's: data/worlds.js), record (whose it was),
   page (the holocron page of the spot), spent (taken on an earlier visit) } */
export function findProp(hero, kind, o = {}){
  const F = (FINDS[hero] || FINDS.jedi)[kind];
  o = { face: 0, theme: null, record: null, page: null, spent: false, ...o };
  if (!MADE()) return o.spent ? null : kind === 'cave' ? caveProp(F.col, o.face) : holocronProp(F.col);
  return BUILD[F.prop](F, o);
}

// the codex's turntable (ui/codex-ui.js): a page's holocron, or the helmet and the rifle as they were found
export function findModel(E){
  const g = new THREE.Group();
  if (!MADE()){ const c = holocronCube(0x7fd8ff, 0.7); c.position.y = 1.1; g.add(c); return g; }
  if (E.hero === 'mando' || E.hero === 'trooper'){
    const M = (E.hero === 'mando' ? cairnOf : graveOf)({ record: E });
    g.add(M.base, M.prize); if (M.cloth){ const f = strip(M.cloth); f.position.set(0.15, 0.50, 0.10); f.rotation.y = 0.75; g.add(f); }
    g.scale.setScalar(E.hero === 'mando' ? 1.75 : 1.35);
  } else {
    const S = makeStyle('ink'), dark = E.id === 'holo-exegol', R = materials(S, dark ? 0xff4a3a : 0x7fd8ff), c = holocronModel(S, R, dark);
    c.scale.setScalar(2.5); c.position.y = 1.15; g.add(c);
  }
  return g;
}

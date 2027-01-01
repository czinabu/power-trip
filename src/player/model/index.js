// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// buildHeroModel(): one rig dressed as BOTH heroes (setHero toggles which is visible) from a look (appearance.js),
// plus the weapon loadout. Writes the hooks the rest of the game uses (player.rig, player.saberHand, player.jetGlow, …)
// onto `target`. Rebuild with a different look to restyle: nothing outside this folder knows about outfits.

import { person } from '../../world/persons.js';
import * as THREE from 'three';
import { buildRig, MIRROR, LEG_SCALE, DIM } from './rig.js';
import { makeStyle, auraOf } from './styles.js';
import { resolveLook } from './appearance.js';
import { JEDI_PARTS, MOUTH } from './jedi.js';
import { MANDO_PARTS } from './mando.js';
import { TROOPER_PARTS } from './trooper.js';
import { chainGeo, chainWeights, rounded } from './skin.js';
import { makeCloth } from './cloth.js';
import { makeShell } from './shell.js';
import { makeStrands, hangStrands, HAIR } from './hair.js';
import { KEEL } from './shapes.js';
import { mountLoadout, WEAPON_MODELS } from './weapons.js';
import { heroWear } from './wear.js';
import { refined, CAPTURE } from './refine.js';
import { BODY, bodyBones, bodyHands, bodyHelpers, fitBody } from './body.js';
import { headScale, headLift, thighGrow } from './proportion.js';
import { bodyShape, read as readShape, offBody } from './bodyshape.js';
import { CHILD_SHOULDERS } from './child.js';
import { mergeSlowly, namedByTarget, MERGE } from './merge.js';
import { through } from '../../engine/slowly.js';
import { heroFinish } from './finish.js';
import { newMan } from './newman/man.js';
import { standIns, gunnerSlowly } from './newman/gunner.js';
import { HIS, whose, isHere, onItsWay } from './newman/files.js';

const HUNG = /belt|buckle|pouch|capsule|strap|holster|hipbox|^fine|film$|sash|knot/;   // what hangs from the belt is no part of how wide he is (bodyshape.js)

/* THE HEROES' FRAME, under every look's build (appearance.js): the outfits were drawn with arms as thick as legs and a
   chest as wide and deep as a barrel, so the figure read as one block. arms and legs thin the limbs (the arms the more),
   chest narrows the torso and everything on it, waist takes the belt line in further under it (a V, not a column),
   depth takes it in front to back. Joints never move, so poses, hitboxes and holds are unchanged. */
export const HERO_FRAME = { arms: 0.8, legs: 0.9, chest: 0.88, waist: 0.88, depth: 0.92 };

/* A MANDALORIAN WITH THE HELMET OFF (the foundlings: data/cast.js, data/temple-folk.js) is two outfits at once: the
   Jedi's bare head (look.jedi.headOnly: the face, hair and neck, and none of the clothes) over the Mando's flight suit
   and plate (look.mando.bareHead: all of it but the helmet). look.mando.off names plates to leave off, by their piece in
   hero-mando.glb, with or without the L or R ('cuisse' both, 'bellR' the one), and look.mando.soft gives pieces another material: a plate the
   suit has no cloth under turns to quilting or leather ({ cuisse: 'suit', greave: 'strap' }) and leaves no hole. look.mando.build.small: a child's head and shoulders, helmet on */
const EDGES = new WeakMap();   // (k.edgeOf, by the fitted shape)
const CLOTHES = ['legs', 'waist', 'torso', 'arms', 'robe', 'neck', 'guard', 'tally'], HELMET = ['helmet', 'helmod', 'helmpaint'], SMALL_HEAD = 1.24, BOOT_TOP = 0.86;
const leftOff = hero => hero.headOnly ? CLOTHES : hero.bareHead ? HELMET : [];
// (look.mando.plain, a child's: the hero's own suit is only as much cloth as shows between plates, moulded to them. With no plate it
// is the shared body in the suit's cloth, smooth from neck to boot, and cut off inside the boots so no calf comes through them)
let _plainGeo = null, _headGeo = null;
function plainGeo(geo){
  if (_plainGeo) return _plainGeo;
  const { joints, rest } = BODY.data, knee = rest[joints.findIndex(j => /^legL.?knee$/.test(j))].y, low = knee * BOOT_TOP, p = geo.attributes.position, ix = geo.index.array, keep = [];
  for (let t = 0; t < ix.length; t += 3) if (p.getY(ix[t]) > low || p.getY(ix[t+1]) > low || p.getY(ix[t+2]) > low) keep.push(ix[t], ix[t+1], ix[t+2]);
  _plainGeo = geo.clone(); _plainGeo.userData = { ownNormals: geo.userData.ownNormals }; _plainGeo.setIndex(keep);
  return _plainGeo;
}
function headGeo(geo){   // the bare body from the collar up (the suit has the rest)
  if (_headGeo) return _headGeo;
  const { joints, rest } = BODY.data, low = rest[joints.indexOf('head')].y - 0.1, p = geo.attributes.position, ix = geo.index.array, keep = [];
  for (let t = 0; t < ix.length; t += 3) if (p.getY(ix[t]) > low && p.getY(ix[t+1]) > low && p.getY(ix[t+2]) > low) keep.push(ix[t], ix[t+1], ix[t+2]);
  _headGeo = geo.clone(); _headGeo.userData = { ownNormals: geo.userData.ownNormals }; _headGeo.setIndex(keep);
  return _headGeo;
}

// only: one hero's outfit alone (or a list of them), a third of the work: for a picture of them (ui/showcase.js photograph), or a figure that will
// never be anybody else (a scene's cast: game/cast.js). The heroes themselves switch, so they carry all three
// own: he is a player's own hero, here, in the menus, as a co-op partner or met by somebody else (data/cast.js `yours`), or one of the few of the cast who have a `body` there: so he is the new man (newman/man.js)
// (modelSlowly: the same as a generator that stops between his pieces, for somebody built in the middle of play: engine/slowly.js)
export const buildHeroModel = (...a) => through(modelSlowly(...a));
export function* modelSlowly(target, lookIn = {}, only = null, { own = false } = {}){
  const look = resolveLook(lookIn), bare = { parts: [] };
  const S = makeStyle(look.style, { ...look.jedi.palette, ...look.mando.palette });
  const R = buildRig();

  target.cloth = [];   // filled by k.cloth(); animation.js steps them
  target.hair = [];    // and his loose hair, by k.strands() (hair.js), stepped with the cloth
  const jedi = only && !only.includes('jedi') ? bare : yield* dress(R, S, look.jedi, JEDI_PARTS, target);
  // (the gunners on the new body: newman/gunner.js. They are dressed on its own joints, and its armour is laid on once they are)
  const gunners = [], onNew = own && HIS.on && !!HIS.files.suit && !!HIS.files.jedi && !CAPTURE.on, standing = hero => onNew && !look[hero].bareHead && !look[hero].plain ? standIns(R, HIS.files.jedi, HIS.files.suit) : null;
  const onM = (!only || only.includes('mando')) && standing('mando');
  // (a Mando who hasn't earned his jetpack yet: a bare back, no hoses: game/pack.js)
  const mando = only && !only.includes('mando') ? bare : yield* dress(R, S, look.mando.packless ? { ...look.mando, parts: { ...look.mando.parts, jetpack: 'none' } } : look.mando, MANDO_PARTS, target, onM);
  for (const p of mando.parts) p.visible = false;
  // the clone trooper has its own palette, so it gets its own style: its suit and cloth never take the Mando's colours
  const onT = (!only || only.includes('trooper')) && standing('trooper');
  const trooper = only && !only.includes('trooper') ? bare : yield* dress(R, makeStyle(look.style, look.trooper.palette), look.trooper, TROOPER_PARTS, target, onT);
  for (const p of trooper.parts) p.visible = false;
  mountLoadout(R, S, target, look.jedi.hilt, { ...look.trooper.rifle, mark: look.trooper.palette.mark }, look.mando.guns);   // (the saber the saber builder built: model/hilt.js; the DC-15 the locker built; the forge's blasters)
  // the crystal he picked burns from the start (a form tunes the blade only as you change to it: jedi/stance.js switchStance)
  if (look.jedi.saber != null) for (const o of [target.blade.glow.material, target.blade.light]) o.color.setHex(look.jedi.saber);
  target.vis = R.vis;
  target.rig = {
    hips: R.hips, waist: R.waist, torso: R.torso, chest: R.chest, head: R.head, back: R.back, cape: R.cape,
    skirt: R.skirt, flaps: R.flaps, legL: R.legL, legR: R.legR, armL: R.armL, armR: R.armR, sockets: R.sockets,
  };
  target.mandoParts = mando.parts;
  target.trooperParts = trooper.parts;
  target.headBare = jedi.parts;   // setHero() shows these for the Jedi and hides them for the Mando
  target.look = look;
  R.vis.scale.set(1.18 * (target.unmirrored ? 1 : MIRROR), 1.18, 1.18);   // mirrored so the weapon hand (armR) is his RIGHT hand (target.unmirrored: a foe's is at +x, game/foe-figure.js)
  // each outfit drawn in one draw call (model/merge.js): the parts stay in the tree as its bones
  if (!CAPTURE.on && MERGE.on){
    const keep = namedByTarget(target);
    for (const h of [jedi, !onM && mando, !onT && trooper]) if (h && h.parts.length) yield* mergeSlowly(target, R.vis, h.parts, keep);
    // the robe's flaps hang off the skirt joint, which hides for the gunners: merged on their own, under it, they hide with it
    if (R.skirt && jedi.parts.length) yield* mergeSlowly(target, R.skirt, [...R.skirt.children], namedByTarget(target, { skirt: false }));
  }
  if (look.jedi.build.child) for (const A of [R.armL, R.armR]) A.sh.position.x *= CHILD_SHOULDERS;   // (after the skin is bound: the arms, sleeves and all, come in to him)
  if (look.mando.build.small){ R.head.scale.setScalar(SMALL_HEAD); for (const A of [R.armL, R.armR]) A.sh.position.x *= CHILD_SHOULDERS; }
  // (the new man. target.lacks: he can't be built in this look yet, for a file of his is still to come: whoever has this hero builds him anew at 'new-man')
  const his = own && HIS.on; target.lacks = his && !isHere(look); if (target.lacks) onItsWay(look);
  target.man = his && !target.lacks && jedi.parts.length ? newMan(target, R, S, jedi, whose(look)) : null;
  if (onM) gunners.push(yield* gunnerSlowly(target, R, onM, mando, 'mando')); if (onT) gunners.push(yield* gunnerSlowly(target, R, onT, trooper, 'trooper')); target.gunners = gunners;
  // dust, scuffs and the fight's soot (model/wear.js): each hero worn as much as its look says
  target.wearU = [heroWear(jedi.parts, look.jedi.wear ?? 0.4), heroWear(mando.parts, look.mando.wear ?? 0.4), heroWear(trooper.parts, look.trooper.wear ?? 0.4)];
  if (target.man) target.man.dressed();
  // the finish of a place they have mastered (model/finish.js, data/places.js), if they wear one
  for (const [h, of, who] of [[jedi, look.jedi, 'jedi'], [mando, look.mando, 'mando'], [trooper, look.trooper, 'trooper']]) if (of.world) heroFinish(h.parts, of.world, who, of.parts.robe === 'outer');
  // what the side he leans to is drawn with (game/lean-aura.js): every surface and ink line on him, and his visor
  const auras = new Set(), visors = new Set();
  R.vis.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)){ const u = auraOf(m), k = m.userData.ink; if (u) auras.add(u); if (k && k.key === 'visor' && m.emissive) visors.add(m); } });
  target.auraU = [...auras]; target.auraVisor = [...visors].map(m => ({ m, e: m.emissive.clone(), i: m.emissiveIntensity }));
  return person(R.vis, R.head, true);   // (solid, wherever it is stood: world/persons.js)
}

// dress the rig in one hero's outfit: run the chosen variant of every slot through a small kit that styles each
// mesh, applies the build proportions and records it as one of that hero's parts
// on: the new man's stand-in joints, if this hero is to be him (newman/gunner.js): then what hangs from a joint hangs there, and the armour and the body are left to him
function* dress(old, S, hero, PARTS, player, on = null){
  const R = on ? on.rig : old;
  const parts = [];
  // the look's build on top of the heroes' FRAME (natural proportions: no barrel chest, no stovepipe arms)
  const B = { ...hero.build, bulk: hero.build.bulk ?? 1, shoulders: (hero.build.shoulders ?? 1) * HERO_FRAME.chest };
  const armJoints = new Set([R.armL.sh, R.armL.el, R.armR.sh, R.armR.el]);
  const limbJoints = new Set([R.legL.hip, R.legL.knee, R.legR.hip, R.legR.knee, ...armJoints]);
  const limb = j => B.bulk * (armJoints.has(j) ? HERO_FRAME.arms : HERO_FRAME.legs);   // a limb's thickness
  const wide = j => B.shoulders * (j === R.torso ? HERO_FRAME.waist : 1);               // the torso's width at a joint
  // each hero gets its own head root so the head-size knob never touches the other hero
  const heroName = PARTS === JEDI_PARTS ? 'jedi' : PARTS === MANDO_PARTS ? 'mando' : 'trooper';
  const headRoot = new THREE.Group(); headRoot.scale.setScalar(B.head * headScale(heroName)); headRoot.position.y = headLift(heroName); R.head.add(headRoot); parts.push(headRoot);
  const HR = { ...R, head: headRoot };
  const shape = (m, parent) => {
    if (limbJoints.has(parent)){ const t = limb(parent); m.scale.x *= t; m.scale.z *= t; }
    else if (parent === R.chest || parent === R.torso){ const x = wide(parent); m.scale.x *= x; m.position.x *= x; m.scale.z *= HERO_FRAME.depth; m.position.z *= HERO_FRAME.depth; }
  };
  const k = {
    style: S,
    parts: hero.parts,   // every slot's pick, so one slot can fit around another (hair tucked under a raised hood)
    headBy: B.head,      // how much the look's head knob sizes headRoot (Blender's own head takes no notice of it)
    mat: (key, over) => S.mat(key, over),
    add(geo, mat, parent, p, r, o){ if (skipping(parent)) return new THREE.Group(); const m = S.add(refined(geo, mat), mat, parent, p, r, o); shape(m, parent); parts.push(m); return m; },
    group(parent, p = [0,0,0], r = [0,0,0]){ const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); parent.add(g); parts.push(g); return g; },
    /* a skinned chain over `bones` (see skin.js): rings [{t, w, d, z?}] along it, bending at the distances `at`.
       dir -1 runs down a limb, +1 up the spine. The build knobs are baked per vertex, by how much each bone carries it.
       A ring's own section `p` is rounded like the profile; `open` leaves the chain's ends uncapped (an open hem), and
       warp(v) reshapes each rest-pose vertex (a THREE.Vector3 in the first bone's frame) before it is weighted. */
    skin(mat, rings, { bones, at, blend = 0.06, profile = KEEL, dir = -1, outline, open, warp }){
      // the new body (model/body.js) stands in for the flight suit's limbs and torso (not its thin hoses)
      if (BODY.on && mat === 'suit' && Math.max(...rings.map(r => r.w)) > 0.08){ needsBody = true; return null; }
      if (skipping(bones[0])) return null;
      rings = rings.map(r => r.p ? { ...r, p: rounded(r.p) } : r);
      let geo = chainGeo(rings, at, blend, rounded(profile), dir, open ? { capTop: false, capBottom: false } : undefined);
      if (warp){
        const p = geo.attributes.position, v = new THREE.Vector3();
        for (let i = 0; i < p.count; i++){ warp(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); }
      }
      geo = refined(geo, mat, true);   // Blender's refined twin, if it has one (model/refine.js): taken before the build knobs, so any body shape fits it
      const fit = bones.map(b => limbJoints.has(b) ? [limb(b), limb(b)] : (b === R.chest || b === R.torso) ? [wide(b), HERO_FRAME.depth] : [1, 1]);
      const weigh = (x, y) => chainWeights(dir * y, at, blend);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++){
        let sx = 0, sz = 0;
        for (const [b, w] of weigh(p.getX(i), p.getY(i))){ sx += fit[b][0] * w; sz += fit[b][1] * w; }
        p.setX(i, p.getX(i) * sx); p.setZ(i, p.getZ(i) * sz);
      }
      geo.computeVertexNormals();
      const m = S.addSkinned(geo, mat, R.vis, bones[0], bones, weigh, { outline });
      parts.push(m);
      return m;
    },
    /* a hanging piece of real cloth (see cloth.js): top row pinned to `anchor`, rest(u, v) → [x, y, z] in its frame,
       pushed out of the capsules [[jointA, jointB, radius]] and out of the rest of his body too (bodyshape.js offBody), unless `bare` */
    cloth(mat, anchor, { W, H, rest, thick = 0.02, capsules = [], outline = true, slack, loose, pull, pack, paint, passes, over, axis, wrap, part, seam, bare = false, arms }){
      if (anchor === R.skirt || anchor === R.hips){ const at = rest; rest = (u, v) => { const p = at(u, v); return [p[0], p[1] < 0 ? p[1] * LEG_SCALE : p[1], p[2]]; }; }   // (what hangs from the belt was cut for shorter legs)
      capsules = offBody(capsules, k.shape(), bare, arms);
      const C = makeCloth({ anchor, W, Hn: H, rest, thick, capsules, root: R.vis, slack, loose, pull, pack, paint, passes, over, axis, wrap, part, seam, belt: anchor === R.skirt, mirrored: !on && !player.unmirrored && MIRROR < 0,
        material: typeof mat !== 'string' ? mat : paint ? S.mat(mat, { paint: 1 }) : S.mat(mat), outlineMaterial: outline ? S.outline() : null });
      player.cloth.push(C); parts.push(C.mesh);
      return C;
    },
    /* loose hair hung from the head as simulated strands (hair.js): points in the head's frame, root first. Returns a group
       for each stretch, to build on */
    strands(kind, lines){
      const A = makeStrands({ ...hairOn(HR.head), kind, strands: lines.map(l => l.map(p => new THREE.Vector3(...p))) });
      player.hair.push(A);
      return A.bones;
    },
    // collision capsules for cloth: both legs, plus the pelvis-to-chest core
    // (over the new body's Blender armour the capsules swell by the plates' depth, so the cloth drapes over the plate)
    bodyCapsules(extra = []){
      const pad = k.armoured ? 0.035 : 0, more = on ? Math.max(0, (hero.build.bulk ?? 1) - 1) * 0.2 : 0;   // (more: the new man grows by his joints, build.js)
      const thigh = Math.max(0.1, 0.1 * thighGrow(heroName) * (k.bodyFit ? k.bodyFit.limb : 1));   // (a broad hero's fuller thighs came through his skirt)
      const legs = [R.legL, R.legR].flatMap(L => [[L.hip, L.knee, thigh + pad + (on ? 0.022 + more : 0)], [L.knee, L.ank, 0.08 + pad]]);
      const seat = on ? [[k.group(R.hips, [-0.065, -0.06, -0.045]), k.group(R.hips, [0.065, -0.06, -0.045]), 0.095 + pad + more]] : [];   // (the new man's is fuller: the plate over it came through a kama)
      return [...legs, [R.hips, R.chest, 0.15 + pad], ...seat, ...extra];
    },
    // the new body is wearing Blender's armour (set below, before the slots are built)
    armoured: false,
    ownBody: false,
    bodyHead: false,
    // the new body's own hands stand in for the code-built ones (jedi.js hand): the body is drawn, hands and all
    bodyHands: BODY.on && BODY.data.fingers ? () => { needsBody = true; } : null,
    // pieces a slot keeps even where Blender's outfit stands in for it (the Mando's swinging belt gear, his jetpack hoses)
    keep(fn){ const was = skipSlot; skipSlot = false; try { fn(); } finally { skipSlot = was; } },
    seam(geo, color, parent, p, r){ if (!hero.seams || skipping(parent)) return null; const m = S.seam(geo, color, parent, p, r); parts.push(m); return m; },
  };
  let needsBody = false;
  // what loose hair hangs from, and keeps off: the skull, the neck, the shoulders and the back between them
  const hairOn = joint => {
    const mark = (parent, p) => k.group(parent, p), S = DIM.shY;
    return { joint, root: R.vis, shown: headRoot, group: (parent, p) => k.group(parent, p),
      capsules: [[mark(R.head, [0, 0.1, 0.01]), mark(R.head, [0, 0.16, -0.01]), 0.115], [R.head, mark(R.chest, [0, S, -0.01]), 0.09],
        [mark(R.chest, [-0.04, S + 0.05, -0.02]), mark(R.chest, [0.04, S + 0.05, -0.02]), 0.16],   // (the collar)
        [mark(R.chest, [-DIM.shX * 0.85, S - 0.03, -0.01]), mark(R.chest, [DIM.shX * 0.85, S - 0.03, -0.01]), 0.13], [mark(R.chest, [0, S - 0.06, -0.02]), mark(R.chest, [0, 0, -0.02]), 0.19]] };
  };
  /* the new body's own outfit (model/body.js): when Blender has armour for this hero, the code-built armour of the
     body slots is left out (all but what hangs off the hands and feet: gloves and boots) and Blender's goes on */
  // (a piece made for one slot goes on only with the variants it names; a variant with none stays code-built. Two tests are joined by &)
  const meets = (w, parts) => !w || w.split('&').every(w => { const no = w[0] === '!', [slot, v] = w.replace('!', '').split('-'); return v.split('+').includes(parts[slot]) !== no; });
  // (under a raised hood long hair is swept back out of the way: its fall would come through the cloth. And a beard is
  // tucked away under the shadow's veil)
  const worn = { ...hero.parts }, without = leftOff(hero), off = new Set(hero.off || []), soft = hero.soft || {}, named = g => g.piece.replace(/[LR]?\d*$/, '');
  for (const slot of without) worn[slot] = null;
  if (heroName === 'jedi' && worn.head === 'hood' && ['long', 'waves', 'locs'].includes(worn.hair)) worn.hair = 'swept';
  if (heroName === 'jedi' && worn.neck === 'veil' && worn.beard !== 'stubble') worn.beard = 'none';
  const choose = (worn, parts = worn) => BODY.on ? BODY.data.gear.filter(g => g.hero === heroName && (!g.slot || g.variants.includes(worn[g.slot])) && (!g.also || g.also.variants.includes(parts[g.also.slot])) && meets(g.when, parts) && !off.has(named(g)) && !off.has(g.piece)) : [];
  const newGear = choose(worn, hero.parts);
  const oldGear = newGear.some(g => !g.slot);
  // (a piece named ...film, the buzz cut and the stubble, lies on the skin with no ink line round it)
  // (a material named ...-matte drops the rim light, which would trace a beard's edge in white, and is lifted just
  // out of the black-cloth fill (styles.js), which greys a black beard at the grazing angles it is all made of)
  // (the Clone Wars armour's paint, when he has picked none: the plate's own colour)
  const matOf = g => g.piece === 'maw' ? MOUTH : g.mat === 'cwmark' && hero.palette.cwmark == null ? 'clonewar' : soft[g.piece] || soft[named(g)] ? soft[g.piece] || soft[named(g)] : g.mat.endsWith('-matte') ? S.mat(g.mat.slice(0, -6), { noRim: 1, shade: 1.25 }) : g.mat;
  /* his shape in solids (bodyshape.js), read off the body and the outfit he is about to be dressed in; made the first time it is asked for */
  let solids; const shapes = g => !(g.slot && ['hair', 'beard', 'marks', 'robe'].includes(g.slot)) && !/^(hair|eyes)/.test(g.mat);
  k.shape = () => {
    if (solids !== undefined) return solids;
    if (!BODY.on || !newGear.length) return solids = null;
    const worn = newGear.filter(shapes).map(g => ({ g: g.geo, W: g.W, hung: HUNG.test(g.piece) }));
    if (!k.ownBody) worn.push({ g: BODY.data.headless, W: BODY.data.W });
    solids = bodyShape(R, worn.map(({ g, W, hung }) => ({ ...fitBody(g, W, k.bodyFit), hung })), (parent, p) => k.group(parent, p));
    if (on) R.fuller(solids);
    (player.solids || (player.solids = {}))[heroName] = solids;
    return solids;
  };
  k.ownBody = !hero.plain && newGear.some(g => g.piece === 'body');   // (a whole outfit of its own, gloves and boots too: hero-<name>.glb)
  k.armoured = newGear.length > 0;   // (untagged armour stands in for every body slot)
  // (the new body is slimmer front to back than the old: the back mount, for the pack and what hangs there, sits closer)
  if (k.armoured) R.back.position.z = -0.07;
  /* the build on the new body (body.js fitBody): Blender's body is each hero's broadest build (the Jedi's BROAD, the
     others' HEAVY); standard and lean take it in from there, limbs round their bones and the trunk to the spine.
     k.bodyFit tells the code-built pieces that sit on its surface (packs, signets, marks) how far it came in */
  const BROADEST = { jedi: [1.1, 1.07], mando: [1.12, 1.08], trooper: [1.12, 1.08] }[heroName];
  const less = (top, v, by) => 1 - Math.max(0, top - (v ?? 1)) * by;
  k.bodyFit = BODY.on ? { limb: less(BROADEST[0], hero.build.bulk, 1.8), wide: less(BROADEST[1], hero.build.shoulders, 1.6), deep: less(BROADEST[0], hero.build.bulk, 1.1), child: !!hero.build.child } : { limb: 1, wide: 1, deep: 1 };
  if (k.armoured) R.back.position.z += 0.15 * (1 - k.bodyFit.deep);   // (the back came in: the pack and cape with it)
  // (and the arms' idea of the trunk they keep clear of, against the standard build's: anim/ik.js BODY_FIT)
  const STD = { wide: less(BROADEST[1], 1, 1.6), deep: less(BROADEST[0], 1, 1.1) };
  (R.chest.userData.bodyFit || (R.chest.userData.bodyFit = {}))[heroName] = BODY.on ? { x: k.bodyFit.wide / STD.wide, z: k.bodyFit.deep / STD.deep } : { x: 1, z: 1 };
  // (the Jedi in his Blender outfit wears the new body's own head: jedi.js face leaves its code head out)
  k.bodyHead = PARTS === JEDI_PARTS && k.armoured;
  const ends = new Set([R.armL.wr, R.armR.wr, R.legL.ank, R.legR.ank]);
  let skipSlot = false;
  function skipping(parent){
    if (!skipSlot) return false;
    for (let o = parent; o; o = o.parent) if (ends.has(o)) return false;
    return true;
  }
  /* the hem of a piece he wears, for cloth to hang from, on this build. join: a finger's breadth up from it, open: the way round to its
     front edge (0 in front, toward +x), out(a): how far its outside stands from his middle there */
  k.edgeOf = piece => {
    const g = newGear.find(g => g.piece === piece); if (!g) return null;
    const { geo, weigh } = fitBody(g.geo, g.W, k.bodyFit); if (EDGES.has(geo)) return EDGES.get(geo);
    const p = geo.attributes.position, trunk = [], arm = BODY.data.joints.map(n => /^arm/.test(n)), v = [0, 0, 0];
    for (let i = 0; i < p.count; i++){   // (his trunk's part of it: the sleeves hang past the hem)
      v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); let w = 0; for (const [j, x] of weigh(...v)) if (arm[j]) w += x;
      if (w < 0.3) trunk.push([Math.atan2(v[0], v[2]), v[1], Math.hypot(v[0], v[2])]);
    }
    const low = trunk.reduce((m, q) => Math.min(m, q[1]), Infinity), N = 180, R = new Float32Array(N), turn = a => (a + Math.PI) / (2 * Math.PI) * N, join = low + 0.012;
    let open = Math.PI;
    for (const [a, y, r] of trunk) if (Math.abs(y - join) < 0.012){ const j = Math.floor(turn(a)) % N; R[j] = Math.max(R[j], r); open = Math.min(open, Math.abs(a)); }
    for (let n = 0; n < N; n++) for (let j = 0; j < N; j++) if (!R[j]) R[j] = Math.max(R[(j + 1) % N], R[(j + N - 1) % N]);   // (across the open front: the edge's own)
    const edge = { join, open, out: a => { const f = (turn(a) - 0.5 + N) % N, j = Math.floor(f), t = f - j; return R[j % N] * (1 - t) + R[(j + 1) % N] * t; } };
    EDGES.set(geo, edge); return edge;
  };
  /* IN CLOTHES NOBODY HAS WORN YET this is nearly all the work there is: every piece fitted to his build, read for his shape, and given its creases,
     its ink and what each of its points hangs from. It is all kept (body.js, bodyshape.js, styles.js), so it is done ahead of whatever asks for it,
     a step at a time: somebody dressed in the middle of play may cost no frame much */
  const fit = g => fitBody(hero.headOnly && g.piece === 'body' ? headGeo(g.geo) : g.geo, g.W, k.bodyFit), inked = g => !/film$/.test(g.piece) && g.ink;
  if (BODY.on && newGear.length && !on){
    for (const g of newGear){
      const f = fit(g); yield;
      yield* S.readySkinned(f.geo, g.slot === 'hair' && HAIR[g.piece] ? null : f.weigh, { outline: inked(g) });
      if (shapes(g)){ const w = fitBody(g.geo, g.W, k.bodyFit); yield; readShape(w.geo, w.weigh); yield; }
    }
    if (!k.ownBody){ const w = fitBody(BODY.data.headless, BODY.data.W, k.bodyFit); yield; readShape(w.geo, w.weigh); yield; }
    if (k.bodyHead){ k.edgeOf('robe'); yield; }
  }
  for (const [slot, variants] of Object.entries(PARTS)){
    if (without.includes(slot)) continue;
    skipSlot = BODY.bare || (oldGear && ['legs', 'torso', 'arms', 'chest', 'vambrace'].includes(slot)) || newGear.some(g => g.slot === slot);
    if (BODY.bare || hero.plain) needsBody = true;
    const pick = slot === 'beard' ? worn.beard : hero.parts[slot];
    const fn = variants[pick] || Object.values(variants)[0];
    if (!variants[pick]) console.warn(`look: no ${slot} variant "${pick}", using the first one`);
    if (CAPTURE.on) CAPTURE.slot = (PARTS === JEDI_PARTS ? 'jedi' : PARTS === MANDO_PARTS ? 'mando' : 'trooper') + '/' + slot + '/' + pick;
    fn(HR, k, player);
    yield;
  }
  k.shape();
  if (needsBody || newGear.length) if (BODY.data.fingers) bodyHands(old, (parent, p) => k.group(parent, p));
  if (needsBody || newGear.length) bodyHelpers(old, (parent, p) => k.group(parent, p));
  // (a hero whose own outfit has a piece named 'body', its suit in one skin, wears that in place of the shared one)
  if (on) newGear.push(...k.ownBody ? [] : [{ piece: 'body', mat: 'suit', geo: BODY.data.headless, W: BODY.data.W, ink: true }]);
  else if (needsBody && (!k.ownBody || BODY.bare)){
    const bones = bodyBones(R, headRoot);
    const fitted = fitBody(PARTS === JEDI_PARTS || BODY.bare ? BODY.data.geo : hero.plain ? plainGeo(BODY.data.headless) : BODY.data.headless, BODY.data.W, k.bodyFit);
    yield; yield* S.readySkinned(fitted.geo, fitted.weigh);
    const m = S.addSkinned(fitted.geo, BODY.bare ? 'plate' : PARTS === JEDI_PARTS && newGear.length ? 'skin' : 'suit', R.vis, R.vis, bones, fitted.weigh);   // (under the Jedi's own clothes, his skin)
    parts.push(m);
  }
  skipSlot = false;
  if (newGear.length && !on){
    const bones = bodyBones(R, headRoot);
    const garb = [];
    for (const g of newGear){
      yield;
      const fitted = fit(g);
      if (g.slot === 'hair' && HAIR[g.piece]){   // (long hair: skinned to strands of its own)
        const { H, weigh } = hangStrands(fitted.geo, g.piece, hairOn(R.head));
        player.hair.push(H);
        parts.push(H.mesh = S.addSkinned(fitted.geo, matOf(g), R.vis, R.vis, [R.head, ...H.bones], weigh, { outline: g.ink }));
        continue;
      }
      const m = S.addSkinned(fitted.geo, matOf(g), R.vis, R.vis, bones, fitted.weigh, { outline: inked(g) });
      parts.push(m);
      if (!g.slot || !['hair', 'beard', 'marks'].includes(g.slot)) if (!/^(skin|hair|eyes)/.test(g.mat)) garb.push(m);
    }
    // the lids are modelled resting on the eyes: now that the skin is bound to them they roll up (jedi.js faceJoints)
    for (const lid of headRoot.userData.lids || []) if (lid.userData.roll) lid.rotation.x = lid.userData.roll[0];
    // his loose hair lies on what he wears, whatever it is (shell.js)
    yield;
    const loose = heroName === 'jedi' ? player.hair : [];
    if (loose.length && garb.length){ const shell = makeShell(garb, R.head); for (const H of loose){ H.shell = shell; H.over = garb; } }
  }
  return { parts, look: hero, choose, matOf, S, gear: newGear };   // (what he is made of, for newman/man.js)
}

// THE SABER ALONE, as the saber builder built it (ui/showcase.js puts it on the bench, lit and turning): the same model the hero
// carries, in the look's style and palette. Returns { group, bladeRoot, blade, glow, light, staff }
export function buildSaberModel(lookIn = {}){
  const look = resolveLook(lookIn);
  const S = makeStyle(look.style, { ...look.jedi.palette, ...look.mando.palette });
  return WEAPON_MODELS.saber.build(S, look.jedi.hilt);
}
// ...the Mando's blaster pistol as the forge finished it
export function buildBlasterModel(lookIn = {}){
  const look = resolveLook(lookIn);
  return WEAPON_MODELS.pistol.build(makeStyle(look.style, look.mando.palette), look.mando.guns.finish);
}
// ...and the trooper's DC-15 the same way, as the armory locker built it, with its regular module on
export function buildRifleModel(lookIn = {}){
  const look = resolveLook(lookIn);
  return WEAPON_MODELS.dc15.build(makeStyle(look.style, look.trooper.palette), { ...look.trooper.rifle, mark: look.trooper.palette.mark });
}

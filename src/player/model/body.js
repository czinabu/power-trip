// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE HERO BODY (on by default; ?body=old brings back the code-built one to compare): a real human body modelled in Blender (tools/blender/body.py, from
   MakeHuman's CC0 base mesh), fitted joint for joint onto the rig and skinned to its joints there. It replaces the
   code-built suit/skin chains of an outfit; the outfit's armour, helmets and gear still go on top.
   heroBody() gives the geometry (in the rig's frame, rest pose), the rig joint each skin index means, and a weigh()
   that answers by position, which is what styles.js addSkinned asks of a skinned part (its ink hull re-indexes). */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import bodyUrl from './hero-body.glb?url';
import mandoUrl from './hero-mando.glb?url';
import jediUrl from './hero-jedi.glb?url';
import trooperUrl from './hero-trooper.glb?url';
import mandoPrizesUrl from './hero-prizes-mando.glb?url';
import jediArmourUrl from './hero-armour-jedi.glb?url';
import jediPrizesUrl from './hero-prizes-jedi.glb?url';
import trooperPrizesUrl from './hero-prizes-trooper.glb?url';
import newUrl from './hero-body-new.glb?url';
import { reshape, reshapeJoint } from './proportion.js';
import { easeArmpit, EASED } from './armpit.js';
import { childHead } from './child.js';
import { MUSCLES, FACE_BONES, isFace, faceWeights, flush } from './face.js';

// a hero's own outfit file (tools/blender/<hero>.py or <hero>/): all he wears; hero-body.glb is the body alone
const OUTFITS = { jedi: jediUrl, mando: mandoUrl, trooper: trooperUrl };
// ...and what his ranks and the longer ladders bring, in a file of its own (tools/blender/prizes_<hero>.py)
// (and the Jedi's other Clone Wars armours: tools/blender/armour_jedi.py)
const PRIZES = { jedi: [jediPrizesUrl, jediArmourUrl], mando: [mandoPrizesUrl], trooper: [trooperPrizesUrl] };

const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
export const BODY = { on: Q.get('body') !== 'old', bare: Q.get('body') === 'bare', data: null };   // bare: the body alone, no outfit (pose checks)

/* ?body=new: the NEW BODY on trial (tools/blender/hero_body.py), in plain clothes under each hero's own head or helmet. It is built at the
   game's own proportions, so it isn't reshaped as it loads, and has a few more helper joints than the outfits (HELPERS).
   ?body=plain: today's body in the same plain clothes, to hold the two against each other */
BODY.trial = ['new', 'plain'].find(v => v === Q.get('body')) || '';

const key = (x, y, z) => Math.round(x * 1e4) + ',' + Math.round(y * 1e4) + ',' + Math.round(z * 1e4);
/* the weights filed under a position. The crease pass (styles.js prep) scales a shape up and back, so a point comes back a
   hair off, and one lying right on the edge of its cell rounds into the next: look there too, or it would hang on the hips
   and draw a spike of cloth from the sleeve to the waist */
const HAIR = 3e-6, NUDGE = [-HAIR, HAIR], HIPS = [[0, 1]];
function filed(W, x, y, z){
  const w = W.get(key(x, y, z)); if (w) return w;
  for (const i of NUDGE) for (const j of NUDGE) for (const k of NUDGE){ const n = W.get(key(x + i, y + j, z + k)); if (n) return n; }
  return HIPS;
}

/* file a point's weights under where it is. Two pieces can meet at one spot and hang on different legs (the clasps inside a trooper's calves
   touch as he stands): filed as one, they drew a thread from shin to shin as he strode, so the second is set a hair aside */
const legOf = ws => { const [j, w] = ws.reduce((a, b) => b[1] > a[1] ? b : a, [0, 0]), m = w > 0.9 && BODY_JOINTS[j] && /^leg([LR])/.exec(BODY_JOINTS[j]); return m ? m[1] : null; };
let BODY_JOINTS = [];
function fileAt(W, pos, i, ws){
  for (let n = 0; n < 4; n++){
    const k = key(pos.getX(i), pos.getY(i), pos.getZ(i)), had = W.get(k), a = had && legOf(had), b = a && legOf(ws);
    if (!b || a === b){ W.set(k, ws); return; }
    pos.setX(i, pos.getX(i) + (b === 'R' ? 3e-4 : -3e-4));
  }
}

async function load(){
  if (!BODY.on) return;
  try {
    const gl = await new GLTFLoader().loadAsync(bodyUrl);
    const meshes = [];
    gl.scene.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); });
    const body = meshes.find(m => m.name === 'body') || meshes[0];
    if (!body) throw new Error('no skinned mesh');
    const joints = BODY_JOINTS = body.skeleton.bones.map(b => b.name);
    // a skinned mesh's vertices in the rig's frame, its skin weights filed by position (see bodyWeigh)
    const take = (mesh, hero = 'jedi', native = false) => {   // (the shared body's bare head is the Jedi's)
      mesh.updateWorldMatrix(true, false);
      const src = mesh.geometry, geo = new THREE.BufferGeometry();
      geo.setAttribute('position', src.attributes.position.clone().applyMatrix4(mesh.matrixWorld));
      geo.setIndex(src.index);
      // (a piece that ships its own normals keeps them, and skips the crease pass: styles.js prep)
      // (or as _NRM, already in the rig's frame: a face shaded calmer than its surface, tools/blender/kitlib.py)
      const nrm = mesh !== body && src.attributes.normal, calm = src.attributes._nrm;
      if (nrm){ geo.setAttribute('normal', nrm.clone().applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld))); geo.userData.ownNormals = true; }
      if (calm){ geo.setAttribute('normal', calm.clone()); geo.userData.ownNormals = true; }
      const own = !!(nrm || calm);
      /* the PAINT an outfit script lays on a piece (tools/blender/kitlib.py), as its vertex colour (linear):
         red    how light or dark each point is against the piece's own colour (0.5: as it is), multiplied in (color)
         green  how wide its ink line runs there against the usual (0.5: the same, 0: none) (inkWide)
         blue   its shadow bias (0.5: none; lower falls into shadow sooner), carried through for the shader (inkBias) */
      const c = src.attributes.color; let ink = true;
      if (c){
        const n = c.count, sh = new Float32Array(n * 3), iw = new Float32Array(n), bias = new Float32Array(n);
        for (let i = 0; i < n; i++){ sh[i*3] = sh[i*3+1] = sh[i*3+2] = c.getX(i) * 2; iw[i] = Math.round(c.getY(i) * 200) / 100; bias[i] = c.getZ(i); }
        geo.setAttribute('color', new THREE.BufferAttribute(sh, 3)); geo.setAttribute('inkWide', new THREE.BufferAttribute(iw, 1));
        geo.setAttribute('inkBias', new THREE.BufferAttribute(bias, 1));
        ink = iw.some(w => w > 0);
      }
      const p = geo.attributes.position, si = src.attributes.skinIndex, sw = src.attributes.skinWeight, W = new Map();
      // (each mesh's skin indices are into its own joint list: mapped onto the body's)
      // (a hero's own file can bring joints of its own, his face's: they join the end of the list, see bodyBones)
      const map = mesh.skeleton.bones.map(b => {
        if (!joints.includes(b.name)){ joints.push(b.name); { const at = b.getWorldPosition(new THREE.Vector3()); rest.push(native ? at : reshapeJoint(b.name, at, 'jedi')); } }
        return joints.indexOf(b.name);
      });
      const wOf = (i, jn) => { for (let j = 0; j < 4; j++) if (map[si.getComponent(i, j)] === jn) return sw.getComponent(i, j); return 0; };
      // (his face gets the rest of its muscles: model/face.js)
      const muscled = !native && hero === 'jedi' && joints.includes('jaw'), piece = mesh.name.split('__')[2] || '';
      if (muscled) for (const [n, [, q]] of Object.entries(MUSCLES)) if (!joints.includes(n)){ joints.push(n); rest.push(reshapeJoint(n, new THREE.Vector3(...q).add(headRaw), 'jedi')); }
      const flex = (piece, v, w) => {
        const by = new Map(w.map(([j, k]) => [joints[j], k]));
        faceWeights(piece, v.x - headRaw.x, v.y - headRaw.y, v.z - headRaw.z, by);
        const top = [...by].filter(e => e[1] > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, e) => s + e[1], 0);   // (four joints a point is all a skin carries)
        w.length = 0; for (const [n, k] of top) w.push([joints.indexOf(n), k / all]);
      };
      const move = native ? v => v : reshape(joints, hero), v3 = new THREE.Vector3();   // (from the modelled figure to the game's: model/proportion.js)
      const blush = muscled && piece === 'body' && c ? geo.attributes.color.array : null, tint = [1, 1, 1];   // (the colour of his lips and cheeks)
      const skin = Array.from({ length: p.count }, (_, i) => { const w = []; for (let j = 0; j < 4; j++){ const v = sw.getComponent(i, j); if (v > 1e-4) w.push([map[si.getComponent(i, j)], v]); } return w; });
      const eased = !native && hero === 'jedi' && EASED.has(piece) ? easeArmpit(p, src.index, skin) : null;
      for (let i = 0; i < p.count; i++){
        const w = skin[i];
        if (blush){ v3.fromBufferAttribute(p, i).sub(headRaw); flush(v3.x, v3.y, v3.z, tint); for (let j = 0; j < 3; j++) blush[i * 3 + j] *= tint[j]; }
        if (muscled) flex(piece, v3.fromBufferAttribute(p, i), w);
        move(v3.fromBufferAttribute(p, i), w); p.setXYZ(i, v3.x, v3.y, v3.z);
        fileAt(W, p, i, w);
      }
      if (!own) geo.computeVertexNormals();
      else if (eased){   // (where the cloth was eased its own normals no longer lie on it)
        const kept = geo.attributes.normal.clone(); geo.computeVertexNormals(); const now = geo.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
        for (let i = 0; i < p.count; i++){ a.fromBufferAttribute(kept, i).lerp(b.fromBufferAttribute(now, i), eased[i]).normalize(); now.setXYZ(i, a.x, a.y, a.z); }
      }
      return { geo, W, wOf, ink };
    };
    gl.scene.updateMatrixWorld(true);
    const headRaw = body.skeleton.bones.find(b => b.name === 'head').getWorldPosition(new THREE.Vector3());   // the head joint where Blender had it
    const rest = body.skeleton.bones.map(b => reshapeJoint(b.name, b.getWorldPosition(new THREE.Vector3()), 'jedi'));   // every joint at rest (fitBody)
    const B = take(body);
    // the body as a hero wears it: no hands or feet (gloves and boots are the outfit's), and without the head and neck
    // under a helmet. A triangle goes when the dropped joints carry all three of its corners
    const without = (names, top = Infinity) => {   // (top: everything over this height goes too)
      const js = names.map(n => joints.indexOf(n)), ix = B.geo.index.array, keep = [];
      const gone = i => js.reduce((a, j) => a + B.wOf(i, j), 0) > 0.5 || B.geo.attributes.position.getY(i) > top;
      for (let t = 0; t < ix.length; t += 3) if (!(gone(ix[t]) && gone(ix[t+1]) && gone(ix[t+2]))) keep.push(ix[t], ix[t+1], ix[t+2]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', B.geo.attributes.position); g.setIndex(keep); g.computeVertexNormals();
      return g;
    };
    // the finger joints (the skeleton's armRf21-style bones), where they stand in the rig's frame at rest
    const fingers = {};
    for (const b of body.skeleton.bones) if (/^arm[LR]f\d\d$/.test(b.name)) fingers[b.name] = rest[joints.indexOf(b.name)].clone();
    const hands = Object.keys(fingers).length === 30;   // a body with real hands keeps them (else gloves, as before)
    const ends = (hands ? ['legL.ank', 'legR.ank'] : ['armL.wr', 'armR.wr', 'legL.ank', 'legR.ank']).map(n => joints.find(j => j.replace(/[.\s]/g, '') === n.replace('.', '')));
    const head = joints.find(j => j === 'head');
    // the outfits cut from the body in Blender (tools/blender/outfits.py)
    const own = {};
    for (const [hero, url] of Object.entries(OUTFITS)){
      try {
        const f = await new GLTFLoader().loadAsync(url); own[hero] = [];
        f.scene.traverse(o => { if (o.isSkinnedMesh) own[hero].push(o); });
      } catch (e){ console.warn(`hero-${hero}.glb did not load; the ${hero} keeps the outfit built in code`, e); delete own[hero]; continue; }
      for (const more of PRIZES[hero] || []) try {
        (await new GLTFLoader().loadAsync(more)).scene.traverse(o => { if (o.isSkinnedMesh) own[hero].push(o); });
      } catch (e){ console.warn(`one of the ${hero}'s extra outfit files did not load; its pieces are not drawn`, e); }
    }
    const pieces = [...meshes.filter(m => m !== body && !own[m.name.split('__')[0]]), ...Object.values(own).flat()];
    const gear = pieces.map(m => {
      // hero__material__piece__slot-variant+variant: the outfit slot (and the variants of it) the piece stands in for
      // (tag&tag: a piece that also needs another slot's variant, as a signet is shaped to the shoulder it is on).
      // A fifth part, slot-variant+variant or !slot-variant+variant, asks for (or bars) a choice in another slot as well (index.js)
      const [hero, mat, piece, tag, when] = m.name.split('__'), [[slot, vars], also] = (tag || '').split('&').map(t => t.split('-'));
      return { hero, mat, piece, slot: slot || null, variants: vars ? vars.split('+') : [], also: also ? { slot: also[0], variants: also[1].split('+') } : null, when: when || null, ...take(m, hero) };
    });
    let plain = null;
    if (BODY.trial === 'plain') plain = dressPlain(without([...ends.filter(n => !/ank$/.test(n)), head], rest[joints.indexOf(head)].y + 0.02), B.W, joints, rest);
    if (BODY.trial === 'new'){
      const f = await new GLTFLoader().loadAsync(newUrl); plain = []; f.scene.updateMatrixWorld(true);
      f.scene.traverse(o => { if (o.isSkinnedMesh) plain.push({ piece: o.name.split('__')[1], ...take(o, 'jedi', true) }); });
    }
    BODY.data = { plain, geo: without(ends), headless: without([...ends, head], rest[joints.indexOf(head)].y - 0.04)   /* (the lips and nose lean on other joints: they'd show through a slim visor) */, joints, rest, W: B.W, gear, fingers: hands ? fingers : null };
  } catch (e){
    console.warn('hero-body.glb did not load; heroes keep their code-built bodies', e);
    BODY.on = false;
  }
}
await load();

// the rig joint a skin bone stands for (bone names as GLTFLoader sanitizes them: 'legL.hip' → 'legLhip')
export function bodyBones(R, head = R.head){   // (head: the hero's own head root, where his face's joints are filed)
  const by = { hips: R.hips, torso: R.torso, chest: R.chest, head: R.head };
  for (const s of ['L', 'R']){
    const L = R['leg' + s], A = R['arm' + s];
    Object.assign(by, { ['leg' + s + 'hip']: L.hip, ['leg' + s + 'knee']: L.knee, ['leg' + s + 'ank']: L.ank, ['arm' + s + 'sh']: A.sh, ['arm' + s + 'el']: A.el, ['arm' + s + 'wr']: A.wr });
  }
  for (const s of ['L', 'R']) for (const [n, g] of Object.entries(R['arm' + s].wr.userData.bodyFingers || {})) by[n] = g;
  Object.assign(by, R.vis.userData.bodyHelpers || {});
  // (the Jedi's face: his jaw, brows and lids, jedi.js face)
  for (const n of FACE_BONES) by[n] = (head.userData.faceJoints || {})[n] || R.head;
  return BODY.data.joints.map(n => by[n.replace(/[.\s]/g, '')] || R.hips);
}

/* THE BODY'S HANDS: a group for every finger joint, hung off the wrist where Blender put it (the rig at rest), filed on
   the wrist for bodyBones and as a hand that model/life.js curls (jedi.js curlHand). Each joint folds about its own
   hinge: square to the finger and the palm's normal, so the fingers close into the palm; the thumb comes across.
   group(parent, p) makes and keeps a group (the outfit build's k.group, so a rebuild clears them). */
export function bodyHands(R, group){
  const F = BODY.data.fingers;
  R.vis.updateWorldMatrix(true, true);
  for (const s of ['L', 'R']){
    const A = R['arm' + s], wr = A.wr, side = A.side;
    if (wr.userData.bodyFingers) continue;
    const at = (f, k) => wr.worldToLocal(R.vis.localToWorld(F[`arm${s}f${f}${k}`].clone()));   // a joint in the wrist's frame
    const tip = (f) => { const a = at(f, 3), b = at(f, 2); return a.clone().add(a.clone().sub(b).multiplyScalar(0.8)); };
    // the palm: across the knuckles (index to little finger), down the hand (wrist to the middle knuckle)
    const across = at(5, 1).sub(at(2, 1)).normalize(), down = at(3, 1).normalize();
    const n = new THREE.Vector3().crossVectors(across, down).normalize();
    // the palm faces the body at rest: in toward the middle (−x for the hand on +x)
    const wx = R.vis.worldToLocal(wr.getWorldPosition(new THREE.Vector3())).x;
    const inward = wr.worldToLocal(R.vis.localToWorld(new THREE.Vector3(-Math.sign(wx), 0, 0))).sub(wr.worldToLocal(R.vis.localToWorld(new THREE.Vector3())));
    if (n.dot(inward) < 0) n.negate();
    const fingers = [], made = {};
    for (let f = 1; f <= 5; f++){
      const chain = [];
      let parent = wr, base = new THREE.Vector3();
      for (let k = 1; k <= 3; k++){
        const p = at(f, k), g = group(parent, p.clone().sub(base).toArray());
        const d = (k < 3 ? at(f, k + 1) : tip(f)).sub(p).normalize();
        // the hinge: fingers fold toward the palm; the thumb's root swings across it toward the little finger
        const toward = f === 1 && k === 1 ? at(3, 1).sub(p).normalize().add(n).normalize() : n;
        const axis = new THREE.Vector3().crossVectors(d, toward).normalize();
        chain.push({ g, axis });
        made[`arm${s}f${f}${k}`] = g;
        parent = g; base = p;
      }
      fingers.push(chain);
    }
    wr.userData.bodyFingers = made;
    (wr.userData.hands || (wr.userData.hands = [])).push({ body: true, fingers, palm: n, side, curl: -1, trigger: 0, hold: 'fist' });
  }
}
/* THE BODY'S HELPER JOINTS (tools/blender/deform.py weights the body and its outfits onto them): each hangs where its
   joint pivots and follows a share of that joint's turn, worked out as the rig is drawn (its matrix update), so every
   pose, blend and mode drives them with nothing new to call. They spread a wrist's or upper arm's roll along the limb
   (no wrung wrist, no caved shoulder) and take half a bend at the elbow, knee, hip and shoulder (no pinched joints).
   A twist is the turn about the bone (the rig's limbs run down their own y); the swing is the rest. */
const _tw = new THREE.Quaternion(), _sw = new THREE.Quaternion(), _I = new THREE.Quaternion();
function split(q){   // q = swing · twist (twist about y)
  _tw.set(0, q.y, 0, q.w);
  if (_tw.lengthSq() < 1e-10) _tw.identity(); else { _tw.normalize(); if (_tw.w < 0){ _tw.x = -_tw.x; _tw.y = -_tw.y; _tw.z = -_tw.z; _tw.w = -_tw.w; } }
  _sw.copy(q).multiply(_tw.clone().invert());
}
const HELPERS = s => ({
  // name: [parent, the joint it follows, where it pivots (that joint), its turn from the joint's]
  [`arm${s}tw1`]: [`arm${s}.el`, `arm${s}.wr`, null, (q, o) => { split(q); o.slerpQuaternions(_I, _tw, 1 / 3); }],
  [`arm${s}tw2`]: [`arm${s}.el`, `arm${s}.wr`, null, (q, o) => { split(q); o.slerpQuaternions(_I, _tw, 2 / 3); }],
  [`arm${s}up1`]: ['chest', `arm${s}.sh`, 1, (q, o) => { split(q); o.copy(_sw); }],
  [`arm${s}up2`]: ['chest', `arm${s}.sh`, 1, (q, o) => { split(q); const t = _tw.clone(); o.copy(_sw).multiply(t.slerp(_I, 0.5)); }],
  [`arm${s}shm`]: ['chest', `arm${s}.sh`, 1, (q, o) => { split(q); o.slerpQuaternions(_I, _sw, 0.5); }],
  [`arm${s}elm`]: [`arm${s}.sh`, `arm${s}.el`, 1, (q, o) => o.slerpQuaternions(_I, q, 0.5)],
  [`leg${s}knm`]: [`leg${s}.hip`, `leg${s}.knee`, 1, (q, o) => o.slerpQuaternions(_I, q, 0.5)],
  [`leg${s}hpm`]: ['hips', `leg${s}.hip`, 1, (q, o) => o.slerpQuaternions(_I, q, 0.5)],
});
/* ...and those only the new body has: half of each bend of the back (the hips under the trunk, the belly, the ribs) and of the neck; the
   collarbone, which swings to wherever the shoulder has gone (anim/girdle.js); and the toes, which stay on the ground as the heel comes up */
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m4 = new THREE.Matrix4();
const HALF = (q, o) => o.slerpQuaternions(_I, q, 0.5);
const NEW_HELPERS = { wsm: ['hips', 'waist', 1, HALF], spm: ['waist', 'torso', 1, HALF], chm: ['torso', 'chest', 1, HALF], nkm: ['chest', 'head', 1, HALF] };
const TOE = { bend: 0.95, near: 0.05, off: 0.16 };   // the most they bend, and how high over the ground the ball of the foot is when they let go of it
function newHelpers(R, group, made){
  const at = n => BODY.data.rest[BODY.data.joints.findIndex(j => j.replace(/[.\s]/g, '') === n)], own = g => g.matrix.compose(g.position, g.quaternion, g.scale);
  for (const s of ['L', 'R']){
    const A = R['arm' + s], L = R['leg' + s], root = at(`arm${s}clv`).clone().sub(at('chest')), was = at(`arm${s}sh`).clone().sub(at('chest')).sub(root).normalize();
    const clv = made[`arm${s}clv`] = group(R.chest, root.toArray());
    clv.updateMatrix = function(){ this.quaternion.setFromUnitVectors(was, _v.copy(A.sh.position).sub(root).normalize()); own(this); this.matrixWorldNeedsUpdate = true; };
    const toe = made[`leg${s}toe`] = group(L.ank, at(`leg${s}toe`).clone().sub(at(`leg${s}ank`)).toArray());
    toe.updateMatrix = function(){
      _m4.copy(R.vis.matrixWorld).invert().multiply(L.ank.matrixWorld);   // (the foot, over the ground he stands on)
      const high = _v.copy(this.position).applyMatrix4(_m4).y, down = Math.asin(Math.max(-1, Math.min(1, -_n.set(0, 0, 1).transformDirection(_m4).y)));
      this.quaternion.setFromAxisAngle(_n.set(1, 0, 0), -Math.max(0, Math.min(TOE.bend, down)) * (1 - THREE.MathUtils.smoothstep(high, TOE.near, TOE.off)));
      own(this); this.matrixWorldNeedsUpdate = true;
    };
  }
}
/* today's body cut into a shirt, trousers and bare skin, about where the new one's clothes end */
function dressPlain(geo, W, joints, rest){
  const at = n => rest[joints.findIndex(j => j.replace(/[.\s]/g, '') === n)], p = geo.attributes.position, ix = geo.index.array, cut = { shirt: [], trousers: [], skin: [] };
  const sleeve = at('armLsh').y + (at('armLel').y - at('armLsh').y) * 0.56, collar = at('armLsh').y + 0.12, cuff = at('legLank').y + 0.06;
  const of = i => {
    const y = p.getY(i), arm = filed(W, p.getX(i), y, p.getZ(i)).reduce((a, [j, w]) => a + (/^arm/.test(joints[j]) ? w : 0), 0) > 0.5;
    return arm ? (y > sleeve ? 'shirt' : 'skin') : y > collar || y < cuff ? 'skin' : y > 1.17 ? 'shirt' : 'trousers';
  };
  for (let t = 0; t < ix.length; t += 3) cut[of(ix[t])].push(ix[t], ix[t+1], ix[t+2]);
  return Object.entries(cut).map(([piece, keep]) => { const g = geo.clone(); g.setIndex(keep); return { piece, geo: g, W }; });
}
export function bodyHelpers(R, group){
  if (R.vis.userData.bodyHelpers || !BODY.data.joints.some(n => /tw1$/.test(n))) return;
  const J = n => { const [a, b] = n.split('.'); return b ? R[a][b] : R[a]; }, made = {};
  for (const s of ['L', 'R']) for (const [name, [parent, joint, pivot, turn]] of Object.entries(BODY.trial === 'new' && s === 'L' ? { ...HELPERS(s), ...NEW_HELPERS } : HELPERS(s))){
    const P = J(parent), D = J(joint);
    const g = group(P, pivot ? D.position.toArray() : [0, 0, 0]);
    // (at a pivot it goes where the joint goes: a shoulder rides forward with a reaching arm, anim/girdle.js)
    g.updateMatrix = function(){ turn(D.quaternion, this.quaternion); if (pivot) this.position.copy(D.position); this.matrix.compose(this.position, this.quaternion, this.scale); this.matrixWorldNeedsUpdate = true; };
    made[name] = g;
  }
  if (BODY.trial === 'new') newHelpers(R, group, made);
  R.vis.userData.bodyHelpers = made;
}
export const bodyWeigh = (x, y, z) => filed(BODY.data.W, x, y, z);
/* THE BUILD ON THE BODY (the customizer's lean / standard / broad): the body and every outfit piece cut from it are
   taken in toward their bones, vertex by vertex, by how much each bone carries the vertex: a limb round its own axis,
   the trunk toward the spine (wide across, deep front to back). The joints never move, so poses, holds and hitboxes
   stay as they are, and every piece keeps fitting the body under it because both move the same way.
   fit: { limb, wide, deep } (1 = the body as Blender made it), and child: the head is a child's (child.js), by as much
   as the head carries each vertex. Returns { geo, weigh } for styles.js addSkinned. */
const FITTED = new Map();
export function fitBody(geo, W, fit){
  if (fit.limb === 1 && fit.wide === 1 && fit.deep === 1 && !fit.child) return { geo, weigh: weighOf(W) };
  const id = geo.uuid + ':' + fit.limb.toFixed(3) + ':' + fit.wide.toFixed(3) + ':' + fit.deep.toFixed(3) + (fit.child ? ':child' : '');
  if (FITTED.has(id)) return FITTED.get(id);
  // (from the joints where Blender stood them, the rig at rest: never the live rig, which may be mid-stride)
  const { joints, rest } = BODY.data, at = n => rest[joints.findIndex(j => j.replace(/[.\s]/g, '') === n)];
  const trunk = new Set(['hips', 'torso', 'chest', 'wsm', 'spm', 'chm', 'armLclv', 'armRclv'].map(n => joints.indexOf(n)).filter(i => i >= 0)), limbs = new Map();
  for (const s of ['L', 'R']) for (const [a, b] of [['arm' + s + 'sh', 'arm' + s + 'el'], ['arm' + s + 'el', 'arm' + s + 'wr'], ['leg' + s + 'hip', 'leg' + s + 'knee'], ['leg' + s + 'knee', 'leg' + s + 'ank']]){
    const p = at(a), q = at(b);
    if (p && q) limbs.set(joints.findIndex(j => j.replace(/[.\s]/g, '') === a), { p, ax: q.clone().sub(p).normalize() });
  }
  // the helper joints (bodyHelpers) and the limb each one serves
  const HELPS = new Map(), ix = n => joints.findIndex(j => j.replace(/[.\s]/g, '') === n);
  for (const s of ['L', 'R']) for (const [h, of] of [['tw1', 'el'], ['tw2', 'el'], ['elm', 'el'], ['up1', 'sh'], ['up2', 'sh'], ['shm', 'sh']]) HELPS.set(ix('arm' + s + h), ix('arm' + s + of));
  for (const s of ['L', 'R']) for (const [h, of] of [['knm', 'knee'], ['hpm', 'hip']]) HELPS.set(ix('leg' + s + h), ix('leg' + s + of));
  HELPS.delete(-1);
  const young = new Set(fit.child ? joints.map((j, i) => j === 'head' || isFace(j) ? i : -1) : []), neck = at('head');
  const out = geo.clone(), pos = out.attributes.position, W2 = new Map();
  out.userData = {};   // (a clone SHARES the source's userData, where styles.js files its styled copy: this shape is its own)
  const v = new THREE.Vector3(), q = new THREE.Vector3(), d = new THREE.Vector3(), sum = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++){
    v.fromBufferAttribute(pos, i);
    const ws = filed(W, v.x, v.y, v.z);
    sum.set(0, 0, 0); let tot = 0;
    for (const [b, w] of ws){
      const L = limbs.get(b) || limbs.get(HELPS.get(b));   // (a helper joint is taken in round the limb it serves)
      if (L){ d.copy(v).sub(L.p); const along = d.dot(L.ax); q.copy(L.ax).multiplyScalar(along); d.sub(q).multiplyScalar(fit.limb); q.add(d).add(L.p); }
      else if (trunk.has(b)) q.set(v.x * fit.wide, v.y, v.z * fit.deep);
      else q.copy(v);
      sum.addScaledVector(q, w); tot += w;
    }
    if (tot > 0) sum.divideScalar(tot); else sum.copy(v);
    if (fit.child){
      let w = 0; for (const [b, k] of ws) if (young.has(b)) w += k;
      if (w > 0){ q.copy(sum).sub(neck); if (q.z > 0.085 && q.y > -0.07) w = 1;   // (his face is all of it a child's: round the mouth the body's own weights leave a share of it to the chest)
        sum.lerp(childHead(q).add(neck), Math.min(1, w)); }
    }
    pos.setXYZ(i, sum.x, sum.y, sum.z);
    fileAt(W2, pos, i, ws);   // (read back as the float32 attribute holds it)
  }
  if (geo.userData.ownNormals){   // (its own normals turn with the surface: by as much as the plain ones do)
    const STILL = new THREE.Quaternion();
    const was = geo.clone(); was.computeVertexNormals();
    const own = out.attributes.normal.clone(); out.computeVertexNormals();
    const a = was.attributes.normal, b = out.attributes.normal, turn = new THREE.Quaternion();
    for (let i = 0; i < own.count; i++){
      turn.setFromUnitVectors(d.fromBufferAttribute(a, i), q.fromBufferAttribute(b, i));
      // (a child's face keeps the calm light it was drawn with: turned with his button nose and round cheeks it came out in patches)
      if (fit.child) turn.slerp(STILL, Math.max(0, Math.min(1, (pos.getY(i) - neck.y + 0.12) / 0.05)));
      v.fromBufferAttribute(own, i).applyQuaternion(turn);
      own.setXYZ(i, v.x, v.y, v.z);
    }
    out.setAttribute('normal', own); out.userData.ownNormals = true;
  } else out.computeVertexNormals();
  const res = { geo: out, weigh: weighOf(W2) };
  FITTED.set(id, res);
  return res;
}
// (the same one every time for the same weights: styles.js keeps what it answers for a piece)
const WEIGH = new WeakMap();
export const weighOf = W => { if (!WEIGH.has(W)) WEIGH.set(W, (x, y, z) => filed(W, x, y, z)); return WEIGH.get(W); };

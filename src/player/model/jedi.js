// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The Jedi outfit, split into SLOTS (legs, waist, torso, head, hair, arms). Each slot has named variants; the look in
// appearance.js picks one per slot. A character creator only has to change that look object and rebuild.
//
// Add a variant: write a function (R, k) => { ...k.add(...) } under the slot below, then name it in a look.
// k.add() places a styled mesh and records it as a Jedi part; k.mat() reads the look's palette. k.skin() lays one
// continuous skinned surface over several joints (trousers over hip and knee, a sleeve over shoulder and elbow).

import * as THREE from 'three';
import { loft, limb, plate, block, shard, chamfer, ngon, hoodRing, cowlDrape, warpGeo, KEEL, SHIELD, HEAD } from './shapes.js';
import { seg, rounded } from './skin.js';
import { DIM } from './rig.js';
import { childHead } from './child.js';
import { MUSCLES } from './face.js';
import { headScale, headLift } from './proportion.js';
import { wearTrim } from './trim.js';
import { beads } from './tally.js';

// smooth sections for cloth and skin: the chiselled profiles with their corners rounded off once, so robes and
// skulls shade as soft forms (the ink outline and cel bands keep the low-poly read)
const SOFT = rounded(chamfer(0.42)), SOFT_SHIELD = rounded(SHIELD), SOFT_HEAD = rounded(HEAD);

// the same, open at the BACK: a beard wraps the jaw and cheeks but leaves the neck behind bare
const JAW = (() => {
  const outer = [], inner = [], N = 9, open = 0.9;
  for (let i = 0; i <= N; i++){
    const a = -Math.PI/2 + open + (i / N) * (Math.PI*2 - open*2);
    outer.push([Math.cos(a), Math.sin(a)]);
    inner.push([Math.cos(a) * 0.86, Math.sin(a) * 0.86]);
  }
  return outer.concat(inner.reverse());
})();

// a film of stubble: a thin shell that stops before the ears, so it follows the jaw and chin instead of filling the lower face
const STUB = (() => {
  const outer = [], inner = [], N = 9, open = 1.25;
  for (let i = 0; i <= N; i++){
    const a = -Math.PI/2 + open + (i / N) * (Math.PI*2 - open*2);
    outer.push([Math.cos(a), Math.sin(a)]);
    inner.push([Math.cos(a) * 0.97, Math.sin(a) * 0.97]);
  }
  return outer.concat(inner.reverse());
})();

// where the hair's code-built pieces hang off the head: the old code head, or the new body's (bigger and deeper behind;
// Blender grows the caps and beards from its scalp and jaw: tools/blender/outfits.py jedi)
const HEAD_AT = k => k.bodyHead
  ? { knot: [0, 0.238, -0.075], braid: [0.083, 0.09, -0.04] }
  : { knot: [0, 0.34, -0.04], fall: [0, 0.26, -0.05], lockX: 0.112, lockY: 0, lockZ: -0.03, braid: [0.1, 0.2, -0.05] };
// the outfit choices that are Blender's alone (tools/blender/jedi_extras.py): in code each is the plain one it stands beside
function withBlender(P){
  P.torso.plain = P.torso.armour = P.torso.tunic; P.arms.wraps = P.arms.sleeves;
  P.hair.waves = P.hair.long; P.hair.locs = P.hair.long; P.hair.swept = P.hair.coils = P.hair.short;
  return P;
}
export const JEDI_PARTS = withBlender({
  legs: {
    // dark trousers into tall chiseled boots
    boots(R, k){
      for (const L of [R.legL, R.legR]){
        // trousers: one surface over hip and knee that bends with the leg, tucked into the boot top
        k.skin('robe', [
          ...seg(DIM.thigh, [[-0.06,0.205,0.2],[0.2,0.19,0.19],[0.75,0.145,0.155],[1,0.125,0.13]]),
          ...seg(DIM.shin, [[0.12,0.115,0.12]], DIM.thigh),
        ], { bones: [L.hip, L.knee], at: [DIM.thigh] });
        k.add(limb(DIM.shin, [[0.05,0.125,0.135],[0.12,0.145,0.155],[0.4,0.13,0.14,-0.005],[0.82,0.1,0.11],[1,0.1,0.11]], KEEL), 'boot', L.knee);
        k.add(block(0.155, 0.05, 0.165, 0.4), 'boot', L.knee, [0, -0.07, 0]);   // boot cuff
        // foot: a side-profile wedge with a pointed toe, extruded across the width
        k.add(plate([[-0.07,0.03],[-0.085,-0.075],[0.15,-0.085],[0.2,-0.055],[0.09,-0.005],[0.03,0.035]], 0.1, 0.012),
          'boot', L.ank, [0, 0, 0], [0, -Math.PI/2, 0]);
      }
    },
  },

  waist: {
    /* the tunic's own skirt to mid-thigh, and the tabards' four tails over it, two in front and two (longer) behind: all
       real cloth, pinned under the obi, kicked by the legs, streaming and settling on their own. The tails' capsules
       stand out past the skirt's, so they lie on it instead of falling through */
    panels(R, k){
      const robed = k.parts.robe === 'outer';   // (under the outer robe: a slimmer skirt, and no tails behind, where its own skirts lie)
      // (under the outer robe, only the part its open front shows, a flap to each side: the rest would kick through the wool)
      const skirts = robed ? [-1, 1].map(sx => tunicSkirt(R, k, 0.4, 0.45, sx)) : [tunicSkirt(R, k, 0.43)], skirt = skirts[0];
      const over = k.bodyCapsules().map(([a, b, r]) => [a, b, r + 0.035]);
      if (!robed) hemTrim(k, skirt, 'tunic', { sides: false, under: k.parts.torso !== 'plain' });
      if (k.parts.torso === 'plain') return;   // (no tabards, so no tails)
      for (const sx of [-1, 1]){
        hemTrim(k, k.cloth('tabard', R.skirt, { arms: false, W: 4, H: 7, rest: tail(0.074*sx, 1, 0.056, 0.52), paint: hem, thick: 0.02, capsules: over, over: skirts[sx > 0 ? skirts.length - 1 : 0], slack: 0.4 }), 'tabard', TAIL_TRIM);
        if (!robed) hemTrim(k, k.cloth('tabard', R.skirt, { W: 4, H: 8, rest: tail(0.07*sx, -1, 0.058, 0.68), paint: hem, thick: 0.02, capsules: over, over: skirt, slack: 0.45 }), 'tabard', TAIL_TRIM);
      }
    },
    // one long robe to the shin, no split
    long(R, k){
      k.add(loft([{ y:-0.12, w:0.3, d:0.2 }, { y:0, w:0.34, d:0.22 }, { y:0.14, w:0.31, d:0.2 }], SOFT_SHIELD), 'robe', R.hips);
      k.add(loft([{ y:-0.78, w:0.54, d:0.44 }, { y:-0.4, w:0.44, d:0.33 }, { y:-0.12, w:0.37, d:0.265 }, { y:0.02, w:0.32, d:0.225 }], SOFT), 'robe', R.skirt);
      hemTrim(k, k.cloth('tabard', R.skirt, { W: 4, H: 9, rest: panel(R.flaps.F, 0.1, 0.72, 0.2, 0.05, 0.2), thick: 0.02,
        capsules: k.bodyCapsules([[R.skirt, robeLow(R, k), 0.2]]) }), 'tabard', TAIL_TRIM);
    },
  },

  torso: {
    // tan tunic with a V-neck, obi belt, and tabards over each shoulder
    tunic(R, k){
      // the tunic is one surface from waist to collar that bends and twists between the torso and chest joints
      k.skin('tunic', [
        { t:0, w:0.32, d:0.21 }, { t:0.2, w:0.3, d:0.2 },
        ...seg(1, [[0,0.34,0.225],[0.14,0.45,0.265],[0.25,0.485,0.255],[0.31,0.44,0.232],[0.36,0.33,0.19],[0.41,0.19,0.145]], 0.3),
      ], { bones: [R.torso, R.chest], at: [0.3], blend: 0.08, profile: SHIELD, dir: 1 });
      // the obi: a wide sash in the tabard's cloth, a narrow leather belt cinched over it, a metal buckle. Three values
      // stacked at the waist (light tunic, mid sash, dark belt) so the costume reads in layers, not as one mass
      k.add(loft([{ y:0.03, w:0.37, d:0.29 }, { y:0.12, w:0.378, d:0.296 }, { y:0.22, w:0.358, d:0.284 }], SOFT_SHIELD), 'tabard', R.torso);
      k.add(loft([{ y:0.085, w:0.39, d:0.306 }, { y:0.155, w:0.388, d:0.304 }], SOFT_SHIELD), 'leather', R.torso);
      k.add(plate([[-0.035,-0.036],[0.035,-0.036],[0.045,0],[0.035,0.036],[-0.035,0.036],[-0.045,0]], 0.02, 0.006), 'trim', R.torso, [0, 0.12, 0.156]);
      k.add(plate([[-0.085,0.39],[0.085,0.39],[0,0.16]], 0.02, 0.004), 'leather', R.chest, [0, 0, 0.122], [0.08, 0, 0]);
      const strip = plate([[-0.045,0.4],[0.045,0.4],[0.055,-0.24],[0,-0.29],[-0.055,-0.24]], 0.018, 0.005);
      for (const sx of [-1, 1]){
        k.add(strip, 'tabard', R.chest, [0.105*sx, 0, 0.133], [0.02, 0, 0]);
        k.add(strip, 'tabard', R.chest, [0.105*sx, 0, -0.133], [-0.02, 0, 0]);
      }
      k.add(loft([{ y:0.32, w:0.3, d:0.225 }, { y:0.41, w:0.215, d:0.175 }, { y:0.455, w:0.175, d:0.15 }], SOFT), 'robe', R.chest);   // collar wrap
      // LAYERS: the under-tunic's lighter cross-over showing in the V of the neck, the tunic's own wrap edge folded over
      // it, and a sash end hanging from the obi knot, so the costume reads as cloth over cloth
      k.add(plate([[-0.06,0.37],[0.06,0.37],[0,0.21]], 0.012, 0.003), k.mat('tunic', { shade: 1.12 }), R.chest, [0, 0, 0.129], [0.08, 0, 0], { outline: false });
      for (const sx of [-1, 1]) k.add(plate([[0,0.4],[0.022*sx,0.4],[0.085*sx,0.17],[0.066*sx,0.165]], 0.014, 0.003), k.mat('tunic', { shade: 0.8 }), R.chest, [0.012*sx, 0, 0.131], [0.08, 0, 0], { outline: false });
      k.add(plate([[-0.025,0],[0.025,0],[0.03,-0.2],[0,-0.23],[-0.03,-0.2]], 0.012, 0.003), 'tabard', R.torso, [0.11, 0.1, 0.165], [0.05, 0, 0.12]);
    },
  },

  // scars, tattoos and horns: Blender's alone (tools/blender/jedi_extras.py)
  marks: { none(){}, scar(){}, scars(){}, mirialan(){}, zabrak(){} },

  // which Clone Wars armour goes with torso: 'armour' (tools/blender/jedi_extras.py the general's, armour_jedi.py the rest)
  plate: { general(){}, clone(){}, siege(){}, half(){} },

  // what the ranks bring (data/rank-looks.js), Blender's as well (tools/blender/prizes_jedi.py): in code, only the scarf's two ends
  neck: { none(){}, scarf(R, k){ scarfEnds(R, k); }, veil(){} },
  guard: { none(){}, battle(){} },
  tally: beads,   // (what finished assignments bring: data/assignments.js)

  head: {
    // bare head: chiseled skull, brow ridge, nose, ears
    bald(R, k){ face(R, k); },
    // the same face under a raised hood: ONE surface of robe cloth from the shoulders to the crown, bound to the chest
    // below the neck and the head above it, so it turns and nods with him without a seam. Cut like Obi-Wan's and
    // Luke's: a big, heavy, loose hood, not a cap that fits the skull.
    // - the cowl: soft cloth slumped over the shoulders, gathered in loose folds round the neck, its hem dipping to a
    //   point between the shoulder blades and a scoop at the chest (cowlDrape)
    // - the hood: roomy round the head, its front edge standing well out past the face as a deep brim that juts
    //   furthest over the brow, so the face sits back inside it; the opening a tall arch from the chin to the forehead
    // - the crown: rounded, the cloth over the top slumping back into a soft point behind the head
    // - the lining: a darker shell just inside, so the face reads in the hood's shadow
    hood(R, k){
      face(R, k);
      const H = DIM.headY;   // the head joint, in the chest's frame (t up the chain)
      const ring = (t, w, d, z, open, fold, wall) => ({ t, w, d, z, p: hoodRing(open, fold, wall) });   // (model/shapes.js)
      // over the outer robe the cowl spreads a little wider, to fall over its roomier sleeve tops too
      const o = k.parts.robe === 'outer' ? 0.07 : 0;
      // the hood round the head, the chin up: [height over the head joint, width, depth, centre z, face opening, fold].
      // The front edge (z + d/2 at the opening) runs from just ahead of the jaw to ~8cm out past the brow; a negative
      // opening overlaps the C's two ends a little, so the closed crown has no notch where they meet
      const HOOD = [
        [0.05,  0.31, 0.33, 0,     0.62, 0.03],    // the jaw: the sides fall open to the chest
        [0.13,  0.34, 0.37, 0.01,  0.52, 0.03],    // the cheeks, roomy, the sides standing forward of the face
        [0.19,  0.35, 0.4,  0.02,  0.44, 0.025],   // the brow: the brim stands out ahead of the face
        [0.215, 0.35, 0.405,0.022, 0.4,  0.022],   // the opening still wide just over the eyes...
        [0.24,  0.348,0.4,  0.022, -0.12,0.02],    // ...then closed across: the brim's edge curves low over the brow,
        [0.295, 0.338,0.385,0.012, -0.12,0.018],   // so the eyes look out from under it
        [0.335, 0.31, 0.36, 0.0,   -0.12,0.015],
        [0.375, 0.24, 0.3,  -0.01, -0.12,0.01],    // the crown, rounding over
        [0.403, 0.15, 0.2,  -0.04, -0.14,0.008],
        [0.42,  0.07, 0.1,  -0.07, -0.14,0],       // easing back to a soft point
        [0.426, 0.02, 0.03, -0.1,  -0.14,0],
      ];
      k.skin('robe', [
        ring(0.345,     0.7 + o,  0.44 + o*0.4, -0.03, 0.58, 0.09, 0.97),    // the hem, resting on the shoulders' slope
        ring(0.375,     0.71 + o, 0.44 + o*0.4, -0.03, 0.48, 0.075,0.9),
        ring(0.41,      0.69 + o, 0.42 + o*0.3, -0.032,0.4, 0.06, 0.89),    // rolling over the shoulders' curve
        ring(0.43,      0.65 + o*0.8, 0.4, -0.034, 0.39, 0.047,0.88),
        ring(0.45,      0.55 + o*0.5, 0.37, -0.035, 0.42, 0.045,0.88),
        ring(0.475,     0.4,      0.33, -0.03,  0.48, 0.04, 0.88),
        ring(0.5,       0.32,     0.31, -0.02,  0.56, 0.035,0.88),    // gathered round the neck in loose folds
        ...HOOD.map(([y, w, d, z, open, fold]) => ring(H + y, w, d, z, open, fold, 0.9)),
      ], { bones: [R.chest, R.head], at: [H], blend: 0.05, profile: hoodRing(0.3), dir: 1, open: true,
        warp: cowlDrape({ neck: 0.5, len: 0.155, zc: -0.03, back: 0.21, front: 0.15, side: 0.06, width: 0.34 }) });
      // the lining: a thin dark shell just inside the hood's inner wall, from the jaw up, so the inside reads as shadow
      // round the face (no ink line of its own: the hood's rim carries the edge)
      k.skin(k.mat('robe', { shade: 0.42 }), HOOD.slice(0, -2).map(([y, w, d, z, open, fold]) =>
        ({ t: H + y, w: w * 0.895, d: d * 0.895, z, p: hoodRing(open + 0.04, fold, 0.97) })),
        { bones: [R.chest, R.head], at: [H], blend: 0.05, profile: hoodRing(0.3), dir: 1, open: true, outline: false });
      // the brim's shadow over the face: heroes don't take cast shadows, so it is painted on as two thin see-through
      // films of darker skin round the front of the head, a deep one from the brow up and a lighter one down to the
      // cheekbones, a hard cel step so the eyes look out of the hood's shade
      const front = hoodRing(1.55, 0, 0.97).map(([x, z]) => [x, -z]);   // (the C turned round: open at the back)
      k.add(loft([{ y:0.15, w:0.234, d:0.272, z:0.002 }, { y:0.2, w:0.238, d:0.268 }, { y:0.25, w:0.228, d:0.262, z:-0.004 }, { y:0.31, w:0.192, d:0.222, z:-0.008 }, { y:0.35, w:0.09, d:0.11, z:-0.01 }], front),
        k.mat('skin', { shade: 0.3, o: 0.6 }), R.head, [0, 0, 0], [0, 0, 0], { outline: false });
      k.add(loft([{ y:0.11, w:0.226, d:0.27, z:0.004 }, { y:0.15, w:0.232, d:0.27, z:0.002 }], front),
        k.mat('skin', { shade: 0.4, o: 0.35 }), R.head, [0, 0, 0], [0, 0, 0], { outline: false });
    },
  },

  // the outer robe over everything (see outerRobe below), worn with the hood up or lying down on the back
  robe: {
    none(){},
    outer(R, k){ outerRobe(R, k, k.parts.head === 'hood'); },
  },

  hair: {
    // none: the bare scalp (Mace Windu)
    bald(){},
    // close-cropped: a thin cap over the crown, no ink line so it reads as stubble
    buzz(R, k){ cap(R, k, 0.004, { outline: false }); },
    // short and full, swept back from a high hairline
    short(R, k){ cap(R, k, 0.014); },
    // short sides with a knot tied on the crown
    topknot(R, k){
      cap(R, k, 0.008);
      if (k.parts.head === 'hood') return;   // under a raised hood the knot is let down: only the cropped sides show
      k.keep(() => {   // (on the new head, Blender's cap stands in for cap(): the knot still goes on, on its crown)
        const at = HEAD_AT(k), knot = k.group(R.head, at.knot, [-0.35, 0, 0]);
        hair(R, knot, 0.25);
        // the hair is wound round itself: seven strands, turning as they climb, tucked in at the top
        const wound = turn => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, r = 0.86 + 0.16 * Math.abs(Math.sin(a * 3.5 + turn)); return [Math.cos(a) * r, Math.sin(a) * r]; });
        k.add(loft([[-0.035, 0.066], [-0.018, 0.088], [0.004, 0.102], [0.024, 0.1], [0.042, 0.084], [0.055, 0.056], [0.061, 0.024]].map(([y, w], i) => ({ y, w, d: w, p: wound(i * 0.42) })), ngon(28)), 'hair', knot, [0, 0.03, -0.01]);
        // the tie: a cord wrapped twice, its ends hanging behind
        for (const y of [0.0, 0.0115]) k.add(loft([{ y:-0.006, w:0.07, d:0.07 }, { y:-0.002, w:0.079, d:0.079 }, { y:0.002, w:0.079, d:0.079 }, { y:0.006, w:0.07, d:0.07 }], ngon(12)), k.mat('leather'), knot, [0, y - 0.006, -0.01], [0, 0, 0], { outline: false });
        for (const s of [-1, 1]) k.add(loft([{ y:-0.05, w:0.007, d:0.005, x: 0.012 * s, z: -0.012 }, { y:0, w:0.006, d:0.005 }], ngon(6)), k.mat('leather'), knot, [0.008 * s, 0, -0.046], [0, 0, 0], { outline: false });
      });
    },
    // shoulder-length, falling behind the ears to the nape
    long(R, k){
      cap(R, k, 0.016);
      k.keep(() => {   // (the locks and the fall hang off Blender's cap on the new head, set out to its size)
        const at = HEAD_AT(k);
        const locks = () => { for (const sx of [-1, 1]) k.add(loft([{ y:0.02, w:0.03, d:0.07 }, { y:0.24, w:0.04, d:0.12 }], chamfer(0.4)), 'hair', R.head, [at.lockX*sx, at.lockY, at.lockZ]); };
        if (k.bodyHead) return;   // (on the new head Blender's long cap falls to the shoulders itself)
        if (k.parts.head === 'hood'){ locks(); return; }   // under a raised hood: the locks framing the face, the rest tucked in behind
        // the fall behind: hung from a pivot at the crown so it sways and lags the head (model/life.js hairSway)
        const fall = k.group(R.head, at.fall);
        hair(R, fall, 0.6);
        k.add(loft([
          { y:-0.1, w:0.2, d:0.07, z:-0.085 }, { y:0.02, w:0.235, d:0.1, z:-0.08 },
          { y:0.16, w:0.25, d:0.15, z:-0.06 }, { y:0.26, w:0.23, d:0.17, z:-0.05 },
        ], chamfer(0.45)), 'hair', fall, [0, -0.26, 0.05]);
        locks();
      });
    },
    // a Padawan's crop with the learner's braid hanging behind the right ear
    braid(R, k){
      cap(R, k, 0.004, { outline: false });
      if (k.parts.head === 'hood') return;   // (under a raised hood it is tucked away: it would come through the cloth lying on his head)
      k.keep(() => {
        // (a link to each stretch of the strand it hangs on: hair.js)
        const [x, y, z] = HEAD_AT(k).braid, at = i => [x + 0.0048 * i, y + 0.02 - 0.04 * i, z + 0.003 * i];
        const links = k.strands('braid', [Array.from({ length: 8 }, (_, i) => at(i))]);
        links.forEach((b, i) => i < 6 ? k.add(block(0.026, 0.045, 0.026, 0.45), 'hair', b, [0.0024, -0.02, 0.0015], [0.1 * (i % 2 ? 1 : -1), 0, 0.12])
          : k.add(shard(0.022, 0.04, 0.022), 'hair', b, [0, 0.004, 0], [Math.PI, 0, 0.12]));
      });
    },
  },

  beard: {
    none(){},
    // a few days' growth: a faint translucent shadow on the chin, lower jaw and upper lip, no ink line
    stubble(R, k){ const o = { outline: false, mat: k.mat('skin', { shade: 0.45, o: 0.34 }), noBurns: true, low: true }; stubbleFilm(R, k, o); moustache(R, k, 0.003, o); },
    // a pointed tuft on the chin under a moustache
    goatee(R, k){
      k.add(loft([{ y:-0.035, w:0.03, d:0.03, z:0.1 }, { y:0.0, w:0.06, d:0.05, z:0.098 }, { y:0.06, w:0.07, d:0.045, z:0.092 }], chamfer(0.4)), 'hair', R.head);
      moustache(R, k, 0.012);
    },
    // full and solid along the jaw, hugging it close, the moustache over it
    full(R, k){ const o = { outline: false, noBurns: true }; jaw(R, k, 0.002, o); moustache(R, k, 0.006, o); },
    // just the moustache, its ends turned down past the mouth
    moustache(R, k){ moustache(R, k, 0.014); },
  },

  arms: {
    // tunic sleeves flaring at the forearm, leather bracers, blocky hands
    sleeves(R, k){
      for (const A of [R.armL, R.armR]){
        const s = A.side;
        // (under the outer robe its own sleeve covers the shoulder, stretching from the armhole: the tunic's deltoid and
        // sleeve top would only poke out of it as the arm lifts)
        const robed = k.parts.robe === 'outer';
        if (!robed) k.add(loft([{ y:-0.1, w:0.15, d:0.146 }, { y:-0.02, w:0.156, d:0.15 }, { y:0.025, w:0.128, d:0.128 }, { y:0.05, w:0.065, d:0.075 }], SOFT), 'tunic', A.sh, [0.012*s, -0.01, 0], [0, 0, -0.38*s]);   // deltoid (rounding the shoulder off, not standing up over it)
        k.skin('tunic', [
          ...seg(0.34, [[robed ? 0.12 : -0.1,0.145,0.145],[0.06,0.155,0.152],[0.5,0.128,0.13],[1,0.102,0.106]]),
          ...seg(0.3, [[0.1,0.098,0.098],[0.45,0.114,0.114],[0.78,0.148,0.145]], 0.34),
        ], { bones: [A.sh, A.el], at: [0.34], blend: 0.05, profile: chamfer(0.4) });
        k.add(limb(0.3, [[0.6,0.085,0.085],[1,0.075,0.075]], chamfer(0.3)), 'leather', A.el);
        hand(A, k, 'skin');
      }
    },
  },
});

/* THE OUTER ROBE (Anakin's, Obi-Wan's): worn open over the tunic, from the shoulders to the shins, with wide sleeves.
   Three parts so each moves with what it covers, and a hood either way:
   - the body: one skinned surface over torso and chest, open down the front so the tunic, tabards and belt show,
     running up under the raised hood's cowl (head.hood), or with the hood down, into a rolled collar and the hood
     lying in folds over the upper back
   - the skirts: real cloth (cloth.js) pinned round the hips and open at the front, so it parts and swings round the
     legs on a stride and trails behind a run
   - the sleeves: skinned over shoulder and elbow, belled wide at the wrist, the hand coming out of the cuff */
function outerRobe(R, k, hooded){
  // (over the new body's Blender outfit, a size up so it sits over the tunic, not inside it. The robe's body and sleeves
  // are Blender's there (tools/blender/jedi_robe.py); only the skirts stay these)
  const P = k.armoured ? 1.15 : 1;
  const ring = (t, w, d, z, open, fold = 0.02, wall = 0.9) => ({ t, w: w * P, d: d * P, z, p: hoodRing(open, fold, wall) });
  const T = DIM.chestY;   // the chest joint, up the torso
  k.skin('robe', [
    ring(-0.11,      0.47, 0.38, -0.01, 0.78, 0.03, 0.96),   // over the hips, where the skirts take over
    ring(0.05,       0.46, 0.37, -0.01, 0.74, 0.03),
    ring(0.2,        0.46, 0.36, -0.01, 0.7),
    ring(T + 0.08,   0.52, 0.37, -0.01, 0.66),
    ring(T + 0.2,    0.56, 0.37, -0.015,0.6),
    ring(T + 0.3,    0.52, 0.34, -0.02, 0.52),
    ring(T + 0.38,   0.38, 0.29, -0.025,0.48, 0.01, 0.95),   // up under the cowl
  ], { bones: [R.torso, R.chest], at: [T], blend: 0.08, profile: hoodRing(0.7), dir: 1, open: true });
  // the skirts: one sheet wrapped from the front left edge round the back to the front right, flaring to the shins.
  // Over the Blender outfit they are sewn to the hem of the robe's body (tools/blender/jedi_robe.py): the top row lies just
  // inside that edge all the way round, whatever his build, and the body's folds (`pleat`, b the angle from the spine) run on
  const hem = k.bodyHead && k.edgeOf('robe'), top = hem ? hem.join - DIM.hipY - R.skirt.position.y : 0.04;
  const open = hem ? hem.open + 0.02 : 0.62, len = hem ? 0.96 : 0.86;
  const pleat = u => { const b = u * (Math.PI - open); return Math.cos(8 * b + 0.9 * Math.sin(2 * b)); };
  // (heavy wool: a short leash and a firm pull back to its drape, so a sprint swings the hem behind instead of
  // flinging it up over the knees)
  const skirts = k.cloth('robe', R.skirt, { W: hem ? 37 : 12, H: hem ? 10 : 9, paint: hem ? u => 0.92 * (1 + 0.24 * pleat(u)) : null, thick: 0.018, slack: 0.26, pull: 0.02, wrap: 4, seam: !!hem,
    capsules: k.bodyCapsules([[R.skirt, robeLow(R, k), hem ? 0.18 : 0.21], ...(hem ? [clipped(R, k)] : [])]).map(([a, b, r], i) => [a, b, hem && i < 4 ? r + (i % 2 ? 0.06 : 0.035) : r]),   // (the legs stout enough to keep the tunic's skirt and the tabards inside the wool)
    rest: hem ? (u, v) => {
      const a = Math.PI - u * (Math.PI - open), r = hem.out(a) - 0.0125 + 0.09 * v + 0.05 * v * v + 0.026 * v * pleat(u);
      return [Math.sin(a) * r, v ? top + (-len * (0.94 + 0.06 * Math.abs(Math.cos(a))) - top) * v : top, Math.cos(a) * r];
    } : (u, v) => {
      const a = Math.PI/2 + open + (u + 1) / 2 * (Math.PI*2 - open*2), rx = 0.225 + 0.15 * v, rz = 0.18 + 0.12 * v;
      return [Math.cos(a) * rx, 0.04 - v * len * (0.94 + 0.06 * Math.abs(Math.sin(a))), Math.sin(a) * rz - 0.01];
    } });
  hemTrim(k, skirts, 'robe', { long: true });
  // the sleeves: roomy from the shoulder, belled wide at the wrist. Each hangs from an ARMHOLE: a fixed joint on the
  // chest where the shoulder rests, carrying the sleeve's top, so as the arm lifts overhead the cloth there stretches
  // from the body to the arm (as a real sleeve does) instead of the whole top swinging up through the robe and cowl
  for (const A of [R.armL, R.armR]){
    const hole = k.group(R.chest, A.sh.position.toArray(), [A.sh.rotation.x, A.sh.rotation.y, A.sh.rotation.z]);
    // (under a raised hood the sleeve top starts lower, tucked under the cowl instead of standing out past it)
    k.skin('robe', [
      ...seg(DIM.upper, [[hooded ? -0.2 : -0.32,0.24,0.22],[-0.1,0.22,0.215],[0.3,0.2,0.2],[0.75,0.185,0.185],[1,0.18,0.18]].map(([t, w, d]) => [t, w * P, d * P])),
      ...seg(DIM.fore, [[0.15,0.18,0.18],[0.5,0.2,0.2],[0.8,0.25,0.25],[0.97,0.29,0.29]].map(([t, w, d]) => [t, w * P, d * P]), DIM.upper),
    ], { bones: [hole, A.sh, A.el], at: [0.02, DIM.upper], blend: 0.07, profile: hoodRing(0, 0.025, 0.9), open: true });
  }
  if (hooded || k.bodyHead) return;   // (Blender's hood lies down too: tools/blender/jedi_robe.py)
  k.keep(() => {
    // hood down: a rolled collar round the neck that widens into a yoke over the shoulders (rounding off the sleeve
    // tops), falling lower at the back where the hood lies
    const cr = (t, w, d, z, open, fold, wall) => ({ y: t, w: w * P, d: d * P, z, p: hoodRing(open, fold, wall) });
    if (!k.armoured) k.add(warpGeo(loft([
      cr(0.35, 0.66, 0.44, -0.03, 0.42, 0.04, 0.97),   // a yoke that rounds over the shoulders, not a square edge
      cr(0.39, 0.62, 0.41, -0.03, 0.42, 0.04, 0.9),
      cr(0.43, 0.54, 0.37, -0.035,0.45, 0.035,0.88),
      cr(0.465,0.38, 0.32, -0.04, 0.5,  0.02, 0.85),
      cr(0.5,  0.28, 0.27, -0.045,0.58, 0.01, 0.82),
    ], hoodRing(0.5), { capTop: false, capBottom: false }), cowlDrape({ neck: 0.5, len: 0.15, zc: -0.03, back: 0.1, front: 0.03, side: 0.07, width: 0.33 })), 'robe', R.chest);   // (over the Blender robe its own shoulders and neck do this)
    // the hood itself, emptied and lying flat in folds between the shoulder blades, its point hanging lowest
    k.add(loft([
      { y: 0.08, w: 0.05, d: 0.03, z: -0.235 },
      { y: 0.14, w: 0.18, d: 0.07, z: -0.24 },
      { y: 0.26, w: 0.3,  d: 0.12, z: -0.24 },
      { y: 0.37, w: 0.35, d: 0.15, z: -0.22 },
      { y: 0.45, w: 0.32, d: 0.14, z: -0.18 },
      { y: 0.49, w: 0.26, d: 0.1,  z: -0.14 },
    ], hoodRing(0, 0.05, 0.6)), 'robe', R.chest);
  });
}

/* the tunic below the belt: one sheet wrapped all round from a slit at the front, falling in uneven pipe folds that open
   toward the hem */
const pipe = a => Math.cos(a * 6 + 1.1 * Math.sin(a * 2));   // its folds round him: 1 a crest, -1 a valley
const HIP_IN = 0.05;
function tunicSkirt(R, k, len, full = 1, flap = 0){
  // (it opens in front, one edge lapped over the other: a stepping leg parts it instead of coming through the cloth. flap: only
  // the front of that side)
  const round = u => flap ? flap * 0.42 + u * 0.46 : Math.PI + u * Math.PI * 1.02, lap = u => flap ? (flap < 0 ? 0.008 : 0) : 0.012 * u;
  return k.cloth('tunic', R.skirt, { W: flap ? 9 : 31, H: 6, passes: 2, part: 4, paint: (u, v) => 0.9 + pipe(round(u)) * (0.12 + 0.24 * v) - 0.12 * (1 - v), thick: 0.016, slack: 0.58, pull: 0.012,
    capsules: k.bodyCapsules().map(([a, b, r], i) => i === 0 || i === 2 ? [k.group(a, [i ? -HIP_IN : HIP_IN, 0, 0]), b, r + 0.02, r + 0.03, true] : [a, b, r]),   // (the thighs as thick as his trousers, from a little inside the hip joint, or the skirt stands out under the belt like a shelf, and slack enough to ride over a raised knee: they came through it)
    rest: (u, v) => {
      const a = round(u), fold = lap(u) + pipe(a) * 0.036 * full * Math.min(1, v * 1.6);
      const rx = 0.172 + 0.085 * full * v + fold, rz = 0.142 + 0.085 * full * v + fold;
      return [Math.sin(a) * rx, 0.01 - v * len * (1 + 0.03 * Math.cos(a * 4)), Math.cos(a) * rz + 0.008];
    } });
}
// the ROBE TRIM his rank brought (data/rank-looks.js), woven round the hem of a piece in the METALWORK colour (trim.js)
const TAIL_TRIM = { scale: 0.8, sides: false };
const hemTrim = (k, C, key, o) => wearTrim(k, C, 'robetrim', key, 'trim', o);
// its paint: darker under the belt, the turned edges and hem catching the light
const hem = (u, v) => (0.72 + 0.28 * Math.min(1, v * 3)) * (Math.abs(u) > 0.9 || v > 0.95 ? 1.28 : 0.95);
// a tabard's tail: x across from the middle, face 1 in front or -1 behind, w its half-width at the belt, len down from it
function tail(x, face, w, len){
  return (u, v) => [x * (1 + 0.28 * v) + u * w * (1 + 0.2 * v), 0.02 - v * len, face * (0.172 + 0.1 * v - 0.25 * Math.abs(x) * (1 - v)) + 0.008];
}

/* the traveller's scarf's two ends: they leave from under Blender's knot, behind his left shoulder, and fall down his back
   over whatever lies there (the robe's lowered hood stands well out), the short one over the long. Loose and light, so they
   stream behind him at a run */
function scarfEnds(R, k){
  if (!k.ownBody) return;
  const robed = k.parts.robe === 'outer', hood = robed && k.parts.head !== 'hood', { wide, deep } = k.bodyFit;
  const back = (x, y, z) => k.group(R.chest, [x, y, z * deep]), capsules = [...k.bodyCapsules(),
    [back(-0.12, 0.3, -0.03), back(0.12, 0.3, -0.03), 0.145], [back(0, 0.3, -0.03), back(0, -0.1, -0.02), robed ? 0.175 : 0.155],
    ...(hood ? [[back(-0.06, 0.34, -0.15), back(0.06, 0.34, -0.15), 0.075], [back(0, 0.3, -0.15), back(0, 0.16, -0.14), 0.075]] : [])];
  const end = (x, len, w, lean, off, turn, over) => {
    const knot = k.group(R.chest, [(-0.074 + x) * wide, 0.402, -0.156 * deep]);
    const fold = (u, v) => Math.cos(u * 4.2 + turn + v * 1.1);   // gathered at the knot, it opens out in long soft folds
    const C = k.cloth('tabard', knot, { W: 8, H: 12, thick: 0.010, slack: 0.62, loose: 1.4, pull: 0.002, capsules, over, axis: R.chest,
      paint: (u, v) => (0.7 + 0.3 * Math.min(1, v * 6)) * (0.92 + 0.26 * fold(u, v)) * (v > 0.97 ? 1.2 : 1),
      rest: (u, v) => {
        const open = Math.min(1, v * 3.2), wv = 0.022 + (w - 0.022) * open * (2 - open);
        const out = off + (hood ? 0.05 : 0.012) * Math.sin(Math.min(1, v * 3.4) * Math.PI / 2);
        return [u * wv + lean * v, -len * v * (1 - 0.03 * u), -out - 0.017 * (1 + fold(u, v)) * (0.35 + 0.65 * open)];
      } });
    return wearTrim(k, C, 'neck', 'tabard', 'trim', { sides: false });
  };
  end(0.024, 0.44, 0.058, 0.035, 0.022, 2.4, end(-0.012, 0.68, 0.070, -0.03, 0, 0.6));
}

/* a robe panel's rest shape in the skirt's frame (u across, v down): hangs from the belt where `flap` sits, widening
   to a pointed hem, tilted out by `tilt`, `z` in front of the flap. The cloth hangs from the skirt itself; the flap
   joint only says where (its springs would otherwise drag the cloth's rest shape around) */
function panel(flap, w, len, tilt, z = 0.02, flare = 0.25){
  const c = Math.cos(-tilt), s = Math.sin(-tilt);
  flap.updateMatrix();
  const M = flap.matrix.clone(), p = new THREE.Vector3();
  return (u, v) => {
    const x = u * w * (1 + flare * v);
    const y = 0.03 - v * len * (0.88 + 0.12 * (1 - Math.abs(u)));
    return p.set(x, y * c - z * s, y * s + z * c).applyMatrix4(M).toArray();
  };
}

// where a hilt clipped to his belt hangs (player/holster.js STOW), so the robe lies over it instead of the emitter coming through
function clipped(R, k){ const B = R.sockets.belt; return [k.group(B, [0, -0.08, 0]), k.group(B, [-0.09, -0.5, 0.09]), 0.075]; }
// the bottom of the robe's under-tube, for the panels to drape over
function robeLow(R, k){ return R.skirt.userData.low || (R.skirt.userData.low = k.group(R.skirt, [0, -0.36, 0])); }

/* the face Blender modelled (tools/blender/jedi_head.py) moves on joints of its own: the jaw, a brow and an upper lid
   each side, standing where Blender put them. model/life.js turns them (blink, express) */
export const MOUTH = new THREE.MeshBasicMaterial({ color: 0x1a0807 });   // the dark of a mouth: nothing lights it
const TEETH = new THREE.MeshBasicMaterial({ color: 0xa89c8c }), TEETH_LOW = new THREE.MeshBasicMaterial({ color: 0x6f6258 });   // (unlit too: they only ever sit in the lips' shade)
const TONGUE = new THREE.MeshBasicMaterial({ color: 0x5e211f });
function faceJoints(R, k){
  const J = {}, U = R.head.userData, by = 1 / k.headBy;   // (Blender's head keeps its size whatever the head knob says, so its joints do too)
  const s = headScale('jedi'), up = headLift('jedi');
  const at = (x, y, z) => { if (!k.bodyFit.child) return [x * by, y * by, z * by]; const v = childHead({ x: x * s, y: y * s + up, z: z * s }); return [v.x / s * by, (v.y - up) / s * by, v.z / s * by]; };   // (a child's face has them where childHead put it)
  U.lids = []; U.brows = [];
  J.jaw = U.jaw = k.group(R.head, at(0, 0.06, 0.03));
  for (const [s, x] of [['R', 1], ['L', -1]]){
    const lid = J['lid' + s] = k.group(R.head, at(0.0405 * x, 0.0975, 0.1115)), brow = J['brow' + s] = k.group(R.head, at(0.043 * x, 0.128, 0.142));
    lid.userData.roll = k.bodyFit.child ? [-0.32, 0.2] : [-0.21, 0.26]; U.lids.push(lid);   // open at rest (the lash line halfway from the top of the iris to the pupil; a child's eyes a little rounder), shut. They open once the skin is on them (index.js)
    brow.userData.rest = { y: brow.position.y, z: k.bodyFit.child ? -0.13 * x : 0, side: x }; U.brows.push(brow);   // (...and his brows aren't set in a frown)
  }
  // ...and the lips, cheeks, lower lids and eyes (model/face.js)
  U.muscles = {};
  for (const [n, [on, q]] of Object.entries(MUSCLES)){
    const p = at(...q), g = J[n] = U.muscles[n] = k.group(on === 'jaw' ? J.jaw : R.head, on === 'jaw' ? [p[0] - J.jaw.position.x, p[1] - J.jaw.position.y, p[2] - J.jaw.position.z] : p);
    g.userData.rest = g.position.clone();
  }
  U.faceJoints = J;
  /* his teeth and tongue, a little behind his lips and curved as they are. The dark behind those is Blender's (`maw` in
     tools/blender/jedi_head.py): it hangs from the lips themselves. The upper teeth stay with the skull, the rest goes down with the jaw */
  const inside = (parent, from, mat, w, y0, y1, z0, back, foot = 1) => {   // (foot: how wide its lower edge is, of that)
    const P = [], ix = [], N = 6;
    for (const y of [y0, (y0 + y1) / 2, y1]) for (let i = 0; i <= N; i++){ const x = (i / N * 2 - 1) * w * (y === y1 ? foot : 1), q = at(x, y, z0 - Math.abs(x) * back); P.push(q[0] - from.x, q[1] - from.y, q[2] - from.z); }
    for (let r = 0; r < 2; r++) for (let i = 0; i < N; i++){ const a = r * (N + 1) + i, b = a + N + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals();
    k.add(g, mat, parent, [0, 0, 0], [0, 0, 0], { outline: false, shadow: false });
  };
  U.teeth = k.group(R.head);   // (up behind the lip until the mouth is open: model/life.js)
  inside(U.teeth, { x: 0, y: 0, z: 0 }, TEETH, 0.0185, 0.012, 0.0004, 0.1505, 0.55);
  inside(J.jaw, J.jaw.position, TEETH_LOW, 0.0165, -0.002, -0.0085, 0.1475, 0.55, 0.9);   // the lower teeth, and the tongue behind them, go down with the jaw
  inside(J.jaw, J.jaw.position, TONGUE, 0.0155, -0.005, -0.018, 0.1435, 0.6, 0.8);
}

/* the face: a chiselled skull, then eyes that look back (white, a dark iris, an upper lid that blinks: model/life.js),
   brows set in a frown, a nose with a bridge and wings, lips, cheekbones and a chin. All of it sits just proud of the
   skull and draws no ink line of its own, so it reads as features rather than parts stuck on */
function face(R, k){
  if (k.bodyHead) return faceJoints(R, k);
  // (on the new body, with his Blender outfit, the body's own modelled head is drawn: this code head's pieces are left
  // out, though its lids, brows and jaw stay as empty pivots for model/life.js)
  const add = k.bodyHead ? () => null : k.add;
  add(loft([{ y:-0.1, w:0.12, d:0.12 }, { y:0.06, w:0.105, d:0.105 }], ngon(10, Math.PI/10)), 'skin', R.head);   // neck
  add(loft([
    { y:0.02, w:0.114, d:0.118, z:0.035 },
    { y:0.06, w:0.172, d:0.178, z:0.015 },
    { y:0.12, w:0.205, d:0.218 },
    { y:0.19, w:0.215,d:0.235 },
    { y:0.25, w:0.205,d:0.23, z:-0.005 },
    { y:0.3,  w:0.165,d:0.19, z:-0.01 },
    { y:0.33, w:0.07, d:0.09, z:-0.01 },
  ], SOFT_HEAD), 'skin', R.head);
  const flat = { outline: false }, dark = k.mat('skin', { shade: 0.62 }), deep = k.mat('skin', { shade: 0.42 }), socket = k.mat('skin', { shade: 0.8 });
  add(block(0.17, 0.03, 0.04, 0.45), k.mat('skin', { shade: 0.8 }), R.head, [0, 0.192, 0.1], [0.25, 0, 0], flat);   // brow ridge
  // the nose: a bridge down from the brow, the tip, and a wing either side
  add(loft([{ y:-0.035, w:0.044, d:0.05, z:0.014 }, { y:-0.02, w:0.038, d:0.046, z:0.012 }, { y:0.02, w:0.024, d:0.028, z:0.004 }, { y:0.05, w:0.02, d:0.016 }], ngon(3, Math.PI/2)),
    'skin', R.head, [0, 0.15, 0.106], [-0.08, 0, 0], flat);
  const lids = [], brows = [];
  for (const sx of [-1, 1]){
    add(block(0.03, 0.055, 0.045, 0.4), 'skin', R.head, [0.105*sx, 0.15, -0.005]);   // ears
    add(block(0.016, 0.016, 0.02, 0.4), dark, R.head, [0.017*sx, 0.118, 0.115], [0, 0, 0], flat);   // nostril wing
    // the eye: a socket in shadow, the white, the iris, and the lid (scaled down open, to full when it blinks)
    add(plate([[-0.03,0.003],[-0.011,0.013],[0.018,0.012],[0.032,0.002],[0.014,-0.01],[-0.014,-0.01]], 0.008, 0.002), socket, R.head, [0.046*sx, 0.168, 0.108], [0, 0.22*sx, 0], flat);
    add(plate([[-0.021,0],[-0.007,0.007],[0.01,0.006],[0.021,0],[0.007,-0.006],[-0.009,-0.006]], 0.006, 0.0015), k.mat('skin', { c: 0xb9ae9e }), R.head, [0.046*sx, 0.168, 0.113], [0, 0.22*sx, 0], flat);
    add(block(0.013, 0.013, 0.006, 0.35), 'eyes', R.head, [0.043*sx, 0.167, 0.117], [0, 0.22*sx, 0], flat);
    const lid = k.group(R.head, [0.046*sx, 0.178, 0.115], [0, 0.22*sx, 0]);
    add(plate([[-0.028,0.002],[0.028,0.002],[0.026,-0.02],[0,-0.024],[-0.026,-0.02]], 0.008, 0.002), dark, lid, [0, 0, 0], [0, 0, 0], flat);
    lid.scale.y = 0.3; lids.push(lid);
    // brows: hair, low at the inner end (a Jedi's level frown). Each on its own pivot so it can knit, lift and frown
    // (model/life.js express)
    const brow = k.group(R.head, [0.048*sx, 0.194, 0.114], [0, 0.22*sx, 0.14*sx]);
    add(block(0.046, 0.009, 0.012, 0.4), 'hair', brow, [0, 0, 0], [0, 0, 0], flat);
    brow.userData.rest = { y: brow.position.y, z: brow.rotation.z, side: sx }; brows.push(brow);
    add(block(0.04, 0.022, 0.03, 0.45), 'skin', R.head, [0.068*sx, 0.128, 0.088], [0, 0.55*sx, 0], flat);   // cheekbone
  }
  R.head.userData.lids = lids; R.head.userData.brows = brows;
  // the mouth: a dark line between an upper lip and a fuller lower one, over a squared chin. The lower lip and chin hang
  // from a JAW hinge under the ears, so the mouth opens to talk, shout on a heavy blow or grit through a hit
  add(block(0.056, 0.012, 0.012, 0.4), dark, R.head, [0, 0.094, 0.108], [0, 0, 0], flat);
  const jaw = k.group(R.head, [0, 0.11, 0.02]);
  add(block(0.05, 0.03, 0.02, 0.3), deep, jaw, [0, -0.02, 0.083], [0, 0, 0], flat);   // the dark inside, seen as it opens
  add(block(0.054, 0.006, 0.01, 0.2), deep, jaw, [0, -0.023, 0.091], [0, 0, 0], flat);
  add(block(0.046, 0.014, 0.014, 0.45), k.mat('skin', { shade: 0.85 }), jaw, [0, -0.032, 0.085], [0, 0, 0], flat);
  add(block(0.07, 0.036, 0.04, 0.45), 'skin', jaw, [0, -0.064, 0.065], [-0.2, 0, 0], flat);
  R.head.userData.jaw = jaw;
}

// a lock of hair that swings: recorded on the head for model/life.js (give: how loose it hangs)
function hair(R, g, give){ g.userData.rest = g.rotation.clone(); g.userData.give = give; (R.head.userData.hairs || (R.head.userData.hairs = [])).push(g); }

/* hair over the crown and back of the skull, `lift` proud of it. The low rings sit back on the head so the hairline
   rises at the forehead and the face stays clear; the ears and brow stay bare */
function cap(R, k, lift, o){
  const L = lift * 2;
  k.add(loft([
    { y:0.15, w:0.2 + L, d:0.17 + L, z:-0.045 },
    { y:0.21, w:0.218 + L, d:0.214 + L, z:-0.022 },
    { y:0.26, w:0.208 + L, d:0.232 + L, z:-0.005 },
    { y:0.3,  w:0.17 + L, d:0.194 + L, z:-0.01 },
    { y:0.33 + lift, w:0.08, d:0.1, z:-0.01 },
  ], SOFT_HEAD), 'hair', R.head, [0, 0, 0], [0, 0, 0], o);
}

/* a beard along the jaw, `lift` proud of the skin: from the sideburns down round the chin, open over the mouth's
   line (drawn again on top, so the face keeps its expression) */
function jaw(R, k, lift, o){
  const L = lift * 2;
  k.add(loft([
    { y:-0.03 - lift, w:0.06 + L, d:0.05 + L, z:0.085 },
    { y:0.02, w:0.134 + L, d:0.148 + L, z:0.045 },
    { y:0.07, w:0.182 + L, d:0.198 + L, z:0.018 },
    ...(o?.low ? [] : [{ y:0.1,  w:0.2 + L, d:0.215 + L, z:0.004 }]),   // low: stop below the cheeks
  ], JAW, { capTop: false, capBottom: false }), o?.mat || 'hair', R.head, [0, 0, 0], [0, 0, 0], o);
  if (!o?.noBurns) for (const sx of [-1, 1]) k.add(block(0.016 + lift, 0.07, 0.05, 0.4), 'hair', R.head, [0.098*sx, 0.13, 0.01], [0, 0, 0], { outline: false });   // sideburns
  if (lift > 0.01) k.add(block(0.05, 0.006, 0.01, 0.2), k.mat('skin', { shade: 0.42 }), R.head, [0, 0.087, 0.114 + lift], [0, 0, 0], { outline: false });
}
// stubble: rings just proud of the face's own jaw and chin (see face()), from under the chin up to the lip line
function stubbleFilm(R, k, o){
  const t = 0.004;
  k.add(loft([
    { y:0.008, w:0.085 + t, d:0.09 + t, z:0.07 },
    { y:0.02,  w:0.114 + t, d:0.118 + t, z:0.045 },
    { y:0.06,  w:0.172 + t, d:0.178 + t, z:0.019 },
  ], STUB, { capTop: false, capBottom: false }), o.mat, R.head, [0, 0, 0], [0, 0, 0], o);
}
function moustache(R, k, t, o = { outline: false }){
  k.add(plate([[-0.04,0.008],[0,0.012],[0.04,0.008],[0.046,-0.018],[0.034,-0.02],[0.026,-0.002],[-0.026,-0.002],[-0.034,-0.02],[-0.046,-0.018]], t, 0.002),
    o.mat || 'hair', R.head, [0, 0.1, 0.11], [-0.1, 0, 0], o);
}

/* a hand on the wrist joint (shared with the Mando, who wears gloves): a palm, the four fingers as one skinned strip
   that curls at the knuckle and both finger joints, and a two-jointed thumb. The palm faces in toward the body (−x
   for the right hand), the thumb rides the front edge. The joints rest open; model/life.js closes them each frame
   (curl 1 is a fist round the hilt, 0 a flat open palm), and the rig records them on the wrist for it */
const FINGERS = (() => {   // the strip's section: four knuckle ridges across the back of the hand and the palm side
  const pts = [], N = 4;
  for (let i = 0; i <= N * 2; i++){ const z = 1 - i / N; pts.push([1 - (i % 2 ? 0.5 : 0), z]); }
  for (let i = 0; i <= N * 2; i++){ const z = -1 + i / N; pts.push([-1 + (i % 2 ? 0.35 : 0), z]); }
  pts.unshift(pts.pop());   // start on the flat front edge, so the loft reads the winding off a face that isn't a ridge
  return pts;
})();
export function hand(A, k, mat){
  if (k.bodyHands){ k.bodyHands(); return; }   // the new body (model/body.js) brings its own
  const s = A.side, w = k.group(A.wr);
  w.scale.setScalar(1.15);
  k.add(loft([{ y:-0.098, w:0.05, d:0.078 }, { y:-0.07, w:0.056, d:0.086, x:-0.002*s }, { y:-0.02, w:0.054, d:0.08 }, { y:0.012, w:0.048, d:0.064 }], chamfer(0.35)), mat, w);
  const kn = k.group(w, [-0.003*s, -0.094, 0]), mid = k.group(kn, [0, -0.042, 0]), tip = k.group(mid, [0, -0.032, 0]);
  k.skin(mat, seg(0.102, [[0,0.032,0.076],[0.35,0.024,0.072],[0.72,0.02,0.066],[1,0.014,0.056]]),
    { bones: [kn, mid, tip], at: [0.042, 0.074], blend: 0.008, profile: s > 0 ? FINGERS : FINGERS.map(([x, z]) => [-x, z]) });
  // the thumb: off the heel of the palm at the front, angled out and down
  const tb = k.group(w, [-0.012*s, -0.03, 0.036], [0.35, 0, 0.3*s]), tt = k.group(tb, [0, -0.034, 0]);
  k.skin(mat, seg(0.062, [[0,0.03,0.032],[0.5,0.026,0.028],[1,0.019,0.02]]), { bones: [tb, tt], at: [0.034], blend: 0.008, profile: chamfer(0.4) });
  const h = { kn, mid, tip, tb, tt, side: s, curl: -1 };
  (A.wr.userData.hands || (A.wr.userData.hands = [])).push(h);
  curlHand(h, s > 0 ? 1 : 0.4);
}

/* close one hand to `c` (0 open → 1 fist): the fingers fold in toward the palm, the thumb comes across them */
export function curlHand(h, c){
  if (Math.abs(c - h.curl) < 1e-3) return;
  h.curl = c;
  if (h.body) return curlBodyHand(h, c);
  const s = -h.side;
  h.kn.rotation.z = s * (0.12 + 1.2 * c); h.mid.rotation.z = s * (0.15 + 1.25 * c); h.tip.rotation.z = s * (0.1 + 0.65 * c);
  h.tb.rotation.z = h.side * 0.3 * (1 - c) + s * 0.55 * c; h.tt.rotation.z = s * 0.8 * c;
}

/* the new body's hand (model/body.js bodyHands). Each finger's three joints fold about their hinges and its knuckle also
   turns in the plane of the palm (`draw`: the fingers drawn together, + toward the thumb); the thumb's root turns
   as a whole (`thumb`, a rotation vector in the right wrist's frame, mirrored for the left), then its two joints fold.
   A hand goes from OPEN (c 0, a palm thrown at a foe: fingers spread) through REST (REST_AT: hanging loose, each finger
   a little more curled than the last) to closed (c 1) on what h.hold names: a `hilt`, a gun's `grip`, or itself (`fist`).
   h.trigger (0..1) holds the index finger straighter, along a trigger guard.
   The hilt's angles were solved off the mesh: each bone tangent to a grip of
   the hilt's girth at SABER_FIST, and the gun's the same at FIST (weapons.js) */
const REST_AT = 0.35;
const OPEN = { fold: [[0, 0, 0], [0.02, 0.06, 0.05], [0.02, 0.06, 0.05], [0.03, 0.08, 0.05], [0.04, 0.1, 0.06]], draw: [0, 0, 0, 0, 0], thumb: [0, 0, 0] };
const LOOSE = { fold: [[0, 0.16, 0.22], [0.08, 0.32, 0.2], [0.16, 0.42, 0.26], [0.22, 0.48, 0.3], [0.26, 0.46, 0.3]], draw: [0, -0.06, 0, 0.13, 0.26], thumb: [0.1, 0.25, 0.4] };
const CLOSED = {
  fist: { fold: [[0, 0.73, 1.12], [1.3, 1.6, 0.8], [1.38, 1.6, 0.85], [1.42, 1.62, 0.85], [1.42, 1.6, 0.8]], draw: [0, -0.05, 0, 0.09, 0.16], thumb: [-0.82, -0.77, 0.58] },
  hilt: { fold: [[0, 0.32, 0.32], [0.51, 0.15, 0.95], [0.86, 0.22, 1.1], [1, 0.04, 0.89], [0.84, 0, 0.32]], draw: [0, -0.06, 0, 0.12, 0.22], thumb: [-0.9, -0.96, 0.14] },
  grip: { fold: [[0, 0.28, 0.75], [0.65, 0.47, 0.74], [0.94, 0.06, 1.08], [0.96, 0.08, 0.55], [1.15, 0.5, 0.15]], draw: [0, -0.03, 0, 0.08, 0.14], thumb: [-1.14, -0.9, 0.34] },
};
const _hq = new THREE.Quaternion(), _hv = new THREE.Vector3();
export function curlBodyHand(h, c){
  const A = c < REST_AT ? OPEN : LOOSE, B = c < REST_AT ? LOOSE : CLOSED[h.hold] || CLOSED.fist, k = c < REST_AT ? c / REST_AT : (c - REST_AT) / (1 - REST_AT);
  const mix = (a, b) => a + (b - a) * k, m = h.side;   // (side: 1 the right hand, -1 the left)
  for (let f = 0; f < 5; f++){
    const ch = h.fingers[f], straight = f === 1 ? 1 - 0.55 * h.trigger * k * (c < REST_AT ? 0 : 1) : 1;
    for (let j = 0; j < 3; j++) ch[j].g.quaternion.setFromAxisAngle(ch[j].axis, mix(A.fold[f][j], B.fold[f][j]) * straight);
    if (f) ch[0].g.quaternion.premultiply(_hq.setFromAxisAngle(h.palm, mix(A.draw[f], B.draw[f]) * m));
  }
  _hv.set(mix(A.thumb[0], B.thumb[0]), mix(A.thumb[1], B.thumb[1]) * m, mix(A.thumb[2], B.thumb[2]) * m);
  const a = _hv.length();
  if (a > 1e-5) h.fingers[0][0].g.quaternion.premultiply(_hq.setFromAxisAngle(_hv.divideScalar(a), a));
}

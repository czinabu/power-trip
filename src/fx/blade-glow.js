// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* LIGHTSABER BLADE LOOK — shared by every blade in the game (the hero's saber, the staff's far blade, Jar'Kai's off
   saber, the thrown sabers, a foe's, an ally's, the boss's, a co-op partner's).

   A blade is two meshes: a CORE (a solid near-white rod, BLADE.core × the old radius) and a GLOW sleeve around it in
   the blade's colour. The sleeve used to be a flat-shaded see-through tube, so it read as a pale cylinder with hard
   edges. Now it is drawn with BladeGlowMaterial: still an additive MeshBasicMaterial (so every `.color.setHex(...)` and
   `.opacity` the game already does keeps working), but its alpha falls off from the middle of the beam to nothing at
   its silhouette, in two parts: a bright tight fringe hugging the core (the saturated edge in the films) and a broad soft
   halo (the haze the bloom then spreads). One draw per blade, as before: the falloff is a couple of lines in the shader.
   The sleeve is wider than it was (BLADE.glow × the old radius) because the outer part of it now fades to nothing.

   THE STRANGE CRYSTALS (data/saber-parts.js `burns`): a blade in one of their colours burns its own way. 'cracked' spits
   and gutters, 'night' has a black core in a bright edge, 'aurora' drifts from colour to colour along its length. The
   colour is the whole message: whatever sets a blade's colour (a stance, the bench, a co-op partner's pose) needs to say
   nothing more, and a thrown blade follows its owner's. */
import * as THREE from 'three';
import { CRYSTALS } from '../data/saber-parts.js';

export const BLADE = {
  core: 1.45,    // × each blade's old core radius: a thicker white beam
  glow: 1.65,    // × each blade's old glow radius: the sleeve the falloff below fades out over
  opacity: 1.8,  // × each blade's old glow opacity (the falloff takes most of it away towards the edge)
  fringe: 0.8,   // how much of the glow is the tight bright edge round the core (the rest is the soft halo)
  tight: 2.0,    // how tightly that edge hugs the core (a power on the beam's facing)
  soft: 1.8,     // how soft the outer halo is
  sat: 2.0,      // how much purer the glow's hue is than the blade colour (1 = as is)
  gain: 1.1,     // how hot the glow burns (kept near 1: brighter, the tone map bleaches the colour out)
  coreLevel: 0.75, // the core's own grey: the glow adds its colour on top, so the beam burns white tinted by its colour
                 // (as in the films) and the bloom off it comes out coloured, not a white haze
  segs: 12,      // round segments on the glow sleeve (it is smooth-shaded now, so a few more than the old 8)
};

export const BLADE_CORE = new THREE.Color(BLADE.coreLevel, BLADE.coreLevel, BLADE.coreLevel).getHex();

// the falloff's live uniforms, shared by every blade's glow (one set: one program, retunable from the console)
export const BLADE_U = {
  uFringe: { value: BLADE.fringe }, uTight: { value: BLADE.tight }, uSoft: { value: BLADE.soft },
  uSat: { value: BLADE.sat }, uGain: { value: BLADE.gain }, uBladeT: { value: 0 },
};
// which strange way a blade of this colour burns (0: like any other)
const WAYS = { cracked: 1, night: 2, aurora: 3 };
const BURNS = new Map(CRYSTALS.filter(c => c.burns).map(c => [c.col, WAYS[c.burns]]));
export const burnsOf = (hex) => BURNS.get(hex) || 0;
// the cracked crystal's stutter, for the core and the glow alike: y along the blade, t the clock
const STUTTER = `float stutter(float y, float t){
  float a = sin(y * 31.0 - t * 38.0) * sin(y * 12.3 + t * 21.0), b = sin(y * 5.1 + t * 53.0) * sin(t * 17.3);
  return a * 0.65 + b * 0.35;
}
`;

export class BladeGlowMaterial extends THREE.MeshBasicMaterial {
  constructor(params = {}){
    super({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, ...params });
    this.isBladeGlow = true;
    this.strange = { value: 0 };   // (its core reads this too: bladeCoreMat)
  }
  copy(src){ super.copy(src); this.strange = src.strange; return this; }   // (a copy, as a fading body makes of all it wears, world/charfade.js, burns the same way)
  onBeforeRender(){
    this.strange.value = burnsOf(this.color.getHex());
    if (this.strange.value) BLADE_U.uBladeT.value = performance.now() / 1000 % 3600;
  }
  onBeforeCompile(sh){
    Object.assign(sh.uniforms, BLADE_U);   // shared: retuning BLADE_U at run time retunes every blade at once
    sh.uniforms.uStrange = this.strange;
    sh.vertexShader = 'varying vec3 vBladeN;\nvarying vec3 vBladeV;\nvarying vec3 vBladeA;\nvarying float vBladeY;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n  vBladeN = normalize(normalMatrix * normal);\n  vBladeA = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));\n  vBladeV = -mvPosition.xyz;\n  vBladeY = position.y;');
    sh.fragmentShader = 'uniform float uFringe;\nuniform float uTight;\nuniform float uSoft;\nuniform float uSat;\nuniform float uGain;\nuniform float uStrange;\nuniform float uBladeT;\nvarying vec3 vBladeN;\nvarying vec3 vBladeA;\nvarying vec3 vBladeV;\nvarying float vBladeY;\n' + STUTTER
      + sh.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
  {
    // (the rounded tip, bladeGlowGeo: how much it faces along the blade counts half, or a tip turned to you would outshine the rest)
    vec3 bn = normalize(vBladeN); bn -= vBladeA * dot(bn, vBladeA) * 0.5;
    float ndv = abs(dot(bn, normalize(vBladeV))), sat = uSat, lit = 1.0;
    if (uStrange > 2.5){        // AURORA: green to violet to rose, drifting up the blade
      float h = vBladeY * 1.5 - uBladeT * 0.42 + 0.35 * sin(vBladeY * 3.1 + uBladeT * 0.7);
      vec3 w = 0.5 + 0.5 * cos(h * 2.0944 + vec3(0.0, 2.0944, 4.18879));
      w = w * w; w /= w.x + w.y + w.z;
      diffuseColor.rgb = w.x * vec3(0.10, 1.0, 0.50) + w.y * vec3(0.32, 0.26, 1.0) + w.z * vec3(1.0, 0.20, 0.62);
      lit = 1.05 + 0.18 * sin(vBladeY * 8.0 + uBladeT * 2.3); sat = 1.35;
    } else if (uStrange > 1.5){ // NIGHTGLASS: nothing over the black core, all of it at the edge
      lit = (1.0 - smoothstep(0.86, 0.95, ndv)) * (1.35 + 0.9 * smoothstep(0.62, 0.88, ndv));
    } else if (uStrange > 0.5){ // CRACKED: the sleeve's edge spits in and out, and the light gutters
      float n = stutter(vBladeY, uBladeT);
      ndv = pow(ndv, 1.0 - 0.72 * n); lit = 0.92 + 0.42 * n + 0.8 * smoothstep(0.72, 0.95, n);
    }
    diffuseColor.a *= (uFringe * pow(ndv, uTight) + (1.0 - uFringe) * pow(ndv, uSoft)) * lit;
    // a deeper, purer hue than the blade colour itself, so the colour still reads against the white core and a bright floor
    vec3 c = diffuseColor.rgb;
    float m = max(max(c.r, c.g), max(c.b, 1e-3));
    diffuseColor.rgb = pow(c / m, vec3(sat)) * m * uGain;
    // premultiplied (the blend is additive, so the sum is the same): an opacity over 1 then just burns brighter
    diffuseColor.rgb *= diffuseColor.a; diffuseColor.a = 1.0;
  }`);
  }
  customProgramCacheKey(){ return 'bladeGlow'; }
}

/* a hero's core: the white rod, or what a strange crystal makes of it (its glow says which) */
export class BladeCoreMaterial extends THREE.MeshBasicMaterial {
  constructor(glow = null){ super({ color: BLADE_CORE }); this.isBladeCore = true; this.glow = glow; this.strange = glow ? glow.strange : { value: 0 }; }
  copy(src){ super.copy(src); this.glow = src.glow; this.strange = src.strange; return this; }   // (clone() builds one with no glow, then copies)
  onBeforeRender(){ if (this.glow) this.glow.onBeforeRender(); }   // (drawn before its glow: it asks for itself, or a picture of one frame shows last frame's core)
  onBeforeCompile(sh){
    sh.uniforms.uStrange = this.strange; sh.uniforms.uBladeT = BLADE_U.uBladeT;
    sh.vertexShader = 'varying float vBladeY;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vBladeY = position.y;');
    sh.fragmentShader = 'uniform float uStrange;\nuniform float uBladeT;\nvarying float vBladeY;\n' + STUTTER
      + sh.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
  if (uStrange > 1.5 && uStrange < 2.5) diffuseColor.rgb *= vec3(0.022, 0.010, 0.040);
  else if (uStrange > 0.5 && uStrange < 1.5) diffuseColor.rgb *= 0.86 + 0.24 * stutter(vBladeY, uBladeT);`);
  }
  customProgramCacheKey(){ return 'bladeCore'; }
}
export const bladeCoreMat = (glow) => new BladeCoreMaterial(glow);

// a blade's two geometries, scaled from the radii it was built with (rTop/rBot are the old ones)
export const bladeCoreGeo = (rTop, rBot, len) => new THREE.CylinderGeometry(rTop * BLADE.core, rBot * BLADE.core, len, 10);
/* the sleeve is rounded off at its open end, so a blade that points at you ends in a soft glow and not in a flat disc. `tip`: which
   end that is (1: the top, -1: the bottom, 0: both, for a blade in flight); the other sits in its emitter. It stays a
   CylinderGeometry of the same length (duel-draw.js, bladeclear.js and the trails measure it) */
const DOME = 5;   // rings in the rounding
export function bladeGlowGeo(rTop, rBot, len, tip = 1){
  const a = rTop * BLADE.glow, b = rBot * BLADE.glow, n = BLADE.segs, rings = tip ? DOME + 2 : DOME * 2 + 2;
  const geo = new THREE.CylinderGeometry(a, b, len, n, rings - 1), P = geo.attributes.position, N = geo.attributes.normal;
  for (const end of tip ? [tip] : [1, -1]){
    const r0 = end > 0 ? a : b, h = Math.min(len * 0.4, r0 * 0.8), wall = len / 2 - h, r = r0 + ((end > 0 ? b : a) - r0) * h / len;
    for (let k = 0; k <= DOME; k++){   // from the point of the dome back to the wall
      const f = (1 - k / DOME) * Math.PI / 2, ring = end > 0 ? k : rings - 1 - k, l = Math.hypot(Math.cos(f) / r, Math.sin(f) / h);
      for (let i = 0; i <= n; i++){
        const j = ring * (n + 1) + i, t = i / n * Math.PI * 2;
        P.setXYZ(j, Math.sin(t) * r * Math.cos(f), end * (wall + h * Math.sin(f)), Math.cos(t) * r * Math.cos(f));
        N.setXYZ(j, Math.sin(t) * Math.cos(f) / r / l, end * Math.sin(f) / h / l, Math.cos(t) * Math.cos(f) / r / l);
      }
    }
    // (the flat cap that closed this end folds away into the point)
    const cap = rings * (n + 1) + (end > 0 ? 0 : 2 * n + 1);
    for (let j = cap; j < cap + 2 * n + 1; j++) P.setXYZ(j, 0, end * len / 2, 0);
  }
  return geo;
}
// (opacity may run over 1 here: it is a brightness, see the shader)
export const bladeGlowMat = (color, opacity) => new BladeGlowMaterial({ color, opacity: opacity * BLADE.opacity });

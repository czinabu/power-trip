// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE LOOK (numbers: data/render-look.js). The game is inked and cel-shaded; this is what keeps it from reading as a cartoon. The
   ink is a dark brown that thins on the sunny side and goes with distance, a form turns softly from light to dark inside its
   drawn edge, shadows are filled by the sky and the ground, and the air glows toward the sun.

   Every lit surface and every outline reads ONE array of numbers (LOOK, below), so nothing here adds a program or a draw. It
   is laid into three.js's own shader pieces, so it has to be imported before any material is made (engine/renderer.js does).
   A material's hooks can use the pieces it adds: lookBand (the light's turn), lookInk (an outline's width), lookFog (the air). */
import * as THREE from 'three';
import { INK_LINE, LIGHT, AIR } from '../data/render-look.js';

/* 0 on · 1 ink lit · 2 ink dark · 3 ink far · 4-6 ink colour · 7 sheen on hard surfaces · 8-10 the sun's direction, world ·
   11 haze · 12 sun in the air · 13-15 the sun's direction, view · 16-18 the sun's colour · 19-20 one over the picture's size ·
   21-22 the lens's half width and height at a metre · 23 the floor's shine (surfaces facing up) ·
   24-27 the shadows of clouds: how far they have drifted (x, z), their scale, how dark (0: none; world/folk.js) */
export const LOOK = new Float32Array(28);
const ink = new THREE.Color(INK_LINE.color);
LOOK.set([1, INK_LINE.lit, INK_LINE.dark, INK_LINE.far, ink.r, ink.g, ink.b, LIGHT.sheen, 0, 1, 0, AIR.haze, AIR.sun]);
export const LOOK_U = { value: LOOK };

const f = v => v.toFixed(4);
export const LOOK_PARS = `
#ifndef LOOK_PARS
#define LOOK_PARS
uniform float uLook[28];
#endif`;
/* how much of a light a surface gets, by the dot of the two: a drawn edge, soft over a few degrees, with the form still
   turning on the lit side of it. was: the flat bands it takes the place of */
export const LOOK_BAND = `${LOOK_PARS}
#ifndef LOOK_BAND
#define LOOK_BAND
float lookHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lookNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(lookHash(i), lookHash(i + vec2(1.0, 0.0)), f.x), mix(lookHash(i + vec2(0.0, 1.0)), lookHash(i + 1.0), f.x), f.y); }
float lookBand(float d, float was){
  if (uLook[0] < 0.5) return was;
  return ${f(LIGHT.floor)} + ${f(1 - LIGHT.floor)} * (0.62 * smoothstep(${f(0.06 - LIGHT.soft)}, ${f(0.06 + LIGHT.soft)}, d) + 0.38 * smoothstep(0.0, 1.0, d));
}
#endif`;
// an outline's width (×), by the way it faces in the world: thin where the sun falls, heavier in the shade
export const LOOK_INK = `${LOOK_PARS}
float lookInk(vec3 nWorld){ return uLook[0] < 0.5 ? 1.0 : mix(uLook[2], uLook[1], smoothstep(-0.35, 0.7, dot(nWorld, vec3(uLook[8], uLook[9], uLook[10])))); }
float lookInkFar(float dist){ return uLook[0] < 0.5 ? 1.0 : mix(1.0, 0.3 + 0.7 * exp(-dist * ${f(INK_LINE.fade)}), uLook[3]); }`;
export const LOOK_INK_COLOR = `if (uLook[0] > 0.5) diffuseColor.rgb = vec3(uLook[4], uLook[5], uLook[6]);`;

const C = THREE.ShaderChunk;
C.gradientmap_pars_fragment = `${LOOK_BAND}
#ifdef USE_GRADIENTMAP
  uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection );
  #ifdef USE_GRADIENTMAP
    float was = texture2D( gradientMap, vec2( d * 0.5 + 0.5, 0.0 ) ).r;
  #else
    float was = d > 0.4 ? 1.0 : 0.7;
  #endif
  return vec3( lookBand( d, was ) );
}`;
/* THE AIR: over a world's own fog, a little haze from close by, and both lean to the sun's colour toward it. Solid things
   only: a glow is light, and haze added to light would show its square */
C.fog_pars_fragment = C.fog_pars_fragment.replace('#ifdef USE_FOG', `#ifdef USE_FOG
${LOOK_PARS}
vec3 lookFog(vec3 c, vec3 fogC, float fog, float depth, float share){
  #ifdef OPAQUE
    if (uLook[0] > 0.5){
      vec3 ray = normalize(vec3((gl_FragCoord.xy * vec2(uLook[19], uLook[20]) * 2.0 - 1.0) * vec2(uLook[21], uLook[22]), -1.0));
      float to = max(dot(ray, vec3(uLook[13], uLook[14], uLook[15])), 0.0);
      fogC = mix(fogC, max(fogC, vec3(uLook[16], uLook[17], uLook[18])), uLook[12] * to * to * to);
      fog = 1.0 - (1.0 - fog) * (1.0 - share * uLook[11] * (1.0 - exp(-max(depth - ${f(AIR.from)}, 0.0) * ${f(AIR.rate)})));
    }
  #endif
  return mix(c, fogC, fog);
}`);
C.fog_fragment = C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', 'gl_FragColor.rgb = lookFog( gl_FragColor.rgb, fogColor, fogFactor, vFogDepth, 1.0 );');
/* after a cel surface's lights: what fills its shadow, and the shine or the edge light over it. A figure (LOOK_CAST:
   player/model/styles.js) gets light along its edge; everything else a glint and the sky at a slant */
C.lights_fragment_end += `
#if defined( TOON ) && NUM_DIR_LIGHTS > 0
  if (uLook[27] > 0.0){   // a cloud over the sun: found by going up the sun's own ray, so one shadow lies across the ground, a wall and whoever stands there
    vec3 lkW = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
    vec2 lkC = (lkW.xz - lkW.y * vec2(uLook[8], uLook[10]) / max(uLook[9], 0.2) + vec2(uLook[24], uLook[25])) * uLook[26];
    reflectedLight.directDiffuse *= 1.0 - uLook[27] * smoothstep(0.55, 0.66, lookNoise(lkC) * 0.72 + lookNoise(lkC * 3.1 + 7.0) * 0.28);
  }
  #ifdef LOOK_CAST
    #define LOOK_FILL ${f(LIGHT.cast)}
  #else
    #define LOOK_FILL 1.0
  #endif
  if (uLook[0] > 0.5){
    vec3 lkA = max(diffuseColor.rgb, vec3(1e-3)), lkSun = directionalLights[0].color;
    float lkLit = dot(reflectedLight.directDiffuse, vec3(0.333)) / dot(lkA, vec3(0.333));
    vec3 lkN = inverseTransformDirection(normal, viewMatrix);
    reflectedLight.indirectDiffuse += lkA * (lkSun * vec3(0.16, 0.125, 0.09) * (0.6 - 0.6 * lkN.y) + vec3(0.05, 0.075, 0.13) * max(lkN.y, 0.0))
      * ${f(LIGHT.bounce)} * LOOK_FILL * (1.0 - smoothstep(0.02, 0.45, lkLit));
    float lkE = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0);
    #ifdef LOOK_CAST
      reflectedLight.directDiffuse += ${f(LIGHT.rim * 0.55)} * pow(lkE, 2.6) * smoothstep(-0.35, 0.6, dot(normal, directionalLights[0].direction)) * lkSun * (0.05 + lkA * 0.6);
    #else
      float lkG = uLook[7] * mix(0.45, uLook[23], smoothstep(0.7, 0.95, lkN.y));   // (the ground shines by what it's made of)
      float lkS = pow(max(dot(normal, normalize(directionalLights[0].direction + geometryViewDir)), 0.0), 38.0) * smoothstep(0.1, 0.5, lkLit);
      reflectedLight.directDiffuse += lkG * (lkSun * lkS * 0.28 * (0.5 + dot(lkA, vec3(0.333))));
      #if NUM_HEMI_LIGHTS > 0
        reflectedLight.directDiffuse += lkG * hemisphereLights[0].skyColor * pow(lkE, 4.0) * 0.16;
      #endif
    #endif
  }
#endif`;
for (const k of Object.keys(THREE.ShaderLib)) if (THREE.ShaderLib[k].uniforms) THREE.ShaderLib[k].uniforms.uLook = LOOK_U;   // (cloned with the rest for each material, but the array itself is shared)

/* before each draw of the world: where the sun and the lens are */
const _d = new THREE.Vector3(), _s = new THREE.Vector2();
export function lookFrame(renderer, camera, sun){
  _d.copy(sun.position).sub(sun.target.position).normalize();
  LOOK[8] = _d.x; LOOK[9] = _d.y; LOOK[10] = _d.z;
  _d.transformDirection(camera.matrixWorldInverse);
  LOOK[13] = _d.x; LOOK[14] = _d.y; LOOK[15] = _d.z;
  const k = 0.42 * Math.min(1.3, sun.intensity / 1.6);
  LOOK[16] = sun.color.r * k; LOOK[17] = sun.color.g * k; LOOK[18] = sun.color.b * k;
  renderer.getDrawingBufferSize(_s);
  LOOK[19] = 1 / _s.x; LOOK[20] = 1 / _s.y;
  LOOK[21] = 1 / camera.projectionMatrix.elements[0]; LOOK[22] = 1 / camera.projectionMatrix.elements[5];
}
/* the menus' stands light a figure their own way: no sun to lean the ink to (the line is even), and no air */
let _was = null;
export function lookStand(on){
  if (on === !!_was) return;
  if (on){ _was = [LOOK[1], LOOK[2], LOOK[11], LOOK[12]]; LOOK[1] = LOOK[2] = INK_LINE.dark * 0.8; LOOK[11] = LOOK[12] = 0; }
  else { [LOOK[1], LOOK[2], LOOK[11], LOOK[12]] = _was; _was = null; }
}

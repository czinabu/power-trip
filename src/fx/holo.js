// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* A HOLOGRAM'S SKIN: blue and see-through, its scan lines rolling up (a call in a scene: game/cast.js; where a clone would
   go: game/routes/posts.js).
   Nothing lights it, so its own light and dark have to say who is calling: each part keeps its brightness (a dark visor in a
   bright helmet) in the beam's blue, and its edges catch the light. It is one skin over whatever is behind it, whatever
   that is: added to the scene, as it was, its layers of armour piled up into a white blaze by day */

import * as THREE from 'three';

export const HOLO = { dark: 0x062a5c, light: 0x62bcff, edge: 'vec3(0.10, 0.42, 0.62)', opacity: 0.82, shades: 6 };
const holoDark = new THREE.Color(HOLO.dark), holoLight = new THREE.Color(HOLO.light);
export function holoMaterial(shade, time, side = THREE.FrontSide){
  const m = new THREE.MeshBasicMaterial({ color: holoDark.clone().lerp(holoLight, shade), transparent: true, opacity: HOLO.opacity, side });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uHoloT = time;
    sh.vertexShader = 'varying float vHoloY;\nvarying vec3 vHoloN, vHoloV;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  vHoloY = (modelMatrix * vec4(transformed, 1.0)).y;
  vHoloV = -mvPosition.xyz;
  #ifdef USE_SKINNING
  vHoloN = transformedNormal;
  #else
  vHoloN = normalMatrix * normal;
  #endif`);
    sh.fragmentShader = 'varying float vHoloY;\nvarying vec3 vHoloN, vHoloV;\nuniform float uHoloT;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
  float holoEdge = 1.0 - abs(dot(normalize(vHoloN), normalize(vHoloV)));
  outgoingLight = outgoingLight * (0.7 + 0.6 * holoEdge) + ${HOLO.edge} * holoEdge * holoEdge;
  diffuseColor.a *= 0.6 + 0.4 * step(0.42, fract(vHoloY * 14.0 - uHoloT * 1.6));
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'holo';
  return m;
}

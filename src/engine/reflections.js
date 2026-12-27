// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* SHINING FLOORS (HIGH, in a world whose floor shines: data/render-look.js GLOSS): the picture thrown back by the ground, so a blade, a
   lamp or a fire lies under the fight as well as in it. It walks each floor pixel's mirrored ray across the depth the
   ambient-occlusion pass already drew, at that pass's half size, and lays what it finds softly over the floor. */
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mat = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false });
const val = v => ({ value: v });
const TOP = 3;   // metres: above this only stairs, crates and roofs face up, and they stay matt

export class ReflectPass extends Pass {
  constructor(ao, camera){
    super();
    this.ao = ao; this.camera = camera; this.gloss = 0;
    this.rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
    this.trace = new FullScreenQuad(mat({ tDiffuse: val(null), tDepth: val(null), tNormal: val(null), P: val(camera.projectionMatrix), iP: val(camera.projectionMatrixInverse), W: val(camera.matrixWorld), gloss: val(0) }, `
      uniform sampler2D tDiffuse, tDepth, tNormal; uniform mat4 P, iP, W; uniform float gloss; varying vec2 vUv;
      vec3 at(vec2 uv, float d){ vec4 q = iP * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return q.xyz / q.w; }
      void main(){
        gl_FragColor = vec4(0.0);
        float d = texture2D(tDepth, vUv).x;
        if (d > 0.99999) return;
        vec3 n = normalize(texture2D(tNormal, vUv).xyz * 2.0 - 1.0);
        if ((mat3(W) * n).y < 0.94) return;
        vec3 p = at(vUv, d), v = normalize(p);
        float high = (W * vec4(p, 1.0)).y, much = gloss * (0.1 + 0.9 * pow(1.0 - max(dot(-v, n), 0.0), 3.0)) * (1.0 - smoothstep(${(TOP - 1).toFixed(1)}, ${TOP.toFixed(1)}, high)) * (1.0 - smoothstep(26.0, 40.0, -p.z));
        if (much < 0.02) return;
        vec3 r = reflect(v, n);
        float dt = 0.2, t = 0.1 + dt * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), hit = 0.0; vec2 u = vUv;
        for (int i = 0; i < 22; i++){
          vec3 q = p + r * t; vec4 s = P * vec4(q, 1.0); vec2 w = s.xy / s.w * 0.5 + 0.5;
          if (q.z > -0.1 || w.x < 0.0 || w.x > 1.0 || w.y < 0.0 || w.y > 1.0) break;
          float z = texture2D(tDepth, w).x, gap = at(w, z).z - q.z;
          if (z < 0.99999 && gap > 0.03 && gap < 0.45 + dt * 1.4){
            // it has gone behind something: back up to the face of it
            float a = t - dt, b = t;
            for (int k = 0; k < 4; k++){ float m = (a + b) * 0.5; q = p + r * m; s = P * vec4(q, 1.0); w = s.xy / s.w * 0.5 + 0.5; if (at(w, texture2D(tDepth, w).x).z - q.z > 0.0) b = m; else a = m; }
            hit = 1.0; u = w; t = b; break;
          }
          hit = z > 0.99999 ? 0.6 : 0.0; u = w;   // (open sky, or what stands too far off to be in the depth)
          dt *= 1.24; t += dt;
        }
        vec2 e = smoothstep(vec2(0.0), vec2(0.12, 0.06), u) * (1.0 - smoothstep(vec2(0.88, 0.94), vec2(1.0), u));
        float a = min(much * hit * e.x * e.y * exp(-t * 0.04), 0.7);
        gl_FragColor = vec4(min(texture2D(tDiffuse, u).rgb, vec3(3.0)) * a, a);
      }`));
    this.lay = new FullScreenQuad(mat({ tDiffuse: val(null), tR: val(this.rt.texture), px: val(new THREE.Vector2()) }, `
      uniform sampler2D tDiffuse, tR; uniform vec2 px; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(tDiffuse, vUv), r = texture2D(tR, vUv) * 0.2;
        if (r.a > 0.0 || texture2D(tR, vUv + px * vec2(0.0, 2.0)).a > 0.0){
          // drawn out up and down more than sideways, as a floor that isn't quite flat does
          r += (texture2D(tR, vUv + px * vec2(1.0, 1.4)) + texture2D(tR, vUv + px * vec2(-1.0, 1.4)) + texture2D(tR, vUv + px * vec2(1.0, -1.4)) + texture2D(tR, vUv + px * vec2(-1.0, -1.4))) * 0.13;
          r += (texture2D(tR, vUv + px * vec2(0.0, 3.2)) + texture2D(tR, vUv - px * vec2(0.0, 3.2))) * 0.14;
        }
        gl_FragColor = vec4(c.rgb * (1.0 - r.a) + r.rgb, c.a);
      }`));
  }
  setSize(w, h){ this.full = [w, h]; }
  render(r, write, read){
    const D = this.ao.depthTexture, w = this.ao.normalRenderTarget.width, h = this.ao.normalRenderTarget.height;
    if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    const u = this.trace.material.uniforms;
    u.tDiffuse.value = read.texture; u.tDepth.value = D; u.tNormal.value = this.ao.normalTexture; u.gloss.value = this.gloss;
    r.setRenderTarget(this.rt); this.trace.render(r);
    this.lay.material.uniforms.tDiffuse.value = read.texture; this.lay.material.uniforms.px.value.set(1 / w, 1 / h);
    r.setRenderTarget(this.renderToScreen ? null : write); this.lay.render(r);
  }
}

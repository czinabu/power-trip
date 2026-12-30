// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LEDGER OF NAMES, open on the ground in front of you (data/pages.js has what is written in it; game/pages.js turns it). Its
// pages are drawn in ink on paper, a leaf goes over with a curl in it, and the fire is in from the edges: past `burn` the
// paper is gone, there is a glowing line where it is going, and it is brown for a while before that.
//
//   buildLedger(spreads)   spreads: [[left, right] …] of data/pages.js PAGES keys → { group, turn(k), burn(v), step(dt), dispose() }

import * as THREE from 'three';
import { PAGES } from '../data/pages.js';

const W = 0.36, H = 0.5, PX = [576, 800], SEG = 14;   // a page, m · its picture, px · how many strips a leaf bends in
const INK = '#2b1d14', FAINT = 'rgba(70,46,28,.62)', HAND = '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif';

function draw(key, side, book){
  const c = document.createElement('canvas'); [c.width, c.height] = PX; const g = c.getContext('2d'), [w, h] = PX, P = book[key];
  g.fillStyle = '#d9c8a0'; g.fillRect(0, 0, w, h);
  let r = key.length * 7919 + side; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++){ g.fillStyle = `rgba(${rnd() < 0.5 ? '120,86,48' : '255,240,205'},${0.02 + rnd() * 0.05})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 60, 3 + rnd() * 26, rnd() * 3, 0, 7); g.fill(); }
  const sh = g.createLinearGradient(side ? 0 : w, 0, side ? 90 : w - 90, 0); sh.addColorStop(0, 'rgba(40,24,12,.5)'); sh.addColorStop(1, 'rgba(40,24,12,0)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
  const x = side ? 92 : 104, line = (t, y, px, col = INK, it = true) => { g.fillStyle = col; g.font = `${it ? 'italic ' : ''}${px}px ${HAND}`; g.fillText(t, x, y); };
  g.strokeStyle = 'rgba(110,74,44,.28)'; g.lineWidth = 2; for (let y = 250; y < h - 70; y += 62){ g.beginPath(); g.moveTo(x - 14, y); g.lineTo(w - (side ? 60 : 84), y); g.stroke(); }
  if (P && P.title){
    line(P.title[0], 300, 70); line(P.title[1], 380, 70); line(P.note, 500, 38, FAINT); line(P.sign, 604, 44);
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 412); g.lineTo(w - 120, 412); g.stroke();
  } else if (P && P.list){   // a list in one hand, and what became of each: a line through it, or so many that nobody can read it now
    line(P.head, 190, 46, FAINT); let y = 238;
    const pen = (x0, y0, x1, y1, wd, col = '#4a1410') => { g.strokeStyle = col; g.lineWidth = wd; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + (rnd() - 0.5) * 12, x1, y1); g.stroke(); };
    for (const [name, at, how] of P.list){
      y += 62; line(name, y, 50); const n = g.measureText(name).width; line(how || at, y + 46, 32, how ? '#4a1410' : FAINT);
      if (how) for (let k = 0; k < (P.own === name ? 9 : 1); k++) P.own === name ? pen(x - 6 + rnd() * 8, y - 32 + k * 4.4, x + n + rnd() * 16, y - 34 + k * 4.6, 3.6) : pen(x - 8, y - 13, x + n + 12, y - 17, 4.5);
      y += 62;
    }
  } else if (P){
    line(P.name, 226, P.name.length > 10 ? 74 : 82); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 4, 250); g.quadraticCurveTo(w * 0.5, 258, w - 110, 247); g.stroke();
    line(P.age, 334, 42); line(P.from, 396, 33, FAINT); for (const [i, t] of wrap(g, P.note, w - x - 74, 47).entries()) line(t, 516 + i * 62, 47);
    // a small thumb, in ink: they all signed for themselves
    g.save(); g.translate(w - 132, h - 118); g.rotate(-0.25); g.strokeStyle = 'rgba(43,29,20,.55)'; g.lineWidth = 2.6; for (let i = 1; i < 8; i++){ g.beginPath(); g.ellipse(0, i * 1.4, i * 4.2, i * 6, 0, 0.35, 5.9 + rnd() * 0.3); g.stroke(); } g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function wrap(g, text, w, px){
  g.font = `italic ${px}px ${HAND}`; const out = ['']; for (const word of text.split(' ')){ const t = (out[out.length - 1] + ' ' + word).trim(); if (g.measureText(t).width > w && out[out.length - 1]) out.push(word); else out[out.length - 1] = t; } return out;
}
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const FRAG = `uniform sampler2D map; uniform float burn, time, side, lit; varying vec2 vUv;
float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
void main(){
  float out_ = side > 0.5 ? 1.0 - vUv.x : vUv.x, e = min(out_ * 0.72, min(vUv.y, 1.0 - vUv.y));
  float n = n2(vUv * 9.0) * 0.6 + n2(vUv * 27.0) * 0.3 + n2(vUv * 70.0) * 0.1, d = e - burn * (0.35 + n * 1.5);
  if (d < 0.0) discard;
  vec3 c = texture2D(map, vUv).rgb * lit; float char_ = smoothstep(0.05, 0.004, d);
  c = mix(c, c * vec3(0.16, 0.09, 0.05), char_);
  float glow = smoothstep(0.012, 0.0, d) * (0.65 + 0.35 * sin(time * 5.0 + n * 30.0));
  gl_FragColor = vec4(c + vec3(2.6, 0.85, 0.16) * glow, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function buildLedger(spreads, book = PAGES){
  const group = new THREE.Group(), tex = new Map(), pic = (k, side) => { const id = k + side; if (!tex.has(id)) tex.set(id, draw(k, side, book)); return tex.get(id); };
  const U = { burn: { value: 0 }, time: { value: 0 }, lit: { value: 1 } }, junk = [];
  const paper = (side, face = THREE.FrontSide) => { const m = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, side: { value: side }, ...U }, vertexShader: VERT, fragmentShader: FRAG, side: face }); junk.push(m); return m; };
  const flat = new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), left = new THREE.Mesh(flat, paper(0)), right = new THREE.Mesh(flat, paper(1));
  left.position.set(-W / 2, 0.004, 0); right.position.set(W / 2, 0.004, 0);
  const hide = new THREE.MeshStandardMaterial({ color: 0x4a2c1c, roughness: 0.85 }), edge = new THREE.MeshStandardMaterial({ color: 0x9a8258, roughness: 1 }), brass = new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: 0.4, metalness: 0.7 }); junk.push(hide, edge, brass);
  const box = (w, h, d, m, x, y, z = 0, rz = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.z = rz; b.castShadow = b.receiveShadow = true; group.add(b); junk.push(b.geometry); return b; };
  for (const s of [-1, 1]){ box(W * 0.93, 0.05, H * 0.93, edge, s * W * 0.47, -0.027); box(W * 1.05, 0.014, H * 1.05, hide, s * W * 0.53, -0.058); for (const z of [-1, 1]) box(0.05, 0.018, 0.05, brass, s * W * 1.03, -0.058, z * H * 0.5); }
  box(0.05, 0.03, H * 1.04, hide, 0, -0.056);
  // the leaf that goes over: one sheet, two pictures
  const leafG = new THREE.PlaneGeometry(W, H, SEG, 1).rotateX(-Math.PI / 2), P = leafG.attributes.position, x0 = Array.from({ length: P.count }, (_, i) => P.getX(i) + W / 2);
  const top = new THREE.Mesh(leafG, paper(1)), under = new THREE.Mesh(leafG.clone(), paper(0, THREE.BackSide)); under.geometry.attributes.position = P;
  { const uv = under.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }
  const leaf = new THREE.Group(); leaf.add(top, under); leaf.position.y = 0.006; leaf.visible = false; group.add(left, right, leaf);
  const show = (m, k, side) => { m.material.uniforms.map.value = pic(k, side); };
  let now = 0, to = 0, k = 1, want = 0;
  const set = (n) => { now = n; show(left, spreads[n][0], 0); show(right, spreads[n][1], 1); leaf.visible = false; };
  for (const [a, b] of spreads){ pic(a, 0); pic(b, 1); }
  set(0);
  function bend(u){   // u: 0 lying on the right, 1 over on the left
    const a = Math.PI * u, curl = Math.sin(a) * 0.9;
    for (let i = 0; i < P.count; i++){ const s = x0[i] / W; let x = 0, y = 0; const n = 6; for (let j = 0; j < n; j++){ const q = a - curl * (1 - (j + 0.5) / n * s) * 0.9 + curl * 0.45; x += Math.cos(q) * s * W / n; y += Math.sin(q) * s * W / n; } P.setX(i, x); P.setY(i, Math.max(0, y)); }
    P.needsUpdate = true;
  }
  return {
    group, get spread(){ return now; },
    // over to spread n (a leaf at a time, whatever is between), or straight there
    turn(n, at = 0){
      if (n === now && k >= 1) return; if (at > 1){ set(n); k = 1; return; }
      to = n; k = 0; show(top, spreads[now][1], 1); show(under, spreads[n][0], 0); show(right, spreads[n][1], 1); leaf.visible = true; bend(0);
    },
    burn(v, now_){ want = v; if (now_) U.burn.value = v; },
    light(v){ U.lit.value = v; },
    step(dt){
      U.time.value += dt; U.burn.value += (want - U.burn.value) * Math.min(1, dt * 0.9);
      if (k >= 1) return;
      k = Math.min(1, k + dt / 0.95); const e = k * k * (3 - 2 * k); bend(e); if (k >= 1) set(to);
    },
    dispose(){ group.removeFromParent(); for (const t of tex.values()) t.dispose(); for (const j of junk) j.dispose(); flat.dispose(); leafG.dispose(); under.geometry.dispose(); },
  };
}

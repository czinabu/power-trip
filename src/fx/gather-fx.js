// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FORCE GATHERING IN A HAND: the unarmed Jedi's charged palm while it is held (player/jedi/palm.js). A soft light with
// a white heart grows in the drawn-back palm, streaks and thin shells of light are pulled into it, and grit starts to lift
// off the floor round his feet; the moment it is full it flares once and a ring runs out along the floor. Works on any
// hero model: a co-op partner's puppet draws it from how full they say it is (net/pose.js).

import * as THREE from 'three';
import { V3, rand } from '../utils.js';
import { G } from '../state.js';
import { inkSprite, sparks, groundRing } from './ink.js';
import { palmAnchors } from './palms.js';

// a light with no edge: white in the middle, gone by the rim (never a flat disc)
let tex = null;
function softTex(){
  if (tex) return tex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [k, a] of [[0, 1], [0.12, 0.82], [0.3, 0.4], [0.55, 0.13], [0.8, 0.03], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  tex = new THREE.CanvasTexture(c);
  return tex;
}
export function softGlow(color = 0x7fd0ff){
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex(), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  s.raycast = () => {};
  return s;
}

const HAND = 'R', FX = { halo: [0.42, 0.95], heart: [0.13, 0.3], pull: [16, 38], shell: [0.34, 0.2] };   // m across empty and full; streaks a second; s between shells
const mix = (a, b, k) => a + (b - a) * k;
function orbOf(hero){
  const A = palmAnchors(hero);
  if (!A) return null;
  if (hero.gatherOrb && hero.gatherOrb.rig === hero.rig) return hero.gatherOrb;   // (a rebuilt model gets a fresh one)
  const halo = softGlow(), heart = softGlow(0xffffff);
  for (const s of [halo, heart]){ s.position.set(0, -0.05, 0); A[HAND].add(s); s.visible = false; }
  return (hero.gatherOrb = { rig: hero.rig, at: A[HAND], halo, heart, k: 0, n: 0, shell: 0, seen: G.gt, full: false });
}
const _p = new THREE.Vector3(), _d = new THREE.Vector3();

// each frame: `full` 0 → 1, or less than 0 when nothing is held (what is left of the light goes out)
export function drawGather(hero, full, color){
  if (full < 0 && !hero.gatherOrb) return;
  const O = orbOf(hero);
  if (!O) return;
  const dt = Math.min(0.05, Math.max(0, G.gt - O.seen)), on = full >= 0; O.seen = G.gt;
  O.k += ((on ? 1 : 0) - O.k) * Math.min(1, dt * (on ? 12 : 16));
  O.halo.visible = O.heart.visible = O.k > 0.02;
  if (!on) O.full = false; else O.f = full;
  const f = O.f || 0, beat = 1 + Math.sin(G.gt * mix(9, 21, f)) * mix(0.05, 0.1, f);
  O.halo.scale.setScalar(mix(...FX.halo, f) * beat * O.k); O.heart.scale.setScalar(mix(...FX.heart, f) * (2 - beat) * O.k);
  O.halo.material.opacity = 0.85 * O.k; O.heart.material.opacity = O.k;
  if (color != null){ O.halo.material.color.setHex(color); O.heart.material.color.setHex(color).lerp(WHITE, 0.72); }
  if (!on) return;
  O.at.getWorldPosition(_p);
  for (O.n += dt * mix(...FX.pull, f); O.n >= 1; O.n--){   // drawn in from all round
    const a = Math.random() * Math.PI * 2, y = rand(-0.75, 0.8), c = Math.sqrt(1 - y * y), r = rand(0.55, 0.8) + 0.35 * f;
    _d.set(Math.cos(a) * c, y, Math.sin(a) * c);
    sparks(V3(_p.x + _d.x * r, _p.y + _d.y * r, _p.z + _d.z * r), color, 1, 5 + 2 * f, { dir: _d.negate(), cone: 0, life: 0.2, grav: 0, size: 0.24 + 0.1 * f, stretch: 4 });
  }
  if ((O.shell -= dt) <= 0){
    O.shell = mix(...FX.shell, f);
    inkSprite({ pos: _p, follow: O.at, shape: 'ring', inner: 0.86, color, size: [0.5 + 0.4 * f, 0.08], ease: 1, life: 0.3, op: 0.5, fadeAt: 0.7, coreW: 0.1, coreHot: 1.1, normal: V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize() });
    const g = hero.group.position, a = Math.random() * Math.PI * 2, r = rand(0.4, 1);
    if (f > 0.35) sparks(V3(g.x + Math.cos(a) * r, g.y + 0.06, g.z + Math.sin(a) * r), 0xcdbb98, 1, 1.6, { dir: V3(0, 1, 0), cone: 0.12, life: 0.7, grav: 0, size: 0.24, stretch: 1.2 });
  }
  if (full >= 1 && !O.full){   // full: it can be let go at its hardest
    O.full = true;
    inkSprite({ pos: _p, follow: O.at, shape: 'star', points: 4, sharp: 0.12, color, size: [0.25, 1.1], life: 0.24, fadeAt: 0.2 });
    const g = hero.group.position; groundRing(V3(g.x, g.y + 0.05, g.z), color, 1.7, 0.4, 0.55);
  }
}
const WHITE = new THREE.Color(0xffffff);

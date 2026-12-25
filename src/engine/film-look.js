// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE FILM LOOK (numbers: data/film-look.js). While a scene plays, whoever it is about is sharp and the place behind them goes
// soft, the place's own colours lean a step further, and there is a light grain on it all. It wears the darkroom's passes
// (engine/photo-fx.js), which photo mode takes over while it is open. LOW graphics has none of it, MEDIUM the colour and the grain.
import * as THREE from 'three';
import { G, player } from '../state.js';
import { FILM } from '../data/film-look.js';
import { camera, gradePass } from './renderer.js';
import { qualityLevel } from './quality.js';
import { wearLook, dropLook, softAt, warmLook, GLOWS } from './photo-fx.js';
import { sceneOn, inFocus, onStage } from '../game/cutscene.js';
import { arenaBuilt } from '../world/arena.js';

const F = { k: 0, worn: false, shot: null, near: 5, far: 5, soft: 0, blur: 0, last: 0, n: 0, sum: 0, tired: false, forced: false };
const LESS = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
const wanted = () => G.filmLook !== false && qualityLevel() !== 'low';
const low = [1, 1, 1], high = [1, 1, 1], look = { low, high, sat: 1, con: 1, lift: 0, gain: 1 };
const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// the place's grade a step further: its two leanings, each at its own brightness, so nothing gets lighter or darker for it
function lean(c, out){
  const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b || 1;
  out[0] = 1 + (c.r / l - 1) * FILM.lean; out[1] = 1 + (c.g / l - 1) * FILM.lean; out[2] = 1 + (c.b / l - 1) * FILM.lean;
}

/* WHERE THE FOCUS IS: on whoever the shot is about (game/cutscene.js inFocus), and on everybody between the first and the last of them */
const V = new THREE.Vector3(), Z = new THREE.Vector3();
function focus(dt){
  const f = inFocus();
  camera.updateMatrixWorld(); camera.getWorldDirection(Z);
  let near = Infinity, far = 0;
  for (const p of f.at){ const d = V.subVectors(p, camera.position).dot(Z); if (d > 0.3){ near = Math.min(near, d); far = Math.max(far, d); } }
  const seen = near < Infinity;
  const soft = f.wide || !seen ? 0 : 1 - ease(FILM.close, FILM.wide, 2 * near * Math.tan(camera.fov * Math.PI / 360));
  const cut = f.shot !== F.shot && !f.flows; F.shot = f.shot;
  const k = cut ? 1 : 1 - Math.exp(-dt * FILM.focus);
  if (seen){ F.near += (near - F.near) * k; F.far += (far - F.far) * k; }
  F.soft += (soft - F.soft) * k;
}

/* every frame, once the scene has placed its lens and before the draw */
export function updateFilm(dt){
  const on = sceneOn() && G.mode === 'play' && wanted(), now = performance.now() / 1000, gone = Math.min(0.25, now - F.last); F.last = now;
  if (G.photo){ F.worn = false; F.n = 0; return; }   // (photo mode has the darkroom: it sets out its own look, and clears it as it closes)
  if (G.paused && F.worn && !F.blur) return;
  F.k = G.mode !== 'play' || !wanted() ? 0 : on ? Math.min(1, F.k + dt / FILM.in) : Math.max(0, F.k - dt / FILM.out);
  if (F.k <= 0){ if (F.worn){ F.worn = false; F.shot = null; F.blur = 0; dropLook(); } return; }
  if (on && !G.paused) focus(dt);
  const deep = qualityLevel() === 'high' && !F.tired;
  F.blur = deep && on && !G.paused ? FILM.blur * F.soft * F.k : 0;
  if (F.blur < 0.02) F.blur = 0;
  keepUp(gone);
  const u = gradePass.uniforms; lean(u.shadow.value, low); lean(u.high.value, high);
  look.sat = FILM.sat; look.con = FILM.con; look.lift = FILM.lift;
  wearLook({ film: true, hold: deep && on, blur: F.blur, focus: F.near, span: Math.max(0, F.far - F.near), filter: look, much: F.k, edges: 0,
    grain: FILM.grain * F.k, seed: LESS && LESS.matches ? 0 : (Math.floor(now * FILM.fps) % 97) * 13, frame: 0 });
  F.worn = true;
}
// is the soft background more than this machine can draw? (Counted only while it is up, and never on a stutter of a second or so)
function keepUp(gone){
  if (!F.blur || F.forced){ F.n = F.sum = 0; return; }
  F.sum += gone;
  if (++F.n < FILM.over) return;
  if (F.sum / F.n > FILM.slow) F.tired = true;
  F.n = F.sum = 0;
}

/* THE DRAW: the glow of a blade in focus waits on its own layer, or the blur would smear it (engine/photo-fx.js glowsOver) */
const blades = [];
export function filmDraw(draw){
  if (!F.worn || !F.blur || G.photo) return draw();
  const pick = (o) => { if (o.material && o.material.isBladeGlow && softAt(o.getWorldPosition(V).distanceTo(camera.position)) < 0.3) blades.push([o, o.layers.mask]); };
  for (const g of [player.group, ...onStage()]) if (g) g.traverseVisible(pick);
  for (const [o] of blades) o.layers.set(GLOWS);
  try { draw(); } finally { for (const [o, was] of blades) o.layers.mask = was; blades.length = 0; }
}
arenaBuilt.push(() => { if (wanted()) try { warmLook(); } catch(e){} });
// (for tests: what it is doing; `force` keeps the soft background on a machine too slow for it, or, false, takes it away as from one)
export const filmNow = () => ({ k: F.k, worn: F.worn, blur: F.blur, near: F.near, far: F.far, soft: F.soft, tired: F.tired });
export const forceFilm = (on) => { F.forced = !!on; F.tired = !on; };

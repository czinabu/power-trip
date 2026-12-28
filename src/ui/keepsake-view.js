// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A KEEPSAKE IN YOUR HANDS: the object on a canvas, slowly turning, and turned by dragging it. Used by the card at a chapter's
// close (ui/ability-card.js draws it through `pic`) and by PROFILE > KEEPSAKES (ui/keepsakes-ui.js). It is drawn off screen
// under the hero stand's lights (ui/showcase.js photograph), so it needs no scene of its own and works in play and in a menu.
import * as THREE from 'three';
import { photograph, doneWith } from './showcase.js';
import { keepsakeModel } from '../world/keepsake-props.js';
import { wornLook } from '../player/mesh.js';

const PAPER = { jedi: ['#0e1230', '#46589e'], mando: ['#26282b', '#77736a'], trooper: ['#101315', '#53656a'] };
const papers = {};
export function paperOf(story){
  if (papers[story]) return papers[story];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 58, 0, 64, 64, 90), [edge, mid] = PAPER[story] || PAPER.jedi;
  g.addColorStop(0, mid); g.addColorStop(1, edge); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return papers[story] = t;
}
const TALL = 0.50, SPIN = 0.42;   // m of it the picture holds · radians a second it turns by itself
const look = () => wornLook();
const shoot = (group, story, size, keep, wide = 1) => photograph({ hero: story, subject: { group, keep }, paper: paperOf(story), size, views: [{ tall: TALL * wide, high: 0.16 }] })[0];

// one still picture of a keepsake (a tile) → a <canvas>, or null where this machine can't draw one
export function keepsakeShot(story, gear, size = 176, turn = 0){
  try { const g = keepsakeModel(gear, { look: look() }), t = new THREE.Group(); g.rotation.y = turn; t.add(g); return shoot(t, story, size, false); }
  catch(e){ console.warn('keepsake picture:', e); return null; }
}
/* the object live on `canvas` (its width is the picture's) → { free() }. It turns by itself until it's dragged, and again a
   moment after; on a machine that takes long over one picture it holds still and only a drag turns it */
export function keepsakeView(canvas, story, gear){
  const g = keepsakeModel(gear, { look: look() }), t = new THREE.Group(), x = canvas.getContext('2d'), size = canvas.width;
  let wide = 0;   // (a phone's card shows a band of the square: the whole object has to fit in it)
  t.add(g);
  let yaw = 0, tip = 0, was = 0, raf = 0, held = null, rest = 0, cost = 0, dirty = true, gone = false;
  const draw = () => {
    if (!wide && canvas.clientHeight) wide = Math.max(1, canvas.clientWidth / canvas.clientHeight);
    const t0 = performance.now(); g.rotation.set(tip, yaw, 0, 'XYZ');
    try { x.drawImage(shoot(t, story, size, true, wide || 1), 0, 0); } catch(e){ console.warn('keepsake picture:', e); gone = true; }
    cost = cost * 0.8 + (performance.now() - t0) * 0.2; dirty = false;
  };
  const frame = (now) => {
    if (gone) return;
    raf = requestAnimationFrame(frame);
    if (!canvas.isConnected) return void free();
    const dt = Math.min(0.1, (now - was) / 1000); if (now - was < 30) return; was = now;
    if (!held && now > rest && cost < 12 && !REDUCED.matches){ yaw += SPIN * dt; tip *= Math.exp(-dt * 2); dirty = true; }
    if (dirty) draw();
  };
  const down = (e) => { held = [e.clientX, e.clientY]; canvas.classList.add('held'); try { canvas.setPointerCapture(e.pointerId); } catch(_){} e.preventDefault(); };
  const move = (e) => { if (!held) return; yaw += (e.clientX - held[0]) * 0.011; tip = Math.max(-1.1, Math.min(1.1, tip + (e.clientY - held[1]) * 0.008)); held = [e.clientX, e.clientY]; dirty = true; };
  const up = () => { held = null; rest = performance.now() + 1800; canvas.classList.remove('held'); };
  const turn = (by, up = 0) => { yaw += by; tip = Math.max(-1.1, Math.min(1.1, tip + up)); rest = performance.now() + 1800; dirty = true; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  function free(){ if (!t.children.length) return; gone = true; cancelAnimationFrame(raf); doneWith(t); t.clear(); }
  draw(); cost = 0; dirty = !wide; raf = requestAnimationFrame(frame);   // (the first picture links its shaders: no measure of the rest)
  return { free, turn, get yaw(){ return yaw; } };
}
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WOODEN SABERS, the look (the switch: game/wood.js). A practice saber is the saber you built, carved: every blade's core
// carries a turned wooden rod in its place and its glow is not drawn, the hilt keeps its shape in wood tones, and a cord in the blade's own
// colour is wound at its foot, so you still see whose is whose. The rod is a child of the core, so it is as long, as bent
// to a reverse grip, as hidden and as thrown as the blade it stands in for, and nothing that poses a blade knows of it.
// Blade lights are dimmed to 0, never hidden (a light going out recompiles every shader).

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { enemies } from '../state.js';
import { BLADE_CORE } from './blade-glow.js';
import { toon } from '../world/ink.js';
import { woodOn } from '../game/wood.js';

const LOOK = { yours: 0xe6bd80, theirs: 0xb8794a, girth: 0.92, scan: 0.25, cord: [0.05, 0.17] };   // the rod's colours · its width against the core's · s between looks round · where the cord runs, m up from the hilt

let grain = null;
function grainMap(){   // long streaks up the rod
  if (grain) return grain;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#f2ece2'; x.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 46; i++){
    const at = (i * 37.7) % 64, sway = 1 + (i * 13) % 4;
    x.strokeStyle = 'rgba(' + (i % 3 ? '96,58,28,' : '255,244,220,') + (0.1 + (i * 7 % 10) * 0.028) + ')'; x.lineWidth = 0.6 + (i % 5) * 0.45;
    x.beginPath(); x.moveTo(at, 0); x.bezierCurveTo(at + sway, 80, at - sway, 170, at + sway * 0.5, 256); x.stroke();
  }
  grain = new THREE.CanvasTexture(c); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.colorSpace = THREE.SRGBColorSpace; grain.anisotropy = 4;
  return grain;
}
const rodMat = (c) => toon(c, { map: grainMap() }), cordMat = (hex) => toon(hex);   // (the game's own cel shading, kept per colour)
// a core's rod and cord: round, a little slimmer than the beam, its tip rounded over. up: the way the blade runs (±1)
const shapes = new WeakMap();
function shapeOf(geo, up){
  const had = shapes.get(geo) || {}; if (had[up]) return had[up];
  const P = geo.parameters, h = P.height, lo = (up > 0 ? P.radiusBottom : P.radiusTop) * LOOK.girth, hi = (up > 0 ? P.radiusTop : P.radiusBottom) * LOOK.girth, foot = Math.max(lo, hi), tip = foot * 0.8;
  const v = (r, y) => new THREE.Vector2(r, y), pts = [v(0.0001, 0), v(foot, 0.004), v(tip, h - tip)];
  for (let i = 1; i <= 4; i++){ const a = i / 4 * Math.PI / 2; pts.push(v(Math.max(0.0001, Math.cos(a) * tip), h - tip + Math.sin(a) * tip)); }
  const rod = new THREE.LatheGeometry(pts, 12), [a, b] = LOOK.cord, turns = [];
  for (let i = 0; i <= 12; i++) turns.push(v(foot * (i % 2 ? 1.06 : 1.2), a + (b - a) * i / 12));
  turns.unshift(v(foot * 0.9, a)); turns.push(v(foot * 0.9, b));
  const cord = h > 0.6 ? new THREE.LatheGeometry(turns, 12) : null;
  for (const g of [rod, cord]) if (g){ g.translate(0, -h / 2, 0); if (up < 0) g.rotateX(Math.PI); }
  had[up] = { rod, cord }; shapes.set(geo, had);
  return had[up];
}

/* the hilt: the same parts, each finish turned into wood as light or as dark as it was */
const carved = new WeakMap(), _hsl = {};
function carve(m){
  if (carved.has(m)) return carved.get(m);
  if (!m.color || !(m.isMeshToonMaterial || m.isMeshStandardMaterial)) return null;
  const w = m.clone(), l = m.color.getHSL(_hsl).l;
  w.color.setHSL(0.075, 0.46, 0.2 + 0.36 * Math.min(1, l * 1.1)); if (w.isMeshStandardMaterial){ w.metalness = 0; w.roughness = 0.8; }
  if (w.emissive){ w.emissive.setHex(0); w.emissiveIntensity = 0; }
  carved.set(m, w);
  return w;
}

const isGlow = (o) => o.isMesh && !!o.material && !!o.material.isBladeGlow;
const isCore = (o) => o.isMesh && !!o.material && !o.isInstancedMesh && (o.material.isBladeCore || (o.material.isMeshBasicMaterial && !o.material.transparent && o.material.color.getHex() === BLADE_CORE)) && !!o.geometry.parameters && o.geometry.parameters.height > 0;
const DRESSED = new Map();   // a blade's holder (what its core and glow both hang on) → what was done to it

function topOf(o){ while (o.parent && o.parent !== scene) o = o.parent; return o; }
/* is this blade a wooden one? whoever's it is may say so for itself (a co-op partner's puppet, or the saber it threw), else it is as woodOn() has it here */
export const woodBlade = (top) => top && top.userData.wood !== undefined ? !!top.userData.wood : woodOn();

function dress(holder, top){
  const foes = enemies.some(e => e.group === top && !e.converted) || !!(top.userData.bodyMat && top.userData.hand);
  const D = { top, cores: [], glows: [], lights: [], hilt: [] };
  const skip = new Set();
  for (const c of holder.children) if (isGlow(c) || isCore(c)) c.traverse(o => {
    skip.add(o);
    if (isGlow(o)) D.glows.push(o);
    else if (isCore(o)){
      const glow = holder.children.find(isGlow), tag = glow && glow.userData.saberTrail, up = tag && tag.hilt > 0 ? -1 : 1;
      const S = shapeOf(o.geometry, up), rod = new THREE.Mesh(S.rod, rodMat(foes ? LOOK.theirs : LOOK.yours));
      rod.castShadow = true; rod.name = 'woodRod';
      const cord = S.cord ? new THREE.Mesh(S.cord, cordMat(0xffffff)) : null; if (cord) rod.add(cord);
      D.cores.push({ o, rod, cord, glow });
    }
  });
  if (!D.cores.length) return;   // (a glow with no blade in it isn't a saber)
  for (const c of D.cores) c.o.add(c.rod);
  for (const o of [...D.glows, ...D.cores.map(c => c.o)]) o.layers.mask = 0;
  holder.children.forEach(c => { if (c.isPointLight) D.lights.push({ o: c, was: c.intensity }); });
  if (holder.userData.pieces || top.userData.saber === holder) holder.traverse(o => { if (o.isMesh && !skip.has(o) && !D.cores.some(c => c.rod === o || c.cord === o)) D.hilt.push({ o, was: null, now: null }); });
  DRESSED.set(holder, D);
}
function undress(holder, D){
  for (const c of D.cores){ c.o.remove(c.rod); c.o.layers.mask = 1; }
  for (const o of D.glows) o.layers.mask = 1;
  for (const l of D.lights) if (l.o.intensity === 0) l.o.intensity = l.was;
  for (const h of D.hilt) if (h.was && h.o.material === h.now) h.o.material = h.was;
  DRESSED.delete(holder);
}
// the hilt's wood, and the cord's colour, which follows the blade's own (a form change, a partner's crystal). Looked at again each
// scan: a body that fades for the camera (world/charfade.js) puts its own copies on and takes them off
function keep(D){
  for (const h of D.hilt){
    if (h.o.material === h.now || Array.isArray(h.o.material)) continue;
    const w = carve(h.o.material); if (w && h.o.material !== w && !w.userData.lays){ h.was = h.o.material; h.now = w; h.o.material = w; }
  }
  for (const c of D.cores) if (c.cord && c.glow) c.cord.material = cordMat(c.glow.material.color.getHex());
}

let t = 0, count = -1, was = false;
/* each frame, after everything that lights a blade (fx/trail.js) */
export function updateWood(dt, partners){
  const on = woodOn() || !!partners;
  if (!on && !DRESSED.size){ was = false; return; }
  t -= dt;
  if (on !== was || t <= 0 || enemies.length !== count){
    t = LOOK.scan; was = on; count = enemies.length;
    const seen = new Set();
    scene.traverse(o => { if (isGlow(o) && o.parent && o.parent !== scene && !isGlow(o.parent) && !isCore(o.parent)) seen.add(o.parent); });
    for (const [h, D] of DRESSED) if (!seen.has(h) || !woodBlade(D.top) || D.top !== topOf(h)) undress(h, D);
    for (const h of seen){ const top = topOf(h); if (!DRESSED.has(h) && woodBlade(top)) dress(h, top); }
    for (const D of DRESSED.values()) keep(D);
  }
  for (const D of DRESSED.values()) for (const l of D.lights) if (l.o.intensity){ l.was = l.o.intensity; l.o.intensity = 0; }
}
// tests and tools
export const woodInfo = () => [...DRESSED.values()].map(D => ({ rods: D.cores.length, hilt: D.hilt.filter(h => h.now).length, glows: D.glows.length, lights: D.lights.length }));

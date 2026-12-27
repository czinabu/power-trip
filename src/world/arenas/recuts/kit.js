// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Shared pieces for the calls for aid's own plans (data/recuts.js): raised ground with stairs, and land cut from a line.

import * as THREE from 'three';
import { shared, solids, hazardZones } from '../../../state.js';
import { arenaKit, seeded } from '../kit.js';
import { fieldKit } from '../field.js';
import { roundBlock } from '../../shapes.js';

export const RISER = 0.45;   // one stair, under a body's step up
export const mat = (color, roughness = 0.9, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
export const glow = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
export const picture = m => { m.userData.passThrough = true; m.castShadow = false; return m; };

export function recutKit(L, seed){
  const K = arenaKit(), R = seeded(seed), F = fieldKit(K, R), H = L.arena / 2;
  /* RAISED GROUND you stand on, x0…x1 by z0…z1, `top` high from the floor up. You jump or climb it anywhere; the rest go by its stairs */
  const terrace = (x0, x1, z0, z1, top, m) => K.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, top, m, { climbable: true, step: true });
  /* its edge dressed: a course of worn blocks a hand proud of the face and flush with the top (a picture on the solid) */
  const edging = (x0, x1, z0, z1, top, m, o = {}) => {
    const h = o.h ?? 0.42, len = o.len ?? 1.9;
    const run = (a, b, fixed, alongX) => {
      const n = Math.max(1, Math.round((b - a) / len)), l = (b - a) / n;
      for (let i = 0; i < n; i++){
        const t = a + (i + 0.5) * l;
        if (R() < (o.gone ?? 0.08)) continue;
        picture(K.deco(roundBlock(alongX ? l * 0.48 : 0.36, h, alongX ? 0.36 : l * 0.48, { r: 0.08, batter: 0.02, lip: 0.04, seg: 1 }), m, alongX ? t : fixed, top - h + 0.03, alongX ? fixed : t)).castShadow = true;
      }
    };
    const s = o.sides || 'nsew';
    if (s.includes('n')) run(x0, x1, z0 + 0.24, true);
    if (s.includes('s')) run(x0, x1, z1 - 0.24, true);
    if (s.includes('w')) run(z0, z1, x0 + 0.24, false);
    if (s.includes('e')) run(z0, z1, x1 - 0.24, false);
  };
  /* STAIRS down from an edge at (x, z), going (dx, dz), from `top` to `base`. The top stair runs a little back under the edge */
  const stairs = (x, z, dx, dz, hw, top, base, m, o = {}) => {
    const n = Math.round((top - base) / RISER) - 1, d = o.depth ?? 1.3;
    for (let i = 0; i < n; i++){
      const a = i ? i * d : -(o.back ?? 0.2), b = (i + 1) * d, c = (a + b) / 2, half = (b - a) / 2;
      K.box(x + dx * c, z + dz * c, dx ? half : hw, dx ? hw : half, top - (i + 1) * RISER, m, { climbable: true, step: true });
    }
  };
  /* LAND CUT FROM A LINE: every `cell` metres square that isn't `open(x, z)` is grown into blocks up to `max` across, each
     handed to fn(x0, x1, z0, z1, faces), faces naming the sides that look onto open ground ('n' −z, 's' +z, 'w', 'e') */
  const land = (open, fn, { cell = 2, max = 14, edge = H } = {}) => {
    const n = Math.round(edge * 2 / cell), at = i => -edge + i * cell, mid = i => at(i) + cell / 2;
    const o = new Uint8Array(n * n), used = new Uint8Array(n * n), w0 = Math.max(1, Math.round(max / cell));
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) o[j * n + i] = open(mid(i), mid(j)) ? 1 : 0;
    const free = (i, j) => i < n && j < n && !o[j * n + i] && !used[j * n + i], isOpen = (i, j) => i >= 0 && j >= 0 && i < n && j < n && !!o[j * n + i];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++){
      if (!free(i, j)) continue;
      let w = 1, d = 1;
      while (w < w0 && free(i + w, j)) w++;
      grow: while (d < w0){ for (let a = 0; a < w; a++) if (!free(i + a, j + d)) break grow; d++; }
      for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) used[(j + b) * n + i + a] = 1;
      let f = '';
      const across = Array.from({ length: w }, (_, a) => i + a), down = Array.from({ length: d }, (_, b) => j + b);
      if (across.some(a => isOpen(a, j - 1))) f += 'n';
      if (across.some(a => isOpen(a, j + d))) f += 's';
      if (down.some(b => isOpen(i - 1, b))) f += 'w';
      if (down.some(b => isOpen(i + w, b))) f += 'e';
      fn(at(i), at(i + w), at(j), at(j + d), f);
    }
  };
  /* a slow burn along a line: molten rock that hurts all the time, clear of anyone on something `top` high or more */
  const burn = (x0, z0, x1, z1, halfW, color, dmg = 16, top = 0.4) => {
    const l = Math.hypot(x1 - x0, z1 - z0) || 1;
    hazardZones.push({ kind: 'line', snd: 'fire', cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, dirX: (x1 - x0) / l, dirZ: (z1 - z0) / l, halfLen: Math.max(0, l / 2 - halfW), halfW,
      period: 60, warnDur: 0, activeDur: 60, dmg, color, t: 0, top });
  };
  return { K, R, F, H, terrace, edging, stairs, land, burn, group: shared.arenaGroup, solids };
}
/* how far (x, z) is from a line of points */
export function toLine(pts, x, z){
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++){
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

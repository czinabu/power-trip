// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE GROUND PLAN. A floor tile repeats every nine metres and knows nothing about the map on top of it, so walls and
   crates look set down on wallpaper. This paints one sheet the size of the whole arena, worked out from the finished
   layout (its solids, wherever the builders put them), and the ground shader (world/ink.js toonGround) lays it over the tile:
     - a dark footing round everything that stands on the floor, and sand drifted up on its windward side;
     - the streets, worn darker and smoother by feet and skids, with ruts down them;
     - a laid PLAZA (T.ground.plaza), rings of stone and coloured tile, for the place the map is built round.
   A world turns it on with `ground: { … }` in data/worlds.js. It is a picture: nothing here is collision.

   ground: { streets: [[[x, z], [x, z], …, width], …] (in half-widths of the arena), wear: colour, drift: colour,
             foot: colour, plaza: { at: [x, z], r, stone, stone2, tile, tile2 }, wind: angle,
             way: { x, z0, z1, w, stone, stone2, tile } (a laid processional way along z),
             puddles: { n, color, lit } (standing water) }
   A remodeller adds pools of lamplight and firelight (shared.groundPools: world/remodel-kit.js). */

import * as THREE from 'three';
import { shared, solids } from '../state.js';
import { qualityLevel } from '../engine/quality.js';
import { paper } from '../engine/paper.js';
import { sendPicture } from '../engine/send.js';
import { through } from '../engine/slowly.js';

const css = (h, a = 1) => `rgba(${h >> 16 & 255},${h >> 8 & 255},${h & 255},${a})`;
function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0) % 100000) / 100000; }

const sizeOf = (W, D) => { const full = qualityLevel() === 'high' ? 2048 : 1024; return D > W * 2 ? [full / 2, full * 2] : [full, full]; };   // (a long chase gets a long sheet)
let cv = null, tex = null;
/* the sheet, painted for the arena as it stands. Its alpha is how much of the ground it covers */
export function paintGroundPlan(T, W, D){
  const [N, NZ] = sizeOf(W, D);
  if (!cv || cv.width !== N || cv.height !== NZ){
    cv = document.createElement('canvas'); cv.width = N; cv.height = NZ;
    if (tex) tex.dispose();
    tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  }
  shared.puddles = through(paint(cv.getContext('2d'), T, W, D));
  tex.needsUpdate = true;
  return tex;
}
/* a sheet of its own for a room that is built while you play (the temple's: world/arenas/temple-link.js), painted and sent to the card a piece
   at a time: a generator (engine/slowly.js) that returns { tex, puddles } */
export function* groundPlanSlowly(T, W, D){
  const c = paper(...sizeOf(W, D)), it = paint(c, T, W, D); let r;
  while (!(r = it.next()).done){ c.getImageData(0, 0, 1, 1); yield; }   // (asked for a dot, the browser paints what it was told so far, instead of all of it at the end)
  return { tex: yield* sendPicture(c), puddles: r.value };
}

function* paint(c, T, W, D){
  const P = T.ground, N = c.canvas.width, NZ = c.canvas.height, R = rng(T.seed || 41), k = N / W, kz = D === W ? NZ / D : k;
  const X = x => (x + W / 2) * k, Y = z => (z + D / 2) * kz;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, N, NZ); c.fillStyle = css(P.drift, 0.02); c.fillRect(0, 0, N, NZ); if (kz === k) c.setTransform(1, 0, 0, NZ / D / k, 0, 0);   // (drawn square to the ground, squashed onto the sheet)
  c.lineCap = c.lineJoin = 'round';
  // a ragged blob: a circle whose edge wanders
  const blob = (x, y, rx, ry, rot = 0) => { const n = 14, ph = R() * 6; c.beginPath(); for (let i = 0; i <= n; i++){ const a = i / n * Math.PI * 2, f = 1 + 0.16 * Math.sin(a * 3 + ph) + 0.09 * Math.sin(a * 5 + ph * 2), u = Math.cos(a) * rx * f, v = Math.sin(a) * ry * f; c.lineTo(x + u * Math.cos(rot) - v * Math.sin(rot), y + u * Math.sin(rot) + v * Math.cos(rot)); } c.fill(); };

  yield;
  // ---- the streets: overlapping worn patches along each line, then ruts ----
  for (const st of P.streets || []){
    const w = st[st.length - 1], pts = st.slice(0, -1).map(([x, z]) => [x * W / 2, z * D / 2]);
    for (let pass = 0; pass < 2; pass++) for (let i = 1; i < pts.length; i++){
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bz - az, bx - ax);
      c.fillStyle = css(P.wear, pass ? 0.3 : 0.2);
      for (let u = 0; u < len; u += w * 0.3){ const t = u / len, o = (R() - 0.5) * w * 0.4, ww = w * (pass ? 0.34 : 0.6) * (0.8 + R() * 0.4);
        blob(X(ax + (bx - ax) * t - Math.sin(rot) * o), Y(az + (bz - az) * t + Math.cos(rot) * o), w * 0.55 * k, ww * k, rot); }
      if (!pass) continue;
      for (const side of [-0.9, 0.9, -1.35, 1.35]){   // skid and cart ruts, broken off and picked up again
        c.strokeStyle = css(P.foot, 0.32); c.lineWidth = 0.09 * k;
        for (let u = R() * 3; u < len; u += 3 + R() * 5){ const l = 2 + R() * 5; c.beginPath();
          for (let v = u; v <= Math.min(len, u + l); v += 0.5){ const t = v / len, o = side + Math.sin(v * 0.35 + side) * 0.25; c.lineTo(X(ax + (bx - ax) * t - Math.sin(rot) * o), Y(az + (bz - az) * t + Math.cos(rot) * o)); } c.stroke(); }
      }
    }
  }

  yield;
  // Tython's principal pilgrimage route is the worn remnant of a laid
  // processional road. Paint lost, irregular stone courses into the same
  // ground-plan texture; no hard geometry, path/collision or extra map.
  if(P.pilgrimage && P.streets?.length){
    const rngRoad=rng(730113), st=P.streets[0], width=st[st.length-1], pts=st.slice(0,-1).map(([x,z])=>[x*W/2,z*D/2]);
    const coords=(x,z,a,b,dx,dz)=>[X(x+a*dx-b*dz),Y(z+a*dz+b*dx)];
    let traveled=0;
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1], [x1,z1]=pts[i], len=Math.hypot(x1-x,z1-z);
      const dx=(x1-x)/Math.max(.001,len),dz=(z1-z)/Math.max(.001,len);
      for(let at=.30;at<len-.40;at+=1.72+rngRoad()*.50){
        const fade=Math.max(.37,.98-(traveled+at)/325), gap=Math.sin((traveled+at)*.13)<-.63 ? .35 : 1;
        if(rngRoad()>gap*fade) continue;
        const cx=x+dx*at,cz=z+dz*at, d=1.38+rngRoad()*.36;
        for(let lane=-2;lane<=2;lane++){
          if(rngRoad()>(Math.abs(lane)===2?.58:.97)*fade) continue;
          const side=lane*width*.365+(rngRoad()-.5)*.22, w=.57+rngRoad()*.14, a=d*.50;
          const poly=[[-a*.65,-w], [a*.77,-w*.91],[a,-w*.52],[a,w*.63],[a*.48,w],[-a*.84,w*.85],[-a,-w*.48]];
          const path=(lift=0)=>{c.beginPath();poly.forEach(([fx,fz],j)=>{const q=coords(cx,cz,fx+lift,side+fz,dx,dz);c[j?'lineTo':'moveTo'](...q);});c.closePath();};
          path(.09); c.fillStyle=css(0x5a563f,.44);c.fill();
          const tint=[0xa49b85,0xbcb39c,0x9d9784,0xb2a38c][Math.floor(rngRoad()*4)];
          path();c.fillStyle=css(tint,.67+rngRoad()*.20);c.fill();
          c.strokeStyle=css(0x7d765f,.40);c.lineWidth=.13*k;c.stroke();
        }
      }
      traveled+=len;
    }
  }

  yield;
  // ---- the plaza ----
  if (P.plaza){
    const p = P.plaza, x = X(p.at[0]), y = Y(p.at[1]);
    const ring = (r0, r1, n, col, turn = 0) => { for (let i = 0; i < n; i++){
      const a0 = (i + turn) / n * Math.PI * 2, a1 = (i + 1 + turn) / n * Math.PI * 2, v = R();
      if (r1 >= p.r * 0.98 && v < 0.16) continue;                                    // a few slabs gone from the outer edge
      c.beginPath(); c.arc(x, y, r1 * k, a0, a1); c.arc(x, y, r0 * k, a1, a0, true); c.closePath();
      c.fillStyle = css(col(i), 1); c.fill(); c.fillStyle = v < 0.5 ? `rgba(40,20,40,${v * 0.24})` : `rgba(255,240,210,${(v - 0.5) * 0.3})`; c.fill();
      c.strokeStyle = 'rgba(52,34,40,0.75)'; c.lineWidth = 0.055 * k; c.stroke(); } };
    const S = i => i % 3 ? p.stone : p.stone2, r = p.r;
    c.fillStyle = css(P.foot, 0.3); blob(x, y, r * 1.07 * k, r * 1.07 * k);
    ring(r * 0.86, r, 40, S); ring(r * 0.72, r * 0.86, 30, S, 0.5);
    ring(r * 0.64, r * 0.72, 56, i => i % 2 ? p.tile : p.tile2);
    ring(r * 0.46, r * 0.64, 24, S, 0.3);
    for (let i = 0; i < 12; i++){   // a star of tile round the middle
      const a = i / 12 * Math.PI * 2, b = Math.PI / 12; c.beginPath();
      for (const [q, e] of [[r * 0.46, a], [r * 0.34, a + b * 0.6], [r * 0.2, a], [r * 0.34, a - b * 0.6]]) c.lineTo(x + Math.cos(e) * q * k, y + Math.sin(e) * q * k);
      c.closePath(); c.fillStyle = css(i % 2 ? p.tile : p.tile2); c.fill(); c.strokeStyle = 'rgba(52,34,40,0.75)'; c.stroke();
    }
    c.fillStyle = css(P.drift, 0.5); for (let i = 0; i < 16; i++){ const a = R() * 6.28, q = r * (0.5 + R() * 0.6) * k, s = (0.4 + R() * 1.1) * k; blob(x + Math.cos(a) * q, y + Math.sin(a) * q, s * 1.7, s * 0.6, P.wind ?? 0.4); }   // sand blown over it
  }

  yield;
  // ---- a laid way, straight up the map: big slabs between two courses of tile ----
  if (P.way){
    const w = P.way, half = w.w / 2, z0 = w.z0 * D / 2, z1 = w.z1 * D / 2, n = Math.round((z1 - z0) / 2.4), d = (z1 - z0) / n;
    const slab = (x0, z, wd, dp, col) => { c.fillStyle = css(col); c.fillRect(X(x0), Y(z), wd * k, dp * kz); const v = R(); c.fillStyle = v < 0.5 ? `rgba(20,14,30,${v * 0.4})` : `rgba(255,236,214,${(v - 0.5) * 0.24})`; c.fillRect(X(x0), Y(z), wd * k, dp * kz); c.strokeStyle = 'rgba(28,20,30,0.8)'; c.lineWidth = 0.06 * k; c.strokeRect(X(x0), Y(z), wd * k, dp * kz); };
    for (let i = 0; i < n; i++){
      const z = z0 + i * d, m = i % 2 ? 2 : 3;
      for (let j = 0; j < m; j++) slab(w.x - half + j * w.w / m, z, w.w / m, d, (i + j) % 3 ? w.stone : w.stone2);
      for (const s of [-1, 1]) for (let q = 0; q < 3; q++) slab(w.x + s * (half + 0.3) - 0.3, z + q * d / 3, 0.6, d / 3, q % 2 ? w.tile : w.stone2);
    }
  }
  // ---- standing water: dark round the rim, the sky lying in it in flat streaks ----
  const puddles = [];
  if (P.puddles) for (let i = 0; i < P.puddles.n; i++){
    const x = (R() - 0.5) * W * 0.94, z = (R() - 0.5) * D * 0.94, s = 0.7 + R() * 2.2;
    puddles.push({ x, z, rx: s * 1.5, rz: s * 0.8 });   // (a boot in one splashes: world/matter.js)
    c.fillStyle = css(P.foot, 0.4); blob(X(x), Y(z), s * 1.7 * k, s * 0.95 * kz); c.fillStyle = css(P.puddles.color, 0.72); blob(X(x), Y(z), s * 1.5 * k, s * 0.8 * kz);
    c.fillStyle = css(P.puddles.lit, 0.5); for (let q = 0; q < 3; q++) blob(X(x + (R() - 0.5) * s), Y(z + (q - 1) * s * 0.35), s * (0.4 + R() * 0.4) * k, 0.07 * kz * (1 + R()));
  }

  yield;
  // ---- the footings: a dark skirt round everything on the floor, sand banked on the windward side ----
  const wx = Math.cos(P.wind ?? 0.4), wz = Math.sin(P.wind ?? 0.4);
  const on = solids.filter(s => !s.mound && !((s.y0 || 0) > 0.4) && s.h > 0.5);
  for (const [grow, a] of [[0.75, 0.16], [0.4, 0.24], [0.16, 0.4]]){
    c.fillStyle = css(P.foot, a);
    for (const s of on){
      if (s.box){ c.beginPath(); c.roundRect(X(s.x - s.hx - grow), Y(s.z - s.hz - grow), (s.hx + grow) * 2 * k, (s.hz + grow) * 2 * kz, grow * k); c.fill(); }
      else { c.beginPath(); c.arc(X(s.x), Y(s.z), (s.r + grow) * k, 0, 7); c.fill(); }
    }
  }
  yield;
  for (const s of on){
    const hx = s.box ? s.hx : s.r, hz = s.box ? s.hz : s.r;
    if (Math.max(hx, hz) < 0.4 || Math.max(hx, hz) > 12) continue;
    c.fillStyle = css(P.drift, 0.4);
    const n = Math.min(9, 2 + Math.round((hx + hz) * 0.8));
    for (let i = 0; i < n; i++){
      const t = R() * 2 - 1, side = R() < Math.abs(wx) / (Math.abs(wx) + Math.abs(wz));
      const px = side ? s.x - Math.sign(wx) * (hx + 0.35) : s.x + t * hx, pz = side ? s.z + t * hz : s.z - Math.sign(wz) * (hz + 0.35), q = 0.35 + R() * 0.6;
      blob(X(px), Y(pz), (side ? q : q * 1.8) * k, (side ? q * 1.8 : q) * k);
    }
  }
  yield;
  // ---- pools of light, in flat steps ----
  for (const p of shared.groundPools || []) for (const f of [1, 0.72, 0.44]){ c.fillStyle = css(p.color, p.a * 0.42); blob(X(p.x), Y(p.z), p.r * f * k, p.r * f * kz); }
  return puddles;
}

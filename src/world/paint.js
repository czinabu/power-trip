// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Painted Ink textures for the arenas: a banded sky dome (hard colour steps, flat clouds, horizon ridges, a sun or
// moon with an ink rim) and tiling floor patterns. Everything is drawn once per arena build onto a canvas.

import * as THREE from 'three';

const css = h => '#' + ('000000' + (h >>> 0).toString(16)).slice(-6);
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const shade = (h, k) => { const c = new THREE.Color(h); c.multiplyScalar(k); return c.getHex(); };

// a seeded random, so a theme paints the same sky every time (rebuilds don't shimmer)
function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6D2B79F5 >>> 0) % 100000) / 100000; }

function tex(c, repeat){
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  return t;
}

const PI1 = Math.PI;
/* direction (x,z) on the sky sphere → canvas u (SphereGeometry: x = -cos(2πu), z = sin(2πu)) */
export function azToU(az){ const u = Math.atan2(Math.sin(az), -Math.cos(az)) / (Math.PI*2); return (u + 1) % 1; }

/* ---------- SKY ----------
   s: { top, horizon, below, bands, stars, sun:{az, el, color, size, kind}, clouds:{color, under, count, lo, hi, seed},
        ridges:[{color, h, rough, seed}], aurora:{colors:[…]} } */
export function paintSky(s){
  if (s.painted) return paintPaintedSky(s);
  const W = 1024, H = 512, HZ = H/2;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const R = rng(s.seed || 7);
  // hard-stepped bands from zenith to horizon (thinner near the horizon, like a painted gradient)
  const n = s.bands || 6;
  for (let i = 0; i < n; i++){
    const y0 = HZ * Math.pow(i/n, 0.75), y1 = HZ * Math.pow((i+1)/n, 0.75);
    x.fillStyle = css(mix(s.top, s.horizon, Math.pow(i/(n-1), 1.15)));
    x.fillRect(0, y0, W, y1 - y0 + 1);
  }
  x.fillStyle = css(s.below ?? s.horizon); x.fillRect(0, HZ, W, H - HZ);
  // stars in the upper bands (dim, so bloom doesn't smear them)
  for (let i = 0; i < (s.stars || 0); i++){
    x.fillStyle = 'rgba(255,255,255,' + (0.25 + R()*0.45).toFixed(2) + ')';
    const sz = R() < 0.1 ? 2 : 1;
    x.fillRect(R()*W, R()*HZ*0.6, sz, sz);
  }
  // aurora: wavy curtains of flat colour (frozen world)
  if (s.aurora){
    s.aurora.colors.forEach((col, k) => {
      x.globalAlpha = 0.35;
      x.fillStyle = css(col);
      x.beginPath();
      const base = HZ*(0.28 + k*0.1);
      x.moveTo(0, base);
      for (let u = 0; u <= W; u += 8) x.lineTo(u, base + Math.sin(u/W*Math.PI*2*(3+k) + k)*18 + Math.sin(u/W*Math.PI*2*7)*6);
      for (let u = W; u >= 0; u -= 8) x.lineTo(u, base + 26 + Math.sin(u/W*Math.PI*2*(3+k) + k)*18 + 40*Math.max(0, Math.sin(u/W*Math.PI*2*5)));
      x.fill();
      x.globalAlpha = 1;
    });
  }
  // sun / moon: flat disc, a lighter core, a thin ink rim (it sits low so it backlights the arena)
  if (s.sun){
    const u = azToU(s.sun.az) * W, v = (0.5 - s.sun.el/Math.PI) * H, r = s.sun.size || 26;
    for (const du of [-W, 0, W]){
      if (s.sun.halo){ x.fillStyle = css(s.sun.halo); x.globalAlpha = 0.35; x.beginPath(); x.arc(u+du, v, r*2.1, 0, 7); x.fill(); x.globalAlpha = 1; }
      x.fillStyle = css(s.sun.color); x.beginPath(); x.arc(u+du, v, r, 0, 7); x.fill();
      if (s.sun.kind === 'moon'){ x.fillStyle = css(shade(s.sun.color, 0.82)); x.beginPath(); x.arc(u+du - r*0.3, v - r*0.15, r*0.28, 0, 7); x.arc(u+du + r*0.35, v + r*0.3, r*0.18, 0, 7); x.fill(); }
      else { x.fillStyle = '#fffbe8'; x.beginPath(); x.arc(u+du, v, r*0.62, 0, 7); x.fill(); }
      if (s.sun.twin){ x.fillStyle = css(s.sun.twin); x.beginPath(); x.arc(u+du + r*2.6, v + r*0.9, r*0.7, 0, 7); x.fill(); }
    }
  }
  // flat clouds: lumpy strips with a darker underside band (cel), wrapping around the dome
  if (s.clouds){
    const cl = s.clouds, CR = rng(cl.seed || 11);
    for (let i = 0; i < (cl.count || 14); i++){
      const cx = CR()*W, cy = HZ*(cl.lo + CR()*(cl.hi - cl.lo)), len = 60 + CR()*170, th = 6 + CR()*12;
      for (const du of [-W, 0, W]){
        x.fillStyle = css(cl.under); blob(x, cx+du, cy + th*0.35, len, th, CR);
        x.fillStyle = css(cl.color); blob(x, cx+du, cy, len*0.94, th*0.8, CR);
      }
    }
  }
  // horizon ridges: far silhouettes, back to front (each one darker), seamless around the dome
  for (const r of s.ridges || []){
    const RR = rng(r.seed || 3), ph = [RR()*6, RR()*6, RR()*6, RR()*6];
    x.fillStyle = css(r.color);
    x.beginPath(); x.moveTo(0, HZ + 6);
    for (let u = 0; u <= W; u += 4){
      const t = u / W * Math.PI * 2;
      let h = 0.55 + 0.25*Math.sin(t*2 + ph[0]) + 0.13*Math.sin(t*5 + ph[1]) + (r.rough || 0.08)*Math.sin(t*17 + ph[2]) + (r.rough || 0.08)*0.6*Math.sin(t*41 + ph[3]);
      if (r.spiky) h += r.spiky * Math.pow(Math.abs(Math.sin(t*23 + ph[1])), 12);
      x.lineTo(u, HZ - Math.max(0, h) * r.h * HZ);
    }
    x.lineTo(W, HZ + 6); x.fill();
  }
  return tex(c);
}

/* a PAINTED sky (sky.painted): the same hard-edged Ink sky with more in it. The bands step finely and their edges are
   ragged like a loaded brush, thin streaks run high up, and the clouds are banked cumulus in three tones, lit from the
   sun's side with flat shaded feet, stacked along the horizon and thinning overhead.
     cumulus: { count, lit, mid, shade, rim, lo, hi, size, seed } · streaks: { color, count } ·
     worlds: [{ az, el, r, color, color2, tilt, ring, a, seed }] (moons and planets) */
function paintPaintedSky(s){
  const W = 2048, H = 1024, HZ = H/2, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), R = rng(s.seed || 7), n = s.bands || 14;
  x.fillStyle = css(s.top); x.fillRect(0, 0, W, H);
  const colAt = t => s.mid == null ? mix(s.top, s.horizon, t) : t < 0.6 ? mix(s.top, s.mid, t/0.6) : mix(s.mid, s.horizon, (t - 0.6)/0.4);
  for (let i = 1; i < n; i++){
    const y0 = HZ * Math.pow(i/n, 0.8), a = 2 + (1 - i/n)*9, ph = [R()*6, R()*6, R()*6];
    x.fillStyle = css(colAt(i/(n-1))); x.beginPath(); x.moveTo(0, HZ);
    for (let u = 0; u <= W; u += 8){ const t = u/W*Math.PI*2; x.lineTo(u, y0 + Math.sin(t*3 + ph[0])*a + Math.sin(t*11 + ph[1])*a*0.5 + Math.sin(t*47 + ph[2])*a*0.22); }
    x.lineTo(W, HZ); x.fill();
  }
  x.fillStyle = css(s.below ?? s.horizon); x.fillRect(0, HZ, W, H - HZ);
  const su = s.sun ? azToU(s.sun.az)*W : 0;
  if (s.sun){
    const v = (0.5 - s.sun.el/Math.PI)*H, r = (s.sun.size || 26)*2;
    for (const du of [-W, 0, W]) for (const [f, a, col] of [[4.2, 0.14, s.sun.halo], [2.7, 0.22, s.sun.halo], [1.7, 0.4, s.sun.halo], [1, 1, s.sun.color], [0.7, 1, 0xfffbe8]]){ x.globalAlpha = a; x.fillStyle = css(col ?? s.sun.color); x.beginPath(); x.arc(su + du, v, r*f, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
  for (let i = 0; i < (s.stars || 0); i++){ x.fillStyle = 'rgba(255,255,255,' + (0.3 + R()*0.5).toFixed(2) + ')'; x.beginPath(); x.arc(R()*W, R()*HZ*0.5, 1 + R()*1.4, 0, 7); x.fill(); }
  for (const p of s.worlds || []){   // other worlds hung in the sky, thin as they are by day: lit from the sun's side, the dark side only sky
    const r = p.r*2, cv = document.createElement('canvas'), M = r*(p.ring ? 2.6 : 1.1); cv.width = cv.height = M*2; const q = cv.getContext('2d'), RR = rng(p.seed || 3), sy = s.sun ? (0.5 - s.sun.el/Math.PI)*H : HZ;
    const px = azToU(p.az)*W, py = (0.5 - p.el/Math.PI)*H, dx = ((su - px + W*1.5) % W) - W/2, a = Math.atan2(sy - py, dx);
    q.translate(M, M); q.save(); q.beginPath(); q.arc(0, 0, r, 0, 7); q.clip(); q.fillStyle = css(p.color); q.fillRect(-r, -r, r*2, r*2);
    q.rotate(p.tilt ?? 0.4);
    for (let y = -r; y < r; ){ const h = r*(0.05 + RR()*0.16); q.fillStyle = css(mix(p.color, p.color2 ?? p.color, RR())); q.beginPath(); q.ellipse(0, y - r*0.2, r*1.6, r*0.25 + h, 0, 0.1, PI1 - 0.1); q.lineTo(-r*1.6, y + h*2 + r); q.lineTo(r*1.6, y + h*2 + r); q.fill(); y += h; }
    q.rotate(-(p.tilt ?? 0.4)); q.globalCompositeOperation = 'destination-out';
    for (const [f, al] of [[0.3, 0.4], [0.48, 0.45], [0.66, 0.5]]){ q.globalAlpha = al; q.beginPath(); q.rect(-r*2, -r*2, r*4, r*4); q.moveTo(Math.cos(a)*r*f + r*1.02, Math.sin(a)*r*f); q.arc(Math.cos(a)*r*f, Math.sin(a)*r*f, r*1.02, 0, 7, true); q.fill('evenodd'); }
    q.restore(); q.globalCompositeOperation = 'source-over';
    if (p.ring) for (const back of [1, 0]){ q.save(); q.rotate(p.tilt ?? 0.4); q.globalCompositeOperation = back ? 'destination-over' : 'source-over'; q.strokeStyle = css(p.ring);
      for (const [f, w, al] of [[1.5, 0.2, 0.75], [1.78, 0.24, 0.5], [2.05, 0.08, 0.7]]){ q.globalAlpha = al; q.lineWidth = r*w*0.5; q.beginPath(); q.ellipse(0, 0, r*f, r*f*0.2, 0, back ? PI1 : 0, back ? PI1*2 : PI1); q.stroke(); } q.restore(); }
    x.globalAlpha = p.a ?? 0.6; const k = 1/Math.cos(p.el);   // (drawn wider the higher it hangs, so it is round on the dome)
    for (const du of [-W, 0, W]) x.drawImage(cv, px + du - M*k, py - M, M*2*k, M*2);
    x.globalAlpha = 1;
  }
  if (s.streaks) for (let i = 0; i < s.streaks.count; i++){   // high thin cloud, tapering at both ends
    const cx = R()*W, cy = HZ*(0.18 + R()*0.45), len = 160 + R()*420, th = 2 + R()*6, tilt = (R() - 0.5)*30;
    x.fillStyle = css(s.streaks.color); x.globalAlpha = 0.25 + R()*0.35;
    for (const du of [-W, 0, W]){ x.beginPath(); for (let k = 0; k <= 20; k++){ const t = k/20; x.lineTo(cx + du + (t - 0.5)*len, cy + tilt*(t - 0.5) - th*Math.sin(t*Math.PI)*(0.7 + 0.3*Math.sin(t*17))); } for (let k = 20; k >= 0; k--){ const t = k/20; x.lineTo(cx + du + (t - 0.5)*len, cy + tilt*(t - 0.5) + th*0.6*Math.sin(t*Math.PI)); } x.fill(); }
    x.globalAlpha = 1;
  }
  const cu = s.cumulus;
  if (cu){
    const CR = rng(cu.seed || 11), list = [];
    for (let i = 0; i < cu.count; i++) list.push(HZ*(cu.lo + Math.pow(CR(), 0.7)*(cu.hi - cu.lo)));
    list.sort((a, b) => a - b);                                                     // the far ones, low and small, go on last
    for (const foot of list){
      const t = foot/HZ, sz = (cu.size || 90)*(1.5 - t)*(0.7 + CR()*0.8), cx = CR()*W, wide = sz*(1.8 + CR()*1.6), puffs = [];
      if ((s.worlds || []).some(p => { const px = azToU(p.az)*W, d = Math.abs(((cx - px + W*1.5) % W) - W/2), py = (0.5 - p.el/Math.PI)*H; return d < p.r*2 + wide*0.45 && foot < py + p.r*2.2; })) continue;   // (a world in the sky keeps its face clear)
      const d0 = Math.atan2(Math.sin((su - cx)/W*Math.PI*2), Math.cos((su - cx)/W*Math.PI*2)), lx = Math.max(-1, Math.min(1, d0))*0.24;   // which side the sun lights
      for (let k = 0; k < 13; k++){ const u = (k + 0.5)/13*2 - 1, env = Math.pow(1 - u*u, 0.7), q = sz*(0.2 + 0.24*env*(0.6 + CR()*0.8)); puffs.push([u*wide*0.5, -env*sz*(0.25 + CR()*0.45), q]); }
      for (const du of [-W, 0, W]){
        if (cx + du + wide < 0 || cx + du - wide > W) continue;
        x.save(); x.beginPath(); x.rect(0, 0, W, foot + sz*0.02); x.clip();           // a flat foot
        for (const [col, ox, oy, f] of [[cu.rim ?? cu.shade, 0, 0, 1.06], [cu.shade, 0, 0, 1], [cu.mid, lx*0.55, -0.16, 0.9], [cu.lit, lx, -0.32, 0.72]]){
          x.fillStyle = css(mix(col, s.horizon, Math.max(0, t - 0.55)*1.1)); x.beginPath();   // (nearer the horizon, more air in front)
          for (const [px, py, q] of puffs){ const X0 = cx + du + px + ox*q, Y0 = foot + py + oy*q; x.moveTo(X0 + q*f, Y0); x.arc(X0, Y0, q*f, 0, 7); }
          x.fill();
        }
        x.restore();
      }
    }
  }
  for (const r of s.ridges || []){
    const RR = rng(r.seed || 3), steps = 90, hs = []; for (let i = 0; i < steps; i++) hs.push(RR());
    x.fillStyle = css(r.color); x.beginPath(); x.moveTo(0, HZ + 12);
    for (let i = 0; i <= steps; i++){ const a = hs[i % steps], h = a < 0.45 ? 0.12 + a*0.3 : 0.55 + a*0.45, u0 = i/steps*W; x.lineTo(u0 - 5, HZ - h*r.h*HZ); x.lineTo(u0 + W/steps*0.72, HZ - h*r.h*HZ*(0.94 + a*0.06)); }   // tablelands: flat tops, steep sides
    x.lineTo(W, HZ + 12); x.fill();
  }
  return tex(c);
}
function blob(x, cx, cy, len, th, R){
  x.beginPath();
  const n = 5;
  for (let i = 0; i < n; i++){
    const px = cx - len/2 + (i + 0.5) * len/n, rr = th * (0.7 + R()*0.6) * (i === 0 || i === n-1 ? 0.75 : 1);
    x.ellipse(px, cy, len/n*0.85, rr, 0, 0, 7);
  }
  x.fill();
}

/* ---------- FLOORS ----------
   f: { kind: flagstone|sand|basalt|deck|parquet|ash|snow|ice|grass, base, line, hi, glow, seed }. One 512px tile = 9 world units. */
export function paintFloor(f){
  const N = 512;
  const c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d');
  const R = rng(f.seed || 5);
  const base = f.base, line = f.line ?? shade(base, 0.62), hi = f.hi ?? shade(base, 1.18);
  x.fillStyle = css(base); x.fillRect(0, 0, N, N);
  // draw fn at the 9 wrap offsets so shapes crossing an edge tile seamlessly
  const wrap = fn => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]){ x.save(); x.translate(dx, dy); fn(); x.restore(); } };
  const speckle = (n, a, b) => { for (let i = 0; i < n; i++){ x.fillStyle = R() < 0.5 ? a : b; x.fillRect(R()*N, R()*N, 1 + R()*2, 1 + R()*2); } };
  // random shapes are rolled ONCE, then stroked at every wrap offset (rolling inside wrap() would break the tiling)
  const crack = (px, py, steps, len) => { const p = [[px, py]]; let h = R()*Math.PI*2; for (let j = 0; j < steps; j++){ h += (R()-0.5)*1.4; const l = len*(0.4 + R()*0.5); px += Math.cos(h)*l; py += Math.sin(h)*l; p.push([px, py]); } return p; };   // a heading that wanders, so cracks run instead of scribbling
  const stroke = p => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
  const fill = p => { x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.fill(); };
  const crackPath = (px, py, steps, len) => { const p = crack(px, py, steps, len); return () => stroke(p); };

  if (f.kind === 'flagstone'){
    // offset rows of big slabs; a few slabs a shade lighter or darker; grout in a dark line
    const rows = 4;
    for (let r = 0; r < rows; r++){
      const h = N/rows, off = (r % 2) * N/6;
      let u = -off;
      while (u < N){
        const w = N/3 * (0.7 + R()*0.6);
        const k = R();
        x.fillStyle = css(k < 0.2 ? hi : k > 0.82 ? shade(base, 0.86) : base);
        wrap(() => x.fillRect(u, r*h, w, h));
        x.strokeStyle = css(line); x.lineWidth = 4;
        wrap(() => x.strokeRect(u, r*h, w, h));
        u += w;
      }
    }
    x.strokeStyle = css(shade(line, 1.1)); x.lineWidth = 1.5;
    for (let i = 0; i < 8; i++) { const d = crackPath(R()*N, R()*N, 3, 50); wrap(d); }
    speckle(900, 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.07)');
  } else if (f.kind === 'sand'){
    // wind ripples: long wavy strokes in a light and a dark tone
    for (let i = 0; i < 26; i++){
      const y0 = R()*N, amp = 6 + R()*8, ph = R()*6, len = 120 + R()*240, x0 = R()*N;
      x.strokeStyle = css(i % 3 === 0 ? line : hi); x.lineWidth = i % 3 === 0 ? 2.5 : 3.5;
      wrap(() => { x.beginPath(); for (let u = 0; u <= len; u += 6){ const px = x0 + u, py = y0 + Math.sin(u/40 + ph)*amp; u ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); });
    }
    for (let i = 0; i < 10; i++){ x.fillStyle = css(shade(base, 0.94)); const px = R()*N, py = R()*N, r = 10 + R()*24; wrap(() => { x.beginPath(); x.ellipse(px, py, r*3.2, r*0.42, 0, 0, 7); x.fill(); }); }   // long wind scours along the ripples
    speckle(1400, 'rgba(255,240,210,0.06)', 'rgba(60,30,0,0.06)');
  } else if (f.kind === 'salt'){
    // a salt pan: plates of crust with raised pale rims and a dark crack between, half buried in drifted sand
    const n = 62, px = [], py = [], v = [];
    for (let i = 0; i < n; i++){ px.push(R()*N); py.push(R()*N); v.push(R()); }
    const img = x.getImageData(0, 0, N, N), d = img.data, B = new THREE.Color(base), Hc = new THREE.Color(hi), Lc = new THREE.Color(line);
    const b8 = [B, Hc, Lc].map(q => { const h = q.getHex(); return [h >> 16 & 255, h >> 8 & 255, h & 255]; });
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){
      const wi = i + Math.sin(j / N * Math.PI * 12) * 6 + Math.sin(j / N * Math.PI * 34) * 2, wj = j + Math.sin(i / N * Math.PI * 10) * 6 + Math.sin(i / N * Math.PI * 38) * 2;
      let d1 = 1e9, d2 = 1e9, id = 0;
      for (let q = 0; q < n; q++){
        let ax = Math.abs(wi - px[q]), ay = Math.abs(wj - py[q]); if (ax > N/2) ax = Math.abs(N - ax); if (ay > N/2) ay = Math.abs(N - ay);
        const e = ax*ax + ay*ay; if (e < d1){ d2 = d1; d1 = e; id = q; } else if (e < d2) d2 = e;
      }
      const edge = Math.sqrt(d2) - Math.sqrt(d1), o = (j*N + i)*4;
      const bury = 0.5 + 0.5*Math.sin(i/N*Math.PI*2 + 1.1)*Math.sin(j/N*Math.PI*2 + Math.sin(i/N*Math.PI*4)*0.8);   // where the sand lies over it
      const rim = Math.max(0, 1 - Math.abs(edge - 9)/7) * 0.55 * bury, cr = edge < 2.6 ? 0.55 * bury : 0, k = 1 + (v[id] - 0.5) * 0.09 * bury;
      for (let c3 = 0; c3 < 3; c3++) d[o+c3] = ((b8[0][c3] + (b8[1][c3] - b8[0][c3])*rim) * (1 - cr) + b8[2][c3]*cr) * k;
    }
    x.putImageData(img, 0, 0);
    for (let i = 0; i < 12; i++){ const y0 = R()*N, amp = 5 + R()*6, ph = R()*6, len = 90 + R()*150, x0 = R()*N; x.strokeStyle = css(i % 2 ? hi : shade(base, 0.88)); x.lineWidth = 3; wrap(() => { x.beginPath(); for (let u = 0; u <= len; u += 6) x.lineTo(x0 + u, y0 + Math.sin(u/36 + ph)*amp); x.stroke(); }); }
    speckle(900, 'rgba(255,250,235,0.1)', 'rgba(70,40,30,0.08)');
  } else if (f.kind === 'basalt' || f.kind === 'ash'){
    // polygonal plates split by cracks; basalt cracks glow (lava), ash cracks are just dark
    for (let i = 0; i < 18; i++){ x.fillStyle = css(R() < 0.5 ? shade(base, 0.86) : shade(base, 1.1)); const px = R()*N, py = R()*N, r = 30 + R()*50, p = []; for (let k = 0; k < 6; k++){ const a = k/6*Math.PI*2 + R()*0.4, rr = r*(0.7+R()*0.4); p.push([px + Math.cos(a)*rr, py + Math.sin(a)*rr]); } wrap(() => fill(p)); }
    const glow = f.kind === 'basalt' && f.glow;
    for (let i = 0; i < 12; i++){
      const p = crack(R()*N, R()*N, 9, 46), lit = glow && R() < 0.55;
      if (lit){ x.strokeStyle = css(line); x.lineWidth = 7; wrap(() => stroke(p)); }   // a dark lip around the glowing seam
      x.strokeStyle = css(lit ? glow : line); x.lineWidth = lit ? 2.5 : 3;
      wrap(() => stroke(p));
    }
    speckle(1600, 'rgba(255,255,255,0.04)', 'rgba(0,0,0,0.1)');
  } else if (f.kind === 'deck'){
    // metal deck plates with seams, rivets and a few hazard stripes
    const P = N/4;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++){
      x.fillStyle = css((i + j) % 2 ? base : shade(base, 1.07)); x.fillRect(i*P, j*P, P, P);
      x.strokeStyle = css(line); x.lineWidth = 4; x.strokeRect(i*P, j*P, P, P);
      x.fillStyle = css(shade(line, 0.8));
      for (const [a, b] of [[8,8],[P-8,8],[8,P-8],[P-8,P-8]]){ x.beginPath(); x.arc(i*P+a, j*P+b, 3, 0, 7); x.fill(); }
    }
    if (f.stripe){
      const j = Math.floor(R()*4);
      x.save(); x.beginPath(); x.rect(0, j*P + P*0.4, N, P*0.2); x.clip();
      for (let u = -N; u < N*2; u += 28){ x.fillStyle = css(f.stripe); x.beginPath(); x.moveTo(u, j*P+P*0.4); x.lineTo(u+14, j*P+P*0.4); x.lineTo(u+14+P*0.2, j*P+P*0.6); x.lineTo(u+P*0.2, j*P+P*0.6); x.fill(); }
      x.restore();
    }
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 2;
    for (let i = 0; i < 10; i++) { const d = crackPath(R()*N, R()*N, 2, 40); wrap(d); }
    speckle(1200, 'rgba(255,255,255,0.04)', 'rgba(0,0,0,0.08)');
  } else if (f.kind === 'parquet'){
    // long polished floorboards in staggered runs, each board a shade off its neighbours, with a fine grain
    const rows = 8, h = N/rows;
    for (let r = 0; r < rows; r++){
      let u = -R()*N/2;
      while (u < N){
        const w = N/2 * (0.6 + R()*0.7), k = R();
        x.fillStyle = css(k < 0.3 ? hi : k > 0.75 ? shade(base, 0.88) : base);
        wrap(() => x.fillRect(u, r*h, w, h));
        x.strokeStyle = css(line); x.lineWidth = 2.5;
        wrap(() => x.strokeRect(u, r*h, w, h));
        x.strokeStyle = 'rgba(0,0,0,0.12)'; x.lineWidth = 1;
        for (let g = 0; g < 3; g++){ const gy = r*h + h*(0.25 + R()*0.5), dy = (R()-0.5)*3, u0 = u; wrap(() => { x.beginPath(); x.moveTo(u0 + 6, gy); x.lineTo(u0 + w - 6, gy + dy); x.stroke(); }); }
        u += w;
      }
    }
    speckle(700, 'rgba(255,230,200,0.05)', 'rgba(0,0,0,0.06)');
  } else if (f.kind === 'grass' && f.meadow){
    // Tython's footpaths are cut through soft soil and fine ground cover.
    // Dappled washes and blades share the existing 512px floor tile; the
    // silhouette of the old large oval brush marks does not travel with it.
    for (let i = 0; i < 35; i++){
      const px = R()*N, py = R()*N, r = 13 + R()*79, rot = R()*Math.PI;
      const col = css(i % 4 === 0 ? line : i % 3 === 0 ? hi : shade(base, .91 + R() * .18));
      wrap(() => {
        x.save(); x.translate(px,py); x.rotate(rot); x.scale(1,.58 + (i % 5) * .09);
        const g = x.createRadialGradient(0,0,1,0,0,r);
        g.addColorStop(0,col+'5a'); g.addColorStop(.5,col+'3c'); g.addColorStop(.82,col+'15'); g.addColorStop(1,col+'00');
        x.fillStyle = g; x.fillRect(-r,-r,r*2,r*2); x.restore();
      });
    }
    for (let i = 0; i < 1470; i++){
      const px = R()*N, py = R()*N, k = R(), l = 1.9 + R()*4.8, slant = (R()-.31)*l*.75;
      x.strokeStyle = css(k < .49 ? line : k < .9 ? hi : shade(base,1.3)) + (k < .84 ? '57' : '40');
      x.lineWidth = .8 + R()*.7;
      x.beginPath(); x.moveTo(px,py); x.quadraticCurveTo(px+slant*.38,py-l*.58,px+slant,py-l); x.stroke();
    }
    speckle(1150,'rgba(247,225,167,0.06)','rgba(26,36,10,0.10)');
  } else if (f.kind === 'grass'){
    // a sea of grass: big soft patches a shade off the base, then short blade strokes leaning with the wind
    for (let i = 0; i < 22; i++){ x.fillStyle = css(R() < 0.5 ? hi : shade(base, 0.88)); const px = R()*N, py = R()*N, r = 24 + R()*60, rot = R()*0.8; wrap(() => { x.beginPath(); x.ellipse(px, py, r*1.6, r*0.8, rot, 0, 7); x.fill(); }); }
    for (let i = 0; i < 900; i++){
      const px = R()*N, py = R()*N, l = 5 + R()*7, lean = 0.5 + R()*0.6, k = R();
      x.strokeStyle = css(k < 0.4 ? line : k < 0.7 ? hi : shade(base, 1.32)); x.lineWidth = 1.4;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + l*lean*0.5, py - l); x.stroke();
    }
    for (let i = 0; i < 6; i++){ x.fillStyle = css(shade(base, 0.8)); const px = R()*N, py = R()*N, r = 6 + R()*8; wrap(() => { x.beginPath(); x.ellipse(px, py, r*1.4, r*0.7, R(), 0, 7); x.fill(); }); }   // bare earth
    speckle(900, 'rgba(255,250,200,0.05)', 'rgba(20,30,0,0.08)');
  } else if (f.kind === 'snow' || f.kind === 'ice'){
    // wind-packed drifts: long tapering tongues all lying with the wind (one heading per tile), a lit crest along
    // the windward side of each, so the snow reads as blown rather than spotted; ice gets white crack lines
    const wind = R() * Math.PI, cw = Math.cos(wind), sw = Math.sin(wind);
    const tongue = (px, py, len, th, bend) => { const p = []; for (let k = 0; k <= 12; k++){ const t = k/12, w = th * Math.sin(Math.PI * Math.pow(t, 0.7)), u = (t - 0.5) * len, v = bend * (t - 0.5) * (t - 0.5) * len * 0.3; p.push([px + cw*u - sw*(v + w), py + sw*u + cw*(v + w)]); } for (let k = 12; k >= 0; k--){ const t = k/12, w = th * 0.6 * Math.sin(Math.PI * Math.pow(t, 0.7)), u = (t - 0.5) * len, v = bend * (t - 0.5) * (t - 0.5) * len * 0.3; p.push([px + cw*u - sw*(v - w), py + sw*u + cw*(v - w)]); } return p; };
    for (let i = 0; i < 14; i++){
      const px = R()*N, py = R()*N, len = 140 + R()*220, th = 7 + R()*13, bend = R() - 0.5;
      const body = tongue(px, py, len, th, bend), crest = tongue(px - sw*th*0.55, py + cw*th*0.55, len*0.82, th*0.32, bend);
      x.fillStyle = css(R() < 0.35 ? shade(base, 0.94) : mix(base, hi, 0.6)); wrap(() => fill(body));
      x.fillStyle = css(hi); wrap(() => fill(crest));
    }
    if (f.kind === 'ice'){
      x.strokeStyle = css(hi); x.lineWidth = 2;
      for (let i = 0; i < 14; i++) { const d = crackPath(R()*N, R()*N, 4, 70); wrap(d); }
    }
    x.strokeStyle = css(line); x.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { const d = crackPath(R()*N, R()*N, 3, 40); wrap(d); }
    speckle(800, 'rgba(255,255,255,0.12)', 'rgba(40,60,90,0.06)');
  }
  return tex(c, true);
}

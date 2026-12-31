// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ZONE MAP'S ART: an open zone's streets drawn once as a flat, inked plan (a canvas, north up), which the corner
// minimap and the full map both cut from (ui/zone-map.js). Nothing here is per zone: it reads the zone's PLAN
// (world/zones/<zone>-plan.js, every piece as plain data) and draws each piece's FOOTPRINT from its solids, the same
// collision the streets are built on (world/zones/zone-kit.js KINDS), so a new zone, or a new kind of piece, maps itself.
//
//   · the ground is the street: open sand where you can walk, every solid on it a block of roof, shaded by how tall it
//     stands (a low step barely shows, a tower reads dark), ringed in ink like the models;
//   · a few kinds paint the ground under them as well (the cistern's water, the landing pad, the garrison's yard), from
//     MAP_GROUND below;
//   · the full map adds the districts' borders (opts.districts).
// Colours come from the zone's world palette (data/worlds.js ZONE_WORLDS · pal) where it has one.

import { KINDS as CITY_KINDS } from '../world/zones/zone-kit.js';
import { WILD_KINDS } from '../world/zones/tython-kit.js';
import { ORVANE_KINDS, mesaFoot, mesaSeed } from '../world/zones/orvane-kit.js';
import { KESH_KINDS } from '../world/zones/kesh-kit.js';
import { KHELDAR_KINDS } from '../world/zones/kheldar-kit.js';
import { THANE_KINDS, bridgeLay, ropeLay, stairLay } from '../world/zones/thane-kit.js';
import { DECKS } from '../data/zone-thane.js';
import { TESSARIL_KINDS, faceLay, walkLay } from '../world/zones/tessaril-kit.js';
import { VELL_KINDS } from '../world/zones/vell-kit.js';
import { VORRAN_KINDS } from '../world/zones/vorran-kit.js';
import { JAKKU_KINDS } from '../world/zones/jakku-kit.js';
import { BELLS, BRIDGE, CORE, HER as STEAD, HOLD, RED, RIBS, ROPES as LINES, SHIFT, sandAt, wide, deep, midX } from '../data/zone-jakku.js';
import { CUT, DECKS as HER_DECKS, CRANES, GANTRY, HER, HOUSE, LIFTS as LOADS, OLD, ROADS as YARD_ROADS, STAIRS as HER_STAIRS, TOWER, pickOf, taper } from '../data/zone-vorran.js';
import { FLOORS as SEA_FLOORS, HARBOUR, LIGHT as SEA_LIGHT, MOORINGS, RAMPS as SEA_RAMPS, STACKS, TEETH, crownY, homeward } from '../data/zone-vell.js';
import { EDGES as WELL_EDGES, RAMP as WELL_RAMP, liftLay, rampLay, sideAt } from '../data/zone-tessaril.js';
import { rockIn } from '../data/zone-kesh.js';
import { ZONE_WORLDS } from '../data/worlds.js';

export const MAP_ART = {
  ppm: 4,          // canvas pixels per metre
  most: 2048,      // …and pixels across at most: a country gets fewer to the metre
  margin: 10,      // m of ground drawn round the zone's square
  skipOver: 2,     // a solid that starts this high (an awning, a dome's drum) is overhead, not a footprint
};

const KINDS = { ...CITY_KINDS, ...WILD_KINDS, ...ORVANE_KINDS, ...KESH_KINDS, ...KHELDAR_KINDS, ...THANE_KINDS, ...TESSARIL_KINDS, ...VELL_KINDS, ...VORRAN_KINDS, ...JAKKU_KINDS };
const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const mix = (a, b, t) => { const A = [a >> 16 & 255, a >> 8 & 255, a & 255], B = [b >> 16 & 255, b >> 8 & 255, b & 255];
  return (A.map((v, i) => Math.round(v + (B[i] - v) * t)).reduce((s, v) => (s << 8) | v, 0)) >>> 0; };

const HIGH = '#c9925a';
// the ground a kind of piece paints under itself (drawn before any footprint)
const MAP_GROUND = {
  cistern: (c, p, C) => { rect(c, p.x0 + 3, p.z0 + 3, p.x1 - 3, p.z1 - 3, C.water, C.ink, 1.5); },
  garrison: (c, p, C) => { rect(c, p.x0, p.z0, p.x1, p.z1, C.yard, null); },
  pad: (c, p, C) => { circle(c, p.x, p.z, p.r, C.pad, C.ink, 1.5); circle(c, p.x, p.z, p.r * 0.55, null, C.padRing, 2); },
  rails: (c, p, C) => { c.strokeStyle = C.ink; c.lineWidth = 1.5; c.setLineDash([4, 3]); c.beginPath();
    if (p.alongX){ c.moveTo(p.x - p.len / 2, p.z); c.lineTo(p.x + p.len / 2, p.z); } else { c.moveTo(p.x, p.z - p.len / 2); c.lineTo(p.x, p.z + p.len / 2); }
    c.stroke(); c.setLineDash([]); },
  lake: (c, p, C) => { c.beginPath(); c.ellipse(p.x, p.z, p.a, p.b, 0, 0, Math.PI * 2); paint(c, C.water, C.ink, 1.5); },
  river: (c, p, C) => { line(c, p.to ? [...p.pts, p.to] : p.pts, C.water, p.w * 2); },
  mesa: (c, p, C) => { const f = mesaFoot(mesaSeed(p)); for (const [k, col] of [[1.12, C.rock], [0.8, C.top]]){ c.beginPath(); for (let i = 0; i < 48; i++){ const a = i / 24 * Math.PI, r = p.r * f(a) * k; c[i ? 'lineTo' : 'moveTo'](p.x + Math.cos(a) * r, p.z + Math.sin(a) * r); } c.closePath(); paint(c, col, C.ink, 1.6); } },
  hill: (c, p, C) => { c.globalAlpha = 0.35; c.beginPath(); c.ellipse(p.x, p.z, p.a * 0.8, p.b * 0.8, 0, 0, Math.PI * 2); paint(c, C.low, null); c.globalAlpha = 1; },
  // Kesh's rock and its sea, read off the canyons themselves: two metres to a dot, the edge inked
  canyons: (c, p, C) => { const s = 2, H = 250; for (let z = -H; z < H; z += s) for (let x = -H; x < H; x += s){ const d = rockIn(x + 1, z + 1); if (d <= 0){ if (z > -208) continue; c.fillStyle = C.water; } else c.fillStyle = d < 2.2 ? C.ink : d < 8 ? C.top : C.rock; c.fillRect(x, z, s + 0.2, s + 0.2); } },
  brine: (c, p, C) => { rect(c, p.x0, p.z0, p.x1, p.z1, p.col || C.water, C.ink, 0.8); },
  // Thane's high road: the bridges as they hang, the long ropes dotted, a deck round each tree and the stairs up to it
  highroad: (c, p, C) => {
    for (const b of bridgeLay){ const l = [[b.a.x, b.a.z], [b.b.x, b.b.z]]; line(c, l, C.ink, 3.4); line(c, l, HIGH, 2.4); }
    c.setLineDash([0.1, 4]); for (const r of ropeLay) line(c, [[r.A[0], r.A[2]], [r.B[0], r.B[2]]], C.ink, 1.5); c.setLineDash([]);
    for (const s of stairLay) line(c, s.steps.map(q => [q[0], q[2]]), C.ink, 1.6); for (const d of DECKS) circle(c, d.x, d.z, d.R, HIGH, C.ink, 1.5);
  },
  // the well of Tessaril: each step darker than the one above it, the faces inked, the ramps and the fallen corner pale, the walks dotted, a mark at each lift
  thewell: (c, p, C) => {
    const deep = ['#0c1226', '#2c3556', '#3e496e', '#525e86']; for (let i = 3; i >= 0; i--){ const E = WELL_EDGES[i]; rect(c, -E, -E, E, E, deep[i], null); }
    for (let k = 0; k < 9; k++){ const u = 118 + k * 9; c.globalAlpha = 0.5; circle(c, -u, -u, 20 - k * 0.6, k % 2 ? '#7884a8' : '#6b779c', null); } c.globalAlpha = 1;
    for (const f of faceLay) if (!f.broken) line(c, [sideAt(f.s, WELL_EDGES[f.i] + 0.6, f.a), sideAt(f.s, WELL_EDGES[f.i] + 0.6, f.b)], C.ink, 1.8);
    for (const r of rampLay){ line(c, [r.foot, r.head], C.ink, WELL_RAMP.w * 2 + 1.6); c.lineCap = 'butt'; c.strokeStyle = '#8c98bc'; c.lineWidth = WELL_RAMP.w * 2 - 1; c.beginPath(); c.moveTo(...r.foot); c.lineTo(...r.head); c.stroke(); }
    c.setLineDash([2.4, 2.4]); for (const w of walkLay){ c.lineCap = 'butt'; c.strokeStyle = '#aab6da'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(...sideAt(w.s, WELL_EDGES[w.i] - 3, w.a)); c.lineTo(...sideAt(w.s, WELL_EDGES[w.i] - 3, w.b)); c.stroke(); } c.setLineDash([]);
    rect(c, -13, -13, 13, 13, deep[1], C.ink, 1.5); circle(c, 0, 0, 9, '#e8f2ff', C.ink, 2); for (const l of liftLay) circle(c, l.foot[0], l.foot[1], 1.8, '#9ae0ff', C.ink, 1);
  },
  // the storm sea of Vell: rows of water, the rocks, the ring, each place as its floors are cut, a small mark at every mooring
  stormsea: (c, p, C) => {
    rect(c, -490, -490, 490, 490, '#1c4650', null); c.globalAlpha = 0.5; for (let z = -480; z < 490; z += 17){ const l = []; for (let x = -486; x <= 486; x += 6) l.push([x, z + Math.sin(x * 0.03 + z) * 2.4 + Math.sin(x * 0.011) * 5]); c.setLineDash([26 + z % 7 * 3, 18]); line(c, l, '#2f6a70', 1.3); } c.setLineDash([]); c.globalAlpha = 1;
    for (let z = 40; z < 340; z += 2) for (let x = 90; x < 390; x += 2){ const h = crownY(x + 1, z + 1); if (h > 0){ c.fillStyle = h < 14 ? C.ink : h > 30 ? C.top : C.rock; c.fillRect(x, z, 2.2, 2.2); } }
    for (const [x, z, r] of [...TEETH, ...STACKS]) circle(c, x, z, r, C.rock, C.ink, 1.6); c.beginPath(); c.moveTo(-17, 18); c.lineTo(-17, -78); c.quadraticCurveTo(-14, -104, 0, -112); c.quadraticCurveTo(14, -104, 17, -78); c.lineTo(17, 18); c.closePath(); paint(c, '#59666c', C.ink, 2);
    const hers = (f) => f.place !== 'gallows' || HARBOUR.at === 'anchor' ? f : HARBOUR.at === 'home' ? { ...f, x0: 240 - f.x1, z0: 124 - f.z1, x1: 240 - f.x0, z1: 124 - f.z0 } : null;   // (she may have gone home: game/vell-ship.js)
    for (const f of [...SEA_FLOORS].sort((a, b) => a.y - b.y).map(hers)) if (f) rect(c, f.x0, f.z0, f.x1, f.z1, { stone: C.ground, wood: '#8a7258', hull: '#7b898d', deck: '#66747a', imp: '#a4adad', wreck: '#94563a', rock: '#a39c84' }[f.face], C.ink, 1.4); for (const r of SEA_RAMPS.map(hers)) if (r) rect(c, r.x0, r.z0, r.x1, r.z1, '#d8d2bc', C.ink, 0.8);
    circle(c, SEA_LIGHT.x, SEA_LIGHT.z, SEA_LIGHT.r, '#e8e4d4', C.ink, 2); for (const m of MOORINGS) circle(c, m.x, m.z, 2, '#ffdf9c', C.ink, 1);
  },
  // Vorran: the ship from above, floor under floor at her open end, the gantries across her, the way each crane goes round, a mark where you step on
  shipyard: (c, p, C) => {
    for (const [l, w] of YARD_ROADS) line(c, l, C.road, w * 2); rect(c, OLD.x - OLD.hx, OLD.z - OLD.hz, OLD.x + OLD.hx, OLD.z + OLD.hz, '#8a7a6c', C.ink, 1.8); rect(c, TOWER.x0, TOWER.z0, TOWER.x1, TOWER.z1, '#a07c50', C.ink, 1.2);
    const tone = { a: '#8c9498', b: '#a4acb0', c: '#b8bec0', t: '#ccd0d0' }; const north = HER.at === 'whole' ? -190 : CUT; for (const d of HER_DECKS){ const l = []; for (let z = d.z1; z > Math.max(d.z0, north); z -= 4) l.push([d.w * taper(z), z]); c.beginPath(); l.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](x, z)); l.reverse().forEach(([x, z]) => c.lineTo(-x, z)); c.closePath(); paint(c, tone[d.id], C.ink, 1.6); }
    for (const s of HER_STAIRS.slice(0, north < CUT ? 4 : 3)) rect(c, s.x - s.w, Math.min(s.za, s.zb), s.x + s.w, Math.max(s.za, s.zb), '#e8dcb8', C.ink, 0.8); if (north < CUT) rect(c, -HOUSE.x, HOUSE.z0, HOUSE.x, HOUSE.z1, '#7c868c', C.ink, 1.8); c.globalAlpha = 0.75; for (const z of GANTRY.at) line(c, [[-GANTRY.x, z], [GANTRY.x, z]], '#44525e', 1.6); c.globalAlpha = 1;
    for (const k of CRANES){ c.setLineDash([3, 3]); c.strokeStyle = '#b87418'; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i <= 24; i++){ const a = k.a0 + (k.a1 - k.a0) * i / 24; c[i ? 'lineTo' : 'moveTo'](k.x + Math.sin(a) * k.r, k.z + Math.cos(a) * k.r); } c.stroke(); c.setLineDash([]); circle(c, k.x, k.z, 3, '#d89a34', C.ink, 1.6); } for (const k of LOADS) if (north < CUT || k.z !== -49) circle(c, ...pickOf(k), 2.6, '#ffdf9c', C.ink, 1.2);
  },
  // Jakku: the dunes as they lie now, light on the side the wind comes from, and the wrecks: the cruiser from above with her shadow, the hold, the core, the ribs, the red one when it is there
  graves: (c, p, C) => {
    for (let z = -358; z < 360; z += 4) for (let x = -358; x < 360; x += 4){ const h = sandAt(x, z), d = sandAt(x + 3, z) - sandAt(x - 3, z); if (h < 0.4) continue; c.globalAlpha = Math.min(0.5, h * 0.05 + 0.08); c.fillStyle = d > 0.1 ? '#fff0cc' : d < -0.5 ? '#94603c' : '#d8a874'; c.fillRect(x - 2, z - 2, 4.3, 4.3); } c.globalAlpha = 0.28; c.fillStyle = '#4c3a64'; c.beginPath(); c.moveTo(-18, STEAD.z); c.lineTo(18, STEAD.z); c.lineTo(-24, STEAD.z - 108); c.lineTo(-140, STEAD.z - 108); c.closePath(); c.fill(); c.globalAlpha = 1;
    const cx = midX(STEAD.top), w = wide(STEAD.top), d = deep(STEAD.top); c.beginPath(); [[-w, -d], [w, -d], [w + 16, 0], [w, d], [-w, d], [-w - 16, 0]].forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](cx + x, STEAD.z + z)); c.closePath(); paint(c, '#c2beb0', C.ink, 2); rect(c, midX(BRIDGE.y) - BRIDGE.room[0], STEAD.z + 19, midX(BRIDGE.y) + BRIDGE.room[0], STEAD.z + BRIDGE.room[2], '#a89c94', C.ink, 1.4); for (const [u, v, r] of BELLS) circle(c, cx + u, STEAD.z + v, r, '#5a5654', C.ink, 1.4);
    rect(c, HOLD.x - HOLD.hx, HOLD.z - HOLD.hz, HOLD.x + HOLD.hx, HOLD.z + HOLD.hz, '#b0aca0', C.ink, 2); circle(c, CORE.x, CORE.z, CORE.r, '#a8a498', C.ink, 2); circle(c, CORE.x, CORE.z, CORE.hall, '#5c5654', null); circle(c, CORE.x, CORE.z, 6, '#ffe0a0', null);
    line(c, [[RIBS.x, RIBS.z0], [RIBS.x, RIBS.z1]], C.ink, 5); for (let i = 0; i < RIBS.n; i++){ const z = RIBS.z0 + 4 + i * (RIBS.z1 - RIBS.z0 - 8) / (RIBS.n - 1); line(c, [[RIBS.x - RIBS.w, z], [RIBS.x + RIBS.w, z]], '#7c7e80', 2); }
    if (SHIFT.k > 0.5) rect(c, RED.x - RED.hx, RED.z - RED.hz, RED.x + RED.hx, RED.z + RED.hz, '#a8362c', C.ink, 1.6); for (const r of LINES) if (r.let) circle(c, ...r.foot, 2, '#ffdf9c', C.ink, 1);
  },
  fountain: (c, p, C) => { circle(c, p.x, p.z, p.r * 0.7, C.water, null); },
};

// the canvas works in metres: everything below draws with world x / z (inkPpm: the canvas pixels per metre being drawn at)
let inkPpm = MAP_ART.ppm;
function rect(c, x0, z0, x1, z1, fill, ink, w = 1){ c.beginPath(); c.rect(x0, z0, x1 - x0, z1 - z0); paint(c, fill, ink, w); }
function circle(c, x, z, r, fill, ink, w = 1){ c.beginPath(); c.arc(x, z, r, 0, Math.PI * 2); paint(c, fill, ink, w); }
function line(c, pts, col, w){ c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](x, z)); c.stroke(); }
function paint(c, fill, ink, w){
  if (fill){ c.fillStyle = fill; c.fill(); }
  if (ink){ c.strokeStyle = ink; c.lineWidth = w / inkPpm * 1.2; c.stroke(); }
}

function colours(Z){ const W = ZONE_WORLDS[Z.level.layout] || {}; return mapColours(W.pal || {}, W.outer ?? 0xb08a5e); }
/* the map's inks from a world palette (data/worlds.js pal: stone, roof, rock, water…) and the ground past its edge; the
   area maps (ui/area-map-art.js) colour a mission's or a hub's room with it too */
export function mapColours(pal, ground){
  const stone = pal.stone ?? 0xc29c6e, roof = pal.roof ?? 0x9c5e3a;
  return {
    ink: '#24170d', outside: hex(mix(ground, 0x000000, 0.42)),
    ground: hex(pal.grass ? mix(pal.grass, 0xfff4dc, 0.42) : mix(stone, 0xfff4dc, 0.38)), road: hex(mix(stone, 0xfff4dc, 0.5)),           // the streets: the palest thing on the map
    low: hex(mix(stone, 0xfff4dc, 0.12)),              // a step, a stall, a crate
    mid: hex(mix(stone, roof, 0.3)), high: hex(mix(stone, roof, 0.7)), top: hex(mix(roof, 0x000000, 0.3)),
    rock: hex(pal.rock ?? 0xa07850), water: hex(mix(pal.water ?? 0x3a7a8a, 0x8ad8ff, 0.25)),
    yard: hex(mix(pal.impD ?? 0x5a606a, 0xfff4dc, 0.55)), pad: hex(mix(pal.metal ?? 0x6a6e74, 0xfff4dc, 0.35)), padRing: hex(pal.gold ?? 0xd8b46a),
    border: 'rgba(36,23,13,.5)',
  };
}
const shade = (C, h) => h <= 1.25 ? C.low : h <= 4 ? C.mid : h <= 9 ? C.high : C.top;

/* every footprint in `foot` (solids: world/collision.js shapes), lowest first, so a tower stands over the step at its
   foot. The canvas works in world metres */
export function inkFootprints(c, foot, C, ppm = MAP_ART.ppm){
  inkPpm = ppm;
  foot.sort((a, b) => (a.h || 0) - (b.h || 0));
  for (const s of foot){
    const h = s.h || 0;
    if (s.mound){ c.beginPath(); c.ellipse(s.x, s.z, s.a, s.b, Math.atan2(s.sin || 0, s.cos ?? 1), 0, Math.PI * 2); paint(c, C.rock, C.ink, 1.2); continue; }
    const fill = shade(C, h), w = h <= 1.25 ? 0.8 : 1.6;
    if (s.box) rect(c, s.x - s.hx, s.z - s.hz, s.x + s.hx, s.z + s.hz, fill, C.ink, w);
    else if (s.r) circle(c, s.x, s.z, s.r, fill, C.ink, w);
  }
}
// (a solid that counts as a footprint: not up overhead, not a cloth awning)
export const isFootprint = (s) => !s.land && !((s.y0 || 0) >= MAP_ART.skipOver) && !s.soft;

const cache = new Map();
/* the art for zone Z from its plan ({ pieces }): { canvas, ppm, x0, z0, size } (x0 / z0: the world spot at the canvas's
   top-left corner, in metres). opts.districts: draw their borders (the full map) */
export function zoneMapArt(Z, plan, opts = {}){
  const key = Z.level.layout + (opts.districts ? ':d' : '') + (Z.level.layout === 'zoVell' ? HARBOUR.at : Z.level.layout === 'zoVorran' ? HER.at : Z.level.layout === 'zoJakku' ? 'l' + (SHIFT.k > 0.5 ? 1 : 0) : '');
  if (cache.has(key)) return cache.get(key);
  const { margin } = MAP_ART, half = Z.size / 2 + margin, size = half * 2, ppm = Math.min(MAP_ART.ppm, MAP_ART.most / size);
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.round(size * ppm);
  const c = cv.getContext('2d'), C = colours(Z);
  c.setTransform(ppm, 0, 0, ppm, half * ppm, half * ppm);   // world metres in, the zone's middle at the canvas's middle
  inkPpm = ppm;
  c.fillStyle = C.outside; c.fillRect(-half, -half, size, size);
  c.fillStyle = C.ground; c.fillRect(-Z.size / 2, -Z.size / 2, Z.size, Z.size);
  const pieces = (plan && plan.pieces) || [];
  for (const [l, w] of (plan && plan.roads) || []) line(c, l, C.road, w * 2);   // (open country's paths; a city's streets are the ground itself)
  for (const p of [...pieces, ...((plan && plan.marks) || [])]) if (MAP_GROUND[p.t]) MAP_GROUND[p.t](c, p, C);
  // every footprint, lowest first, so a tower stands over the step at its foot
  const foot = (pieces.length && plan.marks && plan.marks.some(m => m.t === 'canyons') ? [] : (plan && plan.set) || []).filter(s => isFootprint(s) && !(s.buried && SHIFT.k <= 0.5));   // (what the zone put down whole: world/zone-stream.js SETS)
  for (const p of pieces){
    const K = KINDS[p.t]; if (!K || p.t === 'waystone' || p.t === 'mesa' || p.t === 'hill' || p.deck) continue;   // (the waystones are marks, drawn live)
    const out = []; K.solids(p, out);
    if (p.own && p.own === true && HARBOUR.at !== 'anchor'){ if (HARBOUR.at === 'sea') continue; for (const s of out) [s.x, s.z] = homeward(s.x, s.z); }   // (on something that has moved: game/vell-ship.js)
    for (const s of out) if (isFootprint(s)) foot.push(s);
  }
  inkFootprints(c, foot, C, ppm);
  if (opts.districts){
    c.strokeStyle = C.border; c.lineWidth = 1.6 / ppm; c.setLineDash([6 / ppm, 5 / ppm]);
    for (const d of Z.districts){ c.beginPath(); c.rect(d.x0, d.z0, d.x1 - d.x0, d.z1 - d.z0); c.stroke(); }
    c.setLineDash([]);
  }
  const art = { canvas: cv, ppm, x0: -half, z0: -half, size };
  cache.set(key, art);
  return art;
}

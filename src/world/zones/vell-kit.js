// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// VELL'S PIECES (world/zones/vell-plan.js): each kind's collision and its plain mesh, the same shape as zone-kit.js KINDS, and the SIDES of its
// floors (data/zone-vell.js FLOORS): where each has to be walled because the ground drops away or climbs, read off the ground itself, so what you
// walk into and what you see are one list. The painted look of the pieces is zones/vell-look.js; the sea, the ship and the walls are vell-sets.js.

import { box, col } from './zone-kit.js';
import { CROWN, FLOORS, LADDERS, LIGHT, RAMPS, SHIP, SIZE, STACKS, TEETH, dryY, isSea, landY } from '../../data/zone-vell.js';

const STEP = 0.5, IN = 0.5;
/* EVERY SIDE that needs one: { place, face, s (which way it looks: n s e w), a, b (along it), at (the line it stands on), top, low, own (its floor's own height), sea } */
export const sideLay = FLOORS.flatMap(f => ['n', 's', 'w', 'e'].flatMap(s => {
  const al = s === 'n' || s === 's', at = s === 'n' ? f.z0 : s === 's' ? f.z1 : s === 'w' ? f.x0 : f.x1, o = s === 'n' || s === 'w' ? -1 : 1, from = al ? f.x0 : f.z0, to = al ? f.x1 : f.z1, out = []; let cur = null;
  for (let t = from; t < to - 1e-6; t += STEP){
    const m = t + STEP / 2, p = (u) => al ? dryY(m, at + o * u) : dryY(at + o * u, m), inn = p(-0.12), off = p(0.12), sea = off < 0;
    // (somebody else's higher floor lies over this one here: the side is theirs)
    const key = inn > f.y + 0.3 || inn < f.y - 0.3 ? null : off - inn > 0.6 ? 'up' : inn - Math.max(off, 0) > 0.6 && !(sea && f.y < 14) ? 'down' : null;
    if (key && cur && cur.key === key && cur.sea === sea){ cur.b = t + STEP; cur.top = Math.max(cur.top, key === 'up' ? off : f.y); cur.low = Math.min(cur.low, key === 'up' ? f.y : sea ? 3 : off); }
    else if (key){ cur = { key, place: f.place, face: f.face, s, o, al, at, a: t, b: t + STEP, top: key === 'up' ? off : f.y, low: key === 'up' ? f.y : sea ? 3 : off, own: f.y, sea }; out.push(cur); } else cur = null;
  }
  return out;
}));
/* a stretch along a side as a box: its middle and half sizes. u0..u1: from how far inside the line to how far outside it */
export const sideBox = (r, u0, u1, a = r.a, b = r.b) => { const m = r.at + r.o * (u0 + u1) / 2, d = Math.abs(u1 - u0) / 2, c = (a + b) / 2, l = (b - a) / 2; return r.al ? { x: c, z: m, hx: l, hz: d } : { x: m, z: c, hx: d, hz: l }; };
/* …and the rail along the top of the ones you could step off: in lengths, open where a ladder comes up */
export const railLay = sideLay.filter(r => r.key === 'down').flatMap(r => {
  const cuts = LADDERS.filter(l => Math.abs(l.y1 - r.own) < 0.1 && Math.abs((r.al ? l.top[1] : l.top[0]) - r.at) < 4).map(l => (r.al ? l.top[0] : l.top[1])).filter(t => t > r.a && t < r.b).sort((p, q) => p - q), out = []; let a = r.a; for (const t of cuts){ out.push([a, t - 1.1]); a = t + 1.1; } out.push([a, r.b]);
  return out.filter(([p, q]) => q - p > 0.6).map(([p, q]) => ({ ...r, a: p, b: q, ...sideBox(r, -0.36, -0.12, p, q), y: r.own }));
});
/* the two sides of a ramp */
export const rampSides = RAMPS.flatMap(r => { const al = r.d === 'e' || r.d === 'w'; return [0, 1].map(k => al ? { x: (r.x0 + r.x1) / 2, z: k ? r.z1 - 0.2 : r.z0 + 0.2, hx: (r.x1 - r.x0) / 2, hz: 0.2, r } : { x: k ? r.x1 - 0.2 : r.x0 + 0.2, z: (r.z0 + r.z1) / 2, hx: 0.2, hz: (r.z1 - r.z0) / 2, r }); });
/* the foot of the cliffs inside the Crown, where the beach ends */
export const RAIL = 1.05;

/* everything of it that can be stood on, sailed into or walked into */
export function vellSolids(){
  const H = SIZE / 2, out = [{ mound: true, climbable: true, land: landY, water: isSea, x: 0, z: 0, a: H, b: H, r: H * 1.42, cos: 1, sin: 0, base: 0, h: 60 }], M = { hull: 'metal', imp: 'metal', wreck: 'metal', deck: 'metal', stone: 'stone', rock: 'stone', wood: 'wood' };
  const own = (r) => r.place === 'gallows' || (r.r && r.r.place === 'gallows') ? { ship: true } : null;   // (the Gallows' own, which go where she goes: moveShip)
  for (const r of sideLay) out.push({ ...own(r), ...sideBox(r, r.key === 'up' ? 0 : -IN, r.key === 'up' ? 1.2 : 0), h: r.top, box: true, thin: true, matter: M[r.face], side: true });
  for (const r of railLay) out.push({ ...own(r), x: r.x, z: r.z, hx: r.hx, hz: r.hz, h: r.y + RAIL, box: true, thin: true, matter: M[r.face] });
  for (const w of rampSides) out.push({ ...own(w), x: w.x, z: w.z, hx: w.hx, hz: w.hz, h: w.r.y1, box: true, thin: true });
  for (const [x, z, r, h] of [...TEETH, ...STACKS]) out.push({ x, z, r: r * 0.86, h: 10 + h, matter: 'stone' });
  const S = SHIP; for (const [x, z, hx, hz, h] of [...S.blocks, S.house]) out.push({ ship: true, x, z, hx, hz, h: dryY(x, z) + h, box: true, matter: 'metal' });
  const L = LIGHT; out.push({ x: L.x, z: L.z, r: L.r, h: L.h, matter: 'stone' }, { x: L.x, z: L.z, r: L.deckR, y0: L.deck - 0.6, h: L.deck, matter: 'stone' });
  return out;
}

export const VELL_KINDS = {
  /* a pilots' COTTAGE: low, thick, its roof held down with stones on ropes. `f`: the side its door is on */
  cottage: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, 2.7); box(out, p.x, p.z, p.hx, p.hz * 0.55, 3.9); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, 2.7, p.hz, K.M.stone[0]); } },
  /* an UPTURNED boat on trestles */
  hulk: { solids(p, out){ box(out, p.x, p.z, p.al ? 3 : 1.1, p.al ? 1.1 : 3, 1.7); }, mesh(p, K){ K.box(p.x, 0, p.z, p.al ? 2.8 : 1, 1.6, p.al ? 1 : 2.8, K.M.wood); } },
  nets: { solids(p, out){ box(out, p.x, p.z, p.al ? 2.4 : 0.2, p.al ? 0.2 : 2.4, 2.3, { thin: true }); }, mesh(p, K){ K.pic(K.box(p.x, 0, p.z, p.al ? 2.4 : 0.1, 2.2, p.al ? 0.1 : 2.4, K.M.wood)); } },
  /* a LAMP on a post, or on a tall mast (`h`) */
  stormlamp: { solids(p, out){ col(out, p.x, p.z, p.h > 5 ? 0.42 : 0.2, p.h, { thin: p.h <= 5 }); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 0.16, p.h, K.M.metal, 6); } },
  bellpost: { solids(p, out){ for (const s of [-1, 1]) col(out, p.x + s * 1.1, p.z, 0.22, 3.4, { thin: true }); }, mesh(p, K){ for (const s of [-1, 1]) K.cyl(p.x + s * 1.1, 0, p.z, 0.18, 3.4, K.M.wood, 6); } },
  /* a FLOODLIGHT of the Empire's: a lattice mast and a bank of lamps, looking `yaw` */
  flood: { solids(p, out){ box(out, p.x, p.z, 0.7, 0.7, 1); col(out, p.x, p.z, 0.3, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, 0.7, 1, 0.7, K.M.impD); K.cyl(p.x, 1, p.z, 0.26, p.h - 1, K.M.metal, 6); } },
  capstan: { solids(p, out){ col(out, p.x, p.z, 1.5, 1.6); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 1.4, 1.5, K.M.metal, 12); } },
  /* a STORE of the Empire's: a low steel house with a door on `door` */
  steelhouse: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); if (p.top) box(out, p.x + p.top[0], p.z + p.top[1], p.top[2], p.top[3], p.h + p.top[4]); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.imp); if (p.top) K.box(p.x + p.top[0], p.h, p.z + p.top[1], p.top[2], p.top[4], p.top[3], K.M.impD); } },
  jib: { solids(p, out){ box(out, p.x, p.z, 1.2, 1.2, 3); col(out, p.x, p.z, 0.6, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, 1.2, 3, 1.2, K.M.impD); K.cyl(p.x, 3, p.z, 0.5, p.h - 3, K.M.metal, 8); } },
  /* a GUN of the wall's, under its hood: nobody has fired it at anything but weather */
  seagun: { solids(p, out){ col(out, p.x, p.z, 2.3, 2.6); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 2.2, 2.5, K.M.impD, 14); } },
  /* THE GLASS: the storm in a ball, on its stand */
  orrery: { solids(p, out){ col(out, p.x, p.z, 2.5, 1.2); col(out, p.x, p.z, 2, 5); }, mesh(p, K){ K.cyl(p.x, 0, p.z, 2.5, 1.2, K.M.impD, 16); } },
  vanes: { solids(p, out){ box(out, p.x, p.z, 1.6, 1.6, 2); col(out, p.x, p.z, 0.6, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, 1.6, 2, 1.6, K.M.impD); K.cyl(p.x, 2, p.z, 0.5, p.h - 2, K.M.metal, 8); } },
  pilotstone: { solids(p, out){ box(out, p.x, p.z, 0.4, 0.18, 1.1); }, mesh(p, K){ K.box(p.x, 0, p.z, 0.38, 1.05, 0.16, K.M.stoneD); } },
  cabins: { solids(p, out){ box(out, p.x, p.z, p.hx, p.hz, p.h); }, mesh(p, K){ K.box(p.x, 0, p.z, p.hx, p.h, p.hz, K.M.hull); } },   // what stands of a wreck's upper works
  shorerock: { solids(p, out){ col(out, p.x, p.z, p.r * 0.86, p.h); }, mesh(p, K){ K.cyl(p.x, 0, p.z, p.r * 0.85, p.h * 0.95, K.M.rock, 8); } },
};
export { CROWN };

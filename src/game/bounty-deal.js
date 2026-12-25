// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BOUNTY HUNT, DEALT (data/bounties.js, data/bounty-spots.js): from a target and a number comes the whole hunt: what they
// look like, where the three clues lie and what each one says, the tracks between them, where they hide and who is standing
// about there with them. The same number deals the same hunt, so every screen of a party has it without being sent it.
//
// THE CROWD IS A PUZZLE WITH ONE ANSWER: everybody in it shares something with the target, and two of them share two of the
// three things a witness can tell you, so two clues leave two people and only the third settles it.

import { TRAITS, HUNT_TUNE, targetById } from '../data/bounties.js';
import { HUNT_SPOTS } from '../data/bounty-spots.js';
import { ZONES, districtAt } from '../data/zones.js';
import { navNearestOpen, navRoute, navLineClear } from '../enemies/nav.js';

const SKIN = [0xc58c64, 0xe0ac86, 0x8a5536, 0x5a3826, 0xf1c9a5], HAIR = [0x140e0a, 0x6a2c16, 0x85817c, 0xd8d4cc, 0x3a2414];
export const KINDS = Object.keys(TRAITS);   // coat, head, build
export function roller(seed){ let s = (seed * 48271 + 11) % 2147483647 || 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const pickOf = (R, list) => list[Math.floor(R() * list.length) % list.length];
const others = (kind, v) => Object.keys(TRAITS[kind]).filter(k => k !== v);
const open = (x, z, reach = 6) => { const o = { x: 0, z: 0 }; return navNearestOpen(x, z, 0, reach, o) ? o : { x, z }; };

/* ---------- a way through the streets, as a line with a length ---------- */
export function wayOf(ax, az, bx, bz){
  const r = navRoute(ax, az, bx, bz, 0, 60000);
  return r ? lineOf([[ax, az], ...r]) : null;
}
export function lineOf(pts){
  const P = { pts, cum: [0], len: 0 };
  for (let i = 1; i < pts.length; i++){ P.len += Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]); P.cum.push(P.len); }
  return P;
}
export function lineAt(P, d, out = {}){
  d = Math.max(0, Math.min(P.len, d));
  let k = 0; while (k < P.pts.length - 2 && d > P.cum[k + 1]) k++;
  const a = P.pts[k], b = P.pts[Math.min(k + 1, P.pts.length - 1)], L = (P.cum[k + 1] - P.cum[k]) || 1, t = (d - P.cum[k]) / L;
  out.x = a[0] + (b[0] - a[0]) * t; out.z = a[1] + (b[1] - a[1]) * t; out.yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return out;
}
// the nearest spot of it to (x, z): how far along, and how far off
export function lineNear(P, x, z){
  let d = 0, off = Infinity;
  for (let i = 0; i < P.pts.length - 1; i++){
    const [ax, az] = P.pts[i], [bx, bz] = P.pts[i + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), o = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (o < off){ off = o; d = P.cum[i] + t * Math.sqrt(l2); }
  }
  return { d, off };
}

/* ---------- the hunt ---------- */
// → { id, seed, T, look, clues: [{ kind, who, look, what, verb, shape, x, z, face, trait, good, things }], trails: [three ways],
//     hide: { x, z, who }, people: [{ coat, head, build, x, z, yaw, skin, hair, it }] }
export function dealHunt(key, id, seed){
  const T = targetById(id), S = HUNT_SPOTS[key], Z = ZONES[key];
  if (!T || !S) return null;
  const R = roller(seed), H = HUNT_TUNE;
  const look = Object.fromEntries(KINDS.map(k => [k, pickOf(R, Object.keys(TRAITS[k]))]));
  const order = KINDS.slice().sort(() => R() - 0.5);   // which clue tells which
  // THE WAY THERE: each stop a good walk from the last, in another part of the city
  const part = (s) => districtAt(Z, s.at[0], s.at[1]);
  const board = open(...S.board.at), clues = [], trails = [];
  let from = { x: board.x, z: board.z, d: null };
  const step = (list, [lo, hi] = H.leg) => {
    const far = (s) => Math.hypot(s.at[0] - from.x, s.at[1] - from.z) * 1.2;
    const fits = list.filter(s => part(s) !== from.d && far(s) >= lo && far(s) <= hi);
    const tryAll = (fits.length ? fits : list.filter(s => part(s) !== from.d)).map(s => ({ s, k: R() })).sort((a, b) => a.k - b.k).map(o => o.s);
    for (const s of tryAll){
      const p = open(...s.at), way = wayOf(from.x, from.z, p.x, p.z);
      if (!way) continue;
      from = { x: p.x, z: p.z, d: part(s) };
      return { s, p, way };
    }
    return null;
  };
  const left = S.clues.slice();
  for (let i = 0; i < 3; i++){
    // (the first is always somebody to talk to: a hunt starts with a word)
    const got = i ? step(left) : step(left.filter(s => s.kind === 'ask'), H.first); if (!got) return null;
    left.splice(left.indexOf(got.s), 1);
    trails.push(got.way);
    const { s, p } = got, c = { ...s, x: p.x, z: p.z, face: R() * 6.28, trait: order[i], things: [] };
    if (s.kind === 'search'){
      c.good = Math.floor(R() * H.search);
      const a0 = R() * 6.28;
      for (let k = 0; k < H.search; k++){ const a = a0 + k / H.search * 6.28, q = open(p.x + Math.sin(a) * 2.6, p.z + Math.cos(a) * 2.6, 2); c.things.push({ x: q.x, z: q.z, yaw: R() * 6.28 }); }
    }
    clues.push(c);
  }
  const den = step(S.hides); if (!den) return null;
  trails.push(den.way);
  const hide = { x: den.p.x, z: den.p.z, who: den.s.who };
  return { id, seed, key, T, look, order, clues, trails, hide, people: crowd(R, look, hide) };
}
function crowd(R, look, hide){
  const differ = (kinds) => ({ ...look, ...Object.fromEntries(kinds.map(k => [k, pickOf(R, others(k, look[k]))])) });
  // one for each thing they could have in common with the target but for one, then somebody who only has the coat, or the hair
  const list = [{ ...look, it: true }, ...KINDS.map(k => differ([k]))];
  const same = (a, b) => KINDS.every(k => a[k] === b[k]);
  for (let guard = 0; list.length < HUNT_TUNE.crowd && guard < 40; guard++){ const keep = pickOf(R, KINDS), p = differ(KINDS.filter(k => k !== keep)); if (!list.some(o => same(o, p))) list.push(p); }
  const seats = list.map((p, i) => ({ p, k: R(), i })).sort((a, b) => a.k - b.k).map(o => o.p), a0 = R() * 6.28;
  return seats.map((p, i) => {
    const a = a0 + i / seats.length * 6.28 + (R() - 0.5) * 0.4, r = 2.5 + R() * 0.9;
    let q = open(hide.x + Math.sin(a) * r, hide.z + Math.cos(a) * r, 2);
    if (!navLineClear(hide.x, hide.z, q.x, q.z, 0)) q = { x: hide.x + Math.sin(a) * 1.4, z: hide.z + Math.cos(a) * 1.4 };
    return { ...p, x: q.x, z: q.z, yaw: Math.atan2(hide.x - q.x, hide.z - q.z) + (R() - 0.5) * 0.9, skin: pickOf(R, SKIN), hair: pickOf(R, HAIR) };
  });
}
// what somebody in the crowd wears, for the hero model (data/temple-folk.js has the fields)
export function lookFor(p){
  const c = TRAITS.coat[p.coat], h = TRAITS.head[p.head];
  return { parts: { robe: 'outer', waist: 'long', beard: 'none', ...h.parts }, palette: { skin: p.skin, hair: p.hair, robe: c.c, tabard: c.c, tunic: c.t } };
}
// a way out of the hiding place, for the escape: toward another of the places, long enough to be a chase and away from whoever
// is coming ({ x, z } of the nearest hero)
export function wayOut(key, x, z, hero){
  const S = HUNT_SPOTS[key], [lo, hi] = HUNT_TUNE.run;
  const ends = [...S.hides, ...S.clues].map(s => ({ s, d: Math.hypot(s.at[0] - x, s.at[1] - z) * 1.2 })).filter(o => o.d >= lo && o.d <= hi);
  const toward = (s) => hero ? ((s.at[0] - x) * (hero.x - x) + (s.at[1] - z) * (hero.z - z)) / (Math.hypot(s.at[0] - x, s.at[1] - z) * (Math.hypot(hero.x - x, hero.z - z) || 1)) : 0;
  ends.sort((a, b) => (toward(a.s) + Math.random() * 0.7) - (toward(b.s) + Math.random() * 0.7));
  for (const { s } of ends){ const p = open(...s.at), w = wayOf(x, z, p.x, p.z); if (w && w.len <= hi * 1.35) return w; }
  return null;
}

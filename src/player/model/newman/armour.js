// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE ARMOUR OF THE MANDALORIAN AND THE TROOPER ON THE NEW MAN (gunner.js). Their suits, plates, straps and boots were made for the hero before him (model/body.js). Here each of them is
// laid on him once, as its hero is built, whatever it is: an outfit, a prize, one that is made tomorrow. bin/suit.bin (tools/newman) knows for some six thousand points of the old skin where
// they went on his, and how the skin turned on the way. A piece goes where the skin beneath it went, as far off it as it was. What bends (suit, straps, boots) hangs on his joints as his own skin
// does there; a plate stays in one piece and goes with the joint it went with.
//
// Everything here is in the new man's own frame (pose.js): rig units, y up, facing +z, his left at +x, where the old hero's pieces lie the other way round.

import * as THREE from 'three';
import { BODY, fitBody } from '../body.js';

/* the old hero's build that bin/suit.bin was made on: the standard one of both gunners (index.js k.bodyFit). Another build is drawn by his joints (build.js) */
const BUILT = { limb: 1 - 0.12 * 1.8, wide: 1 - 0.08 * 1.6, deep: 1 - 0.12 * 1.1, child: false };
const LAY = { cell: 0.07, soft: 0.022, grow: 0.45, small: 0.11, far: 7, apart: 0.006, under: 0.07 };      // how finely the skin is looked up; how wide a patch of it has a say, and how much wider the further off a piece lies; a piece no bigger than this keeps its shape; how many cells away the skin may be; half the room left between his thighs; how near a plate cloth goes with it
/* which of his joints carry a plate that hung on one of the old hero's: [joint, share] (his own twist up a limb: rig.helpers) */
const ONTO = { hips: [['hips', 1]], torso: [['spine', 1]], chest: [['chest', 1]], head: [['head', 1]],
  sh: [['upperarm', 1]], up1: [['upperarm~0', 1]], up2: [['upperarm~1', 1]], shm: [['upperarm^1', 1]], el: [['forearm', 1]], elm: [['forearm^1', 0.5], ['forearm^2', 0.5]], tw1: [['forearm', 1 / 3], ['forearm~1', 2 / 3]], tw2: [['forearm~1', 2 / 3], ['forearm~2', 1 / 3]], wr: [['hand', 1]],
  hip: [['thigh', 1]], hpm: [['thigh^1', 1]], knee: [['shin', 1]], knm: [['shin^1', 0.5], ['shin^2', 0.5]], ank: [['foot', 1]] };

const plain = n => n.replace(/[.\s]/g, ''), LIMB = /^(arm|leg)([LR])(.+)$/, _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion();
/* trunk 0, his arms 1 and 2, his legs 3 and 4, his head 5 */
const partOf = n => { const m = LIMB.exec(plain(n)); return m ? (m[1] === 'arm' ? 1 : 3) + (m[2] === 'R') : /^(hips|torso|chest)$/.test(n) ? 0 : 5; };
/* a turn and a place as twelve numbers, row by row; and what undoes a sum of such */
const rows = (q, p) => { const e = new THREE.Matrix4().compose(p, q, _w.set(1, 1, 1)).elements; return [e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]]; };
function undo(M, v, out){
  const [a, b, c, x, d, e, f, y, g, h, i, z] = M, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, k = 1 / (a * A + b * B + c * C), p = v.x - x, q = v.y - y, r = v.z - z;
  return out.set(((A * p + (c * h - b * i) * q + (b * f - c * e) * r)) * k, ((B * p + (a * i - c * g) * q + (c * d - a * f) * r)) * k, ((C * p + (b * g - a * h) * q + (a * e - b * d) * r)) * k);
}

/* file: bin/suit.bin; rig: whose joints. Returns { piece(g), skin: where the old skin went, at(p, part): what became of a place on the old hero, stood: his joints as he stands at rest } */
export function makeFitting(file, rig){
  const { of, to, turn, i: carries, w: shares, stood, head } = file.suit, names = BODY.data.joints, parts = names.map(partOf), n = of.length, nj = rig.joints.length, J = Object.fromEntries(rig.joints.map((j, i) => [j.n, i]));
  const ground = fitBody(BODY.data.geo, BODY.data.W, BUILT), P0 = ground.geo.attributes.position, A = new Float32Array(n * 3), G = new Float32Array(n * 6), cells = new Map(), C = LAY.cell, key = (x, y, z) => ((x + 64) * 128 + y + 64) * 128 + z + 64;
  for (let k = 0; k < n; k++){
    _v.fromBufferAttribute(P0, of[k]); for (const [j, w] of ground.weigh(_v.x, _v.y, _v.z)) G[k*6 + parts[j]] += w;
    A[k*3] = -_v.x; A[k*3+1] = _v.y; A[k*3+2] = _v.z; const c = key(Math.round(A[k*3] / C), Math.round(A[k*3+1] / C), Math.round(A[k*3+2] / C)); (cells.get(c) || cells.set(c, []).get(c)).push(k);
  }
  /* his joints as he stands at rest, like the old hero, against the pose he was modelled in */
  const own = [], S = rig.joints.map((j, k) => { own[k] = new THREE.Vector3(...j.t); if (j.p >= 0) own[k].add(own[j.p]); const q = new THREE.Quaternion(stood.q[k*4+1], stood.q[k*4+2], stood.q[k*4+3], stood.q[k*4]), p = new THREE.Vector3().fromArray(stood.p, k * 3); return rows(q, p.clone().sub(own[k].clone().applyQuaternion(q))); });
  const blend = new Array(12).fill(0), home = (v, ws, out) => { blend.fill(0); for (const [j, w] of ws) for (let k = 0; k < 12; k++) blend[k] += S[j][k] * w; return undo(blend, v, out); };
  const H = head, onHead = (p, out) => out.set(H[0]*p.x + H[1]*p.y + H[2]*p.z + H[3], H[4]*p.x + H[5]*p.y + H[6]*p.z + H[7], H[8]*p.x + H[9]*p.y + H[10]*p.z + H[11]);
  const wrist = { L: null, R: null }; for (const s of ['L', 'R']){ const r = BODY.data.rest[names.findIndex(m => plain(m) === `arm${s}wr`)], k = J['hand.' + s]; wrist[s] = new THREE.Vector3().fromArray(stood.p, k * 3).sub(_v.set(-r.x, r.y, r.z)); }

  /* the skin round a place p, which belongs to those parts of him (six shares): [which, how much] */
  const near = [], near_ = (p, g) => {
    const cx = Math.round(p.x / C), cy = Math.round(p.y / C), cz = Math.round(p.z / C), got = []; let best = Infinity, stop = LAY.far;
    for (let r = 0; r <= stop; r++) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++){
      if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== r) continue; const c = cells.get(key(cx + x, cy + y, cz + z)); if (!c) continue;
      for (const k of c){ let same = 0; for (let m = 0; m < 6; m++) same += Math.min(G[k*6+m], g[m]); if (same < 0.35) continue; const d = (A[k*3] - p.x) ** 2 + (A[k*3+1] - p.y) ** 2 + (A[k*3+2] - p.z) ** 2; got.push(k, d, Math.min(1, (same - 0.3) / 0.3)); if (d < best){ best = d; stop = Math.min(stop, Math.ceil((Math.sqrt(d) + 2 * (LAY.soft + LAY.grow * Math.sqrt(d))) / C)); } }
    }
    near.length = 0; const s = 2 * (LAY.soft + LAY.grow * Math.sqrt(best)) ** 2; let all = 0; for (let m = 0; m < got.length; m += 3){ const w = Math.exp((best - got[m+1]) / s) * got[m+2]; if (w > 0.01){ near.push(got[m], w); all += w; } } for (let m = 1; m < near.length; m += 2) near[m] /= all; return near;
  };
  /* where it went, and (round) how things there turned */
  const moved = (p, near, out, round) => {
    out.set(0, 0, 0); if (round) round.set(0, 0, 0, 0);
    for (let m = 0; m < near.length; m += 2){ const k = near[m], w = near[m+1]; _q.set(turn[k*4+1], turn[k*4+2], turn[k*4+3], turn[k*4]); _w.set(p.x - A[k*3], p.y - A[k*3+1], p.z - A[k*3+2]).applyQuaternion(_q); out.x += (to[k*3] + _w.x) * w; out.y += (to[k*3+1] + _w.y) * w; out.z += (to[k*3+2] + _w.z) * w; if (round){ round.x += _q.x * w; round.y += _q.y * w; round.z += _q.z * w; round.w += _q.w * w; } }
    if (round) round.normalize(); return out;
  };
  const four = by => { const top = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4), all = top.reduce((s, e) => s + e[1], 0); return top.map(([j, w]) => [j, w / all]); };
  const asSkin = near => { const by = new Map(); for (let m = 0; m < near.length; m += 2) for (let q = near[m] * 4; q < near[m] * 4 + 4; q++) if (shares[q] > 0) by.set(carries[q], (by.get(carries[q]) || 0) + shares[q] * near[m+1]); return four(by); };
  const onto = names.map(m => { const l = LIMB.exec(plain(m)), on = ONTO[l ? l[3] : m] || (l ? ONTO.wr : ONTO.head), s = l ? l[2] : ''; return on.map(([b, w]) => [J[b.replace(/^[a-z]+/, x => l ? `${x}.${s}` : x)], w]); });
  const asPlate = ws => { const by = new Map(); for (const [j, w] of ws) for (const [k, x] of onto[j]) by.set(k, (by.get(k) || 0) + w * x); return four(by); };

  /* his thighs are fuller than the old hero's: cloth on the one keeps to its own side of the other. side: how much more of it is his left leg's than his right's */
  const apart = (v, side) => { const s = Math.sign(side), x = v.x * s, in_ = Math.min(1, Math.abs(side) * 1.4) * LAY.apart; if (x < in_ * 2) v.x = s * (x > 0 ? in_ + x * x / (4 * in_ || 1) : in_); return v; };

  /* one of the old hero's pieces ({ geo, W, piece, mat, ink }: body.js gear) on him, once for all: what man.js calls a piece. soft: all of it bends, whatever it hung on */
  const kept = new WeakMap();
  function piece(g, soft = false){
    let q = kept.get(g.geo), T; if (q) return q; const { geo, weigh } = fitBody(g.geo, g.W, BUILT), pos = geo.attributes.position, N = pos.count, ix = geo.index.array, P = new Float32Array(N * 3), i = new Uint16Array(N * 4), w = new Float32Array(N * 4), old = new Float32Array(N * 3), stands = new Float32Array(N * 3), hard = new Uint8Array(N), ofs = new Float32Array(N * 6);
    T = new Uint32Array(ix.length); for (let t = 0; t < ix.length; t += 3){ T[t] = ix[t]; T[t+1] = ix[t+2]; T[t+2] = ix[t+1]; }
    for (let v = 0; v < N; v++){ old[v*3] = -pos.getX(v); old[v*3+1] = pos.getY(v); old[v*3+2] = pos.getZ(v); }
    // what hangs together in it: each bolt and buckle by itself (points at one place are one)
    const up = Int32Array.from({ length: N }, (_, v) => v), root = v => { while (up[v] !== v) v = up[v] = up[up[v]]; return v; }, same = new Map();
    for (let v = 0; v < N; v++){ const k = `${Math.round(old[v*3] * 2e4)},${Math.round(old[v*3+1] * 2e4)},${Math.round(old[v*3+2] * 2e4)}`; if (same.has(k)) up[root(v)] = root(same.get(k)); else same.set(k, v); }
    for (let t = 0; t < ix.length; t += 3){ up[root(ix[t])] = root(ix[t+1]); up[root(ix[t+1])] = root(ix[t+2]); }
    const lots = new Map(); for (let v = 0; v < N; v++){ const r = root(v); (lots.get(r) || lots.set(r, []).get(r)).push(v); }
    const hangs = Array.from({ length: N }, (_, v) => weigh(-old[v*3], old[v*3+1], old[v*3+2])), share = ws => { const g = [0, 0, 0, 0, 0, 0]; for (const [j, x] of ws) g[parts[j]] += x; return g; }, alike = (a, b) => a.length === b.length && a.every(([j, x]) => b.some(([k, y]) => j === k && Math.abs(x - y) < 0.06));
    const p = new THREE.Vector3(), out = new THREE.Vector3(), c = new THREE.Vector3(), cTo = new THREE.Vector3(), round = new THREE.Quaternion(), box = new THREE.Box3();
    for (const lot of lots.values()){
      const first = hangs[lot[0]], whole = !soft && lot.every(v => alike(hangs[v], first)), plate = whole && asPlate(first), lead = first.reduce((a, b) => b[1] > a[1] ? b : a), hand = whole && /^arm[LR](wr|f\d)/.exec(plain(names[lead[0]])) && plain(names[lead[0]])[3], g = whole && share(first), headed = whole && g[5] > 0.9;
      box.makeEmpty(); for (const v of lot) box.expandByPoint(p.fromArray(old, v * 3)); const small = box.getSize(c).length() < LAY.small, tiny = whole && !hand && !headed && small; if (tiny){ box.getCenter(c); moved(c, near_(c, g), cTo, round); }
      for (const v of lot){
        p.fromArray(old, v * 3); let ws = plate;
        if (headed) onHead(p, out); else if (hand) out.copy(p).add(wrist[hand]); else if (tiny) out.copy(p).sub(c).applyQuaternion(round).add(cTo);
        else { const g = share(hangs[v]), head = soft || !whole ? g[5] : 0, a = near_(p, g); if (!a.length) onHead(p, out); else moved(p, a, out); ws ||= a.length ? asSkin(a) : asPlate(hangs[v]); if (head > 0.98) onHead(p, out); else if (!plate) apart(out, g[3] - g[4]); }
        out.toArray(stands, v * 3); hard[v] = !plate ? 0 : hand || headed || small ? 1 : 2; ofs.set(share(hangs[v]), v * 6); home(out, ws, out).toArray(P, v * 3); ws.forEach(([j, x], k) => { i[v*4+k] = j; w[v*4+k] = x; });
      }
    }
    if (g.piece === 'body'){      // (his hands are his own: a suit that had some goes as far as the wrist)
      const hand = v => hangs[v].reduce((s, [j, x]) => s + (/^arm[LR](wr|f\d)/.test(plain(names[j])) ? x : 0), 0) > 0.9; let n = 0;
      for (let t = 0; t < T.length; t += 3) if (!(hand(T[t]) && hand(T[t+1]) && hand(T[t+2]))){ T[n] = T[t]; T[n+1] = T[t+1]; T[n+2] = T[t+2]; n += 3; } T = T.slice(0, n);
    }
    q = { name: g.piece, mat: g.mat, ink: g.ink, P, T, i, w, old, stands, hard, ofs };
    for (const a of ['color', 'inkWide', 'inkBias']) if (geo.attributes[a]) q[a] = geo.attributes[a].array;
    if (geo.userData.ownNormals){      // (the normals it was made with go with its faces)
      const own = geo.attributes.normal, a = flat(old, T), b = flat(P, T), d = new THREE.Vector3(); q.N = new Float32Array(N * 3);
      for (let v = 0; v < N; v++){ _q.setFromUnitVectors(_v.fromArray(a, v * 3), _w.fromArray(b, v * 3)); d.fromBufferAttribute(own, v); d.x = -d.x; d.applyQuaternion(_q).toArray(q.N, v * 3); }
    }
    kept.set(g.geo, q); return q;
  }
  /* cloth and straps beneath a plate go with that plate, or a thigh that lifts comes through it. all: every piece he wears (plates: the big hard ones among them). Returns them anew, as they lie under these plates */
  function beneath(all, plates){
    const R = LAY.under, cells = new Map(), key = (x, y, z) => ((Math.floor(x / R) + 64) * 128 + Math.floor(y / R) + 64) * 128 + Math.floor(z / R) + 64;
    for (const q of plates) for (let v = 0; v < q.hard.length; v++) if (q.hard[v] === 2){ const c = key(q.old[v*3], q.old[v*3+1], q.old[v*3+2]); (cells.get(c) || cells.set(c, []).get(c)).push(q, v); }
    const p = new THREE.Vector3(), out = new THREE.Vector3(); if (!cells.size) return all;
    return all.map(q => {
      let n = null;
      for (let v = 0; v < q.hard.length; v++) if (!q.hard[v] && !(J.head === q.i[v*4] && q.w[v*4] > 0.9)){
        p.fromArray(q.old, v * 3); let best = R * R, by = null, at = 0;
        for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++){ const c = cells.get(key(p.x + x * R, p.y + y * R, p.z + z * R)); if (c) for (let m = 0; m < c.length; m += 2){ const o = c[m].old, k = c[m+1] * 3, d = (o[k] - p.x) ** 2 + (o[k+1] - p.y) ** 2 + (o[k+2] - p.z) ** 2; if (d < best){ best = d; by = c[m]; at = c[m+1]; } } }
        if (!by) continue; let part = 0; for (let k = 1; k < 6; k++) if (by.ofs[at*6+k] > by.ofs[at*6+part]) part = k; const u = Math.min(1, (1 - Math.sqrt(best) / R) * 1.6, q.ofs[v*6+part] * 4), f = u * u * (3 - 2 * u), ws = new Map(); if (f < 0.02) continue;
        for (let k = 0; k < 4; k++){ if (q.w[v*4+k]) ws.set(q.i[v*4+k], (ws.get(q.i[v*4+k]) || 0) + q.w[v*4+k] * (1 - f)); if (by.w[at*4+k]) ws.set(by.i[at*4+k], (ws.get(by.i[at*4+k]) || 0) + by.w[at*4+k] * f); }
        n ||= { ...q, P: q.P.slice(), i: q.i.slice(), w: q.w.slice() }; const to4 = four(ws); home(out.fromArray(q.stands, v * 3), to4, out).toArray(n.P, v * 3); for (let k = 0; k < 4; k++){ n.i[v*4+k] = to4[k] ? to4[k][0] : 0; n.w[v*4+k] = to4[k] ? to4[k][1] : 0; }
      }
      return n || q;
    });
  }
  const flat = (P, T) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(T, 1)); g.computeVertexNormals(); return g.attributes.normal.array; };
  /* what became of a place on the old hero as he stands at rest (his own frame, y up, the gun hand at +x), and how things there turned. part: as partOf counts */
  const at = (place, part, out = new THREE.Vector3(), round = null) => { const p = new THREE.Vector3(-place.x, place.y, place.z), g = [0, 0, 0, 0, 0, 0]; g[part] = 1; if (part === 5){ if (round) round.identity(); return onHead(p, out); } return moved(p, near_(p, g), out, round); };
  return { piece, beneath, at, onHead: H, S, J, own, nj };
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE WAY HOME, AT THE THRONE: what the two of them do in the first half of it (data/homecoming.js `throne` has the words and
// the lenses; game/homecoming.js runs it and has the clock). Its frame: Rook is at the middle of it on the second step, looking
// out along +z, and whoever has come for him is on one knee on the step below.
//
//   kneel    down, eye to eye · hands  both of them on the helmet that isn't his · (F lifts it: S.fill) · off  it goes down the
//   steps by itself, and it is a while before it stops · bucket  off your belt and out to him · wear  he puts it on, himself ·
//   hug · stand  side by side, and the empty helmet in front of the lens
//
// Every screen plays it from the same clock. Only the screen whose hero it is moves his arms: his partners see them on his own
// body as it is sent to them.

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { smallHelm } from '../world/small-helm.js';
import { disposeTree } from '../player/mesh.js';
import { sparks, puff } from '../fx/ink.js';
import { clang, knockSound } from '../audio/knock.js';
import { rook, rookAt, rookPose, rookLook, rookReach, rookWear, rookHat, rookGlad, bucketMesh } from './rook.js';
import { keepsakeGiven, keepsakeSpot } from './keepsake.js';
import { HOME } from '../data/homecoming.js';

const D = HOME.throne, HELD = 0.235, X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);   // HELD: m from the middle of a helmet to the hand on the side of it
const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _r = new THREE.Quaternion();
export const bodyOf = (S) => { const d = S.doer; return d && d.group; };

export function throneStage(S){
  const at = S.at, yaw = () => S.A.yaw, me = () => S.mine;
  const eyes = at(0, D.you[1] + 1.86, D.you[2]), his = at(0, D.rook + 1.45, 0.1), R = { L: new THREE.Vector3(), R: new THREE.Vector3() }, P = { at: new THREE.Vector3(), left: new THREE.Vector3() };
  let t = 0, helm = null, from = null, hold = false, off = -1, seg = -1, bucket = null, give = -1, wear = -1, hug = -1, tonk = false, stood = false;
  const spot = { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() };

  /* ---------- the helmet that isn't his ---------- */
  function lift(){   // (off his head and into the world, where it was)
    if (helm) return; const was = rookHat(spot); helm = smallHelm(); helm.userData.noBake = true;
    if (was){ helm.position.copy(spot.p); helm.quaternion.copy(spot.q); helm.scale.copy(spot.s); } else { at(0, D.rook + 1.5, 0.05, helm.position); helm.scale.setScalar(0.85); }
    from = { p: helm.position.clone(), q: helm.quaternion.clone() }; scene.add(helm); rookWear(false);
  }
  const _up = new THREE.Vector3();
  function carried(k){   // k of the way up off him, and a little toward you. It sticks, at first
    const s = smooth(k), stuck = k > 0 && k < 0.45 ? Math.sin(t * 51) * 0.004 : 0;
    helm.position.copy(from.p).add(at(stuck, 0.36 * s, 0.13 * s * s, _up)).sub(at(0, 0, 0, _w));
    helm.quaternion.copy(from.q).premultiply(_q.setFromAxisAngle(_v.copy(X).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw()), -0.16 * s));
  }
  // the hands either side of something: a (his right) and b (his left)
  function palms(p, k = HELD, dy = -0.03){ const c = Math.cos(yaw()), s = Math.sin(yaw()); P.at.set(p.x + c * k, p.y + dy, p.z - s * k); P.left.set(p.x - c * k, p.y + dy, p.z + s * k); return P; }

  /* down the steps: each stretch of D.fall in turn. It turns over once on the way and comes to rest on its rim, looking at you */
  const path = []; let spin = 0;
  function let_go(late){
    lift(); carried(1); off = late; seg = late > 1 ? D.fall.length : -1; path.length = 0;   // (nobody hears what is long over)
    const c = Math.cos(yaw()), s = Math.sin(yaw()), dx = helm.position.x - S.A.x, dz = helm.position.z - S.A.z; let a = [dx * c - dz * s, helm.position.y - S.A.y, dx * s + dz * c], t0 = 0;
    for (const f of D.fall){ path.push({ a, b: f.to, t0, t: f.t, h: f.h, k: f.k }); a = f.to; t0 += f.t; }
    spin = t0 - path[0].t;
  }
  function falling(dt){
    if (off < 0) return; off += dt; const i = Math.max(0, path.findLastIndex(q => off >= q.t0)), q = path[i], u = clamp((off - q.t0) / q.t, 0, 1), last = i === path.length - 1;
    const h = i === 0 ? smooth(u) : last ? 1 - (1 - u) ** 2 : u, v = i === 0 ? smooth(u) : q.b[1] < q.a[1] - 0.05 ? u * u : u;
    at(q.a[0] + (q.b[0] - q.a[0]) * h, q.a[1] + (q.b[1] - q.a[1]) * v + q.h * 4 * u * (1 - u), q.a[2] + (q.b[2] - q.a[2]) * h, helm.position);
    // (the tilt of the hand that threw it, then one turn over forwards, and the last of it rocking flat)
    const w = clamp((off - path[0].t) / spin, 0, 1), turn = (1 - (1 - w) ** 1.7) * Math.PI * 2, rest = last ? u : 0, tip = i === 0 ? -0.8 * smooth(u) : -0.8 * (1 - w) + 0.05 * w, rock = last ? Math.sin(u * 19) * 0.09 * (1 - rest) ** 2 : 0;
    helm.quaternion.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw() + 0.3 * (1 - w)).multiply(_q.setFromAxisAngle(X, turn)).multiply(_r.setFromAxisAngle(Z, tip + rock));
    while (seg < i){ seg++; const g = path[seg - 1]; if (seg > 0 && g.k){ clang(helm.position, g.k); at(g.b[0], g.b[1] - 0.14, g.b[2], _v); sparks(V3(_v.x, _v.y, _v.z), 0xffd9a0, Math.round(7 * g.k) + 1, 3); puff(V3(_v.x, _v.y, _v.z), 0x8a7a78, 0.7 * g.k + 0.2, 0.5, V3(0, 0.4, 0)); } }
  }

  /* ---------- the bucket ---------- */
  const HOLD = [0.02, 1.52, 0.66], TOP = [0, D.rook + 1.98, 0.12], ON = [0, D.rook + 1.52, 0.03], start = new THREE.Vector3();
  function bring(dt){
    if (give < 0) return; give += dt;
    if (!bucket){
      if (give < 0.42){ if (keepsakeSpot(spot)) P.at.copy(spot.p); else at(0.34, 1.25, 1.3, P.at); if (me()) player.touch = { at: P.at.clone(), look: his, lean: 0.02 }; return; }
      const was = keepsakeSpot(spot); bucket = bucketMesh(); bucket.scale.setScalar(0.875); start.copy(was ? spot.p : at(0.34, 1.25, 1.3, _v)); bucket.quaternion.copy(was ? spot.q : bucket.quaternion); keepsakeGiven(true); scene.add(bucket);
      from = { p: start.clone(), q: bucket.quaternion.clone() };
    }
    const face = _r.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw() - 0.75);   // (its holes and its arrow to the lens)
    if (wear < 0){
      const k = smooth((give - 0.42) / 0.75); at(...HOLD, _v); bucket.position.lerpVectors(from.p, _v, k); bucket.position.y += Math.sin(k * Math.PI) * 0.12; bucket.quaternion.slerpQuaternions(from.q, face, k);
      if (me()){ palms(bucket.position); player.touch = { at: P.at.clone(), ...(k > 0.6 ? { left: P.left.clone() } : {}), look: his, lean: 0.05, elbow: 0.5 }; }
      if (give > 1.5) hands(bucket.position, 0);   // (his are on it before you have finished)
      return;
    }
    // over his head and down, as fast as he can do it
    wear += dt; const up = smooth(wear / 0.5), dn = smooth((wear - 0.55) / 0.35);
    at(...HOLD, _v); _v.lerp(at(...TOP, _w), up).lerp(at(...ON, _w), dn); bucket.position.copy(_v); bucket.quaternion.copy(face).slerp(_q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, yaw()), Math.max(up, dn)); hands(bucket.position, up);
    if (me() && wear > 0.12) player.touch = { look: his };
    if (wear > 0.95) worn();
  }
  function hands(p, high){ palms(p, 0.2, -0.05); R.L.copy(P.at); R.R.copy(P.left); rookReach({ L: R.L, R: R.R, high: high > 0.3, up: 0.05 * high, nod: 0.1 * (1 - high) }); }   // (he faces you: his left is at your right)
  function worn(){
    if (bucket){ scene.remove(bucket); disposeTree(bucket); } bucket = null; give = -1; wear = -1; keepsakeGiven(true); rookReach(null); rookWear(true, true, 'bucket');
    knockSound('tin', his, 0.45, 1);
  }

  /* ---------- held on to ---------- */
  function round(dt){
    if (hug < 0) return; hug += dt; const Q = rook(), k = smooth(hug / 0.34); if (!Q) return;
    at(0, D.rook + Math.sin(Math.min(1, hug / 0.34) * Math.PI) * 0.1, 0.56 * k, _v); Q.x = _v.x; Q.y = _v.y; Q.z = _v.z;
    rookReach({ L: at(0.15, D.rook + 0.98, 1.42, R.L), R: at(-0.15, D.rook + 0.94, 1.42, R.R), lean: 0.26 * k, nod: 0.12, up: 0.09, open: 0.3 });
    if (hug > 0.4 && !tonk){ tonk = true; knockSound('tin', his, 0.75, 1); }   // (one bucket, one helmet)
    // it takes the big one a moment to know what to do with their hands
    if (me()) player.touch = hug < 0.75 ? { look: at(0, D.rook + 1.3, 0.5, _w).clone() } : { at: at(0.2, D.rook + 0.98, 0.5, P.at).clone(), left: at(-0.2, D.rook + 0.84, 0.5, P.left).clone(), lean: 0.12, elbow: 2.4 };
  }
  function apart(){   // on their feet, side by side, and nobody has seen them get there
    if (give >= 0) worn(); hug = -1; stood = true; rookReach(null); const q = D.stand;
    at(...q.rook, _v); rookAt(_v.x, _v.z, yaw(), { y: _v.y }); if (!rook().wear) rookWear(true, true, 'bucket');
    at(q.you[0], q.you[1] + 2.5, q.you[2], eyes); rookLook(eyes);
    if (me()){ player.kneel = null; player._kneel = 0; S.stand(...q.you, 0); player.touch = { look: at(q.rook[0], q.rook[1] + 1.45, q.rook[2]) }; }
  }

  rookLook(eyes); rookPose('still');
  return {
    act(name, late = 0){
      if (name === 'kneel'){ if (me()) player.kneel = { look: his }; }
      if (name === 'hands') hold = true;
      if (name === 'off'){ hold = false; let_go(late); if (me()) player.touch = { at: palms(helm.position).at.clone(), look: his, elbow: 0.5 }; }
      if (name === 'bucket'){ give = late; rookGlad(1); }
      if (name === 'wear'){ if (give < 0) give = 1.6; wear = late; }
      if (name === 'hug'){ if (give >= 0) worn(); hug = late; }
      if (name === 'stand') apart();
    },
    // it is in your hands from here (game/homecoming.js handOver): you are where whoever had it was
    yours(){ if (stood) apart(); else player.kneel = { look: his }; },
    step(dt){
      t += dt;
      if (hold){
        if (!helm && S.fill > 0.015) lift(); if (helm) carried(S.fill); else if (!rookHat(spot)) at(0, D.rook + 1.5, 0.05, spot.p);
        if (me()){ palms(helm ? helm.position : spot.p); player.touch = { at: P.at.clone(), left: P.left.clone(), look: his, lean: 0.09, elbow: 0.35 }; }
      }
      falling(dt);
      if (off >= 0 && off < 0.42 && me()) player.touch = off < path[0].t ? { at: palms(helm.position).at.clone(), look: his, lean: 0, elbow: 0.7 } : { look: his };
      bring(dt); round(dt);
    },
    end(){ for (const m of [helm, bucket]) if (m){ scene.remove(m); disposeTree(m); } helm = bucket = null; rookReach(null); rookLook(null); rookGlad(0); },
  };
}

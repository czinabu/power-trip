// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SKY: an engine for everything that flies, hovers or walks past (data/engines.js), so you can follow it with your eyes
// shut. The sound stays on the ship: left and right by the camera, louder and brighter as it closes, its pitch bending down
// as it goes over, and the air torn behind one that comes near. The loudest few have a voice at once, never the whole sky.
//
//   engine(mesh, 'tie')   gives one its engine. There is nothing to clean up: it is heard while it is in the scene and
//                         showing, and forgotten once it has left

import * as THREE from 'three';
import { AE, duck, loop, noiseReady, play, warmNoise } from './engine.js';
import { ENGINES } from '../data/engines.js';
import { camera, scene } from '../engine/renderer.js';
import { calm } from '../fx/wind.js';
import { G } from '../state.js';
import { clamp, rand } from '../utils.js';

const MOST = 4, SAME = 2;            // engines heard at once, and how many of those may be the same kind
const AIR = 343, LEAD = 0.45;        // the speed of sound · s before its nearest that the tearing starts to swell
let fleet = [], heard = [], look = 0, written = false;
const _p = new THREE.Vector3();

/* o: a mesh, or anything that keeps x, y, z and sets `gone` when it's over. opt:
     size   how big it is next to a plain one of its kind: louder, and heard from further
     bus    'amb' (the sky, which steps back under a big hit) | 'sfx' (one that is part of the fight)
     power  () → how hard it is working, 0 (dead) .. 1, for one that can be stopped */
export function engine(o, kind, { size = 1, bus = 'amb', power = null } = {}){
  if (fleet.length > 600) fleet = fleet.filter(c => there(c) >= 0);   // (nobody has turned the sound on yet)
  fleet.push({ o, K: ENGINES[kind], kind, size, bus, power, tone: rand(0.96, 1.04), age: 0, was: false, h: null, t: 0, d: 0, w: 0, v: 0, vr: 0, passed: false, at: new THREE.Vector3(), r: new THREE.Vector3() });
  return o;
}

/* 1: in the scene and showing · 0: hidden for now · -1: gone (or not put in the scene yet) */
function there(c){
  let n = c.o;
  if (!n.isObject3D) return n.gone ? -1 : 1;
  let seen = n.userData.lost ? 0 : 1;   // (shot down this pass: world/skywar.js)
  for (; n; n = n.parent){ if (n === scene) return seen; if (!n.visible) seen = 0; }
  return -1;
}
const where = (c, out) => c.o.isObject3D ? c.o.getWorldPosition(out) : out.set(c.o.x, c.o.y, c.o.z);

/* how loud one is from d metres off: full beside it, gone at `far` */
function fall(c, d){
  const K = c.K, s = Math.sqrt(c.size), u = clamp(1 - d / (K.far * s), 0, 1);
  return K.lvl * Math.pow(c.size, 0.7) * Math.min(1, u * 4) * Math.pow(1 + Math.max(0, d - K.near * s) / (K.reach * s), -1.35);
}

/* a few times a second: who is worth hearing */
function choose(){
  fleet = fleet.filter(c => { const s = there(c); c.on = s === 1 && (!c.power || c.power() > 0); if (s >= 0) c.was = true; return s >= 0 || !c.was && (c.age += 0.2) < 60; });
  const near = [], want = new Set();
  for (const c of fleet){
    if (!c.on) continue;
    c.w = fall(c, where(c, _p).distanceTo(camera.position)) * (c.h ? 1.35 : 1);   // (one already heard isn't dropped for its twin)
    if (c.w > 0.012) near.push(c);
  }
  near.sort((a, b) => b.w - a.w);
  const kinds = {}, next = [];
  for (const c of near){
    if (next.length >= MOST) break;
    if (!noiseReady(c.K.tex)){ want.add(c.K.tex); continue; }
    if ((kinds[c.kind] = (kinds[c.kind] || 0) + 1) > SAME) continue;
    next.push(c);
  }
  if (want.size) warmNoise([...want]);
  for (const c of heard) if (!next.includes(c)) hush(c);
  for (const c of next) if (!c.h){ c.h = loop({ bus: c.bus, verb: 0.12, base: 1, layers: [{ noise: c.K.tex, bend: true }], filt: { f: 300, q: 0.5 } }); c.t = 0; c.v = c.vr = 0; c.passed = false; }
  heard = next;
}
function hush(c){ if (c.h) c.h.stop(); c.h = null; }

/* the air torn by one going by: it swells into the moment it is nearest and is left behind. miss: how near, m */
function tear(c, miss, lead, speed, side){
  const T = c.K.pass, near = 1 - miss / (T.r * Math.sqrt(c.size)); if (near <= 0) return;
  const g = T.g * Math.pow(near, 1.4) * clamp(speed / c.K.cruise, 0.4, 1.3) * Math.sqrt(c.size) * (calm() ? 0.35 : 1), long = clamp(miss / speed, 0.12, 1.1);
  play({ bus: c.bus, src: 'noise', color: 'pink', g: g * 1.6, a: lead, hold: 0.04, d: 0.55 + long, filt: { type: 'bandpass', f: T.hz * 1.5, f2: T.hz * 0.45, q: 0.8 }, drive: 0.25, pan: side * 0.7, pdrift: side * 0.25, verb: 0.3 });
  if (!T.low) return;
  play({ bus: c.bus, src: 'noise', color: 'brown', g: g * 1.5 * T.low, a: lead, hold: 0.12, d: 0.9 + long, filt: { type: 'lowpass', f: 320, f2: 90 }, drive: 0.35, pan: side * 0.3, verb: 0.25 });
  if (near > 0.72) duck(0.22, 0.3);   // (right over your head: the score makes room)
}

function follow(c, dt){
  const K = c.K, cam = camera.position, e = camera.matrixWorld.elements;
  where(c, _p);
  const rx = _p.x - cam.x, ry = _p.y - cam.y, rz = _p.z - cam.z, d = Math.hypot(rx, ry, rz) || 1, right = (rx * e[0] + ry * e[1] + rz * e[2]) / d;
  if (c.t > 0 && dt > 0){
    const own = _p.distanceTo(c.at) / dt, vx = (rx - c.r.x) / dt, vy = (ry - c.r.y) / dt, vz = (rz - c.r.z) / dt, along = rx * vx + ry * vy + rz * vz, vv = vx * vx + vy * vy + vz * vz;
    if (own < 300 && vv < 160000){   // (not a jump: a new pass, a cut to another lens)
      const k = 1 - Math.exp(-dt / 0.1), nearest = vv > 25 ? -along / vv : -1;   // (s from now)
      c.v += (own - c.v) * k; c.vr += (along / d - c.vr) * k;
      if (nearest < -0.7) c.passed = false;
      else if (K.pass && !c.passed && c.t > 0.3 && nearest > 0 && nearest < LEAD){
        c.passed = true;
        const nx = rx + vx * nearest, ny = ry + vy * nearest, nz = rz + vz * nearest, miss = Math.hypot(nx, ny, nz);
        tear(c, miss, nearest, Math.sqrt(vv), clamp((vx * e[0] + vy * e[1] + vz * e[2]) / Math.sqrt(vv), -1, 1));
      }
    } else c.passed = false;
  }
  c.at.copy(_p); c.r.set(rx, ry, rz); c.t += dt; c.d = d;
  const work = (K.idle + (1 - K.idle) * clamp(c.v / K.cruise, 0, 1)) * (c.power ? c.power() : 1), roof = calm();
  const behind = rx * e[8] + ry * e[9] + rz * e[10] > 0 ? 0.75 : 1, shut = _p.y + (K.tall || 0) < cam.y + 9 && AE.through ? AE.through(_p) : 0;   // (duller behind you, and behind a wall if it's that low)
  const hz = 15000 / (1 + Math.pow(d / 45, 1.25)) * behind * (roof ? 0.3 : 1) * (1 - 0.75 * shut), bend = 1 + (AIR / (AIR + clamp(c.vr, -170, 170)) - 1) * K.dop;
  c.h.set(fall(c, d) * work * (roof ? 0.5 : 1) * (1 - 0.45 * shut), Math.max(120, hz), clamp((K.rate || 1) * c.tone * bend * (0.86 + 0.14 * Math.min(1, work)), 0.4, 2.2), c.t < 0.4 ? 0.12 : 0.05);
  c.h.at(right * 0.85 * clamp(d / 6, 0, 1));
}

/* once a frame (audio/director.js) */
export function updateSky(dt, inWorld){
  if (!inWorld){   // in the menus: write the engines while nothing is moving, so the first ship over a field has its own
    if (heard.length){ heard.forEach(hush); heard = []; }
    if (!written){ written = true; warmNoise(Object.values(ENGINES).map(K => K.tex)); }
    return;
  }
  if (G.paused){ for (const c of heard) c.h.set(0, 0, 0, 0.08); return; }
  if ((look -= dt) <= 0){ look = 0.2; choose(); }
  for (const c of heard) follow(c, dt);
}

/* what is flying and what is heard of it (tools/sound-lab.js, the smoke suites) */
export const skyInfo = () => ({ fleet: fleet.length, heard: heard.map(c => ({ kind: c.kind, d: Math.round(c.d), v: Math.round(c.v), vr: Math.round(c.vr) })) });

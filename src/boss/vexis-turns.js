// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TURNS OF HIS FIGHT (Darth Vexis) — the blow that ends a phase puts him on a knee (boss/finale.js BEAT), and before he is up
// again he has changed the room. A short staged shot shows it (engine/killcam.js), while nothing can land on anyone:
//   into II    his arm goes up, and his lightning brings a great pillar down, clear of everyone. Where there are none, his own four
//              come up out of the floor (boss/vexis-room.js)
//   into III   his blade goes out, the lamps gutter and die, and his blade is lit again: two of them in the dark (boss/vexis-dark.js)
// With the KILL CAM setting off, or no room for the lens, it happens just the same in the play view. The times are
// data/vexis-room.js TURNS; how long he kneels, data/bosses.js VEXIS.beat.
//
// Co-op: the host says when, and which pillar ('turn'); every screen shows it for itself.

import * as THREE from 'three';
import { G } from '../state.js';
import { clamp } from '../utils.js';
import { VEXIS } from '../data/bosses.js';
import { TURNS as N } from '../data/vexis-room.js';
import { CLEAR } from '../data/stand-clear.js';
import { LIGHTNING, offArmOut, swordArm, handAt, flash } from './vexis.js';
import { showPicks, showFall, raiseHis, roomPillars } from './vexis-room.js';
import { bladeOut, bladeBack } from './vexis-blade.js';
import { darkStart } from './vexis-dark.js';
import { cutClear, holdOff, letNear, landing } from './stand-clear.js';
import { KC, killCam, killCamOn, stageCam, stagedOn, lensSees, openShare } from '../engine/killcam.js';
import { camera } from '../engine/renderer.js';
import { burst } from '../fx/particles.js';
import { S } from '../audio/sfx.js';
import { players } from '../player/players.js';
import { finisherSpent } from '../player/jedi/finisher.js';
import { hooks } from '../net/run.js';

const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

/* the turn going on, or null
     e: him (or the puppet of him) · p: the phase he gets up into · host · t: s into it · to: the pillar his lightning goes into (host: with
     the way it will go) · cut: its shot has been asked for · done: what has happened of it so far */
let U = null, arc = null;

export function turnStart(e, p, host){
  U = { e, p, host, t: 0, to: null, cut: false, done: 0 };
  finisherSpent(e);
}
export function turnDrop(){
  if (U){ letNear(U.e); U.e.kneelOne = 0; if (!U.host){ U.e.kneel = 0; U.e.legMode = null; U.e.upperMode = null; } }
  U = null; if (arc){ LIGHTNING.drop(arc); arc = null; }
}
// is his lightning in a pillar for show (boss/vexis-dark.js: it lights the room as any of his does)
export const turnPours = () => !!arc && arc.visible;

const _h = new THREE.Vector3(), _t = new THREE.Vector3();
const TIMES = VEXIS.beat;
export function turnFrame(e, dt){
  if (!U || U.e !== e) return;
  U.t += dt;
  if (U.p === 2) breaks(e, dt); else darkens(e);
  if (!U.cut || stagedOn()) holdOff(e, CLEAR.turn, U.t, U.cut); else letNear(e);   // (nobody follows him in as he goes back, nor stands in reach of him in the picture)
  if (!U.host) partnerPose(e);
  if (U.t > TIMES.kneel + TIMES.rise) turnDrop();
}
/* his body on the turn, over the beat's own pose (boss/finale.js BEAT asks for it, after its own): down on one knee, and into III his
   blade, once it is lit again, comes up at whoever he is on */
export function turnPose(e, dt = 1 / 60){
  if (!U || U.e !== e) return;
  e.kneelOne = e.kneel;
  if (U.p === 3 && U.t > N.darkens.lit - 0.1 && U.t < TIMES.kneel) swordArm(e, N.darkens.arm, dt, 9);
}
// ...and on a partner's screen, where only where he is and his sword arm come from the host
function partnerPose(e){
  e.legMode = 'off'; e.upperMode = 'off';
  e.kneel = e.kneelOne = ss(0, 0.35, U.t) * (1 - ss(TIMES.kneel, TIMES.kneel + TIMES.rise * 0.6, U.t));
}

/* ---------------- INTO II: STONE COMES DOWN ---------------- */
function breaks(e, dt){
  const B = N.breaks, t = U.t;
  if (!U.cut && t >= B.cut){
    U.cut = true;
    cutClear(e, CLEAR.turn, () => {
      if (U.host){
        // the pillar, and the place to see it go from, that make the best picture together (with no picture to be had, the best pillar)
        for (const w of showPicks(e)){ const at = pillarLens(e, w.p, w), n = w.s * 0.4 + (at ? at.n : -9); if (!U.pick || n > U.pick.n) U.pick = Object.assign(w, { n, at }); }
        if (U.pick) U.to = U.pick.p; else { const own = raiseHis(e); if (own && own.length){ U.own = own; U.to = own.reduce((a, b) => far(b, e) < far(a, e) ? b : a); } }
        if (hooks.fin) hooks.fin({ k: 'turn', n: e.nid, p: 2, i: U.to ? roomPillars().indexOf(U.to) : -1, o: U.own ? 1 : 0, ...stands(e) });
      }
      return !!U.to && stageCam('turn', e, pillarShot(e, U.to, U.pick ? U.pick.at : undefined));
    }, 'low');
  }
  // his arm goes up; and the lightning, into the stone (or down into the floor where it is coming up)
  const up = ss(B.cut, B.pour, t) * (1 - ss(B.off, B.off + 0.35, t));
  if (up > 0) offArmOut(e, B.arm[0] * up, B.arm[1] * up, dt);
  if (!U.to || t < B.pour){ if (up > 0.3 && Math.random() < dt * 40) burst(handAt(e, _h), VEXIS.lightningColor, 2, 4, 2, 0.6); return; }
  if (t < B.off){
    if (!arc){ arc = LIGHTNING.make(3); S.arc(e.group.position); S.zap(e.group.position); }
    handAt(e, _h);
    // (his own come up all round him, one after another. In the shot, only the ones it has in it: a bolt past the lens fills the frame)
    const own = U.own && killCamOn() ? U.own.filter(p => Math.abs(apart(bear(KC.lens, KC.look.x, KC.look.z), bear(KC.lens, p.x, p.z))) < 0.7) : U.own || [];
    const p = own.length ? own[Math.floor((t - B.pour) / (B.off - B.pour) * own.length) % own.length] : U.to;
    const a = Math.atan2(_h.x - p.x, _h.z - p.z), y = U.own ? 0.3 : 3 + 0.5 * Math.sin(t * 19);
    LIGHTNING.draw(arc, _h, _t.set(p.x + Math.sin(a) * p.r, y, p.z + Math.cos(a) * p.r), 0.7, B.width);
    burst(_t, 0xe8d8ff, 2, 7, 3, 0.6);
    if (Math.random() < dt * 26) flash(_h, _t.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 3 - 1, Math.random() - 0.5)), VEXIS.lightningColor, 0.08, 0.7, 0.6);
    G.shake = Math.max(G.shake, 0.22);
  } else if (arc) arc.visible = false;
  if (!U.done && t >= B.fall){ U.done = 1; if (U.host) showFall(U.pick, e); }
}
const far = (p, e) => Math.hypot(p.x - e.group.position.x, p.z - e.group.position.z);   // (p: anything with an x and a z)
/* the shot of it: low, from beyond him, with him to one side of the frame and the pillar standing over the other. Of all the places round
   him the lens could stand, the one with the most of the picture open: both of them in plain sight, no hero in front of either, the stone
   coming down inside the frame, and his face rather than his back. { a, b, up, o, pan: rad it looks past the middle of the two to take in
   this screen's own hero, n: how good a one it is } or null */
const bear = (L, x, z) => Math.atan2(x - L.x, z - L.z), apart = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function pillarLens(e, p, way){
  const V = N.breaks.view, q = e.group.position, s = e.group.scale.y, L = new THREE.Vector3();
  const d = far(p, e) || 1, to = Math.atan2(p.x - q.x, p.z - q.z), px = p.x - (p.x - q.x) / d * (p.r + 0.3), pz = p.z - (p.z - q.z) / d * (p.r + 0.3);
  const he = players.filter(h => h.here), me = he.find(h => h.local), on = he.reduce((a, b) => far(b.pos, e) < far(a.pos, e) ? b : a), ry = Math.atan2(on.pos.x - q.x, on.pos.z - q.z);   // (whoever he is on: he turns to them)
  const end = way && { x: p.x + Math.sin(way.a) * V.falls, z: p.z + Math.cos(way.a) * V.falls };
  const wide = Math.atan(Math.tan(V.fov * Math.PI / 360) * camera.aspect);   // (from the middle of the frame to its side, rad)
  let best = null, top = -1e9;
  for (const b of V.back) for (const up of V.up) for (let i = 0; i < 16; i++){
    const o = (V.off[0] + (V.off[1] - V.off[0]) * (i >> 1) / 7) * (i & 1 ? -1 : 1), a = to + Math.PI + o;
    L.set(q.x + Math.sin(a) * b, up, q.z + Math.cos(a) * b);
    const him = bear(L, q.x, q.z), it = bear(L, p.x, p.z), dp = Math.hypot(p.x - L.x, p.z - L.z);
    let n = -Math.abs(Math.abs(apart(him, it)) - Math.min(V.apart, wide * 1.1)) * 2, mid = him + apart(him, it) / 2, pan = 0;
    if (me){
      const out = apart(mid, bear(L, me.pos.x, me.pos.z)), past = Math.abs(out) + Math.atan(0.75 / Math.hypot(me.pos.x - L.x, me.pos.z - L.z)) - wide;
      if (past > 0 && past < V.pan && Math.abs(apart(mid + Math.sign(out) * past, it)) + p.r / dp < wide) mid += pan = Math.sign(out) * past;
    }
    if (he.some(h => { const hd = Math.hypot(h.pos.x - L.x, h.pos.z - L.z), hb = bear(L, h.pos.x, h.pos.z), w = Math.atan(0.65 / Math.max(0.1, hd));
      const u = apart(him, hb) / (apart(him, it) || 1e-6), edge = Math.abs(Math.abs(apart(mid, hb)) - wide);
      if (edge < w) n -= 0.5;   // (cut in half by the edge of the frame)
      if (Math.abs(apart(hb, it)) < w + p.r / dp) n -= 1.8; else if (u > 0 && u < 1) n -= 1.6;   // (over the pillar, or over the lightning on its way to it)
      return hd < 1.4 || hd < b && Math.abs(apart(hb, him)) < w + 0.12; })) continue;
    if (end) n -= Math.max(0, Math.abs(apart(mid, bear(L, end.x, end.z))) - wide * 0.85);
    n += 0.9 * Math.cos(apart(ry, a));   // (his face to the lens)
    if (n + 3 <= top || ![[q.x, 1.7 * s, q.z], [q.x, 0.5 * s, q.z], [px, 2.6, pz], [px, 5, pz]].every(t => lensSees(L, ...t))) continue;
    n += 3 * openShare(L, q.x, 1.6, q.z, 5, 0);
    if (n > top){ top = n; best = { a, b, up, o, pan, n }; }
  }
  return best;
}
function pillarShot(e, p, at = pillarLens(e, p)){
  const V = N.breaks.view, q = e.group.position;
  // where it looks: between the two of them, and as far up as it can with his knee still in the frame
  const tilt = at && Math.min(V.tilt, V.fov * Math.PI / 360 - Math.atan(at.up / at.b) - 0.05);
  return (k, s, KC) => {
    if (!at || !U || U.t > TIMES.kneel) return false;
    const b = at.b - V.in * ss(0, 1, k), a = at.a + Math.sign(at.o) * V.arc * k, L = KC.lens;
    L.set(q.x + Math.sin(a) * b, at.up, q.z + Math.cos(a) * b);
    const hd = Math.hypot(q.x - L.x, q.z - L.z), ya = bear(L, q.x, q.z), y = ya + apart(ya, bear(L, p.x, p.z)) / 2 + at.pan;
    KC.look.set(L.x + Math.sin(y) * hd, at.up + Math.tan(tilt) * hd, L.z + Math.cos(y) * hd);
    KC.fov = V.fov;
    return true;
  };
}

/* ---------------- INTO III: THE LIGHTS GO OUT ---------------- */
function darkens(e){
  const D = N.darkens, t = U.t;
  if (!U.cut && t >= D.cut){
    U.cut = true; cutClear(e, CLEAR.turn, () => killCam('dark', e), 'guard');
    if (U.host && hooks.fin) hooks.fin({ k: 'turn', n: e.nid, p: 3, ...stands(e) });
  }
  if (U.done < 1 && t >= D.out){ U.done = 1; bladeOut(e); }
  if (U.done < 2 && t >= D.lamps){ U.done = 2; darkStart(); }
  if (U.done < 3 && t >= D.lit){ U.done = 3; bladeBack(e); }
}

/* ---------------- CO-OP: a partner's screen (boss/finale.js finaleNet) ---------------- */
export function turnNet(m, e){
  if (m.k !== 'turn' || !e) return;
  turnStart(e, m.p, false);
  U.cut = true; U.t = m.p === 2 ? N.breaks.cut : N.darkens.cut;
  if (m.p !== 2){ cutTo(m, e, () => killCam('dark', e), 'guard'); return; }
  const list = roomPillars();
  U.to = list[m.i] || null; U.own = m.o ? list : null;
  if (U.to) cutTo(m, e, () => stageCam('turn', e, pillarShot(e, U.to)), 'low');
}
// where the blow has driven him to by the cut (host), and him stood there in the shot of it, on a screen where he would still be sliding back
const stands = (e) => { const p = landing(e); return { x: +p.x.toFixed(2), z: +p.z.toFixed(2) }; };
function cutTo(m, e, ask, pose){
  const g = e.group.position, x = g.x, z = g.z, there = Number.isFinite(m.x) && Number.isFinite(m.z);
  if (there){ g.x = m.x; g.z = m.z; }
  if (!cutClear(e, CLEAR.turn, ask, pose)){ g.x = x; g.z = z; } else if (there && e.want){ e.want.pos.x = m.x; e.want.pos.z = m.z; }
}

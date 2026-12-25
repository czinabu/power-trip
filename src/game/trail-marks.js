// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE THINGS HE LEFT (data/trail.js says where, game/trail.js plays them): one builder each. A builder is given
//   { at: { x, y, z, yaw }, spot(x, y, z, out), D }   where it is, its own frame put into the world, and its data (`fell`: where
//                                                     the last foe went down, on the screen that ran the fight)
// and gives back
//   { step(dt, { st, t, me }), act(name, me), end() }   every frame · a beat asked for something (me: this screen's hero is in
//                                                     it) · it goes
// Every screen builds its own, so nothing here may be left to chance.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from '../engine/renderer.js';
import { player } from '../state.js';
import { V3, clamp } from '../utils.js';
import { dispose } from './twists/kit.js';
import { seeded } from '../world/arenas/kit.js';
import { archPanel, roundBlock } from '../world/shapes.js';
import { toonUnique, inkify, hullGeo, inkHull, ARENA_INK_GROW } from '../world/ink.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { puff } from '../fx/ink.js';
import { playerPos } from '../player/helpers.js';
import { net } from '../net/session.js';
import { partnerPuppet } from '../net/partner.js';
import { sfx } from '../audio/sfx.js';
import { squelch, grind } from '../audio/knock.js';
import { ARROW_LINE, arrowShape, knock, ripple, knuckles, LAND, TAPS } from './rook.js';
import { commsSpeaker } from './story.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { hear } from './hear.js';
import { endingState } from './endings.js';
import { smallHelm, helmRow, SMALL_HELM } from '../world/small-helm.js';
import { solids } from '../state.js';
import { solidsChanged } from '../world/collision.js';
import { hunterAt, hunterFell, hunterEyes, hunterPart, updateHunter, clearHunter } from './hunter.js';
import { ROOK } from '../data/rook.js';

const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const stage = (at) => { const g = new THREE.Group(); g.position.set(at.x, at.y, at.z); g.rotation.y = at.yaw; g.userData.noBake = true; scene.add(g); return g; };
const leave = (g) => { scene.remove(g); dispose(g); };
// a lamp of its own while a hero is near enough to see by it (fx/lights.js holds the scene's count of them)
function lamp(p, color, power, reach, near = 16){
  let L = null, k = 0;
  return { step(dt, on = true){ const me = playerPos(), want = on && Math.hypot(me.x - p.x, me.z - p.z) < near; if (want && !L) L = holdPoolLight(color, 0, reach); k = clamp(k + (want ? dt * 1.6 : -dt * 2.5), 0, 1);
      if (L){ L.position.copy(p); L.intensity = power * k; if (k <= 0){ releasePoolLight(L); L = null; } } },
    end(){ if (L) releasePoolLight(L); L = null; } };
}

// whoever is in it with his hands: the host's hero, on every screen (null: he is too far off to be, and nobody is)
function hands(p){ const Q = net.role === 'guest' ? partnerPuppet(0) : player, g = Q && Q.group; return g && Q.rig && Math.hypot(g.position.x - p.x, g.position.z - p.z) < 2 ? Q.rig : null; }
const palm = (arm, out) => { arm.wr.updateWorldMatrix(true, false); return arm.wr.localToWorld(out.set(0, -0.1, 0.04)); };

/* ---------- SCRATCHES: what a boy cuts in a steel wall with the edge of whatever he has ----------
   list: [x, y, how far, which way (rad, 0: straight down), how wide]. Bright metal, with the burr of it dark round the edge */
function scratches(list, seed = 7){
  const R = seeded(seed), bright = [], burr = [];
  for (const [x, y, len, a = 0, w = 0.016] of list){
    const n = 5, L = [], r = [], B = [], b = [], bend = (R() - 0.5) * 0.05 * len;
    for (let i = 0; i <= n; i++){
      const u = i / n, wide = w * (0.35 + 0.75 * Math.sin(Math.min(1, u * 1.15 + 0.12) * Math.PI) ** 0.6) * (0.8 + R() * 0.4), off = Math.sin(u * Math.PI) * bend + (R() - 0.5) * 0.004, d = len * (u - 0.5);
      const at = (s, k) => new THREE.Vector2(x + Math.cos(a) * (off + s * k) + Math.sin(a) * d, y - Math.cos(a) * d + Math.sin(a) * (off + s * k));
      L.push(at(-1, wide / 2)); r.push(at(1, wide / 2)); B.push(at(-1, wide / 2 + 0.008)); b.push(at(1, wide / 2 + 0.011));
    }
    bright.push(new THREE.ShapeGeometry(new THREE.Shape([...L, ...r.reverse()]))); burr.push(new THREE.ShapeGeometry(new THREE.Shape([...B, ...b.reverse()])));
  }
  return inked(mergeGeometries(bright), mergeGeometries(burr));
}
function inked(face, edge, color = 0xe9eef0){
  const g = new THREE.Group(), m = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })), e = new THREE.Mesh(edge, new THREE.MeshBasicMaterial({ color: 0x0d1014, side: THREE.DoubleSide }));
  m.position.z = 0.007; e.position.z = 0.004; g.add(e, m); return g;
}
// his arrow, cut there: its point at (x, y), size high, leaning by tilt
function arrowCut(x, y, size, tilt = 0){ const g = inked(arrowShape(), arrowShape(0.14)); g.scale.set(size, size, 1); g.position.set(x, y, 0); g.rotation.z = tilt; return g; }

export const MARKS = {
  /* ---------- THE GALLOWS: twelve nights on a wall ----------
     Fives, the way anybody counts, and his arrow over the ninth. Beside them, higher up, the line he cuts at the top of his
     own head once a year, with the same arrow on it. On the wall he shared with Skye there are the dents of a small fist */
  tally({ at, spot }){
    const g = stage(at), N = [], X = 0.2, gap = 0.076, five = 0.45, top = 1.3;
    const x = (n) => X + Math.floor(n / 5) * five + (n % 5) * gap - 0.36, R = seeded(3);
    for (let n = 0; n < 12; n++) N.push(n % 5 === 4 ? [x(n) - gap * 2.5, top, 0.4, 1.12, 0.015] : [x(n), top + (R() - 0.5) * 0.025, 0.21 + R() * 0.03, (R() - 0.5) * 0.12, 0.017]);
    g.add(scratches(N, 11)); g.add(arrowCut(x(8) + 0.004, top + 0.145, 0.15, 0.1));
    const H = 1.77, hx = -0.3; g.add(scratches([[hx, H, 0.42, Math.PI / 2 - 0.03, 0.02]], 5)); g.add(arrowCut(hx + 0.03, H + 0.035, 0.17, -0.12));
    const dent = new THREE.MeshBasicMaterial({ color: 0x12161c, transparent: true, opacity: 0.75, depthWrite: false }), rim = new THREE.MeshBasicMaterial({ color: 0xaeb8c0, transparent: true, opacity: 0.5, depthWrite: false });
    [[0.62, 1.12], [0.74, 1.05], [0.68, 1.2]].forEach(([z, y], i) => { for (const [m, r, k] of [[rim, 0.052, 0.004], [dent, 0.04, 0.007]]){ const q = new THREE.Mesh(new THREE.CircleGeometry(r, 9), m); q.position.set(-1.1 + k, y, z); q.rotation.y = Math.PI / 2; q.rotation.z = i; g.add(q); } });
    g.traverse(o => { o.userData.noBake = true; });
    const L = lamp(spot(0.25, 2.62, 1.25), 0xffd2a0, 5.2, 5.5), ninth = spot(x(8) - 0.02, top, 0.2), mine = spot(hx + 0.12, H - 0.02, 0.2), hand = new THREE.Vector3(), from = new THREE.Vector3(); let to = null, k = 0;
    return {
      act(name, me){ if (!me) return; from.copy(to ? hand : ninth); to = name === 'touch' ? ninth : name === 'line' ? mine : null; k = 0; player.grip = { L: 0.22, R: 0.4 }; if (!to) player.kneel = {}; else sfx(1500, 0.05, 'triangle', 0.015, 1200); },
      step(dt, S){ L.step(dt, S.st < 4); if (!to || !S.me) return; k = Math.min(1, k + dt * 1.7); hand.lerpVectors(from, to, smooth(k)); player.kneel = { hand }; },
      end(){ L.end(); leave(g); },
    };
  },

  /* ---------- THANE: a hunter's comm, still talking ----------
     It lies where the Houndmaster dropped it, clicking to itself, and it shows a ring for every word said on it. From the
     moment you listen it is on your palm, and you can knock on it */
  comm({ at, spot, D }){
    const g = stage(at), C = handset(), down = new THREE.Vector3(0.12, 0.055, 0.1), home = spot(D.stand[0][0], 0, D.stand[0][1]), hand = new THREE.Vector3(), p = new THREE.Vector3(), l = new THREE.Vector3();
    g.add(C.g); const L = lamp(spot(0.1, 0.5, 0.35), 0xffb050, 1.5, 3); let t = 0, tick = 0, tap = -1, struck = false, off = false;
    return {
      act(name, me){
        if (name === 'knock') knock('comm', C.g.getWorldPosition(p), { size: 0.55 });
        if (name === 'tap'){ tap = 0; struck = false; if (me) player.grip = { L: 1, R: 0.55 }; }
        if (name === 'cut'){ off = true; squelch(C.g.getWorldPosition(p), 0.55, 1.5); }
      },
      step(dt, S){
        t += dt; const R = S.st >= 3 ? hands(home) : null, who = commsSpeaker(), live = !off && (who === ROOK || D.on.includes(who));
        if (S.st > 3){ L.step(dt, false); C.g.visible = false; return; }   // (he keeps it)
        if (R){ palm(R.armR, hand); C.g.position.copy(g.worldToLocal(l.copy(hand).setY(hand.y + 0.085))); C.g.rotation.set(-0.9, 0.12, 0.05); }
        else { C.g.position.copy(down); C.g.rotation.set(-Math.PI / 2 + 0.1, 0.5, 0); }
        // its lamp is on while somebody has it open, and winks at you while they don't
        C.lit(off ? 0 : live ? 1 : t % 1.3 < 0.16 ? 0.9 : 0.15); L.step(dt, !off && (live || S.st < 3));
        if ((tick -= dt) <= 0 && (live || S.st > 0 && S.st < 3 && !off)){ tick = live ? 0.42 : 2.1; C.g.getWorldPosition(p); squelch(p, live ? 0.05 : 0.12, live ? 0.4 : 0.8); ripple(p, live ? 0.42 : 0.6, live ? 0.6 : 0.5); }
        if (tap >= 0){
          tap += dt; if (tap >= LAND && !struck){ struck = true; knock('comm', C.g.getWorldPosition(p), { size: 0.55, k: 0.9 }); }
          if (S.me){ const k = knuckles(tap); C.g.getWorldPosition(l); player.kneel = { reach: 1, look: l.clone(), hand: new THREE.Vector3(l.x, l.y + 0.12 + k * 0.13, l.z) }; }
          if (tap > TAPS + 0.45){ tap = -1; if (S.me) player.grip = { L: 0.3, R: 0.55 }; }
        } else if (S.me){ player.kneel = { reach: 1, look: C.g.getWorldPosition(l).clone() }; player.grip = player.grip || { L: 0.3, R: 0.55 }; }
      },
      end(){ L.end(); leave(g); },
    };
  },

  /* ---------- JAKKU: the arrow you can only read from the air ----------
     The yard's plates, laid out in rows by somebody who was only told to sort them. On the ground it is scrap on the sand,
     and you walk over it all morning. `at` is its point: it runs D.size m back from there along the frame's +x, his arrow
     turned a quarter round (game/rook.js) */
  arrow({ at, spot, D }){
    const g = stage(at), mid = spot(D.size * 0.45, 0, 0); g.add(...laidOut(D.size));
    return { act(name, me){ if (me) player.kneel = { look: mid }; sfx(392, 1.6, 'sine', 0.035, 330); }, step(){}, end(){ leave(g); } };
  },

  /* ---------- CALDUS: the one facing the wall ----------
     A rack of helmets for children, every one of them looking at you but one. He takes it down and turns it over, and it is
     inside the crown, where nobody who never put one on would think to look: his arrow, and TRAP. The Magistrate has been
     waiting for you to get that far. at is the middle of the rack's foot. The mission's own prize (game/endings.js) is what
     comes off it, so it isn't shown until it is on your back */
  shelf({ at, spot }){
    const g = stage(at), rows = [[], []], put = (x, y, yaw) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y - SMALL_HELM.rim * HELM, RACK.z).scale(new THREE.Vector3(HELM, HELM, HELM)), R = seeded(5);
    for (const y of RACK.shelves) for (let i = 0; i < 5; i++){ const x = (i - 2) * RACK.step; if (y !== TURNED[1] || x !== TURNED[0]) rows[y === TURNED[1] ? 0 : 1].push(put(x, y, (R() - 0.5) * 0.12)); }
    const [up5, low5] = rows.map(q => helmRow(q)), H = smallHelm(); g.add(rack(), up5, low5); H.scale.setScalar(HELM); H.userData.inside.add(warning()); scene.add(H);
    // (somebody can walk round it, not through it)
    const c = Math.abs(Math.cos(at.yaw)) > 0.5, box = { x: at.x, z: at.z, hx: c ? 1.9 : 0.36, hz: c ? 0.36 : 1.9, h: 2.7, box: true }; solids.push(box); solidsChanged();
    const L = lamp(spot(0, 2.5, 1.3), 0xfff0e0, 2.2, 7, 22), blue = lamp(spot(MAG_AT[0], 1.6, MAG_AT[1]), 0x6ab8ff, 5, 9, 40);
    const home = spot(TURNED[0], TURNED[1] - SMALL_HELM.rim * HELM, RACK.z), up = new THREE.Vector3(0, 1, 0), eye = new THREE.Vector3(), p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), out = new THREE.Vector3(Math.sin(at.yaw), 0, Math.cos(at.yaw)), side = new THREE.Vector3(Math.cos(at.yaw), 0, -Math.sin(at.yaw));
    // where he has it, how far over it is turned (rad: at PI / 2 its mouth is straight to you), and which hands are on it
    const HOLD = { shelf: { at: home, tip: 0 }, read: { at: spot(0.28, 1.8, 0.58), tip: 2.5, both: true }, low: { at: spot(0.0, 1.38, 1.62), tip: 1.9, turned: true }, show: { at: spot(0.12, 1.86, 1.72), tip: 1.62, turned: true, both: true } };
    let from = HOLD.shelf, to = HOLD.shelf, k = 1, on = false, F = null, seen = 0;
    const lay = (h, k0) => { const s = h.turned ? -1 : 1; a.copy(p).addScaledVector(side, s * 0.315).addScaledVector(out, s * 0.13); b.copy(p).addScaledVector(side, -s * 0.315).addScaledVector(out, s * 0.13); player.touch = { at: a.clone(), left: h.both ? b.clone() : null, look: k0, lean: h === HOLD.shelf ? 0.1 : 0.03, elbow: h.both ? 0.12 : 1 }; };
    const move = (h) => { from = { at: p.clone(), tip: from.tip + (to.tip - from.tip) * smooth(k) }; to = h; k = 0; };
    return {
      act(name, me){
        if (name === 'reach'){ on = true; if (me) player.grip = { L: 0.35, R: 0.4 }; }
        if (name === 'take'){ move(HOLD.read); if (me) player.grip = { L: 0.35, R: 0.35 }; sfx(1900, 0.09, 'triangle', 0.03, 1300); }
        if (name === 'read') sfx(147, 1.9, 'sine', 0.05, 131);
        if (name === 'mag'){ from = to = HOLD.low; k = 1; if (!F){ const m = spot(...[MAG_AT[0], 0, MAG_AT[1]], a); F = makeFigure('THE IRON MAGISTRATE', m.x, m.z, at.yaw + Math.PI, { holo: true }); if (F) F.g.userData.noBake = true; } seen = 0; sfx(320, 0.4, 'sine', 0.06, 760); }
        if (name === 'show') move(HOLD.show);
        if (name === 'shut'){ sfx(88, 0.7, 'sawtooth', 0.06, 60); grind(at, 1.6); }
      },
      step(dt, S){
        const E = endingState(); if (E.prize) E.prize.m.visible = E.taken;
        L.step(dt, S.st < 4); blue.step(dt, !!F && S.st === 3);
        k = Math.min(1, k + dt / 0.75); const s = smooth(k); p.lerpVectors(from.at, to.at, s); if (k < 1 && from.at !== to.at) p.y += Math.sin(s * Math.PI) * 0.05;
        up5.visible = H.visible = S.st < 4 && !E.taken; if (S.st === 3){   // (the top row is what he can carry)
          if (!on) p.copy(home); }
        H.position.copy(p); H.quaternion.setFromAxisAngle(up, at.yaw + Math.PI).premultiply(q.setFromAxisAngle(side, -(from.tip + (to.tip - from.tip) * s)));
        if (S.me){ if (on) lay(to, to.turned && F ? eye.copy(F.g.position).setY(F.g.position.y + 2.6).clone() : p.clone()); else player.touch = null; }
        if (F){ seen += dt; F.talk = commsSpeaker() === F.name; F.look = playerPos(); if (F.target) hear(F.target, F.name); stepFigure(F, dt); if (S.st > 3){ dropFigure(F); F = null; } else F.holo.op = (S.shot === 'mag' ? 0.34 : 0.55) * clamp(seen / 0.35, 0, 1); }   // (a picture made of light: up close there is more of it)
      },
      end(){ L.end(); blue.end(); if (F) dropFigure(F); const i = solids.indexOf(box); if (i >= 0){ solids.splice(i, 1); solidsChanged(); } leave(g); leave(H); },
    };
  },

  /* ---------- KHEL DAR: the droid's question ----------
     VX-7 on its back where you left it, with a little of it still going. It gets itself up to sit when you come near, and he
     puts a hand on its chest: what he came for is in there */
  droid({ at, spot, D, fell }){
    const lie = fell || [spot(0, 0, 0.85).x, spot(0, 0, 0.85).z, at.yaw], p = spot(0, 0, -0.35), seat = { x: p.x, z: p.z, yaw: at.yaw }; hunterAt(...lie); hunterFell(1);
    const home = spot(D.stand[0][0], 0, D.stand[0][1]), held = spot(0.34, 1.42, 0.38), core = memoryCore(), chest = new THREE.Vector3(), hand = new THREE.Vector3(), eye = new THREE.Vector3(), out = new THREE.Vector3(home.x - p.x, 0, home.z - p.z).normalize(); scene.add(core.g); core.g.visible = false;
    const L = lamp(spot(0.9, 2.1, -0.5), 0xffd8b0, 3.4, 5); let life = 1, dying = 0, pull = -1, t = 0, on = 0, sit = 0;
    return {
      act(name, me){ if (name === 'hand'){ on = 1; if (me) player.grip = { L: 0.35, R: 0.4 }; } if (name === 'out') dying = 1; if (name === 'core'){ pull = 0; if (me) player.grip = { L: 0.75, R: 0.4 }; hunterPart('chest', chest); squelch(chest, 0.2, 0.9); sfx(1250, 0.12, 'triangle', 0.03, 620); } },
      step(dt, S){
        if (S.st > 1 && !sit) sfx(210, 0.7, 'sawtooth', 0.03, 120);
        t += dt; if (S.st > 1) sit = S.st > 2 ? 1 : Math.min(1, sit + dt / 1.5); if (dying){ dying = Math.max(0.0001, dying - dt / 0.9); life = dying > 0.001 ? dying : 0; }
        hunterFell(S.st > 3 ? 0 : life, sit, seat);
        const me = playerPos(); hunterEyes(life > 0 ? eye.set(me.x, me.y + (S.st === 3 ? 1.7 : 2.6), me.z) : null); updateHunter(dt); L.step(dt, S.st < 4);
        const R = S.st === 3 ? hands(home) : null; hunterPart('chest', chest).addScaledVector(out, 0.24).setY(chest.y + 0.3); if (pull >= 0) pull = Math.min(1, pull + dt * 1.5);
        if (S.me){ hand.copy(chest); if (pull > 0) hand.lerp(held, smooth(pull)); player.kneel = { hand: on ? hand.clone() : null, lean: pull > 0 ? 0 : 0.3 * on, look: pull > 0.3 ? hand.clone() : hunterPart('head', eye).clone() }; }
        core.g.visible = pull > 0.05 && !!R; if (core.g.visible){ palm(R.armL, core.g.position); core.g.position.y += 0.05; core.g.rotation.set(0.5, at.yaw + 0.6, 0.35); core.lit(0.7 + 0.3 * Math.sin(t * 9)); }
      },
      end(){ L.end(); clearHunter(); leave(core.g); },
    };
  },

  /* ---------- DUREN: the gate ----------
     The arch on the front of the citadel's gatehouse, shut (world/arenas/ironroad-look.js stands it there: this hangs a door
     in it). He knocks. Somebody knocks back, and the door goes down into the ground on a passage with a fire at the far end */
  gate({ at, spot }){
    const g = stage(at), D = gateLeaf(), T = passage(); g.add(T.g, D);
    const fire = lamp(spot(0, 1.6, 1.5), 0xff8a3a, 9, 11, 40), on = spot(0.4, 1.86, 0.36), rest = spot(0.44, 1.8, 0.56), fist = new THREE.Vector3(), mid = spot(0, 1.45, 0.3); let tap = -1, struck = false, up = false, open = -1;
    return {
      act(name, me){
        if (name === 'fist'){ up = true; if (me) player.grip = { L: 0.4, R: 1 }; }
        if (name === 'knock'){ tap = 0; struck = false; }
        if (name === 'lower') up = false;
        if (name === 'answer') knock('gate', mid, { k: 0.42, size: 1.1 });
        if (name === 'open'){ open = 0; grind(mid, SINK); }
      },
      step(dt, S){
        if (tap >= 0){ tap += dt; if (tap >= LAND && !struck){ struck = true; knock('gate', on, { size: 0.8 }); } if (tap > TAPS + 0.5) tap = -1; }
        if (S.me) player.touch = up ? { at: fist.lerpVectors(on, rest, tap >= 0 ? knuckles(tap) : 1).clone() } : null;
        if (open < 0 && S.st > 3) open = SINK;   // (gone past it: it is open all the same)
        if (open >= 0){
          open += dt; const k = clamp(open / SINK, 0, 1), y = k * k * (1.6 - 0.6 * k); D.position.y = -y * 3.25; D.position.x = k < 1 ? Math.sin(open * 61) * 0.012 : 0; D.visible = k < 1;
          if (k < 1 && Math.random() < dt * 26){ const x = (Math.random() - 0.5) * 3.2; spot(x, 0.1, 0.5, fist); puff(V3(fist.x, fist.y, fist.z), 0x9a8076, 1.3 + Math.random(), 0.8, V3((Math.random() - 0.5) * 1.6, 0.7, 1.4)); }
        }
        T.step(dt, open < 0 ? 0 : clamp(open / SINK, 0, 1)); fire.step(dt, open > 0.3);
      },
      end(){ fire.end(); leave(g); },
    };
  },
};

/* ---------- the rack the small helmets stand on, and what is cut inside one of them ---------- */
const HELM = 1.08, RACK = { shelves: [1.0, 1.7], step: 0.64, z: 0.0 }, TURNED = [0.64, 1.7], MAG_AT = [-0.9, 5.6];
function rack(){
  const g = new THREE.Group(), iron = toonUnique(0x46536a), panel = toonUnique(0x73849a), gold = toonUnique(0xe0a040), snow = toonUnique(0xeaf4fa), bar = toonUnique(0xb8c4d0), lit = new THREE.MeshBasicMaterial({ color: 0xfff0d0, toneMapped: false });
  const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), bars = [], ribs = [];
  const all = (list, m, ink) => { const q = new THREE.Mesh(mergeGeometries(list), m); q.receiveShadow = true; if (ink){ q.castShadow = true; inkify(q, ink); } g.add(q); };
  for (let x = -1.5; x < 1.6; x += 0.6) ribs.push(B(0.05, 2.1, 0.03, x, 1.42, -0.255));
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) bars.push(B(0.44, 0.13, 0.22, (i - (5 - r) / 2) * 0.5, 0.4 + r * 0.145, 0.02));
  all([B(3.7, 2.2, 0.07, 0, 1.44, -0.31)], panel, 0.02);
  all([...[-1.82, 1.82].flatMap(x => [B(0.13, 2.62, 0.13, x, 1.31, -0.28), B(0.13, 2.62, 0.13, x, 1.31, 0.26)]), ...[0.3, ...RACK.shelves].map(y => B(3.64, 0.07, 0.64, 0, y - 0.035, 0)), B(3.95, 0.11, 0.95, 0, 2.66, 0.05)], iron, 0.022);
  all(ribs, iron); all([0.3, ...RACK.shelves].map(y => B(3.5, 0.055, 0.02, 0, y - 0.035, 0.33)), gold); all(bars, bar, 0.014);
  all([roundBlock(1.95, 0.17, 0.5, { r: 0.3, batter: 0.1, lip: 0.1, seg: 2 }).translate(0, 2.715, 0.05)], snow); all([B(3.3, 0.045, 0.06, 0, 2.585, 0.42)], lit);
  g.traverse(o => { o.userData.noBake = true; }); return g;
}
// his arrow over the word, cut with a nail by somebody who still writes one of the letters the wrong way round
function warning(){
  const g = new THREE.Group(), L = [], W = 0.034, H = 0.052, y0 = -0.075, line = (x, a, b) => { const p = [x + a[0] * W, y0 + a[1] * H], q = [x + b[0] * W, y0 + b[1] * H], dx = q[0] - p[0], dy = q[1] - p[1]; L.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(dx, dy) * 1.08, Math.atan2(dx, -dy), 0.0072]); };
  const T = [[[0, 1], [1, 1.02]], [[0.5, 1], [0.46, 0]]], RB = [[[1, 0], [0.96, 1]], [[0.96, 1], [0.16, 0.86]], [[0.16, 0.86], [0.96, 0.5]], [[0.7, 0.5], [0.02, 0]]], A = [[[0, 0], [0.5, 1.05]], [[0.5, 1.05], [1, -0.02]], [[0.2, 0.36], [0.82, 0.38]]], P = [[[0.06, 0], [0, 1]], [[0, 1], [0.9, 0.84]], [[0.9, 0.84], [0.04, 0.46]]];
  [T, RB, A, P].forEach((c, i) => { for (const [a, b] of c) line(-0.1 + i * 0.054, a, b); });
  g.add(scratches(L, 23)); const r = arrowCut(0.004, 0.0, 0.085, 0.14); g.add(r); return g;
}

/* ---------- plates of hull laid flat in rows, filling his arrow L m long ---------- */
const PLATE = { row: 0.94, wide: 1.3, gap: 0.15, thick: 0.05 }, PALE = [0xe6dfcd, 0xd6cdb8, 0xc9c0ab, 0xefe9da, 0xd0c9bb], RUST = [0xb5532c, 0xc4683a], RUSTED = 0.07;
function laidOut(L){
  const R = seeded(29), plates = [], trim = [], c = new THREE.Color(), tint = (geo, hex) => { c.setHex(hex); const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo; };
  // what of it lies v of the way up, as [from, to] across it
  const across = (v) => { const X = []; ARROW_LINE.forEach(([x0, y0], i) => { const [x1, y1] = ARROW_LINE[(i + 1) % ARROW_LINE.length]; if ((y0 > v) !== (y1 > v)) X.push(x0 + (x1 - x0) * (v - y0) / (y1 - y0)); }); X.sort((a, b) => a - b); return X.reduce((o, x, i) => i % 2 ? [...o, [X[i - 1], x]] : o, []); };
  for (let d = PLATE.row * 0.7; d < L; d += PLATE.row + PLATE.gap) for (const [a, b] of across(d / L)){
    const n = Math.max(1, Math.round((b - a) * L / (PLATE.wide + PLATE.gap))), W = Array.from({ length: n }, () => 0.7 + R() * 0.6), all = W.reduce((p, q) => p + q, 0); let z = a * L;
    for (const w of W){
      const wide = (b - a) * L * w / all, x = d + (R() - 0.5) * 0.16, m = new THREE.Matrix4().makeRotationY((R() - 0.5) * 0.13).setPosition(x, PLATE.thick / 2, z + wide / 2), long = Math.max(0.3, wide - PLATE.gap), deep = PLATE.row * (0.86 + R() * 0.16), old = R() < RUSTED;
      plates.push(tint(new THREE.BoxGeometry(deep, PLATE.thick, long), (old ? RUST : PALE)[Math.floor(R() * (old ? 2 : 5))]).applyMatrix4(m));
      if (long > 0.8 && R() < 0.4) trim.push(new THREE.BoxGeometry(deep * 0.62, 0.012, long * (0.2 + R() * 0.45)).translate(0, PLATE.thick / 2 + 0.004, (R() - 0.5) * long * 0.2).applyMatrix4(m));
      z += wide;
    }
  }
  const m = toonUnique(0xffffff), t = toonUnique(0xa89f8c); m.vertexColors = true; const out = [new THREE.Mesh(mergeGeometries(plates), m), new THREE.Mesh(mergeGeometries(trim), t)];
  out[0].add(new THREE.Mesh(hullGeo(out[0].geometry), inkHull(0.045, ARENA_INK_GROW))); for (const q of out){ q.receiveShadow = true; q.userData.noBake = true; } return out;
}

/* ---------- a hunter's comm: as big as a brick, and as well made ---------- */
function handset(){
  const g = new THREE.Group(), body = toonUnique(0x343a44), trim = toonUnique(0x596270), red = toonUnique(0xb23a2c), dark = new THREE.MeshBasicMaterial({ color: 0x0a0b0f }), glow = new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false }), hot = new THREE.Color(0xffb84a), cold = new THREE.Color(0x3a2410);
  const add = (geo, m, x, y, z) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); g.add(q); return q; };
  inkify(add(roundBlock(0.086, 0.27, 0.038, { r: 0.022, batter: 0, lip: 0.02, seg: 2 }), body, 0, 0, 0), 0.009);
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.108, 0.011, 0.006), dark, 0, 0.082 - i * 0.023, 0.038);
  add(new THREE.BoxGeometry(0.178, 0.026, 0.082), red, 0, -0.052, 0); add(new THREE.BoxGeometry(0.1, 0.046, 0.01), trim, 0, -0.098, 0.036); for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.02, 0.022, 0.008), dark, -0.03 + i * 0.03, -0.098, 0.042);
  add(new THREE.CylinderGeometry(0.013, 0.016, 0.12, 8), trim, -0.056, 0.19, 0); add(new THREE.SphereGeometry(0.018, 8, 6), red, -0.056, 0.252, 0); const eye = add(new THREE.SphereGeometry(0.017, 10, 8), glow, 0.056, 0.112, 0.036);
  g.scale.setScalar(1.08); g.traverse(o => { o.userData.noBake = true; });
  return { g, lit(k){ glow.color.copy(cold).lerp(hot, k); eye.scale.setScalar(1 + 0.35 * k); } };
}
/* ---------- a droid's memory, out of its chest: a finger of glass in a brass clip ---------- */
function memoryCore(){
  const g = new THREE.Group(), brass = toonUnique(0xb98a3e), glow = new THREE.MeshBasicMaterial({ color: 0x9adfff, toneMapped: false }), a = new THREE.Color(0x4a9ac8), b = new THREE.Color(0xd8f4ff);
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.13, 10), glow)); for (const y of [-0.075, 0.075]){ const q = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 10), brass); q.position.y = y; g.add(q); inkify(q, 0.006); }
  g.traverse(o => { o.userData.noBake = true; }); return { g, lit(k){ glow.color.copy(a).lerp(b, k); } };
}
/* ---------- the citadel's door, and what is behind it ---------- */
const SINK = 2.4, WIDE = 3.2, HIGH = 3.0;   // s it takes to go down into the ground · the arch it hangs in (m)
function gateLeaf(){
  const g = new THREE.Group(), iron = toonUnique(0x4a434c), band = toonUnique(0x2d2830), stud = toonUnique(0x7d727c), fire = new THREE.MeshBasicMaterial({ color: 0xff7a2a, toneMapped: false });
  const leaf = new THREE.Mesh(new THREE.ExtrudeGeometry(archOf(WIDE, HIGH), { depth: 0.08, bevelEnabled: false, curveSegments: 10 }), iron); leaf.position.z = 0.14; g.add(leaf);
  const at = [], rivets = []; for (const y of [0.34, 1.12, 1.76]) at.push(new THREE.BoxGeometry(WIDE - 0.06, 0.2, 0.05).translate(0, y, 0.235)); at.push(new THREE.BoxGeometry(0.07, 2.86, 0.03).translate(0, 1.42, 0.226));
  for (const y of [0.34, 1.12, 1.76]) for (let x = -1.38; x < 1.45; x += 0.46) rivets.push(new THREE.SphereGeometry(0.044, 7, 5).scale(1, 1, 0.6).translate(x, y, 0.265));
  g.add(new THREE.Mesh(mergeGeometries(at), band), new THREE.Mesh(mergeGeometries(rivets), stud), new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.13, 0.05).translate(0, 2.24, 0.225), fire));
  g.traverse(o => { o.userData.noBake = true; }); return g;
}
function archOf(w, h){ const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); s.closePath(); return s; }
// a passage painted on the wall behind it, one arch inside another down to the fire at the far end (as it looks from EYE m up)
function passage(){
  const g = new THREE.Group(), EYE = 1.75, mats = [];
  [[1, 0x1a0a0c], [0.8, 0x3a1210], [0.63, 0x6a2012], [0.49, 0xa83a16], [0.38, 0xf0772a], [0.27, 0xffc266]].forEach(([k, c], i) => {
    const m = new THREE.MeshBasicMaterial({ color: 0x000000 }), q = new THREE.Mesh(archPanel(WIDE, HIGH, 10), m); m.userData.to = new THREE.Color(c); mats.push(m); q.scale.set(k, k, 1); q.position.set(0, EYE * (1 - k), 0.114 + i * 0.004); g.add(q);
  });
  g.traverse(o => { o.userData.noBake = true; });
  let t = 0; return { g, step(dt, k){ t += dt; mats.forEach((m, i) => m.color.copy(m.userData.to).multiplyScalar(k * (i > 2 ? 0.92 + 0.08 * Math.sin(t * 11 + i) * Math.sin(t * 6.3) : 1))); } };
}

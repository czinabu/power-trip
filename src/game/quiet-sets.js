// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT IS ON THE TABLE in the quiet scenes (data/quiet.js has the words and the lenses, game/quiet.js plays them): one set each,
// laid out in the scene's own frame, and what a beat's `act` does with it. A set is
//
//   (C) → { act(what, late), step(dt) }     C: game/quiet.js kit():
//     box, cyl, add, gear   things, put down in the frame · light(color, k, far, x, y, z)   one lamp of the pool
//     them, you             { hand(side, where | null), look(where | null), eyes } — side: -1 left, 1 right. where: () => [x, y, z] in the frame
//     move(o, to, secs, { rot, arc, late })   something carried there · mouth(who)   where a cup goes
//     S                     the scene (game/in-hand.js): fill is how far a hold has got
// Hands follow what they hold, never the other way round.

import * as THREE from 'three';
import { clamp } from '../utils.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { flame } from '../world/shapes.js';
import { toon } from '../world/ink.js';
import { heroFigure, stepFigure, dropFigure, makeFigure, drawBlade } from './cast.js';
import { stepBody, unarm } from './bodies.js';
import { folkFigure } from '../data/temple-folk.js';
import { bucketMesh } from './rook.js';
import { keepsakeHeld } from './keepsake.js';
import { paper } from '../engine/paper.js';
import { warshipMesh } from '../world/craft/warship.js';
import { CRADLE } from '../data/warship.js';

const smooth = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const on = (o, x = 0, y = 0, z = 0) => () => [o.position.x + x, o.position.y + y, o.position.z + z];   // a hand on something, wherever it goes
const WOOD = 0x584c40, CLAY = 0x8a7464, IRON = 0x3c4046;
const knock = (n, at = 0) => { for (let i = 0; i < n; i++) setTimeout(() => { sfx(150, 0.09, 'square', 0.05, 88); sfx(420, 0.05, 'triangle', 0.06, 240); }, at + i * 330); };
const tap = (f = 900, v = 0.04) => { sfx(f, 0.06, 'triangle', v, f * 0.6); };

// two seats of the one sort, one under each of them
const seats = (C, w, d, color, make = 'box') => { for (const P of [C.them, C.you]) if (P.high > 0) make === 'box' ? C.box(w, P.high, d, color, P.x, P.high / 2, P.z, P.yaw) : C.cyl(w * 0.5, w * 0.56, P.high, color, P.x, P.high / 2, P.z); };

// a lightsaber with nobody's blade in it, lying across a hand
function hiltMesh(C, x, y, z, ring = 0xc9a24a){ const h = C.add(new THREE.Group(), x, y, z); h.visible = false; C.cyl(0.017, 0.017, 0.2, 0x8c9096, 0, 0, 0, h); C.cyl(0.021, 0.021, 0.05, 0x2a2622, 0, -0.05, 0, h); C.cyl(0.022, 0.018, 0.035, ring, 0, 0.1, 0, h); h.rotation.z = Math.PI / 2; return h; }

export const SETS = {
  /* ---------- the second cup ---------- */
  tea(C){
    seats(C, 0.62, 0.62, 0x4c4640, 'cyl'); C.cyl(0.4, 0.44, 0.09, WOOD, 0, 0.44, 0.08); C.cyl(0.1, 0.16, 0.4, 0x443c34, 0, 0.2, 0.08);
    const cup = (x, z) => { const o = C.add(new THREE.Group(), x, 0.485, z); C.cyl(0.046, 0.034, 0.085, CLAY, 0, 0.042, 0, o); const t = new THREE.Mesh(new THREE.CircleGeometry(0.038, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a2412 })); t.position.y = 0.0855; o.add(t); return { o, t }; };
    cup(-0.24, 0.2);
    const other = cup(0.22, 0.16), pot = C.gear('find-kettle', 0.85) || C.add(new THREE.Group()); pot.position.set(-0.16, 0.485, -0.12); pot.rotation.y = 0.5;
    const lamp = C.gear('find-lamp', 0.8); if (lamp) lamp.position.set(0.12, 0.485, -0.2);
    C.light(0xffcc98, 3.4, 6, 0.1, 1.5, 0.85);
    const stream = C.cyl(0.006, 0.006, 0.2, 0x8a5a2a, 0.2, 0.68, 0.16); stream.visible = false; other.t.scale.setScalar(0.6);
    let pour = -1; const sip = () => { const p = other.o.position, k = smooth((p.y - 0.5) / 0.7); return [p.x + 0.1 - 0.13 * k, p.y + 0.04 - 0.11 * k, p.z - 0.02 - 0.05 * k]; };   // (from over it, to under it)
    return {
      act(what, late){
        if (what === 'pour'){ pour = late; C.them.hand(1, on(pot, -0.06, 0.19, 0.0)); C.them.eyes = () => [0.1, 0.5, 0.1]; }
        if (what === 'drink'){ pour = 9; C.you.hand(1, sip); C.move(other.o, () => C.mouth('you'), 0.9, { late, rot: 0.5, wait: 0.35 }); if (late < 1) setTimeout(() => tap(500, 0.03), 300); }
        if (what === 'rest'){ C.you.hand(1, on(other.o, 0.03, 0.05, -0.02)); C.you.hand(-1, on(other.o, 0.03, 0.04, 0.05)); C.move(other.o, [0.52, 0.74, 0.02], 1.0, { late }); C.them.eyes = () => [other.o.position.x, other.o.position.y, other.o.position.z]; }
      },
      step(dt){
        if (pour < 0) return; pour += dt; const p = pour, up = smooth(p / 0.7) * (1 - smooth((p - 2.0) / 0.6)), tip = smooth((p - 0.55) / 0.4) * (1 - smooth((p - 1.8) / 0.3));
        pot.position.set(-0.16 + up * 0.2, 0.485 + up * 0.2, -0.12 + up * 0.22); pot.rotation.z = -tip * 0.6; pot.rotation.y = 0.5 - up * 0.5;
        const run = tip > 0.7; if (run && !stream.visible) sfx(520, 0.9, 'sine', 0.012, 780); stream.visible = run; if (run) other.t.scale.setScalar(Math.min(1, other.t.scale.x + dt * 0.5));
        if (p > 2.6 && p < 8){ pour = 8; C.them.hand(1, null); C.them.eyes = null; }
        if (p > 8) other.t.scale.setScalar(1);
      },
    };
  },

  /* ---------- everybody's name ---------- */
  names(C){
    seats(C, 0.7, 0.5, 0x5c6a72); C.box(0.92, 0.5, 0.62, 0x565048, 0, 0.25, 0.08); C.box(0.98, 0.04, 0.68, 0x7a705c, 0, 0.5, 0.08);
    const c = paper(1024, 640), tex = new THREE.CanvasTexture(c.canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const LIST = ['PELL', 'JOSS', 'ODA', 'TIB', 'MARN', 'little SESK', 'WREN', 'ILO', 'DAV', 'KESH', 'other DAV', 'SUNI', 'RHO', 'BEX', 'ANNIK', 'TAL', 'NIM', 'ORRY', 'FEN', 'JUN', 'SELA', 'MOT', 'KIT', 'ASHA', 'BRAM', 'TOVE', 'LUX', 'PIP', 'ZARA', 'HOB', 'IDRIS'], NEW = 'OREN VAEL'; let was = -1;
    const write = (n, done) => {   // n: how many of theirs are down · done: how much of the last one is
      c.fillStyle = '#e4d6b4'; c.fillRect(0, 0, 1024, 640); c.strokeStyle = 'rgba(120,96,60,.35)'; c.lineWidth = 3; for (const x of [256, 512, 768]){ c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 640); c.stroke(); } c.beginPath(); c.moveTo(0, 320); c.lineTo(1024, 320); c.stroke();   // (it has been folded)
      c.fillStyle = '#33261c'; c.textBaseline = 'middle'; LIST.slice(0, n).forEach((w, i) => { c.save(); c.translate(44 + Math.floor(i / 6) * 196, 58 + i % 6 * 74); c.rotate(Math.sin(i * 7) * 0.03); c.font = '600 ' + (36 + i * 5 % 8) + 'px "Segoe Print","Comic Sans MS","Chalkboard SE",cursive'; c.fillText(w, 0, 0, 184); c.restore(); });
      if (done > 0){ c.save(); c.beginPath(); c.rect(0, 500, 300 + 470 * done, 140); c.clip(); c.fillStyle = '#1c2c4a'; c.font = 'italic 700 76px Georgia,"Times New Roman",serif'; c.fillText(NEW, 300, 566); c.restore(); } tex.needsUpdate = true;
    };
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.52).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d0c0 })); C.add(page, 0, 0.526, 0.1);
    const pen = C.cyl(0.0045, 0.0045, 0.15, 0x7a2a1c, -0.2, 0.6, 0.12); pen.clear(); pen.rotation.z = 0.5; C.light(0xffdcb0, 3.4, 6, 0.1, 1.6, 0.9); write(29, 0);
    // some of the others, asleep on the deck behind them
    const beds = C.low ? [[1.5, -1.5, 1.2, 1]] : [[1.55, -1.45, 1.25, 1], [-1.6, -1.7, -1.4, 3], [0.1, -2.1, 1.65, 0]], kids = beds.map(([x, z, yaw, seed]) => {
      const target = heroFigure(folkFigure('youngling', seed)), F = { name: '', g: target.group, target, kind: 'hero', own: true, scale: 0.62, walk: null, talk: false, look: null, t: seed, gest: 0, turn: 0, sort: 'pupil', seed, child: true, busy: true };
      F.g.scale.setScalar(0.62); C.scene.add(F.g); const p = C.at(x, 0, z); F.g.position.copy(p); stepFigure(F, 1 / 60); F.g.rotation.set(-Math.PI / 2, C.yaw + yaw, 0, 'YXZ'); F.g.position.y = p.y + 0.16; if (F.target.eyes) F.target.eyes.visible = false;
      const s = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon([0x4a5a6a, 0x7a4a3a, 0x5a6a4a, 0x6a5a7a][seed])); const q = C.add(s, x - Math.sin(yaw) * 0.5, 0.0, z - Math.cos(yaw) * 0.5); q.scale.set(0.3, 0.27, 0.56); q.rotation.y = yaw; return F; });
    let writing = false, at = 0;
    const nib = () => [pen.position.x + 0.03, pen.position.y + 0.02, pen.position.z];
    return {
      act(what){
        if (what === 'write'){ writing = true; C.them.hand(1, nib); C.them.eyes = () => [0, 0.5, 0.1]; }
        if (what === 'wrote'){ C.S.fill = 1; write(30, 1); at = 2; C.you.hand(1, null); pen.position.set(0.3, 0.545, 0.3); pen.rotation.z = 1.5; tap(700, 0.02); }
        if (what === 'rest') C.them.eyes = C.you.eyes = () => [0, 0.5, 0.1];
      },
      step(dt){
        if (writing){ at += dt; const k = Math.min(1, at / 2.2); pen.position.set(-0.3 + 0.12 * k + Math.sin(at * 22) * 0.008, 0.6, 0.02 + Math.sin(at * 13) * 0.012); if (at > 2.2){ writing = false; write(30, 0); C.them.hand(1, null); C.them.eyes = null; at = 0; pen.position.set(0.1, 0.545, 0.33); pen.rotation.z = 1.5; } return; }
        if (C.asking === 'writename'){ const f = C.S.fill; if (Math.abs(f - was) > 0.015){ was = f; write(30, f); if (Math.random() < 0.3) sfx(2600, 0.03, 'triangle', 0.006, 2000); } C.you.hand(1, nib); C.you.eyes = () => [0.05, 0.5, 0.3]; C.them.eyes = C.you.eyes; pen.rotation.z = -0.5; pen.position.set(-0.17 + 0.36 * f, 0.6 + (f > 0.02 && f < 1 ? Math.abs(Math.sin(f * 60)) * 0.006 : 0.03), 0.295); }
        else if (at > 1){ at = 1; C.you.eyes = C.them.eyes = null; }
      },
      drop(){ for (const F of kids) dropFigure(F); tex.dispose(); },
    };
  },

  /* ---------- one pipe, two cells ---------- */
  pipe(C){
    const W = 0x8a8378, W2 = 0x6e695f, FL = 0x5a564e, grates = [];
    const room = (x, w) => {   // three walls and a floor, open to the lens
      C.box(w, 2.9, 0.16, W, x, 1.45, -0.86); for (const s of [-1, 1]) C.box(0.16, 2.9, 4.6, W2, x + s * w / 2, 1.45, 1.44); C.box(w, 0.04, 5.0, FL, x, 0.02, 1.6);
      for (const y of [0.42, 2.3]) C.box(w - 0.2, 0.07, 0.1, IRON, x, y, -0.76);
      for (let i = 0; i < 5; i++) C.box(0.012, 0.1 + i % 3 * 0.03, 0.01, 0x8a9098, x - w * 0.36 + i * 0.07, 1.65, -0.772);   // (somebody has been counting)
    };
    const grate = (x) => {
      const o = C.add(new THREE.Group(), x, 0.86, -0.75); C.cyl(0.27, 0.27, 0.09, IRON, 0, 0, 0, o).rotation.x = Math.PI / 2; C.cyl(0.215, 0.215, 0.1, 0x07090c, 0, 0, 0.004, o).rotation.x = Math.PI / 2;
      for (let i = -2; i <= 2; i++) C.box(0.026, Math.sqrt(0.215 ** 2 - (i * 0.08) ** 2) * 2, 0.03, 0x6a727c, i * 0.08, 0, 0.05, 0, false, o); grates.push(o); return o;
    };
    room(0.1, 4.4); room(-8.8, 3.6); const mine = grate(-0.12), hers = grate(-8.42);
    C.box(0.8, 0.36, 0.5, 0x3c4450, 0.5, 0.18, -0.42, C.you.yaw); C.box(0.72, 0.3, 0.5, 0x3c4450, -9, 0.15, -0.42, C.them.yaw);
    C.light(0xdfe6ff, 16, 9, -0.7, 1.9, 2.0); C.light(0xffc890, 8, 8, -8.3, 2.2, 1.5);
    C.them.eyes = () => [-8.8, 0.25, 0.9]; C.you.eyes = () => [-0.4, 1.3, 0.3]; let held = false;
    const palm = (o, w) => () => [o.position.x + w, 0.86, -0.6], call = () => { for (const f of [330, 247]) sfx(f, 0.7, 'sine', 0.012, f * 0.9); };   // (the pipe rings a little under a voice)
    return {
      act(what, late){
        if (what === 'hark' && late < 1) call();
        if (what === 'heard'){ C.them.eyes = () => [-8.2, 1.0, 0.25]; if (late < 1) call(); }
        if (what === 'hand'){ C.them.hand(-1, palm(hers, -0.05)); C.you.hand(1, palm(mine, 0.05)); }
        if (what === 'rest'){ C.you.hand(1, null); C.them.eyes = () => [-8.2, 1.0, 0.25]; }
      },
      step(){ if (C.asking === 'ongrate' && C.S.fill > 0.03 && !held){ held = true; tap(300, 0.03); C.you.hand(1, palm(mine, 0.05)); } },
    };
  },

  /* ---------- two hundred and twelve ---------- */
  steps(C){
    // the flight they sit on, going down toward the lens: the top one is the floor's edge
    for (let i = 0; i < 4; i++) C.box(7.5, 0.18, 0.5, i % 2 ? 0x7c7468 : 0x877e70, 0, 0.36 - 0.09 - i * 0.12 + (i ? 0 : 0), i * 0.42 - 0.12);
    C.light(0xe0d8f0, 11, 9, 0.1, 2.3, 2.6);
    return {
      act(what){
        if (what === 'join') C.seat('them', [-0.6, 0, 0.35], 0.36);
        if (what === 'sat') C.seat('you', [0.6, 0, -0.35], 0.36);
        if (what === 'count'){ C.them.eyes = () => [-0.2, 0, 2.2]; C.you.eyes = () => [0.2, 0, 2.4]; }
      }, step(){},
    };
  },

  /* ---------- her master's lightsaber ---------- */
  hilt(C){
    const p = C.at(1.9, 0, 0.1), man = makeFigure('COMMANDER SEXTON', p.x, p.z, C.yaw - 1.5, { scene: true }), F = C.F; if (man) unarm(man);
    const hilt = hiltMesh(C, 0.2, 1.05, -0.35);
    C.light(0xc8dcff, 5, 9, -0.3, 2.9, 1.8); let lit = false, glow = null; const ASIDE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.14);
    const his = () => [1.9, 2.0, 0.1], wrist = [-0.32, 1.38, 0.32], low = [-0.52, 1.0, 0.36]; let w = [...low], want = low, hold = false;
    const blade = (on) => { lit = on; if (F && F.target){ drawBlade(F.target, on); if (on) F.target.saberHand.quaternion.premultiply(ASIDE); F.grip = { L: 0.35, R: on ? 1 : 0.35 }; } };   // (turned a little in her hand, so that it lies before you and not in your sleeve)
    C.them.eyes = C.you.eyes = null;
    return {
      act(what, late){
        if (what === 'light'){ blade(true); want = wrist; C.them.hand(1, () => w); C.them.eyes = his; if (late < 0.4) SFX.ignite('ataru', C.at(...wrist)); if (!glow) glow = C.light(0x35c8ff, 5, 6, -0.1, 1.7, 0.4); }
        if (what === 'held'){ C.S.fill = 1; hold = true; C.you.hand(1, () => [w[0] - 0.02, w[1] + 0.06, w[2] + 0.02]); }
        if (what === 'out'){ blade(false); want = low; hold = false; C.you.hand(1, null); if (glow) glow.intensity = 0; if (late < 0.4) SFX.retract('ataru', C.at(...wrist)); C.them.eyes = null; }
        if (what === 'offer'){ C.them.hand(1, null); hilt.visible = true; C.move(hilt, [-0.16, 1.44, 0.04], 0.9); C.you.hand(1, on(hilt, 0.08, -0.02, -0.04)); C.them.eyes = on(hilt); }
        if (what === 'back'){ C.move(hilt, [0.12, 1.08, -0.32], 0.7, { then(){ hilt.visible = false; C.you.hand(1, null); } }); C.them.eyes = his; }
        if (what === 'rest') C.them.eyes = () => [-2.5, 1.5, 3];
      },
      step(dt){
        for (let i = 0; i < 3; i++) w[i] += (want[i] - w[i]) * Math.min(1, dt * 4);
        if (C.asking === 'herarm') C.you.hand(1, () => [w[0] - 0.02, w[1] + 0.06, w[2] + 0.02]);
        const q = C.at(-0.75, 0, 0.1); if (man) stepBody(man, dt, { look: q, talk: !!C.S && C.S.speaker === 'COMMANDER SEXTON' });
      },
      drop(){ if (F && F.target && lit) drawBlade(F.target, false); if (man) dropFigure(man); },
    };
  },

  /* ---------- the same lightsaber, and only the man who shot its owner to hand it to ---------- */
  asked(C){
    const hilt = hiltMesh(C, 0.5, 1.05, 0.1), down = () => [0.1, 0.4, 0.5], you = () => [C.you.x, 0, C.you.z];   // (one of the trooper models bends its whole back to look up at a face: at the ground under it, its head is level)
    C.light(0xc8dcff, 5, 9, 0, 2.9, 1.8); C.them.eyes = you; C.you.eyes = null;
    return {
      act(what){
        if (what === 'still') C.you.eyes = down;
        if (what === 'offer'){ hilt.visible = true; C.move(hilt, [0.1, 1.4, 0.16], 0.9); C.you.hand(1, on(hilt, 0.08, -0.02, -0.02)); C.you.eyes = null; }
        if (what === 'back'){ C.move(hilt, [0.55, 1.06, 0.12], 0.8, { then(){ hilt.visible = false; C.you.hand(1, null); } }); }
        if (what === 'rest') C.them.eyes = () => [-2.5, 1.5, 3];
      },
      step(){},
    };
  },

  /* ---------- hers, before the last stair ---------- */
  // (she hums his three notes, off the cradle: data/warship.js. The ship they came off hangs over them with its lights out)
  hers(C){
    const hilt = hiltMesh(C, -0.72, 1.1, 0.1, 0xe0b04a), own = C.F && C.F.target && C.F.target.saberHand, ship = C.add(warshipMesh({ sun: [0.5, 0.7, 0.4], dark: 0.55, haze: 0x4a4a80, hazed: 0.5, lit: false }), -14, 118, -250);
    hilt.scale.setScalar(1.45); ship.scale.setScalar(190); ship.rotation.set(0.16, 0.95, 0.12);
    const hum = (n) => CRADLE.tune.slice(0, n).forEach(([t, f]) => setTimeout(() => { sfx(f * 2, 0.62, 'sine', 0.05, f * 1.99); sfx(f * 4, 0.5, 'sine', 0.008, f * 3.98); }, 500 + t * 1150));
    C.light(0xc8d4ff, 6, 9, -0.2, 3.0, 2.0); const out = [0.0, own ? 1.74 : 1.55, 0.12], away = () => [-3, 3.2, -4]; C.them.eyes = away;
    return {
      act(what, late){
        const now = late < 0.4;
        if (what === 'hum' && now) hum(3);
        if (what === 'offer'){ C.them.eyes = on(hilt); if (own) own.visible = false; hilt.visible = true; C.them.hand(1, on(hilt, -0.13, 0.03, 0)); C.move(hilt, out, 0.9, { late }); if (now) tap(700, 0.05); }
        if (what === 'taken'){ C.them.eyes = null; if (!own) C.them.hand(1, null); C.you.hand(1, on(hilt, 0.12, 0.03, 0)); /* a look at it, and onto your own belt */ C.you.hand(1, on(hilt, 0.09, -0.02, 0)); C.move(hilt, [0.1, 1.84, 0.26], 0.55, { late, rot: 0.25, then(){ C.you.eyes = null; C.move(hilt, [0.72, 1.06, 0.14], 0.7, { wait: 0.9, then(){ hilt.visible = false; C.you.hand(1, null); if (now) tap(900, 0.05); } }); } }); C.you.eyes = on(hilt); }
        if (what === 'again'){ C.them.eyes = away; if (now) hum(2); }   // (and hears herself)
      },
      step(){
        const T = C.S && C.S.shot; if (T === 'them' && !hilt.visible && C.them.eyes === away && C.t > 4) C.them.eyes = null;
        if (C.asking === 'hersaber') C.you.hand(1, on(hilt, 0.12, 0.03, 0));
        if (hilt.position.x > 0.08) C.them.hand(1, null);
      },
      drop(){ if (own) own.visible = true; },
    };
  },

  /* ---------- he hates this soup ---------- */
  bowls(C){
    seats(C, 0.6, 0.46, 0x4c443a); for (let i = 0; i < 7; i++){ const a = i / 7 * 6.28; C.cyl(0.07, 0.09, 0.12, 0x4a4440, Math.cos(a) * 0.3, 0.05, -0.1 + Math.sin(a) * 0.3); }
    for (const a of [0.3, 1.5, 2.6]){ const o = C.cyl(0.035, 0.045, 0.5, 0x2a1c14, 0, 0.09, -0.1); o.rotation.set(Math.PI / 2 - 0.25, a, 0, 'YXZ'); }
    const hot = new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false }), core = new THREE.MeshBasicMaterial({ color: 0xffe9a0, toneMapped: false }), F = [[0.15, 0.42, hot, 1], [0.12, 0.34, hot, 5], [0.08, 0.24, core, 3]].map(([r, h, m, s]) => { const o = C.add(new THREE.Mesh(flame(r, h, s), m), 0, 0.1 + h / 2, -0.1); o.userData.h = h; return o; });
    const lamp = C.light(0xffa868, 4, 7, 0, 0.45, 0.6), bowl = (x, y, z) => { const o = C.add(new THREE.Group(), x, y, z), b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 10, 0, 6.29, Math.PI / 2, Math.PI / 2), toon(CLAY, { side: THREE.DoubleSide })), s = new THREE.Mesh(new THREE.CircleGeometry(0.088, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x5a3a20 })); b.scale.y = 0.7; s.position.y = -0.02; o.add(b, s); return o; };
    const hers = bowl(-0.62, 0.72, 0.28), mine = bowl(-0.6, 0.78, 0.02); let t = 0;
    C.them.hand(-1, on(mine, -0.16, 0.0, -0.04)); C.them.hand(1, on(hers, -0.16, 0.0, 0.03));   // (the wrist outside the rim: the fingers go under)
    C.them.eyes = () => [0, 0.4, -0.1];
    return {
      act(what, late){
        if (what === 'offer'){ C.them.eyes = null; C.move(mine, [-0.12, 0.9, 0.06], 0.8, { late }); }
        if (what === 'take'){ C.them.hand(-1, null); C.them.eyes = () => [0, 0.4, -0.1]; C.you.hand(1, on(mine, 0.15, 0.0, -0.07)); C.you.hand(-1, on(mine, 0.15, 0.0, 0.07)); C.move(mine, [0.5, 0.86, 0.02], 0.9, { late, wait: 0.25 }); C.you.eyes = () => [0.4, 0.8, 0]; tap(420, 0.04); }
        if (what === 'ate'){ C.move(mine, [0.52, 0.82, 0.02], 0.7, { late }); C.you.eyes = null; tap(480, 0.03); }
        if (what === 'down'){ C.you.hand(-1, null); C.move(mine, [0.5, 0.74, -0.1], 0.6, { late }); C.them.eyes = null; }
      },
      step(dt){
        t += dt; const w = 0.86 + Math.sin(t * 11) * 0.07 + Math.sin(t * 17.3) * 0.05; if (lamp) lamp.intensity = 4 * w;
        F.forEach((o, i) => { const k = 1 + Math.sin(t * (9 + i * 3) + i) * 0.13; o.scale.set(1, k, 1); o.position.y = 0.1 + o.userData.h * k / 2; o.rotation.y += dt * (1.2 + i); });
        if (C.asking === 'eat'){ const k = smooth(C.S.fill * 1.6), [x, y, z] = C.mouth('you'); mine.position.set(0.5 + (x - 0.5) * k, 0.86 + (y - 0.05 - 0.86) * k, 0.02 + (z - 0.02) * k); mine.rotation.z = -0.5 * k; } else if (mine.rotation.z) mine.rotation.z *= 1 - Math.min(1, dt * 6);
      },
    };
  },

  /* ---------- three, and then three ---------- */
  hull(C){
    seats(C, 0.9, 0.55, 0x4c443a); const plate = 0x6c7074; C.box(3.4, 2.3, 0.14, plate, 0, 1.15, -0.78); for (const x of [-1.68, 1.68]) C.box(0.2, 2.5, 0.26, IRON, x, 1.25, -0.72);
    for (const y of [0.3, 2.2]) C.box(3.4, 0.1, 0.2, IRON, 0, y, -0.72); for (const x of [-0.55, 0.58]) C.box(0.05, 1.8, 0.17, 0x5a5e62, x, 1.25, -0.77);
    for (const x of [-1.4, -0.7, 0.42, 0.74, 1.4]) for (const y of [0.5, 1.95]){ const r = C.cyl(0.025, 0.025, 0.03, 0x8a8e90, x, y, -0.7); r.rotation.x = Math.PI / 2; }
    C.box(0.5, 0.09, 0.05, 0xffc890, 0, 2.02, -0.69, 0, true); C.light(0xffd8b0, 3.4, 6, 0, 1.9, 0.9);
    let k = -1, w = -1, who = null; const spot = { you: [0.4, 1.36, -0.66], them: [-0.33, 0.98, -0.66] }, P = [0, 0, 0];
    const rap = (id, n, late) => { who = C[id]; w = late; k = n; const s = spot[id]; who.hand(id === 'you' ? 1 : -1, () => { const q = w < 0.45 ? 0.1 : Math.max(0, Math.cos((w - 0.45) / 0.33 * 6.28)) * -0.1 + 0.1; P[0] = s[0]; P[1] = s[1]; P[2] = s[2] + (w > 0.45 + k * 0.33 ? 0.16 : q); return P; }); who.eyes = () => s; if (late < 0.3) knock(n, 450); };
    return {
      act(what, late){
        if (what === 'knock') rap('you', 3, late);
        if (what === 'answer'){ C.you.hand(1, null); C.you.eyes = null; rap('them', 3, late); }
        if (what === 'more'){ C.them.hand(-1, null); C.them.eyes = () => [-0.2, 0.7, 0.4]; rap('you', 3, late); }
      },
      step(dt){ if (w >= 0){ w += dt; if (w > 0.6 + k * 0.33 + 0.3 && who){ who.hand(1, null); who.hand(-1, null); who.eyes = null; w = -1; } } },
    };
  },

  /* ---------- leave the dent ---------- */
  dent(C){
    seats(C, 0.62, 0.56, 0x4c443a); C.box(0.7, 0.62, 0.5, 0x4a3a2c, 0, 0.31, -0.2); C.box(0.74, 0.05, 0.54, 0x9a7a3a, 0, 0.6, -0.2); C.light(0xffd0a0, 3.4, 6, 0.1, 1.9, 0.9);
    const b = C.add(bucketMesh(), -0.5, 1.02, 0.1); b.rotation.set(0.1, 1.2, 0.12); const wrench = C.gear('find-wrench', 1) || C.add(new THREE.Group()); wrench.position.set(-0.36, 1.2, 0.3); wrench.rotation.set(0, 0.4, 0.9); keepsakeHeld(true);
    C.them.hand(-1, on(b, -0.1, -0.1, -0.16)); C.them.eyes = on(b); let work = -1, hit = 0, belt = false;
    return {
      act(what, late){
        if (what === 'work'){ work = late; C.them.hand(1, on(wrench, -0.06, 0, 0)); }
        if (what === 'belt'){ belt = true; work = -1; C.them.hand(-1, null); C.them.hand(1, null); C.them.eyes = null; C.you.hand(1, on(b, 0.12, 0, -0.14)); C.you.hand(-1, on(b, 0.12, 0, 0.14)); C.move(b, [0.52, 0.98, 0.06], 0.8, { late, wait: 0.25, then: () => C.move(b, [0.86, 0.72, -0.24], 0.7, { late: Math.max(0, late - 1.05), wait: 0.3, then: () => { b.visible = false; keepsakeHeld(false); C.you.hand(1, null); C.you.hand(-1, null); C.you.eyes = null; tap(300, 0.05); } }) }); C.you.eyes = on(b); }
      },
      step(dt){
        if (work >= 0){ work += dt; const q = work % 0.75, d = q < 0.12 ? q / 0.12 : 1 - smooth((q - 0.12) / 0.5); wrench.position.set(-0.36 - d * 0.03, 1.21 - d * 0.1, 0.3 - d * 0.03); if (q < hit && work < 2.6 || hit === 0 && work < 0.1){ sfx(1300, 0.12, 'triangle', 0.05, 900); sfx(300, 0.05, 'square', 0.02, 160); } hit = q; if (work > 2.6){ work = -1; wrench.rotation.set(Math.PI / 2, 0, 0.6); C.move(wrench, [0.1, 0.645, -0.2], 0.6); C.them.hand(1, on(b, -0.02, -0.16, 0.14)); C.them.eyes = null; } }
        if (!belt && C.asking === 'tobelt'){ C.them.eyes = on(b); if (b.position.x < -0.2) b.position.x += dt * 0.35; }
      },
      drop(){ keepsakeHeld(false); },
    };
  },

  /* ---------- one ration bar ---------- */
  bar(C){
    seats(C, 0.7, 0.5, 0x4c5866); C.box(0.66, 0.6, 0.46, 0x5e6a74, 0, 0.3, -0.22); C.box(0.7, 0.05, 0.5, 0x6c4640, 0, 0.58, -0.22); C.light(0xe0ecf8, 3.4, 6, 0.1, 1.9, 1.0);
    const half = (s) => { const o = new THREE.Group(); C.box(0.07, 0.032, 0.075, 0x8a6a3c, s * 0.035, 0, 0, 0, false, o); C.box(0.05, 0.036, 0.08, 0xb8c0c8, s * 0.05, 0, 0, 0, false, o); return o; }, L = C.add(half(-1), -0.5, 1.02, 0.12), R = C.add(half(1), -0.5, 1.02, 0.12), wrap = C.box(0.16, 0.037, 0.082, 0xb8c0c8, -0.5, 1.02, 0.12), tag = C.box(0.045, 0.039, 0.084, 0xc23a30, 0, 0, 0, 0, false, wrap);
    let shake = 1, t = 0, open = false; C.them.hand(-1, on(wrap, -0.09, -0.02, -0.02)); C.them.hand(1, on(wrap, -0.05, -0.02, 0.06)); C.them.eyes = on(wrap); void tag;
    return {
      act(what, late){
        if (what === 'open'){ open = true; shake = 0; C.them.hand(-1, null); C.them.hand(1, null); C.them.eyes = null; C.you.hand(1, on(wrap, 0.08, -0.02, -0.05)); C.you.hand(-1, on(wrap, 0.08, -0.02, 0.05)); C.you.eyes = on(wrap); C.move(wrap, [0.44, 1.04, 0.1], 0.6, { late, wait: 0.2, then: () => { wrap.visible = false; L.position.copy(wrap.position); R.position.copy(wrap.position); if (late < 1){ sfx(2400, 0.12, 'sawtooth', 0.02, 900); tap(300, 0.05); } C.you.eyes = null; } }); }
        if (what === 'half'){ C.you.hand(-1, on(L, 0.08, -0.02, 0.02)); C.you.hand(1, on(R, 0.06, -0.02, -0.02)); C.move(L, [-0.42, 1.04, 0.14], 0.8, { late, then: () => { C.you.hand(-1, null); C.them.hand(1, on(L, -0.06, -0.02, 0.02)); C.move(L, () => C.mouth('them'), 1.0, { wait: 1.2 }); C.move(R, () => C.mouth('you'), 1.0, { wait: 1.5 }); } }); }
      },
      step(dt){ t += dt; if (shake && !open){ const s = 0.006 + 0.004 * Math.sin(t * 1.7); wrap.position.set(-0.5 + Math.sin(t * 41) * s, 1.02 + Math.sin(t * 53 + 1) * s, 0.12 + Math.sin(t * 47 + 2) * s); } L.visible = R.visible = !wrap.visible; },
    };
  },

  /* ---------- it was clean the first time ---------- */
  rifle(C){
    seats(C, 0.7, 0.5, 0x4c5866); C.box(1.1, 0.72, 0.56, 0x5e6a74, 0, 0.36, 0.06); C.box(1.14, 0.05, 0.6, 0x3e4852, 0, 0.72, 0.06); C.light(0xe0ecf8, 3.4, 6, 0.1, 1.9, 1.0);
    const r = C.add(new THREE.Group(), 0.06, 0.8, 0.12), D = 0x22262b, bx = (w, h, d, c, x, y, z) => C.box(w, h, d, c, x, y, z, 0, false, r); bx(0.42, 0.07, 0.05, D, 0, 0, 0); bx(0.2, 0.045, 0.042, 0x3a4048, 0.04, 0.05, 0); bx(0.16, 0.05, 0.045, 0x7a5c2e, 0.26, -0.02, 0).rotation.z = 0.12; bx(0.045, 0.11, 0.04, 0x7a5c2e, 0.1, -0.07, 0).rotation.z = 0.3; bx(0.1, 0.03, 0.052, 0x7a6a3a, -0.1, 0.02, 0);
    r.rotation.set(-1.35, 0.12, 0); const br = C.add(new THREE.Group(), -0.4, 0.8, 0.22); { const q = C.cyl(0.017, 0.017, 0.4, 0x4a5058, 0, 0, 0, br); q.rotation.z = Math.PI / 2; const m = C.cyl(0.027, 0.027, 0.08, D, -0.2, 0, 0, br); m.rotation.z = Math.PI / 2; }
    br.rotation.y = 0.7; const rag = C.box(0.09, 0.03, 0.07, 0x9a3a2e, -0.42, 0.83, 0.2); let t = -1, locked = false;
    C.them.hand(-1, on(br, -0.08, 0, -0.1)); C.them.hand(1, on(rag, -0.05, 0.02, 0.03)); C.them.eyes = on(br);
    return {
      act(what, late){
        if (what === 'wipe') t = late;
        if (what === 'lock'){ locked = true; t = -1; C.them.hand(-1, null); C.them.hand(1, null); C.them.eyes = () => [0, 0.8, 0.1]; C.you.hand(1, on(r, 0.16, 0.06, -0.02)); C.you.hand(-1, on(br, 0.05, 0.03, 0.05)); C.you.eyes = on(r); br.rotation.set(0, 0.12, 0); C.move(br, [-0.3, 0.81, 0.165], 0.55, { late, wait: 0.25, then: () => { if (late < 0.8){ tap(260, 0.08); SFX.land && sfx(1500, 0.07, 'square', 0.03, 700); } br.position.set(-0.3, 0.8, 0.165); C.you.hand(-1, null); } }); }
        if (what === 'hand'){ C.you.hand(1, null); C.you.eyes = null; C.them.eyes = null; C.them.hand(1, on(r, -0.16, 0.06, 0.03)); }
      },
      step(dt){
        if (t >= 0 && !locked){ t += dt; const s = Math.sin(t * 5.2) * 0.13; rag.position.set(-0.42 + s * 0.76, 0.835, 0.22 - s * -0.64 * 0.5); if (t > 5) t = 5 + (t - 5) % 1; }
        if (!locked && C.asking === 'barrel') C.them.eyes = null;
      },
    };
  },

  /* ---------- the beds nearest the door ---------- */
  beds(C){
    C.light(0xc8dcff, 7, 8, 0, 2.7, 1.9); let grip = false; const mid = [0, 1.52, 0.02], brow = () => { const [x, y, z] = C.mouth('them'); return [x - 0.12, y + 0.2, z + 0.27]; };
    return {
      act(what, late){
        if (what === 'salute') C.them.hand(1, brow);
        if (what === 'shake'){ grip = true; C.them.hand(1, () => [mid[0] + 0.03, mid[1], mid[2] + 0.03]); C.you.hand(1, () => [mid[0] - 0.03, mid[1], mid[2] - 0.03]); if (late < 0.5) setTimeout(() => SFX.knock && tap(220, 0.05), 350); }
        if (what === 'let'){ grip = false; C.them.hand(1, null); C.you.hand(1, null); }
      },
      step(){ if (C.asking === 'herhand' && !grip) C.them.hand(1, () => [mid[0], mid[1], mid[2] + 0.03]); if (grip) mid[1] = 1.5 + Math.sin(C.t * 7) * 0.012; },
    };
  },
};

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SABER CEREMONY'S SET (game/ceremony.js runs the scene, data/ceremony.js has its words): the temple dojo in the hours
// before dawn, moonlight through one tall window, candles on the boards, and the Jedi on their knees with the pieces of a
// lightsaber hanging in the air in front of them. It is its own scene, drawn through the game's own post while it is up
// (ui/showcase.js renderShowcase hands it the frame). `place`: the story's own is out on the temple terrace (outside(), below).
//
// What is on the floor and in the air is one saber built from the picks (player/model buildSaberModel), its pieces moved
// apart: `raise` lifts them off the cloth, `join` slides them home, `lit` runs the blade out, `take` puts it in the hand.
// THE BUILDER (`free`) is the same room with the pieces already up: closer, quicker, and `glow` puts the saber together and
// lights it, or takes it apart again, in whatever order that takes. A drag turns the pieces (turnStage), and a piece can be
// pointed at (pieceAt).

import * as THREE from 'three';
import { composer, renderPass, scene, camera, bloomPass, standPost, hemi } from '../engine/renderer.js';
import { inkRim, heroRim } from '../player/model/styles.js';
import { buildHeroModel, buildSaberModel } from '../player/model/index.js';
import { mergeLook } from '../player/model/appearance.js';
import { fitStaffBlades } from '../player/model/weapons.js';
import { solveArm } from '../player/anim/ik.js';
import { guardPose, applySaberPose, releaseSaberPose, saberPose } from '../player/anim/saber.js';
import { stepCloth, settleCloth } from '../player/model/cloth.js';
import { blink, holdHands } from '../player/model/life.js';
import { lookOf, heroLook } from '../player/mesh.js';
import { CAST } from '../data/cast.js';
import { STANCES } from '../data/stances.js';
import { offSaberOf } from '../data/saber-parts.js';
import { G } from '../state.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;

const SCALE = 1.5;                     // the pieces, over their carried size while they hang there (they come to hand at their own)
const AIR = V(0.04, 0.93, 0.66);       // where they hang: the grip's middle
const CLOTH = V(0.04, 0.045, 0.86);    // where they lie before it
const HIPS = 0.37;                     // the hips' height, kneeling
// the saber in the hands at the end, held out upright in front, the pommel well over the knees: chest space, as data/poses.js.
// The off hand waits open beside it while the saber is on its way, then takes the pommel
const HELD = { hand: V(0.13, 0.05, 0.53), off: { hand: V(-0.06, -0.1, 0.5), pole: V(-0.8, -0.7, 0).normalize() }, blade: V(0.03, 1, 0.1).normalize(), pole: V(0.75, -0.65, 0).normalize(), two: true, twist: 0, torso: 0, lean: 0, gaze: 0 }, WAIT = { ...HELD, two: false };
const CAUGHT = 0.82;                   // how far along its way to the hand the fingers close on it
const REACH = { L: V(-0.33, -0.06, 0.3), R: V(0.33, -0.06, 0.3) }, REST = { L: V(-0.2, -0.36, 0.24), R: V(0.2, -0.36, 0.24) };   // the hands: held out under the pieces · on the knees
const POLE = { L: V(-0.8, -0.7, -0.1).normalize(), R: V(0.8, -0.7, -0.1).normalize() };
// the camera: from, to, and how fast it goes there
const SHOTS = {
  wide: { at: V(1.6, 1.25, 5.0), to: V(-0.42, 0.86, 0), rate: 9 },
  near: { at: V(0.24, 1.16, 3.5), to: V(0.03, 1.0, 0.2), rate: 1.1 },
  lit: { at: V(1.15, 0.92, 3.75), to: V(-0.02, 1.2, 0.1), rate: 0.75 },
  close: { at: V(0.2, 1.2, 3.95), to: V(0.03, 1.0, 0.2), rate: 1.6 },     // the builder: the pieces
  held: { at: V(1.3, 1.15, 6.5), to: V(0.05, 1.3, 0.1), rate: 1.5 },          // ...and the lit saber, whole
};
// how far up the picture each one sits, clear of the words under it (of the screen's height): wide, upright phone, phone on its side
const LIFT = { near: [0.1, 0.12, 0.17], close: [0.1, 0.13, 0.12], held: [0.13, 0.11, 0.13], lit: [0.03, 0.03, 0.03], wide: [0.09, 0.09, 0.09] };

let set = null, cam = null, bits = null;   // built the first time it is asked for
const C = { open: false, fig: null, vael: null, saber: null, col: 0x35c8ff, t: 0, shot: 'wide', focus: null, raise: 0, join: 0, take: 0, lit: 0, want: { raise: 0, join: 0, take: 0, lit: 0 }, swap: {}, len: 1, off: 1, flash: 0, free: false, glow: false, turn: 0, spin: 0, orbit: 0, hover: null, ease: 0, arms: [] };
export const stageOpen = () => C.open;
export const stageState = C;

/* ---------- the room ---------- */
const std = (c, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function canvasTex(w, h, draw){
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const glowTex = () => canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
function build(){
  set = new THREE.Scene(); set.background = new THREE.Color(0x05070d); set.fog = new THREE.Fog(0x070a14, 6, 18);
  cam = new THREE.PerspectiveCamera(31, 1, 0.1, 40);
  const room = new THREE.Group(), add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); room.add(m); return m; };
  set.add(room); const dome = new THREE.HemisphereLight(0x7f96cc, 0x2a1c14, 0.62); set.add(dome);
  const moon = new THREE.DirectionalLight(0x9db8ff, 1.5); moon.position.set(2.6, 4.2, -3.4); set.add(moon);          // through the window behind: the rim of the hair and the shoulders
  const face = new THREE.DirectionalLight(0xb8c6f0, 0.42); face.position.set(-1.5, 2.6, 4); set.add(face);
  const candle = new THREE.PointLight(0xffa04a, 5.2, 7, 1.7); candle.position.set(-1.5, 0.5, 1.15); set.add(candle);
  const back = new THREE.PointLight(0x7f90b8, 5, 9, 1.4); back.position.set(0.9, 2.5, -2.3); set.add(back);           // the moonlight that gets as far as the wall
  const kyber = new THREE.PointLight(C.col, 0, 6, 1.7); set.add(kyber);                                                // the crystal's, then the blade's
  // the boards, waxed dark, and the moonlight lying across them
  const boards = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#2a1c14'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++){ x.fillStyle = `hsl(${18 + i % 3 * 4},${32 + i % 2 * 6}%,${11 + (i * 5) % 7}%)`; x.fillRect(i * 64 + 1, 0, 62, h);
      x.fillStyle = 'rgba(0,0,0,.22)'; for (let k = 0; k < 9; k++) x.fillRect(i * 64 + 6 + (k * 23) % 50, 0, 1, h); x.fillStyle = 'rgba(0,0,0,.7)'; x.fillRect(i * 64, (i * 197) % h, 64, 3); } });
  boards.wrapS = boards.wrapT = THREE.RepeatWrapping; boards.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: boards, roughness: 0.42, metalness: 0.05 })); floor.rotation.x = -PI / 2; room.add(floor);
  // the back wall: dark panels between posts, a rail along them
  const wall = std(0x474c5e, 0.95), post = std(0x6a4630, 0.8), gold = std(0xb08a3c, 0.45, 0.7), Z = -3.6;
  add(new THREE.PlaneGeometry(14, 6), wall, 0, 3, Z);
  for (const x of [-4.6, -3.05, -1.45, 0.2, 2.6, 4.2]) add(new THREE.BoxGeometry(0.2, 6, 0.2), post, x, 3, Z + 0.06);
  add(new THREE.BoxGeometry(14, 0.16, 0.16), post, 0, 0.62, Z + 0.06); add(new THREE.BoxGeometry(14, 0.05, 0.18), gold, 0, 3.55, Z + 0.07);
  // the window: the holy city asleep, a low moon over it
  const sky = canvasTex(512, 640, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1740'); g.addColorStop(0.6, '#27478c'); g.addColorStop(1, '#6d8fc4'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 70; i++) x.fillRect((i * 97) % w, (i * 53) % (h * 0.6), 2, 2);
    x.fillStyle = '#f4f1dc'; x.beginPath(); x.arc(330, 200, 46, 0, 7); x.fill();
    for (const [c, y, n] of [['#1b3168', 470, 9], ['#101e46', 540, 7]]){ x.fillStyle = c; for (let i = 0; i <= n; i++){ const bx = i * w / n - 20, bw = w / n * 0.9, top = y - (i * 67) % 70; x.fillRect(bx, top, bw, h); if (i % 2){ x.beginPath(); x.arc(bx + bw / 2, top, bw * 0.36, PI, 0); x.fill(); } else x.fillRect(bx + bw * 0.4, top - 46, bw * 0.14, 50); } }
    x.fillStyle = '#ffcf7a'; for (let i = 0; i < 16; i++) x.fillRect((i * 131) % w, 500 + (i * 37) % 120, 4, 6); });
  const arch = new THREE.Shape(); arch.moveTo(-0.95, 0); arch.lineTo(0.95, 0); arch.lineTo(0.95, 2.1); arch.absarc(0, 2.1, 0.95, 0, PI, false); arch.lineTo(-0.95, 0);
  const pane = new THREE.ShapeGeometry(arch, 18); { const p = pane.attributes.position, uv = pane.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 0.95) / 1.9, p.getY(i) / 3.05); }
  add(pane, new THREE.MeshBasicMaterial({ map: sky, fog: false }), 1.4, 0.95, Z + 0.08);
  for (const x of [-0.95, -0.32, 0.32, 0.95]) add(new THREE.BoxGeometry(0.07, x * x > 0.5 ? 2.1 : 2.9, 0.12), post, 1.4 + x, 0.95 + (x * x > 0.5 ? 1.05 : 1.45), Z + 0.12);
  for (const y of [0.95, 1.8, 2.65]) add(new THREE.BoxGeometry(1.96, 0.07, 0.14), post, 1.4, y, Z + 0.12);
  add(new THREE.TorusGeometry(0.97, 0.05, 6, 26, PI), post, 1.4, 3.05, Z + 0.12);
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 5.2), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x5f86e8, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  shaft.rotation.set(-PI / 2, 0, -0.3); shaft.position.set(0.7, 0.006, -1); room.add(shaft);
  // the doorway: lamplight from the passage behind it
  add(new THREE.PlaneGeometry(1.3, 2.5), new THREE.MeshBasicMaterial({ color: 0x7a4a1e, fog: false }), -2.25, 1.25, Z + 0.09);
  const dg = add(new THREE.PlaneGeometry(3.4, 4.4), new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xff9a3c, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), -2.25, 1.35, Z + 0.12);
  for (const x of [-2.94, -1.56]) add(new THREE.BoxGeometry(0.12, 2.6, 0.24), post, x, 1.3, Z + 0.12);
  add(new THREE.BoxGeometry(1.5, 0.14, 0.24), post, -2.25, 2.58, Z + 0.12);
  // the round mat, the cloth the pieces lie on
  const mat = canvasTex(256, 256, (x) => { x.fillStyle = '#6d5a3a'; x.fillRect(0, 0, 256, 256); for (let r = 126; r > 4; r -= 5){ x.strokeStyle = r % 10 ? '#5a4a2f' : '#86724a'; x.lineWidth = 2; x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); } x.strokeStyle = '#22386e'; x.lineWidth = 9; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke(); });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.05, 0.03, 48), [std(0x54432a), new THREE.MeshStandardMaterial({ map: mat, roughness: 0.95 }), std(0x54432a)]); disc.position.y = 0.015; room.add(disc);
  add(new THREE.BoxGeometry(1.3, 0.012, 0.5), std(0x22386e, 0.95), CLOTH.x, 0.036, CLOTH.z); add(new THREE.BoxGeometry(1.34, 0.008, 0.54), gold, CLOTH.x, 0.034, CLOTH.z);
  // candles, in two loose drifts either side
  const wax = std(0xd9cdb4, 0.7), flameMat = new THREE.MeshBasicMaterial({ color: 0xffc46a }), haloMat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xff9a40, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  const flames = [];
  for (const [x, z, h] of [[-1.35, 0.75, 0.16], [-1.55, 0.35, 0.3], [-1.2, 0.15, 0.1], [-1.75, 0.95, 0.09], [-1.9, 0.1, 0.2], [1.4, 0.35, 0.12], [1.62, 0.7, 0.24], [1.85, 0.2, 0.34], [1.3, -0.35, 0.2], [-1.35, -0.75, 0.24], [2.1, 0.75, 0.1]]){
    add(new THREE.CylinderGeometry(0.036, 0.042, h, 10), wax, x, h / 2, z);
    const f = add(new THREE.SphereGeometry(0.016, 8, 6), flameMat, x, h + 0.036, z); f.scale.set(1, 2.4, 1);
    const s = new THREE.Sprite(haloMat); s.position.set(x, h + 0.04, z); s.scale.setScalar(0.4); room.add(s); flames.push([f, s]);
  }
  // dust in the light
  const N = 90, dp = new Float32Array(N * 3); for (let i = 0; i < N; i++) dp.set([((i * 0.618) % 1 - 0.5) * 4.4, (i * 0.377) % 1 * 2.3, ((i * 0.263) % 1 - 0.6) * 3.4], i * 3);
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dp, 3)), new THREE.PointsMaterial({ map: glowTex(), color: 0xbcd0ff, size: 0.022, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); set.add(dust);
  // the crystal: a long six-sided stone, pointed at both ends
  const g = new THREE.CylinderGeometry(0.018, 0.02, 0.05, 6).toNonIndexed(), tipA = new THREE.ConeGeometry(0.018, 0.03, 6).toNonIndexed().translate(0, 0.04, 0), tipB = new THREE.ConeGeometry(0.02, 0.022, 6).toNonIndexed().rotateX(PI).translate(0, -0.036, 0);
  const crystal = new THREE.Group(), kyberMat = new THREE.MeshStandardMaterial({ color: C.col, emissive: C.col, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.1, flatShading: true });
  for (const q of [g, tipA, tipB]) crystal.add(new THREE.Mesh(q, kyberMat));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: C.col, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(0.34);
  set.add(crystal, halo);
  bits = { candle, kyber, dust, crystal, halo, kyberMat, flames, doorGlow: dg, face, room, dome, moon, back, out: null };
}
// THE TERRACE: flagstones, the balustrade and the holy city under a burning sky, the way out of the temple alight to one side. Its
// light is laid over the dojo's (LIGHT), since the two are never up at once
const LIGHT = { dojo: { dome: [0x7f96cc, 0.62], moon: [0x9db8ff, 1.5], face: [0xb8c6f0, 0.42], candle: [0xffa04a, 5.2], back: [0x7f90b8, 5], fog: 0x070a14, bg: 0x05070d },
  terrace: { dome: [0xa88a9c, 0.6], moon: [0xff9a5c, 1.9], face: [0xd8c0c8, 0.5], candle: [0xff7a2c, 7.5], back: [0xff6a30, 4.5], fog: 0x3a1a1c, bg: 0x2a1218 } };
function outside(){
  const g = new THREE.Group(), add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  const flags = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#4a3a34'; x.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++){ x.fillStyle = `hsl(${14 + (r * 3 + k) % 4 * 4},18%,${21 + (r * 5 + k * 3) % 6}%)`; x.fillRect(k * 128 + (r % 2 ? 64 : 0) + 2, r * 128 + 2, 124, 124); if (r % 2 && k === 3) x.fillRect(2, r * 128 + 2, 60, 124); }
    x.strokeStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 14; i++){ x.beginPath(); let a = (i * 149) % w, b = (i * 83) % h; x.moveTo(a, b); for (let k = 0; k < 4; k++) x.lineTo(a += (i * 31 + k * 47) % 40 - 20, b += 14); x.stroke(); } });
  flags.wrapS = flags.wrapT = THREE.RepeatWrapping; flags.repeat.set(3, 3);
  add(new THREE.PlaneGeometry(18, 14), new THREE.MeshStandardMaterial({ map: flags, roughness: 0.85 }), 0, 0, 0, -PI / 2);
  const sky = canvasTex(1024, 512, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2a1430'); q.addColorStop(0.45, '#8a2f34'); q.addColorStop(0.8, '#f08a3c'); q.addColorStop(1, '#ffc56a'); x.fillStyle = q; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++){ const cx = (i * 211) % w, cy = 60 + (i * 67) % 250, r = 60 + (i * 37) % 90, s = x.createRadialGradient(cx, cy, 0, cx, cy, r); s.addColorStop(0, 'rgba(24,10,20,.34)'); s.addColorStop(1, 'rgba(24,10,20,0)'); x.fillStyle = s; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    for (const [c, y, n] of [['#6a2a30', 380, 17], ['#35141f', 440, 13]]){ x.fillStyle = c; for (let i = 0; i <= n; i++){ const bx = i * w / n - 30, bw = w / n * 0.85, top = y - (i * 67) % 90; x.fillRect(bx, top, bw, h); if (i % 2){ x.beginPath(); x.arc(bx + bw / 2, top, bw / 2, PI, 0); x.fill(); } } }
    x.fillStyle = '#ffc56a'; for (let i = 0; i < 30; i++) x.fillRect((i * 131) % w, 430 + (i * 37) % 80, 4, 6); });
  add(new THREE.PlaneGeometry(22, 9), new THREE.MeshBasicMaterial({ map: sky, fog: false }), 0, 3.1, -8);
  const stone = std(0x7a5a48, 0.9), cap = std(0xa07448, 0.7);
  for (let x = -7; x <= 7; x += 0.7) add(new THREE.CylinderGeometry(0.1, 0.14, 0.72, 8), stone, x, 0.4, -3.1);
  add(new THREE.BoxGeometry(16, 0.14, 0.4), cap, 0, 0.82, -3.1); add(new THREE.BoxGeometry(16, 0.1, 0.44), stone, 0, 0.05, -3.1);
  for (const x of [-4.1, 3.2]) { add(new THREE.BoxGeometry(0.55, 1.15, 0.55), stone, x, 0.57, -3.1); add(new THREE.BoxGeometry(0.66, 0.1, 0.66), cap, x, 1.18, -3.1); }
  // what came out of the fire, still glowing, and the sparks going over
  const ember = new THREE.MeshBasicMaterial({ color: 0xff7a2a }), char = std(0x1c1210, 1), coals = [];
  for (const [x, z, r] of [[-1.5, 0.95, 0.1], [-1.72, 0.7, 0.07], [-1.95, 1.05, 0.06], [1.75, 0.3, 0.09], [1.95, 0.55, 0.06], [-2.3, -0.4, 0.1], [2.3, -0.9, 0.08]]){ add(new THREE.DodecahedronGeometry(r, 0), char, x, r * 0.6, z, x, z, 0); coals.push(add(new THREE.DodecahedronGeometry(r * 0.55, 0), ember, x + r * 0.5, r * 0.5, z + r * 0.5)); }
  set.add(g); return { g, coals };
}
function setPlace(name){
  const L = LIGHT[name], on = name === 'terrace'; if (on && !bits.out) bits.out = outside();
  bits.room.visible = !on; if (bits.out) bits.out.g.visible = on; set.background.setHex(L.bg); set.fog.color.setHex(L.fog); bits.dust.material.color.setHex(on ? 0xff8a3c : 0xbcd0ff);
  for (const k of ['dome', 'moon', 'face', 'candle', 'back']){ bits[k].color.setHex(L[k][0]); bits[k].intensity = L[k][1]; } bits.fire = L.candle[1];
}

/* ---------- who is there ---------- */
const _box = new THREE.Box3();
function figure(look){ const f = { group: new THREE.Group() }; f.group.add(buildHeroModel(f, look, 'jedi', { own: true })); set.add(f.group);
  for (const m of [...f.mandoParts, ...(f.trooperParts || []), f.pistols && f.pistols.L, f.pistols && f.pistols.R, f.rifleMesh, f.darksaberMesh]) if (m) m.visible = false;   // (everything a gunner carries is on the one rig)
  return f; }
const gone = (root) => { root.removeFromParent(); root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) m.dispose(); }); };
function place(arm, side, to){ solveArm(arm, to, POLE[side]); }
const _t = V(0, 0, 0);
// reaching for the saber and letting it go: the arms ease out of how they were, instead of jumping to the new pose
function leaveArms(R){ C.ease = 1; C.arms = [R.armL, R.armR].flatMap(a => [a.sh, a.el, a.wr]).map(j => [j, j.quaternion.clone()]); }
function kneel(f, dt){
  const R = f.rig, t = C.t, up = smooth(C.raise * 1.15), hold = Math.sin(t * 1.1) * 0.012;
  R.hips.position.set(0, HIPS, 0); R.hips.rotation.set(0, 0, 0);
  for (const s of ['L', 'R']){ const k = s === 'L' ? -1 : 1, L = R['leg' + s]; L.hip.rotation.set(-1.42, 0, 0.17 * k); L.knee.rotation.set(2.68, 0, 0); L.ank.rotation.set(0.75, 0, 0); }
  R.torso.rotation.set(0.05 + Math.sin(t * 1.3) * 0.012 - C.take * 0.05, 0, 0); R.chest.rotation.set(0, 0, 0);
  // the eyes on the work; closed lids are blink's own
  const look = C.focus === 'emitter' ? 0.2 : C.focus === 'pommel' ? -0.22 : 0;
  C.gaze = mix(C.gaze || 0, look, Math.min(1, dt * 3));
  R.head.rotation.set(mix(mix(0.32, 0.16, up), -0.02, C.take), C.gaze * (1 - C.take), 0);
  R.chest.updateWorldMatrix(true, false);
  f.saberHand.visible = C.take > CAUGHT;   // (an empty hand is an open one: holdHands goes by this)
  if (C.take <= 0.001){
    if (C.holding){ C.holding = false; leaveArms(R); releaseSaberPose(R, 1); }
    // (the hands draw together as the pieces do)
    const near = smooth(C.join) * 0.12;
    for (const s of ['L', 'R']){ const k = s === 'L' ? -1 : 1; _t.lerpVectors(REST[s], REACH[s], up); _t.x -= k * near * up; _t.y += hold * up * k; place(R['arm' + s], s, _t); R['arm' + s].wr.rotation.set(mix(0.2, 0.15, up), k * mix(0.1, 1.25, up), 0); }
  } else {
    if (!C.holding){ C.holding = true; leaveArms(R); releaseSaberPose(R, 1); }
    const held = { node: f.saberHand, root: f.saberBladeRoot };
    guardPose(dt, R, held, 'regular', 'niman', false, { y: Math.sin(t * 1.3) * 0.006, z: 0, off: 0, moving: false }, C.take > CAUGHT ? HELD : WAIT, 0.8);
    applySaberPose(R, held, true, dt);
    R.head.rotation.y -= saberPose.gaze * R.chest.rotation.y;
  }
  if (C.ease > 0){ C.ease = Math.max(0, C.ease - dt * 2.5); const k = smooth(C.ease); for (const [j, q] of C.arms) j.quaternion.slerp(q, k); }
}
// the master in the doorway (or by the balustrade), his hands in his sleeves
function stand(f){
  const R = f.rig; f.group.position.set(-2.25, 0, -3.15); f.group.rotation.y = 0.42;
  for (const s of ['L', 'R']){ const k = s === 'L' ? -1 : 1; place(R['arm' + s], s, _t.set(0.06 * k, -0.1 - (k > 0 ? 0.03 : 0), 0.26)); R['leg' + s].hip.rotation.z = 0.05 * k; }
  R.head.rotation.set(0.1, 0.12, 0); f.saberHand.visible = false;
}

/* ---------- the saber ---------- */
const WHITE = new THREE.Color(0xffffff);
const colorOf = (look) => look.jedi.saber != null ? look.jedi.saber : ((STANCES[G.stance] || {}).blade ?? 0x35c8ff);
// (re)built from these picks; `row`: the piece that changed, which dips out of the light and comes back as the new one
let old = [];
export function setStageSaber(picks, row = null){
  const look = lookOf(picks), w = buildSaberModel(look);
  w.group.traverse(o => { if (o.geometry) o.geometry = o.geometry.clone(); });   // (its own copies: a part's shape is shared, and the shelf's pictures throw theirs away while this one still hangs here)
  if (C.saber){ C.saber.group.removeFromParent(); for (const m of old) m.dispose(); old = []; C.saber.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) old.push(...[].concat(o.material)); }); }   // (its materials a rebuild later: disposed at once, their programs would go with them and be compiled again for the new one, a hitch a pick)
  C.col = colorOf(look); C.off = offSaberOf(look.jedi.hilt.off).len;
  w.light.removeFromParent(); w.staff.hilt.visible = false;
  w.glow.material.color.setHex(C.col);
  bits.kyberMat.color.setHex(C.col); bits.kyberMat.emissive.setHex(C.col); bits.halo.material.color.setHex(C.col); bits.kyber.color.setHex(C.col).lerp(WHITE, 0.35);
  C.saber = w; set.add(w.group);
  if (row) C.swap[row === 'hilt' ? 'body' : row === 'saber' ? 'crystal' : row] = 1;
  lay(0);
}
const LAID = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -PI / 2);   // the blade's axis (+y) along +x
const _p = V(0, 0, 0), _q = new THREE.Quaternion(), _s = V(1, 1, 1);
// one piece: apart along the hilt, how far down toward the cloth, turning on its long axis
const PIECES = { emitter: { out: 0.15, late: 0.0, z: 0.02, turn: 0.5 }, body: { out: 0, late: 0.12, z: 0, turn: -0.35 }, pommel: { out: -0.13, late: 0.24, z: 0.03, turn: 0.42 } };
function lay(dt){
  const w = C.saber; if (!w) return;
  const P = w.bladeRoot.userData.pieces, join = smooth(C.join), take = smooth(C.take), lit = smooth(C.lit), S = mix(SCALE, 1, take);
  // the whole saber: over the cloth, then into the hand
  w.group.position.copy(AIR); w.group.quaternion.copy(LAID); w.group.scale.setScalar(S);
  if (take > 0 && C.fig){
    C.fig.saberBladeRoot.getWorldPosition(_p); C.fig.saberBladeRoot.getWorldQuaternion(_q);
    // it stands up on its way, over the knees and out in front of them, and comes down into the open hand
    const over = Math.sin(PI * take); w.group.position.lerp(_p, take); w.group.position.y += over * 0.14; w.group.position.z += over * 0.06;
    w.group.quaternion.slerp(_q, smooth(C.take / 0.75));
  }
  w.group.position.y += Math.sin(C.t * 0.9) * 0.008 * (1 - take);
  const drop = (AIR.y - CLOTH.y) / SCALE, away = (CLOTH.z - AIR.z) / SCALE;
  for (const k in PIECES){
    const g = P && P[k], T = PIECES[k]; if (!g) continue;
    const up = smooth((C.raise - T.late * 0.6) / (1 - T.late * 0.6)), apart = 1 - join, own = k === 'body' ? 'hilt' : k, on = C.focus === own ? 1 : C.hover === own ? 0.5 : 0;
    T.on = mix(T.on || 0, on, Math.min(1, dt * 5));
    const s = C.swap[k] = Math.max(0, (C.swap[k] || 0) - dt * 2.6);
    const bob = Math.sin(C.t * 1.2 + T.late * 20) * 0.006 * up * apart;
    g.position.set((1 - up) * drop + bob - T.on * 0.03 * apart + s * s * 0.05, T.out * apart * mix(1, 0.8, 1 - up), (1 - up) * away + (T.z + T.on * 0.11) * apart * up);
    T.a = (T.a || 0) + dt * T.turn * (1 + T.on * 1.4);
    g.rotation.y = T.a * apart * up + C.turn * (1 - take);
    g.scale.setScalar((1 + T.on * 0.1 * apart) * (1 - s * 0.45 * (0.2 + 0.8 * apart)));
  }
  // the crystal: over the gap between the grip and the emitter, then down into it
  const cr = bits.crystal, up = smooth((C.raise - 0.3) / 0.7), on = C.focus === 'saber' ? 1 : C.hover === 'saber' ? 0.5 : 0;
  C.on = mix(C.on || 0, on, Math.min(1, dt * 5)); const sw = C.swap.crystal = Math.max(0, (C.swap.crystal || 0) - dt * 2.4);
  w.group.updateMatrixWorld(true); _p.set(0, 0.12, 0); w.bladeRoot.localToWorld(_p);
  const inside = smooth(C.join * 1.6);
  cr.position.set(mix(mix(CLOTH.x + 0.2, AIR.x + 0.18 - C.on * 0.14, up), _p.x, inside), mix(mix(CLOTH.y + 0.02, AIR.y + 0.17 + Math.sin(C.t * 1.4) * 0.012, up), _p.y, inside), mix(mix(CLOTH.z + 0.13, AIR.z + 0.06 + C.on * 0.12, up), _p.z, inside));
  cr.rotation.set(0, C.t * 0.9, mix(1.35, 0.16, up)); cr.scale.setScalar((1.5 + C.on * 0.5) * (1 - sw * 0.6) * mix(1, 0.6, inside)); cr.visible = inside < 0.98;
  const pulse = 1 + Math.sin(C.t * 2.2) * 0.08;
  bits.halo.position.copy(cr.position); bits.halo.scale.setScalar((0.3 + C.on * 0.16 + sw * 0.5) * pulse * (1 + inside * 0.4)); bits.halo.material.opacity = (0.25 + 0.4 * up) * (1 - lit);
  bits.kyberMat.emissiveIntensity = 0.5 + 0.7 * up + sw * 2;
  // the blade
  w.blade.visible = w.glow.visible = lit > 0.01;
  C.len = mix(C.len, C.focus === 'offhand' ? C.off : 1, Math.min(1, dt * 7));   // (the second saber's place: the blade as long as that one's)
  const s = Math.max(0.02, lit * C.len); w.blade.scale.y = s; w.blade.position.y = 0.17 + 0.78 * s; w.glow.scale.y = s; w.glow.position.y = 0.15 + 0.8 * s; fitStaffBlades(w.blade, w.glow, w.staff, s);
  if (lit > 0.01){ _p.set(0, 0.17 + 0.8 * s, 0.1); w.bladeRoot.localToWorld(_p); bits.kyber.position.copy(_p); } else bits.kyber.position.copy(cr.position);
  C.flash = Math.max(0, C.flash - dt * 1.6);
  bits.kyber.intensity = (0.2 + 0.4 * up + C.on * 0.25 + sw * 2) * (1 - lit) + lit * (2.9 + Math.sin(C.t * 31) * 0.12) + C.flash * 9;
}

/* ---------- opened, closed, drawn ---------- */
export function openStage(picks, { master = false, free = false, place = 'dojo' } = {}){
  if (!set) build();
  setPlace(place);
  Object.assign(C, { open: true, t: 0, shot: 'wide', focus: null, raise: 0, join: 0, take: 0, lit: 0, holding: false, gaze: 0, flash: 0, swap: {}, want: { raise: 0, join: 0, take: 0, lit: 0 }, free, glow: false, turn: 0, spin: 0, orbit: 0, hover: null, ease: 0, arms: [] });
  if (free) Object.assign(C, { shot: 'close', raise: 0.35 }), C.want.raise = 1;
  C.fig = figure(heroLook(picks));
  C.fig.saberHand.traverse(o => o.layers.set(1));   // (the hand closes on it, and the one that was just built is what is seen there)
  if (master){ C.vael = figure(mergeLook(lookOf({}), CAST['MASTER VAEL'].look)); stand(C.vael); set.updateMatrixWorld(true); settleCloth(C.vael); }
  setStageSaber(picks);
  kneel(C.fig, 0); set.updateMatrixWorld(true); holdHands(C.fig, 1); settleCloth(C.fig);
  cam.userData.at = SHOTS[C.shot].at.clone(); cam.userData.to = SHOTS[C.shot].to.clone(); cam.userData.lift = null;
}
export function closeStage(){
  if (!C.open) return;
  C.open = false; releaseSaberPose(C.fig.rig, 1);
  for (const k of ['fig', 'vael']) if (C[k]){ gone(C[k].group); C[k] = null; }
  if (C.saber){ gone(C.saber.group); C.saber = null; for (const m of old) m.dispose(); old = []; }
}
const RATES = { raise: 0.7, join: 0.8, take: 0.9, lit: 2.6 };   // a second: how fast each goes to what is wanted of it
export function stepStage(dt){
  C.t += dt;
  // the builder's saber, put together or taken apart: each step waits for the one before it
  if (C.free){ const W = C.want, on = C.glow; W.join = on || C.take > 0 ? 1 : 0; W.take = on ? +(C.join >= 1) : +(C.lit > 0); W.lit = +(on && C.take >= 1); C.shot = on ? 'held' : 'close'; }
  if (Math.abs(C.spin) > 0.01){ C.turn += C.spin * dt; C.spin *= Math.exp(-dt * 3); }
  for (const k in RATES) if (C[k] !== C.want[k]){ const d = C.want[k] - C[k], n = dt * RATES[k] * (C.free && k !== 'raise' ? 2 : 1); C[k] = Math.abs(d) <= n ? C.want[k] : C[k] + Math.sign(d) * n; }
  kneel(C.fig, dt); set.updateMatrixWorld(true); lay(dt);
  const f = C.fig; holdHands(f, dt); blink(f, dt); stepCloth(f, dt, 0.03);
  if (C.vael) blink(C.vael, dt);
  const flick = 1 + Math.sin(C.t * 9.1) * 0.05 + Math.sin(C.t * 14.7) * 0.04;
  bits.candle.intensity = bits.fire * flick; for (let i = 0; i < bits.flames.length; i++){ const k = 1 + Math.sin(C.t * (7 + i % 3) + i * 2) * 0.13; bits.flames[i][0].scale.y = 2.4 * k; bits.flames[i][1].scale.setScalar(0.4 * k); }
  bits.dust.position.set(Math.sin(C.t * 0.07) * 0.2, (C.t * 0.012) % 0.3, 0);
  // the camera
  const shot = SHOTS[C.shot], U = cam.userData, k = shot.rate > 5 ? 1 : 1 - Math.exp(-dt * shot.rate * 1.6), aspect = innerWidth / innerHeight, tall = aspect < 1.2;
  const lean = C.focus && (C.shot === 'near' || C.shot === 'close') ? (C.focus === 'emitter' ? 0.16 : C.focus === 'pommel' ? -0.16 : 0) : 0;
  _s.copy(shot.at); _s.x += lean * 0.6 + (C.shot === 'held' ? C.orbit : 0); U.at.lerp(_s, k); _s.copy(shot.to); _s.x += lean; U.to.lerp(_s, k); _s.set(1, 1, 1);
  const back = tall ? Math.min(2, 1.25 / aspect) : 1;
  const lift = LIFT[C.shot][innerHeight < 480 ? 2 : tall ? 1 : 0]; U.lift = U.lift == null || !C.free ? lift : mix(U.lift, lift, k);
  cam.aspect = aspect; cam.setViewOffset(innerWidth, innerHeight, 0, U.lift * innerHeight, innerWidth, innerHeight);
  cam.position.copy(U.at).sub(U.to).multiplyScalar(back).add(U.to); cam.position.x += Math.sin(C.t * 0.23) * 0.05; cam.position.y += Math.sin(C.t * 0.31) * 0.02;
  cam.lookAt(U.to); cam.updateProjectionMatrix();
}
// a drag, in radians: the pieces turn on the hilt's axis; the lit saber is looked at from further round
export function turnStage(rad, speed = 0){
  if (C.glow){ C.orbit = Math.max(-1.7, Math.min(1.2, C.orbit - rad * 0.8)); return; }
  C.turn += rad; C.spin = speed;
}
// the piece under a spot on the screen, by its row, or null: each piece's box as it is seen, and a finger's width round it
export function pieceAt(x, y, room = 12){
  const P = C.saber && C.saber.bladeRoot.userData.pieces; if (!P || C.join > 0.05 || C.raise < 0.8) return null;
  let best = null, near = 1e9;
  for (const [row, o] of [['saber', bits.crystal], ['emitter', P.emitter], ['hilt', P.body], ['pommel', P.pommel]]){
    if (!o) continue;
    _box.setFromObject(o); let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
    for (let i = 0; i < 8; i++){ _p.set(i & 1 ? _box.max.x : _box.min.x, i & 2 ? _box.max.y : _box.min.y, i & 4 ? _box.max.z : _box.min.z).project(cam); const px = (_p.x + 1) / 2 * innerWidth, py = (1 - _p.y) / 2 * innerHeight; l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py); }
    if (x < l - room || x > r + room || y < t - room || y > b + room) continue;
    const d = Math.hypot(x - (l + r) / 2, y - (t + b) / 2); if (d < near){ near = d; best = row; }
  }
  return best;
}
export function renderStage(dt, bloomAt){
  stepStage(Math.min(dt, 0.1));
  renderPass.scene = set; renderPass.camera = cam;
  const th = bloomPass.threshold, st = bloomPass.strength; bloomPass.threshold = bloomAt * 0.8; bloomPass.strength = 0.85;
  standPost(true);
  const rim = inkRim.value, sky = hemi.color.getHex(), own = heroRim.value;
  inkRim.value = 0.75; hemi.color.setHex(0x8fa6dc); heroRim.value = 1;
  composer.render();
  heroRim.value = own; inkRim.value = rim; hemi.color.setHex(sky);
  standPost(false);
  bloomPass.threshold = th; bloomPass.strength = st; renderPass.scene = scene; renderPass.camera = camera;
}

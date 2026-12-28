// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DOORKEEPERS' YARD: the camp the clones keep at the foot of the temple's stair on Tython (data/battalion-grows.js CAMP has who, where
// and what they say). It grows as the Jedi's story does: a fire and three tents after After You, the men from the pens, General Kast's
// company in its blue, and once their old armour is out of the crates on Jakku a tall banner, two pots of paint and everybody to match.
//
// Everything here is read off the Jedi's profile (allies/kit.js rollOf) as the valley is walked into. In a party each player sees their
// own valley, as with the rest of it (game/valley.js), so only a Jedi has this in theirs. People with a name are real bodies, there only
// while somebody is near; the rest are a crowd in one draw a look.

import * as THREE from 'three';
import { G, shared, solids } from '../state.js';
import { groundAt } from '../world/collision.js';
import { playerPos } from '../player/helpers.js';
import { toon, inkify } from '../world/ink.js';
import { flame } from '../world/shapes.js';
import { kitCrate } from '../world/find-props.js';
import { makeFlag, updateFrontProps } from '../fx/front-props.js';
import { crowdOf, FOLK_CLIPS } from '../fx/crowd.js';
import { buildEnemyMesh } from '../enemies/mesh.js';
import { burst } from '../fx/particles.js';
import { V3 } from '../utils.js';
import { S as SFX } from '../audio/sfx.js';
import { showBanner } from '../ui/banners.js';
import { FRONT_LOOKS } from '../data/front.js';
import { SQUAD } from '../data/allies.js';
import { CAMP as D, PAINTS, LINES, FREED } from '../data/battalion-grows.js';
import { rollOf, reached, kitChosen, chooseKit, inKit, kitFlag, kitKey } from '../allies/kit.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { EXTRAS } from './zone-quests.js';
import { comms, commsSpeaker } from './story.js';

const ZONE = 'tython', FINE = [0.036, 0.028];   // (you walk in among them: finer than a front's far men, fx/crowd.js CELL)
const Y = { on: false, root: null, level: null, R: null, people: [], rows: [], fire: null, flag: null, pots: [], t: 0, met: false, key: '' };
export const yardNow = () => ({ on: Y.on, men: Y.on ? Y.R.men : 0, people: Y.people.map(p => ({ who: p.who, x: p.at[0], z: p.at[1], up: !!(p.F && p.F.g.visible) })), rows: Y.rows.map(r => r.at.length), wall: Y.on ? Y.R.wall : [], kit: !!(Y.R && Y.R.kit), flag: !!Y.flag, pots: Y.pots.length });   // (tests)
const M = (geo, color, x, y, z, to, ink = 0.012) => { const m = new THREE.Mesh(geo, toon(color)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (ink) inkify(m, ink); to.add(m); return m; };
const place = (g, x, z, yaw = 0) => { g.position.set(x, groundAt(x, z, 1), z); g.rotation.y = yaw; Y.root.add(g); return g; };
const solid = (x, z, hx, hz, h) => solids.push({ x, z, hx, hz, h, box: true });

/* ---------- what is put up ---------- */
// a ridge tent, its flaps tied back: +z is the way in
let tentGeo = null;
function tent(x, z, yaw, cloth, line, shut = false, lamp = false){
  const g = new THREE.Group(), W = 1.5, H = 2.1, L = 1.9;
  if (!tentGeo){ const s = new THREE.Shape(); s.moveTo(-W, 0); s.lineTo(0, H); s.lineTo(W, 0); s.lineTo(0.62, 0); s.lineTo(0.05, 1.5); s.lineTo(-0.62, 0); s.closePath(); const back = new THREE.Shape(); back.moveTo(-W, 0); back.lineTo(0, H); back.lineTo(W, 0); back.closePath();
    tentGeo = [new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), new THREE.ExtrudeGeometry(back, { depth: 0.05, bevelEnabled: false }), new THREE.BoxGeometry(Math.hypot(W, H), 0.05, L * 2)]; }
  M(tentGeo[shut ? 1 : 0], cloth, 0, 0, L - 0.05, g);
  if (shut) for (const y of [0.45, 0.85, 1.25]){ M(new THREE.BoxGeometry(0.46, 0.05, 0.05), 0x5a4632, 0, y, L + 0.03, g, 0); M(new THREE.BoxGeometry(0.12, 0.12, 0.07), 0x5a4632, 0, y, L + 0.04, g, 0); }   // (tied, from out here)
  if (lamp){ M(new THREE.CylinderGeometry(0.09, 0.11, 0.24, 8), 0x4a4e54, 0.95, 0.12, L + 0.35, g); const l = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd890, toneMapped: false })); l.position.set(0.95, 0.3, L + 0.35); g.add(l); } M(tentGeo[1], cloth, 0, 0, -L, g);
  for (const s of [-1, 1]){ const q = M(tentGeo[2], cloth, s * W / 2, H / 2, 0, g); q.rotation.z = -s * Math.atan2(H, W); const b = M(new THREE.BoxGeometry(0.34, 0.07, L * 2 + 0.02), line, s * W * 0.32, H * 0.68, 0, g, 0); b.rotation.z = -s * Math.atan2(H, W); }
  M(new THREE.CylinderGeometry(0.04, 0.04, L * 2 + 0.7, 6).rotateX(Math.PI / 2), 0x5a4632, 0, H + 0.03, 0, g); M(new THREE.BoxGeometry(1.0, 0.16, 2.6), 0x4a5248, 0.5, 0.08, -0.3, g, 0); M(new THREE.BoxGeometry(1.0, 0.16, 2.6), 0x4a5248, -0.65, 0.08, -0.3, g, 0);
  place(g, x, z, yaw); const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)); solid(x, z, W * c + L * s, W * s + L * c, H);
}
function crate(x, z, yaw, open){
  const K = kitCrate(open ? 0xf2f4f8 : 0x8f9296); if (K){ if (open) K.open(1); place(K.g, x, z, yaw); } else { const g = new THREE.Group(); M(new THREE.BoxGeometry(1.3, 0.7, 0.8), 0x5a6068, 0, 0.35, 0, g); place(g, x, z, yaw); }
  solid(x, z, 0.75, 0.6, 0.75);
}
function fire([x, z]){
  const g = new THREE.Group(); for (let i = 0; i < 9; i++){ const a = i / 9 * 6.28; M(new THREE.DodecahedronGeometry(0.17 + (i % 3) * 0.03), 0x6c675e, Math.cos(a) * 0.72, 0.08, Math.sin(a) * 0.72, g); }
  for (const a of [0.3, 1.4, 2.5]) M(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 7).rotateX(Math.PI / 2 - 0.2), 0x3a2618, 0, 0.16, 0, g).rotation.y = a;
  const lit = [0xffa040, 0xffe098].map((c, i) => { const f = new THREE.Mesh(flame(0.34 - i * 0.14, 0.95 - i * 0.35, i + 2), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); f.position.y = 0.6 - i * 0.16; g.add(f); return f; });
  for (const [a, r] of [[0.9, 2.5], [2.6, 2.6], [4.5, 2.5]]){ const l = M(new THREE.CylinderGeometry(0.24, 0.26, 2.1, 9).rotateZ(Math.PI / 2), 0x5c4430, Math.sin(a) * r, 0.24, Math.cos(a) * r, g); l.rotation.y = a; }
  place(g, x, z); solid(x, z, 0.7, 0.7, 0.5); Y.fire = lit;
}
function pot([x, z], i){
  const g = new THREE.Group(); M(new THREE.CylinderGeometry(0.42, 0.34, 0.56, 14), 0x4a4e54, 0, 0.28, 0, g); const top = new THREE.Mesh(new THREE.CircleGeometry(0.37, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); top.position.y = 0.57; g.add(top);
  M(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 6), 0x7a5c3e, 0.16, 0.72, 0.05, g, 0).rotation.z = -0.5; place(g, x, z); solid(x, z, 0.4, 0.4, 0.6); Y.pots.push({ what: i ? 'line' : 'paint', x, z, top });
}
let painted = null;   // (kept from one visit to the next, until there is another name)
function namesOn(L, cols, rows){
  const key = L.join(); if (painted && painted.key === key) return painted.m; if (painted) painted.m.map.dispose();
  const c = document.createElement('canvas'); c.width = 512; c.height = 768; const k = c.getContext('2d'); k.fillStyle = '#a98a5c'; k.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 5; i++){ k.fillStyle = i % 2 ? '#a18255' : '#b19263'; k.fillRect(i * 102.4, 0, 102.4, 768); k.fillStyle = '#6e5238'; k.fillRect(i * 102.4 - 1.5, 0, 3, 768); }
  const size = Math.min(cols > 1 ? 46 : 74, 690 / rows / 1.12); k.font = '700 ' + size + 'px Rajdhani, "Segoe UI", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle';
  L.forEach((n, i) => { const col = Math.floor(i / rows), row = i % rows; k.save(); k.translate(cols > 1 ? 134 + col * 244 : 256, 52 + size * 0.55 + row * size * 1.12); k.rotate(Math.sin(i * 5.3) * 0.022); k.fillStyle = '#f4efe2'; k.fillText(n, 0, 0, cols > 1 ? 226 : 440); k.restore(); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = painted ? painted.m : new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toon(0xffffff).gradientMap }); m.map = map; painted = { key, m }; return m;
}
// THE WALL: a door in its frame, standing by itself, and the names painted down it
function wall(){
  const { at: [x, z], yaw } = D.wall, g = new THREE.Group(), wood = 0x6e5238, dark = 0x4a3626, L = Y.R.wall, cols = L.length > 11 ? 2 : 1, rows = Math.ceil(L.length / cols);
  for (const s of [-1, 1]){ M(new THREE.BoxGeometry(0.2, 2.75, 0.26), dark, s * 0.98, 1.37, 0, g); M(new THREE.BoxGeometry(0.16, 0.16, 1.3), dark, s * 0.98, 0.08, 0, g); } M(new THREE.BoxGeometry(2.4, 0.22, 0.3), dark, 0, 2.8, 0, g);
  M(new THREE.BoxGeometry(1.74, 2.6, 0.1), wood, 0, 1.36, 0, g); const face = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.55), namesOn(L, cols, rows)); face.position.set(0, 1.36, 0.056); face.receiveShadow = true; g.add(face); M(new THREE.SphereGeometry(0.06, 10, 8), 0xc9a24a, 0.72, 1.25, 0.1, g, 0);
  place(g, x, z, yaw); const cs = Math.abs(Math.cos(yaw)), sn = Math.abs(Math.sin(yaw)); solid(x, z, 1.1 * cs + 0.2 * sn, 1.1 * sn + 0.2 * cs, 2.9);
}
const wearing = () => { const [p, l] = Y.R.kit ? kitChosen() : [0, 0]; return [PAINTS[p].cloth, LINES[l].line]; };
function colours(){
  const [p, l] = wearing(); for (const q of Y.pots) q.top.material.color.setHex(q.what === 'paint' ? p : l);
  if (Y.flag){ Y.flag.remove(); Y.root.remove(Y.flag.group); Y.flag = null; }
  if (Y.R.kit){ Y.flag = makeFlag(...kitFlag()); Y.flag.group.scale.setScalar(1.7); place(Y.flag.group, ...D.banner, -0.3); }
  for (const r of Y.rows) if (r.C){ Y.root.remove(r.C.group); r.C.dispose(); r.C = null; }
  for (const q of Y.people) if (q.F){ away(q.F); q.F = null; }
  Y.key = kitKey();
}

/* ---------- who is there ---------- */
const LOOK = { door: { cloth: 0x8f9296, door: true }, freed: { cloth: 0x70757c, door: true }, legion: { ...FRONT_LOOKS.legion } };
function row(r){
  const B = SQUAD.roster.jedi[0], L = LOOK[r.look], t = inKit({ model: 'clone', color: r.look === 'freed' ? FREED[0].color : B.color, eye: B.eye, cloth: L.cloth ?? B.cloth, scale: 1, ranged: true, weapon: 'none', door: Y.R.kit ? true : !!L.door });
  const C = r.C = crowdOf(null, r.at.length, { body: () => { const g = buildEnemyMesh(t, { seed: 3, wear: 0.2, variant: 0 }), r = g.userData.rifle; if (r && r.parent) r.parent.remove(r); return g; }, id: 'yard' + [t.color, t.cloth, Number(t.door)].join(), clips: FOLK_CLIPS, cell: FINE });
  Y.root.add(C.group); r.k = r.at.map((_, i) => i * 0.37);
}
function away(F){ const p = F.g.parent; F.g.visible = false; dropFigure(F); if (p) p.remove(F.g); }
const line = (p) => { const L = p.say.filter(([need, , lost]) => reached(need, Y.R) && (!lost || Y.R.gone[lost])), n = p.n || 0; p.n = n + 1; return L[(L.length - 1 - n % L.length)][1]; };   // (the newest thing they have to say first)

// two of them, the first time you walk up (the first entry that holds: a name is somebody who did not come home)
const duo = (p) => { if (p.told || !p.duo) return null; const q = p.duo.find(([k]) => k === 1 || Y.R.gone[k] || Y.R[k] === true); return q ? q[1] : null; };

export function startYard(key){
  Y.on = false; Y.root = null; Y.people = []; Y.rows = []; Y.pots = []; Y.fire = Y.flag = null; if (key !== ZONE || G.hero !== 'jedi') return;
  const R = rollOf(); if (!R.door) return; Object.assign(Y, { on: true, R, t: 0, met: false, level: shared.arenaLevel });
  Y.root = new THREE.Group(); Y.root.name = 'yard'; Y.root.userData.noBake = true; shared.arenaGroup.add(Y.root);
  const here = (need) => reached(need, R), [cloth, stripe] = wearing();
  fire(D.fire); D.tents.forEach(([need, x, z, yaw], i) => { if (here(need)) tent(x, z, yaw + Math.PI, need === 'hoth' && !R.kit ? 0x5a74a0 : 0x8a8c80, R.kit ? stripe : need === 'hoth' ? 0xe4e7ea : LINES[0].line, i === D.shut && !R.open, i === D.shut && R.open && !!R.gone.wick); });
  wall();
  for (const [need, x, z, yaw] of D.crates) if (here(need)) crate(x, z, yaw, need === 'kit');
  if (R.kit) D.pots.forEach(pot);
  Y.people = D.people.filter(p => here(p.need) && !(p.key && R.gone[p.key])).map(p => ({ ...p, F: null, n: 0, talkT: 0 })); Y.rows = D.rows.filter(r => here(r.need)).map(r => ({ ...r, C: null }));
  colours();
}

/* ---------- F ---------- */
function paint(q){
  const L = chooseKit(q.what); colours(); SFX.knock(V3(q.x, 0.6, q.z), 'wood', 0.5); burst(V3(q.x, 0.8, q.z), q.what === 'paint' ? L.cloth : L.line, 14, 3, 3, 0.6);
  showBanner(L.name, D.words.painted, 2.6, { kicker: D.words.kicker });
}
EXTRAS.push({
  pick(){
    if (!Y.on || G.zone !== ZONE || !Y.root) return null; const me = playerPos(); let out = null, bd = D.r;
    for (const q of Y.pots){ const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < bd){ bd = d; out = { words: D.words[q.what], tap: () => paint(q) }; } }
    { const w = D.wall, d = Math.hypot(w.at[0] - me.x, w.at[1] - me.z); if (d < Math.min(bd, 2.3)){ bd = d; out = { words: w.read, tap: () => showBanner(w.title, Y.R.wall.join(' · '), 7, { kicker: w.kicker }) }; } }
    for (const p of Y.people){ const d = Math.hypot(p.at[0] - me.x, p.at[1] - me.z); if (d < bd){ bd = d; out = { words: D.words.talk + ' · ' + p.who, tap(){ const h = Y.people.find(q => { const L = duo(q); return L && L.some(([w]) => w === p.who); }), L = h && duo(h); if (L){ h.told = true; comms(L.map(([who, say]) => ({ who, say })), { remote: true, front: true, brisk: true, tag: 'yard' }); return; } p.talkT = 4; comms({ who: p.who, say: line(p) }, { remote: true, front: true, brisk: true }); } }; } }
    return out;
  },
  marks: () => Y.on && G.zone === ZONE && Y.root ? [{ x: D.fire[0], z: D.fire[1], kind: 'spot', label: D.words.mark }] : [],
});

/* once a frame (game/valley.js) */
export function updateYard(dt){
  if (!Y.on || shared.arenaLevel !== Y.level || !(dt > 0)) return;
  const me = playerPos(), d = Math.hypot(me.x - D.fire[0], me.z - D.fire[1]), show = d < D.show; Y.t += dt; let built = false;
  if (!Y.met && d < 15){ Y.met = true; showBanner(D.words.mark, Y.R.men + ' men, and every one of them chose this.', 3.2, { kicker: D.words.kicker }); }
  for (const p of Y.people){
    if (!p.F){ if (!show || built) continue; built = true; const F = p.F = makeFigure(p.who, p.at[0], p.at[1], p.face, { scene: true, empty: true }); if (!F){ p.F = null; continue; } Y.root.add(F.g); }
    p.F.g.visible = show; if (!show) continue;
    p.talkT = Math.max(0, p.talkT - dt); p.F.talk = p.talkT > 0 || commsSpeaker() === p.who; const n = Math.hypot(p.at[0] - me.x, p.at[1] - me.z);
    p.F.look = n < 6 || p.talkT > 0 ? { x: me.x, z: me.z } : { x: p.at[0] + Math.sin(p.face) * 4, z: p.at[1] + Math.cos(p.face) * 4 }; if (n < 30) stepFigure(p.F, dt);
  }
  for (const r of Y.rows){
    if (!r.C){ if (!show || built) continue; built = true; row(r); }
    r.C.group.visible = show; if (!show) continue; r.C.step(dt);
    r.at.forEach(([x, z, yaw], i) => { const c = (Y.t * 0.11 + r.k[i]) % 1, clip = r.look === 'legion' ? 'stand' : c < 0.55 ? 'stand' : c < 0.8 ? 'look' : 'talk'; r.C.set(i, x, groundAt(x, z, 1), z, yaw, clip, Y.t * 0.7 + i); }); r.C.flush();
  }
  if (show && Y.fire) Y.fire.forEach((f, i) => { const k = 1 + Math.sin(Y.t * (9 + i * 4)) * 0.08 + Math.sin(Y.t * 23 + i) * 0.05; f.scale.set(1, k, 1); f.rotation.y = Y.t * (1.2 + i); });
  if (Y.flag && show) updateFrontProps(dt);
}

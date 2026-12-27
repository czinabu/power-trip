// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HALCYON'S LIST, COME BACK (data/the-list.js has the words and the numbers): in the stand at the lift door, in THE LAST ASSAULT, an
// objective with `list: [x, z]` (where a ship can put down). By what you did aboard the Halcyon, either three deserters come down a
// ramp and fight beside you to the end (squadmates, allies/company.js; the ship is game/ramp.js's), or some of the purge
// troopers sent at the door have your batch's numbers on them.
//
// The host decides and speaks; the ship is every screen's own, and so are the numbers, out of who he says has them.

import * as THREE from 'three';
import { G, enemies } from '../state.js';
import { V3 } from '../utils.js';
import { groundAt } from '../world/collision.js';
import { bringMate, mate } from '../allies/company.js';
import { handWalk, noteGuests } from '../allies/squad.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { answer } from './choices.js';
import { comms, commsBusy, dropComms } from './story.js';
import { flyIn, rampState } from './ramp.js';
import { tell, onTold } from './story-wire.js';
import { LIST as D } from '../data/the-list.js';

let API = { spawn: () => null, state: () => null };
export function bindList(api){ API = { ...API, ...api }; }
const TAG = 'thelist', FRESH = () => ({ st: 'off', t: 0, way: '', at: null, out: 0, men: [], marks: [], down: 0, said: false, tellT: 0 });
let N = FRESH();
export const listState = () => N;
const lines = (q, o) => comms(q, { brisk: true, tag: TAG, ...o });

/* ---------- a number on somebody ---------- */
function plate(text){
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = 'rgba(12,12,16,.72)'; x.fillRect(0, 6, 256, 52); x.fillStyle = '#e8dcb4'; x.fillRect(0, 6, 6, 52); x.font = '700 38px "IBM Plex Mono", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 131, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); s.scale.set(1.05, 0.26, 1); return s;
}
// it hangs over his head, and there is a white plate of the old armour on his shoulder
function mark(e, text){
  if (!e || N.marks.some(m => m.e === e)) return;
  const s = plate(text), g = e.group; s.position.y = 2.75; g.add(s);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.5 })), arm = g.userData.offArm || g.userData['arm:L'];
  if (arm){ cap.position.y = 0.03; arm.add(cap); }
  N.marks.push({ e, text, s, cap, dead: false });
}
function unmark(m){ if (m.s.parent) m.s.parent.remove(m.s); m.s.material.map.dispose(); m.s.material.dispose(); if (m.cap.parent) m.cap.parent.remove(m.cap); m.cap.geometry.dispose(); m.cap.material.dispose(); }
function fallen(m){
  m.dead = true; N.down++; m.s.visible = false; const p = m.e.group.position; floater(V3(p.x, p.y + 2.2, p.z), m.text + ' · ' + D.left.fell, '#e8dcb4', 'key'); burst(V3(p.x, p.y + 1.4, p.z), 0xe8dcb4, 8, 3, 3, 0.8);
}

/* ---------- it begins ---------- */
function begin(o){
  N.way = answer('halcyon') === 'left' ? 'left' : 'warned'; N.st = 'on'; N.t = 0; N.at = o.list; lines(D[N.way].call, { front: true });
  if (N.way === 'warned') flyIn(o.list, D.warned.stay);
  else {
    const L = D.left; L.numbers.forEach((n, i) => { const x = o.list[0] + (i - 1.5) * 1.9, z = o.list[1] - 6 - (i % 2) * 1.6, e = API.spawn(L.as[i], x, z); if (e){ e.goal = { pos: V3(o.at[0], 0, o.at[1]), aggro: 9 }; mark(e, n); } });
  }
  share();
}
const share = () => tell('list', { w: N.way, a: N.at, m: N.marks.filter(m => !m.dead).map(m => [m.e.nid, m.text]) });
// down the ramp, one after another, and out of the way of the next
function landed(o, dt){
  const W = D.warned, R = rampState(); if (N.out >= W.men.length || R.st !== 'visit' || !R.S || !R.down) return;
  N.gapT = (N.gapT || 0) - dt; if (N.gapT > 0) return; N.gapT = W.gap;
  const def = W.men[N.out], i = N.out++, x = N.at[0] + (i - 1) * 0.9, z0 = N.at[1] + 5.4, z1 = z0 + W.out + (i % 2) * 1.5, tx = N.at[0] + (i - 1) * 2.4, a = bringMate(def, x, z0, 0); if (!a) return;
  a.group.position.set(x, groundAt(x, z0, 1), z0); let t = 0; N.men.push(a);
  a.hand = (m, h) => { const p = m.group.position; t += h; if (Math.hypot(tx - p.x, z1 - p.z) < 0.6 || t > 4){ a.hand = null; a.story = false; return {}; } handWalk(m, tx, z1, W.walk, h); return { still: false }; };
  if (i === 0) lines(W.said);
}

/* ---------- every screen, every frame ---------- */
export function updateList(def, i, dt, live, guest){
  const o = def.objectives[i]; if (!o) return; if (guest && def.objectives.some(q => q.list)) noteGuests(D.warned.men);   // (who they are, for the host's to be drawn as)
  if (o.list && live && !guest && N.st === 'off'){ const s = API.state(); if (s && s.prog >= o.time * D.from) begin(o); }
  if (N.st === 'off') return;
  N.t += dt;
  for (const m of N.marks) if (!m.dead && (m.e.dead || !enemies.includes(m.e))) fallen(m);
  if (guest) return;
  if (N.way === 'warned') landed(o, dt);
  else if (!N.said && N.marks.length && N.down >= N.marks.length && !commsBusy()){ N.said = true; lines(D.left.said); }
  if ((N.tellT -= dt) <= 0){ N.tellT = 1; share(); }
}
onTold('list', (w) => {
  if (N.st === 'off'){ N.st = 'on'; N.t = 0; N.way = w.w; N.at = w.a; if (w.w === 'warned') flyIn(w.a, D.warned.stay); }
  for (const [nid, text] of w.m || []) mark(enemies.find(e => e.nid === nid), text);
});
export function clearList(){ dropComms(TAG); for (const m of N.marks) unmark(m); N = FRESH(); }
// (the three of them stay as long as the mission does: the squad goes with it)
export const listMen = () => D.warned.men.map(d => mate(d.name)).filter(Boolean);

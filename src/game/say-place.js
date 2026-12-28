// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO IS SAYING IT, AND WHERE ON SCREEN THEY ARE: what ui/scene-say.js needs to put a story scene's words beside whoever says
// them. A scene is either the letterboxed kind (game/cutscene.js, which places its own line with the helpers here) or one with
// the hero in it and a lens of its own, in which the words come up on the voice strip (game/story.js): placeStrip does those.
//
//   headOf(who, out)     the top of somebody's head in the world: 'hero', or a figure ({ g, target?, kind, scale })
//   onScreen(v, size)    a point as px, with `size` metres across as its radius · headAt(who) the middle of a head
//   whoSays(name)        the figure, squadmate or foe on the field a line belongs to
//   placeStrip(dt)       once a frame, after the lens is set (main.js)

import * as THREE from 'three';
import { camera } from '../engine/renderer.js';
import { G, shared, player } from '../state.js';
import { net } from '../net/session.js';
import { partnerPuppet } from '../net/partner.js';
import { allies } from '../allies/squad.js';
import { castHere } from './cast.js';
import { bodyOf } from './voice-from.js';
import { sayPlacer, bySpeaker } from '../ui/scene-say.js';
import { stripLine } from './story.js';

const HEAD = { r: 0.17, mid: 0.23, child: 1.35 };   // m: half a head's width, its top down to its middle · a child's is bigger for their size
const V = new THREE.Vector3(), D = new THREE.Vector3();
export function headOf(who, out){
  const rig = who === 'hero' ? player.rig : who.target && who.target.rig, k = who === 'hero' ? 1 : who.scale || 1;
  const head = rig ? rig.head : who !== 'hero' && who.g.userData.head;
  if (head && head.getWorldPosition){ head.getWorldPosition(out); out.y += 0.42 * k; return out; }
  const p = who === 'hero' ? player.group.position : who.g.position;
  return out.set(p.x, p.y + 2.1 * k, p.z);
}
export function onScreen(v, size){   // (null behind the lens)
  const d = D.copy(v).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()));
  if (d < 0.15) return null;
  const r = size * innerHeight / (2 * d * Math.tan(camera.fov * Math.PI / 360)); D.copy(v).project(camera);
  return { x: (D.x * 0.5 + 0.5) * innerWidth, y: (-D.y * 0.5 + 0.5) * innerHeight, r };
}
export function headAt(who){
  const k = who === 'hero' ? 1 : who.scale || 1;
  headOf(who, V); V.y -= HEAD.mid * k;
  return onScreen(V, HEAD.r * k * (k < 0.8 ? HEAD.child : 1));
}
// across the picture: metres right (+) or left (-) of its middle
export const across = (who) => headOf(who, V).applyMatrix4(camera.matrixWorldInverse).x;
export const inPicture = (p, top = 0, bottom = innerHeight) => !!p && p.x > innerWidth * 0.02 && p.x < innerWidth * 0.98 && p.y > top && p.y < bottom;
// the wrist the comlink is on, if it is up where it can be seen; or low beside the hero's face, when the lens is too close for it
export function comlinkAt(top, bottom, anywhere){
  const wr = player.rig && player.rig.armL.wr;
  if (wr){ wr.getWorldPosition(V); const y = V.y, p = onScreen(V, HEAD.r); if (inPicture(p, top, bottom) && (anywhere || y > headOf('hero', D).y - 1)) return p; }
  const f = headAt('hero'); return inPicture(f, top, bottom) ? { ...f, y: f.y + f.r } : null;
}
export function whoSays(name){
  const F = castHere(), one = F.find(f => f.name === name); if (one) return one;
  const g = bodyOf(name); return g ? { g, scale: g.scale.x || 1 } : null;
}
const FACES = [];
export const facesNow = () => FACES;   // (tests)
// everybody's face in the picture. talker: the one it is said by
export function facesOf(people, talker){
  const faces = FACES; faces.length = 0;
  for (const a of people){
    if (a !== 'hero' && !(a.g && a.g.parent && a.g.visible)) continue;
    const p = headAt(a);
    if (!p || p.x < -p.r || p.x > innerWidth + p.r || p.y < -p.r || p.y > innerHeight + p.r) continue;
    p.own = a === talker; faces.push(p);
  }
  return faces;
}
export const boxesOf = (els) => els.filter(e => e && e.isConnected && +getComputedStyle(e).opacity > 0.05).map(e => e.getBoundingClientRect()).filter(b => b.width && b.height).map(b => ({ l: b.left, r: b.right, t: b.top, b: b.bottom }));

/* ---------- the voice strip, in a scene that has a lens of its own ---------- */
const strip = sayPlacer(document.getElementById('comms'), '.cm-say');
const was = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
const JUMP = { m: 0.9, rad: 0.2 };   // further than this from one frame to the next is a cut
export const lensHeld = () => !G.cutscene && G.mode === 'play' && !!shared.handsFull && !!shared.endCam;
export function placeStrip(dt){
  const cut = was.p.distanceTo(camera.position) > JUMP.m || was.q.angleTo(camera.quaternion) > JUMP.rad;
  was.p.copy(camera.position); was.q.copy(camera.quaternion);
  const L = stripLine();
  if (!L) return;   // (a line fading out stays where it was)
  if (!lensHeld() || !bySpeaker()) return void strip({ key: null }, dt);
  camera.updateMatrixWorld();
  // (the hero's own lines are the host's, in a party: his figure on a guest's screen)
  const host = net.role === 'guest' && partnerPuppet(0), you = host && host.group ? { g: host.group, target: host, scale: 1 } : 'hero';
  const here = castHere(), said = L.who === 'YOU' ? you : L.via ? null : whoSays(L.who) || here.find(f => f.talk || f.g.userData.talk) || null;
  const mates = allies.filter(a => a.group && !(said && said.g === a.group) && !here.some(f => f.g === a.group)).map(a => ({ g: a.group, scale: 1 }));
  const people = ['hero', ...here, ...mates]; if (said && !people.includes(said)) people.push(said);
  const faces = facesOf(people, said), own = faces.find(f => f.own), H = innerHeight;
  let at = inPicture(own) ? own : null, from = 0;
  if (!said && L.via === 'comm') at = comlinkAt(0, H);
  if (!at && said) from = Math.sign(across(said));
  const other = said === 'hero' ? here.reduce((a, b) => !a || b.g.position.distanceTo(player.group.position) < a.g.position.distanceTo(player.group.position) ? b : a, null) : 'hero';
  strip({ key: L.key, at, from, to: at && said && other ? Math.sign(across(other) - across(said)) : 0, faces, frame: [0, H], cut, rows: L.rows,
    avoid: () => boxesOf(['handp', 'homeplace', 'lastblowp', 'moveon'].map(id => document.getElementById(id))) }, dt);
}

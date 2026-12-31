// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// AUDITOR MARROW COMES TO LOOK (data/marrow.js has her words, game/war.js the war): the first time a hero goes home from a world that has been set
// free, with nobody else in the party, the picture stays behind for half a minute. Some days later she is standing where they stood. One of the people
// who live there tells her what the Empire believes; she finds what does not add up; and she tells her guard how it was done and what to do about it.
//
//   leaving(go, load)   the way home (ui/zone-ui.js). go() at once when there is nothing to see. load: what it is made behind
//
// Nobody is moved and nothing is changed: the two of them and her guards are built for it a few steps in front of the gate, on the ground as it is now.
// The hero is not there. In CO-OP it is left for the next time somebody goes home alone; the galaxy map (ui/war-file.js) tells the same either way.

import * as THREE from 'three';
import { G, player } from '../state.js';
import { MARROW, WAR_BY, WORDS } from '../data/marrow.js';
import { visitDue, visited, herWords, pageOf, warFile } from './war.js';
import { bindFilm, playScene } from './cutscene.js';
import { castFigure, makeFigure } from './cast.js';
import { ZONES } from '../data/zones.js';
import { BODY } from './zone-quests.js';
import { zoneDef } from './zone.js';
import { allies } from '../allies/squad.js';
import { groundAt } from '../world/collision.js';
import { scene } from '../engine/renderer.js';
import { connected } from '../net/session.js';

/* where she stands: [x, z, the way the picture looks]. Any other world: a few steps in front of where you land */
const STAGE = {};
const SCENE = { on: null };
const HOLD = 0.6, TALL = 1.42;   // (how far each of them stands from the middle · everything here is measured for somebody 1.7 m high, and people are drawn bigger)

/* her book: held open in the crook of the left arm, and written in with the right */
function book(F){
  const R = F.target.rig, g = new THREE.Group(), board = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.014, 0.28), new THREE.MeshStandardMaterial({ color: 0x2f3a36, roughness: 0.7 }));
  const page = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.008, 0.25), new THREE.MeshStandardMaterial({ color: 0xe9e4d4, roughness: 0.95 })); page.position.y = 0.01;
  g.add(board, page); g.position.set(0, -0.1, 0.07); g.rotation.set(1.15, 0, 0); R.sockets.handL.add(g);
  F.lay = () => { R.armL.sh.rotation.set(-0.42, 0.25, -0.16); R.armL.el.rotation.set(-1.35, 0, 0.3); if (F.writes){ R.armR.sh.rotation.set(-0.5, -0.35, 0.12); R.armR.el.rotation.set(-1.3 + Math.sin(F.t * 9) * 0.03, 0, -0.45); R.head.rotation.x += 0.32; } };
}
function local(W, Z){
  const q = W.giver && Z.life.quests.find(q => q.id === W.giver);
  const F = castFigure(W.by, W.clone ? BODY.clone({ hair: 0x2a2420 }) : q ? { kind: 'hero', as: 'jedi', look: { jedi: q.giver.look } } : BODY.dress[W.dress], { scene: true, empty: true });
  scene.add(F.g); return F;
}
/* the ground it is played on: a point f ahead of the middle, r to the right of it and h up */
function ground(zid, Z){
  const s = STAGE[zid] || [Z.spawn[0] + Math.sin(Z.spawn[2]) * 6, Z.spawn[1] + Math.cos(Z.spawn[2]) * 6, Z.spawn[2]];
  const [x, z, a] = s, dx = Math.sin(a), dz = Math.cos(a), y = groundAt(x, z, (Z.door ? Z.door.y : 0) + 3.2);
  const at = (f, h, r) => { f *= TALL; r *= TALL; return new THREE.Vector3(x + dx * f - dz * r, y + h * TALL, z + dz * f + dx * r); };
  return { at, yaw: a, y };
}
function people(zid, Z, T){
  const W = WAR_BY[zid], put = (F, f, r, yaw) => { F.g.position.copy(T.at(f, 0, r)); F.g.position.y = groundAt(F.g.position.x, F.g.position.z, T.y + 1); F.g.rotation.y = F.yaw = yaw; return F; };
  const right = T.yaw - Math.PI / 2, her = makeFigure(MARROW, 0, 0, 0, { scene: true }), by = local(W, Z), guard = [0, 1].map(() => makeFigure('A GUARD OF THE COUNT', 0, 0, 0, { scene: true }));
  put(her, 0, -HOLD, right); put(by, 0.1, HOLD + 0.35, right + Math.PI); put(guard[0], 0.95, -1.75, right); put(guard[1], -0.15, -2.75, right);
  book(her);
  return { her, by, guard, all: [her, by, ...guard] };
}
/* (tests: everybody can be dressed, on every world of the war) */
export const visitPeople = (zid) => { const L = people(zid, ZONES[zid], ground(zid, ZONES[zid])).all, up = L.filter(F => F.g.parent).length; for (const F of L) F.g.removeFromParent(); return up; };

bindFilm('marrow', (lines, pic) => {
  const S = SCENE.on, { T, P: { her, by, guard } } = S, n = S.talk, title = { k: S.place, h: S.when, p: '' };
  const move = (p0, p1, l0, l1 = l0) => (k, P, L) => { P.lerpVectors(p0, p1, k); L.lerpVectors(l0, l1, k); };
  // (who she looks at, and who looks at her; the hero is not in it)
  const shot = (t, fov, rig, line, o = {}) => pic(t, (k, P, L) => { gone(true); if (!S.set){ S.set = true; for (const F of S.P.all) F.g.rotation.y = F.yaw; }
    her.eyes = o.eyes || by.g.position; by.eyes = o.eyes && !o.stay ? T.at(6, 1.4, 3) : her.g.position; guard[0].eyes = o.order ? her.g.position : T.at(4, 1.5, 3); guard[1].eyes = T.at(-3, 1.5, -6); her.writes = !!o.writes; rig(k, P, L); },
    { fov, line, speaker: line ? S.P.all.findIndex(F => F.name === line[0]) : -1, whole: true, ...(o.title ? { title } : {}) });
  const out = [shot(3.8, 44, move(T.at(-9.5, 2.5, 1.9), T.at(-8.2, 2.25, 1.5), T.at(6, 1.9, 0.2)), null, { title: true, writes: true })];
  for (let i = 0; i < n; i++){
    const l = lines[i], mine = l[0] === MARROW, near = i / Math.max(1, n - 1) * 0.25;   // (a little closer each time)
    out.push(mine ? shot(2, 32, move(T.at(-0.95 + near * 0.6, 1.66, 1.75 - near), T.at(-0.9 + near * 0.6, 1.66, 1.65 - near), T.at(0.06, 1.55, -HOLD)), l)
      : shot(2, 32, move(T.at(-0.95 + near * 0.6, 1.68, -1.5 + near), T.at(-0.9 + near * 0.6, 1.68, -1.42 + near), T.at(0.1, 1.5, HOLD + 0.35)), l));
  }
  const g0 = guard[0].g.position, w = lines.slice(n);
  // she writes it down, and tells the man with the rifle
  if (w.length > 1) out.push(shot(2, 30, move(T.at(-1.95, 1.56, 0.1), T.at(-1.8, 1.57, 0.02), T.at(0, 1.56, -HOLD + 0.12)), w[0], { eyes: T.at(1.5, 1.2, -0.6), writes: true }));
  if (w.length > 2) out.push(shot(2, 36, move(T.at(1.75, 1.86, -2.35), T.at(1.65, 1.84, -2.25), T.at(0, 1.5, -HOLD)), w[1], { eyes: g0, order: true }));
  // and last, what she makes of it, with the place itself in front of her
  out.push(shot(2.4, 27, move(T.at(2.5, 1.42, -0.1), T.at(2.05, 1.47, -0.25), T.at(0, 1.53, -HOLD)), w[w.length - 1], { eyes: T.at(9, 1.7, 1.5) }));
  out.push(shot(2.6, 40, move(T.at(-3.4, 1.75, 0.35), T.at(-4.3, 1.9, 0.6), T.at(8, 2.0, -0.6)), null, { eyes: T.at(9, 1.7, 1.5) }));
  return out;
});
// the hero, and whoever is with them, out of the picture and back in it
function gone(on){
  const S = SCENE.on; if (!S || on === !!S.gone) { if (on && S) player.group.visible = false; return; }
  if (on){ S.gone = [player.group, ...allies.map(a => a.group)].filter(g => g && g.visible); for (const g of S.gone) g.visible = false; }
  else { for (const g of S.gone) g.visible = true; S.gone = null; }
}

/* the scene of a world, now. done: when it is over, or at once when it can't be played */
export function visit(zid, done, now = {}){
  const W = WAR_BY[zid], Z = zoneDef(), words = herWords(zid);
  if (!W || !Z || !words) { done(); return false; }
  const by = (l) => [l[0] === 'her' ? MARROW : W.by, l[1]], lines = [...W.visit.map(by), ...[words.note, words.order, words.count].filter(Boolean).map(t => [MARROW, t])];
  const T = ground(zid, Z), n = warFile().indexOf(pageOf(zid));
  SCENE.on = { T, P: people(zid, Z, T), talk: W.visit.length, place: Z.place || Z.name, when: WORDS.later[n % WORDS.later.length] };
  const end = () => { gone(false); SCENE.on = null; done(); };
  if (!playScene('marrow', { lines, actors: SCENE.on.P.all, share: false, bare: true, onDone: end })){ end(); return false; }
  return true;
}
export function leaving(go, load = (build) => build()){
  const zid = G.zone;
  if (!zid || connected() || !visitDue(zid)) return go();
  visited(zid); load(() => visit(zid, go));   // (behind the loading screen: four people are made for it)
}
export const visiting = () => !!SCENE.on;
export const marrowStage = STAGE;   // (tests)

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SCENES OF THE LAST PAGE (words: data/remainder.js; the mission: game/remainder.js): what she says over her desk, what becomes of the book, and the
// last pictures. Every screen plays them for itself.
//
//   meet({ slot, done })      her desk. She does not get up
//   theCard(pick)             the choice, on the screen of whoever is asked
//   endPlay(how, slot, done)        it burns, or it goes into your coat and she rings
//   lastPicture(how, free)    her ship from outside; then a table with a lamp on it; then the card, and home

import * as THREE from 'three';
import { G, asSix, player, shared } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { scene } from '../engine/renderer.js';
import { setMood } from '../world/atmosphere.js';
import { groundAt } from '../world/collision.js';
import { warshipMesh } from '../world/craft/warship.js';
import { craftMesh } from '../world/craft/index.js';
import { allies } from '../allies/squad.js';
import { bookMesh, bookShow } from '../world/zones/remainder-sets.js';
import { WAR, WAR_BY } from '../data/marrow.js';
import { ZONES } from '../data/zones.js';
import { AFTERWARD, CHOICE, DESK, END, HERS, LAMP, LAST, NAME, OFFICE, READ, SPEAKER, TALK } from '../data/remainder.js';
import { bindFilm, playScene } from './cutscene.js';
import { askChoice } from './campaign.js';
import { castFigure, castOf, makeFigure, stepFigure } from './cast.js';
import { placed, soon } from './soon.js';
import { BODY } from './zone-quests.js';
import { zoneHomeward } from './zone.js';
import { loadInto } from '../ui/loading.js';
import { flames, stopFire } from './remainder-fire.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z), Y = OFFICE.y;
const move = (p0, p1, l0, l1 = l0) => (k, P, L) => { P.lerpVectors(p0, p1, k); L.lerpVectors(l0, l1, k); };
const brass = () => new THREE.MeshStandardMaterial({ color: 0xc49a4a, metalness: 0.5, roughness: 0.4 });

/* ---------------- her desk ---------------- */
const S = { her: null, bell: null, fire: null, book: null };
/* she is sitting: only as much of her shows as is over the desk. writes: her pen moves; rings: her hand is on the bell */
const SEAT = { F: null };
function her(){
  if (S.her && S.her.g.parent) return S.her; const F = S.her = SEAT.F && SEAT.F.g.parent ? SEAT.F : makeFigure(NAME, 0, 0, 0, { scene: true }), R = F.target.rig; SEAT.F = F; F.g.visible = true; F.g.position.set(0, Y - 0.56, DESK.z - 1.55); F.g.rotation.y = 0;
  F.lay = () => { R.armL.sh.rotation.set(-0.75, 0.3, -0.12); R.armL.el.rotation.set(-1.0, 0, 0.35); const r = F.rings, w = F.writes; R.armR.sh.rotation.set(r ? -1.15 : -0.8, -0.3, 0.12); R.armR.el.rotation.set(r ? -0.7 + Math.max(0, Math.sin(F.t * 3.2)) * 0.5 : -1.0 + (w ? Math.sin(F.t * 9) * 0.03 : 0), 0, -0.4); if (w) R.head.rotation.x += 0.35; }; return F;
}
/* she is there already, writing, for whoever looks in (d: how far off they are). Made a little each frame, during the fight outside */
export function atHerDesk(dt, d){
  if (!SEAT.F || !SEAT.F.g.parent){ if (SEAT.F) SEAT.F = null; if (!soon(SEAT, () => placed(NAME, castOf(NAME), scene, 0, Y - 0.56, DESK.z - 1.55), d, 60)) return; }
  const F = her(); F.writes = true; F.look = { x: 0, z: DESK.z + 1 }; if (d < 40) stepFigure(F, dt);
}
export function noOne(){ clear(); if (SEAT.F){ SEAT.F.g.removeFromParent(); SEAT.F = null; } }
/* the hero to their mark in front of it, a step to the side for each of a party; whoever came with them stays by the door */
function onMark(slot = 0){
  const p = playerPos(), x = [0, 1.5, -1.5, 3][slot % 4]; p.set(x, Y + 0.02, DESK.z + 3.1); player.vel.set(0, 0, 0); player.moveVel.set(0, 0, 0); player.vy = 0; G.yaw = player.faceYaw = Math.PI; allies.forEach((a, i) => { if (a.net) return; const ax = (i % 2 ? 1 : -1) * (3 + (i >> 1) * 1.6), az = OFFICE.z1 - 5; a.group.position.set(ax, groundAt(ax, az, 4), az); });
}
function clear(){ for (const k of ['her', 'bell', 'fire', 'book']) if (S[k]){ (S[k].g || S[k]).removeFromParent(); S[k] = null; } }
const play = (id, lines, actors, done) => { if (!playScene(id, { lines, actors, share: false, bare: true, onDone: done })) done(); };

bindFilm('page', (lines, pic) => {
  const F = S.her, eye = v(playerPos().x, Y + 2.2, DESK.z + 3.1), book = v(0, Y + 1.1, DESK.z + 0.3); if (S.fire){ S.fire.visible = false; }
  const shot = (t, fov, rig, line, o = {}) => pic(t, (k, P, L, s) => { F.g.position.set(0, Y - 0.56, DESK.z - 1.55); F.g.rotation.y = 0; F.look = null; F.writes = !!o.writes; F.rings = !!o.rings; F.eyes = o.down ? book : eye; if (o.each) o.each(k, s || 0); rig(k, P, L); }, { fov, line, speaker: line ? 0 : -1, whole: true, ...(o.title ? { title: o.title } : {}) });
  const face = (n = 0) => move(v(-1.15 + n, Y + 2.0, DESK.z + 1.35 - n), v(-1.05 + n, Y + 1.98, DESK.z + 1.2 - n), v(0.05, Y + 1.72, DESK.z - 1.55));
  if (S.how) return after(lines, shot, face);
  const n = lines.length; return lines.map((l, i) => i === 0 ? shot(4.4, 40, move(v(4.4, Y + 3.6, DESK.z + 13.5), v(3.2, Y + 3, DESK.z + 10.6), v(0, Y + 2.6, DESK.z - 2)), l, { writes: true, down: true, title: { k: 'HER ROOM', h: 'THE LAST PAGE', p: '' } })
    : i === 2 ? shot(2, 34, move(v(1.75, Y + 2.15, DESK.z - 0.7), v(1.6, Y + 2.15, DESK.z - 0.5), v(eye.x, Y + 2.05, eye.z)), l) : i === 3 ? shot(2, 32, move(v(0.9, Y + 2.5, DESK.z + 1.6), v(0.7, Y + 2.2, DESK.z + 1.35), v(0, Y + 1.06, DESK.z + 0.25)), l) : shot(2, 32, face(i / n * 0.3), l, { writes: i === 1, down: i === 1 }));
});
function after(lines, shot, face){
  const burn = S.how === 'burn', B = S.book, at = v(LAMP[0] - 0.05, Y + 1.75, LAMP[1] + 0.1);
  if (burn){ const f = (s) => { S.fire.visible = s > 0.5; S.fire.material.uniforms.uT.value = performance.now() / 1000 % 900; S.fire.position.copy(at); S.fire.scale.setScalar(Math.min(1, Math.max(0.05, (s - 0.5) * 0.7))); B.position.copy(at).y -= 0.03; B.rotation.set(0.5, 0.5, 0.2); };
    return [shot(3.4, 34, move(v(0.4, Y + 2.2, DESK.z + 2.2), v(0.7, Y + 2.1, DESK.z + 1.8), at), null, { each: (k) => f(k * 3.4) }), shot(2, 40, move(v(-2.4, Y + 2.3, DESK.z + 2.4), v(-2.2, Y + 2.25, DESK.z + 2.1), v(0.4, Y + 1.7, DESK.z - 1.2)), lines[0], { each: () => { f(3.6); B.visible = false; } }), shot(2, 32, face(0.1), lines[1], { each: () => f(3.6) })]; }
  return [shot(2.2, 34, move(v(1.6, Y + 2.5, DESK.z + 1.6), v(1.4, Y + 2.4, DESK.z + 1.5), v(0, Y + 1.1, DESK.z + 0.3)), null, { each: (k) => { B.visible = k < 0.45; } }), shot(2, 32, face(0), lines[0], { each: () => { B.visible = false; } }), shot(2.2, 34, move(v(-1.5, Y + 2.1, DESK.z + 1.7), v(-1.4, Y + 2.05, DESK.z + 1.5), v(-0.3, Y + 1.5, DESK.z - 1)), lines[1], { rings: true })];
}
export function meet({ slot, done }){
  S.how = null; onMark(slot); const F = her(), who = asSix() ? 'six' : G.hero, lines = [...TALK.before, HERS[who] || HERS.jedi, ...TALK.after].map(l => [NAME, l]); play('page', lines, [F], done);
}
export const theCard = (pick) => askChoice({ ...CHOICE, who: NAME }, pick, true);
export function endPlay(how, slot, done){
  S.how = how; onMark(slot); const F = her(); bookShow(false); S.book = bookMesh(); S.book.position.set(0, Y + 1.05, DESK.z + 0.3); scene.add(S.book);
  if (how === 'burn'){ S.fire = flames([[0, 0, 0, 0.9], [0.12, -0.05, 0.02, 0.7], [-0.13, -0.04, 0, 0.6]], { wide: 0.4 }); scene.add(S.fire); } else { S.bell = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.3], [0.05, 0.29], [0.09, 0.2], [0.12, 0.06], [0.17, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 16), brass()); S.bell.position.set(-0.6, Y + 1.05, DESK.z - 0.2); scene.add(S.bell); }
  play('page', AFTERWARD[how].map(l => [NAME, l]), [F], () => { if (S.fire) S.fire.visible = false; clear(); done(); });
}

/* ---------------- the last pictures ---------------- */
const O = v(0, 260, 0), T = v(0, 200, 400), LONG = 30, E = {};
const PAPER = 0xefe6cc;
const reader = (z) => { const W = WAR_BY[z], q = W.giver && ZONES[z].life.quests.find(q => q.id === W.giver); return castFigure(W.by, W.clone ? BODY.clone({ hair: 0x2a2420 }) : q ? { kind: 'hero', as: 'jedi', look: { jedi: q.giver.look } } : BODY.dress[W.dress], { scene: true, empty: true }); };
function table(){
  const g = new THREE.Group(), M = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.userData.passThrough = o.userData.noBake = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(1.25, 1.25, 0.08, 28), M(0x6c4a30), 0, 1.0, 0); add(new THREE.CylinderGeometry(0.12, 0.3, 1, 10), M(0x4a3222), 0, 0.5, 0); add(new THREE.CylinderGeometry(7, 7, 0.1, 40), M(0x1a1410), 0, -0.05, 0);
  add(new THREE.CylinderGeometry(0.12, 0.15, 0.3, 12), brass(), 0.95, 1.18, -0.35); const glow = add(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicMaterial({ color: 0xd8a860 }), 0.95, 1.4, -0.35); glow.scale.y = 1.4;
  E.paper = add(new THREE.BoxGeometry(0.42, 0.02, 0.32), M(PAPER), -0.02, 1.06, -0.42); E.paper.rotation.y = 0.1; const l = E.lamp = new THREE.PointLight(0xffc880, 9, 9, 1.6); l.position.set(0.8, 2.1, -0.1); g.add(l); g.position.copy(T); return g;
}
function build(how, free){
  const who = how === 'burn' ? [] : WAR.map(w => w.id).filter(z => free.includes(z)).slice(0, 5), g = E.g = new THREE.Group(), ship = E.ship = warshipMesh({ sun: [-0.6, 0.5, 0.6], dark: 0.2, haze: how === 'burn' ? 0x5a2a16 : 0x22384a, hazed: how === 'burn' ? 0.22 : 0.1 }), us = E.us = craftMesh('dropship', { color: 0xb8c0cc, color2: 0x5a6270 }, true); ship.scale.setScalar(LONG); us.scale.setScalar(0.03); us.traverse(m => { m.castShadow = false; m.userData.passThrough = true; }); g.add(ship, us); g.position.copy(O);
  E.fire = null; if (how === 'burn'){ E.fire = flames(Array.from({ length: 34 }, (_, i) => { const z = -11 + i / 33 * 21, w = Math.max(0.2, (z + 13) * 0.2); return [(Math.random() * 2 - 1) * w, 0.2 + Math.random() * 0.5, z, 1 + Math.random() * 1.7]; }), { wide: 0.5, amt: 0.9 }); g.add(E.fire); }
  E.table = table(); scene.add(g, E.table); E.people = [makeFigure(NAME, 0, 0, 0, { scene: true }), ...who.map(reader)]; for (const F of E.people){ F.g.position.set(T.x, 0, T.z - 1.7); F.g.rotation.y = 0; if (!F.g.parent) scene.add(F.g); const R = F.target && F.target.rig; F.g.updateMatrixWorld(true); F.sits = 1.62 - (R && R.head ? R.head.getWorldPosition(v(0, 0, 0)).y : 1.55); F.g.visible = false; if (R && R.armL) F.lay = () => { R.armL.sh.rotation.set(-0.8, 0.3, -0.1); R.armL.el.rotation.set(-0.95, 0, 0.35); R.armR.sh.rotation.set(-0.8, -0.3, 0.1); R.armR.el.rotation.set(-0.95, 0, -0.35); R.head.rotation.x += 0.2; }; }
  E.away = [...shared.arenaGroup.children.filter(m => m.visible && !m.isLight && !(m.geometry && m.geometry.type === 'SphereGeometry' && m.material.side === THREE.BackSide)), player.group, ...allies.map(a => a.group)].filter(m => m && m.visible); for (const m of E.away) m.visible = false; return who;
}
function strike(){ if (!E.g) return; for (const o of [E.g, E.table, ...E.people.map(F => F.g)]) o.removeFromParent(); for (const m of E.away) m.visible = true; E.g = null; setMood(null); }
bindFilm('pageend', (lines, pic) => {
  const how = E.how, say = (l) => ({ line: l, speaker: l ? E.people.findIndex(F => F.name === l[0]) : -1 }), a = v(0, 0, 0), b = v(0, 0, 0), _p = v(0, 0, 0);
  const fly = (u) => { E.us.position.lerpVectors(a.set(1.4, -1.8, 1), b.set(8.4, -0.6, 21), u); E.us.lookAt(_p.set(16, 1, 46).add(O)); if (E.fire) E.fire.material.uniforms.uT.value = performance.now() / 1000 % 900; for (const F of E.people) F.g.visible = false; for (const m of E.away) m.visible = false; };
  const out = [pic(6, (k, P, L) => { setMood({ k: 1, sky: 0.42, fog: 0x0a1020 }); fly(0.12 + k * 0.6); move(v(11, -2.6, 25).add(O), v(9.4, -1.4, 28).add(O), v(-0.8, 0.4, 2).add(O))(k, P, L); }, { fov: 44, whole: true, title: { k: 'THE REMAINDER', h: how === 'burn' ? 'THAT NIGHT' : 'WHAT IS LEFT OVER', p: '' }, ...(how === 'burn' ? say(lines[0]) : {}) })];
  const at = (i, line, n) => pic(2.4, (k, P, L) => { setMood({ k: 1, fill: 0.34, sun: 0.12, sky: 0.02, rim: 0.7, fog: 0x050403 }); for (const m of E.away) m.visible = false; E.people.forEach((F, j) => { F.g.position.set(T.x, T.y + F.sits, T.z - 1.7); F.g.rotation.y = 0; F.g.visible = i === j; F.eyes = i === j ? v(T.x, T.y + 1.05, T.z - 0.4) : null; }); E.table.visible = true; const s = n % 2 ? -1 : 1; move(v(1.5 * s, 1.95, 1.5).add(T), v(1.35 * s, 1.9, 1.35).add(T), v(0, 1.62, -1.6).add(T))(k, P, L); }, { fov: 34, whole: true, ...say(line) });
  const rest = how === 'burn' ? lines.slice(1) : lines; rest.forEach((l, n) => out.push(at(Math.max(0, E.people.findIndex(F => F.name === l[0])), l, n)));
  out.push(pic(3.4, (k, P, L) => { E.people.forEach(F => { F.g.visible = false; }); move(v(0.7, 2.2, 0.7).add(T), v(1.6, 4.4, 2.6).add(T), v(0, 1.05, -0.3).add(T))(k, P, L); }, { fov: 36, whole: true })); return out;
});
export function lastPicture(how, free){
  const z = G.zone, card = () => { strike(); if (G.zone !== z) return; const [title, line] = END[how]; askChoice({ kicker: 'THE WAR IS OVER', title, lines: [line], options: [{ key: 'home', label: 'GO HOME', line: 'The worlds you freed stay open, and they do not fall again.' }], hint: '' }, () => { stopFire(); zoneHomeward(); }, true); };
  loadInto(() => { E.how = how; stopFire(); const who = build(how, free || []), as = { HER: NAME, SHIP: SPEAKER }, lines = [...LAST[how].map(([w, l]) => [as[w], l]), ...who.map(w => [WAR_BY[w].by, READ[w]])]; play('pageend', lines, E.people, card); });
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT EVERY PLACE IN TYTHON'S VALLEY SHARES (game/valley.js and the valley-*.js beside it): the group they hang on, people drawn
// only while a hero is near, who is walking with you, and what this hero's profile says of their story.
import * as THREE from 'three';
import { G, shared } from '../state.js';
import { FOLK_LOOKS, folkFigure } from '../data/temple-folk.js';
import { heroFigure, stepFigure } from './cast.js';
import { slim } from '../player/model/slim.js';
import { settleCloth } from '../player/model/cloth.js';
import { groundAt } from '../world/collision.js';
import { qualityLevel } from '../engine/quality.js';
import { QUEST_TUNE } from './zone-quests.js';
import { zoneMemo, noteZone } from './profile.js';
import { taleOf } from './keepsakes.js';
import { allies } from '../allies/squad.js';
import { apprenticeName } from '../allies/apprentice.js';
import { comms, dropComms } from './story.js';
import { HER } from '../data/tython-places.js';
import { landY } from '../data/zone-tython.js';

export const KEY = 'tython';
export const K = { on: false, root: null, pal: null, t: 0, built: false };   // (built: one figure a frame at most, each is a hitch of its own)
export const memo = () => zoneMemo(KEY), did = (id) => !!(memo().quests || {})[id], deed = (id) => !!(memo().deeds || {})[id];
export const note = (field, id) => noteZone(KEY, field, id);
export const here = () => K.on && G.zone === KEY;

// The valley's actors may cross raised terrain. groundAt deliberately ignores
// surfaces higher than its cap (for avoiding ceilings); a fixed 3m world
// cap used to drop an actor to zero when an ordinary hill rose above it.
// Use the authored walkable terrain as the floor, not arbitrary tall solid
// tops. The existing cap still admits small steps and bridges at low level.
export function valleyGround(x, z, cap = 3, clearance = 0.85){
  const floor = landY(x, z);
  return Math.max(floor, groundAt(x, z, Math.max(cap, floor + clearance)));
}

/* ---------------- people ---------------- */
export function person(kind, seed, x, z, face = 0){
  const L = FOLK_LOOKS[kind], target = heroFigure(folkFigure(kind, seed)); slim(target, { wears: L.as === 'mando' ? 'mando' : null });
  const F = { g: target.group, target, kind: 'hero', own: true, scale: L.scale || 1, child: (L.scale || 1) < 0.8, walk: null, talk: false, look: null, t: seed * 3.7, gest: 0, turn: 0, sort: 'town', seed };
  F.g.scale.setScalar(F.scale); F.g.position.set(x, valleyGround(x, z), z); F.g.rotation.y = face; K.root.add(F.g);
  stepFigure(F, 0); target.vis.updateWorldMatrix(true, true); settleCloth(target, 1);
  return F;
}
export const far = () => QUEST_TUNE.show[qualityLevel()] || QUEST_TUNE.show.medium;
export const off = (o, p) => Math.hypot(o.x - p.x, o.z - p.z);
// p: { x, z, kind, seed, face, F }: there and moving only while a hero is near. True while it is shown
export function shown(p, me, dt, step = true){
  const d = off(p, me), show = d < far();
  if (!p.F){ if (!show || K.built) return false; K.built = true; p.F = person(p.kind, p.seed || 0, p.x, p.z, p.face || 0); }
  p.F.g.visible = show;
  if (show && step && dt > 0 && d < (QUEST_TUNE.live[qualityLevel()] || 26)) stepFigure(p.F, dt);
  return show;
}
// somebody standing at a spot: they look up at a hero who comes close, and talk while `talkT` runs
export function stands(p, me, dt){ if (p.F){ p.talkT = Math.max(0, (p.talkT || 0) - dt); p.F.talk = p.talkT > 0; p.F.look = off(p, me) < 8 ? { x: me.x, z: me.z } : null; } return shown(p, me, dt); }
export const says = (p, who, say) => { p.talkT = 3.5; comms({ who, say }, { remote: true, front: true }); };
// one walking along: turned the way it goes, stepping
export function strolls(p, x, z, dt, speed = 1.2){
  const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), go = Math.min(l, speed * dt); if (l > 1e-4){ p.x += dx / l * go; p.z += dz / l * go; }
  if (!p.F) return l; const g = p.F.g, yaw = Math.atan2(dx, dz); g.position.set(p.x, valleyGround(p.x, p.z, g.position.y + 1), p.z);
  if (l > 0.05) g.rotation.y += Math.atan2(Math.sin(yaw - g.rotation.y), Math.cos(yaw - g.rotation.y)) * Math.min(1, dt * 6);
  p.F.walking = l > 0.05; p.F.look = null; if (dt > 0){ p.F.ph = (p.F.ph || 0) + dt * Math.max(0, speed - 1.2) * 1.6; } return l;
}
export function gone(p){ if (p.F && p.F.g.parent) p.F.g.parent.remove(p.F.g); p.F = null; }

/* ---------------- who is with you ---------------- */
const up = (a) => a && !a.net && a.state !== 'down' && !a.dead;
// the Padawan, the foundling, the trooper's second: the squadmate itself if they are on their feet here
export const beside = () => allies.find(a => a.apprentice && up(a)) || null;
export const herName = () => apprenticeName(G.hero);
// lines in a row, [who, say]…: HER is whoever is with you
// (tag: what is still being said under the same one gives way to it)
export const talk = (lines, tag) => { if (tag) dropComms(tag); comms(lines.map(([who, say]) => ({ who: who === HER ? herName() : who, say })), { remote: true, tag }); };

/* ---------------- what this hero's story left behind ---------------- */
export function holds(when){
  if (!when) return true; const T = taleOf(G.hero), d = (id) => !!T.did[id];
  return (!when.did || d(when.did)) && (!when.till || !d(when.till)) && (!when.pick || [].concat(when.pick[1]).includes(T.picks[when.pick[0]]));
}
// built for nothing but being looked at
export const picture = (o) => { o.traverse(q => { q.userData.noBake = q.userData.passThrough = q.userData.noLens = true; }); return o; };
export const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; K.root.add(picture(o)); return o; };
export const group = () => new THREE.Group();

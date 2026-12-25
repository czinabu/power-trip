// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE KEEPSAKE SHELF: a long low stand in the trophy hall with a place for each of the six things the hub's own story leaves
// its hero (data/keepsakes.js), in the story's order. What they have stands on its place, turning slowly, its name under it;
// what is still ahead is a dark ring. The Jedi's own lightsaber is on their belt, so its place is an empty rest. Streamed in
// a piece a frame with the rest of the hall (world/arenas/growth-kit.js), and rebuilt for a co-op guest as the host's changes.
import * as THREE from 'three';
import { shared, solids } from '../../state.js';
import { PI, std, glowM, live, anim } from './hub-kit.js';
import { keepsakeModel } from '../keepsake-props.js';
import { shelfOf } from '../../game/keepsakes.js';
import { KEEPSAKES, tell } from '../../data/keepsakes.js';
import { G } from '../../state.js';

export const SHELF = { half: 3.75, deep: 0.62, h: 1.02, step: 1.2, big: 1.9 };   // m: half its length · half its depth · its top · between two places · how much larger than life they stand
const COL = { jedi: 0x9ad6ff, mando: 0xffb25a, trooper: 0x7fc4ff };

// its collision now, its pieces as jobs for the hall's stream
export function shelfJobs([x, z, ry], st, o){
  const side = Math.abs(Math.sin(ry)) > 0.5, S = SHELF;
  solids.push({ x, z, hx: side ? S.deep : S.half, hz: side ? S.half : S.deep, h: S.h, box: true });
  const at = (a, out = 0) => [x + Math.cos(ry) * a + Math.sin(ry) * out, z - Math.sin(ry) * a + Math.cos(ry) * out];   // a: along it, to the right as you face it from behind · out: toward you
  const story = st && st.story || G.hero, keeps = st && st.keeps || [], own = st && !st.host ? shelfOf(story) : null;
  const jobs = [(K) => bench(K, x, z, ry, side, at, o)];
  (KEEPSAKES[story] || []).forEach((k, i) => jobs.push((K) => place(K, at((2.5 - i) * -S.step), at((2.5 - i) * -S.step, S.deep + 0.02), ry, k, keeps[i], own && own[i].name, COL[story], o)));
  return jobs;
}
function bench(K, x, z, ry, side, at, o){
  const S = SHELF, stone = std(o.stone ?? 0xd6cfbe, 0.9), stoneD = std(o.stoneD ?? 0xa89f8c, 0.9), trim = std(o.trim ?? 0xd8b860, 0.45, 0.55);
  const slab = (half, deep, h, mat, y = 0, a = 0) => { const [px, pz] = at(a); const m = new THREE.Mesh(new THREE.BoxGeometry(half * 2, h, deep * 2), mat); m.position.set(px, y + h / 2, pz); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; shared.arenaGroup.add(m); return m; };
  slab(S.half, S.deep, 0.18, stoneD); slab(S.half - 0.16, S.deep - 0.14, S.h - 0.26, stone, 0.16);
  slab(S.half, S.deep, 0.1, trim, S.h - 0.1);
  for (const a of [-S.half + 0.12, S.half - 0.12]) slab(0.14, S.deep + 0.03, S.h - 0.12, stoneD, 0, a);
}
// anticlockwise seen from above it goes left to right as you stand in front of it
function place(K, [x, z], [sx, sz], ry, k, gear, name, col, o){
  const S = SHELF, dark = std(o.stoneD ?? 0x8a8376, 0.8);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.07, 24), dark); foot.position.set(x, S.h + 0.035, z); foot.castShadow = true; shared.arenaGroup.add(foot);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.27, 0.32, 32), glowM(gear ? col : 0x6a6a6a, gear ? 0.85 : 0.3)); ring.rotation.x = -PI / 2; ring.position.set(x, S.h + 0.075, z); shared.arenaGroup.add(ring); live(ring);
  if (!gear) return;
  if (gear === 'saber') rest(x, z, ry, o);
  else {
    const m = keepsakeModel(gear, { whole: true }); m.scale.setScalar(S.big); m.position.set(x, S.h + 0.1 + 0.36 * S.big / 2 + 0.04, z); m.rotation.y = ry; shared.arenaGroup.add(m);
    m.traverse(q => { q.userData.passThrough = true; live(q); });
    anim(m, (q, t) => { q.rotation.y = ry + Math.sin(t * 0.5 + x + z) * 0.55; });
  }
  K.sign(name || tell(k.name, picksFor(k, gear)), sx, S.h - 0.28, sz, ry, { w: 1.08, size: 40, ink: o.ink, edge: o.edge, plate: o.plate });
}
// a guest sees which object the host has, not the answers behind it: its name goes by the object
function picksFor(k, gear){ const g = k.gear; if (typeof g === 'string') return {}; const a = Object.keys(g).find(q => q !== 'by' && g[q] === gear); return a && a !== 'else' ? { [g.by]: a } : {}; }
// the saber's place: two forked posts, for a hilt that is on somebody's belt
function rest(x, z, ry, o){
  const brass = std(o.trim ?? 0xd8b860, 0.4, 0.6);
  for (const s of [-1, 1]){
    const g = new THREE.Group(); g.position.set(x + Math.cos(ry) * 0.17 * s, SHELF.h + 0.07, z - Math.sin(ry) * 0.17 * s); g.rotation.y = ry; shared.arenaGroup.add(g);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.3, 8), brass); post.position.y = 0.15; g.add(post);
    const fork = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 14, PI), brass); fork.rotation.set(0, PI / 2, 0); fork.rotation.z = PI; fork.position.y = 0.36; g.add(fork);
    g.traverse(q => { if (q.isMesh) q.castShadow = true; });
  }
}

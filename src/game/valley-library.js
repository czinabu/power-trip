// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DROWNED LIBRARY (data/tython-places.js LIBRARY, the quest `library` in data/zone-tython.js, run by game/zone-quests.js):
//   · the bronze ring on the shore lifts the lake: it stands up as a wall of water round a dry floor, with a way in from the ring;
//   · two lenses down there, in either order: one under a slab, one in a gap your Padawan (or foundling) can climb into. Alone you
//     get it out your own way, a little slower;
//   · set in the old stand they throw a line of light at the top of a far column, where the third is;
//   · with all three the lamp on the temple's tower burns again, for good. The lake stays up, and those who see the light come in:
//     one that same hour, another each time you come back (LOST), until nobody is left out there.
// THE PARTY SHARES IT, as it does any side quest. What the water and the lenses are doing is read off the quest each frame, so a
// guest who comes in halfway sees it as it is. Whose lamp burns afterwards is each player's own profile.
// Walking through the standing water is allowed: it closes behind you, and it is cold.
import { G, solids } from '../state.js';
import { LIBRARY, LOST } from '../data/tython-places.js';
import { LAKE } from '../data/zone-tython.js';
import { lakeWater, libraryFloor, lens, shoreRing, beam, roofLamp, onFloor, inLake } from '../world/zones/tython-places-look.js';
import { playerPos } from '../player/helpers.js';
import { EXTRAS, WORK_STEP, questStep, worked } from './zone-quests.js';
import { workFill, offerWork, takeCall } from './handwork.js';
import { handWalk } from '../allies/squad.js';
import { showBanner } from '../ui/banners.js';
import { burst } from '../fx/particles.js';
import { motes, groundRing } from '../fx/ink.js';
import { S, sfx } from '../audio/sfx.js';
import { V3 } from '../utils.js';
import { camera } from '../engine/renderer.js';
import { K, here, did, memo, note, off, stands, strolls, says, talk, beside, herName, put } from './valley-kit.js';

const Q = 'library', small = () => { const a = beside(); return a && G.hero !== 'trooper' && (a.group.scale.x || 1) < 0.99 ? a : null; };
const L = {};
const smooth = (k) => k * k * (3 - 2 * k);
export function startLibrary(){
  Object.assign(L, { k: did(Q) ? 1 : 0, water: lakeWater(K.pal), floor: null, ring: shoreRing(K.pal), lens: [], beam: null, lamp: null, lost: [], was: null, sent: null, fell: 0, solid: false, wasDone: did(Q), said: {} });
  K.root.add(L.water.g, L.ring); L.water.set(L.k, 0);
  for (const s of [-2.15, 2.15]) solids.push({ x: LIBRARY.ring[0] + s, z: LIBRARY.ring[1], r: 0.45, h: 3.6 });
  if (L.wasDone){ floor(); L.floor.slab.rotation.z = 0.5; L.floor.slab.position.x -= 1.1; lamp(); const n = Object.keys(memo().lost || {}).length; if (n < LOST.length) note('lost', LOST[n].id); arrivals(); }   // (one more each time you come out)
}
function floor(){
  if (!L.floor){ L.floor = libraryFloor(K.pal); K.root.add(L.floor.g); }
  if (!L.solid){ L.solid = true; const [x, z] = LIBRARY.stand; solids.push({ x, z, r: 0.8, h: 1.4 }); for (const o of [-1.7, 1.8]) solids.push({ x: LIBRARY.gap[0] + 0.8, z: LIBRARY.gap[1] + o, r: 0.7, h: 2.4 }); }
}
function lamp(){ if (L.lamp) return; L.lamp = roofLamp(); K.root.add(L.lamp); }
function arrivals(){ for (const D of LOST) if ((memo().lost || {})[D.id] && !L.lost.some(p => p.D === D)) L.lost.push({ D, kind: D.folk, seed: D.seed, x: D.at[0], z: D.at[1], face: 0 }); }

/* ---------------- what each spot asks of you ---------------- */
WORK_STEP.site = (id, i, k, s) => {
  if (id !== Q) return s;
  if (i > 0 && L.k < 0.98) return null;   // (once the water has finished)
  if (i === 1 && k === 1 && (L.sent || small())) return null;   // (somebody smaller is seeing to it)
  return s;
};
// your Padawan climbs in after it: gone from sight for a moment, and out again with it held up
function send(a){ L.sent = { a, t: 0, back: false, hand: a.hand }; talk([[herName(), LIBRARY.fit[herName()] || LIBRARY.fit.TAVI]]); }

function follow(dt){
  const st = questStep(Q), now = did(Q), i = st ? st.i : now ? 99 : -1;
  // the lake: up as soon as the ring has been worked, and it stays up
  const want = i >= 1 ? 1 : 0;
  if (want && L.k < 1){ if (L.k === 0){ floor(); showBanner(LIBRARY.up[0], LIBRARY.up[1], 4, { kicker: 'THE DROWNED LIBRARY' }); S.boom(V3(LAKE.x, 2, LAKE.z), 1.6); groundRing(V3(LAKE.x, 0.3, LAKE.z), 0xdcf0ec, 46, 2.4, 0.9); } L.k = Math.min(1, L.k + dt / LIBRARY.rise); L.rumble = (L.rumble || 0) - dt; if (L.rumble <= 0){ L.rumble = 0.5; sfx(52 + Math.random() * 20, 0.7, 'sine', 0.1, 38); G.shake = Math.max(G.shake || 0, 0.14); } }
  if (!want && L.k > 0 && !now) L.k = Math.max(0, L.k - dt / 4);   // (a guest's own valley, once the party's quest is gone)
  const near = playerPos(), fill = i === 0 ? workFill('zq:' + Q + ':0:0') : 0; L.ring.userData.ring.rotation.x = -(i > 0 ? 1.5 : fill * 1.5); L.ring.userData.ring.position.y = 2 - (i > 0 ? 0.5 : fill * 0.5);
  L.water.near.value += ((onFloor(near.x, near.z) && L.k > 0.5 && !onFloor(camera.position.x, camera.position.z) && camera.position.y < 11 ? 0.28 : 1) - L.water.near.value) * Math.min(1, dt * 6);   // (the wall between you and the lens thins)
  L.water.set(L.k, dt);
  if (L.floor) L.floor.g.visible = L.k > 0;
  if (i === 0 && fill > 0.02) motes(V3(near.x, 1.2, near.z), 0x9fd8ff, 1, 1.2);
  lenses(i, st, dt);
  // done: the lamp, and the first of them to see it
  if (now && !L.wasDone){ L.wasDone = true; L.lampIn = 5; }
  if (L.lampIn > 0 && (L.lampIn -= dt) <= 0){ lamp(); L.lit = 0; showBanner(LIBRARY.lamp[0], LIBRARY.lamp[1], 4.6, { kicker: 'THE TEMPLE\'S TOWER' }); S.reward && S.reward(1); L.lostIn = 16; }
  if (L.lostIn > 0 && (L.lostIn -= dt) <= 0){ note('lost', LOST[0].id); arrivals(); const p = L.lost[0]; if (p){ p.to = [p.x, p.z]; p.x = 4; p.z = 62; p.walks = true; } showBanner(LIBRARY.seen[0], LIBRARY.seen[1], 3.6, { kicker: 'THE OLD ROAD' }); }
  if (L.lamp){ L.lit = Math.min(1, (L.lit ?? 1) + dt / 3); L.lamp.scale.setScalar(Math.max(0.01, smooth(L.lit))); L.lamp.userData.turn.rotation.y += dt * 0.16; }
}
/* the lenses: where each one is, by how far the quest has got */
function lenses(i, st, dt){
  const F = L.floor; if (!F) return;
  const got = (k) => i > 1 || (i === 1 && st.got.includes(k)), set = i >= 3;
  while (L.lens.length < 3){ const o = lens(K.pal); o.visible = false; K.root.add(o); L.lens.push({ g: o, k: 0 }); }
  const [A, B, C] = L.lens, s = LIBRARY.stand, open = smooth(Math.min(1, F.lift = Math.min(1, (F.lift || 0) + (got(0) && !L.old ? dt * 1.2 : 0))));
  const fill = i === 1 && !got(0) ? workFill('zq:' + Q + ':1:0') : 0;
  if (!L.wasDone || L.lampIn > 0){ F.slab.position.y = 0.1 + Math.max(fill, open) * 0.9 - open * 0.55; F.slab.rotation.z = Math.max(fill * 0.35, open * 0.5); F.slab.position.x = LIBRARY.slab[0] - open * 1.3; }
  // carried: they hang by your shoulder until there is somewhere to set them
  const me = playerPos(), t = K.t, lit = i < 99;
  [A, B].forEach((o, k) => {
    o.g.visible = lit && got(k) || (lit && k === 0 && i === 1 && fill > 0.3); if (!o.g.visible) return; o.k = set ? Math.min(1, o.k + dt * 1.4) : 0;
    const from = k === 0 && !got(0) ? V3(LIBRARY.slab[0], 0.5 + fill * 0.5, LIBRARY.slab[1]) : V3(me.x + Math.sin(t * 0.8 + k * 2.4) * 0.95, me.y + 2.1 + Math.sin(t * 1.6 + k) * 0.1, me.z + Math.cos(t * 0.8 + k * 2.4) * 0.95), q = smooth(o.k), to = V3(s[0] + (k ? 0.62 : -0.62), 1.95, s[1]);
    if (i >= 4) o.g.position.lerp(from, Math.min(1, dt * 3)); else if (set) o.g.position.lerp(to, Math.min(1, dt * 4)); else o.g.position.lerp(from, o.g.userData.on ? Math.min(1, dt * 5) : 1); o.g.userData.on = true;
    o.g.rotation.y = set && i < 4 ? Math.atan2(LIBRARY.far[0] - s[0], LIBRARY.far[1] - s[1]) : t * 0.7 + k;
  });
  // the light they throw together, and what it finds
  const top = V3(LIBRARY.far[0], LIBRARY.top + 0.7, LIBRARY.far[1]), shine = i === 3 && A.k >= 1;
  if (shine && !L.beam){ L.beam = beam(V3(s[0], 1.95, s[1]), top, 0xdff6ff); K.root.add(L.beam); talk([['YOU', LIBRARY.lit]]); sfx(520, 0.9, 'sine', 0.06, 1240); }
  if (!shine && L.beam){ L.beam.removeFromParent(); L.beam = null; }
  C.g.visible = lit && i >= 1 && L.k > 0.6; const f3 = i === 3 ? workFill('zq:' + Q + ':3:0') : 0; if (i < 4){ C.g.position.copy(top); C.g.position.x += f3 * 1.6; C.g.position.y -= f3 * 1.2; C.g.scale.setScalar(shine ? 1.5 : 1); } else { C.g.scale.setScalar(1); C.g.position.lerp(V3(me.x + Math.sin(t * 0.8 + 4.6) * 0.95, me.y + 2.1, me.z + Math.cos(t * 0.8 + 4.6) * 0.95), Math.min(1, dt * 3)); }
  C.g.rotation.y = t * 0.9;
  // what is said the first time each is in your hands
  const once = (id, f) => { if (!L.said[id]){ L.said[id] = 1; if (L.fresh) f(); } };
  if (i === 1 && got(0)) once('a', () => { talk([['YOU', LIBRARY.slabSay.YOU]]); burst(V3(LIBRARY.slab[0], 0.6, LIBRARY.slab[1]), 0xc4b8a4, 14, 3, 3, 0.7); });
  if (i >= 1 && got(1)) once('b', () => { if (L.sent) talk([[herName(), LIBRARY.out[herName()] || LIBRARY.out.TAVI]]); else talk([['YOU', LIBRARY.alone[G.hero]]]); motes(V3(LIBRARY.gap[0], 1.4, LIBRARY.gap[1]), 0x9fd8ff, 16, 1); });
  if (i >= 4 && i < 99) once('c', () => talk([['YOU', LIBRARY.third]])); L.fresh = true;
}
function inside(dt){
  const st0 = questStep(Q), who = small(), id = 'library:gap';
  if (!L.sent && who && st0 && st0.i === 1 && !st0.got.includes(1) && L.k >= 0.98){ if (takeCall(id)) send(who); else offerWork({ id, x: LIBRARY.gap[0], z: LIBRARY.gap[1], r: 2.8, y: 0, kind: 'call', what: 'gapsend', own: true }); }
  const s = L.sent; if (!s || s.back) return; const a = s.a, st = questStep(Q);
  if (!st || st.i !== 1 || !a.group.parent){ out(); return; }
  s.t += dt; const [x, z] = LIBRARY.gap;
  a.hand = (m, h) => { if (!s.in){ if (handWalk(m, x - 0.5, z, 4, h, true) < 0.35 || s.t > 4.5){ s.in = s.t; } } return { face: Math.PI / 2, still: !!s.in }; };
  if (s.in && !s.back){ a.group.visible = false; if (a.tag) a.tag.visible = false; if (s.t - s.in > 2.4){ s.back = true; out(true); worked(1); } }
}
function out(keep){ const s = L.sent; if (!s) return; s.a.group.visible = true; s.a.hand = s.hand || null; if (!keep) L.sent = null; }

EXTRAS.push({
  pick(){
    if (!here()) return null; const me = playerPos();
    for (const p of L.lost || []) if (!p.walks && off(p, me) < 2.4) return { words: 'TALK', tap: () => { const n = p.n = (p.n || 0) + 1; says(p, p.D.name, p.D.say[(n - 1) % p.D.say.length]); } };
    return null;
  },
  marks: () => [],
});
export function updateLibrary(me, dt){
  if (!L.water || !(dt > 0)) return;
  follow(dt); inside(dt);
  // who has come in: the first walks up the road to the stair, the others are where they stopped
  for (const p of L.lost){
    if (!p.walks){ stands(p, me, dt); continue; }
    stands(p, { x: me.x, z: me.z }, 0); if (strolls(p, p.to[0], p.to[1], dt, 1.9) < 0.2){ p.walks = false; if (p.F) p.F.walking = false; }
  }
  if (L.k > 0.9 && inLake(me.x, me.z) && !onFloor(me.x, me.z) && Math.random() < dt * 9) motes(V3(me.x, 1 + Math.random(), me.z), 0xdcf0ec, 2, 0.8);
}
export const libraryNow = () => ({ up: L.k, lamp: !!L.lamp, lost: (L.lost || []).map(p => ({ id: p.D.id, x: p.x, z: p.z, walks: !!p.walks })), sent: !!L.sent, beam: !!L.beam });   // (tests)

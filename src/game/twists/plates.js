// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BREAKER'S PLATES (the Mandalorian's prologue, data/missions-finding.js): a scavenger as big as a door, wearing the
// freighter's own hull. Shut, it shrugs off nearly everything. But it can't slam without them swinging open, and Rook, up
// on the wing, can see it coming: THREE KNOCKS on the hull, a beat, it lands, and "NOW!". It is the lesson the last fight
// of the story is built on, taught by the same boy with the same three knocks.
//   first, every: s before its first slam, and between them · open: s its plates stay open after one · ward: × what your
//   blows do to it while they are shut, with 2, 1 and 0 of them left on it · tear: [share of its health…] a plate comes off
//   at · slam: { r, dmg, far: how far it can leap } · line: { … } the banner's line
import * as THREE from 'three';
import { TW, prop, line, ev, paceOf } from './kit.js';
import { ready, takeFoe, ours, giveFoe, openFoe, faceTo, hop, hopping, nearHero } from './foehand.js';
import { rookBang, rookPoint, rookCheer, arrowMark, stepArrow } from '../rook.js';
import { rookShout } from './calls.js';
import { bindWear } from '../../enemies/wear.js';
import { V3, clamp } from '../../utils.js';
import { G } from '../../state.js';
import { diffTellMul } from '../../data/difficulty.js';
import { KNOCK } from '../../data/rook.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { sparks, puff, groundRing } from '../../fx/ink.js';
import { burst } from '../../fx/particles.js';
import { toonUnique, inkify } from '../../world/ink.js';
import { sfx, S as SFX } from '../../audio/sfx.js';

export const NAME = 'THE BREAKER';
const BEAT = KNOCK.gap * 4;   // s from his first knock to its landing: knock, knock, knock, down. Always the same
const r1 = (n) => Math.round(n * 10) / 10;

/* ---------- the plates: two doors of hull hung off its chest, a slab on its back, one over a shoulder ----------
   (in its chest's space: x across it, y up, z to its front) */
const HULL = 0xa89c90, RUST = 0xb0562e, BAND = 0xc46a3e, DARK = 0x4a3e3a;
function slab(w, h, t, seed, col){   // a piece of torn plate, its outer edge straight and the rest ragged
  const r = (i) => { const v = Math.sin(seed * 12.9 + i * 78.2) * 43758.5; return v - Math.floor(v); };
  const s = new THREE.Shape([[0, -h * 0.46], [w * 0.55, -h * (0.5 + r(1) * 0.08)], [w, -h * (0.34 + r(2) * 0.1)], [w * (0.93 + r(3) * 0.07), h * 0.1], [w, h * (0.36 + r(4) * 0.1)], [w * 0.62, h * (0.44 + r(5) * 0.1)], [w * 0.3, h * (0.4 + r(6) * 0.06)], [0, h * 0.5]].map(p => new THREE.Vector2(...p)));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }).translate(0, 0, -t / 2), toonUnique(col));
  inkify(m, 0.018); return m;
}
const bar = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toonUnique(col)); m.position.set(x, y, z); return m; };
function door(side){   // side: -1, 1. It hangs on a hinge at its outer edge
  const g = new THREE.Group(), p = slab(0.5, side > 0 ? 0.98 : 0.86, 0.055, side > 0 ? 3 : 8, side > 0 ? HULL : RUST);
  p.scale.x = -side; g.add(p);   // (from the hinge in toward the middle)
  g.add(bar(0.4, 0.17, 0.02, side > 0 ? BAND : HULL, -side * 0.24, side > 0 ? 0.13 : -0.12, 0.05));   // the ship's own stripe, broken across the two of them
  for (const [x, y] of [[0.1, 0.3], [0.1, -0.3], [0.38, 0.26], [0.38, -0.24]]) g.add(bar(0.045, 0.045, 0.03, DARK, -side * x, y, 0.045));
  g.position.set(side * 0.47, 0.08, 0.36);
  return g;
}
function hang(group){
  const u = group.userData, c = u.chest || group; if (u.plates) return u.plates;
  const H = u.plates = { doors: [door(-1), door(1)], open: 0, off: 0, core: null, rest: [] };
  for (const d of H.doors) c.add(d);
  const back = slab(0.98, 1.12, 0.06, 5, HULL); back.position.set(-0.49, 0.12, -0.4); back.rotation.x = 0.06; c.add(back);
  const top = slab(0.5, 0.52, 0.06, 11, RUST); top.position.set(0.34, 0.56, 0.02); top.rotation.set(-Math.PI / 2 + 0.2, 0.34, 0); c.add(top);
  // what is under them: the cell it runs the whole rig off, bright
  H.core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false })); H.core.position.set(0, 0.06, 0.27); H.core.visible = false; c.add(H.core);
  c.traverse(o => { if (o.isMesh) o.castShadow = true; });
  swing(H, 0);
  return H;
}
// k: 0 shut · 1 flung open
function swing(H, k){
  H.open = k; H.doors.forEach((d, i) => { const s = i ? 1 : -1; d.rotation.y = s * (0.42 + k * 1.75); d.rotation.z = s * k * 0.12; });
  H.core.visible = k > 0.08; H.core.scale.setScalar(0.7 + k * 0.5 + Math.sin(G.gt * 22) * 0.08 * k);
}
bindWear(NAME, hang);   // (its stand-in in the entrance wears them too: game/cutscene.js)

export default {
  fadeOwn: true,   // (a plate still in the air when it falls lands all the same)
  mood: { rim: 1.1 },
  begin(tw){ TW.s = { phase: 0, t: 0, wait: tw.first ?? 3.2, n: 0, off: 0, shown: 0, foe: null, H: null, was: 0, arrow: null, k: 0, x: 0, z: 0 }; },
  update(tw, dt, ctx){
    if (TW.fade){ TW.k = Math.max(0, TW.k - dt * 0.6); stepTorn(dt); if (TW.s.arrow) TW.s.arrow.visible = false; return; }
    const S = TW.s, e = ctx.foe && ctx.foe();
    if (e && S.foe !== e){ S.foe = e; S.H = hang(e.group); }
    TW.k = Math.min(1, TW.k + (e ? dt * 0.3 : 0));
    S.t += dt; stepTorn(dt);
    if (!ctx.guest) run(tw, S, e, dt);
    if (!e || !S.H) return;
    // every screen: what he shouts, the plates swinging, the arrow while they are open
    if (S.phase !== S.was){
      if (S.phase === 1){ rookShout('ready'); if (S.n === 1 && !ctx.guest) showBanner('ITS PLATES', line(tw), 4.4, { twist: 1, kicker: 'ROOK CAN SEE IT COMING' }); }
      if (S.phase === 2){ rookShout('now'); SFX.clash && SFX.clash(e.group.position); }
      if (S.phase === 0 && S.was === 2){ sfx(190, 0.2, 'square', 0.06, 70); SFX.clash && SFX.clash(e.group.position); }   // (and they clang shut)
      S.was = S.phase;
    }
    while (S.shown < S.off) tear(S, e);
    const to = S.phase === 2 && !e.dead ? 1 : 0; S.k += (to - S.k) * Math.min(1, dt * (to ? 17 : 11)); swing(S.H, S.k);
    const p = e.group.position, y = e.group.scale.y || 1;
    if (!S.arrow) S.arrow = prop(arrowMark(1.25));
    S.arrow.visible = S.k > 0.05; if (S.arrow.visible) stepArrow(S.arrow, p.x, p.y + 2.75 * y, p.z, S.k);
    if (S.phase === 2 && Math.random() < dt * 16) sparks(V3(p.x + Math.sin(e.group.rotation.y) * 0.5, p.y + 1.5 * y, p.z + Math.cos(e.group.rotation.y) * 0.5), 0xffc060, 2, 5);
    // a blow on a shut plate: it rings, and it says so
    if (S.phase !== 2 && S.off < 2 && e.hp < (S.hp ?? e.hp) - 0.5 && G.gt > (S.rang || 0)){ S.rang = G.gt + 1.3; floater(V3(p.x, p.y + 2.1 * y, p.z), S.off ? 'HALF PLATED' : 'PLATED', '#c8ccd4'); sfx(420, 0.12, 'square', 0.04, 260); }
    S.hp = e.hp;
  },
  target: () => null,
  status(){ const S = TW.s; return S.phase === 2 ? 'NOW! HIT IT!' : S.phase === 1 ? 'THREE KNOCKS · GET CLEAR' : null; },
  snap(){ const S = TW.s; return [S.phase, r1(S.t), S.n, S.off]; },
  sync(tw, w){ const S = TW.s; if (S.phase !== w[0] || Math.abs(S.t - w[1]) > 0.4) S.t = w[1]; S.phase = w[0]; S.n = w[2]; S.off = w[3]; },
  done(){ const e = TW.s.foe; if (e){ e.ward = null; if (!TW.guest && ours(e)) giveFoe(e); } rookPoint(null); TW.s.phase = 0; if (!TW.guest) rookCheer(2.4); },
  end(){ const e = TW.s.foe; if (e) e.ward = null; },
};

function run(tw, S, e, dt){
  if (!e || e.dead){ S.phase = 0; return; }
  const W = tw.ward || [0.2, 0.5, 1], secs = tw.open ?? 3, slam = { r: 3.5, dmg: 20, far: 13, ...tw.slam };
  // worn down far enough, a plate comes off for good
  const at = tw.tear || [0.62, 0.3]; if (S.off < at.length && e.hp <= e.maxHp * at[S.off]) S.off++;
  if (S.phase === 0){
    e.ward = W[S.off];
    if ((S.wait -= dt) > 0 || !ready(e)) return;
    const h = nearHero(e), v = paceOf(h), p = e.group.position;
    let x = h.pos.x + v.x * 0.35, z = h.pos.z + v.z * 0.35; const d = Math.hypot(x - p.x, z - p.z);
    if (d > slam.far){ x = p.x + (x - p.x) * slam.far / d; z = p.z + (z - p.z) * slam.far / d; }
    // it hauls the whole of itself up; he knocks; it comes down on the beat after the third
    S.phase = 1; S.t = 0; S.n++; S.x = x; S.z = z; S.up = S.knocked = false;
    S.fuse = Math.max(BEAT + 0.1, (S.n === 1 ? 1.9 : 1.5) * diffTellMul());
    takeFoe(e, { hyper: true, ward: W[S.off] }); rookPoint(p);
    ev('blast', { x: r1(x), z: r1(z), r: slam.r, fuse: r1(S.fuse), dmg: slam.dmg, col: 0xff9a3a, big: 1 });
    return;
  }
  if (S.phase === 1){
    if (!ours(e)){ shut(tw, S, e); return; }   // (thrown, or frozen, out of it: no slam, and nothing opens)
    faceTo(e, S.x, S.z, dt, 9);
    const left = S.fuse - S.t, arm = e.group.userData.weaponArm;
    if (arm && !S.up) arm.rotation.x = -0.35 - 2.7 * clamp(S.t / Math.max(0.2, S.fuse - 0.62), 0, 1);
    if (!S.knocked && left <= BEAT){ S.knocked = true; rookBang('hull'); }
    if (!S.up && left <= 0.58){
      S.up = true; const p = e.group.position, dx = p.x - S.x, dz = p.z - S.z, l = Math.hypot(dx, dz) || 1, by = Math.min(l, 1.2);   // (down beside the middle of it, not inside whoever is standing there)
      hop(e, S.x + dx / l * by, S.z + dz / l * by, left, 1.4 + l * 0.16);
    }
    if (S.up && hopping(e, dt)) return;
    if (S.t < S.fuse) return;
    // down, and the jolt throws them open
    S.phase = 2; S.t = 0;
    if (arm) arm.rotation.x = -0.2;
    openFoe(e, secs, S.off < 2 ? 'ITS PLATES ARE OPEN' : 'WIDE OPEN', '#ffd25a');
    groundRing(V3(S.x, 0, S.z), 0xffb060, slam.r * 1.5, 0.5, 1);
    return;
  }
  if (S.t >= secs || (S.t > 0.4 && e.state !== 'stagger' && e.state !== 'knockdown' && e.state !== 'stasis')) shut(tw, S, e);
}
function shut(tw, S, e){ S.phase = 0; S.t = 0; S.wait = Array.isArray(tw.every) ? tw.every[Math.min(S.off, tw.every.length - 1)] : tw.every ?? 5; e.openUntil = Math.min(e.openUntil || 0, G.gt); rookPoint(null); if (e.state === 'sig') giveFoe(e); }

// one of its doors goes: off its hinge, over and over, and into the salt
function tear(S, e){
  const i = S.shown++, d = S.H.doors[i ? 0 : 1], at = new THREE.Vector3(), g = e.group; if (!d || !d.parent) return;
  d.getWorldPosition(at); const s = i ? -1 : 1, yaw = g.rotation.y; d.parent.remove(d);
  const m = prop(new THREE.Group()); d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.setScalar(g.scale.y || 1); m.add(d); m.position.copy(at); m.rotation.y = yaw;
  TORN.push({ m, t: 0, vx: Math.cos(yaw) * s * 4.2 + Math.sin(yaw) * 2, vy: 6.4, vz: -Math.sin(yaw) * s * 4.2 + Math.cos(yaw) * 2 });
  burst(at, 0xffc060, 16, 7, 5, 0.8); sparks(at, 0xffd06a, 14, 10); SFX.boom(at, 0.4); G.shake = Math.max(G.shake, 0.45);
  floater(V3(at.x, at.y + 0.6, at.z), i ? 'THE LAST OF ITS PLATES' : 'A PLATE COMES OFF', '#ffd25a', 'key');
}
const TORN = [];
function stepTorn(dt){
  for (let i = TORN.length - 1; i >= 0; i--){
    const q = TORN[i]; if (!q.m.parent){ TORN.splice(i, 1); continue; }   // (the fight is over: the twist's props went with it)
    if (q.t >= 0){ q.vy -= 19 * dt; q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt; q.m.rotation.x += dt * 7; q.m.rotation.z += dt * 4;
      if (q.m.position.y < 0.12){ q.t = -1; q.m.position.y = 0.1; q.m.rotation.set(-Math.PI / 2 + 0.1, 0, q.m.rotation.y); puff(q.m.position, 0xd8cfc0, 1.6, 0.6, V3(0, 0.9, 0)); SFX.land(0.8); } }
  }
}

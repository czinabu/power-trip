// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LIFT (The Ember Academy, the last lane to the ships): the forge's crane hangs over the lane, and as the children
// reach it the cable goes and it comes down across their way. They stop, put their hands up, and it moves: it is why
// they were taken. They can lift it on their own, slowly, as long as nobody gets to them. Then they hold it while
// everybody walks under, and let it go on whoever is following.
//   Ways to answer: guard them and let them do it · take some of the weight with them (F, much faster) and turn to fight
//   when somebody gets close · lead the troops in under it, and be out the other side when it falls.
//   place: [x, z] where it comes down, across the walk · long: m of it · time: s of lifting (three children alone) ·
//   slip: how fast it sinks back while they're under attack · waves: [{ w: share lifted, group, from }…] · crush: what it
//   does to foes under it · line: { … }
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TW, prop, unprop, line, words, smooth, laneMesh, layLane, heroes, hurtMe, shoveMe, foesIn, hurtFoe, puffAt, beamMesh, layBeam } from './kit.js';
import { G, solids } from '../../state.js';
import { V3, rand, clamp, dampToward } from '../../utils.js';
import { playerPos } from '../../player/helpers.js';
import { solidsChanged } from '../../world/collision.js';
import { showBanner } from '../../ui/banners.js';
import { floater } from '../../fx/floaters.js';
import { burst } from '../../fx/particles.js';
import { sparks, groundRing, motes } from '../../fx/ink.js';
import { S as SFX } from '../../audio/sfx.js';
import { event, going } from '../../audio/events.js';
import { offerWork, takeWork } from '../handwork.js';
import { HAND } from '../../data/handwork.js';

const HANG = 0, SNAP = 1, LIFT = 2, UP = 3, LOOSE = 4, BROKEN = 5;   // over the lane · the cable goes · down, being lifted · held up · let go · in two
const TOP = 9.5, LOW = 0.8, HELD = 3.5, STOP = 3.7, WARN = 1.25, FALL = 0.32, TREMBLE = 0.6;   // heights of it (m) · how far off the children stop · seconds

// the crane's arm: four long rails laced together, a trolley and its hook, the ends still hot where it tore free
export function craneMesh(long){
  const g = new THREE.Group(), L = [], box = (w, h, d, x, y, z, rz = 0, ry = 0) => { const b = new THREE.BoxGeometry(w, h, d); if (rz) b.rotateZ(rz); if (ry) b.rotateY(ry); b.translate(x, y, z); L.push(b); };
  for (const y of [-0.55, 0.55]) for (const z of [-0.5, 0.5]) box(long, 0.17, 0.17, 0, y, z);
  const n = Math.round(long / 1.4), st = long / n;
  for (let i = 0; i <= n; i++){ const x = -long / 2 + i * st; for (const z of [-0.5, 0.5]) box(0.12, 1.1, 0.12, x, 0, z); for (const y of [-0.55, 0.55]) box(0.12, 0.12, 1, x, y, 0); }
  for (let i = 0; i < n; i++){ const x = -long / 2 + (i + 0.5) * st, a = Math.atan2(1.1, st) * (i % 2 ? 1 : -1); for (const z of [-0.5, 0.5]) box(Math.hypot(1.1, st), 0.09, 0.09, x, 0, z, a); }
  const steel = new THREE.MeshStandardMaterial({ color: 0x8a6a2e, roughness: 0.6, metalness: 0.5 }), dark = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.6, metalness: 0.6 });
  const m = new THREE.Mesh(mergeGeometries(L), steel); L.forEach(b => b.dispose()); m.castShadow = true; g.add(m);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.4), dark); cab.position.set(long * 0.12, 0, 0); cab.castShadow = true; g.add(cab);
  for (const s of [-1, 1]){ const e = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.16, 1.06), new THREE.MeshBasicMaterial({ color: 0xff6a1e, toneMapped: false })); e.position.x = s * (long / 2 - 0.1); g.add(e); }
  return g;
}
const under = (p, S, pad = 0.9) => Math.abs(p.z - S.z) < 0.75 + pad && Math.abs(p.x - S.x) < S.long / 2 + 0.3;
function solid(S, on){
  if (on === !!S.sol) return;
  if (on) solids.push(S.sol = { x: S.x, z: S.z, hx: S.long / 2, hz: 0.7, h: 1.5, box: true });
  else { const i = solids.indexOf(S.sol); if (i >= 0) solids.splice(i, 1); S.sol = null; }
  solidsChanged();
}
// it hits the floor, all along its length
function land(S, big){
  for (let i = -3; i <= 3; i++){ const x = S.x + i * S.long / 7; puffAt(x, S.z, 0x6a5a4a, 5); sparks(V3(x, 0.3, S.z), 0xffb050, 6, 9, { life: 0.6, grav: 12 }); }
  SFX.boom(V3(S.x, 0.5, S.z), big ? 1.3 : 1.1); event('settle', V3(S.x, 0.5, S.z));
  const p = playerPos(), d = Math.hypot(p.x - S.x, p.z - S.z); G.shake = Math.max(G.shake, 0.9 * clamp(1 - d / 34, 0.2, 1));
  groundRing(V3(S.x, 0, S.z), 0xffa050, 9, 0.5, 0.9);
}

export default {
  fadeOwn: true,   // (it comes down behind them after the walk is done: update keeps running, and lets the light go itself)
  mood: { fill: 1.02, sun: 0.9, sky: 1.05, fog: 0x5a2a1a },
  begin(tw){
    const [x, z] = tw.place, long = tw.long ?? 11, S = TW.s = { p: HANG, t: 0, w: 0, y: TOP, x, z, long, sent: 0, sol: null, tilt: 0, hum: 0 };
    S.m = prop(craneMesh(long)); S.m.position.set(x, TOP, z);
    S.cables = [-0.3, 0.3].map(k => { const c = prop(beamMesh(0x3a3e44, 0.05, 1)); c.material.blending = THREE.NormalBlending; c.material.opacity = 1; c.material.color.setHex(0x22262c); layBeam(c, V3(x + k * long, TOP + 0.6, z), V3(x + k * long * 0.5, TOP + 14, z)); return c; });
    S.lane = prop(laneMesh(0xff5a2a, 0.3)); layLane(S.lane, x - long / 2, z, x + long / 2, z, 2.6); S.lane.visible = false;
  },
  update(tw, dt, ctx){
    const S = TW.s, g = S.m, v = ctx.vip, kids = v && v.g.userData.kids, vp = v && v.g.position;
    S.t += dt;
    if (!ctx.guest) this.host(tw, S, dt, ctx, vp);
    // where it hangs
    if (S.p !== S.was){ this.turn(tw, S); S.was = S.p; }
    const drop = (from, t) => Math.max(LOW, from - (from - LOW) * (t / FALL) * (t / FALL));
    S.y = S.p === HANG ? TOP : S.p === SNAP ? (S.t < WARN ? TOP - 0.25 * smooth(S.t / 0.2) : drop(TOP, S.t - WARN))
      : S.p === LIFT ? dampToward(S.y, LOW + (HELD - LOW) * smooth(S.w), dt, 6) : S.p === UP ? dampToward(S.y, HELD, dt, 6)
      : S.p === LOOSE ? (S.t < TREMBLE ? HELD : drop(HELD, S.t - TREMBLE)) : LOW;
    if (g && S.p !== BROKEN){
      const shake = S.p === SNAP && S.t < WARN ? 0.05 : S.p === LOOSE && S.t < TREMBLE ? 0.06 : S.p === LIFT ? 0.02 + 0.03 * S.sag : 0.012;
      S.tilt = S.p === SNAP && S.t < WARN ? -0.05 : S.p === LIFT || S.p === UP ? 0.05 * Math.sin(TW.t * 0.9) * smooth(S.w) : dampToward(S.tilt, 0, dt, 12);
      g.position.set(S.x, S.y + (Math.random() - 0.5) * shake, S.z); g.rotation.z = S.tilt;
    }
    if (S.p === SNAP && S.t >= WARN + FALL && !S.hit){ S.hit = true; land(S); if (under(playerPos(), S) && playerPos().y < 2){ hurtMe(26, S.x, S.z); shoveMe(9, S.x, S.z, 4, [0, playerPos().z < S.z ? -1 : 1]); } }
    if (S.p === LOOSE && S.t >= TREMBLE + FALL && !S.hit2){ S.hit2 = true; land(S, true); if (under(playerPos(), S) && playerPos().y < 2.4){ hurtMe(30, S.x, S.z); shoveMe(9, S.x, S.z, 4, [0, 1]); } }
    solid(S, S.p === LIFT && S.w < 0.7);
    // the telegraph under it, both times it falls
    S.lane.visible = (S.p === SNAP && S.t < WARN + FALL) || (S.p === LOOSE && S.t < TREMBLE + FALL);
    if (S.lane.visible) S.lane.material.opacity = 0.25 + 0.35 * clamp(S.t / (S.p === SNAP ? WARN : TREMBLE), 0, 1);
    // the children: hands up, and what comes off them
    S.reach = dampToward(S.reach || 0, (S.p === LIFT || S.p === UP || (S.p === LOOSE && S.t < TREMBLE)) && !TW.fade ? 1 : S.p === LOOSE ? 0.2 : 0, dt, 5);
    if (kids) for (const k of kids) k.userData.reach = S.reach;
    if (vp && (S.p === LIFT || S.p === UP) && Math.random() < dt * 18){
      const a = V3(vp.x + rand(-0.8, 0.8), 1.6, vp.z + rand(-0.6, 0.6)); motes(a, 0xffe2a0, 1, 0.5);
      motes(V3(S.x + rand(-S.long / 2, S.long / 2), S.y - 0.6, S.z + rand(-0.5, 0.5)), 0xffe2a0, 1, 0.6);
    }
    if (S.p === LIFT || S.p === UP){
      going('lifted', V3(S.x, S.y, S.z), S.w);
      if ((S.hum -= dt) <= 0){ S.hum = rand(1.6, 3.2); event('buckle', V3(S.x + rand(-3, 3), S.y, S.z), { k: 0.3 }); }   // (it doesn't care to be held)
    }
    TW.k = TW.fade && S.p === BROKEN ? Math.max(0, TW.k - dt * 0.5) : Math.min(1, TW.k + dt * 0.5);
    // in two: the halves lie there a moment and are gone
    if (S.halves) S.halves.forEach((h, i) => { h.rotation.z = dampToward(h.rotation.z, (i ? 1 : -1) * 0.1, dt, 6); h.position.y = LOW - Math.max(0, S.t - 2.4) * 1.1; if (S.t > 4.2) h.visible = false; });
  },
  turn(tw, S){
    if (S.p === SNAP){ for (const c of S.cables) c.visible = false; event('snap', V3(S.x, TOP, S.z), { k: 1.3 }); event('buckle', V3(S.x, TOP, S.z), { k: 0.8 }); burst(V3(S.x, TOP + 0.8, S.z), 0xffc060, 22, 8, 2, 0.7); S.t = 0; }
    else if (S.p === LIFT){ for (const c of S.cables) c.visible = false; }
    else if (S.p === UP) SFX.reward(1);
    else if (S.p === LOOSE) event('buckle', V3(S.x, S.y, S.z));
    else if (S.p === BROKEN && S.m){
      unprop(S.m); S.m = null;
      S.halves = [-1, 1].map(s => { const h = prop(craneMesh(S.long / 2)); h.position.set(S.x + s * S.long / 4, LOW, S.z + s * 0.35); h.rotation.y = s * 0.14; return h; });
      sparks(V3(S.x, 1, S.z), 0xffd080, 30, 12, { life: 0.8, grav: 14 });
    }
  },
  host(tw, S, dt, ctx, vp){
    const go = (p) => { S.p = p; S.t = 0; };
    if (S.p === HANG){ if (vp && Math.hypot(vp.x - S.x, vp.z - S.z) < (tw.near ?? 9.5)) go(SNAP); else if (TW.fade) go(BROKEN); return; }
    if (S.p === SNAP){
      if (S.t < WARN + FALL) return;
      foesIn(S.x, S.z, S.long / 2 + 1, (e) => { if (under(e.group.position, S)) hurtFoe(e, tw.crush ?? 60, S.x, S.z, 12); });
      if (S.t > WARN + FALL + 0.5){ go(LIFT); showBanner(words(tw.name, 'THE WAY IS SHUT'), line(tw), 5, { twist: 1, kicker: words(tw.kicker, 'THE CHILDREN PUT THEIR HANDS UP') }); }
      return;
    }
    if (S.p === LIFT){
      // three children's worth of lifting, less while anybody is at them; and whatever a hero adds
      const pinned = ctx.s && ctx.s.pinned > 0, id = 'lift', z0 = S.z - 2.1, by = heroes().some(h => Math.hypot(h.pos.x - S.x, h.pos.z - z0) < 3.4), time = tw.time ?? 22;
      offerWork({ id, x: S.x, z: z0, r: 3.4, y: 0, kind: 'beat', what: 'lift' });
      S.sag = dampToward(S.sag || 0, pinned ? 1 : 0, dt, 4);
      S.w = clamp(S.w + ((pinned ? -(tw.slip ?? 0.6) : 1) * dt + (by ? HAND.idle * dt : 0) + takeWork(id) * 1.4) / time, 0, 1);
      const W = tw.waves || [];
      while (S.sent < W.length && S.w >= W[S.sent].w){ const w = W[S.sent++]; ctx.send(w.group, w.from); if (S.sent === 1) showBanner('', words(tw.come, 'THEY HAVE SEEN IT MOVE'), 1.6); }
      if (S.w >= 1){ go(UP); S.through = 0; showBanner(words(tw.upName, 'THEY HAVE IT'), words(tw.up, 'Go under. They will hold it until you are through.'), 3); }
      return;
    }
    if (S.p === UP){
      const past = (vp && vp.z > S.z + 2) || TW.fade;
      if (!past) return;
      S.through += dt;
      // everybody out from under it first; then, if somebody is following, they wait for them
      const clear = !heroes().some(h => under(h.pos, S, 1.6)), near = heroes().some(h => h.pos.z < S.z);
      let foe = 0; foesIn(S.x, S.z, S.long / 2 + 1, (e, p) => { if (under(p, S, 0.5)) foe++; });
      if ((clear && !near && (foe || S.through > 2.4)) || (clear && S.through > 5) || S.through > 9){
        go(LOOSE);
        // (whoever is under it as it goes looks up at the noise and stands there: walking on, they would be out the other side before it is down)
        foesIn(S.x, S.z, S.long / 2 + 1, (e, p) => { if (under(p, S, 0.5)) e.stunT = Math.max(e.stunT || 0, TREMBLE + FALL + 0.05); });
        floater(V3(S.x, HELD + 1.6, S.z), 'LET IT GO', '#ffe2a0', 'key'); }
      return;
    }
    if (S.p === LOOSE && S.t >= TREMBLE + FALL){
      let n = 0; foesIn(S.x, S.z, S.long / 2 + 1, (e) => { if (under(e.group.position, S, 0.7)){ n++; hurtFoe(e, tw.drop ?? 150, S.x, S.z, 16); } else e.stunT = Math.max(e.stunT || 0, 1); });
      if (n) floater(V3(S.x, 2.6, S.z), n > 1 ? n + ' UNDER IT' : 'UNDER IT', '#ffe2a0', 'key');
      go(BROKEN);
    }
  },
  // the children don't walk into it: they stop, and wait for it to be up
  gate(tw, x, z){
    const S = TW.s;
    if (S.p === HANG || S.p >= UP || Math.hypot(x - S.x, z - S.z) > STOP) return null;
    return { rate: 0, warn: false, status: S.p === LIFT ? 'THEY ARE LIFTING IT · ' + Math.round(S.w * 100) + '%' : 'LOOK OUT ABOVE' };
  },
  status(){ return null; },
  snap(){ const S = TW.s; return [S.p, Math.round(S.w * 100) / 100, Math.round((S.sag || 0) * 10) / 10]; },
  sync(tw, w){ const S = TW.s; if (S.p !== w[0]) S.t = 0; S.p = w[0]; S.w = w[1]; S.sag = w[2]; },
  done(){ const S = TW.s; if (S.p === LIFT || S.p === SNAP) S.p = BROKEN; },
  end(){ const S = TW.s; if (S.sol) solid(S, false); },
};

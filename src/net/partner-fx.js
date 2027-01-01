// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The partner's held and flying powers, drawn here from what their browser says it is doing (sent with every pose):
// the flamethrower's stream, Force lightning to its targets, and the thrown saber. Damage is theirs to do; this is only
// what you see. One-shot powers (push, pull, repulse, slam) arrive as events (net/foefire.js) and are drawn by
// partnerPower. Their Force leaves their palms and their flame their gauntlet, as yours do (fx/palms.js).

import { launchFx, diveFx } from '../fx/leap-fx.js';
import { groundAt } from '../world/collision.js';
import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, player, shared } from '../state.js';
import { V3, rand } from '../utils.js';
import { bladeCoreGeo, bladeGlowGeo, bladeGlowMat, bladeCoreMat } from '../fx/blade-glow.js';
import { heroAim } from '../player/aim.js';
import { puff, inkSprite, sparks } from '../fx/ink.js';
import { FLAME } from '../player/mando/weapons.js';
import { spawnPushWave, spawnGroundShock } from '../fx/vfx.js';
import { palmPoints } from '../fx/palms.js';
import { S } from '../audio/sfx.js';
import { noteLightning } from '../audio/force.js';
import { CFG } from '../data/config.js';
import { roomShove } from '../world/loose.js';
import { LOOSE } from '../data/room-react.js';
import { spearFx, breathing } from '../player/teachings/jedi.js';
import { TEACHING } from '../data/teachings.js';
import { makeWardFx, updateWardFx, wardRaise, WARD_BLUE } from '../fx/ward-fx.js';
import { grandOf, lookLevel } from '../data/force-grand.js';
import { grandBlast, grandPull, grandPush, grandWake, grandWard } from '../fx/force-grand.js';
import { heldBolts } from '../player/jedi/ward.js';
import { dreadFx } from '../player/jedi/sith.js';
import { SITH_RED } from '../data/force-sides.js';
import { offLen } from '../player/model/weapons.js';
import { boltMesh } from '../enemies/bolts.js';
import { movesOut, stepMoves } from './partner-moves.js';

const r2 = (n) => Math.round(n * 100) / 100;
const _tint = new THREE.Color(), _gold = new THREE.Color(0xffd98a), _up = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();

// what this browser is doing with its powers right now, for the pose message (undefined when nothing)
export function fxOut(){
  const o = {};
  if (player.flaming){ const f = heroAim().dir; o.fl = [r2(f.x), r2(f.y || 0), r2(f.z)]; }   // (3D: up or down with the aim)
  if (shared.saberProj && shared.saberProj.mesh.visible){ const p = shared.saberProj.mesh.position; o.ts = [r2(p.x), r2(p.y), r2(p.z)]; }
  if (shared.offProj && shared.offProj.mesh.visible){ const p = shared.offProj.mesh.position; o.to = [r2(p.x), r2(p.y), r2(p.z)]; }   // (Jar'Kai's left saber, thrown on its own)
  if (player.judgeT > 0 && player.judgeTargets && player.judgeTargets.length)
    o.jt = player.judgeTargets.slice(0, 6).map(v => [r2(v.x), r2(v.y), r2(v.z)]);
  if (o.jt && player.judgeKind === 'lightning') o.jd = 1;   // (a Sith's, drawn red)
  // the Force Barrier up: whether it is a Held Breath, and where each bolt it stopped hangs
  if (player.barrierT > 0) o.wd = [breathing() ? 1 : 0, ...heldBolts().map(b => { const p = b.held.at, d = b.dir; return [r2(p.x), r2(p.y), r2(p.z), r2(d.x), r2(d.y), r2(d.z)]; })];
  movesOut(o);   // (what their boots just did: net/partner-moves.js)
  if (o.ts || o.to || o.jt || o.wd) o.lv = lookLevel();   // how grand theirs looks (data/force-grand.js)
  return Object.keys(o).length ? o : undefined;
}

// one player's powers as drawn here: what they last said they were doing (cur), the thrown blade, the lightning lines
export function makePartnerFx(){
  const blade = new THREE.Group(), glow = bladeGlowMat(0x7fd0ff, 0.5);
  blade.add(new THREE.Mesh(bladeCoreGeo(0.045, 0.03, 1.7), bladeCoreMat(glow)),
            new THREE.Mesh(bladeGlowGeo(0.12, 0.09, 1.75, 0), glow));   // (the blade's look: fx/blade-glow.js)
  blade.rotation.z = Math.PI / 2; blade.visible = false;
  scene.add(blade);
  const blade2 = blade.clone(); blade2.visible = false; scene.add(blade2);   // Jar'Kai's left saber, thrown on its own
  const f = { cur: null, curAt: 0, blade, blade2, bolts: [], beat: -1, flameEmit: 0, ward: null, stopped: [] };
  everyFx.push(f); return f;
}
const everyFx = [];
export const partnerLines = () => everyFx.flatMap(f => f.bolts);   // (every partner's lightning: the tests)
// the partner's hands that throw their Force: both when their fists glow (saber holstered: jedi/palm.js), else the free one
const mateHands = (mate) => mate && mate.fistGlow && mate.fistGlow[0].material.opacity > 0.05 ? ['L', 'R'] : ['L'];

/* one of a partner's one-shot powers (net/foefire.js): their puppet (null when not on screen), k, its colour, its radius, how many hands threw it, and lv: the Force Level it is drawn at (data/force-grand.js) */
export function partnerPower(mate, k, color, r, hands, x, z, lv = 1){
  const big = grandOf(lv), feet = V3(x, mate ? mate.group.position.y : 0, z);
  if (mate) mate.leanFlare = 1;   // (the side they lean to flares with it: game/lean-aura.js)
  const seen = mate && mate.group.visible && mate.rig;
  const hs = hands > 1 ? ['L', 'R'] : ['L'];
  // heard where they stand, placed in the world (your own powers play on the Force bus: audio/force.js)
  const at = V3(x, 1.4, z);
  if (k === 'push' || k === 'spear') S.push(at); else if (k === 'pull') S.pull(at); else if (k === 'repulse') S.repulse(at); else if (k === 'slam') S.slam(at); else if (k === 'ward') S.barrier(at); else if (k === 'sendback') S.sendBack(3, at);
  if (k === 'leap'){ S.leap(at); const y = mate ? mate.group.position.y : 0; launchFx(V3(x, groundAt(x, z, y + 0.5), z), V3(x, y, z), color, lv); return; }   // the held Force jump (fx/leap-fx.js)
  if (k === 'dread'){ S.dread(at); dreadFx(feet, r, lv); return; }   // (a Sith's: player/jedi/sith.js)
  if (k === 'dive'){ S.heavy(at); feet.y = groundAt(x, z, feet.y + 0.5); diveFx(feet, color, lv, r); return; }
  if (seen && k === 'spear'){   // (GENERAL KAST's teaching: data/teachings.js)
    const y = mate.group.rotation.y; const dir = V3(Math.sin(y), 0, Math.cos(y)); spearFx(dir, r * 2 * TEACHING.spear.set.lance.range, color, hs, mate, lv);
    grandPush(feet, dir, color, r * 2 * TEACHING.spear.set.lance.range, CFG.abilities.push.angle, lv, true);
    roomShove(V3(x, mate.group.position.y, z), dir, r * 2, Math.cos(CFG.abilities.push.angle), LOOSE.push, false); spawnPushWave(null, dir, color, 0.6, hs, mate, big); return;
  }
  if (k === 'ward' || k === 'sendback'){
    if (!seen) return;
    const y = mate.group.rotation.y, dir = V3(Math.sin(y), 0, Math.cos(y));
    if (k === 'ward'){ wardRaise(mate.group.position, palmPoints(hs, mate), dir, r, big); grandWard(feet, color, r, lv); }
    else { spawnPushWave(null, dir, color, 0.5, hs, mate, big); grandPush(feet, dir, color, 7, 0.5, lv); }
    return;
  }
  if (seen && (k === 'push' || k === 'pull')){
    const y = mate.group.rotation.y, dir = V3(Math.sin(y), 0, Math.cos(y));
    const f0 = V3(x, mate.group.position.y, z); roomShove(f0, dir, r * 2, Math.cos(CFG.abilities[k].angle), k === 'push' ? LOOSE.push : -LOOSE.pull, false);
    (k === 'push' ? grandPush : grandPull)(feet, dir, color, r * 2, CFG.abilities[k].angle, lv);
    if (k === 'push'){ spawnPushWave(null, dir, color, 0.6, hs, mate, big); return; }
    for (const at of palmPoints(hs, mate)){   // the pull: streaks drawn in out of the front into the reaching palm
      sparks(V3(at.x + dir.x * 5, at.y, at.z + dir.z * 5), color, 5, 22, { dir: dir.clone().negate(), cone: 0.15, life: 0.22, grav: 0, stretch: 4, size: 0.4 });
      inkSprite({ pos: at, shape: 'star', points: 6, sharp: 0.3, color, size: [0.12, 0.42], life: 0.12, delay: 0.2, steps: 2, coreW: 0.45 });
    }
    return;
  }
  if (k === 'repulse') roomShove(V3(x, mate ? mate.group.position.y : 0, z), null, r, -1, LOOSE.push, false);
  if (k === 'repulse' || k === 'slamhit'){ if (k !== 'repulse') feet.y = groundAt(x, z, feet.y + 0.5); grandBlast(feet, color, r, lv); }   // (landed there, whatever their puppet is still doing)
  spawnGroundShock(V3(x, 0.1, z), color, r, 0.45, 0.7);
  if (seen && k === 'repulse') for (const at of palmPoints(hs, mate)) inkSprite({ pos: at, shape: 'star', points: 8, sharp: 0.18, color, size: [0.2, 0.9], life: 0.14, steps: 2, coreW: 0.4 });
}

const SEG = 9;
function makeLine(){
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SEG + 1) * 3), 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x7dffa0, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false }));
  l.frustumCulled = false; l.visible = false; l.renderOrder = 2;   // (lightning: a jagged green line from the hand to each target, re-rolled on a stepped beat)
  scene.add(l);
  return l;
}

// every frame, with the partner's puppet group (where they stand and which way they face) and how fast they go
export function updatePartnerFx(st, dt, g, shown, mate, vel){
  const { blade, bolts } = st;
  const live = shown && st.cur && performance.now() - st.curAt < 300 ? st.cur : null;
  stepMoves(st, dt, live, g, mate, vel);
  const yaw = g.rotation.y, fx = Math.sin(yaw), fz = Math.cos(yaw);
  // the flamethrower
  if (live && live.fl){
    const f = V3(live.fl[0], live.fl[1], live.fl[2]);
    const nz = (mate && mate.rig ? palmPoints(['gauntlet'], mate)[0] : V3(g.position.x + f.x * 0.9, g.position.y + 1.4 + f.y * 0.9, g.position.z + f.z * 0.9)).addScaledVector(f, 0.12);
    st.flameEmit += dt * 64;
    for (; st.flameEmit >= 1; st.flameEmit--){
      const spread = rand(-0.3, 0.3), dx = f.x * Math.cos(spread) - f.z * Math.sin(spread), dz = f.x * Math.sin(spread) + f.z * Math.cos(spread);
      const spd = 8 * rand(2.2, 2.9), life = rand(0.32, 0.44), fy = f.y * spd;
      puff(V3(nz.x, nz.y + rand(-0.05, 0.05), nz.z), FLAME[0][1], rand(0.9, 1.3) + 1, life,
           V3(dx * spd, fy + rand(0.6, 2.2), dz * spd), { ramp: FLAME, drag: 2.2, grav: -3, grow0: 0.08, shade: 0.3, inkW: 0.12 });
    }
    if (Math.random() < 0.5) sparks(nz, 0xffd06a, 1, 18, { dir: f, cone: 0.3, life: 0.3, grav: -2, size: 0.4 });
  } else st.flameEmit = 0;
  // the thrown saber
  if (mate && mate.group) for (const b of [blade, st.blade2]) if (b) b.userData.wood = mate.group.userData.wood || false;   // (as wooden as the one in their hand)
  if (live && (live.ts || live.to) && mate && mate.blade) blade.children[1].material.color.copy(mate.blade.glow.material.color);   // (their own crystal's; the left one shares it)
  if (live && live.ts){
    blade.visible = true;
    _d.set(live.ts[0], live.ts[1], live.ts[2]).sub(blade.position).setY(0); const far = _d.length();
    blade.position.set(live.ts[0], live.ts[1], live.ts[2]);
    if (far > 0.01 && far < 4) grandWake(st, dt, blade.position, _d.divideScalar(far), blade.children[1].material.color.getHex(), live.lv);
    blade.rotation.y += dt * 22;
    if (Math.random() < dt * 30) inkSprite({ pos: blade.position, normal: V3(0, 1, 0), shape: 'ring', inner: 0.12, color: 0x7fd0ff, size: [1.8, 1.8],
                                           life: 0.09, steps: 2, op: 0.55, coreW: 0.2, inkW: 0.1 });
  } else blade.visible = false;
  const b2 = st.blade2;
  if (b2 && live && live.to){
    b2.visible = true; b2.scale.set(1, offLen(mate), 1);
    b2.position.set(live.to[0], live.to[1], live.to[2]);
    b2.rotation.y += dt * 22;
  } else if (b2) b2.visible = false;
  // the Force Barrier: the grit in the air, and the bolts it has stopped
  const wd = live && live.wd, stopped = st.stopped || (st.stopped = []);
  if (wd && !st.ward) st.ward = makeWardFx();
  if (st.ward && wd){ st.ward.wide = wd[0] ? 2.1 : 1; st.ward.grand = grandOf(live.lv); }
  if (st.ward) updateWardFx(st.ward, dt, !!wd, g.position, wd && mate && mate.rig ? palmPoints(mateHands(mate), mate) : [], V3(fx, 0, fz), wd && wd[0] ? 0xffd98a : WARD_BLUE);
  while (wd && stopped.length < wd.length - 1 && stopped.length < 16) scene.add(stopped[stopped.push(boltMesh(0xff3322)) - 1]);
  stopped.forEach((m, i) => {
    const h = wd && wd[i + 1]; m.visible = !!h; if (!h) return;
    const n = G.gt * 70 + i * 3; m.position.set(h[0] + Math.sin(n) * 0.022, h[1] + Math.sin(n * 1.2) * 0.022, h[2] + Math.sin(n * 1.1) * 0.022);
    m.quaternion.setFromUnitVectors(_up, _d.set(h[3], h[4], h[5]).normalize()); m.scale.set(1.2, 0.98, 1.2);
  });
  // the Force lightning
  const tg = live && live.jt ? live.jt : [];
  if (tg.length) noteLightning(g.position);   // its held crackle, heard from where they stand (audio/force.js)
  while (bolts.length < tg.length) bolts.push(makeLine());
  const nb = Math.floor(G.gt / 0.055), roll = nb !== st.beat; st.beat = nb;
  bolts.forEach((l, i) => {
    const t = tg[i];
    if (!t){ l.visible = false; return; }
    l.visible = true; l.material.color.setHex(live.jd ? SITH_RED : 0x7dffa0);
    if (!roll && l.userData.t === t.join()) return;
    l.userData.t = t.join();
    // from their palm (the bolts take turns between both palms when the saber is holstered)
    const hs = mateHands(mate), hp = mate && mate.rig ? palmPoints([hs[i % hs.length]], mate)[0] : V3(g.position.x + fx * 0.5, g.position.y + 1.3, g.position.z + fz * 0.5);
    const p = l.geometry.attributes.position, hx = hp.x, hy = hp.y, hz = hp.z;
    for (let s = 0; s <= SEG; s++){
      const k = s / SEG, j = s === 0 || s === SEG ? 0 : 1;
      p.setXYZ(s, hx + (t[0] - hx) * k + rand(-0.42, 0.42) * j, hy + (t[1] - hy) * k + rand(-0.36, 0.36) * j, hz + (t[2] - hz) * k + rand(-0.42, 0.42) * j);
    }
    p.needsUpdate = true;
  });
}

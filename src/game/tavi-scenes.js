// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DAYS TAVI REMEMBERS (data/tavi-scenes.js has the words, the lenses and who stands where): being taken on, the braid, the
// blade, the knighting, and the two either side of Thane (data/tavi-home.js), each a scene in your hands (game/in-hand.js) on the mat of the training wing, with the Tavi from the
// post in it (allies/apprentice.js lends the figure). A day that has come waits at Tavi's post until you go (ui/hub-ui.js).
// Alone only, as Tavi is: in a party the days wait.

import * as THREE from 'three';
import { G, player } from '../state.js';
import { scene } from '../engine/renderer.js';
import { sceneBook, playInHand } from './in-hand.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { lendFigure, returnFigure, dayDone, padawanBlade, taviStage, homeSaid } from '../allies/apprentice.js';
import { attachHeroAlly, stepHeroAlly, heroCut, heroDeflect } from '../allies/hero-ally.js';
import { practiceHilt } from '../world/keepsake-props.js';
import { groundAt } from '../world/collision.js';
import { inkify } from '../world/ink.js';
import { playerPos } from '../player/helpers.js';
import { wakeBlade, bladeUnlit, toggleBlade } from '../player/holster.js';
import { SWING_PATTERNS } from '../data/stances.js';
import { burst } from '../fx/particles.js';
import { sparks } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { net, connected } from '../net/session.js';
import { TAVI_DAYS, TAVI_AT } from '../data/tavi-scenes.js';

import { APPRENTICES } from '../data/apprentices.js';
import { sing, setProp } from './tavi-home.js';

const ID = 'tavi', _p = new THREE.Vector3(), _q = new THREE.Vector3();
export const playDay = (id) => !connected() && net.status !== 'connected' && G.hub && G.hubWing === 'training' && playInHand(ID, id);

function braidProp(){   // three strands and a tie at the end, about a hand long
  const g = new THREE.Group(), hair = new THREE.MeshStandardMaterial({ color: 0x1c1410, roughness: 0.9 }), tie = new THREE.MeshStandardMaterial({ color: 0x3a5a8a, roughness: 0.8 });
  for (let i = 0; i < 9; i++){ const m = new THREE.Mesh(new THREE.SphereGeometry(0.021 - i * 0.001, 8, 6), hair); m.scale.set(1, 1.35, 0.8); m.position.set(i % 2 ? 0.009 : -0.009, -i * 0.034, 0); g.add(m); }
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.035, 8), tie); t.position.y = -0.31; g.add(t); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}

// a day with no look of its own is had in today's, and the lenses on Tavi's face go up with them (they were set for the braid's: stage 1)
function dayOf(id){
  const D = TAVI_DAYS[id]; if (!D || D.from != null) return D;
  const n = taviStage(), up = (APPRENTICES.jedi.stages[n].look.scale - APPRENTICES.jedi.stages[1].look.scale) * 2.0, lift = ([x, y, z]) => [x, y + up, z];
  return { ...D, from: n, to: n, shots: Object.fromEntries(Object.entries(D.shots).map(([k, s]) => [k, s.up ? { ...s, from: lift(s.from), to: lift(s.to) } : s])) };
}
sceneBook(ID, (id, S) => {
  const D = dayOf(id); let F = D && lendFigure(D.from, D.to); if (!F) return null;
  const A = { ...TAVI_AT, y: groundAt(TAVI_AT.x, TAVI_AT.z, 2) }, props = [];
  let a = null, st = 'meet', yaw = 0, hitAt = -1, hits = 0, vael = null, held = null, hum = 0, shook = 0;
  const at = (x, y, z, out) => S.at(x, y, z, out || new THREE.Vector3());
  // the figure on the mat (again, once they look different)
  const dress = (stage) => {
    F = lendFigure(stage, D.to); const g = F.group; at(0, 0, 0, _p); g.position.copy(_p); g.rotation.y = A.yaw + yaw; a = { group: g, mv: new THREE.Vector3(), t: F.t };
    attachHeroAlly(a, F.S, () => {}); F.S.state.easy = true;
  };
  const show = (hilt, lit) => { const P = F.S.state; if (P.saberHand) P.saberHand.visible = hilt; if (P.blade){ P.blade.blade.visible = P.blade.glow.visible = lit; } };
  const tint = (c) => { const P = F.S.state; if (P.blade) P.blade.glow.material.color.setHex(c); };
  const add = (g) => { scene.add(g); props.push(g); return g; };
  const head = (out) => { const R = F.S.state.rig; return R && R.head ? R.head.getWorldPosition(out) : at(0, 1.7, 0, out); };
  const mine = (step, dir) => { const dur = 0.44; player.touch = null; player.deflectAnim = null; player.atkT = dur; player.swing = { t: 0, at: G.gt, applied: true, step, dur, pat: SWING_PATTERNS[dir], dir, h: null, back: false }; SFX.swing('fast'); };
  let lit = false, hilt = false;
  return {
    D, A, armed: !!D.armed,
    begin(){
      dress(D.from); hilt = id === 'blade'; lit = false; show(hilt, lit);
      if (D.armed && !bladeUnlit()) toggleBlade();
      if (D.vael){ at(D.vael[0], 0, D.vael[1], _p); vael = makeFigure('MASTER VAEL', _p.x, _p.z, 0.9, { scene: true }); }
    },
    act(what, late){
      if (what === 'offer'){ st = 'offer'; held = add(practiceHilt()); }
      if (what === 'give'){ st = 'give'; if (late < 0.6) SFX.uiHover(); }
      if (what === 'light'){ st = 'lit'; for (const g of props) scene.remove(g); hilt = lit = true; tint(id === 'take' ? 0xffe6a0 : padawanBlade()); F.S.state.easy = false; if (late < 0.6){ sfx(180, 0.35, 'sawtooth', 0.05, 520); head(_p); burst(_p.clone().setY(_p.y - 0.2), id === 'take' ? 0xffe6a0 : padawanBlade(), 10, 3, 2, 0.5); } }
      if (what === 'hum'){ st = 'hum'; if (late < 0.6) hum = sing('first', 'tavi', head(_p)); }
      if (what === 'set'){ st = 'set'; held = add(setProp(true)); }
      if (what === 'play' && late < 0.6){ hum = 0; sing('first', 'set', at(0, 1.4, 0.4)); sing('rest', 'set', at(0, 1.4, 0.4), 3.1); }
      if (what === 'hand'){ st = 'hand'; for (const g of props) g.visible = false; }
      if (what === 'shake'){ st = 'shake'; shook = 0; if (late < 0.6) SFX.uiHover(); }
      if (what === 'bench'){ st = 'bench'; held = add(setProp()); }
      if (what === 'on'){ st = 'on'; held.userData.lit(true); if (late < 0.6) sfx(520, 0.12, 'triangle', 0.05, 780); }
      if (what === 'back' && late < 0.6) sing('rest', 'set', at(-0.9, 1.2, 0.6));
      if (what === 'way') S.branch(homeSaid());
      if (what === 'turn'){ st = 'turn'; yaw = Math.PI; S.stand(0, null, 0.62, Math.PI); }
      if (what === 'tied'){ st = 'tied'; dress(D.to); show(false, false); if (late < 0.6) sfx(700, 0.09, 'triangle', 0.04, 1100); }
      if (what === 'guard'){ st = 'guard'; wakeBlade(); }
      if (what === 'cross' || what === 'again'){ st = 'cross'; if (late < 0.5) swing(); }
      if (what === 'kneel') st = 'kneel';
      if (what === 'reach'){ st = 'reach'; S.stand(0, null, 0.95, Math.PI); }
      if (what === 'cut'){ st = 'cut'; dress(D.to); show(false, false); F.S.state.kneel = {}; F.S.state._kneel = 1; held = add(braidProp()); if (late < 0.6){ SFX.whoosh(playerPos()); head(_p); burst(_p, 0xfff0b0, 12, 4, 2, 0.6); } }
      if (what === 'rise'){ st = 'rise'; F.S.state.kneel = null; }
    },
    step(dt){
      const P = F.S.state, g = F.group, me = playerPos(); show(hilt, lit);
      const want = A.yaw + yaw, off = Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)); g.rotation.y += off * Math.min(1, dt * 5);
      const eye = head(new THREE.Vector3()), yours = _q.set(me.x, me.y + 2.15, me.z).clone();
      P.easy = !(lit && id !== 'take') || S.shot === 'her' || S.shot === 'you';   // (blade down while somebody talks: held up, it crosses their face)
      g.userData.talk = S.speaker === 'TAVI' || (hum -= dt) > 0; g.position.y = groundAt(g.position.x, g.position.z, g.position.y + 1);
      if (st === 'kneel' || st === 'reach' || st === 'cut') P.kneel = P.kneel || {};
      const palm = st === 'hand' || st === 'shake' ? at(0.03, 1.34 + (st === 'shake' ? Math.sin((shook += dt) * 9) * 0.03 * Math.max(0, 1 - shook) : 0), 0.72) : null;
      P.touch = palm ? { at: palm, look: yours, elbow: 0.3, lean: 0.05 } : st === 'set' ? { at: at(-0.15, 1.4, 0.36), left: at(0.15, 1.4, 0.36), look: S.shot === 'set' ? at(0, 1.35, 0.5) : yours, elbow: 0.35, lean: 0 }
        : st === 'on' && S.shot === 'set' ? { look: at(-0.9, 1.0, 0.6) } : st === 'give' || st === 'offer' && S.fill >= 1 ? { at: at(0.08, 1.32, 0.62), look: at(0, 1.35, 0.8), elbow: 0.3, lean: 0.05 } : yaw || st === 'lit' || st === 'cross' || st === 'guard' || P.kneel ? null : { look: yours };
      stepHeroAlly(a, dt, { e: null, face: g.rotation.y, still: true });
      // your own hands, and your eyes on them
      if (st === 'set' || st === 'hand' || st === 'shake'){ held.position.copy(at(0, 1.3, 0.38)); held.rotation.y = A.yaw; player.touch = palm && (st === 'shake' || S.fill >= 1 || S.shot === 'hands') ? { at: palm, look: eye, elbow: 0.35, lean: 0.12 } : { look: eye }; }
      else if (st === 'bench' || st === 'on' || st === 'hum' && held){ held.position.copy(at(-0.9, 0, 0.6)); held.rotation.y = A.yaw - 0.55; player.touch = S.shot === 'set' && st === 'bench' && S.fill >= 1 ? { at: at(-0.7, 1.2, 0.75), look: at(-0.9, 1.1, 0.6) } : { look: S.shot === 'set' ? at(-0.9, 1.0, 0.6) : eye }; }
      else if (st === 'offer' || st === 'give'){ player.touch = { at: at(0.02, 1.36, 0.85), look: eye, elbow: 0.35, lean: 0.12 }; held.position.copy(at(0.03, 1.4, st === 'give' ? 0.6 : 0.74)); held.rotation.set(0, 0, Math.PI / 2); }
      else if (st === 'turn' || st === 'tied'){ const f = st === 'turn' ? S.fill : 1, w = Math.sin(S.t * 7) * 0.025; player.touch = st === 'turn' ? { at: _p.copy(eye).add(new THREE.Vector3(0.13, 0.02 - f * 0.16 + w, 0.12)).clone(), left: eye.clone().add(new THREE.Vector3(0.03, -0.02 - f * 0.16 - w, 0.14)), look: eye, elbow: 0.5, lean: 0.1 } : { look: eye }; }
      else if (st === 'reach'){ const k = S.fill; player.touch = { at: eye.clone().add(new THREE.Vector3(0.2 - k * 0.06, -0.12, 0.14)), left: eye.clone().add(new THREE.Vector3(-0.02, 0.14, 0.1)), look: eye, elbow: 0.45, lean: 0.16 }; }
      else if (st === 'cut' || st === 'rise'){ const p = at(0.24, st === 'cut' ? 1.78 : 1.9, 0.5); player.touch = { at: p, look: eye, elbow: 0.4 }; held.position.set(p.x, p.y + 0.02, p.z); held.rotation.z = Math.sin(S.t * 2.6) * 0.08; }
      else player.touch = st === 'cross' || st === 'guard' ? null : { look: eye };
      if (hitAt > 0 && (hitAt -= dt) <= 0){ const c = at(0, 1.62, 0.85); SFX.saberHit(c, 0.8); sparks(c, 0xd8ecff, 12, 7, { life: 0.32, size: 0.32 }); G.shake = Math.max(G.shake, 0.14); heroDeflect(a, me); if (++hits < 3 && hits > 1) swing(); }
      if (vael){ vael.talk = S.speaker === 'MASTER VAEL'; vael.look = { x: A.x, z: A.z }; stepFigure(vael, dt); }
    },
    end(played){
      player.touch = null; g0(); for (const g of props){ scene.remove(g); g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); } if (vael) dropFigure(vael); if (a) a.hb = null;
      returnFigure(); if (played) dayDone(id);
    },
  };
  function g0(){ if (F) F.group.userData.talk = false; }
  function swing(){ const d = hits % 2 ? 'left' : 'right'; mine(hits % 2, d); heroCut(a, hits % 2, d); hitAt = 0.19; }
});

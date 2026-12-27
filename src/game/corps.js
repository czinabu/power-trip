// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHO DO YOU WANT TO BE (data/corps.js has the words, the places, the lenses and the numbers): the end of THE HUNT in the ARC trooper's
// story, once the Captain is on his feet. ARC trooper or clone commando: the signature pair of powers (data/trooper-progression.js
// t_sig), taken by walking up to it instead of off a card.
//
//   CORPS_KIND   the objective, after `loose`: the talk, with you free to walk about in it, and then whichever of the two places you go to
//   'corps'      what happens there, a scene in your hands (game/in-hand.js). The armour goes on in it, and the powers with it
//   corpsSide    which of them this trooper is, however they came by it. The story's words turn on it: { by: 'corps', arc, commando }
//
// It is his own to answer: in a party everybody watches the host's trooper take one, nobody votes on another man's armour, and a
// guest's own trooper has the pair on a card at the chapter's close as ever (ui/store-ui.js offerFreeForks). So has the host's, if the
// scene had nowhere to be played. Every screen draws the people for itself; how far the talk has got is told ('corps').

import * as THREE from 'three';
import { G, player, isGunner } from '../state.js';
import { scene } from '../engine/renderer.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { groundAt, solidAt } from '../world/collision.js';
import { burst } from '../fx/particles.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { MUSIC } from '../audio/music.js';
import { kitCrate, loneHelmet } from '../world/find-props.js';
import { mate } from '../allies/company.js';
import { handWalk, carrying } from '../allies/squad.js';
import { switchWeapon } from '../player/mando/weapons.js';
import { TROOPER_STORE } from '../data/trooper-progression.js';
import { CORPS as D } from '../data/corps.js';
import { storyHero } from '../data/campaign.js';
import { makeBeacon, pulseMarker, removeMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall } from './handwork.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { comms, commsBusy, commsSpeaker, dropComms } from './story.js';
import { roomFor } from './clearing.js';
import { reachFor, shoulderOf } from './shoulder.js';
import { stepFigure } from './cast.js';
import { castBody, stepBody, dropBody, unarm, squadAt, letGo } from './bodies.js';
import { captainLeft } from './no-answer.js';
import { answer, choose } from './choices.js';
import { noteFork } from './profile.js';
import { wardrobeHooks } from './wardrobe.js';
import { syncMandoChips } from './flow.js';
import { storeAbilityCard } from '../ui/ability-card.js';
import { tell, onTold } from './story-wire.js';

let API = { kick: () => '' };
export function bindCorps(api){ API = { ...API, ...api }; }
const ID = 'corps', TAG = 'corps', FRESH = () => ({ st: 'off', t: 0, k: 0, done: 0, gap: 0, open: false, way: null, A: null, X: null, tried: false, marks: null, tellT: 0 });
let N = FRESH();
export const corpsState = () => N;
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), at = ([x, z], out = _p) => { inFrame(N.A, x, 0, z, out); out.y = groundAt(out.x, out.z, N.A.y + 1); return out; };
const node = (way) => TROOPER_STORE.find(n => n.id === D.ways[way].node);

/* ---------- which of them he is ---------- */
export const corpsSide = () => G.hero !== 'trooper' ? null : Object.keys(D.ways).find(w => node(w).owned()) || null;
// the run's own answer, for the words that turn on it: whoever took theirs off the card, or before the story asked, has answered too
function settle(){ if (G.chapter >= 0 && storyHero() === 'trooper' ){ const w = corpsSide(); if (w && answer('corps') !== w) choose('corps', w); } }
export const wearSide = (way) => { if (wardrobeHooks.wear) wardrobeHooks.wear('trooper', D.ways[way].wear); };
function take(way){
  const n = node(way), was = player.weapon; if (corpsSide()) return settle();
  carrying(() => n.buy()); noteFork(n.fork, n.id); if (player.weapon !== was) switchWeapon(was);   // (the clone and the launcher that come with it wait for the next fight)
  if (isGunner()) syncMandoChips();
  wearSide(way);
  settle(); storeAbilityCard(n);   // (what it does, once the scene is over)
}

/* ---------- the place ---------- */
const STAGE = { shots: Object.fromEntries(Object.entries(D.scenes).flatMap(([w, s]) => Object.entries(s.shots).map(([k, v]) => [w + k, v]))), you: D.scenes.arc.you, party: [D.scenes.commando.you, ...D.men.map(m => [m.at[0], null, m.at[1]]), [D.crate[0], null, D.crate[1]], [D.captain[0], null, D.captain[1]]] };
function set(o){
  N.tried = true; const [x, z] = o.at, f = roomFor(STAGE, { x, y: groundAt(x, z, 6), z }, D.turn, { r: D.room, from: [0.6, 1.4, 0] }); if (!f) return;
  N.A = { x: f[0], y: f[1], z: f[2], yaw: f[3] };
  const X = N.X = { men: [], crate: null, helm: null, in: null, lid: 0, lidTo: 0, strap: 0, strapTo: 0, capt: null, look: null }, L = captainLeft(), own = corpsSide();
  const c = L || at(D.captain); X.capt = castBody('THE CAPTAIN', c.x, c.z, L ? L.yaw : N.A.yaw); if (X.capt){ unarm(X.capt); at(D.captain); go(X.capt, _p.x, _p.z, 1.5); }
  if (own) return;
  X.crate = kitCrate(); if (X.crate){ const g = X.crate.g; g.position.copy(at(D.crate)); g.rotation.y = N.A.yaw + D.crate[2]; scene.add(g);
    const h = loneHelmet('trooper', 'arc', { plate: 0xe8e8e3, mark: 0xb99a3c, visor: 0x07090c }); if (h){ h.scale.setScalar(1 / g.scale.x); h.rotation.set(-0.5, 0.25, 0); X.crate.load.add(h); X.crate.load.visible = false; } }
  const from = wayIn(), dir = from && _q.set(from.x - N.A.x, 0, from.z - N.A.z).normalize().clone();
  D.men.forEach((m, i) => { const s = from ? { x: from.x + dir.x * D.from.apart * i, z: from.z + dir.z * D.from.apart * i } : at(m.at), F = castBody(m.who, s.x, s.z, from ? Math.atan2(-dir.x, -dir.z) : N.A.yaw); if (F) X.men.push({ F, m, who: m.who, st: from ? 'far' : 'in' }); });
}
// off the ridge: the nearest straight way in that nothing stands in, from whichever side has one (their own side first)
function wayIn(){
  const [tx, tz] = [3.3, D.men[0].at[1]];
  for (const far of D.from.far) for (const a of [75, 100, 50, 125, 25, 150, 180, -60, 0]){
    const r = a * Math.PI / 180, sx = Math.sin(r), sz = Math.cos(r); let ok = true;
    for (let d = 1; d <= far + 3.6 && ok; d += 0.7){ inFrame(N.A, tx + sx * d, 0, tz + sz * d, _p); ok = !solidAt(_p.x, N.A.y + 1, _p.z) && Math.abs(groundAt(_p.x, _p.z, N.A.y + 2) - N.A.y) < 1.2; }
    if (ok) return inFrame(N.A, tx + sx * far, 0, tz + sz * far).clone();
  }
  return null;
}
function go(F, x, z, pace){ const p = F.g.position, d = Math.hypot(x - p.x, z - p.z); if (d > 0.15) F.walk = { x0: p.x, z0: p.z, x1: x, z1: z, k: 0, t: d / pace }; }
function drop(){
  const X = N.X; if (!X) return; N.X = null; dropBody(X.capt); for (const m of X.men) dropBody(m.F); if (X.crate) scene.remove(X.crate.g); if (X.helm) scene.remove(X.helm);
  const v = mate('SGT. VANT'); if (v && v.hand === X.vant) v.hand = null;
}
// what comes with a line. late: it was said before this screen was here
function act(what, late){
  const X = N.X; if (!X) return;
  if (what === 'crate') return void (X.lidTo = 0);
  if (what === 'come') for (const m of X.men){ const p = at(m.m.at); if (m.st !== 'far') continue; m.st = 'in'; if (late) m.F.g.position.copy(p); else go(m.F, p.x, p.z, D.from.pace); }
  if (what === 'line'){ const h = X.helm || loneHelmet('trooper', 'commando', D.helmet.paint); if (h && !X.helm){ X.helm = h; h.position.copy(at(D.helmet.at)); h.rotation.set(-0.06, N.A.yaw + D.helmet.at[2], 0.03); scene.add(h); if (!late) SFX.knock(h.position, 'armor', 0.35); } }
}
const arrived = () => !N.X || N.X.men.every(m => m.st === 'in' && !m.F.walk);
// Vant, up the canyon with a crate, and then stood by it
function vant(){
  const X = N.X, v = mate('SGT. VANT'); if (!v || v.net || X.vant || v.state === 'down') return;
  X.vant = v.hand = (a, h) => { const p = at(D.vant).clone(), d = Math.hypot(p.x - a.group.position.x, p.z - a.group.position.z); if (d > 0.3){ handWalk(a, p.x, p.z, 3.4, h); return { still: false }; } return { face: N.A.yaw + D.vant[2], still: true, talk: commsSpeaker() === 'SGT. VANT' }; };
}

/* ---------- the objective (host) ---------- */
export const CORPS_KIND = {
  cue: 'calm',
  music: () => ({ urgency: 0, danger: false, focus: true }),
  begin(o){
    if (!N.tried) set(o); N.t = 0; const own = corpsSide(); settle();
    if (own || !N.X || !N.X.capt || storyHero() !== 'trooper'){ if (own && N.X) comms(D.had[own], { brisk: true, tag: TAG }); N.st = own && N.X ? 'word' : 'over'; return; }
    N.st = 'talk'; vant();
  },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true;
    if (N.st === 'word') return N.t > 1 && !commsBusy();
    if (N.st === 'scene'){ if (!inHand() && N.t > 0.5){ N.st = 'over'; } return false; }
    talk(dt);
    const me = playerPos(), near = Object.keys(D.ways).find(w => { const q = D.ways[w]; at(q.at); return Math.hypot(me.x - _p.x, me.z - _p.z) < q.near; });
    setObjectiveHud({ kicker: API.kick(), title: D.hud.title, as: D.hud.title, status: !N.open ? D.hud.wait : near ? D.ways[near].hud : D.hud.open, frac: null });
    if (N.open){
      for (const [w, q] of Object.entries(D.ways)){ at(q.at); offerWork({ id: ID + w, x: _p.x, z: _p.z, r: q.r, kind: 'call', what: q.what, own: true }); if (takeCall(ID + w)) return pick(w), false; }
    }
    return false;
  },
};
function talk(dt){
  const b = D.talk[N.k]; if (!b) return;
  if (b.act === 'line' && !arrived()) return;
  if (commsBusy()){ N.gap = 0; return; }
  if ((N.gap += dt) < (b.gap ?? 0.15)) return;
  N.gap = 0; N.k++; if (b.open) N.open = true; comms([b], { brisk: true, tag: TAG }); share();
}
function pick(w){
  dropComms(TAG); N.way = w; N.st = 'scene'; N.t = 0; N.k = D.talk.length; share(); setObjectiveHud(null); sfx(520, 0.09, 'triangle', 0.05, 780);
  if (!playInHand(ID, { w, a: [N.A.x, N.A.y, N.A.z, N.A.yaw] })){ take(w); comms(D.after[w], { brisk: true, tag: TAG }); N.st = 'over'; }
}
const share = () => tell('corps', { k: N.k, o: N.open ? 1 : 0, w: N.way });
onTold('corps', (w) => { N.k = w.k; N.open = !!w.o; N.way = w.w; });

/* ---------- taking one ---------- */
sceneBook(ID, (arg, S) => {
  const X = N.X, w = arg && arg.w, C = D.scenes[w]; if (!C || !X || !X.capt) return null; const A = N.A; let posted = [], st = '', on = false;
  const settleIn = () => { for (const m of X.men) act('come', true), m.F.walk = null, m.F.g.position.copy(at(m.m.at)); act('line', true); X.capt.walk = null; X.capt.g.position.copy(at(D.captain)); };
  return {
    D: C, A, ready: true,
    begin(){ settleIn(); for (const k of X.men) k.F.g.rotation.y = A.yaw; if (!S.follows){ const v = mate('SGT. VANT'); if (v && !v.net){ at(D.vant); v.group.position.copy(_p); v.group.rotation.y = A.yaw + D.vant[2]; } posted = squadAt(A, D.squad, w === 'arc' ? D.captain[0] : 3.3, -0.6, () => false, v); } },
    act(what, late){
      const now = late < 0.4; st = what;
      if (what === 'open'){ X.lidTo = 1; if (X.crate) X.crate.load.visible = true; if (now) SFX.knock(X.crate ? X.crate.g.position : A, 'metal', 0.5); }
      if (what === 'strap') X.strapTo = 1;
      if (what === 'lift' && S.mine) player.kneel = { reach: 1 };
      if (what === 'on'){
        on = true; X.strapTo = 0; if (S.me) player.kneel = null; if (X.crate && w === 'arc') X.crate.load.visible = false; if (X.helm && w === 'commando') X.helm.visible = false;
        if (S.mine){ if (w === 'commando') S.stand(D.helmet.at[0], null, D.helmet.at[1], 0); take(w); }
        if (now){ const p = playerPos(); burst(V3(p.x, p.y + 1.2, p.z), D.ways[w].color, 14, 3, 2.4, 0.7); SFX.knock(p, 'armor', 0.7); SFX.reward(2); MUSIC.unlockSting(); }
      }
      if (what === 'quiet' && now) hush(3, 0.3);
    },
    step(dt){
      X.look = w === 'arc' ? (S.doer && (S.doer.group || S.doer.pos) ? (S.doer.group ? S.doer.group.position : S.doer.pos) : null) : on ? at(st === 'capt' ? D.helmet.at : [D.captain[0], 6]).clone() : null;
      if (S.mine && w === 'arc' && !on){ const c = X.capt.g.position; player.touch = st === 'strap' ? { left: inFrame(A, D.captain[0] + 0.1, 1.35, D.captain[1] + 0.95, _q).clone(), look: V3(c.x, c.y + 1.75, c.z), lean: 0.02, elbow: 0.4 } : { look: V3(c.x, c.y + 1.8, c.z) }; }
      else if (S.mine) player.touch = w === 'arc' ? { look: X.capt.g.position.clone().setY(X.capt.g.position.y + 1.8) } : null;
    },
    end(){ player.touch = null; player.kneel = null; hush(0); X.strapTo = 0; X.look = null; if (w === 'arc' && X.crate) X.crate.load.visible = false; if (w === 'commando' && X.helm) X.helm.visible = false; letGo(posted); if (!S.follows && N.st === 'scene') N.st = 'over'; },
  };
});

/* ---------- every screen, every frame ---------- */
export function updateCorps(def, i, dt, live, guest){
  if (!guest) settle();
  const o = def.objectives[i]; if (o && o.kind !== ID){ if (N.X) drop(); return; }   // (after it, the chapter's end is walked out of with them still there)
  if (!o && !N.X) return;
  if (!N.tried) set(o); const X = N.X; if (!X || !(dt > 0)) return;
  while (N.done < N.k){ const b = D.talk[N.done++]; if (b && b.act) act(b.act, N.k - N.done > 1); }
  if (!guest && N.st !== 'off' && (N.tellT -= dt) <= 0){ N.tellT = 1; share(); }
  const me = playerPos(), hand = inHand() === ID, who = commsSpeaker(), front = at([X.men.length ? 3.3 : 0, 9]).clone(), eye = V3(me.x, me.y, me.z);
  X.lid += clamp(X.lidTo - X.lid, -dt * 2, dt * 2.2); if (X.crate) X.crate.open(X.lid * X.lid * (3 - 2 * X.lid));
  if (X.capt){ stepBody(X.capt, dt, { look: X.capt.walk ? null : hand ? X.look : eye, talk: who === 'THE CAPTAIN' }); X.strap = clamp(X.strap + (X.strapTo - X.strap > 0 ? dt * 2.4 : -dt * 2.4), 0, 1);
    if (hand && X.strap > 0.02){ shoulderOf('you', -1, _q); reachFor(X.capt.g, 1, _q, X.strap); } else if (X.strapWas) reachFor(X.capt.g, 1, null, 0); X.strapWas = X.strap > 0.02; }
  for (const m of X.men){ const F = m.F; F.talk = who === m.who; F.look = m.st === 'far' || F.walk ? null : hand || who !== m.who ? front : eye; stepFigure(F, dt); }
  marks(dt, live && N.open && N.st !== 'over' && !N.way && !hand);
}
// a light on each of the two places, gone when you are close enough to read what it is
function marks(dt, on){
  if (!on){ if (N.marks) for (const m of N.marks) removeMarker(m); N.marks = null; return; }
  if (!N.marks) N.marks = Object.values(D.ways).map(q => { at(q.at); return makeBeacon(_p.x, _p.z, _p.y, q.color, 1.1); });
  const me = playerPos(); for (const m of N.marks){ m.userData.beam.visible = Math.hypot(me.x - m.position.x, me.z - m.position.z) > 5; pulseMarker(m, dt, G.gt); }
}
export function clearCorps(){ if (inHand() === ID) clearInHand(); dropComms(TAG); marks(0, false); drop(); N = FRESH(); }
export const skipCorps = () => { if (inHand() === ID) clearInHand(); dropComms(TAG); N.st = 'over'; };   // (the card at the chapter's close asks instead)
export const corpsSpot = (o) => N.A && N.open ? null : o.at;
export const corpsFrac = () => N.st === 'over' ? 1 : N.st === 'scene' ? 0.8 : clamp(N.k / D.talk.length, 0, 1) * 0.6;

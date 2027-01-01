// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE HELD STRIKE (numbers and words: data/held-strike.js). The end of a duel that is a test: the masters and rivals who join you.
//
//   sink    the blow that would have killed them doesn't (enemies/damage.js): they go down on one knee, the weapon still up
//   come    you are too far off for it: walk up to them
//   swing   your own winning move, whatever you were in the middle of first: the form's blade (jedi/finisher.js heldCut), the
//           Mandalorian's knife (mando/melee.js), the trooper's gun (trooper/setups.js). Its clock stops just short of them
//   hold    nobody moves. Then the weapon falls out of their hand, and they bow
//   ask     where the story asks (a choice with `inFight`), the blade is still at the neck while you decide. It waits for as long as you like
//   lower   you take it away · fell: you don't, and the swing finishes
//
// CO-OP: the host's foe, as ever. Whoever landed the blow does it, on their own screen; the host says each stage ('hs'), and they say
// when their blade has stopped and when it has landed ('hsg'). The story's question goes to everybody (game/group-choice.js). Somebody
// who stops answering is done without.

import * as THREE from 'three';
import { G, shared, enemies, player, isGunner, isMando, isTrooper } from '../state.js';
import { scene } from '../engine/renderer.js';
import { HELD } from '../data/held-strike.js';
import { V3, clamp } from '../utils.js';
import { groundAt } from '../world/collision.js';
import { playerPos } from '../player/helpers.js';
import { heldCut, endFinisher, finisherSpent } from '../player/jedi/finisher.js';
import { cancelSwing } from '../player/jedi/combat.js';
import { heldKnife, dropKnife } from '../player/mando/melee.js';
import { heldShot, dropShot } from '../player/trooper/setups.js';
import { toggleHolster, wakeBlade, bladeUnlit, toggleBlade } from '../player/holster.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { damageEnemy, spareEnemy } from '../enemies/damage.js';
import { dropToken } from '../enemies/director.js';
import { hideIndicators } from '../enemies/cleanup.js';
import { settleHero } from './blocking.js';
import { getUp } from './revive.js';
import { medalsHold } from './medals.js';
import { clearComms } from './story.js';
import { bladesOf, fit as fitBlades } from './duel-draw.js';
import { MERC } from './alignment.js';
import { woodOn } from './wood.js';
import { storyChoices } from './choices.js';
import { storyHero } from '../data/campaign.js';
import { sceneChoice, settleChoice, askInScene } from './campaign.js';
import { groupVote } from './group-choice.js';
import { askTwo, twoWays, dropTwo } from '../ui/two-ways.js';
import { floater } from '../fx/floaters.js';
import { S } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { hush } from '../audio/engine.js';
import { MUSIC } from '../audio/music.js';
import { net, on, send, connected } from '../net/session.js';
import { partnerStand, partnerMate } from '../net/partner.js';

const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/* the one going on, or null (shared.heldStrike is the same thing).
     e: them (on a guest, the puppet) · stage, t: above, and s in it · age: s since they were beaten · by: the seat whose blow it is ·
     mine: it is this player's · step: how far this player's own swing has got ('' free draw swing held) · gaveAt: s the weapon fell ·
     ch: the story's choice, or null · said: its answer · ease: the hero stands down · near, inShot, view…: the picture (boss/last-blow.js waitLens) */
let H = null;
const props = [];   // what they let go of: { e, prop }

const weaponsOf = (e) => { const u = e.group.userData; return [u.saber, u.staff, u.gunR, u.gunL].filter(w => w && w.visible); };
const choiceHere = () => { const c = storyChoices(storyHero()).find(c => c.inFight && sceneChoice(c.id)); return c && !woodOn() ? c : null; };
const here = (s) => s === 0 ? !player.downed && player.hp > 0 : partnerStand().some(p => p.slot === s);
const placeOf = (s) => { if (s === net.slot || !connected()) return playerPos(); const m = partnerMate(s); return m ? m.pos : playerPos(); };

/* THE BLOW THAT BEAT THEM (enemies/damage.js, on the host's screen). lone: a squadmate's or a fire's, so it is the nearest player's to end */
export function beginHeld(e, lone){
  let by = MERC.guest ? MERC.from : 0;
  if (lone && !MERC.guest || !here(by)){
    const q = e.group.position, all = [...(here(0) ? [{ slot: 0, pos: playerPos() }] : []), ...partnerStand()];
    by = all.sort((a, b) => Math.hypot(a.pos.x - q.x, a.pos.z - q.z) - Math.hypot(b.pos.x - q.x, b.pos.z - q.z))[0]?.slot ?? 0;
  }
  e.hp = 1; e.ward = 0; e.yielding = true; e.whole = true; e.aiHold = false;
  e.state = 'held'; e.st = 1e9; e.stunT = 0; e.skid = e.nudge = e.exch = e.plan = e.windup = null; e.rallyT = 0; e.counterQueued = false; e.openUntil = 0;
  e.vel.set(0, 0, 0); e.group.rotation.x = e.group.rotation.z = 0;
  if (e.token) dropToken(e, true);
  hideIndicators(e);
  open(e, by, choiceHere());
  tell({ s: 'won', by, ask: H.ch ? H.ch.id : 0 });
}
shared.beatHeld = beginHeld;   // (enemies/damage.js asks for it here, or the two would load each other)
function open(e, by, ch){
  dropHeld();
  if (player.downed) getUp(player.downed);
  finisherSpent(e);
  H = shared.heldStrike = { e, by, ch, guest: !!e.net, mine: by === net.slot || !connected() && by === 0, stage: 'sink', t: 0, age: 0, step: '', said: null, gaveAt: -1, sayT: 0,
    busy: false, ease: false, closer: HELD.closer, near: false, inShot: false, view: 0, side: 0, a: 0, up: 0, h: 0, y0: e.group.position.y };
  clearComms();   // (how to win it, and it is won)
  MUSIC.hit(0.6);
}
// the fight is reset or left: whatever it was at goes with it
export function dropHeld(){
  if (!H) return;
  letGo(); prompt(false); dropTwo(); bare(false);
  if (shared.sceneAsk && H.ch && shared.sceneAsk === H.ch.id) shared.sceneAsk = null;
  H.e.legMode = H.e.upperMode = null; H.e.kneelOne = 0;
  H = shared.heldStrike = null;
}
function letGo(){ if (!H.step) return; if (H.step === 'swing' || H.step === 'held') lay(); H.step = ''; }
let isBare = false;
function bare(on){ if (on !== isBare){ isBare = on; document.body.classList.toggle('lastblow', on); } }
const to = (stage) => { H.stage = stage; H.t = 0; };

/* ---------------- EACH FRAME (main.js) ---------------- */
export function updateHeldStrike(dt){
  for (let i = props.length - 1; i >= 0; i--) if (!props[i].e.dead ? !enemies.includes(props[i].e) : props[i].e.spared && !enemies.includes(props[i].e)){ props[i].prop.removeFromParent(); props.splice(i, 1); }
  for (const P of props) if (P.blades && (P.t += dt / 0.22)){ fitBlades(P.blades, Math.max(0, 1 - P.t)); if (P.t >= 1) P.blades = null; }   // (out, as it leaves the hand)
  if (!H) return;
  const e = H.e;
  if (!enemies.includes(e) || G.mode === 'menu' || (e.dead && H.stage !== 'lower' && H.stage !== 'fell')){ dropHeld(); return; }
  H.t += dt; H.age += dt;
  if (!e.dead) pose(dt);
  const q = e.group.position, pp = playerPos(), d = Math.hypot(q.x - pp.x, q.z - pp.z), able = G.mode === 'play' && !player.downed;
  const close = able && player.grounded && Math.abs(q.y - pp.y) < 1.8 && d <= HELD.reach[isTrooper() ? 'trooper' : isGunner() ? 'mando' : 'jedi'];
  if (H.stage === 'sink' && H.t >= HELD.sink) to('come');
  if (H.stage === 'come'){
    if (H.mine && close && !G.cardUp && !shared.saberProj && !shared.darkProj) { to('swing'); H.step = 'free'; still(); }
    else if (!H.guest && !H.ch && H.t > HELD.walk) give(true);
    else if (!H.guest && !H.mine && H.t > HELD.walk + HELD.lost){ H.by = 0; H.mine = true; to('come'); }   // (not a word from them: the host's to do)
  }
  if (H.stage === 'swing') swing(dt);
  if (H.stage === 'hold' && H.t >= HELD.quiet && !H.guest) give();
  if (H.stage === 'ask') ask(dt);
  if (H.stage === 'give' && !H.guest && H.t >= HELD.calm) lower();
  if (H.stage === 'strike') blow(dt);
  if (!H) return;
  if (H.stage === 'lower' && H.t >= HELD.lower || H.stage === 'fell' && H.t >= HELD.fall){ dropHeld(); return; }
  const mid = H.stage === 'swing' || H.stage === 'hold' || H.stage === 'ask' || H.stage === 'give' || H.stage === 'strike' || H.stage === 'lower';
  H.busy = able && H.mine && (mid || H.stage === 'sink' && close || H.stage === 'fell' && H.t < 0.5);
  if (H.busy && H.stage !== 'lower') faceThem(dt); 
  H.near = H.mine && mid && H.stage !== 'lower' && H.step !== 'free' && H.step !== 'draw' && d < 9;
  if (H.near && !H.shot){ H.shot = H.inShot = true; }   // (the picture cuts to the two of you)
  if (mid) hush(0.5, 0.05, true);
  bare(H.near || H.view > 0.5);
  prompt(H.stage === 'come' && H.mine && H.t > HELD.far);
  shared.sceneAsk = H.stage === 'ask' && H.ch ? H.ch.id : shared.sceneAsk === (H.ch && H.ch.id) ? null : shared.sceneAsk;
  // the clocks stand still while you decide
  if (H.stage === 'ask'){ medalsHold(dt); if (G.stats && G.stats.startGt != null) G.stats.startGt += dt; }
}

/* ---------------- YOUR SWING ---------------- */
const midMove = () => player.atkT > 0 || player.meleeT > 0 || player.palmT > 0 || player.kickT > 0 || player.darkT > 0 || player.stabT > 0 || player.dashT > 0 || player.slideT > 0 ||
  player.judgeT > 0 || player.mendT > 0 || player.pbMove > 0 || !!player.flip || !!player.fin || !!player.clinch || !player.grounded;
function still(){ player.blockHeld = false; player.parryT = 0; player.firing = false; player.trigHeld = false; player.zoom = false; player.queuedAtk = false; player.meleeQueued = false; }
function faceThem(dt){
  const pp = playerPos(), q = H.e.group.position;
  G.yaw += clamp(wrap(Math.atan2(q.x - pp.x, q.z - pp.z) - G.yaw), -9 * dt, 9 * dt);
  G.pitch += (0.12 - G.pitch) * Math.min(1, dt * 5);
  player.moveVel.set(0, 0, 0);
}
// which of the three it is. The knife and the gun where there is no blade in hand
const way = () => isTrooper() ? 'gun' : isMando() && player.weapon !== 'darksaber' ? 'knife' : 'blade';
function swing(dt){
  if (!H.mine){ if (!H.guest && H.t > HELD.lost) give(); return; }
  H.stepT = (H.stepT || 0) + dt;
  const next = (s) => { H.step = s; H.stepT = 0; };
  if (H.step === 'free'){
    if (midMove() && H.stepT < HELD.wait) return;
    if (midMove()){ if (player.fin) endFinisher(); cancelSwing(); settleHero(); }
    next('draw');
    if (!isGunner() && player.holstered) toggleHolster(); else if (bladeUnlit()) wakeBlade(); else H.stepT = HELD.swing.draw;
  }
  if (H.step === 'draw' && H.stepT >= HELD.swing.draw){
    H.way = way();
    if (H.way === 'gun') heldShot(H.e, HELD.trooper.time, HELD.trooper.at, landed);
    else if (H.way === 'knife') heldKnife(H.e, landed);
    else heldCut(H.e, HELD.swing, neck, landed);
    next('swing');
  }
  // the clock has run down to where it was stopped (or the move was lost on the way: the moment isn't)
  if (H.step === 'swing' && (atRest() || H.stepT > 2)){ next('held'); stopped(); }
}
const atRest = () => H.way === 'gun' ? player.pbHeld : H.way === 'knife' ? player.meleePending && player.meleePending.held : player.swing && player.swing.held;
// the point the blade is brought to: on the near side of the neck, a hand's breadth off it (side: +1 as it comes from the hero's right)
const _n = new THREE.Vector3();
function neck(side, through = false){
  const e = H ? H.e : null; if (!e) return null;
  const hd = e.group.userData.head, g = e.group, sc = g.scale.y;
  if (hd){ hd.updateWorldMatrix(true, false); hd.getWorldPosition(_n); _n.y -= 0.02 * sc; } else _n.set(g.position.x, g.position.y + 1.1 * sc, g.position.z);
  if (!through){ const y = player.faceYaw ?? G.yaw, k = HELD.swing.short * side; _n.x += -Math.cos(y) * k; _n.z += Math.sin(y) * k; }
  return _n;
}
function stopped(){
  if (H.guest){ send({ t: 'hsg', s: 'hold' }); to('hold'); }
  else { to('hold'); tell({ s: 'hold' }); }
}

/* ---------------- THEY LET GO ---------------- */
// alone: nobody's blade is at their neck
function give(alone = false){
  dropWeapon();
  tell({ s: 'give', alone: alone ? 1 : 0 });
  if (H.ch) to('ask'); else to('give');
  if (alone) H.t = HELD.calm * 0.4;
}
function dropWeapon(){
  if (H.gaveAt >= 0) return;
  H.gaveAt = H.age;
  const e = H.e, g = e.group, yaw = g.rotation.y, into = shared.arenaGroup || scene; let n = 0;
  for (const w of weaponsOf(e)){
    w.updateWorldMatrix(true, true);
    const prop = w.clone(true), a = yaw - 0.55 + n * 1.1; n++;
    w.getWorldScale(prop.scale);
    prop.position.set(g.position.x + Math.sin(a) * 0.85, 0, g.position.z + Math.cos(a) * 0.85);
    prop.position.y = groundAt(prop.position.x, prop.position.z, g.position.y + 0.6) + 0.06;
    prop.rotation.set(Math.PI / 2, 0, a + Math.PI / 2);
    into.add(prop); w.visible = false; props.push({ e, prop, blades: bladesOf(prop), t: 0 });
  }
  const p = g.position;
  hush(0);
  event('pop', V3(p.x, p.y + 0.1, p.z));
  if (g.userData.saber || g.userData.staff) S.retract('soresu', V3(p.x, p.y + 0.4, p.z), false);
  floater(V3(p.x, p.y + 2.0, p.z), 'YIELDS', '#cfe6ff');
}

/* ---------------- THE QUESTION ---------------- */
function ask(dt){
  if (H.said || H.guest) return;
  if (groupVote()){
    if (!H.asked){ H.asked = true; const h = H; shared.sceneAsk = H.ch.id; askInScene(H.ch, (key) => { if (H === h && !H.said) answerIt(key); }); }
    return;
  }
  if (H.asked) { lower(); return; }   // (the party broke up in the middle of it)
  const k = G.mode === 'play' && !G.paused && !G.cardUp ? askTwo(twoWays(H.ch, HELD.ways), dt) : null;
  if (k){ settleChoice(H.ch, HELD.ways[k]); answerIt(HELD.ways[k]); }
}
function answerIt(key){
  H.said = key; shared.sceneAsk = null;
  if (key === HELD.ways.strike){ to('strike'); H.e.yielding = false; tell({ s: 'strike' }); if (H.mine) release(); }
  else lower();
}

/* LOWERED: they live, and get up once you have stepped back */
function lower(){
  tell({ s: 'lower' });
  const e = H.e;
  stand();
  to('lower');
  e.ward = null; e.test = null; e.leaves = true; e.legMode = e.upperMode = null; e.kneelOne = 0; e.knees = 1; e.kneel = 1;
  if (spareEnemy(e)) e.st = HELD.bow;
  MUSIC.bossDown();
}
function stand(){
  if (!H.mine) return;
  letGo(); still(); H.ease = true;
  if (isMando() && player.weapon === 'darksaber' || !isGunner() && !player.holstered){ if (!bladeUnlit() && !shared.saberProj) toggleBlade(); }
}
// the move taken back, whichever it was
function lay(){
  if (H.way === 'gun') dropShot(); else if (H.way === 'knife') dropKnife();
  else { if (player.fin && player.fin.last) endFinisher(); cancelSwing(); }
}

/* STRUCK: the swing finishes */
function release(){
  if (H.step !== 'held'){ landed(); return; }
  H.step = 'through';
  if (H.way === 'gun') player.pbStay = false;
  else if (H.way === 'knife' && player.meleePending) player.meleePending.stay = false;
  else if (H.way === 'blade' && player.swing) player.swing.stay = false;
}
function blow(){
  if (H.mine ? H.t > 1.2 : !H.guest && H.t > 2.5) landed();   // (the move was lost on the way, or the one who had it isn't there any more: the blow isn't)
}
function landed(){
  if (!H || H.stage !== 'strike') return;
  H.step = ''; hush(0);
  if (H.guest){ send({ t: 'hsg', s: 'hit' }); to('fell'); return; }
  const e = H.e, q = e.group.position, p = placeOf(H.by), d = V3(q.x - p.x, 0, q.z - p.z); if (d.lengthSq() > 1e-4) d.normalize(); else d.set(0, 0, 1);
  to('fell');
  e.ward = null; e.test = null; e.yielding = false; e.legMode = e.upperMode = null; e.kneelOne = 0;
  damageEnemy(e, 9999, d, 5, true, false, { launch: false });
  if (!coopLive()){ G.slowmo = Math.min(G.slowmo, 0.3); G.slowmoT = Math.max(G.slowmoT, 0.5); }
  S.lastBreath(e);
}
const coopLive = () => connected();

/* ---------------- THE BODY ---------------- */
function pose(dt){
  const e = H.e, g = e.group, u = g.userData, a = H.age, gave = H.gaveAt < 0 ? 0 : ss(0.1, 0.9, a - H.gaveAt);
  e.legMode = 'off'; e.upperMode = 'off';
  e.kneelOne = ss(0, 0.5, a) * (1 - gave); e.kneel = ss(0, 0.5, a); e.knees = gave;
  e.bow = 0.12 + 0.14 * ss(0, 0.25, a) * (1 - ss(0.3, 0.8, a)) + 0.5 * gave + Math.sin(a * 2) * 0.03;
  if (!e.net){ e.ward = 0; e.vel.set(0, 0, 0); g.rotation.x = 0.05 * ss(0, 0.4, a) * (1 - gave); g.rotation.z = 0; }
  // the chin comes up off the blade, and goes down once the weapon has
  if (u.head) u.head.rotation.x += ((H.step === 'held' && !gave ? -0.22 : 0.25 * gave) - u.head.rotation.x) * Math.min(1, dt * 8);
  const arm = u.weaponArm; if (arm){ const k = Math.min(1, dt * 7); arm.rotation.x += (-0.25 + 0.4 * gave - arm.rotation.x) * k; arm.rotation.y += -arm.rotation.y * k; arm.rotation.z += (0.3 * (1 - gave) - arm.rotation.z) * k; }
}

/* ---------------- THE PROMPT ---------------- */
let shown = false;
function prompt(on){
  if (on === shown) return; shown = on;
  const el = document.getElementById('lastblowp'); if (!el) return;
  if (on) el.innerHTML = '<div class="lbw-o"><span>' + HELD.words.far + '</span></div>';
  el.classList.toggle('on', on);
}

/* ---------------- CO-OP ---------------- */
function tell(m){ if (net.role === 'host' && connected() && H && !H.guest) send({ t: 'hs', n: H.e.nid, ...m }); }
on('hs', (m) => {
  if (net.role !== 'guest' || !G.coopGuest) return;
  if (m.s === 'won'){
    const e = enemies.find(o => o.net && o.nid === m.n); if (!e) return;
    open(e, m.by, m.ask ? storyChoices(storyHero()).find(c => c.id === m.ask) || null : null); return;
  }
  if (!H || !H.guest || H.e.nid !== m.n) return;
  if (m.s === 'hold'){ if (H.stage !== 'hold') to('hold'); }
  else if (m.s === 'give'){ dropWeapon(); to(H.ch ? 'ask' : 'give'); }
  else if (m.s === 'strike'){ to('strike'); if (H.mine) release(); }
  else if (m.s === 'lower'){ stand(); to('lower'); }
});
on('hsg', (m) => {
  if (net.role !== 'host' || !H || H.guest || m.from !== H.by) return;
  if (m.s === 'hold' && (H.stage === 'come' || H.stage === 'swing' || H.stage === 'sink')){ to('hold'); tell({ s: 'hold' }); }
  else if (m.s === 'hit') landed();
});

// tests and the scripted heroes (tools/: window.GAME.heldStrike)
export const heldState = () => H && { stage: H.stage, t: H.t, step: H.step, way: H.way, by: H.by, mine: H.mine, ch: H.ch && H.ch.id, said: H.said, near: H.near, view: H.view, guest: H.guest };

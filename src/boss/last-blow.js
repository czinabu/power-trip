// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAST BLOW (numbers and words: data/last-blow.js). A final boss who is beaten isn't finished for you: he goes down on
// his knees and the fight waits (boss/finale.js DEFEAT starts it here). Nobody can be hurt any more, the clocks stop, and
// the end of it is yours:
//   · END IT (LMB, or E), close to him: your hero's own finish. The Jedi's form's killing cut (jedi/finisher.js lastCut), the
//     blade out of the Mandalorian's vambrace (mando/melee.js lastKnife), the trooper's one shot (trooper/setups.js lastShot)
//   · SPARE HIM (hold F), where the story asks what becomes of him (`fates`): the weapon comes down and he lives
// So a story's last choice is made here, in the fight, and not on a card after it (game/campaign.js fateChoice). In the
// sandbox, a raid and Act IV nothing is asked: only the blow.
//
//   fall    he comes down onto his knees, on camera (engine/killcam.js 'boss')
//   wait    the prompt is up when you're close; the presses left over from the fight don't count
//   blow    this hero's finish is playing: no other move (engine/input.js asks lastBlowBusy)
//   fell    struck: he rocks back, holds a breath, and goes over
//   spare   his head goes down, and he stays there
//   over    boss/finale.js has it from here: the story, the win, or the training floor back
//
// CO-OP: the host's boss, as ever. Where the story asks, everyone picks his fate together first (game/group-choice.js); then
// whoever reaches him lands the blow, or every weapon comes down. The host says when ('arm'), and how it ended ('fell',
// 'spare', through hooks.fin); a guest whose blow landed tells the host ('lbs').

import * as THREE from 'three';
import { G, shared, enemies, player, isGunner, isMando, isTrooper } from '../state.js';
import { LAST_BLOW as LB } from '../data/last-blow.js';
import { CLEAR } from '../data/stand-clear.js';
import { V3, clamp } from '../utils.js';
import { bodyRadius } from '../enemies/bodyshape.js';
import { holdOff, letNear } from './stand-clear.js';
import { hideIndicators } from '../enemies/cleanup.js';
import { playerPos } from '../player/helpers.js';
import { lastCut, endFinisher, finisherSpent } from '../player/jedi/finisher.js';
import { cancelSwing } from '../player/jedi/combat.js';
import { lastKnife } from '../player/mando/melee.js';
import { lastShot } from '../player/trooper/setups.js';
import { toggleHolster, wakeBlade, bladeUnlit, toggleBlade } from '../player/holster.js';
import { settleHero } from '../game/blocking.js';
import { getUp } from '../game/revive.js';
import { onInteract, INTERACT_KEY } from '../game/interact.js';
import { wayPlate } from '../ui/two-ways.js';
import { fateChoice, settleFate, askFate, runEnds } from '../game/campaign.js';
import { recordWin } from '../game/summary.js';
import { medalsHold } from '../game/medals.js';
import { comms, dropComms } from '../game/story.js';
import { storyVoice } from '../data/campaign.js';
import { storyWords } from '../game/choices.js';
import { groupVote } from '../game/group-choice.js';
import { showBanner } from '../ui/banners.js';
import { killCam, killCamOn, killBeat, seesBoth } from '../engine/killcam.js';
import { cameraClearance } from '../world/camblock.js';
import { lookBack, offView } from './look-back.js';
import { inputKeys, pad } from '../engine/gamepad.js';
import { burst } from '../fx/particles.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { S } from '../audio/sfx.js';
import { hush } from '../audio/engine.js';
import { MUSIC } from '../audio/music.js';
import { hooks, coopRun } from '../net/run.js';
import { net, on, send, connected } from '../net/session.js';
import { partnerMate } from '../net/partner.js';
import { credit } from '../game/commendations.js';

const ss = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const now = () => performance.now() / 1000;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* the one going on, or null (shared.lastBlow is the same thing, for those who only ask if he is still kneeling there)
     e: the boss (on a guest, the puppet of him) · def: his definition · look: his look (boss/finale.js REG) · stage, t: above, and
     s in it · age: s since he was beaten · fate: the story's choice about him, or null · armed: the prompt may come up ·
     can: { strike, spare } what it offers · upT: s the prompt has been up · held / hold: F is down, and for how long */
let L = null;

export const lastBlowOn = () => !!L && L.stage !== 'over';
// this hero is in the middle of ending it: nothing else fires (engine/input.js)
// (nor while the blade is held at the neck of whoever was testing him: game/held-strike.js)
export const lastBlowBusy = () => G.mode === 'play' && (!!(shared.heldStrike && shared.heldStrike.busy) || !!L && (L.stage === 'blow' || L.busyT > 0));

export function beginLastBlow(e, def, look, opts = {}){
  dropLastBlow();
  if (player.downed) getUp(player.downed);   // (the fight is over: nobody lies through the end of it)
  // out of the fight, though he isn't dead: nothing aims at him, guards against him or counts him (state.js bossUp)
  e.converted = true; e.convT = 1e9; e.beaten = true;
  finisherSpent(e);
  L = shared.lastBlow = { e, def, look, opts, guest: !!e.net, stage: 'fall', t: 0, age: 0, fate: null, armed: false, can: { strike: true, spare: false },
    upT: 0, farT: 0, held: false, hold: 0, pressAt: now(), busyT: 0, step: '', y0: e.group.position.y, fall: null, near: false, inShot: false, view: 0, side: 0, a: 0, up: 0, h: 0 };
}
// the fight is reset, left or handed over: whatever it was at goes with it
export function dropLastBlow(){
  if (!L) return;
  if (L.stage !== 'over') dropComms('lastblow');
  letNear(L.e);
  L = shared.lastBlow = null;
  prompt(null); bare(false);
}
// the view holds the two of you: the HUD steps back (styles/last-blow.css)
let isBare = false;
function bare(on){ if (on !== isBare){ isBare = on; document.body.classList.toggle('lastblow', on); } }

/* ---------------- EACH FRAME (boss/finale.js: the host's boss, or a guest's puppet of him) ---------------- */
export function updateLastBlow(dt){
  if (!L) return;
  L.t += dt; L.age += dt; L.busyT = Math.max(0, L.busyT - dt);
  if (killCamOn()) L.inShot = true;
  if (L.stage === 'fall'){
    if (killCamOn()){ if (!player.fin) G.yaw += clamp(offView(L.e.group.position), -LB.turn * dt, LB.turn * dt); }   // (out of the picture: the hero comes round to face him)
    else if (L.t >= LB.kneel) toWait();
  }
  else if (L.stage === 'wait') updateWait(dt);
  else if (L.stage === 'blow') updateBlow(dt);
  else if (L.stage === 'fell'){ if (L.mine) L.ease = stoodOver(); if (L.t >= LB.after.strike) over(false); }
  else if (L.stage === 'spare'){ if (L.t >= LB.after.spare) over(true); }
  if (!L) return;
  if (L.stage === 'fall' || L.stage === 'wait') holdOff(L.e, CLEAR.fall, L.age, killCamOn());
  else if (L.stage === 'fell' && L.mine && L.t > LB.after.back && (!isGunner() || player.weapon === 'darksaber')) holdOff(L.e, CLEAR.fell, L.age, false, CLEAR.off);
  else letNear(L.e);
  if (L.stage !== 'over') keepOff();
  bare(L.view > 0.5 && L.stage !== 'over');
  pose(dt);
  if (L.stage !== 'wait') prompt(null);
}

// he is on his knees and the shots of it are done: the bar goes, the win is kept, and the story asks
function toWait(){
  L.stage = 'wait'; L.t = 0;
  lookBack(L.e.group.position);   // (beaten behind your back, and no shot of it: the view comes round)
  if (L.opts.onWait) L.opts.onWait();
  if (runEnds()) recordWin();   // (the last fight of a campaign is won here: kept now, however long he is left kneeling)
  const F = LB.fates[L.def.id];
  L.fate = F ? fateChoice(L.def.id) : null;
  const first = L.fate && L.fate.first ? L.fate.first.map(([who, say]) => ({ who, say })) : [];   // (what the hero has to say to him, before anybody is asked anything)
  if (L.guest) return;   // (the host says when)
  if (!groupVote() || !L.fate){ arm(true, !!L.fate && !groupVote()); }
  else askFate(L.fate, (key) => {   // co-op: everyone picks on their own card first
    if (!L || L.stage !== 'wait') return;
    if (key === F.spare) spare(); else arm(true, false);
  });
  // whoever the story asks through says it while he kneels there (in co-op it is on everyone's card)
  if (L.fate && !groupVote()){
    const who = L.fate.who || storyVoice();
    comms([...first, ...storyWords(L.fate.lines).map(say => ({ who, say }))], { now: true, tag: 'lastblow' });
  } else if (first.length) comms(first, { now: true, tag: 'lastblow' });
}
function arm(strike, mercy){
  L.armed = true; L.t = 0; L.can = { strike, spare: mercy };
  tell({ s: 'arm' });
}

/* ---------------- HE WAITS ---------------- */
const playing = () => G.mode === 'play' && !G.paused && !G.cutscene && !G.cardUp && !G.skillSelect && !G.sbPlan && !G.sbMenu;
function inReach(){
  const pp = playerPos(), q = L.e.group.position;
  return Math.hypot(q.x - pp.x, q.z - pp.z) <= LB.reach && Math.abs(q.y - pp.y) < 1.8;
}
const able = () => playing() && !player.downed && player.grounded && !killCamOn();
function updateWait(dt){
  // the clocks stand still: nobody is hurried into it (the medals' par time, the run's time)
  medalsHold(dt);
  if (G.stats && G.stats.startGt != null) G.stats.startGt += dt;
  const others = field();
  // on the training floor new foes mean he's done with; and nowhere but the story is anyone kept standing about for good
  const most = G.sandbox ? LB.alone.sandbox : coopRun.live ? LB.alone.coop : Infinity;
  if (!L.guest && (others || (L.armed && L.t > most))){ fell(null); return; }
  if (L.armed && !L.guest && (L.sayT = (L.sayT ?? 2) - dt) <= 0){ L.sayT = 2; tell({ s: 'arm' }); }   // (said again now and then, for a browser that joins meanwhile)
  const free = L.armed && able(), near = free && inReach();
  L.near = near;
  L.upT = near ? L.upT + dt : 0;
  L.farT = free && !near ? L.farT + dt : 0;
  if (!near || !L.can.spare) L.held = false;
  L.hold = L.held ? L.hold + dt : Math.max(0, L.hold - dt * 3);
  if (L.held && L.hold >= LB.hold){ spare(); return; }
  prompt(near ? 'near' : L.farT > 1.5 ? 'far' : null);
}
// is anyone else still up to fight? In the sandbox that's the player's own doing (true). Anywhere else the field was cleared
// as he fell, and whoever was still on their way in goes the same way
function field(){
  let up = false;
  for (const o of enemies) if (o !== L.e && !o.dead && !o.converted && !o.dummy){
    up = true;
    if (!G.sandbox && !o.net){ o.dead = true; o.state = 'fade'; o.st = 0.6; hideIndicators(o); }
  }
  if (!G.sandbox && !L.guest) G.spawnQueue.length = 0;
  return up && G.sandbox;
}
// no hero stands inside him, nor walks through him. (While he waits they are kept further off than this: holdOff)
function keepOff(){
  if (player.fin || !player.group || !L.e.group) return;   // (a finish that passes him goes round him itself: player/contact.js)
  const pp = playerPos(), q = L.e.group.position, dx = pp.x - q.x, dz = pp.z - q.z, d = Math.hypot(dx, dz), r = bodyRadius(L.e) + LB.gap;
  if (d >= r || Math.abs(pp.y - q.y) > 1.6 || L.stage === 'fell') return;
  const nx = d > 0.05 ? dx / d : -Math.sin(G.yaw), nz = d > 0.05 ? dz / d : -Math.cos(G.yaw);
  pp.x = q.x + nx * r; pp.z = q.z + nz * r;
}

/* THE PRESS (engine/input.js: LMB, or E): true when it went to him. The mash that brought him down never decides for you: a
   press counts once the prompt has been up a moment and the button has been still a beat (data/last-blow.js ready, quiet) */
export function lastBlowPress(){
  if (!L || !playing() || player.downed) return false;
  if (L.stage === 'blow') return true;
  const t = now(), still = t - L.pressAt;
  if (L.stage === 'fall'){ if (!inReach()) return false; L.pressAt = t; return still < LB.quiet; }   // (nor does it cut the shot of his fall short)
  if (L.stage !== 'wait' || !L.armed || !L.can.strike || !able() || !inReach()) return false;
  L.pressAt = t;
  if (shared.saberProj || shared.offProj || shared.darkProj) return true;   // (the blade is still in the air: it comes back first)
  if (L.upT >= LB.patience || (L.upT >= LB.ready && still >= LB.quiet)) strike();
  return true;
}
// HOLD F: spare him
onInteract(() => {
  if (!L || L.stage !== 'wait' || !L.armed || !L.can.spare || !able() || !inReach()) return false;
  L.held = true;
  return true;
}, () => !!L && L.stage === 'wait' && L.armed && L.can.spare && able() && inReach());
const letGo = () => { if (L) L.held = false; };
window.addEventListener('keyup', (e) => { if (e.key && e.key.toUpperCase() === INTERACT_KEY) letGo(); }, true);
window.addEventListener('blur', letGo);

/* THE VIEW WHILE HE WAITS (engine/camera.js asks once its own rig is done; data/last-blow.js `view`): the two of you side by
   side, a little below your eyes, from whichever side nothing stands in the way. The shot of his fall cuts straight to it; walk up
   to him and it eases in, walk off or look away from him and it lets go. Off with the KILL CAM setting. True while it has any of
   the picture. sign: which side of the hero he shows on already (+1: right) */
const _r = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _c = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
shared.waitLens = (cam, pp, dt, sign) => {
  const W = L || shared.heldStrike;   // (the same view for a test that is won: game/held-strike.js)
  if (!W || G.killCam === false) return false;
  const V0 = LB.view, q = W.e.group.position, look = -offView(q);   // (look: how far off him the view is turned, + to the left of him)
  const cut = W.inShot; W.inShot = false;   // (a shot of him is just over: the picture comes back from it with a cut)
  const on = !G.cutscene && Math.abs(look) < V0.away && (W.stage === 'fall' ? cut && inReach() : W.near && W.stage !== 'over');
  W.view = cut ? +on : clamp(W.view + (on ? dt / V0.in : -dt / V0.out), 0, 1);
  if (!W.view){ W.side = 0; return false; }
  const gx = q.x - pp.x, gz = q.z - pp.z, gap = Math.hypot(gx, gz), yaw = Math.atan2(gx, gz);
  _c.set(pp.x + gx * V0.mid, pp.y + V0.look, pp.z + gz * V0.mid);
  // the lens that shows him `a` rad to the left of the way it looks; how much of the way out to it, and on to each of the two, is clear
  const lens = (a, up, own = 0) => { const h = yaw - a + own, d = V0.dist * (W.closer || 1) + gap * 0.35; return _r.set(_c.x - Math.sin(h) * d, pp.y + up, _c.z - Math.cos(h) * d); };
  const clear = (a, up) => seesBoth(lens(a, up), pp, q, 0.9, 0.5);
  if (!W.side || (W.pickT = (W.pickT || 0) - dt) <= 0){   // (looked at again now and then: he may have been pushed along, or you walked round him)
    W.pickT = 0.6;
    const now = W.side ? clear(W.side, W.up) : -1;
    if (now < 0.9){
      const s = W.side ? Math.sign(W.side) : -sign || 1;
      let best = now + 0.1, side = W.side, up = W.up;   // (one that shows them no better isn't worth moving for)
      for (const u of V0.ups) for (const a of V0.angs) for (const k of [s, -s]) if (best < 0.97){ const c = clear(a * k, u); if (c > best + 0.02){ best = c; side = a * k; up = u; } }
      if (!W.side){ W.a = side || s * V0.angs[0]; W.h = up || V0.ups[0]; }
      W.side = side || W.a; W.up = up || W.h;
    }
  }
  const e1 = 1 - Math.exp(-3 * dt); W.a += (W.side - W.a) * e1; W.h += (W.up - W.h) * e1;
  lens(W.a, W.h, look * V0.own);
  const c = cameraClearance(_c.x, _c.y, _c.z, _r.x, _r.y, _r.z);
  _r.sub(_c).multiplyScalar(c).add(_c);
  _q.setFromRotationMatrix(_m.lookAt(_r, _c, UP));
  if (W.view < 1){   // on the way there: round the hero, not through him
    const k = ss(0, 1, W.view), ax = cam.position.x - pp.x, az = cam.position.z - pp.z, bx = _r.x - pp.x, bz = _r.z - pp.z;
    const a0 = Math.atan2(ax, az), at = a0 + wrap(Math.atan2(bx, bz) - a0) * k, d = Math.hypot(ax, az) * (1 - k) + Math.hypot(bx, bz) * k;
    cam.position.set(pp.x + Math.sin(at) * d, cam.position.y + (_r.y - cam.position.y) * k, pp.z + Math.cos(at) * d);
    cam.quaternion.slerp(_q, k);
  } else { cam.position.copy(_r); cam.quaternion.copy(_q); }
  return true;
};

/* ---------------- THE BLOW ---------------- */
const midMove = () => player.atkT > 0 || player.meleeT > 0 || player.palmT > 0 || player.kickT > 0 || player.darkT > 0 || player.stabT > 0 || player.dashT > 0 || player.slideT > 0 ||
  player.judgeT > 0 || player.mendT > 0 || player.pbMove > 0 || !!player.flip || !!player.fin || !!player.clinch || !player.grounded;
function strike(){
  L.stage = 'blow'; L.t = 0; L.step = 'free';
  dropComms('lastblow');
  player.blockHeld = false; player.parryT = 0; player.firing = false; player.trigHeld = false; player.zoom = false; player.queuedAtk = false; player.meleeQueued = false;
}
// squared up to him, and planted: the move is the commitment
function faceHim(dt, rate = 9){
  const pp = playerPos(), q = L.e.group.position;
  G.yaw += clamp(wrap(Math.atan2(q.x - pp.x, q.z - pp.z) - G.yaw), -rate * dt, rate * dt);
  G.pitch += (0.12 - G.pitch) * Math.min(1, dt * 5);
  player.moveVel.set(0, 0, 0);
}
function updateBlow(dt){
  const F = LB.finish;
  faceHim(dt);
  if (L.step === 'free'){   // whatever he was in the middle of runs out first
    if (midMove() && L.t < F.wait) return;
    if (midMove()){ if (player.fin) endFinisher(); cancelSwing(); settleHero(); }
    L.step = 'draw'; L.t = 0;
    if (!isGunner() && player.holstered) toggleHolster();   // the saber off the belt and lit
    else if (bladeUnlit()) wakeBlade();
    else L.t = F.jedi.draw;
  }
  if (L.step === 'draw' && L.t >= F.jedi.draw) launch();
  else if (L.step === 'swing' && L.t > 2.5) landed();   // (the move was lost on the way: the blow isn't)
}
function launch(){
  const F = LB.finish, e = L.e;
  L.step = 'swing'; L.t = 0;
  if (isTrooper()) lastShot(e, F.trooper.time, F.trooper.at, landed);
  else if (isMando() && player.weapon !== 'darksaber') lastKnife(e, landed);
  else lastCut(e, F.jedi.slow, landed);
  hush(1.6, 0.05, true);   // and the whole world waits for it (whichever blow it is lifts it as it lands)
  L.shot = killCam('blow', e);
}
// this hero's blow landed
function landed(){
  if (!L || L.stage !== 'blow') return;
  if (L.shot) killBeat(); else if (!coopRun.live){ G.slowmo = Math.min(G.slowmo, 0.3); G.slowmoT = Math.max(G.slowmoT, 0.4); }   // (no room for the shot: the world slows all the same)
  const pp = playerPos();
  L.busyT = 0.5; L.mine = true;
  credit(net.slot, 'boss', L.def.name);
  if (L.guest) send({ t: 'lbs', x: r2(pp.x), z: r2(pp.z) });   // (the host's boss: it falls there too)
  fell({ x: pp.x, z: pp.z });
}
// the blow has run its course, and nothing else has been pressed: the hero stands up and lowers the weapon (player/anim/ease.js) as he
// goes over, in place of coming back on guard with the blade up through him
const stoodOver = () => player.atkT < LB.after.lower && player.grounded && !player.blockHeld && !(player.castT > 0 || player.dashT > 0 || player.kickT > 0 || player.judgeT > 0 || player.meleeT > 0);
const r2 = (n) => Math.round(n * 100) / 100;

/* STRUCK. from: where the blow came from ({ x, z }), or null (nobody came for him: he gives out) */
function fell(from){
  hush(0);
  const e = L.e, g = e.group, p = g.position, f = L.fate, F = LB.fates[L.def.id];
  L.stage = 'fell'; L.t = 0; L.held = false;
  dropComms('lastblow');
  if (f && !L.guest && !groupVote()) settleFate(f, F.strike);
  // which way he goes over: away from the blow. Struck from in front he goes to the side, never into whoever struck him
  const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y);
  const dx = from ? from.x - p.x : 0, dz = from ? from.z - p.z : 0, d = Math.hypot(dx, dz) || 1;
  const ahead = (dx * s + dz * c) / d, side = (dx * c - dz * s) / d;   // (+: his left, as his own +x runs)
  L.fall = { fwd: !from || ahead < 0.25, side: Math.abs(side) > 0.15 ? -Math.sign(side) : Math.random() < 0.5 ? 1 : -1, x: g.rotation.x, z: g.rotation.z, y: p.y, px: p.x, pz: p.z };
  const o = f && f.options.find(o => o.key === F.strike);
  showBanner(L.def.fallLine || (L.def.name + ' FALLS'), (o && o.line) || '', 3.4);
  if (from){ burst(V3(p.x, p.y + 1.1 * g.scale.y, p.z), 0xffe0c0, 18, 7, 4, 0.8); MUSIC.hit(1); }
  S.lastBreath(e);
  tell({ s: 'fell', x: from ? r2(from.x) : null, z: from ? r2(from.z) : null });
}
/* SPARED: the weapon comes down, and his head with it */
function spare(){
  const f = L.fate, F = LB.fates[L.def.id];
  L.stage = 'spare'; L.t = 0; L.busyT = 0.9; L.held = false; L.hold = 0;
  L.ease = true;   // (the hero stands down: player/anim/ease.js)
  dropComms('lastblow');
  if (f && !L.guest && !groupVote()) settleFate(f, F.spare);
  player.blockHeld = false; player.firing = false; player.trigHeld = false; player.zoom = false; player.aiming = 0;
  if (isGunner() && isMando()){ if (player.weapon === 'darksaber'){ if (!bladeUnlit()) toggleBlade(); } else if (player.weapon !== 'fists') toggleHolster(); }
  else if (!isGunner() && !player.holstered && !bladeUnlit() && !shared.saberProj) toggleBlade();
  killCam('spare', L.e);
  const o = f && f.options.find(o => o.key === F.spare);
  showBanner(L.def.spareLine || (L.def.name + ' LIVES'), (o && o.line) || '', 3.6);
  MUSIC.bossDown();
  tell({ s: 'spare' });
}
// the end of it: boss/finale.js has him from here
function over(spared){
  L.stage = 'over'; L.spared = spared; shared.lastBlow = null;
  if (!L.guest && L.opts.onDone) L.opts.onDone(spared);
}

/* ---------------- THE BODY ---------------- */
function pose(dt){
  const e = L.e, g = e.group, P = LB.pose, F = LB.fall, a = L.age;
  e.legMode = 'off'; e.upperMode = 'off';
  if (L.look && L.look.defeatPose) L.look.defeatPose(e, L, a);
  const rest = P.lean * ss(0.5, 1.5, a) + Math.sin(a * P.rate) * P.breath * ss(1, 2, a);   // (bent over, and it rides his breath)
  if (L.fall){
    // rocked back by it, a breath held, then over he goes, his legs coming out from under him
    const t = L.t, W = L.fall, k = ss(F.hold, F.land, t), late = k * k;
    const out = ss(F.hold + 0.1, F.land + 0.15, t);
    e.kneel = 1 - 0.75 * out; e.knees = 1 - out;
    e.bow = rest + (F.arch - rest) * ss(0, F.rock, t) * (1 - ss(F.rock + 0.1, F.land, t)) - rest * 0.6 * out;
    if (!L.thud && k > 0.9){   // (and the hero's theme answers it)
      L.thud = true; MUSIC.bossDown();
      S.slam(g.position); G.shake = Math.max(G.shake, 0.5);
      spawnGroundShock(V3(g.position.x, W.y + 0.1, g.position.z), 0xbfb6a8, 2.4, 0.4, 0.35); burst(V3(g.position.x, W.y + 0.2, g.position.z), 0x9a9084, 14, 4, 2, 0.8);
    }
    if (L.guest) return;   // (how he lies comes with the host's snapshot)
    const rock = ss(0, F.rock, t) * (1 - ss(F.rock, F.hold + 0.08, t));
    if (W.fwd){ g.rotation.x = W.x + (F.back - W.x) * rock * 0.8 + (F.down - W.x) * late; g.rotation.z = W.z + W.side * F.roll * late; }
    else { g.rotation.x = W.x + (F.back - W.x) * rock + (0.2 - W.x) * late; g.rotation.z = W.z + W.side * F.down * late; }
    if (!e.dead){
      const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), m = F.slide * late;
      g.position.x = W.px + (W.fwd ? s : -W.side * c) * m; g.position.z = W.pz + (W.fwd ? c : W.side * s) * m;
      e.flipY = F.lift * g.scale.y * late;   // (enemies/ai.js: over the ground under him)
    }
    return;
  }
  // one knee gives, then the other, and he sinks back on his heels
  e.kneel = ss(0, 0.45, a); e.knees = ss(0.3, 1, a);
  e.bow = rest + (P.bow - rest) * (L.stage === 'spare' || L.spared ? ss(0.3, 1.6, L.t) : 0);
  if (L.guest) return;
  g.rotation.x = 0.12 * ss(0, 0.3, a) * (1 - ss(0.6, 1.4, a));
  g.rotation.z = 0.05 * Math.sin(a * 5) * (1 - ss(0.5, 1.5, a));
}

/* ---------------- THE PROMPT ---------------- */
let el = null, shown = '';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function prompt(what){
  if (!el) el = document.getElementById('lastblowp');
  if (!el) return;
  const mercy = what === 'near' && L.can.spare, key = what ? what + (mercy ? 'm' : '') + L.def.id + (pad.active ? 'p' : '') : '';
  if (key !== shown){
    shown = key;
    if (what){
      const F = LB.fates[L.def.id], opt = (k) => L.fate && F ? L.fate.options.find(o => o.key === F[k]) : null;
      el.innerHTML = what === 'far' ? '<div class="lbw-o"><span>' + esc(LB.words.far) + '</span></div>'
        : wayPlate('LMB', opt('strike') || { label: LB.words.strike }) + (mercy ? wayPlate(INTERACT_KEY, opt('spare') || { label: LB.words.spare }, true) : '');
    }
    el.classList.toggle('on', !!what);
  }
  if (mercy){ const b = el.querySelector('i'); if (b) b.style.width = (clamp(L.hold / LB.hold, 0, 1) * 100).toFixed(1) + '%'; }
}

/* ---------------- CO-OP ---------------- */
const tell = (m) => { if (!L.guest && hooks.fin) hooks.fin({ k: 'lb', n: L.e.nid, ...m }); };
// a guest hears the host (boss/finale.js finaleNet)
export function lastBlowNet(m){
  if (!L || !L.guest || L.stage === 'over') return;
  if (m.s === 'arm'){ L.armed = true; L.can = { strike: true, spare: false }; }
  else if (m.s === 'spare'){ if (L.stage !== 'spare'){ if (!L.fate) L.fate = fateChoice(L.def.id); spare(); } }
  else if (m.s === 'fell'){ if (L.stage !== 'fell'){ if (!L.fate) L.fate = fateChoice(L.def.id); fell(typeof m.x === 'number' ? { x: m.x, z: m.z } : null); } }
}
// the host hears that a guest's blow landed: it counts if nobody else's has
on('lbs', (m) => {
  if (net.role !== 'host' || !L || L.guest || !(L.stage === 'wait' || L.stage === 'blow') || !L.armed) return;
  const p = partnerMate(m.from), at = p && p.pos;
  fell(at ? { x: at.x, z: at.z } : typeof m.x === 'number' && typeof m.z === 'number' ? { x: m.x, z: m.z } : null);
});

// tests and the scripted heroes (tools/: window.GAME.lastBlow): end it now, whatever it was waiting for. False with nobody
// on his knees
export function lastBlowNow(how = 'strike'){
  if (!L || L.stage === 'fell' || L.stage === 'spare' || L.stage === 'over') return false;
  if (L.stage === 'fall') toWait();
  const pp = playerPos();
  if (how === 'spare') spare(); else fell({ x: pp.x, z: pp.z });
  return true;
}
export const lastBlowState = () => L && { id: L.def.id, stage: L.stage, t: L.t, armed: L.armed, can: { ...L.can }, up: L.upT, hold: L.hold, fate: L.fate && L.fate.id, spared: L.spared, guest: L.guest, connected: connected() };

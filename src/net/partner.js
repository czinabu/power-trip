// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The partners in online co-op (one per other player, up to three): a hero model each, dressed in their own customizer picks, standing where their browser
// says they are and posed exactly as their screen draws them (net/pose.js). It joins the players list
// (player/players.js) as a hero the enemies can pick, while both of you are in the same arena. Each browser still runs
// its own enemies for now: fighting the same ones together is co-op phase 2.

import * as THREE from 'three';
import { scene, camera } from '../engine/renderer.js';
import { G, player, enemies } from '../state.js';
import { NET } from '../data/coop.js';
import { linkedPoseRoom, poseLocation, peerVisible, linkedFrameChanged, peerTagHere } from '../data/temple-network.js';
import { buildHeroModel } from '../player/model/index.js';
import { slim } from '../player/model/slim.js';
import { farShadow } from '../engine/far-shadow.js';
import { qualityLevel } from '../engine/quality.js';
import { stepCloth } from '../player/model/cloth.js';
import { blink, holdHands, express } from '../player/model/life.js';
import { wearFace } from '../player/anim/acting.js';
import { footDust } from '../fx/footdust.js';
import { billowsLive } from '../fx/billows.js';
import { lookOf, loadPicks, disposeTree } from '../player/mesh.js';
import { isHere, bringRest } from '../player/model/newman/files.js';
import { wornPicks } from '../data/customize.js';
import { packPicks } from '../game/pack.js';
import { playerPos } from '../player/helpers.js';
import { heroAim } from '../player/aim.js';
import { addPlayer, removePlayer, worldKey, roomWorldKey, fighting } from '../player/players.js';
import { coverInfo } from '../player/trooper/cover.js';
import { bounding } from '../player/trooper/bound.js';
import { addHeroReviver, addReviverSource, addTeamStanding, heroDownState, marker } from '../game/revive.js';
import { showBanner } from '../ui/banners.js';
import { makeChip, placeChip, hideChip } from '../ui/coop-marks.js';
import { S } from '../audio/sfx.js';
import { refill } from '../allies/squad.js';
import { readPose, makePoseTrack, pushPose, stepPose } from './pose.js';
import { on, send, sendEvery, connected, net } from './session.js';
import { savedName, hasName, setName, forgetName, forgetAll, nameOf } from './names.js';
import { fxOut, makePartnerFx, updatePartnerFx } from './partner-fx.js';
import { profileCard, cleanCard } from '../game/profile.js';
import { engine } from '../audio/sky.js';
import { setDevice, myDevice } from './invite.js';
import { crestSvg } from '../ui/crest.js';
import { rideOut, rideHeard, stepPartnerBike, ownRidden } from './partner-bike.js';

const partners = new Map();   // slot -> that player's puppet, pose track and entry in the players list
const keyOf = (picks) => JSON.stringify(picks || {});
let sent = 0;

function partnerOf(slot){
  let P = partners.get(slot);
  if (P) return P;
  const puppet = { group: new THREE.Group() };
  P = { slot, puppet, track: makePoseTrack(), fx: makePartnerFx(), built: false, picksKey: '', hero: 'jedi', playing: false, world: '', room: '', roomScope: '', tag: null,
        want: { pos: new THREE.Vector3(), yaw: 0, ap: 0 } };
  /* this partner in the players list: `pos` is where the puppet stands on this screen, so what enemies chase is what
     you see them chase */
  P.mate = { id: 'partner' + slot, slot, local: false, name: nameOf(slot), pos: puppet.group.position, vel: new THREE.Vector3(), down: false, here: false, away: false };
  addHeroReviver(() => standing(P));
  addReviverSource(() => standing(P) ? { kind: 'partner', pos: puppet.group.position, hitAt: null, trooper: P.hero === 'trooper', slot: P.slot } : null);
  partners.set(slot, P); bringRest();   // (all the new man could put on: they may come in any of it)
  return P;
}
// (a partner whose clothes were still on their way is built anew once they are here)
document.addEventListener('new-man', () => { for (const P of partners.values()) if (P.puppet.lacks && isHere(lookOf(P.picks))) build(P, P.picks, P.hero); });

function build(P, picks, heroName){
  const { puppet } = P;
  if (puppet.vis){ puppet.group.remove(puppet.vis); disposeTree(puppet.vis); }
  puppet.group.add(buildHeroModel(puppet, lookOf(picks), heroOf(heroName), { own: true }));   // (their own hero's outfit alone: a new one is built when they switch)
  if (puppet.man) bringRest(lookOf(picks));   // (all that this body could put on)
  P.picksKey = keyOf(picks); P.picks = picks; P.farShadow = false;   // (fresh meshes cast again: farShadow below)
  P.track.to = P.track.from = null;   // a fresh rig: the next pose snaps on
  dress(P, heroName);
  slim(puppet, { partner: P.hero });   // the outfit merged, the other heroes' gone: far fewer draws (player/model/slim.js)
  if (!P.built){ scene.add(engine(puppet.group, 'jetpack', { bus: 'sfx', power: () => P.hero === 'mando' && puppet.jetGlow ? puppet.jetGlow[0].material.opacity : 0 })); P.built = true; }   // (their jetpack, while it burns)
}

/* show only the parts of the chosen hero (the same switch player/hero.js makes for the local player); which weapon is
   out, and where, comes with every pose */
const heroOf = (h) => h === 'mando' || h === 'trooper' ? h : 'jedi';
function dress(P, heroName){
  const { puppet } = P;
  P.hero = heroOf(heroName);
  P.mate.hero = P.hero;   // (which hero they play: the duel bubble reads it, enemies/bubble.js)
  const mando = P.hero === 'mando', trooper = P.hero === 'trooper', gunner = mando || trooper;
  for (const m of puppet.mandoParts) m.visible = mando;
  for (const m of puppet.trooperParts || []) m.visible = trooper;   // (the ARC trooper's armour: player/model/trooper.js)
  for (const m of puppet.headBare) m.visible = !gunner;
  puppet.rig.skirt.visible = !gunner;
  puppet.saberHand.visible = !gunner;
}

// their picked name, else "PARTNER" with one other player, "PLAYER 3" and so on with more (net/names.js)
const who = (P) => hasName(P.slot) || partners.size > 1 ? nameOf(P.slot) : 'PARTNER';
const label = (P) => who(P) + (P.mate.card ? ' · ' + P.mate.card.n + (P.mate.card.c ? ' · ' + P.mate.card.c : '') : '');   // and their rank (game/profile.js), with the crest's level past the top one
// the tag's words, their crest drawn before them (ui/crest.js)
function writeTag(P, text){
  const c = P.mate.card, key = text + '|' + (c ? c.h + c.c : '');
  if (P.tagKey === key) return;
  P.tagKey = key; P.tag.textContent = text;
  if (c && c.c && !P.mate.down) P.tag.insertAdjacentHTML('afterbegin', crestSvg(c.h, c.c));
}
function nameTag(P){
  if (P.tag) return P.tag;
  P.tag = document.createElement('div');
  P.tag.className = 'partnertag'; P.tagKey = ''; writeTag(P, label(P));
  document.getElementById('hud').appendChild(P.tag);
  return P.tag;
}

// a standing partner can get you up when you go down, and earns you a second chance each wave (game/revive.js)
const standing = (P) => P.mate.here && !P.mate.down;
const anyStanding = () => { for (const P of partners.values()) if (standing(P)) return true; return false; };
addTeamStanding(() => G.mode === 'play' && anyStanding());   // a fallen hero stays OUT, not finished, while a teammate is up (game/revive.js)
let reviveWave = -1;
function coopRevives(){
  const up = anyStanding();
  G.coopRevive = up && G.mode === 'play';   // keeps the revive channel running when the squad isn't
  if (!up || G.mode !== 'play') return;
  const key = G.endless ? G.endlessWave : G.levelIdx * 100 + G.wave;
  if (G.reviveLeft == null || key !== reviveWave){ reviveWave = key; refill(); }
}

on('hello', (m) => { setName(m.from || 0, m.name); setDevice(m.from || 0, m.dv); const P = partnerOf(m.from || 0); P.mate.name = nameOf(P.slot); hearCard(P, m.rk); build(P, m.picks, m.hero); addPlayer(P.mate); });
// each player's PROFILE CARD (game/profile.js profileCard: hero, rank, lean), with their hello and now and then after:
// shown on their name tag, and kept on their entry for whatever reads the room (the hub, partnerCards)
function hearCard(P, c){ if (c !== undefined) P.mate.card = cleanCard(c); }
// where each partner is (their worldKey: 'hub:hall', 'survival:0'...), for the temple's map (ui/hub-ui.js) and the co-op panel
// the host's hero, as a guest's browser last heard it (null before the host's hello): the hub the party meets in (game/hub.js)
// any partner's hero, as last heard (null before their hello): the waiting screen's roster (ui/waiting.js)
export const partnerSix = (slot) => { const P = partners.get(slot); return !!(P && P.built && P.hero === 'jedi' && P.picks && P.picks.as === 'six'); };   // (Six, on the Jedi's body: state.js asSix)
export const partnerHero = (slot) => { const P = partners.get(slot); return P && P.built ? P.hero : null; };
export const hostHero = () => { const P = partners.get(0); return P && P.built ? P.hero : null; };
export const partnerWorlds = () => [...partners.values()].filter(P => P.built && P.playing).map(P => ({ slot: P.slot, name: who(P), world: P.world, room: P.room, roomScope: P.roomScope }));
export const partnerCards = () => [...partners.values()].map(P => ({ slot: P.slot, name: nameOf(P.slot), card: P.mate.card || null }));
on('s', (m) => {
  const P = partnerOf(m.from || 0), { want, mate, puppet, track } = P;
  const loc = poseLocation(m);
  if (!loc.compatible){ P.playing = false; P.world = loc.world; P.room = loc.room; P.roomScope = loc.roomScope; puppet.group.visible = false; mate.here = false; if (P.tag) P.tag.style.display = 'none'; return; }
  if (m.name !== undefined){ setName(P.slot, m.name); mate.name = nameOf(P.slot); }
  hearCard(P, m.rk);
  if (!P.built) build(P, m.picks, m.hero);
  if (m.picks && keyOf(m.picks) !== P.picksKey) build(P, m.picks, m.hero);
  if (heroOf(m.hero) !== P.hero) build(P, m.picks || P.picks, m.hero);   // (rebuilt for the new hero: a slimmed puppet carries only its own outfit)
  addPlayer(mate);
  // Entering/leaving the linked scene switches coordinate systems. Snap only
  // then, not as the partner walks across a physical interior corridor.
  const changedFrame = linkedFrameChanged(P.world, loc.world);
  if (changedFrame){ P.hold = null; P.feet = null; }
  if (!P.playing || changedFrame) puppet.group.position.set(m.x, m.y, m.z);   // first sight, or back from the menu: snap
  // (held on a cutscene mark: what they send from before they got there doesn't drag them back across the set)
  const held = P.hold && performance.now() < P.hold.until && Math.hypot(m.x - P.hold.x, m.z - P.hold.z) > 0.6;
  if (P.hold && !held) P.hold = null;
  if (!held){ want.pos.set(m.x, m.y, m.z); want.yaw = m.yaw; }
  if (!held) rideHeard(P, m.rb);   // on a speeder (net/partner-bike.js)
  want.ap = +m.ap || 0;
  mate.vel.set(m.vx || 0, 0, m.vz || 0);
  mate.knocked = Array.isArray(m.kb) ? { x: +m.kb[0] || 0, z: +m.kb[1] || 0 } : null;
  mate.down = !!m.down;
  mate.mando = m.hero === 'mando'; mate.trooper = m.hero === 'trooper';   // the ARC trooper: foes fight them the cover fight (enemies/coverfight.js)
  mate.cover = Array.isArray(m.cv) ? { nx: m.cv[0], nz: m.cv[1], low: !!m.cv[2], top: m.cv[3], hidden: !!m.cv[4] } : null;
  mate.line = Array.isArray(m.ln) ? m.ln : null; mate.puppet = puppet;   // hung from the high line, or on its winch: where the line goes (game/routes/highline.js)
  mate.bounding = !!m.bn;   // running from cover to cover: the host's squad covers them too (allies/squad.js)
  mate.fighting = !!m.fg;
  mate.away = !!m.pz;
  P.dn = m.dn || null;   // down and waiting to be got up: [progress %, seconds left, someone is at it]
  P.playing = !!m.play; P.world = loc.world; P.room = loc.room; P.roomScope = loc.roomScope;
  if (m.pose) pushPose(track, puppet, m.pose, performance.now());
  P.fx.cur = m.fx || null; P.fx.curAt = performance.now();
});
// a player came in: say hello to them (the host's hello reaches every guest, and each guest's reaches the host and, through it, the rest)
on('open', () => { sent = 0; send({ t: 'hello', hero: G.hero, picks: packPicks(wornPicks(loadPicks())), name: savedName(), rk: profileCard(), dv: myDevice() }); });
function leaves(slot){
  const P = partners.get(slot);
  if (!P) return;
  dropPartner(P); removePlayer(P.mate); forgetName(slot);
}
on('closed', (slot) => { if (slot < 0) for (const k of [...partners.keys()]) leaves(k); else leaves(slot); });
on('bye', (m) => leaves(m.slot));   // another guest left (the host tells the rest)

// this hero's cover, for the message: [nx, nz, low, top, hidden] or undefined
function coverOut(){ const v = coverInfo(); return v ? [+v.nx.toFixed(2), +v.nz.toFixed(2), v.low ? 1 : 0, +v.top.toFixed(2), v.hidden ? 1 : 0] : undefined; }
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export function updateCoop(dt){
  if (connected()){
    sendEvery(NET.sendMs, () => {
      const p = playerPos();
      const m = { t: 's', x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), yaw: +player.group.rotation.y.toFixed(3),
        vx: +(player.moveVel.x + player.vel.x).toFixed(2), vz: +(player.moveVel.z + player.vel.z).toFixed(2),
        hero: G.hero, play: G.mode === 'play', down: !!player.downed || G.mode === 'dead', w: worldKey(), ...linkedPoseRoom(G),
        kb: G.gt - (player.lastHurt ?? -9) < 0.5 ? [+player.moveVel.x.toFixed(2), +player.moveVel.z.toFixed(2)] : undefined,   // just hit: how much of that is their own doing (enemies/ways/choir.js)
        pz: G.paused || G.skillSelect ? 1 : 0,   // in a menu: foes leave them be (player/players.js huntable), and their tag says so
        ap: +heroAim().dir.y.toFixed(3),   // the aim's pitch (sine, + up): where their powers point up or down (player/aim.js)
        cv: coverOut(),                      // the ARC trooper's cover: the host's foes aim and flank by it (trooper/cover.js)
        bn: bounding() ? 1 : undefined,
        fg: fighting() ? 1 : undefined,   // striking: the host's foes give them room to swing (enemies/heroroom.js)
        ln: player.ride && player.ride.line ? [+player.ride.line.x.toFixed(2), +player.ride.line.y.toFixed(2), +player.ride.line.z.toFixed(2), player.ride.kind === 'line' ? 1 : 0] : undefined,
        rb: rideOut(),   // the speeder under them, and where on the road
        pose: player.rig ? readPose(player) : null, fx: fxOut() };
      const dn = heroDownState();   // down: how far along getting this hero up is, and how long they have (game/revive.js)
      if (dn) m.dn = [Math.round(dn.prog * 100), dn.out ? -1 : +dn.left.toFixed(1), dn.by ? 1 : 0];   // (-1: OUT, no clock)
      if (sent++ % NET.picksEvery === 0){ m.picks = packPicks(wornPicks(loadPicks())); m.name = savedName(); m.rk = profileCard(); }   // (the picks as worn: the partner builds them as they come)
      return m;
    });
  }
  coopRevives();
  for (const P of partners.values()) stepPartner(P, dt);
}

/* the partner's footfalls, read off their posed ankles (their gait runs on their own screen): a foot that was moving
   and now stands still near the floor has just come down */
const _ank = new THREE.Vector3();
function partnerSteps(P, dt){
  const R = P.puppet.rig, g = P.puppet.group;
  if (!R || !(dt > 0)) return;
  const F = P.feet || (P.feet = { prev: [new THREE.Vector3(), new THREE.Vector3()], v: [0, 0], init: false, gp: g.position.clone() });
  const speed = Math.hypot(g.position.x - F.gp.x, g.position.z - F.gp.z) / dt; F.gp.copy(g.position);
  [R.legL, R.legR].forEach((L, i) => {
    L.ank.getWorldPosition(_ank);
    const v = F.init ? _ank.distanceTo(F.prev[i]) / dt : 0;
    if (F.init && F.v[i] > 2 && v < 0.8 && _ank.y < g.position.y + 0.25) footDust(_ank.clone().setY(g.position.y), speed, 1, g.rotation.y);
    F.v[i] = v; F.prev[i].copy(_ank);
  });
  F.init = true;
}

const NO_EFFORT = {};
function stepPartner(P, dt){
  const { puppet, mate, want, track } = P;
  const here = worldKey(), show = peerVisible(here, P.world, P.built, connected(), P.playing, G.mode);
  const tagHere = peerTagHere(here, roomWorldKey(), P.roomScope); // no floating tags through the next wing's wall
  puppet.group.visible = show;
  mate.here = show && G.mode === 'play' && P.world === here;
  if (P.tag) P.tag.style.display = show && tagHere ? 'block' : 'none';
  updatePartnerFx(P.fx, dt, puppet.group, show, puppet, mate.vel);
  downMarks(P, show && tagHere);
  if (!show){ stepPartnerBike(P, false, dt); return; }
  const g = puppet.group;
  g.position.x = damp(g.position.x, want.pos.x, 14, dt);
  g.position.y = damp(g.position.y, want.pos.y, 14, dt);
  g.position.z = damp(g.position.z, want.pos.z, 14, dt);
  g.rotation.y += angDiff(g.rotation.y, want.yaw) * (1 - Math.exp(-14 * dt));
  stepPose(track, puppet, performance.now());
  stepPartnerBike(P, true, dt);
  farShadow(P, P.puppet.group);   // far off, no shadow (each one is some eighty more draws in the shadow pass: engine/far-shadow.js)
  puppet.astride = !!P.rb || ownRidden(P);   // (in the saddle his robe lies on it: player/model/newman/man.js)
  stepCloth(puppet, dt, g.position.y + 0.02, camera, qualityLevel() === 'low');   // their robe and cape swing here too, after the pose (less of it far off, and on LOW, the tier weak machines end up on)
  wearFace(puppet, puppet.mug, dt); express(puppet, dt, NO_EFFORT);   // their face in a cutscene
  blink(puppet, dt); holdHands(puppet, dt);   // and they blink, and their hands close on what they hold (model/life.js)
  if (!P.rb && !ownRidden(P)) partnerSteps(P, dt);   // and their feet kick up dust at a run (fx/footdust.js)
  // the name tag follows the head on screen
  if (!tagHere) return;
  const t = nameTag(P);
  if (P.chip && P.chip.style.display !== 'none'){ t.style.display = 'none'; return; }   // down: the chip says it instead
  // (written only when it changes: three tags rewritten every frame kept a phone's layout busy)
  const text = mate.down ? who(P) + ' IS OUT' : mate.away ? who(P) + ' · PAUSED' : label(P);
  writeTag(P, text);
  const v = _tagAt.set(g.position.x, g.position.y + 2.6, g.position.z).project(camera);
  if (v.z > 1){ t.style.display = 'none'; return; }
  const left = Math.round((v.x * 0.5 + 0.5) * innerWidth) + 'px', top = Math.round((-v.y * 0.5 + 0.5) * innerHeight) + 'px';
  if (t.style.left !== left) t.style.left = left;
  if (t.style.top !== top) t.style.top = top;
}
const _tagAt = new THREE.Vector3();
/* A PARTNER DOWN — the moment they drop, a banner and a sound; while they wait to be got up, the revive ring under them
   fills as someone gets them up, and a chip over them (pinned to the screen edge with an arrow when they're off-screen
   or behind you) says how long they have left and how far it is to them */
function downMarks(P, show){
  const { mate, puppet } = P, g = puppet.group;
  const waiting = show && mate.here && mate.down && !!P.dn;
  if (waiting && !P.wasDown && G.mode === 'play'){
    showBanner('', who(P) + ' IS DOWN · GET THEM UP', 2.4);
    S.reward(0);
  }
  P.wasDown = waiting;
  if (!waiting){
    if (P.ring) P.ring.visible = false;
    hideChip(P.chip);
    return;
  }
  const [prog, left, by] = P.dn;
  if (!P.ring) P.ring = marker(0xff5a4a);
  P.ring.visible = true;
  P.ring.position.set(g.position.x, Math.max(0.05, g.position.y + 0.05), g.position.z);
  P.ring.userData.fill.scale.setScalar(Math.max(0.001, prog / 100));
  P.ring.children[0].material.opacity = 0.55 + Math.sin(G.gt * 6) * 0.3;
  if (!P.chip) P.chip = makeChip('down');
  const pp = playerPos(), d = Math.hypot(g.position.x - pp.x, g.position.z - pp.z);
  _head.set(g.position.x, g.position.y + 2.2, g.position.z);
  const out = !(left >= 0);   // OUT (game/revive.js): no clock, they rise once the fight is over
  placeChip(P.chip, _head, by ? who(P) + ' · GETTING UP ' + prog + '%' : out ? who(P) + ' IS OUT · GET THEM UP' : who(P) + ' DOWN · ' + left.toFixed(0) + 'S', d);
  P.chip.classList.toggle('urgent', !by && !out && left < 5);
}
const _head = new THREE.Vector3();

// for the co-op smoke test: is a partner on screen, posed from the network, and something enemies can go after?
const first = () => partners.values().next().value;
export const partnerShown = () => [...partners.values()].some(P => P.puppet.group.visible);
const infoOf = (P) => ({ slot: P.slot, shown: P.puppet.group.visible, here: P.mate.here, posed: !!P.track.to, hero: P.hero, down: P.mate.down, away: P.mate.away,
  dn: P.dn, ring: !!(P.ring && P.ring.visible), chip: !!(P.chip && P.chip.style.display !== 'none'),
  armR: P.puppet.rig ? P.puppet.rig.armR.sh.quaternion.toArray().map(n => +n.toFixed(3)) : null,
  hunters: enemies.filter(e => !e.dead && e.hero === P.mate).length,
  lit: P.puppet._litBits ?? null,   // their saber (1) and Darksaber (2) lit, as their pose says (net/pose.js)
  moved: P.fx.moves ? P.fx.moves.seen : 0, dust: billowsLive() });   // the last push or landing of theirs drawn here (net/partner-moves.js), and the puffs of dust in the air
export const partnerRide = () => { const P = first(); return P && P.rb || P.own || null; };   // their word of their speeder (net/partner-bike.js)
export const partnerInfo = () => {
  const P = first();
  return { ...(P ? infoOf(P) : { shown: false, here: false, posed: false, hero: 'jedi', armR: null, hunters: 0 }), all: [...partners.values()].map(infoOf) };
};
// the partner's puppet (net/foefire.js draws their powers from it)
export const partnerPuppet = (slot) => { const P = partners.get(slot || 0); return P ? P.puppet : null; };
// the aim of a partner: the unit direction their powers point, pitch included (a thrown saber, the flame, lightning)
export function partnerAim(out = new THREE.Vector3(), slot = 0){
  const P = partners.get(slot), w = P ? P.want : { ap: 0, yaw: 0 };
  const y = Math.max(-1, Math.min(1, w.ap)), h = Math.sqrt(1 - y * y);
  return out.set(Math.sin(w.yaw) * h, y, Math.cos(w.yaw) * h);
}
// the hero object of a partner by seat (who a foe is going after)
export const partnerMate = (slot) => { const P = partners.get(slot); return P ? P.mate : null; };
// for the squad (allies/squad.js via net/squad.js): where a partner stands and faces, and whether they're down, or null.
// Told a seat, that player; else a downed partner first, then any who is here
export function partnerSpot(slot){
  const spot = (P) => P && P.mate.here ? { pos: P.puppet.group.position, yaw: P.want.yaw, down: P.mate.down } : null;
  if (slot) return spot(partners.get(slot));
  let any = null;
  for (const P of partners.values()){ const s = spot(P); if (s && s.down) return s; if (s && !any) any = s; }
  return any;
}
/* A CUTSCENE'S MARKS (game/blocking.js): a partner shown standing on their mark the moment a scene starts, before their
   own screen has put them there and said so (a second or so at most), so nobody slides into place in the first shot */
export function holdPartner(slot, x, y, z, yaw){
  const P = partners.get(slot);
  if (!P || !P.mate.here || P.mate.down) return;
  P.hold = { x, z, until: performance.now() + 2500 };
  P.want.pos.set(x, y, z); P.want.yaw = yaw;
  P.puppet.group.position.set(x, y, z); P.puppet.group.rotation.y = yaw;
}
export function releasePartners(){ for (const P of partners.values()) P.hold = null; }
// the partners standing in this fight on this screen: { slot, pos } (down ones stay where they fell)
export const partnerStand = () => [...partners.values()].filter(P => P.mate.here && !P.mate.down).map(P => ({ slot: P.slot, pos: P.puppet.group.position, yaw: P.puppet.group.rotation.y, name: who(P), roomScope: P.roomScope,
  hero: P.hero, away: P.mate.away, ride: ownRidden(P), group: P.puppet.group }));   // (hero, away, group: the team-up moves read them, game/teamup.js)
export function dropPartner(P){ P.puppet.group.visible = false; P.playing = false; P.mate.here = false; P.dn = null; if (P.tag) P.tag.style.display = 'none'; downMarks(P, false); stepPartnerBike(P, false, 0); }
on('status', (n) => { if (n.status !== 'connected'){ for (const P of partners.values()){ dropPartner(P); removePlayer(P.mate); } forgetAll(); } });

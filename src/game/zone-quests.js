// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE OPEN ZONE'S PEOPLE (data/zone-jedha.js QUESTS): somebody in the streets who needs a hand, and somebody caught in a
// moment that tests which way you lean. Walk up to one and tap F.
//
//   · A QUEST: they say what they need on the comms strip, and it begins (one at a time). Its steps are on the HUD and
//     the compass points the way: walk somewhere, tap F at a few things (lamps to light, a box to carry), beat the foes
//     waiting somewhere, then back to whoever asked. Done, it counts as a side mission won (game/profile.js noteSideWon:
//     rank XP, the saber builder's side-mission parts), and its light-or-dark choice is asked, once (game/alignment.js).
//   · A CHASE (a `chase` step, game/zone-chase.js): somebody bolts through the districts, shutting styled gates behind
//     them; run them down, and the quest's next step (its fight) is fought where they're caught.
//   · A TRAIL (a `trail` step, game/salt-trail.js): somebody's line across the salt, read and followed to where it went.
//     Or somebody else's, brushed out (`wipe`); or one of your own (`lay`), and what comes down it (`spring`, game/salt-crust.js).
//   · A CLONE TALKED DOWN (a `sway` step: beaten, he kneels, and somebody tells him it is over), and a road held while people LEAVE by it: Kesh.
//   · A MOMENT: no steps, only the choice, asked there and then.
//   Your profile keeps what you've done (game/profile.js noteZone 'quests'), so a giver thanks you on a later visit.
//
// CO-OP: the party shares one quest at a time and the host keeps it: a guest's F at a giver or a lamp is sent to the
// host, the host's quest (its step, what's been taken) is sent to every guest, and every hero's walking counts for a
// `go`. The host sends the foes (game/zone-fights.js). When it's done, each screen counts it on its own profile and asks
// its own choice (its own meter). A moment is each player's own.

import * as THREE from 'three';
import { G, shared, enemies, player } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { stepFigure } from './cast.js';
import { soon, placed, local } from './soon.js';
import { groundAt } from '../world/collision.js';
import { navNearestOpen } from '../enemies/nav.js';
import { onInteract, INTERACT_KEY } from './interact.js';
import { pad, inputKeys } from '../engine/gamepad.js';
import { comms } from './story.js';
import { askChoice } from './campaign.js';
import { sideChoice, sideChoiceDue } from './alignment.js';
import { noteSideWon, noteZone, zoneMemo, paidWord } from './profile.js';
import { sendQuestFoes, sendHunters } from './zone-fights.js';
import { startChase, stopChase, updateChaseHost, updateChaseGuest, chaseEnd, chaseStatus, chaseMarks } from './zone-chase.js';
import { startTrail, stopTrail, updateTrail, trailStatus, trailMarks, wipedShare, TRAIL_TUNE, startLay, stopLay, updateLay, layStatus, layMarks } from './salt-trail.js';
import { startSpring, stopSpring, updateSpring, springDone, springLeft, springCome, crustGoes, crustEnd, crustHoles, crustAs } from './salt-crust.js';
import { towing } from '../speeder/free.js';
import { riding } from '../speeder/state.js';
import { partnerStand } from '../net/partner.js';
import { net, on, send, connected } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { S, sfx } from '../audio/sfx.js';
import { V3 } from '../utils.js';
import { qualityLevel } from '../engine/quality.js';
import { ZONE_WORLDS } from '../data/worlds.js';
import { prints } from '../world/zones/tython-look.js';
import { isBeast } from '../data/beasts.js';
import { wrong } from '../beasts/brain.js';
import { players } from '../player/players.js';
import { offerWork, takeCall } from './handwork.js';
import { inWar } from './war.js';

export const QUEST_TUNE = {
  talk: 2.8,      // m: close enough to a giver to talk
  reach: 2.4,     // m: close enough to a thing to take it
  rile: 15,       // m: a `clear` step's beasts go for a hero this close
  wake: 34,       // m: a `clear` step's foes are there once a hero comes this close
  show: { low: 36, medium: 48, high: 56 },   // m: a giver further than this isn't drawn (by quality: phones draw fewer)
  live: { low: 16, medium: 26, high: 30 },   // m: ...and further than this stands still (its face, cloth and breath rest)
};
// A BOUNTY HUNT (game/bounty.js) shares the one place a quest has, its prompt, its line on the HUD and its marks; it fills this in
// Anything else F does in one zone alone (game/valley.js): { pick() -> { words, tap } or null, marks() }
export const EXTRAS = [];
// A `wild` STEP: a beast that can be ended two ways (game/valley.js fills these in). pull: a hero has hold of what hurts it
export const WILD_STEP = { pulled: () => {}, ended: () => {}, pull(){ const a = Q.act; if (!a) return; if (host()) freed(); else send({ t: 'zqf', id: a.id, i: a.i, k: -2 }); } };
// A `work` STEP: a spot worked by hand, F held. A place can take over what it says and how long it takes while the step runs:
// site(id, i, k, the spot as written) → that spot, changed (or null while it can't be worked)
// (quiet: a step's `quiet` spots can only be worked while nobody is after you: game/kheldar-con.js)
export const WORK_STEP = { quiet: () => true, site: (id, i, k, s) => s };
// A STEP OF A ZONE'S OWN KIND (game/kheldar-con.js): STEPS[kind] = { begin(step, act), step(dt, heroes, step, act) → done (the host asks),
// guest(dt, step, act), words(step, act) for the HUD, marks(step, act), end() }
export const STEPS = {};
export const HUNT = { on: () => false, pick: () => null, marks: () => [], hud: () => null };
// SOMEBODY WHO IS NOT TOWNSFOLK asks (giver.clone): a zone can bring its own bodies (game/kesh.js fills this in): (giver) -> what they wear, as a data/cast.js entry
export const BODY = { clone: null, dress: {} };   // (dress: giver.body, somebody the zone knows, by what they wear: game/kheldar.js, game/thane.js)
const Q = { quests: [], key: null, Z: null, life: null, level: null, people: [], things: [], act: null, near: null, shownKey: '', syncT: 0 };
let el = null;
const prompt = () => el || (el = document.getElementById('zoneqp'));
const sideId = (id) => 'zone:' + Q.key + ':' + id;
const questOf = (id) => Q.life && Q.quests.find(q => q.id === id);
// (a moment on a world of the war is each hero's own: the rest of what is done there is done for all of them, game/war.js)
const own = (q) => !!(q && q.moment && inWar(Q.key));
const done = (id) => { const q = questOf(id); return own(q) ? !sideChoiceDue(sideId(id), q.choice) : !!(Q.key && (zoneMemo(Q.key).quests || {})[id]); };
// a quest that waits till others are done: any `n` of `of`
const waits = (q) => !!q.needs && !done(q.id) && !(Q.act && Q.act.id === q.id) && q.needs.of.filter(done).length < q.needs.n;
const host = () => net.role !== 'guest' || !connected();   // (solo, or the host: this screen keeps the quest)
export const zoneQuest = () => Q.act ? { id: Q.act.id, i: Q.act.i, got: Q.act.got.slice(), at: Q.act.at || null } : null;   // (tests)
export function dropQuest(){ if (!Q.act || !host()) return; Q.act = null; showThings(); tell(); }   // (tests)
export const questStep = (id) => Q.act && Q.act.id === id ? { i: Q.act.i, got: Q.act.got } : null;
export const zoneGivers = () => Q.people.map(p => ({ id: p.q.id, x: p.x, y: p.y, z: p.z, done: done(p.q.id), waits: waits(p.q) }));   // (tests)

/* into a zone (game/zone.js startZone): its people stand where they stand; they're built as a hero first comes near */
export function startZoneQuests(key, Z){
  dropAll();
  Q.key = key; Q.Z = Z; Q.life = Z.life || null; Q.level = shared.arenaLevel; Q.act = null; Q.near = null; Q.shownKey = '';
  if (!Q.life) return;
  hookUp();
  const out = { x: 0, z: 0 };
  Q.quests = Z.life.quests.map(q => q.byHero ? { ...q, ...q.byHero[G.hero] } : q);   // (somebody who has something else to say to each hero)
  for (const q of Q.quests){
    if (q.mission) continue;   // (nobody asks for it: it begins as you land, beginQuest)
    const [x, z] = q.giver.at;
    if (q.giver.y || !navNearestOpen(x, z, 0, 6, out)){ out.x = x; out.z = z; }   // (y: up on something, where the ground's map does not reach)
    Q.people.push({ q, x: out.x, y: q.giver.y || 0, z: out.z, F: null, talkT: 0 });
  }
}
function dropAll(){
  for (const p of Q.people) if (p.F && p.F.g.parent) p.F.g.parent.remove(p.F.g);
  for (const t of Q.things) if (t.g.parent) t.g.parent.remove(t.g);
  Q.people = []; Q.things = []; Q.act = null; ownStep(null);
  stopChase(); stopTrail(); stopLay(); stopSpring(); towing(null);
}
export function stopZoneQuests(){ dropAll(); shared.questNear = false; Q.Z = null; Q.life = null; const e = prompt(); if (e) e.classList.remove('on'); Q.shownKey = ''; }

/* ---------------- the people ---------------- */
function* build(p){
  const g = p.q.giver, own = g.clone ? BODY.clone(g) : g.body ? BODY.dress[g.body] : null, root = shared.arenaGroup;
  const F = own ? yield* placed(g.name, own, root, p.x, p.y || groundAt(p.x, p.z, 3), p.z, g.face || 0)
    : yield* local({ kind: 'hero', as: 'jedi', look: { jedi: g.look } }, root, { x: p.x, y: groundAt(p.x, p.z, 3), z: p.z, face: g.face }, { seed: Math.round(Math.abs(p.x * 3 + p.z)) });
  if (F.g.position.x !== p.x || F.g.position.z !== p.z){ F.g.position.set(p.x, p.y, p.z); F.g.rotation.y = g.face || 0; }   // (gone elsewhere meanwhile: giver.where)
  return F;
}

/* ---------------- the things a step asks for: a lamp to light, a box to carry ---------------- */
const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c });
const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9a8a72, roughness: 0.95 });
function thing(step, at, k){
  const lamp = /LAMP/.test(step.name), tracks = step.look === 'tracks', g = new THREE.Group();
  if (tracks) return trail(step, at, k, g);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, lamp ? 1.1 : 0.7, 8), stoneMat);
  base.position.y = lamp ? 0.55 : 0.35; g.add(base);
  const orb = new THREE.Mesh(lamp ? new THREE.SphereGeometry(0.2, 10, 8) : new THREE.OctahedronGeometry(0.24), glowMat(lamp ? 0x6a5a44 : 0x8ad8ff));
  orb.position.y = lamp ? 1.28 : 0.98; g.add(orb);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 7, 8, 1, true), new THREE.MeshBasicMaterial({ color: lamp ? 0xffc070 : 0x8ad8ff, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 3.5; g.add(beam);
  const out = { x: 0, z: 0 };
  if (!navNearestOpen(at[0], at[1], 0, 5, out)){ out.x = at[0]; out.z = at[1]; }
  g.position.set(out.x, groundAt(out.x, out.z, 2), out.z);
  shared.arenaGroup.add(g);
  return { k, x: out.x, z: out.z, g, orb, beam, lamp, taken: false };
}
// prints to read in the ground: they stay there once they're read, and each points on to the next
function trail(step, at, k, g){
  const to = step.at[k + 1] || (questOf(Q.act.id).steps[Q.act.i + 1] || {}).at || at, a = Math.atan2(at[0] - to[0], at[1] - to[1]);
  g.add(prints((shared.arenaLevel && ZONE_WORLDS[Q.Z.level.layout] || {}).pal || {}, a, k === step.at.length - 1));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 7, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 3.5; g.add(beam); g.position.set(at[0], groundAt(at[0], at[1], 2), at[1]); shared.arenaGroup.add(g);
  return { k, x: at[0], z: at[1], g, orb: new THREE.Object3D(), beam, tracks: true, taken: false };
}
let running = null;   // (the zone's own kind of step that is on now)
function ownStep(s){ const now = s ? STEPS[s.kind] || null : null; if (running) running.end(); running = now; if (now) now.begin(s, Q.act); }
function showThings(){
  for (const t of Q.things) if (t.g.parent) t.g.parent.remove(t.g);
  Q.things = [];
  const a = Q.act, s = a && questOf(a.id).steps[a.i];
  if (s && s.kind === 'chase') startChase(a.id, s, host()); else stopChase();
  if (s && (s.kind === 'trail' || s.kind === 'wipe')) startTrail(s); else stopTrail();
  if (s && s.kind === 'lay') startLay(s); else stopLay();
  if (s && s.kind === 'spring'){ startSpring(s, s.fewer && done(s.fewer[0]) && host() ? s.fewer[1] : s.fleet, host()); for (const k of a.got) crustGoes(k); } else stopSpring();
  ownStep(s);
  if (!s || s.kind !== 'take') return;
  s.at.forEach((at, k) => { const t = thing(s, at, k); Q.things.push(t); if (a.got.includes(k)) mark(t, s); });
}
function mark(t, s){
  t.taken = true; t.beam.visible = false;
  if (t.tracks){ if (s.says && s.says[t.k]) comms({ who: s.name, say: s.says[t.k] }, { remote: true }); return; }
  if (s.says && s.says[t.k]) showBanner(s.name, s.says[t.k], 6);
  if (t.lamp) t.orb.material.color.setHex(0xffd890);   // lit, and it stays lit
  else t.g.visible = false;
}

/* ---------------- a quest's run ---------------- */
function begin(q){
  Q.act = { id: q.id, i: 0, got: [], foes: null };
  heard(q);
  enter();
  tell();
}
/* the mission of a zone that is one (data/remainder.js): the host's, and it can be played again */
export function beginQuest(id){ const q = questOf(id); if (q && host() && !Q.act) begin(q); }
// what the giver says as it begins (each screen its own)
function heard(q){
  if (q.mission){ showBanner(q.title, (q.steps[0] || {}).task || '', 3.4, { kicker: q.kicker }); return; }
  comms({ who: q.giver.name, say: q.ask }, { remote: true });
  showBanner(q.title, (q.steps[0] || {}).task || '', 2.6, { kicker: 'SIDE QUEST · ' + q.kicker });
  const p = Q.people.find(p => p.q === q); if (p) p.talkT = 4;
  S.reward && S.reward(1);
}
function enter(){ Q.act.foes = null; showThings(); }
function next(){
  const a = Q.act, q = questOf(a.id);
  if (q.steps[a.i].kind === 'spring') crustEnd();
  a.i++; a.got = [];
  if (a.i >= q.steps.length) return finish(q);
  enter();
  const s = q.steps[a.i];
  showBanner('', s.task, 2.0);
  sfx(660, 0.25, 'sine', 0.03, 990);
  tell();
}
function finish(q){
  const how = Q.act.how || null;
  Q.act = null; showThings();
  if (host() && connected()) send({ t: 'zqd', id: q.id, how });
  tell();
  complete(q, how);
}
// what the giver says after: a quest that could end two ways has thanks for each
const thanks = (q) => q.doneBy ? q.doneBy[Object.keys(q.doneBy).find(k => (zoneMemo(Q.key).deeds || {})[q.id + ':' + k]) || Object.keys(q.doneBy)[0]] : q.done;
// done, on this screen: counted on this hero's profile, thanked, and its choice asked (once)
function complete(q, how){
  noteZone(Q.key, 'quests', q.id); if (q.mission){ noteSideWon(sideId(q.id)); return; }   // (it has an ending of its own)
  if (how){
    if (!Object.keys(q.doneBy).some(k => (zoneMemo(Q.key).deeds || {})[q.id + ':' + k])) noteZone(Q.key, 'deeds', q.id + ':' + how);   // (a guest who has settled it in their own valley keeps how)
    WILD_STEP.ended(how);
  }
  const why = noteSideWon(sideId(q.id));
  const p = Q.people.find(p => p.q === q); if (p) p.talkT = 4;
  comms({ who: q.giver.name, say: thanks(q) }, { remote: true });
  if (how) setTimeout(() => { if (G.zone) showBanner('SIDE QUEST COMPLETE', q.title + ' · counts as a side mission', 2.8); }, 3400);
  else showBanner('SIDE QUEST COMPLETE', q.title + ' · counts as a side mission', 2.8);
  const at = playerPos(); if (why) floater(V3(at.x, at.y + 2.2, at.z), paidWord(why), '#ffd24a');
  S.reward && S.reward(1);
  if (q.choice && sideChoiceDue(sideId(q.id), q.choice)) setTimeout(() => ask(q), 2200);
}
function ask(q){
  if (!G.zone || G.mode !== 'play') return;
  askChoice({ kicker: 'SIDE QUEST · A CHOICE', title: q.choice.title, lines: q.choice.lines, who: q.giver.name, options: q.choice.options, hint: 'It is asked once.', sided: true },
    (k) => { sideChoice(sideId(q.id), q.choice, k); const o = q.choice.options.find(o => o.key === k); if (o) showBanner('', o.line, 3.2); }, true);
}
// a moment: the choice, there and then
function moment(q){
  const p = Q.people.find(p => p.q === q); if (p) p.talkT = 3;
  askChoice({ kicker: q.kicker, title: q.choice.title, lines: [q.ask, ...q.choice.lines], who: q.giver.name, options: q.choice.options, hint: 'It is asked once.', sided: true },
    (k) => {
      sideChoice(sideId(q.id), q.choice, k); noteZone(Q.key, own(q) ? 'moments' : 'quests', q.id);
      const o = q.choice.options.find(o => o.key === k); if (o) showBanner('', o.line, 3.2);
    }, true);
}

/* ---------------- F ---------------- */
// what F does here now: { kind: 'giver' | 'thing', p | t }
function pick(){
  if (G.paused || G.skillSelect || G.cutscene || player.downed || !Q.life) return null;
  const me = playerPos(), hunt = HUNT.pick();
  if (hunt) return { kind: 'hunt', ...hunt };
  for (const t of Q.things) if (!t.taken && Math.hypot(t.x - me.x, t.z - me.z) < QUEST_TUNE.reach) return { kind: 'thing', t };
  for (const X of EXTRAS){ const x = X.pick(); if (x) return { kind: 'extra', ...x }; }
  let best = null, bd = QUEST_TUNE.talk;
  for (const p of Q.people){ const d = Math.hypot(p.x - me.x, p.z - me.z) + (p.y && Math.abs(me.y - p.y) > 2.4 ? 99 : 0); if (d < bd){ bd = d; best = p; } }
  return best ? { kind: 'giver', p: best } : null;
}
function words(n){
  if (n.kind === 'hunt' || n.kind === 'extra') return n.words;
  if (n.kind === 'thing'){ const s = questOf(Q.act.id).steps[Q.act.i]; return s.verb || 'TAKE IT'; }
  const q = n.p.q;
  if (q.moment) return done(q.id) ? 'TALK' : 'A MOMENT · ' + q.title;
  if (Q.act && Q.act.id === q.id) return questOf(q.id).steps[Q.act.i].kind === 'back' ? 'TELL THEM IT\'S DONE' : 'TALK';
  if (Q.act || HUNT.on() || waits(q)) return 'TALK';
  return done(q.id) ? 'TALK' : 'SIDE QUEST · ' + q.title;
}
// a tap on this screen: the host's acts on it, a guest's asks the host
function tap(n){
  if (n.kind === 'hunt' || n.kind === 'extra') return n.tap();
  if (n.kind === 'thing'){ if (host()) took(n.t.k); else send({ t: 'zqf', id: Q.act.id, i: Q.act.i, k: n.t.k }); return; }
  const q = n.p.q;
  if (q.moment){
    if (!done(q.id) && sideChoiceDue(sideId(q.id), q.choice)) return moment(q);
    return chat(n.p, q.ask);
  }
  if (Q.act && Q.act.id === q.id){
    if (questOf(q.id).steps[Q.act.i].kind !== 'back') return chat(n.p, (questOf(q.id).steps[Q.act.i] || {}).task + '.');
    if (host()) next(); else send({ t: 'zqf', id: q.id, i: Q.act.i, k: -1 });
    return;
  }
  const later = done(q.id) && q.giver.later; if (later && done(later.quest)) return chat(n.p, later.say[(n.p.n = (n.p.n || 0) + 1) % later.say.length]);   // (once the last of them is done, they have something else to say)
  const small = q.giver.small, aside = () => small[(n.p.n = (n.p.n || 0) + 1) % small.length];   // (what they say with nothing to ask)
  if (waits(q)) return chat(n.p, small && n.p.n % 2 === 0 ? aside() : (n.p.n = (n.p.n || 0) + 1, q.needs.until));
  if (small && (Q.act || HUNT.on())) return chat(n.p, aside());
  if (Q.act || HUNT.on()) return chat(n.p, 'Come back when you are free, traveller. Somebody else needs you first.');
  if (done(q.id) && host()) return chat(n.p, thanks(q));
  if (host()) begin(q); else send({ t: 'zqf', id: q.id, i: -1, k: -1 });
}
function chat(p, line){ p.talkT = 3; comms({ who: p.q.giver.name, say: line }, { remote: true, front: true }); }
function took(k){
  const a = Q.act, s = a && questOf(a.id).steps[a.i];
  if (!s || (s.kind !== 'take' && s.kind !== 'work') || a.got.includes(k) || k < 0 || k >= s.at.length) return;
  a.got.push(k);
  const t = Q.things.find(t => t.k === k);
  if (t){ mark(t, s); burst(V3(t.x, t.g.position.y + 1.2, t.z), t.lamp ? 0xffd890 : 0x8ad8ff, 18, 3, 3, 0.7); }
  S.reward && S.reward(1);
  if (a.got.length >= s.at.length) next();
  else if (s.kind === 'work') tell();
  else { if (!s.says) showBanner('', s.task + ' · ' + a.got.length + ' / ' + s.at.length, 1.4); tell(); }
}

let hooked = false;
function hookUp(){
  if (hooked) return; hooked = true;
  // (what is there now, not what was there when the last frame was drawn: a slow frame would lose the press)
  onInteract(() => { if (!G.zone || !Q.near || !(Q.near = pick())) return false; tap(Q.near); return true; }, () => !!G.zone && !!Q.near);
}

/* ---------------- co-op ---------------- */
// the host's quest, to every guest (on a change, and now and then for one who just came in)
function tell(){ if (net.role === 'host' && connected()) send({ t: 'zq', a: Q.act ? { id: Q.act.id, i: Q.act.i, got: Q.act.got, at: Q.act.at || null } : null, holes: crustHoles() }); }
on('zq', (m) => {
  if (net.role !== 'guest' || !G.zone || !Q.life) return;
  const a = m.a, was = Q.act, now = a && questOf(a.id) && questOf(a.id).steps[a.i];
  if (!(now && now.kind === 'spring') && !(was && questOf(was.id).steps[was.i].kind === 'spring')) crustAs(m.holes);   // (while they are going through, each is broken as it goes)
  if (!a){ if (was){ Q.act = null; showThings(); } return; }
  const q = questOf(a.id); if (!q) return;
  if (!was || was.id !== a.id){ Q.act = { id: a.id, i: a.i, got: [...a.got], foes: null, at: a.at || null }; heard(q); showThings(); return; }
  was.at = a.at || null;
  if (was.i !== a.i){ if (q.steps[was.i] && q.steps[was.i].kind === 'spring') crustEnd(); was.i = a.i; was.got = [...a.got]; showThings(); showBanner('', (q.steps[a.i] || {}).task || '', 2.0); return; }
  if (a.got.length !== was.got.length){ const s = q.steps[a.i]; if (s.kind === 'spring') for (const k of a.got) if (!was.got.includes(k)) crustGoes(k); was.got = [...a.got]; for (const t of Q.things) if (was.got.includes(t.k) && !t.taken) mark(t, s); }
});
on('zqd', (m) => { if (net.role !== 'guest' || !G.zone || !Q.life) return; const q = questOf(m.id); Q.act = null; showThings(); if (q) complete(q, m.how || null); });
on('zqf', (m) => {   // a guest's tap, at the host
  if (net.role !== 'host' || !G.zone || !Q.life) return;
  const q = questOf(m.id); if (!q || q.moment) return;
  if (m.i < 0){ if (!Q.act && !HUNT.on() && !waits(q)) begin(q); return; }
  if (!Q.act || Q.act.id !== m.id || Q.act.i !== m.i) return;
  const s = q.steps[m.i];
  if (s.kind === 'wild' && m.k === -2) freed();
  else if (s.kind === 'back' && m.k < 0) next();
  else if (s.kind === 'take' || s.kind === 'work') took(m.k);
});

/* ---------------- once a frame (game/zone.js updateZone) ---------------- */
export function updateZoneQuests(dt){
  const e = prompt();
  if (!G.zone || G.mode !== 'play' || !Q.life || shared.arenaLevel !== Q.level){ if (e && Q.shownKey){ e.classList.remove('on'); Q.shownKey = ''; } return; }
  const me = playerPos();
  // the people: built as a hero first comes near (a little each frame: game/soon.js), drawn only near, and turned to the hero who's close
  for (const p of Q.people) if (p.q.giver.where){ const w = p.q.giver.where(); if (w && (w.x !== p.x || w.y !== p.y || w.z !== p.z)){ Object.assign(p, { x: w.x, y: w.y, z: w.z }); if (p.F){ p.F.g.position.set(w.x, w.y, w.z); p.F.g.rotation.y = w.face; } else p.q.giver.face = w.face; } }   // (somebody who does not stay where they were met)
  const q = qualityLevel(), far = QUEST_TUNE.show[q] || QUEST_TUNE.show.medium, live = QUEST_TUNE.live[q] || QUEST_TUNE.live.medium;
  for (const p of Q.people){
    if (p.q.giver.voice) continue;   // (you only ever hear them)
    const d = Math.hypot(p.x - me.x, p.z - me.z);
    if (!soon(p, build, d, far)) continue;
    const F = p.F, show = d < far;
    F.g.visible = show;
    if (!show || dt <= 0) continue;
    p.talkT = Math.max(0, p.talkT - dt); F.talk = p.talkT > 0;
    F.look = d < 9 ? { x: me.x, z: me.z } : null;
    if (d < live) stepFigure(F, dt);
  }
  for (const t of Q.things) if (!t.taken) t.orb.rotation.y += dt * 1.6;
  if (dt > 0){ workSpots(); towing(Q.act && (questOf(Q.act.id).steps[Q.act.i] || {}).tow || null); }
  if (host() && Q.act && dt > 0) stepQuest(dt);
  else if (!host() && dt > 0){ if (running && Q.act) running.guest(dt, questOf(Q.act.id).steps[Q.act.i], Q.act); updateChaseGuest(dt); updateTrail(dt, players.filter(p => p.here).map(p => p.pos)); updateLay([{ x: me.x, z: me.z, ride: riding() }]); }
  if (host() && net.role === 'host' && connected() && (Q.syncT -= dt) <= 0){ Q.syncT = 2.5; tell(); }
  // the prompt
  Q.near = pick(); shared.questNear = !!Q.near;   // (F is theirs, not a call to your speeder: speeder/free.js)
  const words_ = Q.near ? words(Q.near) : '', key = Q.near ? words_ + (pad.active ? ':pad' : '') : '';
  if (e && key !== Q.shownKey){
    Q.shownKey = key;
    if (Q.near) e.innerHTML = '<kbd>' + inputKeys(INTERACT_KEY) + '</kbd><span>' + words_ + '</span>';
    e.classList.toggle('on', !!Q.near);
  }
}
export function worked(k){ const a = Q.act; if (!a) return; if (host()) took(k); else send({ t: 'zqf', id: a.id, i: a.i, k }); }
// a `work` step's spots, offered to the hero on this screen; whoever finishes one tells the host (as a tap on a thing does)
function workSpots(){
  const a = Q.act, s = a && questOf(a.id).steps[a.i]; if (!s || s.kind !== 'work' || G.cutscene || player.downed || (s.quiet && !WORK_STEP.quiet())) return;
  s.at.forEach((p, k) => {
    if (a.got.includes(k) || Q.act !== a) return; const id = 'zq:' + a.id + ':' + a.i + ':' + k, w = WORK_STEP.site(a.id, a.i, k, p); if (!w) return;
    if (takeCall(id)){ worked(k); return; }
    offerWork({ id, kind: 'hold', y: 0, own: true, ...w });
  });
}
// whoever of the party is nearest and on their feet, within r (the host asks)
export function nearestHero(at, r){
  let best = null, bd = r;
  for (const p of players){ if (!p.here || p.down) continue; const d = Math.hypot(p.pos.x - at.x, p.pos.z - at.z); if (d < bd){ bd = d; best = p; } }
  return best;
}
// the blade is out: the beast is let go, not beaten (game/valley.js)
function freed(){
  const a = Q.act, s = a && questOf(a.id).steps[a.i]; if (!s || s.kind !== 'wild' || !a.foes) return;
  const e = a.foes[0]; if (!e || e.dead || !enemies.includes(e)) return;
  a.how = 'calmed'; WILD_STEP.pulled(e); next();
}
// still in the fight: not down, and not a beast that has had enough and is running for it
const left = (id) => enemies.filter(e => e.zq === id && !e.dead && !e.quits);
// the host's (or a solo hero's) quest moves on: a place reached, the foes beaten
function stepQuest(dt){
  const a = Q.act, q = questOf(a.id), s = q.steps[a.i];
  const H = [playerPos(), ...(net.role === 'host' && connected() ? partnerStand().map(P => P.pos) : [])];
  const near = (at, r) => H.some(h => Math.hypot(h.x - at[0], h.z - at[1]) < r);
  if (STEPS[s.kind]){ if (STEPS[s.kind].step(dt, H, s, a)) next(); return; }
  if (s.kind === 'go'){ if (near(s.at, s.r || 6)) next(); return; }
  if (s.kind === 'trail'){ if (updateTrail(dt, H)) next(); return; }
  if (s.kind === 'wipe'){   // (and halfway along it, somebody comes to see where it went)
    if (updateTrail(dt, H)) return next();
    if (s.riders && !a.came && wipedShare() > TRAIL_TUNE.half){ a.came = true; const h = nearestHero({ x: H[0].x, z: H[0].z }, 1e9); if (h) sendHunters(s.riders, h.pos); }
    return;
  }
  if (s.kind === 'lay'){ if (updateLay([{ x: H[0].x, z: H[0].z, ride: riding() }, ...(H.length > 1 ? partnerStand().map(P => ({ x: P.pos.x, z: P.pos.z, ride: P.ride })) : [])])) next(); return; }
  if (s.kind === 'spring'){ if (updateSpring(dt, H, a.got)) tell(); if (springDone()){ a.end = (a.end || 0) + dt; if (a.end > 1.2) next(); } return; }
  if (s.kind === 'chase'){ if (updateChaseHost(dt)){ a.at = chaseEnd(); next(); } return; }   // (the fight after it is where it was caught)
  if (s.kind === 'wild'){
    if (!a.foes){ if (near(s.at, QUEST_TUNE.wake)){ a.foes = sendQuestFoes(a.id, [s.foe], s.at); a.foes[0].gentle = true; } return; }
    const e = a.foes[0]; if (e.dead){ a.how = 'killed'; next(); } else if (!enemies.includes(e)) a.foes = null;   // (gone some other way: another comes)
    return;
  }
  // `leave`: people walk out along a road (game/kesh-night.js) and band after band comes to stop them, each once the last is all but beaten
  if (s.kind === 'leave'){
    if (!a.foes){ if (near(s.at, s.wake || 40)){ a.foes = []; a.rest = 2; } return; }
    const still = left(a.id).length; if (still > (a.band >= s.bands.length ? 0 : 1)){ a.rest = s.rest || 3; return; } if ((a.rest -= dt) > 0) return;
    const k = a.band || 0; if (k > 0 && !a.got.includes(k - 1)){ a.got.push(k - 1); tell(); }
    if (k >= s.bands.length) return next();
    const b = s.bands[k], h = nearestHero({ x: s.at[0], z: s.at[1] }, 1e9); if (!h) return;
    a.foes = sendQuestFoes(a.id, b.less && done(s.fewer) ? b.less : b.foes, b.at); a.band = k + 1; a.rest = s.rest || 3; showBanner('', 'THE ONES WHO STILL BELIEVE · ' + (k + 1) + ' OF ' + s.bands.length, 2.2); return;
  }
  if (s.kind === 'clear' || s.kind === 'sway'){
    const at = a.at || s.at;
    if (!a.foes){ if (near(at, s.wake || QUEST_TUNE.wake)) a.foes = sendQuestFoes(a.id, s.foes, at, s.kind === 'sway'); return; }
    if (s.kind === 'sway' && a.foes.some(e => e.dead && !e.spared)) a.how = 'lost';
    if (!left(a.id).length){ if (s.kind === 'sway') a.how ||= 'home'; return next(); }
    for (const e of a.foes) if (isBeast(e) && !e.dead && !e.riled){ const h = nearestHero(e.group.position, QUEST_TUNE.rile); if (h) wrong(e, 'hero', h); }   // (it's their den: they don't wait to be hit)
  }
}

/* the HUD's line and the compass's marks (ui/hud.js, game/zone.js zoneMarks) */
export function zoneQuestHud(){
  const a = Q.act, q = a && questOf(a.id);
  if (!q) return HUNT.hud();
  const s = q.steps[a.i];
  if (s.kind === 'chase') return { kicker: 'SIDE QUEST · ' + q.kicker, title: q.title, status: (chaseStatus() || s.task.toUpperCase()) + ' · STEP ' + (a.i + 1) + ' / ' + q.steps.length };
  if (STEPS[s.kind]) return { kicker: q.mission ? q.kicker : 'SIDE QUEST · ' + q.kicker, title: q.title, status: (STEPS[s.kind].words(s, a) || s.task).toUpperCase() + ' · STEP ' + (a.i + 1) + ' / ' + q.steps.length };
  if (s.kind === 'lay' || s.kind === 'spring'){ const w = s.kind === 'lay' ? layStatus() : springCome() ? s.task.toUpperCase() + ' · ' + springLeft() + ' LEFT' : s.wait.toUpperCase(); return { kicker: 'SIDE QUEST · ' + q.kicker, title: q.title, status: w + ' · STEP ' + (a.i + 1) + ' / ' + q.steps.length }; }
  if (s.kind === 'trail' || s.kind === 'wipe') return { kicker: 'SIDE QUEST · ' + q.kicker, title: q.title, status: trailStatus() + ' · STEP ' + (a.i + 1) + ' / ' + q.steps.length };
  const n = s.kind === 'take' || (s.kind === 'work' && s.at.length > 1) ? ' · ' + a.got.length + ' / ' + s.at.length : s.kind === 'leave' && a.foes ? ' · ' + Math.min(s.bands.length, a.got.length + 1) + ' / ' + s.bands.length : (s.kind === 'clear' || s.kind === 'sway') && a.foes ? ' · ' + left(a.id).length + ' LEFT' : '';
  return { kicker: 'SIDE QUEST · ' + q.kicker, title: q.title, status: s.task.toUpperCase() + n + ' · STEP ' + (a.i + 1) + ' / ' + q.steps.length };
}
export function zoneQuestMarks(){
  const out = [...HUNT.marks(), ...EXTRAS.flatMap(X => X.marks())];
  if (!Q.life) return out;
  const a = Q.act, q = a && questOf(a.id), s = q && q.steps[a.i];
  if (s){
    if (s.kind === 'back'){ const p = Q.people.find(p => p.q === q); if (p) out.push({ x: p.x, z: p.z, kind: 'obj' }); }
    else if (s.kind === 'take'){ for (const t of Q.things) if (!t.taken) out.push({ x: t.x, z: t.z, kind: 'obj' }); }
    else if (s.kind === 'work') s.at.forEach((p, k) => { if (!a.got.includes(k)) out.push({ x: p.x, z: p.z, kind: 'obj' }); });
    else if (STEPS[s.kind]) out.push(...STEPS[s.kind].marks(s, a));
    else if (s.kind === 'chase') out.push(...chaseMarks());
    else if (s.kind === 'trail' || s.kind === 'wipe') out.push(...trailMarks());
    else if (s.kind === 'lay') out.push(...layMarks());
    else { const at = (s.kind === 'clear' && a.at) || s.at; out.push({ x: at[0], z: at[1], kind: 'obj' }); }
  }
  for (const p of Q.people) if (!done(p.q.id) && !waits(p.q) && (!a || a.id !== p.q.id)) out.push({ x: p.x, z: p.z, kind: 'spot', label: p.q.giver.name });
  return out;
}

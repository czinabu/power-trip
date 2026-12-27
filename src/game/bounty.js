// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A BOUNTY HUNT in an open zone (data/bounties.js has the names, the words and every number; data/bounty-spots.js the places):
//
//   · THE BOARD by the zone's gate offers three names. Take one (a hunt and a side quest share one place: one at a time).
//   · THE TRAIL: a witness who saw them, then tracks to follow, then the next clue: three in all, each telling one thing
//     about them (a coat, a head of hair, a build). The compass only names the first. (game/bounty-trail.js)
//   · THE CROWD: the last tracks end at a few people standing about, and one of them is yours. F picks somebody out, clues
//     or no clues. Right, and they stand there open-mouthed a moment; wrong, and they are off with a good start.
//   · THE RUN: a real foe, running (game/bounty-quarry.js): shoot them, pull them, jump on them. Catch them on the way and
//     they face you alone; let them get where they are going and there are friends waiting.
//   · ALIVE OR NOT: beaten, they kneel (game/alignment.js, as a duellist yields). F binds them, and they walk behind you to a
//     waystone, once past whoever comes to fetch them back. Or strike them down: quicker, darker, and it pays less.
//   Nothing in it can be failed. A fall wakes you at a waystone with the hunt as it was; put the name back at the board to stop.
//
// CO-OP: the party shares one hunt and the host keeps it, as with the side quests (game/zone-quests.js): a guest's F is sent
// to the host ('bhf'), the host's hunt goes to every guest ('bh'), and each screen deals the same hunt from its number
// (game/bounty-deal.js) and builds its own people. The target and whoever fights for them are the host's foes, like any
// other. Each player is paid on their own profile, and the light or the dark goes to whoever's hand it was.

import { G, shared } from '../state.js';
import { V3 } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { HUNT_TUNE as H, HUNT_WORDS, TRAITS, NOTHING, NOT_ME, TARGETS, targetById } from '../data/bounties.js';
import { HUNT_SPOTS } from '../data/bounty-spots.js';
import { districtAt } from '../data/zones.js';
import { WORTH } from '../data/payoff.js';
import { dealHunt, KINDS } from './bounty-deal.js';
import { person, stepPeople, dropPerson, crowdOf, buildBoard, stepBoard, dropBoard, buildThing, openThing, stepThing, dropThing, throwCoat, stepCoat, dropCoat } from './bounty-crowd.js';
import { layTrail, clearTrail, stepTrail, trailOn, trailInfo, trailMark } from './bounty-trail.js';
import { QUARRY, startQuarry, dropQuarry, stepQuarry, quarrySnap, quarryGuest, quarryInfo } from './bounty-quarry.js';
import { HUNT, zoneQuest } from './zone-quests.js';
import { askChoice } from './campaign.js';
import { noteBounty, bountyBest, paidWord } from './profile.js';
import { comms } from './story.js';
import { navNearestOpen } from '../enemies/nav.js';
import { net, on, send, connected } from '../net/session.js';
import { showBanner } from '../ui/banners.js';
import { floater } from '../fx/floaters.js';
import { burst } from '../fx/particles.js';
import { puff } from '../fx/ink.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { MUSIC } from '../audio/music.js';

// a: the hunt in hand, as it is sent · D: the same, dealt out · the rest is what this screen has built of it
const B = { key: null, Z: null, level: null, board: null, a: null, D: null, folk: [], crowd: [], things: [], coats: [], syncT: 0, welcomeT: 0 };
const host = () => net.role !== 'guest' || !connected();
const W = () => HUNT_WORDS[G.hero] || HUNT_WORDS.mando;
const near = (p, r) => { const m = playerPos(); return Math.hypot(p.x - m.x, p.z - m.z) < r; };
const traitWords = (a, D) => a.f.map(k => TRAITS[k][D.look[k]].nm);

/* ---------------- into a zone ---------------- */
export function startHunts(key, Z){
  clear();
  dropBoard(B.board);
  Object.assign(B, { key, Z, level: shared.arenaLevel, board: null, a: null, D: null, syncT: 0 });
  const S = HUNT_SPOTS[key]; if (!S) return;
  const o = { x: 0, z: 0 }; if (!navNearestOpen(...S.board.at, 0, 6, o)){ o.x = S.board.at[0]; o.z = S.board.at[1]; }
  B.board = buildBoard(o.x, o.z, S.board.face, W().tint);
  Object.assign(HUNT, { on: () => !!B.a, pick, marks, hud });
  // come from the covert's bounty board for this (ui/hub-ui.js): the names come up as you land
  if (shared.huntAsk){ shared.huntAsk = false; B.welcomeT = 2.4; }
}
function clear(){
  for (const p of [...B.folk, ...B.crowd]) dropPerson(p);
  for (const s of B.things) for (const t of s) dropThing(t);
  for (const c of B.coats) dropCoat(c);
  B.folk = []; B.crowd = []; B.things = []; B.coats = [];
  clearTrail(); dropQuarry();
  B.a = null; B.D = null;
}

/* ---------------- the board ---------------- */
// three names to choose from: the ones nobody has brought in alive first
function offers(){
  const list = TARGETS.filter(t => t.zone === B.key), best = (t) => bountyBest(t.id), n = list.reduce((s, t) => s + best(t), 0);
  return list.map((t, i) => ({ t, k: best(t) * 10 + (i + n) % list.length })).sort((a, b) => a.k - b.k).slice(0, 3).map(o => o.t);
}
const pays = (t) => { const b = bountyBest(t.id); return [WORTH[b > 1 ? 'bountyAliveAgain' : 'bountyAlive'], WORTH[b > 0 ? 'bountyAgain' : 'bounty']]; };
export function openBoard(){
  const w = W();
  if (B.a) return askChoice({ kicker: w.board, title: B.D.T.name, lines: ['You are already looking for them.'], who: w.from, hint: '',
    options: [{ key: 'on', label: 'KEEP LOOKING', line: 'They are still out there.' }, { key: 'back', label: 'PUT IT BACK', line: 'It goes up on the board again. Nothing is lost by it.' }] },
    (k) => { if (k === 'back') act('drop'); }, true);
  const list = offers();
  askChoice({ kicker: w.board, title: 'WHO ARE YOU LOOKING FOR?', lines: [w.pick], who: w.from, hint: 'One at a time. Nobody here is on a clock.',
    options: [...list.map(t => { const [al, de] = pays(t), b = bountyBest(t.id); return { key: t.id, label: t.name + (b > 1 ? '  ✓' : ''), line: t.wanted + ' Alive +' + al + ', dead +' + de + '.' }; }),
      { key: '', label: 'NOBODY TODAY', line: 'They will keep.' }] },
    (k) => { if (k) act('take', k); }, true);
}

/* ---------------- what F does here ---------------- */
// → { words, tap } for game/zone-quests.js, which owns the prompt and the key in a zone
function pick(){
  if (!B.board) return null;
  const a = B.a, D = B.D;
  if (a && (a.p === 'trail')){
    // the crowd first: it can be picked from at any time
    let best = null, bd = H.reach;
    for (const p of B.crowd){ if (!p.F || p.leave || a.w.includes(p.i)) continue; const m = playerPos(), d = Math.hypot(p.F.g.position.x - m.x, p.F.g.position.z - m.z); if (d < bd){ bd = d; best = p; } }
    if (best) return { words: 'THIS ONE', tap: () => act('accuse', best.i), id: 'c' + best.i };
    const c = D.clues[a.i];
    if (c && c.kind === 'search'){
      const k = c.things.findIndex((t, k) => !a.t.includes(k) && near(t, H.reach));
      if (k >= 0) return { words: c.verb, tap: () => act('turn', k), id: 't' + k };
    }
    for (let i = 0; i < 3; i++){
      const w = D.clues[i];
      if (w.kind !== 'ask' || i > a.i || !near(w, H.reach + 0.3)) continue;
      return i === a.i ? { words: 'ASK ABOUT ' + D.T.name, tap: () => act('ask', i), id: 'a' + i } : { words: 'TALK', tap: () => say(i), id: 'a' + i };
    }
  }
  if (near(B.board, 2.6)) return { words: a ? W().board + ' · ' + D.T.name : W().board, tap: () => {
    const q = zoneQuest();
    if (q) return showBanner('', 'Finish what you have promised somebody first.', 2.2);
    openBoard();
  }, id: 'b' };
  return null;
}
const say = (i) => { const c = B.D.clues[i], p = B.folk.find(p => p.i === i); if (p) p.talkT = 4; comms({ who: c.who, say: TRAITS[c.trait][B.D.look[c.trait]].say }, { remote: true, front: true }); };

/* ---------------- a move in the hunt: the host's own, or a guest's sent to it ---------------- */
function act(k, n){
  if (!host()) return void send({ t: 'bhf', k, n, i: B.a ? B.a.i : -1, s: B.a ? B.a.seed : 0 });
  const a = B.a;
  if (k === 'take'){ if (!a && !zoneQuest() && targetById(n)) begin(n, 1 + Math.floor(Math.random() * 2e9)); return; }
  if (!a) return;
  if (k === 'drop'){ showBanner('PUT BACK', B.D.T.name + ' goes back up on the board.', 2.2); clear(); tell(); return; }
  if (a.p !== 'trail') return;
  const c = B.D.clues[a.i];
  if (k === 'ask' && c && c.kind === 'ask' && n === a.i) known(c.trait);
  if (k === 'turn' && c && c.kind === 'search' && !a.t.includes(n) && c.things[n]){ a.t = [...a.t, n]; turned(a.i, n); if (n === c.good) known(c.trait); else tell(); }
  if (k === 'accuse' && B.crowd[n] && !a.w.includes(n)) accuse(n);
}
function begin(id, seed){
  let D = null; for (let k = 0; k < 6 && !D; k++) D = dealHunt(B.key, id, seed + k), seed += D ? k : 0;
  if (!D) return;
  setUp({ id, seed, p: 'trail', i: 0, f: [], t: [], w: [], ok: 0 }, D);
  tell();
}
// a hunt laid out on this screen (at its start, or as a guest comes into one already going)
function setUp(a, D = dealHunt(B.key, a.id, a.seed)){
  clear();
  if (!D) return;
  B.a = a; B.D = D;
  D.clues.forEach((c, i) => {
    if (c.kind === 'ask') B.folk.push(person({ x: c.x, z: c.z, yaw: c.face, look: c.look, i }));
    B.things[i] = c.things.map(t => buildThing(c.shape, t));
  });
  if (a.p === 'trail'){ B.crowd = crowdOf(D); if (a.i) layTrail(D.trails[a.i], W().tint); }
  const w = W(), d = districtAt(B.Z, D.clues[0].x, D.clues[0].z);
  showBanner(D.T.name, 'Last seen: ' + (d ? d.name.toLowerCase().replace(/(^|\s)\w/g, s => s.toUpperCase()) : B.Z.name) + '. Ask about them.', 3.4, { kicker: w.kick });
  SFX.reward && SFX.reward(1);
}
// one more thing known about them, and on to the next tracks
function known(trait){
  const a = B.a;
  learnt(a.i);
  a.f = [...a.f, trait]; a.i++; a.t = [];
  onward();
  tell();
}
function learnt(i){   // (what this screen hears of it)
  const c = B.D.clues[i], v = TRAITS[c.trait][B.D.look[c.trait]];
  if (c.kind === 'ask') say(i); else comms({ who: 'YOU FIND', say: v.find }, { remote: true, front: true });
  const p = c.kind === 'ask' ? c : c.things[c.good];
  burst(V3(p.x, 1.4, p.z), 0xffd24a, 14, 3, 3, 0.7);
  SFX.reward && SFX.reward(1);
  showBanner(v.nm, i < 2 ? W().track + '.' : 'That is all of it. The tracks go on to where they are hiding.', 3, { kicker: B.D.T.name });
}
const onward = () => { const a = B.a; layTrail(B.D.trails[a.i], W().tint); sfx(660, 0.25, 'sine', 0.03, 990); };
function turned(i, n){
  const c = B.D.clues[i], t = B.things[i][n]; if (!t) return;
  openThing(t); sfx(240, 0.12, 'triangle', 0.05, 150);
  if (n !== c.good) comms({ who: 'YOU FIND', say: NOTHING[(B.a.seed + i * 3 + n) % NOTHING.length] }, { remote: true, front: true });
}

/* ---------------- picked out ---------------- */
function accuse(n){
  const a = B.a, right = B.D.people[n].it;
  a.w = [...a.w, n]; a.ok = right ? 1 : 0;
  pointed(n);
  const it = B.crowd.find(p => p.it), at = it.F ? it.F.g.position : it;
  a.p = 'hunt';
  uncover();
  startQuarry(B.key, B.D, { x: at.x, z: at.z, right, onEnd: finish, change: tell });
  tell();
}
function pointed(n){
  const p = B.crowd[n], T = B.D.T; if (!p) return;
  p.talkT = 3;
  if (p.it) comms({ who: T.name, say: T.found }, { remote: true, front: true });
  else comms([{ who: 'SOMEBODY ELSE', say: NOT_ME[(B.a.seed + n) % NOT_ME.length] }, { who: T.name, say: T.slip }], { remote: true, front: true });
  showBanner(p.it ? T.name : 'WRONG ONE', p.it ? 'There you are.' : T.name + ' was standing right beside them, and is off.', 2.4, { kicker: p.it ? 'FOUND' : 'WARNED' });
  if (!p.it && SFX.uiDeny) SFX.uiDeny();
}
// the coat comes off, and everybody who has nothing to do with it leaves
function uncover(){
  clearTrail();
  const it = B.crowd.find(p => p.it); if (!it) return;
  const at = it.F ? it.F.g.position : it, c = TRAITS.coat[B.D.look.coat].c, yaw = it.F ? it.F.g.rotation.y : it.yaw;
  B.coats.push(throwCoat(at.x, at.z, c, yaw));
  for (let i = 0; i < 6; i++) puff(V3(at.x + Math.random() - 0.5, 0.6 + Math.random(), at.z + Math.random() - 0.5), 0xb0a898, 1.6, 0.5, V3(0, 0.8, 0));
  dropPerson(it); it.gone = true;
  const o = { x: 0, z: 0 };
  for (const p of B.crowd){
    if (p.it) continue;
    const a = Math.atan2(p.x - at.x, p.z - at.z), x = p.x + Math.sin(a) * 15, z = p.z + Math.cos(a) * 15;
    p.leave = navNearestOpen(x, z, 0, 5, o) ? [o.x, o.z] : [x, z];
  }
}

/* ---------------- the end of it ---------------- */
function finish(alive){
  const a = B.a; if (!a) return;
  if (host() && connected()) send({ t: 'bhd', id: a.id, al: alive ? 1 : 0 });
  done(a.id, alive);
  tell();
}
function done(id, alive){
  const T = targetById(id), w = W();
  B.a = null; B.D = null;
  clearTrail();
  const why = noteBounty(id, alive);
  comms({ who: w.from, say: alive ? T.alive : T.dead }, { remote: true });
  showBanner(alive ? 'BROUGHT IN ALIVE' : 'BROUGHT IN', T.name + (alive ? '. ' + w.hand : '. They would have paid more to hear it from them.'), 3.4, { kicker: w.kick + ' · PAID' });
  const p = playerPos(); if (why) floater(V3(p.x, p.y + 2.2, p.z), paidWord(why), '#ffd24a');
  SFX.reward && SFX.reward(alive ? 2 : 1);
}

/* ---------------- co-op ---------------- */
function tell(){ if (net.role === 'host' && connected()) send({ t: 'bh', a: B.a ? { ...B.a, q: quarrySnap() } : null }); }
on('bhf', (m) => {   // a guest's move, at the host
  if (net.role !== 'host' || !G.zone || !B.board) return;
  if (m.k !== 'take' && (!B.a || m.s !== B.a.seed)) return;
  if ((m.k === 'ask' || m.k === 'turn') && m.i !== B.a.i) return;
  act(m.k, m.n);
});
on('bh', (m) => {   // the host's hunt, at a guest
  if (net.role !== 'guest' || !G.zone || !B.board) return;
  const a = m.a, was = B.a;
  if (!a){ if (was) clear(); return; }
  if (!was || was.seed !== a.seed){
    setUp({ ...a, q: undefined });
    if (!B.a) return;
    for (const n of a.t) turned(a.i, n);
    if (a.p !== 'trail') quarryGuest(B.key, B.D, a.q);
    return;
  }
  for (const n of a.t) if (a.i === was.i && !was.t.includes(n)) turned(a.i, n);
  if (a.i > was.i){ const c = B.D.clues[was.i]; if (c.kind === 'search' && !was.t.includes(c.good)) turned(was.i, c.good); learnt(was.i); }
  const moved = a.i > was.i, out = a.p !== 'trail' && was.p === 'trail';
  Object.assign(was, { i: a.i, f: a.f, t: a.t, w: a.w, p: a.p, ok: a.ok });
  if (moved && !out) onward();
  if (out){ pointed(a.w[a.w.length - 1]); uncover(); }
  if (a.p !== 'trail') quarryGuest(B.key, B.D, a.q);
});
on('bhd', (m) => { if (net.role === 'guest' && G.zone && B.board && targetById(m.id)){ quarryGuest(null); done(m.id, !!m.al); } });

/* ---------------- once a frame (game/zone.js updateZone) ---------------- */
export function updateHunts(dt){
  if (!G.zone || G.mode !== 'play' || !B.board || shared.arenaLevel !== B.level) return;
  const me = playerPos(), a = B.a;
  MUSIC.setHunt(!a ? null : /^(stand|run|den|fight)$/.test(quarryInfo().ph || '') ? 'hunt' : 'trail');   // (audio/music.js)
  if (dt > 0){
    stepBoard(B.board, dt);
    if (B.welcomeT > 0 && (B.welcomeT -= dt) <= 0 && host() && !a) openBoard();
  }
  stepPeople([...B.folk, ...B.crowd], me, dt);
  if (dt <= 0) return;
  for (const s of B.things) for (const t of s) stepThing(t, dt);
  B.coats = B.coats.filter(c => stepCoat(c, dt));
  stepQuarry(dt, me);   // (the prisoner's last moments are played after the hunt itself is over)
  if (!a) return;
  if (QUARRY.led && host()){ clear(); return; }   // (whoever was keeping it has left the party)
  if (trailOn()) stepTrail(me, dt);
  if (net.role === 'host' && connected() && (B.syncT -= dt) <= 0){ B.syncT = QUARRY.busy() ? 0.12 : 2; tell(); }
}

/* ---------------- the HUD's line, and the marks on the compass and the maps ---------------- */
function hud(){
  const a = B.a, D = B.D; if (!a || !D) return null;
  const k = traitWords(a, D).join(' · '), w = W();
  let s;
  if (a.p !== 'trail') s = quarryInfo().status;
  else if (B.crowd.some(p => p.F && !p.gone && near(p.F.g.position, 11))) s = 'ONE OF THESE PEOPLE' + (k ? ' · ' + k : '');
  else {
    const c = D.clues[a.i], by = c && near(c, H.mark);
    const go = c && (a.i === 0 || by) ? (c.kind === 'ask' ? 'ASK ' : 'SEARCH ') + (c.who || c.what) : trailInfo() && trailInfo().lost > H.lost ? 'BACK TO THE TRACKS' : 'FOLLOW THE TRACKS';
    s = go + (k ? ' · ' + k : '');
  }
  return { kicker: w.kick + ' · ' + (a.p === 'trail' ? 'CLUES ' + a.f.length + ' / ' + KINDS.length : 'ALIVE PAYS MORE'), title: D.T.name, status: s };
}
function marks(){
  if (!B.board) return [];
  const a = B.a, D = B.D;
  if (!a || !D) return zoneQuest() ? [] : [{ x: B.board.x, z: B.board.z, kind: 'spot', label: W().board }];
  if (a.p !== 'trail') return quarryInfo().marks;
  const at = D.clues[a.i] || D.hide;
  if (a.i === 0 || near(at, H.mark)) return [{ x: at.x, z: at.z, kind: 'obj' }];
  const T = trailInfo();
  return T && T.lost > H.lost ? [{ ...trailMark(), kind: 'obj' }] : [];
}
// for tests (tools/smoke/bounty.mjs)
export const huntState = () => B.a ? { ...B.a, w: [...B.a.w], D: { look: B.D.look, clues: B.D.clues, hide: B.D.hide, people: B.D.people, trails: B.D.trails.map(t => t.len) }, crowd: B.crowd.filter(p => !p.gone).length, trail: trailInfo(), quarry: quarryInfo() } : null;
export const huntBoard = () => B.board && { x: B.board.x, z: B.board.z, offers: offers().map(t => t.id) };
export const huntAct = act;

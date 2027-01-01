// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE EMPTY CHAIR, played (data/empty-chair.js has the words, the lenses and the mission; world/arenas/recuts/empty-chair.js the hall):
//   chairhall   what is left of last night, and somebody talking who isn't there
//   chairwake   they come from every side of the hall, asleep, and walk to it. Wake them (F). One that gets to the steps is held there, and rings go
//               out over the floor (game/chair-rings.js) until you have pulled it off. Then 'chairmeet': One is on the steps
//   (duel)      game/twists/chair.js. What sits in the chair meanwhile is a figure from here (shared.chair.sit). Beaten, One is handed to 'chairask'
//               (`yields`), where you are asked what to do with it (`chair`), and either way is played out to the end

import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { G, shared, player, keys } from '../state.js';
import { V3, clamp } from '../utils.js';
import { playerPos } from '../player/helpers.js';
import { atEase } from '../player/holster.js';
import { sitRig } from '../player/anim/sit.js';
import { kneelRig } from '../player/anim/kneel.js';
import { groundAt } from '../world/collision.js';
import { holdPoolLight, releasePoolLight } from '../fx/lights.js';
import { sparks, puff } from '../fx/ink.js';
import { floater } from '../fx/floaters.js';
import { S as SFX, sfx } from '../audio/sfx.js';
import { buildCivilian, animateCivilian } from '../enemies/civilian.js';
import { updateLegs } from '../enemies/gait.js';
import { updateUpper } from '../enemies/upper.js';
import { makeBeacon, pulseMarker, setObjectiveHud } from './objectives.js';
import { offerWork, takeCall, workHeld } from './handwork.js';
import { shareChapter, following } from './chapter-wire.js';
import { comms, dropComms, commsBusy, commsSpeaker } from './story.js';
import { sceneBook, playInHand, inHand, clearInHand } from './in-hand.js';
import { inFrame } from './beats.js';
import { storyWords } from './choices.js';
import { sceneChoice } from './campaign.js';
import { sceneAnswer } from './scene-choice.js';
import { makeFigure, stepFigure, dropFigure } from './cast.js';
import { rings } from './chair-rings.js';
import { CUT_SPOTS } from '../data/recuts.js';
import * as OWN from '../data/empty-chair.js';
import * as KNIGHTS from '../data/knight-chair.js';
import { told } from '../data/knight-road.js';

const { CHAIR_ID, HUD, WAKE, ANSWERS } = OWN; let { WORDS, MEET, ASK } = OWN;
// (the Knight's, when it is the Knight who comes back up: data/knight-chair.js)
const tell = (def) => { ({ WORDS, MEET, ASK } = told(OWN, KNIGHTS, def.id === KNIGHTS.KNIGHT_CHAIR, storyWords)); };

let API = { mark: (m) => m, unmark(){}, color: () => 0xffffff };
export function bindChair(api){ API = { ...API, ...api }; }
const TAG = 'chair', P = CUT_SPOTS.chair, ONE = 'THE FIRST BLADE', SCENES = ['chairmeet', 'chairask'], KINDS = ['chairhall', 'chairwake'], _p = new THREE.Vector3(), SIT_AT = P.seat[1] + 1.02;
const FRESH = () => ({ on: false, i: -1, st: '', t: 0, k: 0, said: {}, who: {}, folk: [], woken: 0, lost: 0, wave: 0, gap: 0, due: [], beat: 0, R: null, mark: null, markAt: null, light: null, lit: 0, want: 0, part: 0, apart: 0, oil: false });
let N = FRESH();
export const chairState = () => N;
const say = (lines, o) => comms(lines, { now: true, brisk: true, tag: TAG, ...o });
const once = (k, lines, o) => { if (N.said[k]) return false; N.said[k] = true; if (lines) say(lines, o); return true; };
const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k), floor = (x, z, y = 1) => groundAt(x, z, y + 0.6);
function setMark(at, size = 1){ if (N.markAt === at) return; N.markAt = at; if (N.mark) API.unmark(N.mark); N.mark = at ? API.mark(makeBeacon(at[0], at[1], 0.05, API.color(), size)) : null; }

/* ---------- the people of the Citadel ---------- */
// mode: asleep (walking to it) · held (it has them) · awake (going to stand by the wall, or stood there) · kneel · gone
function person(n, at, yaw){ const m = buildCivilian('pledged', n), q = { n, m, st: {}, path: null, to: null, yaw, mode: 'awake', k: 0, pace: 2.4 }; m.userData.noBake = true; m.traverse(o => { if (o.isMesh) o.castShadow = true; }); m.position.set(at[0], floor(at[0], at[1]), at[1]); m.rotation.y = yaw; scene.add(m); N.folk.push(q); return q; }
const dropFolk = () => { for (const q of N.folk) scene.remove(q.m); N.folk = []; };
function stepPerson(q, dt){
  const p = q.m.position; let face = q.yaw; const to = q.path ? q.path[0] : q.to;
  if (to){ const dx = to[0] - p.x, dz = to[1] - p.z, d = Math.hypot(dx, dz), v = Math.min(d, (q.mode === 'asleep' && !following() ? WAKE.pace : q.pace) * dt); if (d > 0.06){ p.x += dx / d * v; p.z += dz / d * v; face = Math.atan2(dx, dz); } else if (q.path){ q.path.shift(); if (!q.path.length){ q.path = null; if (q.mode === 'asleep') caught(q); } } else q.to = null; }
  p.y += (floor(p.x, p.z, p.y) - p.y) * Math.min(1, dt * 12); q.m.rotation.y = turn(q.m.rotation.y, face, dt * 5);
  const want = q.mode === 'kneel' || q.mode === 'held' ? 1 : 0; q.k += clamp(want - q.k, -dt * 1.3, dt * 1.1);
  if (q.k > 0.02){ q.st.kneel = q.k; q.st.knees = q.k; updateLegs(q.st, q.m, dt, 'off'); updateUpper(q.st, q.m, dt, null, 'on'); if (q.m.userData.head) q.m.userData.head.rotation.x += 0.3 * q.k; } else { q.st.kneel = q.st.knees = 0; animateCivilian(q.m, q.st, dt); if (q.mode === 'asleep' && q.m.userData.head) q.m.userData.head.rotation.x += 0.34; }
}
const spot = (n) => WAKE.after[n % WAKE.after.length], still = () => N.folk.filter(q => q.mode === 'asleep' || q.mode === 'held');
// all ten of them, awake and out of the way, for a part that begins without the one before
function stood(){ dropFolk(); WAKE.after.forEach((a, n) => { person(n, a, Math.atan2(-a[0], P.foot - a[1])); }); N.woken = WAKE.after.length; }
function caught(q){ q.mode = 'held'; q.yaw = Math.PI; N.lost++; if (N.st === 'wake'){ N.beat = Math.min(N.beat, 0.6); once('held', WORDS.held); } SFX.knock(q.m.position, 'stone', 0.6); }
function woke(q){ q.mode = 'awake'; q.path = null; q.pace = 2.6; q.to = [...spot(q.n)]; q.yaw = Math.atan2(-q.to[0], P.foot - q.to[1]); N.woken++; stir(q); }
function stir(q){ const p = q.m.position; floater(V3(p.x, p.y + 2.2, p.z), WORDS.woken[q.n % WORDS.woken.length], '#e6e0f4'); SFX.reward && SFX.reward(0.5); sfx(520, 0.18, 'triangle', 0.04, 780); }

/* ---------- One, and whoever else is made for a scene ---------- */
function fig(id, name, x, z, yaw){ const F = makeFigure(name, x, z, yaw, { scene: true, empty: true }); if (!F) return null; if (F.target && F.target.saberHand) F.target.saberHand.visible = false; F.g.position.y = floor(x, z); return N.who[id] = F; }
const dropWho = (id) => { if (N.who[id]) dropFigure(N.who[id]); delete N.who[id]; }, dropAll = () => { for (const id of Object.keys(N.who)) dropWho(id); };
function stepWho(dt){
  const sp = commsSpeaker(); for (const F of Object.values(N.who)){ const g = F.g.position; F.talk = sp === ONE; if (F.step){ F.step(dt); continue; }
    if (F.away){ const dx = F.away[0] - g.x, dz = F.away[1] - g.z, d = Math.hypot(dx, dz), v = Math.min(d, (F.pace || 2.2) * dt); F.walking = d > 0.06; if (F.walking){ g.x += dx / d * v; g.z += dz / d * v; F.g.rotation.y = turn(F.g.rotation.y, Math.atan2(dx, dz), dt * 6); } else F.away = null; }
    else { F.walking = false; if (F.face != null) F.g.rotation.y = turn(F.g.rotation.y, F.face, dt * 5); } g.y += (floor(g.x, g.z, g.y) - g.y) * Math.min(1, dt * 12); stepFigure(F, dt); }
}
// One in the chair, for as long as the duel's twist says so
function sit(on){
  dropWho('sat'); if (!on) return; const F = makeFigure(ONE, P.seat[0], SIT_AT, 0, { scene: true, empty: true }); if (!F) return; N.who.sat = F; F.busy = true; const R = F.target && F.target.rig;
  if (R) F.lay = () => sitRig(R, F.target.vis, 1.05, 1, { size: F.g.scale.x || 1, lean: 0.02 }); F.step = (dt) => { const h = playerPos(); F.look = V3(h.x, 1.6, h.z); stepFigure(F, dt); F.g.position.set(P.seat[0], P.top, SIT_AT - 0.25); F.g.rotation.y = 0; };
}

const pull = (p) => ({ at: V3(p.x, p.y + 1.2, p.z), look: V3(p.x, p.y + 1.4, p.z), lean: 0.1, elbow: 0.4 });
/* ---------- every frame of the mission ---------- */
const MODES = ['awake', 'asleep', 'held', 'kneel'], share = shareChapter('chair', { N: () => N, keys: ['st', 'want', 'apart', 'woken'], out: () => [N.R.fired, N.folk.map(q => [q.n, q.m.position.x, q.m.position.z, q.yaw, MODES.indexOf(q.mode)])],
  into([fired, folk], _, first){
    if (!first && fired > N.R.fired) N.R.fire(WAKE.dmg); N.R.fired = fired; const ids = new Set(folk.map(r => r[0])); N.folk = N.folk.filter(q => ids.has(q.n) || (scene.remove(q.m), false));
    for (const [n, x, z, yaw, m] of folk){ const q = N.folk.find(c => c.n === n) || person(n, [x, z], yaw), p = q.m.position, d = Math.hypot(p.x - x, p.z - z), was = q.mode; if (d > 4){ p.x = x; p.z = z; } q.path = null; q.to = d > 0.08 ? [x, z] : null; q.pace = Math.max(1.2, d / 0.3); q.yaw = yaw; q.mode = MODES[m] || 'awake'; if (!first && q.mode !== was){ if (q.mode === 'awake') stir(q); else if (q.mode === 'held') SFX.knock(p, 'stone', 0.6); } } } });
function place(i){ dropAll(); setMark(null); N.R && N.R.clear(); N.part = N.apart = 0; if (i < 1) dropFolk(); else if (i > 1) stood(); N.want = i ? 0.45 : 0.25; }
export function updateChair(dt, def, i){
  const C = shared.chair; if (!def || (def.tells || def.id) !== CHAIR_ID || !C) return;
  if (!N.on){ N.on = true; tell(def); N.R = rings(); N.light = holdPoolLight(0x9a4cff, 0, 20); C.sit = sit; C.want = (k) => { N.want = k; }; C.answer = (n) => say(n < 0 ? ANSWERS.missed : ANSWERS.off[n % ANSWERS.off.length]); }
  if (N.i !== i){ const was = N.i; N.i = i; if (was < 0 || i !== was + 1) place(i); if (i === 2) N.folk.forEach((q, n) => { const s = q.m.position.x < 0 ? -1 : 1; q.mode = 'awake'; q.path = null; q.pace = 4.4; q.to = [s * 28.4, -17 + Math.floor(n / 2) * 7.5]; q.yaw = -s * Math.PI / 2; }); }   // (out of the way of it)
  if (!(dt > 0)) return; share(dt, def, i); if (following() && i === 1 && !inHand()){ const q = N.folk.find(c => c.mode === 'held' && workHeld('chairwake' + c.n + 'held')); player.touch = q ? pull(q.m.position) : null; } N.R.step(dt); for (const q of N.folk) stepPerson(q, dt); stepWho(dt);
  N.lit += clamp(N.want - N.lit, -dt * 1.2, dt * 1.6); N.part += clamp(N.apart - N.part, -dt * 9, dt * 5); C.part(N.part); const k = N.lit * (0.86 + 0.14 * Math.sin(G.gt * 1.7) + 0.05 * Math.sin(G.gt * 7.3)); C.set(k);
  if (N.light){ N.light.position.set(P.seat[0], 2.5, P.seat[1] + 2.6); N.light.intensity = 26 * k; }
}
const kind = (o) => ({ cue: 'calm', music: () => ({ urgency: 0.2, danger: false, focus: true }), ...o });
function staged(id){ setMark(null); setObjectiveHud(null); dropComms(TAG); N.st = 'scene'; N.t = 0; player.touch = null; if (!playInHand(id)) N.t = 1; }

const LOOKS = [{ at: [P.chains[0] + 0.4, P.chains[1] + 1.5], eye: [P.chains[0], 0.4, P.chains[1]], what: 'lookchains', hud: HUD.chains, say: () => WORDS.chains }, { at: [P.floor[0] - 0.4, P.floor[1] + 1.8], eye: [P.floor[0], 0.2, P.floor[1]], what: 'lookfloor', hud: HUD.floor, say: () => WORDS.floor }].reverse();
export const CHAIRHALL_KIND = kind({
  begin(o, s){ s.on = true; N.st = 'in'; N.t = 0; N.k = 0; atEase(); },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (N.mark) pulseMarker(N.mark, dt, G.gt); if (N.t > 0.8) once('start', WORDS.start);
    const L = LOOKS[N.k]; if (!L){ if (N.t > 0.8 && !commsBusy()){ if (once('hush', WORDS.hush)){ N.want = 1; N.t = 0; } else return N.t > 1; } setMark(null); setObjectiveHud(null); return false; }
    if (N.k && commsBusy()){ setMark(null); setObjectiveHud(null); return false; } const id = 'chairlook' + N.k; setMark(L.at); setObjectiveHud({ title: L.hud, status: '', frac: null }); offerWork({ id, x: L.at[0], z: L.at[1], r: 2.1, kind: 'call', what: L.what });
    if (takeCall(id)){ say(L.say()); N.k++; N.t = 0; setMark(null); } return false;
  },
});

/* ---------- they can hear it ---------- */
export const CHAIRWAKE_KIND = kind({
  cue: 'battle', music: () => ({ urgency: 0.35 + 0.1 * N.wave, danger: N.folk.some(q => q.mode === 'held'), focus: false }),
  begin(o, s){ s.on = true; N.st = 'wake'; N.t = 0; N.wave = 0; N.gap = 0.6; N.due = []; N.beat = WAKE.beat; N.want = 0.6; },
  update(o, s, dt){
    N.t += dt; if (N.st === 'over') return true; if (inHand()) return false; if (N.st === 'scene'){ if (N.t > 0.4) N.st = 'over'; return false; } const W = WAKE.waves, all = W.flat().length, up = still(), held = up.filter(q => q.mode === 'held');
    // the next of them
    for (const d of N.due) d.t -= dt; for (const d of N.due.filter(q => q.t <= 0)){ const way = WAKE.ways[d.way].map(a => [...a]), from = way.shift(), q = person(N.folk.length, from, Math.atan2(way[0][0] - from[0], way[0][1] - from[1])); q.mode = 'asleep'; q.path = way; } N.due = N.due.filter(q => q.t > 0);
    if (!up.length && !N.due.length){ if (N.wave >= W.length){ setObjectiveHud({ title: HUD.left, status: N.woken + ' OF ' + all, frac: 1 }); setMark(null); if ((N.gap -= dt) < -1.2 && !commsBusy() && !N.R.n && player.grounded) staged('chairmeet'); return false; }
      if ((N.gap -= dt) <= 0){ W[N.wave].forEach((way, n) => N.due.push({ way, t: 0.05 + n * WAKE.stagger })); if (N.wave) say(WORDS.voice[N.wave - 1]); if (N.wave === 2) N.oil = true; N.wave++; N.gap = WAKE.gap; } }
    if (N.oil && !commsBusy()){ N.oil = false; say(WORDS.oil); }
    // it has somebody
    N.want = held.length ? 1.15 : 0.6; if (held.length){ if ((N.beat -= dt) <= 0){ N.beat = WAKE.beat; N.R.fire(WAKE.dmg); } } else N.beat = Math.max(N.beat, 1);
    // each of them can be woken by whoever is next to them
    player.touch = null; for (const q of up){ const p = q.m.position, id = 'chairwake' + q.n + q.mode, off = q.mode === 'held'; offerWork({ id, x: p.x, z: p.z, r: WAKE.r + 0.4, kind: off ? 'hold' : 'call', what: off ? 'pulloff' : 'wakethem', time: WAKE.hold, trouble: false }); if (off && workHeld(id)) player.touch = pull(p); if (takeCall(id)){ player.touch = null; woke(q); } }
    const first = held[0] || up.slice().sort((a, b) => a.m.position.z - b.m.position.z)[0]; if (first){ const a = first.m.position; N.go = N.go || [0, 0]; N.go[0] = a.x; N.go[1] = a.z; if (N.markAt !== N.go) setMark(N.go, 0.9); if (N.mark){ N.mark.position.x = a.x; N.mark.position.z = a.z; pulseMarker(N.mark, dt, G.gt); } }
    if (up.length || N.due.length) setObjectiveHud({ title: held.length ? HUD.held : HUD.wake, status: HUD.left + ' ' + N.woken + ' OF ' + all, frac: N.woken / all, warn: held.length > 0 }); return false;
  },
});

/* ---------- the scenes ---------- */
const inD = (D, [x, z, yaw = 0]) => { const a = inFrame(D.at, x, 0, z, _p); return [a.x, a.z, D.at.yaw + yaw]; }, head = (F, y = 1.75) => V3(F.g.position.x, F.g.position.y + y, F.g.position.z), chairAt = () => V3(P.seat[0], 3.4, P.seat[1]);
const eyeTo = (F, at) => { if (!F.away) F.face = Math.atan2(at.x - F.g.position.x, at.z - F.g.position.z); F.look = V3(at.x, at.y + 1.6, at.z); };
sceneBook('chairmeet', () => {
  const D = MEET; dropAll(); atEase(); N.want = 0.8; const S = { o: null };
  return { D, A: D.at, act(what){ if (what === 'come' && !S.o){ S.o = fig('one', ONE, ...inD(D, [...D.one.from, 0])); if (S.o){ S.o.away = inD(D, D.one.to).slice(0, 2); S.o.pace = 3.2; } } if (what === 'draw'){ G.sceneLit = true; SFX.knock(playerPos(), 'metal', 0.25); } },
    step(){ const h = playerPos(); if (S.o){ eyeTo(S.o, h); if (!following()) player.touch = { look: head(S.o) }; } for (const q of N.folk) if (!q.to && q.mode === 'awake') q.yaw = Math.atan2(-q.m.position.x, P.foot - 3 - q.m.position.z); },
    end(){ player.touch = null; G.sceneLit = false; dropWho('one'); } };
});
function split(){   // the blade goes through it, and what was under it hasn't anything to talk with
  const [x, z] = P.seat; N.apart = 1; N.want = 0; N.lit = 2.2; G.hitstop = Math.max(G.hitstop, 0.1); G.shake = Math.max(G.shake, 0.7); SFX.saberHit(V3(x, 3, z), 1.8); SFX.heavy(V3(x, 1, z)); sfx(60, 2.4, 'sine', 0.12, 22); sfx(700, 1.3, 'sawtooth', 0.03, 60);
  for (let i = 0; i < 6; i++) sparks(V3(x + (Math.random() - 0.5) * 0.5, P.top + 0.6 + i * 0.75, z + 0.5), i % 2 ? 0xd8b8ff : 0xffb070, 8, 7, { life: 0.6, size: 0.24 }); for (const s of [-1, 1]) puff(V3(x + s * 1.3, P.top + 0.6, z + 1), 0x6a6474, 2.4, 1.3, V3(s * 1.4, 0.8, 0.6));
}
sceneBook('chairask', (_, S) => {
  const D = ASK, ch = sceneChoice(D.choice), Q = sceneAnswer(ch, D.ways, { id: D.choice, key: 'broke' }), [ox, oz, oy] = inD(D, D.one); dropAll(); N.R.clear(); N.want = 0.9; atEase(); const o = fig('one', ONE, ox, oz, oy); if (!o) return null;
  let st = '', said = null, held = false, down = true, k = 1, where = 'floor', seated = false, going = 0, cut = 0; if (N.folk.length < 4) stood(); N.folk.forEach((q) => { q.mode = 'awake'; q.path = null; q.pace = 3; q.to = [...spot(q.n)]; q.yaw = Math.atan2(-q.to[0], P.foot - 5 - q.to[1]); });
  o.lay = (dt) => { k = clamp(k + (down ? dt : -dt * 0.9), 0, 1); if (o.target.rig) kneelRig(o.target.rig, o.target.vis, k, o.talk ? 0.12 : 0.3); if (!down && !(k > 0)) o.lay = null; };
  return { D, A: D.at, get noSkip(){ return st === 'ask' || held; }, skipTo: (Q) => said ? null : Q.beats[D.beats.length - 1].t0 + 0.01,
    act(what){
      if (what === 'ask') st = 'ask';
      if (what === 'up'){ where = 'chair'; if (S.me) S.stand(...D.stand); if ((said || S.way) === 'broke'){ G.sceneLit = true; SFX.knock(playerPos(), 'metal', 0.25); } }
      if (what === 'sit'){ seated = true; N.want = 1.25; sfx(74, 1.6, 'sine', 0.1, 38); }
      if (what === 'kneel'){ down = true; for (const q of N.folk){ q.mode = 'kneel'; q.yaw = Math.atan2(P.seat[0] - q.m.position.x, P.seat[1] - q.m.position.z); } }
      if (what === 'cut') cut = 0.001;
      if (what === 'stood') down = false;
      if (what === 'down'){ if (N.apart < 1) split(); cut = 0; where = 'down'; down = false; if (S.me) S.stand(...D.down); G.sceneLit = false; }
      if (what === 'leave') going = 0.001;
      if (what === 'mask'){ down = false; mask(o, inD(D, D.step)); o.away = inD(D, D.leave).slice(0, 2); o.pace = 1.5; o.gone = true; }
    },
    wait(){ if (said) return false; Q.wait(give); return !said; },
    step(dt){
      held = held && keys.f; shared.sceneAsk = st === 'ask' && !said ? D.choice : null; const h = playerPos();
      if (!o.gone) eyeTo(o, S.speaker === 'YOU' || where !== 'chair' ? h : V3(P.seat[0], 1.2, P.seat[1]));
      if (going){ going += dt; N.folk.forEach((q, n) => { if (n % 5 !== 3 && going > 0.2 + n * 0.55 && !q.off){ q.off = true; q.pace = 1.5 + (n % 3) * 0.2; q.path = [[Math.sign(q.m.position.x) * 3.4, 4], [Math.sign(q.m.position.x) * (1 + n % 3), 30.5]]; } }); }
      if (!S.mine) return;
      if (cut){ const was = cut; cut += dt; const c = cut; player.touch = { at: V3(P.seat[0] + 0.3, 1.2 + (c < 0.7 ? 1.2 + 1.5 * Math.min(1, c / 0.45) : Math.max(0.6, 2.7 - (c - 0.7) * 16)), P.seat[1] + 2.4), look: V3(P.seat[0], c < 0.7 ? 3.6 : 2.4, P.seat[1]), lean: c < 0.7 ? -0.12 : 0.3, elbow: 0.3 }; if (was < 0.78 && c >= 0.78) split(); return; }
      if (seated){ const [x, , z] = [D.seat[0], 0, D.seat[1]]; S.stand(x, P.top, z, Math.PI); player.sit = { high: 1.05, now: true, lean: 0.03, size: player.group.scale.x || 1 }; player.touch = { look: V3(o.g.position.x, 1.2, o.g.position.z + 1), lean: 0 }; return; }
      player.touch = { look: where === 'chair' || S.shot === 'chair' ? chairAt() : head(o, down ? 1.2 : 1.75) };
    },
    end(){ said = Q.end(said, S); player.touch = player.sit = null; player._sit = 0; G.sceneLit = false; if (said === 'broke') N.apart = 1; dropAll(); } };
  function give(key){ said = key; st = 'said'; held = keys.f; S.branch(key); }
});
// One's mask, left on the step: the only thing there of whoever was behind it
function mask(o, [x, z]){
  let m = null; if (o.target && o.target.rig) o.target.rig.head.traverse(c => { if (c.name === 'mask:pale') m = c; }); if (!m) return; const c = m.clone(true); m.visible = false; const s = o.g.scale.x * 1.18; c.position.set(0, 0, 0); c.scale.multiplyScalar(s); const g = N.mask = new THREE.Group(); g.add(c); const b = new THREE.Box3().setFromObject(c); c.position.set(-(b.min.x + b.max.x) / 2, -b.min.z, (b.min.y + b.max.y) / 2); c.rotation.x = -Math.PI / 2 + 0.2; g.traverse(q => { q.userData.noBake = q.userData.passThrough = true; }); g.position.set(x, floor(x, z) + 0.03, z); g.rotation.y = 0.4; scene.add(g); SFX.knock(V3(x, 0.5, z), 'stone', 0.4);
}

export function clearChair(){
  if (!N.on) return; if (SCENES.includes(inHand())) clearInHand(); dropComms(TAG); setMark(null); dropAll(); dropFolk(); if (N.R) N.R.clear(); if (N.mask) scene.remove(N.mask); if (N.light) releasePoolLight(N.light); if (shared.chair) shared.chair.sit = shared.chair.want = shared.chair.answer = null; N = FRESH(); player.touch = player.sit = null; G.sceneLit = false;
}
export function skipChair(k){ if (!KINDS.includes(k)) return false; if (SCENES.includes(inHand())) clearInHand(); setMark(null); dropComms(TAG); player.touch = null; dropWho('one'); if (N.R) N.R.clear(); if (k === 'chairwake'){ N.due = []; stood(); } N.st = 'over'; return true; }
export const chairSpot = () => N.markAt ? [N.markAt[0], N.markAt[1]] : null;
export const chairApi = { state: chairState, spot: chairSpot, place, words: () => ({ WORDS, MEET, ASK }) };   // tests (window.GAME.chair)

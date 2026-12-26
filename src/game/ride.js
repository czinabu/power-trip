// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
/* THE SPEEDER CHASE as a mission plays it: the objective kind `ride` (data/missions-ride.js; numbers in data/speeder.js LEGS).
     leg: 'narrows'   so much road through the canyon, with riders sent after you as it goes by
     leg: 'skiff'     out on the flats: the war skiff, until nobody is left to fly it
     leg: 'courier'   through the old mine: close on him, then take his speeder from under him, or shoot him off it; then
                      out into the open, and it is over
   Each leg is a checkpoint: a retry starts on its own stretch of road. The host runs it; a co-op guest's road, riders and
   skiff follow the host's (rideSnap / rideSync), and each screen drives, dodges and leaps for its own hero. */

import { G, enemies, heroKey } from '../state.js';
import { COURIER, LEGS, RIDE } from '../data/speeder.js';
import { ROAD, startRoad, turnInto, halfAt } from '../speeder/road.js';
import { D, FIELD, onRoad } from '../speeder/state.js';
import { sendRider, clearRiders, ridersSnap, ridersSync, layMine, NET_RIDE } from '../speeder/riders.js';
import { launchSkiff, dropSkiff, sinkSkiff, crewLeft, skiffSnap, skiffSync } from '../speeder/skiff.js';
import { layScenery } from '../speeder/scenery.js';
import { hooks } from '../net/run.js';
import { setObjectiveHud } from './objectives.js';
import { partyWave } from './flow.js';
import { heroesHere } from '../player/players.js';
import { showBanner } from '../ui/banners.js';
import { clamp, rand, V3 } from '../utils.js';
import { burst } from '../fx/particles.js';
import { playerPos } from '../player/helpers.js';
import { profileOf, saveProfile } from './profile.js';
import { popupHooks } from '../ui/popups.js';
import { inputKeys } from '../engine/gamepad.js';
import { S } from '../audio/sfx.js';

let API = { kick: () => '', named: null };
export function bindRide(api){ API = { ...API, ...api }; }
const R = { out: 0, gap: 0 };
export const rideState = () => R;
const words = v => v && typeof v === 'object' ? heroKey(v) : v;
const riders = () => enemies.filter(e => !e.dead && e.saddle && !e.converted).length;
const send = who => partyWave([...who]).forEach(r => sendRider(r));

/* a mission's road, as it begins or as a retry finds it (game/mission.js startMission) */
export function setupRide(def, i){
  clearRide();
  const o = def.objectives[i]; if (!o || o.kind !== 'ride' || !onRoad()) return;
  startRoad(1 + Math.floor(Math.random() * 9000), LEGS[o.leg].road); layScenery();
}
export function clearRide(){ clearRiders(); dropSkiff(); FIELD.want = null; FIELD.role.courier = null; FIELD.fell = null; R.out = 0; R.gap = 0; }

/* the first ride a hero ever takes says how it is done, twice: how to steer, and what SHIFT is for when somebody comes alongside */
function teach(s, dt){
  const p = profileOf(); if (p.rideTold || popupHooks.bannerUp()) return;
  s.tt = (s.tt || 0) + dt; const say = (title, line) => showBanner(title, line, 4.4, { kicker: 'YOUR SPEEDER' });
  if (!s.steer && s.tt > 1.2){ s.steer = true; say('KEEP MOVING', inputKeys('A') + ' and ' + inputKeys('D') + ' steer. ' + inputKeys('SPACE') + ' hops over what is low. ' + inputKeys('SHIFT') + ' alone is a burst of speed.'); }
  else if (s.steer && enemies.some(e => !e.dead && e.saddle && e.saddle.role === 'ram' && Math.abs(e.saddle.a - D.a) < 4)){ p.rideTold = 1; saveProfile(); say('RIDE HIM INTO THE WALL', inputKeys('SHIFT') + ' with ' + inputKeys('A') + ' or ' + inputKeys('D') + ' throws your speeder at him. Meet him when he comes in at you.'); }
}
const NARROWS = {
  begin(o, s){ s.from = ROAD.d; s.k = 0; turnInto('flats', Math.max(ROAD.d + LEGS.narrows.dist, ROAD.d + RIDE.view + 60)); s.end = ROAD.segs[ROAD.segs.length - 1].from; },
  update(o, s, dt){
    teach(s, dt);
    const L = LEGS.narrows, u = clamp((ROAD.d - s.from) / (s.end - s.from), 0, 1), w = L.waves[s.k], n = riders();
    s.calm = n ? 0 : (s.calm || 0) + dt;   // (the road is never empty for long)
    if (!w && s.calm > L.calm && u < 0.93){ s.calm = 0; send(L.more[s.m = ((s.m ?? -1) + 1) % L.more.length]); }
    if (w && (u >= w.at && n < L.busy || s.k && s.calm > L.calm)){ s.k++; send(w.who); if (w.line) showBanner('', w.line, 1.8); }
    setObjectiveHud({ kicker: API.kick(), title: o.title, frac: u, status: 'THE FLATS · ' + Math.max(0, Math.round((s.end - ROAD.d) / 10) * 10) + ' M', warn: n > 3 });
    return ROAD.d >= s.end - 20;
  },
};
// whoever else is about, so many at a time, one every so often
function wing(L, s, dt){ const W = L.wing; if ((s.wing = (s.wing ?? W.every * 0.6) - dt) > 0) return; const cap = W.cap + heroesHere() - 1, n = enemies.filter(e => !e.dead && e.saddle && e.saddle.bike && e.saddle.role !== 'courier' && !e.converted).length; if (n >= cap){ s.wing = 1; return; } s.wing = W.every; sendRider(W.who[(s.wk = (s.wk || 0) + 1) % W.who.length]); }
const SKIFF_LEG = {
  begin(o, s){ turnInto('flats'); s.from = Math.max(ROAD.d, 0); s.t = 0; },
  update(o, s, dt){
    s.t += dt;
    if (!s.up){
      setObjectiveHud({ kicker: API.kick(), title: o.title, status: 'SOMETHING BIG AHEAD', frac: null });
      if (s.t < 1.4) return; s.up = true; launchSkiff(); s.n = crewLeft(); showBanner('WAR SKIFF', words(o.skiffLine) || 'Nobody flies it once its crew is gone.', 2.6, { kicker: 'LOOK OUT' }); S.roar(V3(0, 4, 40));
      return;
    }
    const left = crewLeft(), n = FIELD.deck && !FIELD.deck.gone ? left : 0;
    if (n){ wing(LEGS.skiff, s, dt); setObjectiveHud({ kicker: API.kick(), title: o.title, status: n + (n === 1 ? ' MAN' : ' MEN') + ' LEFT ABOARD', frac: 1 - n / Math.max(1, s.n), warn: FIELD.deck.fires }); return; }
    if (!s.down){ s.down = 0.01; sinkSkiff(); turnInto('mine'); }
    setObjectiveHud({ kicker: API.kick(), title: o.title, status: 'IT IS GOING DOWN', frac: 1 });
    return (s.down += dt) > 2.6;
  },
};
const COURIER_LEG = {
  begin(o, s){
    turnInto('mine'); s.t = 0; s.phase = 'chase'; R.gap = COURIER.gap;
    const c = heroKey(o.courier) || {}, e = sendRider('courier', { type: COURIER.type, x: 0, a: COURIER.gap + 16, bike: 'courier', named: true });
    s.foe = e; e.callName = c.name || 'THE COURIER'; e.hp = e.maxHp = COURIER.hp * (1 + (heroesHere() - 1) * 0.5); e.champion = false; e.noFloor = true; s.hp = e.hp; if (API.bar) API.bar(e);
    Object.assign(e.saddle, { words: 'TAKE HIS SPEEDER', leapR: COURIER.leap, cd: 3, sure: true, onLeap: () => { s.how = 'leap'; } });
    FIELD.role.courier = (q, S0, dt, tgt) => {
      const lost = Math.max(0, s.hp - q.hp); s.hp = q.hp; R.gap -= lost * COURIER.hit;
      if (D.boostT > 0) R.gap -= COURIER.boost * dt; if (D.crashT > 1.2 && !s.crashed){ s.crashed = true; R.gap += COURIER.slip; } else if (D.crashT <= 0) s.crashed = false;
      R.gap = clamp(R.gap - COURIER.close * dt, COURIER.min, COURIER.gap + 6);
      if (!s.second && R.gap < COURIER.second.under){ s.second = true; s.rush = 1.6; showBanner('HE HAS MORE IN HIM', 'Stay on him.', 1.8); S.dash(); }
      if (s.rush > 0){ s.rush -= dt; R.gap += COURIER.second.back / 1.6 * dt; }
      const h = Math.min(COURIER.side, halfAt(ROAD.d + S0.a) - 2);
      if (S0.cd <= 0 && S0.a > 16 && q.state === 'chase'){ S0.cd = rand(...COURIER.mines); layMine(S0.x, ROAD.d + S0.a - 2.6); }
      return { x: Math.sin(S0.t * COURIER.turn) * h * (S0.held > G.gt ? 0.2 : 1), a: R.gap + Math.max(0, D.a) * 0.7, side: 9 };
    };
  },
  update(o, s, dt){
    s.t += dt; const e = s.foe;
    if (s.phase === 'chase'){
      if (!e || e.dead || !enemies.includes(e)){
        s.phase = 'out'; s.t = 0; FIELD.role.courier = null; turnInto('out', ROAD.d + 230); R.out = 1; S.reward(2);
        burst(V3(playerPos().x, 1.6, playerPos().z), 0x7affc8, 26, 6, 4, 1);
        showBanner('YOU HAVE THE CASE', s.how === 'leap' ? 'His speeder, his case. He can walk.' : 'It came off his speeder, and you were there to catch it.', 2.8);
        s.end = ROAD.segs[ROAD.segs.length - 1].from; return;
      }
      wing(LEGS.courier, s, dt); const g = Math.max(0, Math.round(e.saddle ? e.saddle.a - D.a : 0));
      setObjectiveHud({ kicker: API.kick(), title: o.title, frac: clamp(1 - (R.gap - COURIER.min) / (COURIER.gap - COURIER.min), 0, 1), status: g + ' M AHEAD OF YOU' });
      return;
    }
    // out into the open, and slowing down
    for (const q of enemies) if (!q.dead && q.saddle && q.saddle.bike){ q.dummy = true; q.saddle.a -= dt * 8; if (q.saddle.a < -40) q.dead || (q.state = 'fade', q.st = 0); }
    setObjectiveHud({ kicker: API.kick(), title: o.title, status: 'GET CLEAR OF THE MINE', frac: 1 });
    if (ROAD.d > s.end + 30){ FIELD.want = 24; if (!s.eased){ s.eased = ROAD.d; } return ROAD.d > s.eased + 60; }
  },
};
const LEG = { narrows: NARROWS, skiff: SKIFF_LEG, courier: COURIER_LEG };
export const RIDE_KIND = {
  cue: 'chase',
  music: (o, s) => ({ urgency: o.leg === 'courier' ? 0.9 : 0.6, danger: riders() > 3 || o.leg === 'skiff', focus: s.phase === 'out' }),
  begin: (o, s) => LEG[o.leg].begin(o, s), update: (o, s, dt) => LEG[o.leg].update(o, s, dt),
};
export function rideFrac(o, s){ return o.leg === 'narrows' ? clamp((ROAD.d - s.from) / Math.max(1, s.end - s.from), 0, 1) : o.leg === 'skiff' ? (s.up ? 1 - crewLeft() / Math.max(1, s.n) : 0) : s.phase === 'out' ? 1 : 1 - R.gap / COURIER.gap; }
// (the dev console and the tests: straight to the end of a leg)
export function skipRide(o, s){
  if (o.leg === 'narrows') turnInto('flats'); else if (o.leg === 'skiff'){ for (const e of FIELD.deck ? FIELD.deck.crew : []) e.saddle && (e.state = 'fade', e.st = 0); sinkSkiff(); turnInto('mine'); }
  else { FIELD.role.courier = null; if (s.foe && enemies.includes(s.foe)){ s.foe.state = 'fade'; s.foe.st = 0; } turnInto('out'); R.out = 1; }
}
/* the wire */
const r2 = n => Math.round(n * 100) / 100;
export const rideSnap = () => onRoad() ? { d: r2(ROAD.d), v: r2(ROAD.v), sd: ROAD.seed, sg: ROAD.segs.map(g => [g.kind, g.from]), w: FIELD.want, m: ROAD.rows.filter(o => o.mine && !o.gone).map(o => [o.id, r2(o.x), r2(o.s)]), r: ridersSnap(), k: skiffSnap() } : undefined;
export function rideSync(w){
  if (!w || !onRoad()) return;
  if (ROAD.seed !== w.sd){ startRoad(w.sd, w.sg[0][0]); ROAD.d = w.d; ROAD.next = Math.max(0, Math.floor(w.d / 76)); ROAD.rows = []; ROAD.segs = w.sg.map(([kind, from]) => ({ kind, from })); }
  for (const [kind, from] of w.sg) if (from > ROAD.segs[ROAD.segs.length - 1].from) turnInto(kind, from);
  R.off = w.d - ROAD.d; if (Math.abs(R.off) > 40) ROAD.d = w.d; FIELD.want = w.w;
  R.v = w.v;
  const have = new Set(ROAD.rows.filter(o => o.mine).map(o => o.id)); for (const [id, x, s] of w.m) if (!have.has(id) && !(R.met = R.met || new Set()).has(id)){ R.met.add(id); layMine(x, s, id); }
  skiffSync(w.k); ridersSync(w.r);
}
// a guest's road runs at the host's pace, and closes what gap there is
FIELD.pace = () => G.coopGuest && R.v ? R.v + clamp((R.off || 0) * 1.5, -8, 8) : null;
NET_RIDE.send = (what, e, dir) => { if (G.coopGuest && hooks.twist) hooks.twist(['ride', what, e.nid, dir || 0]); };
export const rideHeard = a => NET_RIDE.heard(a);

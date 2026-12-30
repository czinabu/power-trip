// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// UNDER THE ICE ON HOTH: the two objective kinds of NEVER UP (data/missions-hoth.js), on the map world/arenas/underice.js.
//
//   heavydoor   a door that needs two. You raise it with your hands and keep it up by staying under it; somebody else goes
//               through and sets the lock on the far side. Walk away and it comes down again. Who goes through:
//                 the one who came with you (your Padawan, your foundling, your second: allies/apprentice.js) · in a party, any
//                 other player · with neither, whoever has been tapping sets it from the inside, slower
//               at, r: where you stand · lock: the far side's work · lift, work: s of each · waves: what comes meanwhile
//   relay       stay by something while it gets a call through: at, r, time, awayRate · waves
//   waves: [{ t: s in, group, spots: [[x, z]…] places they come out of, line: a banner }]
//
// The host runs both. How high the door hangs goes to the other screens (doorSnap), and each one lets a body under it by that.

import { G, enemies, shared } from '../state.js';
import { V3, clamp, rand } from '../utils.js';
import { players, targetable } from '../player/players.js';
import { doorsOpen, setDoorsOpen } from '../world/doors.js';
import { DOOR } from '../world/arenas/underice.js';
import { sparks, puff } from '../fx/ink.js';
import { S } from '../audio/sfx.js';
import { event } from '../audio/events.js';
import { showBanner } from '../ui/banners.js';
import { bark } from '../fx/barks.js';
import { net, connected } from '../net/session.js';
import { mate } from '../allies/company.js';
import { apprenticeName } from '../allies/apprentice.js';
import { offerWork, takeWork } from './handwork.js';
import { makeBeacon, pulseMarker, setObjectiveHud, heroIn } from './objectives.js';
import { playScene } from './cutscene.js';
import { partyWave } from './flow.js';
import { HAND } from '../data/handwork.js';

let API = { mark: (m) => m, spawn(){}, cast: (g) => g, alive: () => false, kick: () => '', color: () => 0xffffff };
export function bindHeavyDoor(api){ API = { ...API, ...api }; }

const D = { k: 0, on: false, dustT: 0 };   // k: how far up the door is, 0 down .. 1 up
const PASS = 0.5, SAG = 0.2, SET = 9;      // a body goes under it from here · how much of it a second alone costs · s before whoever is inside gets to the lock
const near = (x, z, r) => players.filter(h => (targetable(h) || h.local) && Math.hypot(h.pos.x - x, h.pos.z - z) < r);

function waves(o, s, dt){
  s.wt = (s.wt || 0) + dt; s.foes = (s.foes || []).filter(API.alive);
  (o.waves || []).forEach((w, i) => {
    if (s.wt < w.t || (s.sent ||= new Set()).has(i)) return;
    s.sent.add(i);
    const list = [], cast = API.cast(w.group); for (const t in cast) for (let n = 0; n < cast[t]; n++) list.push(t);
    partyWave(list).forEach((t, n) => { const [x, z] = w.spots[n % w.spots.length], e = API.spawn(t, x + rand(-0.9, 0.9), z + rand(-0.9, 0.9)); if (e) s.foes.push(e); });
    if (w.line) showBanner('', w.line, 1.8);
  });
  return s.foes.length;
}

/* the one who goes through for you: on your side of it until it is up, then at the lock */
const runner = () => { const n = !connected() && apprenticeName(), a = n && mate(n); return a && a.state !== 'down' && !a.net ? a : null; };
const send = (a, x, z) => { if (a.ord.kind !== 'hold' || a.ord.at.x !== x) a.ord = { kind: 'hold', at: V3(x, 0, z) }; };
const release = (a) => { if (a) a.ord = { kind: 'follow' }; };

export const HEAVYDOOR_KIND = {
  cue: 'defend',
  music: (o, s) => ({ urgency: s.set / o.work, danger: s.up && D.k < 0.7, focus: true }),
  begin(o, s){ s.up = false; s.lift = 0; s.set = 0; s.upT = 0; D.k = 0; s.mark = API.mark(makeBeacon(o.at[0], o.at[1], 0, API.color(), o.r / 0.9)); },
  update(o, s, dt){
    const [x, z] = o.at, on = heroIn(x, z, o.r), a = runner(), left = s.up || s.set ? waves(o, s, dt) : 0, foes = left ? ' · ' + left + ' LEFT' : '';
    if (s.done){ if (s.after != null && (s.after -= dt) <= 0) s.over = true; return s.over; }
    pulseMarker(s.mark, dt, G.gt); s.mark.userData.beam.visible = !on;
    if (!s.up){   // get it up
      offerWork({ id: 'heavydoor', x, z, r: o.r, kind: 'beat', what: 'raise' });
      const w = takeWork('heavydoor');
      s.lift = clamp(s.lift + (on ? dt * HAND.idle : -dt * 0.4) + w, 0, o.lift); D.k = Math.max(0, s.lift / o.lift);
      if (w > 0){ S.boom(V3(x, 1, z), 0.25); G.shake = Math.max(G.shake, 0.12); }
      setObjectiveHud({ kicker: API.kick(), title: o.title, frac: D.k, status: (s.set ? 'IT CAME DOWN · RAISE IT AGAIN' : 'RAISE THE DOOR') + foes, warn: !!s.set });
      if (s.lift < o.lift) return;
      s.up = true; D.k = 1; s.upT = 0;
      if (!s.told){ s.told = true; const W = a ? o.words.mate.map(w => w.replace('%n', a.def.name)) : connected() ? o.words.party : o.words.alone; showBanner(W[0], W[1], 3.6, { kicker: 'THE DOOR NEEDS TWO' }); if (a) bark(a.group, o.words.go, { color: '#bfe8ff' }); }
      return;
    }
    // it stays up as long as you do. (Nobody it comes down on is hurt: it only shuts)
    s.upT += dt; D.k = clamp(D.k + (on ? dt * 0.7 : -dt * SAG), 0, 1);
    const [lx, lz] = o.lock;
    let rate = 0, who = '';
    if (connected()){
      const there = near(lx, lz, 2.8), under = near(x, z, o.r).filter(h => !there.includes(h));
      rate = there.length && under.length ? 1.35 : 0; who = there.length ? 'SETTING THE LOCK' : 'ONE OF YOU GO THROUGH';
      if (!rate && s.upT > SET * 2 && under.length){ rate = 0.5; who = 'SOMEONE INSIDE IS AT THE LOCK'; }
    } else if (a){
      if (D.k > PASS) send(a, lx, lz + 0.9);
      const at = Math.hypot(a.group.position.x - lx, a.group.position.z - lz) < 2.6;
      rate = at ? 1 : 0; who = a.def.name + (at ? ' IS AT THE LOCK' : ' IS GOING THROUGH');
      if (!at && s.upT > 14) a.group.position.set(lx, 0, lz + 0.9);   // (held up on the way)
    } else { rate = s.upT > SET ? 0.75 : 0; who = rate ? 'SOMEONE INSIDE IS AT THE LOCK' : 'HOLD IT UP'; }
    if (D.k <= PASS) rate = 0;
    s.set = Math.min(o.work, s.set + dt * rate);
    if (rate && Math.random() < dt * 5) sparks(V3(lx, 1.1, lz), 0xffc070, 3, 5);
    setObjectiveHud({ kicker: API.kick(), title: o.title, frac: s.set / o.work, status: (on ? who : 'IT\'S COMING DOWN · GET UNDER IT') + foes, warn: !on });
    if (D.k <= 0){ s.up = false; s.lift = 0; G.shake = Math.max(G.shake, 0.4); S.boom(V3(x, 1, z), 0.7); return; }
    if (s.set < o.work) return;
    s.done = true; D.k = 1; release(a); s.mark.visible = false;
    S.boom(V3(x, 2, z), 0.5); showBanner(o.doneLine, o.doneSub || '', 2.4);
    for (const e of [...enemies]) if (API.alive(e) && e.group.position.z > z) e.hp = Math.min(e.hp, 1);   // (what is left of them has had enough: one blow each)
    s.after = 1.4;
    if (o.scene){ s.after = null; let t = 0; API.later(dt => { if ((t += dt) < 1.2) return true; if (!playScene(o.scene, { mark: o.sceneAt, key: 'hoth:' + o.scene, onDone(){ s.after = 0.2; } })) s.after = 0.2; return false; }); }
  },
};

export const RELAY_KIND = {
  cue: 'defend',
  music: (o, s) => ({ urgency: s.prog / o.time, focus: s.in, danger: !s.in }),
  begin(o, s){ s.prog = 0; s.mark = API.mark(makeBeacon(o.at[0], o.at[1], 0, API.color(), o.r / 0.9)); },
  update(o, s, dt){
    const left = waves(o, s, dt), k = s.in = heroIn(o.at[0], o.at[1], o.r);
    s.prog = Math.min(o.time, s.prog + dt * (k ? 1 : o.awayRate ?? 0.3));
    pulseMarker(s.mark, dt, G.gt); s.mark.userData.beam.visible = !k;
    const sent = !o.waves || s.sent && s.sent.size === o.waves.length, through = s.prog >= o.time;
    setObjectiveHud({ kicker: API.kick(), title: o.title, frac: s.prog / o.time, warn: !k && !through, status: (through ? 'CLEAR THE SHELTER' : k ? o.status : 'STAY BY THE TRANSMITTER') + (left ? ' · ' + left + ' LEFT' : '') });
    if (!through || !sent || left) return;
    showBanner(o.doneLine, o.doneSub || '', 2.6); return true;
  },
};
export const underFrac = (o, s) => o.kind === 'relay' ? clamp(s.prog / o.time, 0, 1) : clamp((s.set || 0) / o.work, 0, 1);

/* every frame, on every screen: the door hangs where the host has it, and lets a body under once it is high enough.
   past: the door objective is behind us (a retry from further along) */
export function updateHeavyDoor(dt, past){
  const H = shared.heavyDoor; if (!H) return;
  if (past) D.k = 1;
  const y = DOOR.gap + (DOOR.h - 0.4) * D.k, was = H.g.position.y;
  H.g.position.y += (y - was) * Math.min(1, dt * 9);
  if (Math.abs(y - was) > 0.05 && (D.dustT -= dt) <= 0){ D.dustT = 0.12; puff(V3(H.x + rand(-4, 4), 0.3, H.z + rand(-0.8, 0.8)), 0xd8e8f8, 0.7, 0.8, V3(0, 0.7, 0)); }
  const open = D.k > PASS || past ? 1 : 0;
  if (doorsOpen() !== open){ setDoorsOpen(open); if (!open) event('split', V3(H.x, 0, H.z), { k: 0.8 }); }
  H.g.visible = true;   // (open, it hangs overhead: it doesn't vanish)
}
export const doorSnap = () => shared.heavyDoor ? Math.round(D.k * 100) / 100 : undefined;
export function doorSync(k){ if (net.role === 'guest' && k != null) D.k = k; }
export function clearHeavyDoor(){ D.k = 0; }

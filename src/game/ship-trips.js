// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SHIP IN THE STORY (data/ship-trips.js has the words, flight/flight.js flyTrip the flying): the marked spot at home sets you off
// by ship, and a mission that ends at home brings you in by ship (game/go-home.js).
//   setOff(go)   from the spot: off the pad and out to the next mission's world, then go(). → false: no flight to be had (a party, a
//                hero whose story has no ship in it yet), and the caller goes straight on
//   leaveBy(..)  a mission is over: she climbs away from its world, and you say where to: home, or straight to the next one
//   hopBy(..)    the same where there is no home to go to yet, and nothing to ask: on to the next world
//   flyIn()      home from a mission: out of hyperspace, and down onto the pad you then stand beside (the hub is already up behind it)
// The first time out, the ship is given to you and you fly the jump yourself; from then on one press goes straight to the landing.

import { G, asSix } from '../state.js';
import { SHIP_TRIPS } from '../data/ship-trips.js';
import { GALAXY, homeWorld } from '../data/hero-ships.js';
import { departTo, lastTrip, homeWords } from './go-home.js';
import { storyWords } from './choices.js';
import { storyHero } from '../data/campaign.js';
import { hubOf } from '../data/hub.js';
import { net, connected } from '../net/session.js';
import { onFileSwitch } from '../engine/save-files.js';
import { flyTrip } from '../flight/flight.js';
import { MUSIC } from '../audio/music.js';

const KEY = 'sw_flew_';
let flew = {}; onFileSwitch(() => { flew = {}; });
const flown = (hero) => { if (flew[hero]) return true; try { return localStorage.getItem(KEY + hero) === '1'; } catch(e){ return false; } };
function markFlown(hero){ flew[hero] = true; try { localStorage.setItem(KEY + hero, '1'); } catch(e){} }
const tripsOf = () => { const Y = !asSix() && Object.hasOwn(SHIP_TRIPS, G.hero) ? SHIP_TRIPS[G.hero] : null; return Y && Y.hub === G.hubId && !connected() && net.role !== 'guest' ? Y : null; };
const own = (o, k) => k != null && Object.hasOwn(o, k) ? o[k] : [];

export function setOff(go){
  const Y = tripsOf(), D = Y && departTo(); if (!D) return false;
  const w = D.pick ? null : worldOf(D.c), first = !flown(G.hero) && !D.late, out = homeWords(own(Y.out, D.pick ? 'pick' : D.c.id));
  const talk = first ? { ...Y.first, tunnel: [...Y.first.tunnel, ...out] } : w ? { tunnel: out } : { lift: out };
  if (!flyTrip({ from: homeWorld(G.hubId).id, to: w ? w.id : null, first, name: first ? Y.name : '', talk, done: go })) return false;
  if (first){ markFlown(G.hero); MUSIC.shipIn(12, 4); }
  return true;
}
const worldOf = (c) => c && GALAXY.find(w => w.missions.includes(c.mission)) || null;
const plain = (t) => String(t).toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/'S\b/g, "'s").replace(/^The /, 'the ');
// (from a mission there is no hub under her yet: the one she belongs to is this hero's)
const awayOf = () => { const Y = !G.hub && !asSix() && storyHero() === G.hero && Object.hasOwn(SHIP_TRIPS, G.hero) ? SHIP_TRIPS[G.hero] : null; if (!Y || connected() || net.role === 'guest') return null; G.hubId = hubOf(G.hero); return Y; };
export function leaveBy(done, next, home, on){
  const Y = awayOf(), from = worldOf(done), to = worldOf(next); if (!Y || !from) return home();
  const o = { away: true, from: from.id, to: to && to.id, talk: { tunnel: storyWords(own(Y.out, next && next.id)) || [] }, done: (k) => (k === 'on' ? on : home)(),
    // (the first time there is a home nobody has shown you yet, so she just goes there)
    pick: { home: homeWorld(G.hubId).id, auto: !flown(G.hero) && done.id === Y.firstHome ? 'home' : null, stay: 'Back to the temple', on: to ? 'Straight to ' + plain(to.name) : 'Choose the next mission' } };
  if (!flyTrip(o)) home();
}
export function hopBy(done, next, on){
  const Y = awayOf(), from = worldOf(done), to = worldOf(next); if (!Y || !from || !to || !done || !Object.hasOwn(Y.hop, done.id)) return false;
  return flyTrip({ away: true, from: from.id, to: to.id, talk: { tunnel: Y.hop[done.id] }, pick: { auto: 'on' }, done: on });
}
export function flyIn(){
  const Y = tripsOf(), from = Y && lastTrip(); if (!from) return false;
  return flyTrip({ to: homeWorld(G.hubId).id, home: true, talk: { tunnel: homeWords(own(Y.back, from)) } });
}

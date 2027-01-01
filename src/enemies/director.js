// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Attack tokens: decides which melee foes may close in and swing, and how many ranged foes may fire at once.

import { ENGAGE } from '../data/enemies.js';
import { rand } from '../utils.js';
import { G, enemies, shared } from '../state.js';
import { fwd, playerPos } from '../player/helpers.js';
import { navDist, navClass, navLineClear, navClearance } from './nav.js';
import { GRENADE } from '../data/tactics.js';
import { grenades } from './grenades.js';
import { assignApproach } from './tactics.js';
import { players, localPlayer } from '../player/players.js';
import { duelOf, shotDue, roomOf } from './bubble.js';
import { BUBBLE } from '../data/duel-bubble.js';
import { ordinaryJediThreat } from '../allies/jedi-engagement.js';
import { unaware } from './patrol.js';
import { gapMul, steppingIn } from './plans.js';
import { PACK, bearing, wrapBearing, waitScore, assignSupportAngles, supportHeading } from './group-pressure.js';

// hostile melee foes that take turns (bombers rush regardless; the Warbringer runs its own leap pattern)
// (a trooper busy with one of the hero's squadmates, allies/squad.js, is out of the queue until it turns back)
// (nor one with a part to play in its side's way of fighting: enemies/ways.js)
export const usesToken = e => !e.t.beast && !e.converted && !e.onAlly && !e.wayBusy && !e.dead && !e.t.ranged && !e.t.bomber && !e.warbringer;
const ACTIVE = { windup: 1, strike: 1, cast: 1 };
const LEFT = { ragdoll: 1, fade: 1, yield: 1, spared: 1, held: 1 };   // out of the fight for good
const LOST = { stagger: 1, knockdown: 1, getup: 1, ragdoll: 1, stasis: 1, fade: 1, yield: 1, spared: 1, held: 1 };

// ATTACK TURNS: one or two melee foes at a time, by difficulty, never more
export function meleeSlots(){
  return Math.max(1, Math.min(ENGAGE.maxSlots, ENGAGE.meleeSlots[G.diff] ?? ENGAGE.meleeSlots.knight));
}
const handoff = () => ENGAGE.handoff[G.diff] ?? ENGAGE.handoff.knight;
// a duellist: a saber or staff fighter in a form (enemies/foeform.js) or a named champion (game/mission.js)
export const isDuellist = e => !!(e.ff || e.champion);
const duelSlots = () => ENGAGE.duelSlots[G.diff] ?? ENGAGE.duelSlots.knight;
const duelHandoff = () => ENGAGE.duelHandoff[G.diff] ?? ENGAGE.duelHandoff.knight;
// may this waiting foe take a turn now? (one duellist at a time, a breath between them; no trooper turns beside a champion)
const mayStep = (e, l) => isDuellist(e) ? l.duel < (l.pair ? 1 : duelSlots()) && G.gt >= l.duelGap && (!l.pair || owed(e, l)) : !l.champ;
/* TWO AGAINST ONE (data/enemies.js ENGAGE.trade): exactly two duellists on a hero trade turns. `turn` is the one it is owed
   to, `dropToken` picks it as a turn ends; the other steps in only once that one can't or won't for `patience` s */
function owed(e, l){ return !l.pair.includes(l.turn) || l.turn === e || G.gt > l.duelGap + ENGAGE.trade.patience; }
const pairUp = (l) => {
  const T = ENGAGE.trade, near = [];
  for (const e of enemies){
    if (e.dead || !isDuellist(e) || !usesToken(e) || e.dummy || e.sparring || e.state === 'spawn' || LEFT[e.state] || laneOf(e) !== l) continue;
    const pp = (e.hero || localPlayer).pos, p = e.group.position;
    if (pp && Math.hypot(p.x - pp.x, p.z - pp.z) < T.near) near.push(e);
  }
  return near.length === 2 ? near : null;
};
// the foe this one trades turns with, or null; and whether it is the one waiting
export const tradesWith = e => { const p = e.tradePair; return p && !e.dead && !p.dead ? p : null; };
export const onDeck = e => !!tradesWith(e) && !e.token;
/* one queue per hero: solo there is just this browser's; in online co-op each hero gets their own attack turns, so a
   partner doesn't use up yours. held = tokens held this frame · gap = no new turn is handed out before this game time */
const lanes = new Map();
const laneOf = (e) => { const h = e.hero || localPlayer; let l = lanes.get(h); if (!l) lanes.set(h, l = { held: 0, gap: 0, duel: 0, duelGap: 0, champ: false, hero:h }); return l; };

// Ordinary nearby hostile blades only; authored formations, mission roles,
// named fights, explicit companion targets and guest-owned puppets keep their
// original behavior. This never changes any foe's actual target.
const packEligible = (e,h,includePaused=false) => ordinaryJediThreat(e,e.type==='grunt',shared.boss,shared.finale)
  && !e.net && !e.way && !e.waySpot && !e.rooted && !unaware(e) && !e.onAlly && !e.allyTgt
  && (!e.jediEngagement || e.jediEngagement===h) && !(e.mindT>G.gt)
  && (includePaused||e.state==='chase'||e.state==='recover'||ACTIVE[e.state])
  && Math.hypot(e.group.position.x-h.pos.x,e.group.position.z-h.pos.z)<PACK.near;
function packMembers(l,includePaused=false){
  const h=l.hero;
  if(!h?.pos||h.down||roomOf(h))return [];
  const duel=duelOf(h)?.foe;
  if(duel&&!packEligible(duel,h,includePaused))return [];
  // A named fighter nearby may own the duel even before its bubble is up.
  if(enemies.some(e=>!e.dead&&(e.champion||e.warbringer||e===shared.boss||e===shared.finale)&&(!e.hero||e.hero===h)&&e.group&&Math.hypot(e.group.position.x-h.pos.x,e.group.position.z-h.pos.z)<ENGAGE.championRing))return [];
  return enemies.filter(e=>(e.hero||localPlayer)===h&&packEligible(e,h,includePaused));
}
function supportRoom(e,h,a,ring){
  const p=e.group.position,q=h.pos,cls=navClass(.7*(e.t.scale||1)),b=bearing(p,q),d=Math.hypot(p.x-q.x,p.z-q.z);
  const goal={x:q.x+Math.sin(a)*ring,z:q.z+Math.cos(a)*ring};
  const mid=b+Math.max(-.30,Math.min(.30,wrapBearing(a-b))),r=d+Math.max(-.7,Math.min(.7,ring-d));
  const step={x:q.x+Math.sin(mid)*r,z:q.z+Math.cos(mid)*r};
  return navClearance(goal.x,goal.z)>.9 && navLineClear(p.x,p.z,step.x,step.z,cls);
}
function setPack(l,members){
  const h=l.hero;
  if(members.length<3){l.pack=null;return;}
  const holders=members.filter(e=>e.token||ACTIVE[e.state]);
  const lead=holders.find(e=>ACTIVE[e.state])||holders[0]||(members.includes(l.last)?l.last:null)||members.reduce((a,b)=>Math.hypot(a.group.position.x-h.pos.x,a.group.position.z-h.pos.z)<=Math.hypot(b.group.position.x-h.pos.x,b.group.position.z-h.pos.z)?a:b);
  const waiting=members.filter(e=>!e.token&&!ACTIVE[e.state]&&e!==lead&&!l.pair?.includes(e));
  const prior=l.pack;
  const same=prior&&prior.lead===lead&&prior.waiting.length===waiting.length&&waiting.every(e=>prior.waiting.includes(e));
  if(!same||prior.next<=G.gt||prior.next>G.gt+1){
    const b=bearing(lead.group.position,h.pos),anchors=[b,...holders.filter(e=>e!==lead).map(e=>bearing(e.group.position,h.pos))];
    const rows=waiting.map(e=>({e,b:bearing(e.group.position,h.pos)}));
    const angles=assignSupportAngles({lead:b,anchors,support:rows,prior:e=>prior?.angles.get(e),reachable:({e},a)=>supportRoom(e,h,a,e.t.range+ENGAGE.ringPad)});
    l.pack={lead,waiting,angles,next:G.gt+PACK.recheck};
  }
  for(const [e,angle] of l.pack.angles)e.packSupport={lead,angle,hero:h};
}
// In the actual chase/ring steering pass, only use a route that remains open.
// If a pillar, crowd, narrow corridor or the player invalidates it this frame,
// fall back to the existing ring/nav/avoidance, not a direct move through walls.
export function packSide(e,hero,ring){
  const r=e.packSupport;
  if(!r||r.hero!==hero||r.lead.dead||e.token||e.openUntil>G.gt||e.wideUntil>G.gt||!packEligible(e,hero)||!supportRoom(e,hero,r.angle,ring))return null;
  return supportHeading({angle:r.angle,current:bearing(e.group.position,hero.pos),time:G.gt,phase:r.angle});
}

// once per frame, before the AI runs: drop tokens from foes that can't use them, then hand free ones to the
// closest waiting foes
export function updateDirector(dt){
  for (const [h, l] of lanes){
    if (!players.includes(h)){ lanes.delete(h); continue; }   // a partner who left
    l.held = 0; l.duel = 0; l.champ = false; l.waiting = null;
    if (l.gap > G.gt + 5) l.gap = 0;   // the clock restarted with a new run
    if (l.duelGap > G.gt + 5) l.duelGap = 0;
  }
  // a champion close to its hero makes that hero's fight one on one (ENGAGE.championRing)
  for (const e of enemies){
    if (!e.champion || e.dead || e.converted) continue;
    const pp = (e.hero || localPlayer).pos, p = e.group.position;
    if (pp && Math.hypot(p.x - pp.x, p.z - pp.z) < ENGAGE.championRing) laneOf(e).champ = true;
  }
  // a hero in a DUEL BUBBLE (enemies/bubble.js: a boss, or a duellist on its turn) is one on one the same way
  for (const h of players) if (duelOf(h)){ let l = lanes.get(h); if (!l) lanes.set(h, l = { held: 0, gap: 0, duel: 0, duelGap: 0, champ: false, hero:h }); l.champ = true; }
  for (const e of enemies){ e.tradePair = null; e.packSupport=null; e.packCadence=false; }
  for (const l of lanes.values()){ l.pair = pairUp(l); if (l.pair){ l.pair[0].tradePair = l.pair[1]; l.pair[1].tradePair = l.pair[0]; } else l.turn = null; }
  for (const e of enemies){
    if (e.tokenRest > 0) e.tokenRest -= dt;
    if (!usesToken(e) || LOST[e.state]){ if (e.token) dropToken(e); continue; }
    const l = laneOf(e);
    if (e.token && e.tokenLane !== l){ dropToken(e); continue; }   // it turned to the other hero: that turn was for this one
    if (e.token){
      e.tokenT += dt;
      // a holder that never got its swing off (blocked, kited, boxed in) gives way so the queue keeps moving
      if (e.tokenT > ENGAGE.tokenHold && !ACTIVE[e.state]){ dropToken(e); continue; }
      if (!e.champion && !isDuellist(e) && l.champ){ dropToken(e); continue; }   // a champion stepped in: the troops give it the floor
      l.held++; if (isDuellist(e)) l.duel++;
    } else if (e.state === 'chase' && !(e.tokenRest > 0)){
      // closest by WALKING distance, so a foe right behind a wall doesn't take a turn it can't use
      // (the walking field leads to this browser's hero: a partner's queue goes by straight-line distance)
      const h = e.hero || localPlayer, pp = h.pos, p = e.group.position, dx = p.x - pp.x, dz = p.z - pp.z;
      let d = Math.sqrt(dx*dx + dz*dz);
      if (h.local){ const walk = navDist(p.x, p.z, navClass(0.7 * (e.t.scale || 1))); d = Number.isFinite(walk) ? Math.max(walk, d) : d + 20; }
      (l.waiting ||= []).push({ e, d });
    }
  }
  for (const l of lanes.values()){
    const members=packMembers(l),pack=members.length>=3;
    // The pressure director owns the tempo for a crowded target. Keep the
    // original cadence ranges rather than letting aggressive form strings
    // monopolize a shared attack lane. Temporarily staggered group members
    // still count; when the fight shrinks or splits, normal personality returns.
    const crowd=packMembers(l,true);
    if(crowd.length>=3)for(const e of crowd)e.packCadence=true;
    if(pack){
      for(const e of members){
        if(e.token||ACTIVE[e.state]||e.state!=='chase'){e.packWaitAt=null;continue;}
        if(e.packWaitAt==null||e.packWaitAt>G.gt||e.packWaitLane!==l||G.gt-(e.packWaitSeen??-99)>.3){e.packWaitAt=G.gt;e.packWaitLane=l;}
        e.packWaitSeen=G.gt;
      }
    }else for(const e of members)e.packWaitAt=null;
    const free = meleeSlots() - l.held;
    if (free <= 0 || !l.waiting || G.gt < l.gap){setPack(l,members);continue;}
    const score=x=>steppingIn(x.e)?x.d-999:pack&&members.includes(x.e)&&!l.pair?.includes(x.e)?waitScore(x.d,G.gt-(x.e.packWaitAt??G.gt),x.e.t.range):x.d;
    l.waiting.sort((a, b) => score(a) - score(b));
    // one foe steps in per beat, so two free slots still fill one after the other; the closest that may step in goes
    const w = l.waiting.find(x => mayStep(x.e, l));
    if (w){ grant(w.e); if (free > 1) l.gap=G.gt+handoff()*.5*gapMul(l.hero); }
    setPack(l,members);
  }
}
function grant(e){ e.packWaitAt=null; e.packSupport=null; const l = laneOf(e); if (l.pair && l.last !== e && l.last) e.turnAt = G.gt; if (isDuellist(e)){ l.kept = l.last === e; l.last = e; l.turn = null; } e.token = true; e.tokenT = 0; e.tokenLane = l; l.held++; if (isDuellist(e)) l.duel++; assignApproach(e); }

export function dropToken(e, rest){
  e.token = false; e.tokenT = 0;
  if (rest) e.tokenRest = rand(ENGAGE.tokenRest[0], ENGAGE.tokenRest[1]);
  const l = e.tokenLane || laneOf(e);
  l.gap = G.gt + handoff() * gapMul(l.hero);   // a breath before the next one steps in
  if (isDuellist(e)) l.duelGap = G.gt + duelHandoff();   // ...and a longer one before the next duellist does
  const o = l.pair && l.pair.includes(e) && !e.dead ? l.pair.find(x => x !== e) : null;
  if (o){   // two against one: over to the other (or, now and then, straight on with this one), once you have had your opening
    const T = ENGAGE.trade, open = Math.max(e.openUntil || 0, e.wideUntil || 0, LOST[e.state] ? G.gt + T.open : 0) - G.gt;
    l.turn = !l.kept && !(open > 0) && Math.random() < T.again ? e : o;
    l.turn.tokenRest = 0;
    l.duelGap = G.gt + Math.max(T.handoff[G.diff] ?? T.handoff.knight, Math.min(T.open, open));
  }
  e.tokenLane = null;
}

// a swing that comes outside the queue (a riposte, a feint's real follow-up) still needs a turn: keep the one this
// foe holds, or take a free one at once. False means the slots are full and it backs off instead
export function claimToken(e){
  if (e.token) return true;
  const l = laneOf(e);
  if (!usesToken(e) || l.held >= meleeSlots()) return false;
  if (isDuellist(e) ? l.duel >= (l.pair ? 1 : duelSlots()) : l.champ) return false;   // (a free turn, but not this foe's: see mayStep)
  grant(e);
  return true;
}

// a ranged foe may start a wind-up only while fewer than its class's slots (more late in the run) are already
// aiming: blasters, jet troopers and officers share one pool, marksmen and grenadiers each have their own
const fireClass = t => t.sniper ? 'sniper' : t.grenade ? 'grenade' : 'line';
const lastAim = new WeakMap();   // hero → when a line trooper last took aim at them
export function noteAim(e, hero = localPlayer){ if (e.t.ranged && fireClass(e.t) === 'line') lastAim.set(hero, G.gt); }
// (each hero has their own pool in online co-op: `hero` is who this one would fire at)
export function rangedSlotFree(t, hero = localPlayer){
  const c = fireClass(t);
  let n = 0;
  for (const e of enemies) if (!e.dead && !e.converted && !e.onAlly && e.t.ranged && e.state === 'windup' && fireClass(e.t) === c && (e.hero || localPlayer) === hero) n++;   // fire at the squad doesn't use your slots
  const late = (G.waveTotal || 0) >= ENGAGE.lateAt;
  let cap = c === 'sniper' ? (late ? ENGAGE.sniperSlotsLate : ENGAGE.sniperSlots)
    : c === 'grenade' ? (late ? GRENADE.slotsLate : GRENADE.slots)
    : (late ? ENGAGE.rangedSlotsLate : ENGAGE.rangedSlots);
  if (duelOf(hero)) cap = Math.min(cap, BUBBLE.rangedSlots[c]);   // a hero in a duel: fewer guns on them (data/duel-bubble.js)
  if (!shotDue(hero, n) || n >= cap) return false;
  if (c === 'line'){ const ago = G.gt - (lastAim.get(hero) ?? -99); if (ago >= 0 && ago < ENGAGE.aimGap[hero.mando ? 'mando' : hero.trooper ? 'trooper' : 'jedi'] * (late ? ENGAGE.aimGapLate : 1)) return false; }
  if (c === 'grenade' && !grenadeFree(hero, late)) return false;
  return true;
}
// DETONATOR PACING — however many grenadiers there are, the throws at one hero come one at a time with room to breathe
// between them, and only a couple are ever burning down around them at once (data/tactics.js GRENADE.gap / maxLive)
const lastNade = new WeakMap();
export function noteGrenade(hero = localPlayer){ lastNade.set(hero, G.gt); }
function grenadeFree(hero, late){
  if (G.gt - (lastNade.get(hero) ?? -99) < (late ? GRENADE.gapLate : GRENADE.gap)) return false;
  const hp = hero.pos;
  if (!hp) return true;
  let live = 0;
  for (const g of grenades) if (!g.friendly && !g.vel && Math.hypot(g.ring.position.x - hp.x, g.ring.position.z - hp.z) < GRENADE.liveR) live++;
  return live < GRENADE.maxLive;
}

// is this spot behind the camera? swings wound up there get a longer, fairer tell
export function behindCamera(pos){
  const pp = playerPos(), f = fwd();
  const dx = pos.x - pp.x, dz = pos.z - pp.z, l = Math.hypot(dx, dz) || 1;
  return (dx*f.x + dz*f.z) / l < -0.25;
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE DUEL STEP, judged (data/mobility.js MOBILITY.step; the step itself is player/mobility.js duelStep):
//   HELD     SHIFT still down a moment into the step stretches it into the Force dash (player/movement.js stretchDash)
//   CLEAN    timed on the blow and taken away from the side it comes from: the cut goes by and its owner is open
//   SPAMMED  step after step is shorter and less safe, and a strong foe learns the way you always go
// Which way answers which cut: one from your left, step right; from your right, step left; overhead or a thrust, either
// side; at the legs, back. (Your guard goes TOWARD the blade, your feet go AWAY from it.) A blow with no line of its own (a
// trooper's baton, a brute's axe) only asks for the timing.

import { MOBILITY } from '../../data/mobility.js';
import { GUARD_AIM } from '../../data/duel-guard.js';
import { CFG } from '../../data/config.js';
import { G, keys, enemies, player, isGunner } from '../../state.js';
import { V3 } from '../../utils.js';
import { floater } from '../../fx/floaters.js';
import { showBanner } from '../../ui/banners.js';
import { playerPos, dashSafe } from '../helpers.js';
import { onMe } from '../../enemies/damage.js';
import { dropToken } from '../../enemies/director.js';
import { skilled, named, missedYou } from '../../enemies/duel.js';
import { perfectDodge } from '../damage.js';
import { stretchDash } from '../movement.js';
import { formMob } from '../mobility.js';
import { hooks } from '../../net/run.js';

const AWAY = { L: 'R', R: 'L', H: 'LR', T: 'LR', Lo: 'B' };
const at = (list, n) => list[Math.min(n, list.length - 1)];

/* STEP AFTER STEP: its place in the run (0 = fresh). Call it once as a step begins; the Force dash counts in the same run. */
export function stepRun(){
  const T = MOBILITY.step.tired;
  player.dodgeRun = G.gt - (player.dodgeRunAt ?? -99) < T.gap ? (player.dodgeRun || 0) + 1 : 1;
  player.dodgeRunAt = G.gt;
  return player.dodgeRun - 1;
}
export const stepSafe = n => at(MOBILITY.step.tired.safe, n);
export const stepShort = n => at(MOBILITY.step.tired.dist, n);

// the step begins (player/mobility.js duelStep): what the judging needs of it
export function beginStep(dir, n){
  const pp = playerPos();
  player.step = { at: G.gt, x: pp.x, z: pp.z, dx: dir.x, dz: dir.z, n, hold: true };
  noteStep(player.step, null);
  if (hooks.stepped) hooks.stepped(player.step);   // co-op: the host's duellists learn a guest's habits too (net/foefire.js)
}
const stepping = () => !isGunner() && player.dodgeKind === 'roll' && !!player.step && G.gt >= player.step.at;
// still in it, or only just out of it: a blow landing now is judged against the step
const stepLive = () => stepping() && G.gt - player.step.at < MOBILITY.step.time + MOBILITY.step.clean.linger;

/* Which way a step went as someone standing at `from` sees it: toward (F), away (B), to your right (R) or left (L) as you face
   them. A slanted step is two of them. */
export function stepWays(st, from){
  let ux = from.x - st.x, uz = from.z - st.z;
  const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
  const A = MOBILITY.step.clean.along, side = st.dz * ux - st.dx * uz, to = st.dx * ux + st.dz * uz;
  return (side >= A ? 'R' : side <= -A ? 'L' : '') + (to >= A ? 'F' : to <= -A ? 'B' : '');
}
// did this step go the right way for a blow on `line`? (MAKASHI's half step back clears any cut; DJEM SO and JUYO go in under it)
export function rightWay(line, from){
  if (!stepping() || !line) return true;
  const w = stepWays(player.step, from), kind = (formMob().dodge || {}).kind;
  if ([...(AWAY[line] || 'LRB')].some(c => w.includes(c))) return true;
  if (line === 'T') return false;
  return kind === 'load' && w.includes('B') || (kind === 'drive' || kind === 'pass') && w.includes('F');
}
// the clean step's reward is a crushing answer (data/mobility.js forms.step.crush): Makashi's always, Djem So's going in
export function stepCrush(from){
  if (!stepping() || !(formMob().step || {}).crush) return false;
  return (formMob().dodge || {}).kind !== 'drive' || stepWays(player.step, from).includes('F');
}
// the first well-timed step into the blade's path is explained, once for each save file
const WAY_KEY = 'sw_stepway_seen', READ_KEY = 'sw_stepread_seen';
const once = (key) => { try { if (localStorage.getItem(key) === '1') return false; localStorage.setItem(key, '1'); return true; } catch(e){ return !G[key] && (G[key] = true); } };
const SAYS = { L: 'That cut came from your left: step right.', R: 'That cut came from your right: step left.', H: 'That one came from above: step to either side.', T: 'That was a thrust: step to either side.', Lo: 'That one was at your legs: step back.' };
export function teachWay(line){
  if (once(WAY_KEY)) showBanner('RIGHT MOMENT, WRONG WAY', 'Step away from the side the blow comes from and its owner is left open. ' + (SAYS[line] || ''), 6);
}

/* A BLOW ARRIVES while you step (enemies/ai.js, net/foefire.js, just as it lands or goes by). hits: it would have reached you.
   'clean'   slipped: perfectDodge has paid, and the foe is to be left open (openSlipped)
   'safe'    a step, but not that: at best nothing happens to you
   'caught'  it had read you and came along: nothing protects you but your guard
   null      you weren't stepping: the blow is judged as ever */
export function slipBlow(e, hits, line, read){
  if (!stepLive()) return null;
  const p = e.group.position, pp = playerPos();
  if (Math.hypot(p.x - pp.x, p.z - pp.z) > MOBILITY.step.clean.near + (((e.t && e.t.scale) || 1) - 1)) return null;
  if (read && stepWays(player.step, p).includes(read)){
    player.dashT = 0;
    floater(V3(pp.x, pp.y + 0.3, pp.z), 'IT KNEW YOUR STEP', '#ffb35a');
    if (once(READ_KEY)) showBanner('IT READ YOUR STEP', 'Strong duellists learn a habit. Step the same way each time and they cut where you are going: change sides, or block.', 6);
    return 'caught';
  }
  if (hits && !dashSafe()) return 'safe';
  return perfectDodge(p, line) ? 'clean' : 'safe';
}
/* The foe whose blow was slipped: its string ends there and its opening is the longer kind (enemies/duel.js missedYou). */
export function openSlipped(e, mul){
  const C = MOBILITY.step.clean, pl = e.plan;
  e.missK = 'side'; e.slipMul = mul * (pl && pl.chain > 0 && named(e) ? C.midString : 1);
  e.whiffT = Math.max(e.whiffT || 0, C.whiff);
  if (pl) pl.chain = 0;
}
/* DJEM SO's shoulder meets a foe whose blow was just about to land (jedi/form-dodge.js): that is his clean step. Going in, he
   stops the blow before it can go by, so it is judged here. Returns true when it was; call finishDrive once the shove is dealt. */
export function driveInto(e){
  const s = e.net ? e.netState : e.state;
  if (!(s === 'strike' && !e.struck || s === 'windup' && !e.net && e.st < 0.1)) return false;
  return slipBlow(e, false, !e.net && e.dp && e.plan ? e.plan.side : null, null) === 'clean';
}
export function finishDrive(e){
  if (e.net){ if (hooks.slipped) hooks.slipped(e, slipOpens()); return; }   // (the host opens its foe: net/foefire.js)
  leaveOpen(e, slipOpens());
}
// open at once, whatever it had gone on to (its string is over)
export function leaveOpen(e, mul){
  openSlipped(e, mul);
  const miss = e.dead ? 0 : missedYou(e, 'side'); e.missK = null;
  if (!miss || !['windup', 'recover', 'strike', 'chase'].includes(e.state)) return;
  e.state = 'recover'; e.st = miss; e.openUntil = G.gt + miss; e.whiffT = 0; e.plan = null;
  if (e.token) dropToken(e, true);
  e.group.userData.bodyMat.emissiveIntensity = 0;
}
export const slipOpens = () => ((formMob().step || {}).open || 1) * MOBILITY.step.clean.open;

/* A STRONG FOE LEARNS YOUR HABIT. Each one near keeps the last way you stepped and how many times running. */
const studies = e => !e.dead && skilled(e) && !e.sparring && G.diff !== 'padawan' && (named(e) || GUARD_AIM.ranks.includes(e.rank));
// mate: whose step it was (a co-op guest's hero, on the host; null for this screen's own)
export function noteStep(st, mate){
  const X = MOBILITY.step.read;
  for (const e of enemies){
    if (!studies(e) || (mate ? e.hero !== mate : !onMe(e))) continue;
    const p = e.group.position;
    if (Math.hypot(p.x - st.x, p.z - st.z) > X.near) continue;
    const w = stepWays(st, p).replace('F', '')[0] || null;   // (a step in is no habit to punish: it is already in the way)
    e.stepN = w && w === e.stepWay && G.gt - (e.stepAt ?? -99) < X.memory ? (e.stepN || 0) + 1 : w ? 1 : 0;
    e.stepWay = w; e.stepAt = G.gt;
    if (e.stepN === X.after && !mate) floater(V3(p.x, p.y + 1.6, p.z), 'IT READS YOUR STEP', '#ffb35a');
  }
}
// the way it expects you to go with its next cut, or null; asking uses it up
export function readStep(e){
  const X = MOBILITY.step.read;
  if (!((e.stepN || 0) >= X.after) || G.gt - (e.stepAt ?? -99) > X.memory || !studies(e)) return null;
  e.stepN = 0;
  return e.stepWay;
}

/* Every frame (player/update.js): the held step becomes the dash, and the beat after that dash with the guard down. */
export const landingOpen = () => player.dashOpen != null && G.gt >= player.dashOpen && G.gt < player.dashOpen + MOBILITY.dash.open;
export function updateStep(){
  const st = player.step;
  if (st && st.hold){
    if (!stepping() || !keys['shift'] || G.mode !== 'play' || !player.grounded || player.mantle || player.atkT > 0 || player.flinchT > 0) st.hold = false;
    else if (G.gt - st.at >= MOBILITY.step.hold){ st.hold = false; stretchDash(st); }
  }
  if (player.dashOpen == null) return;
  if (G.gt >= player.dashOpen + MOBILITY.dash.open || G.gt < player.dashOpen - CFG.abilities.dash.time - 1) player.dashOpen = null;
  else if (landingOpen()){
    if (player.blockHeld){ player.blockHeld = false; player.guardBack = !!player.guardKey; }   // (RMB still down: it comes back by itself, jedi/guardline.js)
    player.parryT = 0;
  }
}

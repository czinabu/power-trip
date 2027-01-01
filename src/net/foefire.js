// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Foes hurting the guest, co-op phase 2 step 2. The host runs the foes, so it is the host that sees a blow or a shot leave a
// foe; it sends the guest what happened and the GUEST's browser decides what it means for the guest's own hero (block,
// parry, dodge, damage), exactly as in a solo fight. The answer goes back so the foe can react (stagger, rebound).
//   hurt / hres  a melee blow or a lancer's lunge, and how the guest took it
//   bolt / bx    a foe's shot: the guest flies its own copy; whoever spends or turns a bolt first tells the other to drop it
//   blast        a bomb, slam or grenade going off: the guest checks its own hero against it
//   tell / gren  the warning rings and the thrown grenade's landing mark, so the guest can see what is coming

import { soothe } from '../beasts/wilds.js';
import { frontAsked } from '../game/front.js';
import { primeFoe, setOffFx } from '../player/trooper/setups.js';
import { dangerZone, flushFoes, breakShield } from '../enemies/danger.js';
import { G, shared, player, bolts, enemies } from '../state.js';
import { V3 } from '../utils.js';
import { scene } from '../engine/renderer.js';
import { fireBolt } from '../enemies/bolts.js';
import { throwGrenade, grenades, grenadeHurt, grenadeKnock, grenadeCatches } from '../enemies/grenades.js';
import { staggerEnemy } from '../enemies/damage.js';
import { endLunge, paintLungeLine } from '../enemies/tactics.js';
import { gearSeen } from '../enemies/beskar.js';
import { castSeen, castLands } from '../enemies/foe-cast.js';
import { updateAimLine } from '../enemies/specials.js';
import { catchCut } from '../enemies/cut-reach.js';
import { addPosture, drainBreath, netGuardHit, skilled, parriedBlade } from '../enemies/duel.js';
import { slipBlow, openSlipped, leaveOpen, slipOpens, noteStep } from '../player/jedi/step.js';
import { DUEL } from '../data/duel.js';
import { STAGGER, TIER } from '../data/heavy-stagger.js';
import { BOSS_CUTS } from '../data/bosses.js';
import { squadKillPerks } from '../game/creed.js';
import { gainXp } from '../game/progression.js';
import { hurtPlayer } from '../player/damage.js';
import { players } from '../player/players.js';
import { bossBlowResult, spawnBossRing } from '../boss/boss.js';
import { finaleNet, finaleHail, breakMove } from '../boss/finale.js';
import { setAlight } from '../enemies/burning.js';
import { fearAt, shrinkBack } from '../enemies/fear.js';
import { forceLevel } from '../data/force-level.js';
import { victory } from '../game/summary.js';
import { coopMissionDone } from '../game/mission.js';
import { sneakFromGuest } from '../game/infiltrate.js';
import { showBanner } from '../ui/banners.js';
import { remoteComms } from '../game/story.js';
import { blockedOnBlade } from '../player/jedi/clash.js';
import { playerPos } from '../player/helpers.js';
import { tellFx } from '../fx/tells.js';
import { burst } from '../fx/particles.js';
import { spawnGroundShock } from '../fx/vfx.js';
import { castHands } from '../fx/palms.js';
import { lookLevel } from '../data/force-grand.js';
import { partnerPower } from './partner-fx.js';
import { partnerPuppet, partnerMate, hostHero, partnerSix } from './partner.js';
import { S } from '../audio/sfx.js';
import { event, going } from '../audio/events.js';
import { net, on, send, sendTo, guestSlots, connected } from './session.js';
import { hooks } from './run.js';
import { puppetOf, runKind } from './foes.js';
import { addFlow } from '../player/gunner-flow.js';
import { throwHero } from '../player/thrown.js';
import { teamFx } from '../game/teamstrike.js';
import { bossDown } from '../game/autosave.js';
import { strikeFx } from '../fx/strikes.js';
import { twistHeard } from '../game/twists.js';

const asHost = () => net.role === 'host' && connected() && !!runKind() && !G.coopGuest;
const asGuest = () => net.role === 'guest' && connected() && G.coopGuest;
const r2 = (n) => Math.round(n * 100) / 100;
let bidN = 0;

/* ---------------- blows ---------------- */
// host: a blow from foe `e` lands on the partner's hero (`to`, or the one he is on). Returns true when it was sent (so the
// host does no damage itself). dx, dz: which way it throws them (a lunge), or how far too (a shove or a ring: metres)
hooks.hurt = (e, dmg, pos, kind, unblockable, dx, dz, to, read) => {
  if (!asHost()) return false;
  const victim = to || (e === shared.boss ? shared.boss.hero : e.hero), slot = victim && victim.slot || guestSlots()[0];   // the guest this blow is for
  if (!slot) return false;
  const line = e !== shared.boss && e.dp && e.plan ? e.plan.side : '';   // a duellist's strike comes in on a line: their guard meets it there (player/jedi/guardline.js)
  const bcut = kind === 'bossmelee' && e === shared.boss && BOSS_CUTS.cuts[e.cut];   // (which way a duel step has to go against the boss's own cut)
  sendTo(slot, { t: 'hurt', n: e.nid, d: r2(dmg), x: r2(pos.x), y: r2(pos.y), z: r2(pos.z), k: kind, u: unblockable ? 1 : 0, dx: dx ? r2(dx) : 0, dz: dz ? r2(dz) : 0, l: line, rd: read || undefined, hv: kind === 'melee' && e.struckTier || undefined, ff: kind === 'melee' && e.struckTier ? e.ff : undefined, w: bcut ? bcut.line : undefined });
  return true;
};
/* A GUEST'S DUEL STEP (player/jedi/step.js) is judged on the guest's own screen, like a parry. The guest says when it steps, so the
   host's duellists learn its habits too; a blow that goes by a guest who has just stepped is sent as 'past' (it can't hurt), and
   the answer to either says whether it was slipped clean. Returns true when the guest is to say how that miss ends. */
const STEP_WAIT = 0.8;   // s since the guest's step that a miss still waits for its word
hooks.stepped = (st) => { if (asGuest()) send({ t: 'step', x: r2(st.x), z: r2(st.z), dx: r2(st.dx), dz: r2(st.dz) }); };
on('step', (m) => {
  if (net.role !== 'host') return;
  const mate = partnerMate(m.from);
  if (mate){ mate.stepAt = G.gt; noteStep(m, mate); }
});
hooks.past = (e, line, read) => {
  const h = e.hero;
  if (!asHost() || !h || h.local || !(G.gt - (h.stepAt ?? -99) < STEP_WAIT)) return false;
  sendTo(h.slot || guestSlots()[0], { t: 'past', n: e.nid, l: line || '', rd: read || undefined });
  return true;
};
on('past', (m) => {
  if (!asGuest()) return;
  const foe = puppetOf(m.n);
  if (foe && slipBlow(foe, false, m.l || null, m.rd) === 'clean') send({ t: 'hres', n: m.n, r: 'slipped', k: 'past', o: slipOpens() });
});
// the host's foe, slipped by a guest: open, and its string ends there (it may have gone on into the next cut while the word travelled)
function slippedBy(e, o){
  const mul = o > 0 && o < 3 ? o : 1;
  if (e.state === 'strike') openSlipped(e, mul);   // (its own end reads it: enemies/ai.js)
  else leaveOpen(e, mul);
}
hooks.slipped = (e, o) => { if (asGuest()) send({ t: 'hres', n: e.nid, r: 'slipped', k: 'past', o }); };

/* THE INCOMING-BLOW PATH: a blow struck on another screen, judged on this one exactly as a solo fight judges it (block,
   parry, dodge, clash or a hit: player/damage.js hurtPlayer). A host's foe uses it ('hurt' below), and so does another
   player's saber in a duel (net/pvp.js), so whatever defends against a foe defends against a player the same way.
   src: what struck it (a foe's puppet, or null for a player), extra: more for hurtPlayer's opts (the blow's line...) */
export function incomingBlow(dmg, pos, kind, unblockable, src, extra){
  const opts = { ...(unblockable ? { unblockable: true } : {}), src, by: src, ...extra };
  return kind === 'zap' || kind === 'ring' ? hurtPlayer(dmg, null, false, false, false, opts) : hurtPlayer(dmg, pos, false, true, false, opts);
}
on('hurt', (m) => {
  if (!asGuest()) return;
  const foe = puppetOf(m.n), slip = foe && m.k !== 'zap' && m.k !== 'ring' ? slipBlow(foe, true, m.l || null, m.rd) : null;   // (a duel step against it: slipped, or read and followed)
  const res = incomingBlow(m.d, V3(m.x, m.y, m.z), m.k, !!m.u, foe, m.l ? { line: m.l, tier: m.hv, from: m.ff } : m.w ? { stepLine: m.w } : undefined);   // (m.l: the line the host's duellist cut in on)
  if (m.l && foe && (res === 'parried' || res === 'blocked')) catchCut(foe, null);   // (held on this player's blade, as on the host's screen)
  if (res === 'hit' && m.k === 'lunge'){ player.vel.x += m.dx * 9; player.vel.z += m.dz * 9; }
  if (res === 'hit' && (m.k === 'shove' || m.k === 'ring')) throwHero(m.dx, m.dz, Math.hypot(m.dx, m.dz));   // (boss/finale.js throwBack)
  send({ t: 'hres', n: m.n, r: slip === 'clean' ? 'slipped' : res, k: m.k, o: slip === 'clean' ? slipOpens() : undefined });
});

on('hres', (m) => {
  if (net.role !== 'host') return;
  const mate = partnerMate(m.from);   // whoever took the blow
  if (m.n === 'B'){   // the boss's blow: a parry or clash opens him up
    const bp = shared.boss && !shared.boss.net ? shared.boss.group.position : null;
    if (!bp) return;
    let bx = bp.x - (mate ? mate.pos.x : 0), bz = bp.z - (mate ? mate.pos.z : 0);
    const bl = Math.hypot(bx, bz) || 1;
    bossBlowResult(m.r, bx / bl, bz / bl);
    return;
  }
  const e = enemies.find(o => o.nid === m.n);
  if (!e || e.dead) return;
  if (m.r === 'slipped'){ if (m.k !== 'lunge') slippedBy(e, m.o); e.cutRes = 'none'; return; }
  e.cutRes = m.r;   // (as enemies/ai.js keeps the host's own)
  let ax = e.group.position.x - (mate ? mate.pos.x : 0), az = e.group.position.z - (mate ? mate.pos.z : 0);
  const l = Math.hypot(ax, az) || 1; ax /= l; az /= l;   // away from the partner's hero
  if (m.r === 'parried' || m.r === 'clashed'){
    if (m.k === 'lunge') endLunge(e);
    // the Warbringer's posture takes the parry; a full bar breaks it open (duel.js), otherwise it reels as any brute does
    // a SKILLED BLADE: the parry (or the clash) strains its guard and the duel goes on (enemies/duel.js parriedBlade)
    if (skilled(e)){ if (m.r === 'parried') parriedBlade(e, ax, az); else if (!addPosture(e, DUEL.posture.parry, ax, az)){ e.state = 'recover'; e.st = 0.5; } return; }
    if (!(m.k === 'brace' && e.dp && e.dp.brace && addPosture(e, DUEL.posture.parry, ax, az))){ staggerEnemy(e, ax, az); if (m.r === 'parried') e.st *= STAGGER.parried[TIER[e.struckTier]] || 1; }
    if (m.r === 'parried') drainBreath(e, DUEL.breath.parried);
  } else if (m.r === 'blocked' && m.k !== 'lunge') blockedOnBlade(e);
});

/* ---------------- the guest's blows on a duellist's guard ----------------
   The guest's screen decides a cut is turned (enemies/duel.js netDefend), or a kick or shove batters the guard; the posture
   and breath it costs go on the host's real foe, which breaks open there when the bar fills. */
hooks.guard = (e, k, a, l) => { if (asGuest()) send({ t: 'grd', n: e.nid, k, a: r2(a), l }); };
on('grd', (m) => {
  if (net.role !== 'host') return;
  const e = enemies.find(o => o.nid === m.n);
  if (!e || e.dead) return;
  const mate = partnerMate(m.from);
  let ax = e.group.position.x - (mate ? mate.pos.x : 0), az = e.group.position.z - (mate ? mate.pos.z : 0);
  const l = Math.hypot(ax, az) || 1;
  netGuardHit(e, m.k, +m.a || 1, m.l, ax / l, az / l);
});

/* ---------------- shots ---------------- */
hooks.bolt = (b) => {
  if (!asHost()) return;
  b.bid = ++bidN;
  const p = b.mesh.position, d = b.dir;
  send({ t: 'bolt', i: b.bid, n: b.src.nid, p: [r2(p.x), r2(p.y), r2(p.z)], d: [r2(d.x * 100) / 100, r2(d.y * 100) / 100, r2(d.z * 100) / 100], s: b.speed, m: r2(b.dmg) });
};

on('bolt', (m) => {
  if (!asGuest()) return;
  fireBolt(V3(m.p[0], m.p[1], m.p[2]), V3(m.d[0], m.d[1], m.d[2]), m.s, m.m, false, false, puppetOf(m.n));
  const nb = bolts[bolts.length - 1];
  nb.bid = m.i;
  if (m.n === 'B' && shared.boss){   // the Magistrate's barrage and volley bolts are drawn bigger and hotter
    const volley = shared.boss.state === 'volley';
    nb.mesh.material.color.setHex(volley ? 0xff7a2a : 0xffaa33); nb.mesh.scale.set(volley ? 1.5 : 1.3, volley ? 1.9 : 1.6, volley ? 1.5 : 1.3);
  }
});

hooks.bx = (b) => {
  b.bxd = true;
  if (connected()) send({ t: 'bx', i: b.bid });
};

on('bx', (m) => {
  const i = bolts.findIndex(b => b.bid === m.i);
  if (i < 0) return;
  scene.remove(bolts[i].mesh); bolts.splice(i, 1);
});

/* ---------------- blasts ---------------- */
hooks.blast = (pos, r, dmg, kind) => {
  if (!asHost()) return;
  send({ t: 'blast', x: r2(pos.x), y: r2(pos.y), z: r2(pos.z), r, d: r2(dmg), k: kind });
};

// the knock a blast gives (flat speed, lift) by kind: bomber, warbringer slam, volatile elite, grenade
const KNOCK = { a: [16, 6], s: [15, 7], v: [0, 0] };   // (a grenade's: enemies/grenades.js grenadeKnock)

on('blast', (m) => {
  if (!asGuest()) return;
  const pos = V3(m.x, m.y, m.z), pp = playerPos();
  if (m.k !== 'g'){   // a grenade draws its own bang from its landing mark (below)
    burst(V3(m.x, 0.5, m.z), 0xff6a3a, 18, 12, 6); spawnGroundShock(V3(m.x, 0.1, m.z), 0xffd24a, m.r, 0.5, 0.7);
    S.boom(pos, m.k === 's' ? 1.6 : 1.2); G.shake = Math.max(G.shake, 0.8);
  }
  const grenade = m.k === 'g';
  const inside = grenade ? grenadeCatches(pos, m.r, pp)   // (a detonator's blast stops on a wall between, as on the host: enemies/grenades.js)
                         : pp.distanceTo(pos) < m.r && player.dashT <= 0;
  if (!inside) return;
  const res = grenade ? hurtPlayer(grenadeHurt(m.d, pos, m.r, pp), pos, false, false, false, { unblockable: true, blast: true }) : hurtPlayer(m.d, pos);
  if (grenade){ if (res === 'hit') grenadeKnock(pos, pp); return; }   // (the same shove as on the host: enemies/grenades.js)
  const [push, lift] = KNOCK[m.k] || [0, 0];
  if (push){
    const kx = pp.x - m.x, kz = pp.z - m.z, l = Math.hypot(kx, kz) || 1;
    player.vel.x += kx / l * push; player.vel.z += kz / l * push; player.vy = Math.max(player.vy, lift);
  }
});

/* ---------------- the partner's own shots: drawn here, the damage is done in their browser ---------------- */
hooks.pbolt = (b, color, scale) => {
  if (!asHost() && !asGuest()) return;
  const p = b.mesh.position, d = b.dir;
  send({ t: 'pb', p: [r2(p.x), r2(p.y), r2(p.z)], d: [r2(d.x * 100) / 100, r2(d.y * 100) / 100, r2(d.z * 100) / 100], s: b.speed, c: color, k: scale, g: b.voice });
};
on('pb', (m) => {
  if (!asHost() && !asGuest()) return;
  fireBolt(V3(m.p[0], m.p[1], m.p[2]), V3(m.d[0], m.d[1], m.d[2]), m.s, 0, true, true);
  const b = bolts[bolts.length - 1];
  b.ghost = true; b.mesh.material.color.setHex(m.c); b.mesh.scale.set(m.k, m.k * 1.3, m.k);
  if (m.g) S.gun(m.g, { pos: b.mesh.position, k: 0.6 });   // their gun's own voice, from where they stand
});

/* ---------------- the partner's one-shot Force powers: out of their palms, or a ring where they stand ---------------- */
hooks.power = (k, color, r) => {
  if (!asHost() && !asGuest()) return;
  const p = playerPos();
  send({ t: 'pw', k, c: color, r: r2(r), x: r2(p.x), z: r2(p.z), h: castHands().length, l: lookLevel() });   // (l: how grand it looks, data/force-grand.js)
};
on('pw', (m) => {
  if (!asHost() && !asGuest()) return;
  partnerPower(partnerPuppet(m.from), m.k, m.c, m.r, m.h || 1, m.x, m.z, m.l || 1);
});

/* ---------------- a guest's DREAD (player/jedi/sith.js): the host's foes are the ones to lose their heads (enemies/fear.js) ---------------- */
hooks.fear = (r, s) => { if (asGuest()) send({ t: 'fear', r: r2(r), s: r2(s), l: forceLevel() }); };
const feared = {};
on('fear', (m) => { if (!asHost()) return; const q = partnerMate(m.from); if (q && q.pos) fearAt(q.pos, m.r, m.s, m.l || 1, feared[m.from] ||= {}); });
hooks.choke = (p, r) => { if (asGuest()) send({ t: 'choke', x: r2(p.x), z: r2(p.z), r }); };
on('choke', (m) => { if (asHost()) shrinkBack({ x: m.x, z: m.z }, m.r); });

/* ---------------- TEAM STRIKE: the host saw two heroes work one foe (game/teamstrike.js); every guest marks it too ---------------- */
hooks.ts = (x, y, z) => { if (asHost()) send({ t: 'ts', x: r2(x), y: r2(y), z: r2(z) }); };
on('ts', (m) => { if (asGuest()) teamFx(m.x, m.y, m.z); });

/* ---------------- shared XP: a kill pays both heroes ---------------- */
hooks.xp = (n) => { if (asHost() && n > 0) send({ t: 'xp', n: Math.round(n) }); };
on('xp', (m) => { if (asGuest()) gainXp(m.n); });
// the shared squad's kills feed the guest's flow meter as they do the host's (player/gunner-flow.js: the trooper's BATTLE RHYTHM)
hooks.sqk = () => { if (asHost()) send({ t: 'sqk' }); };
on('sqk', () => { if (asGuest()){ addFlow('squadKill'); squadKillPerks(); } });   // (and BROTHER'S KEEPER: game/creed.js)
// a guest trooper's fire pins a foe (enemies/coverfight.js frighten): the host's AI is the one that has to crawl
hooks.fpin = (e, s) => { if (asGuest() && e.nid != null) send({ t: 'fpin', n: e.nid, s: r2(s) }); };
on('fpin', (m) => {
  if (!asHost()) return;
  const e = enemies.find(o => o.nid === m.n);
  if (!e || e.dead || e.converted) return;
  e.suppT = Math.max(e.suppT || 0, G.gt + (m.s || 0));
  e.fear = 0.35; e.fearAt = G.gt;
});

// a guest Mando's rocket, detonator or Darksaber breaks a boss's move (player/mando/pairings.js): only the host's boss knows if it can be
hooks.gbreak = (e, k) => { if (asGuest() && e.nid != null) send({ t: 'gbreak', n: e.nid, k }); };
on('gbreak', (m) => { if (asHost()) breakMove(enemies.find(o => o.nid === m.n), m.k); });
// ...and his flame sets a foe alight (enemies/burning.js): the host's AI is the one that panics. The burn itself is the guest's to deal
hooks.alight = (e, s, p) => { if (asGuest() && e.nid != null) send({ t: 'alight', n: e.nid, s: r2(s), p: r2(p) }); };
on('alight', (m) => {
  if (!asHost()) return;
  const e = enemies.find(o => o.nid === m.n);
  if (e) setAlight(e, Math.min(6, m.s || 0), Math.min(6, m.p || 0), false);
});

// a guest trooper's frag or barrage: the host's foes are the ones that have to run (enemies/danger.js)
hooks.danger = (d) => { if (!asGuest()) return false; send({ t: 'dng', ...d, x: r2(d.x), z: r2(d.z) }); return true; };
on('dng', (m) => {
  if (!asHost()) return;
  if (m.k === 's'){ breakShield(enemies.find(o => o.nid === m.n), true); return; }
  if (m.k === 'z') dangerZone(m.x, m.z, m.r, m.s, true); else flushFoes(m.x, m.z, m.r, m.s, m.hx, m.hz, true);
});

// the ARC trooper's setups (player/trooper/setups.js). A guest's scan or ion on the host's foe goes to the host, whose
// clones set it off; the host's squad pinning a foe goes to the guests; what goes off is drawn on the other screens
hooks.setup = (d) => { if (d.n != null && (asGuest() ? d.k !== 'pin' : asHost() && (d.k === 'pin' || d.k === 'fx'))) send({ t: 'stp', ...d, s: r2(d.s || 0) }); };
on('stp', (m) => {
  const e = enemies.find(o => o.nid === m.n);
  if (!e || e.dead || !e.group) return;
  if (m.k === 'fx') setOffFx(e, m.w);
  else if (m.k === 'pin'){ if (asGuest()) e.suppT = Math.max(e.suppT || 0, G.gt + m.s); }
  else if (asHost() && (m.k === 'ion' || m.k === 'scan')) primeFoe(e, m.k, m.s, true, m.m > 1 ? Math.min(2.2, m.m) : 0);
});

// a trooper's artillery, gunship, breach or ion: the picture and the sound on the partner's screen (fx/strikes.js)
hooks.strike = (d) => { if (asHost() || asGuest()) send({ t: 'stk', d }); };
on('stk', (m) => { if ((asHost() || asGuest()) && m.d && ['art', 'gun', 'br', 'ion', 'fire'].includes(m.d.k)) strikeFx(m.d); });

/* ---------------- the marksman's laser sight and the lancer's lunge line (sent at the pose rate per foe) ---------------- */
const due = (e, key) => { const now = performance.now(); if (now - (e[key] || 0) < 50) return false; e[key] = now; return true; };
hooks.aim = (e, from, to, charge) => {
  if (!asHost() || !due(e, 'netAimAt')) return;
  send({ t: 'aim', n: e.nid, a: [r2(from.x), r2(from.y), r2(from.z)], b: [r2(to.x), r2(to.y), r2(to.z)], c: r2(charge) });
};
on('aim', (m) => {
  const e = asGuest() && puppetOf(m.n);
  if (!e) return;
  updateAimLine(e, V3(m.a[0], m.a[1], m.a[2]), V3(m.b[0], m.b[1], m.b[2]), m.c);
  e.aimAt = performance.now();
});
// a named Mandalorian's gun or gadget comes up, goes off and is put away (enemies/beskar.js): its picture here, its bolts and blows as any foe's
hooks.gear = (e, id, on, x) => { if (asHost()) send({ t: 'gear', n: e.nid, i: id, o: on, x: x || 0 }); };
on('gear', (m) => { const e = asGuest() && puppetOf(m.n); if (e) gearSeen(e, m.i, m.o, m.x || null); });
// a duellist's push or pull (enemies/foe-cast.js): the picture for everybody, and what it does for the hero it is on
hooks.cast = (e, id, on) => { if (asHost()) send({ t: 'fcast', n: e.nid, i: id, o: on }); };
on('fcast', (m) => { const e = asGuest() && puppetOf(m.n); if (e) castSeen(e, m.i, m.o); });
hooks.castOn = (e, id, dmg, lv, most, x, z, to) => { if (asHost()) sendTo(to.slot || guestSlots()[0], { t: 'fcaston', n: e.nid, i: id, d: r2(dmg), l: lv, m: r2(most), x: r2(x), z: r2(z) }); };
on('fcaston', (m) => { const e = asGuest() && puppetOf(m.n); if (e && castLands(e, m.i, m.d, m.l, m.m, m.x, m.z) === 'hit') send({ t: 'fcastgot', n: m.n }); });
on('fcastgot', (m) => { const e = net.role === 'host' && enemies.find(o => o.nid === m.n); if (e && e.cst) e.cst.hit = true; });
hooks.lunge = (e, pos, ry, len, locked, k) => {
  if (!asHost() || !due(e, 'netLwAt')) return;
  send({ t: 'lw', n: e.nid, x: r2(pos.x), z: r2(pos.z), y: r2(ry), l: r2(len), k: locked ? 1 : 0, p: r2(k) });
};
on('lw', (m) => {
  const e = asGuest() && puppetOf(m.n);
  if (!e) return;
  paintLungeLine(e, m.x, m.z, m.y, m.l, !!m.k, m.p); if (e.t.beast) e.lungeLine.scale.x = e.t.k.charge.r * 2 / 0.7 * 0.72;   // (as wide as what comes down it: beasts/brain.js)
  e.lungeAt = performance.now();
});

// a guest's open hand on a beast (player/jedi/grasp.js): the host's calms, and its pack with it
hooks.calm = (e) => { if (asGuest() && e.nid != null) send({ t: 'calm', n: e.nid }); };
on('calm', (m) => { if (net.role !== 'host') return; const e = enemies.find(o => o.nid === m.n); if (e) soothe(e, true); });

/* ---------------- the boss: its shockwaves, its death ---------------- */
hooks.ring = (pos, r0) => { if (asHost()) send({ t: 'ring', x: r2(pos.x), z: r2(pos.z), r: r0 }); };
on('ring', (m) => { if (asGuest()) spawnBossRing(m.x, m.z, m.r); });
hooks.bctl = (k) => { if (asGuest()) send({ t: 'bctl', k }); };
// the guest is finishing one of the host's foes: keep it reeling that long (net/foes.js 'ctl', jedi/finisher.js)
// `up`: it is being hauled off its feet, and slammed down in so many seconds (enemies/haul.js)
hooks.hold = (e, st, up, blade) => { if (asGuest()) send({ t: 'ctl', n: e.nid, s: 'stagger', st: Math.round(st * 100) / 100, v: [0, 0, 0], ...(up ? { up: r2(up) } : {}), ...(blade ? { bl: 1 } : {}) }); };
hooks.bossDead = () => { if (asHost()) send({ t: 'bdead' }); };
// story missions: the host's banners reach the guest, and its mission ending ends theirs
hooks.mbanner = (a, b, c, o) => { if (asHost()) send({ t: 'mbn', a, b, c, k: o && o.kicker, w: o && o.twist }); };
// the stealth objective: a guest's F (a distraction, a takedown, smoke: game/infiltrate.js), done on the host
hooks.sneak = (m) => { if (asGuest()) send({ t: 'snk', a: m.a, n: m.n, x: m.x, z: m.z }); };
on('snk', (m) => { if (asHost()) sneakFromGuest(m); });
// a mission's own sounds, for the code behind them that only the host runs (audio/events.js eventAll)
hooks.event = (n, p, o) => { if (asHost()) send({ t: 'evt', n, x: r2(p.x), y: r2(p.y || 0), z: r2(p.z), o }); };
on('evt', (m) => {
  if (!asGuest() || G.mode !== 'play') return;
  const p = { x: +m.x || 0, y: +m.y || 0, z: +m.z || 0 }, o = m.o || {};
  if (o.go) going(m.n, p, +o.u || 0, +o.k || 1, o.whose, 0.4); else event(m.n, p, o);
});
// a guest's own answer to a mission's twist (a crate cut and sent back, the first shot of a draw: game/twists/kit.js tell)
hooks.twist = (a) => { if (asGuest()) send({ t: 'twt', a }); };
on('twt', (m) => { if (asHost()) twistHeard(m.a); });
// a guest's sights on a far man of the moving front (game/front.js sighted): the host has him there in person for the shot
hooks.front = (n) => { if (asGuest()) send({ t: 'fta', n }); };
on('fta', (m) => { if (asHost()) frontAsked(m.n); });
on('mbn', (m) => { if (asGuest() && G.mission) showBanner(m.a, m.b, m.c, m.k ? { kicker: m.k, twist: m.w } : undefined); });
hooks.comms = (list, now, front) => { if (asHost()) send({ t: 'cms', l: list, n: now ? 1 : 0, f: front ? 1 : 0 }); };
// (what the host's hero says is not you talking, on a guest's screen)
const HOST_SAYS = { jedi: 'THE JEDI', mando: 'THE MANDALORIAN', trooper: 'THE ARC TROOPER' };
on('cms', (m) => { if (asGuest()) remoteComms((m.l || []).map(l => l.who === 'YOU' ? { ...l, who: (partnerSix(0) ? 'SITH' : HOST_SAYS[hostHero()]) || 'THE HOST', from: 'here' } : l), !!m.n, !!m.f); });
hooks.missionDone = () => { if (asHost()) send({ t: 'mdone' }); };
on('mdone', () => { if (asGuest()) coopMissionDone(); });
// a final boss's bar, phases and move effects (boss/finale.js): the host's fight, shown on the guest's screen
hooks.fin = (m) => { if (asHost()) send({ t: 'fin', ...m }); };
on('fin', (m) => { if (asGuest()) finaleNet(m); });
// a guest who came in mid-fight asks who the boss is and how far it has got
hooks.finAsk = () => { if (asGuest()) send({ t: 'finq' }); };
on('finq', (m) => { const h = asHost() && finaleHail(); if (h && m.from != null) sendTo(m.from, { t: 'fin', ...h }); });
on('bdead', () => { if (asGuest() && G.mode === 'play'){ if (shared.boss && shared.boss.net) { /* the puppet falls with the snapshot */ } bossDown(); victory(); } });   // (the guest's own save too: game/autosave.js)

/* ---------------- warnings ---------------- */
hooks.tell = (kind, pos, radius, dur) => {
  if (!asHost()) return;
  send({ t: 'tell', k: kind, x: r2(pos.x), z: r2(pos.z), r: radius, u: dur });
};
on('tell', (m) => { if (asGuest()) tellFx(m.k, V3(m.x, 0, m.z), m.r, m.u); });

hooks.gren = (e, from, at) => {
  if (!asHost()) return;
  send({ t: 'gren', fx: r2(from.x), fy: r2(from.y), fz: r2(from.z), x: r2(at.x), y: at.y ? r2(at.y) : undefined, z: r2(at.z), r: e.t.blastR, f: e.t.fuse });
};
on('gren', (m) => {
  if (!asGuest()) return;
  throwGrenade({ t: { blastR: m.r, fuse: m.f, dmg: 0 } }, V3(m.fx, m.fy, m.fz), V3(m.x, m.y || 0, m.z), false);
  grenades[grenades.length - 1].vis = true;   // only the picture: the host's blast does the harm
});

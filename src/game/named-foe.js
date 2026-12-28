// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A NAMED DUELLIST: an ordinary duellist made into somebody, with its own look, bar and health, and a sharper profile.
// Story missions (game/mission.js), the sandbox and the battle simulator (game/sandbox-duel.js) all make theirs here, so
// a name fights the same wherever you meet it. `o` is its duel entry in data/missions.js.

import * as THREE from 'three';
import { S } from '../audio/sfx.js';
import { MUSIC } from '../audio/music.js';
import { V3 } from '../utils.js';
import { G } from '../state.js';
import { champRule, trooperInFight } from '../enemies/coverfight.js';
import { initDuel } from '../enemies/duel.js';
import { namedForm, setFoeForm } from '../enemies/foeform.js';
import { startParts, lastPart } from '../enemies/duel-parts.js';
import { makeBossBar } from '../enemies/spawn.js';
import { STANCES } from '../data/stances.js';
import { SCALE, heroScale } from '../data/coop.js';
import { heroesHere } from '../player/players.js';
import { castId, masterBlade } from '../data/saber-cast.js';
import { namedDress, shownName } from '../data/named-looks.js';
import { burst } from '../fx/particles.js';
import { showBanner } from '../ui/banners.js';
import { meetNamed } from './codex.js';

// spawn: puts a foe of its type down with these spawnEnemy options and hands it back · mid: the mission whose version of it
// this is · opts: { line, kicker } for its banner, or { quiet } for none
export function makeNamed(o, mid, spawn, opts = {}){
  const dress = o.dress || namedDress(o.name);   // a named foe's own model (data/named-looks.js)
  const e = spawn({ look: castId(o.name, mid), dress, name: shownName(o.name), named: true });   // a saber wielder in its own look (data/saber-cast.js)
  e.champion = true; e.callName = o.name;
  meetNamed(o.name, o.foe, mid);   // its codex entry (game/codex.js)
  const look = e.group.userData.look;
  e.hp = e.maxHp = Math.round(e.hp * o.hp * heroScale(SCALE.bossHp, heroesHere()));
  e.t = { ...e.t, dmg: e.t.dmg * o.dmg, score: 20 };   // a copy: never mutate the shared type
  // a named GUNMAN against the ARC trooper: armoured against a stand-and-shoot, in cover and flushing him out of his (enemies/coverfight.js)
  if (e.t.ranged && !e.ff && !e.dmgRule && trooperInFight()) e.dmgRule = champRule;
  // every named duellist fights in a form at a rank (data/foe-forms.js NAMED_FORMS): its mission's form (a trial's FORM MASTER, its blade in that form's colour), else its name's
  if (e.dp && e.ff){
    const N = namedForm(o, o.foe);
    setFoeForm(e, N.form, N.rank, N.repertoire);
    initDuel(e, { ...N.profile, ...(e.t.weapon === 'saber' ? {} : { deflect: 0 }), ...o.duel });
    startParts(e, o);   // (it changes how it fights after its first big hit: data/duel-parts.js)
  } else if (e.dp) e.dp = { ...e.dp, ...o.duel };
  if (o.form && e.dp && STANCES[o.form]){
    e.form = o.form;
    const glow = e.group.userData.bladeGlow;
    if (glow) glow.material.color.setHex(masterBlade(look, STANCES[o.form].blade));   // (an enemy master still burns red)
  }
  e.group.scale.multiplyScalar(o.scale);
  if (!look && !dress) e.group.userData.bodyMat.color.lerp(new THREE.Color(o.tint), 0.5);   // (a cast look, or a dress, wears its own colours)
  makeBossBar(e);
  if (opts.quiet) return e;
  burst(V3(e.group.position.x, 1.2, e.group.position.z), o.tint, 24, 8, 5, 1);
  G.shake = Math.max(G.shake, 0.7);
  showBanner(shownName(o.name), opts.line || 'One blade. No one else.', 2.4, { kicker: opts.kicker || 'DUEL' });
  S.roar(e.group.position); MUSIC.waveSting();
  return e;
}

// its last part: at `o.rage` of its health it fights sharper and quicker to the end (the caller says when, and shows it)
export function enrageNamed(e, o){
  if (e.dp) e.dp = { ...e.dp, ...o.rageDuel };   // (a gunfighter has no duelling profile to sharpen)
  e.spd *= 1.15;
  lastPart(e);
}

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Lightsaber stance switching, the three-slot form loadout, and the stance HUD.

import { STANCES, stanceUnlocked } from '../../data/stances.js';
import { formInHand, rememberThree, rememberHand } from '../../game/equipped.js';
import { FORMS, LOADOUT_SLOTS, cleanLoadout, otherVariant, isStaff, isDual } from '../../data/forms.js';
import { sfx, S } from '../../audio/sfx.js';
import { V3 } from '../../utils.js';
import { burst } from '../../fx/particles.js';
import { floater } from '../../fx/floaters.js';
import { tutEvent } from '../../game/tutor-bus.js';
import { G, player, isGunner } from '../../state.js';
import { reigniteBlade } from '../../fx/trail.js';
import { wakeBlade } from '../holster.js';
import { startSwitch, startSplit, splitBeat } from '../anim/saber.js';
import { playerPos, stance, bladeColor, heldGrip } from '../helpers.js';
import { applySaberGrip, setSaberStaff, setSaberDual } from '../model/weapons.js';
import { FORCE_MAX, FORM_MASTERY, forceLevel, forceShare, formRank } from '../../data/force-level.js';
import { onFormRank } from '../../game/upgrades.js';
import { famIcon } from '../../ui/icons.js';

const hex = (c) => '#' + ('000000' + c.toString(16)).slice(-6);


/* ---------- the HUD: one chip per loadout slot ---------- */
let _synT = 0, _synSeen = null;   // (the hint last set: it shows again only when it changes)
export function setStanceHud(){
  const st = stance();
  for (let i = 0; i < LOADOUT_SLOTS; i++){
    const chip = document.getElementById('st-' + i);
    if (!chip) continue;
    const id = G.loadout[i], f = id && FORMS[id];
    chip.classList.toggle('empty', !f);
    const nm = chip.querySelector('.snm'); if (f) nm.innerHTML = famIcon(id) + f.name.replace(/[&<>]/g, ''); else nm.textContent = '—';
    chip.querySelector('.sty').textContent = f ? f.tag : 'EMPTY';
    if (f) chip.style.setProperty('--c', hex(STANCES[id].blade)); else chip.style.removeProperty('--c');   // an emptied slot: skipped by 1 / 2 / 3, the wheel and the D-pad
    chip.classList.toggle('active', !!f && id === G.stance);
    chip.classList.toggle('locked', !!f && !stanceUnlocked(id));   // dim the forms you haven't earned yet
    // FORM MASTERY: a star per rank beside the form's tag, once it has one (data/force-level.js)
    const r = f && FORM_MASTERY[id] ? formRank(id) : 0;
    if (r) chip.querySelector('.sty').insertAdjacentHTML('beforeend', '<span class="fmr">' + '★'.repeat(r) + '<i>' + '★'.repeat(3 - r) + '</i></span>');
  }
  forceLevelHud();
  // the form's strengths read for a few seconds after a change, then fade so they don't crowd the action. Only a change:
  // the HUD is refreshed at a run's start and at a chapter's close too (game/flow.js checkUnlocks), where the hint would
  // only pile onto the closing card and the briefing's words (ui/hud-stage.js)
  const syn = document.getElementById('stancesyn');
  syn.textContent = st.syn;
  if (_synSeen !== null && _synSeen !== st.syn){
    syn.classList.add('show');
    clearTimeout(_synT); _synT = setTimeout(() => syn.classList.remove('show'), 4000);
  }
  _synSeen = st.syn;
}

// the Force meter's level badge, the form in hand's share of it, and a pip per level (data/force-level.js)
function forceLevelHud(){
  const lv = document.getElementById('fplv'), pips = document.getElementById('fplvpips');
  if (!lv || !pips) return;
  const on = !isGunner();
  lv.style.display = pips.style.display = on ? '' : 'none';
  if (!on) return;
  const L = forceLevel(), f = FORMS[G.stance];
  lv.innerHTML = '<b class="flv">LV ' + L + '</b>' + (f ? '<span class="fsh">' + f.name + ' ' + Math.round(forceShare() * 100) + '%</span>' : '');
  if (pips.childElementCount !== FORCE_MAX) pips.innerHTML = '<i></i>'.repeat(FORCE_MAX);
  [...pips.children].forEach((p, i) => p.classList.toggle('on', i < L));
}
onFormRank(() => setStanceHud());

/* ---------- the loadout: which forms sit on 1 / 2 / 3 ---------- */
// set the slots (cleaned: ready forms only, none twice). If the form in hand left the loadout, take the first
// earned form still in it.
export function setLoadout(list){
  G.loadout = cleanLoadout(list);
  if (!isGunner() && !G.loadout.includes(G.stance)){
    const next = G.loadout.find(id => id && stanceUnlocked(id));
    if (next) switchStance(next, true);
  }
  setStanceHud();
}
// a mode starts with the three this Jedi carries, in the form they last held (game/equipped.js)
export function carryForms(list){
  setLoadout(list);
  const hand = formInHand();
  if (hand && G.loadout.includes(hand) && stanceUnlocked(hand)) switchStance(hand, true);
}
// keys 1 / 2 / 3: the form in that slot (an empty slot does nothing)
export function switchSlot(i){ const id = G.loadout[i]; if (id) switchStance(id); }
// the mouse wheel: the next earned form along the slots, wrapping round
export function cycleSlot(dir){
  const at = G.loadout.indexOf(G.stance);
  for (let n = 1; n <= LOADOUT_SLOTS; n++){
    const id = G.loadout[(at + dir * n + LOADOUT_SLOTS * 2) % LOADOUT_SLOTS];
    if (id && stanceUnlocked(id)){ switchStance(id); return; }
  }
}

/* ---------- G: the other variant of the form in hand ---------- */
// Djem So ⇄ Shien share Form V's slot: G swaps the one in hand for the other (if it's known) in place. Returns false
// when there's nothing to swap to, so G falls back to the grip preference.
export function swapVariant(){
  if (isGunner()) return false;
  const other = otherVariant(G.stance, stanceUnlocked);
  if (!other) return false;
  const next = G.loadout.slice(); next[next.indexOf(G.stance)] = other;
  G.loadout = cleanLoadout(next);
  G.stanceCd = 0; switchStance(other); rememberThree();
  return true;
}

/* ---------- stance switching ---------- */
const SPLIT_TIME = 0.6;
// the beat of the split or the join (player/update.js, every frame): the hilt parts, or locks, with a crack of sparks
export function tickSplit(){
  const B = player.splitBeat;
  if (!B || G.gt < B.at) return;
  player.splitBeat = null;
  if (B.mode === 'join'){
    if (G.stance !== 'staff') return;   // (switched on again before it locked)
    setSaberDual(player, false); setSaberStaff(player, true);
  } else if (G.stance !== 'jarkai') return;
  const pp = playerPos(), f = V3(Math.sin(G.yaw), 0, Math.cos(G.yaw));
  burst(V3(pp.x + f.x * 0.45, pp.y + 1.25, pp.z + f.z * 0.45), 0xffe6a0, 12, 4, 2, 0.7);
  floater(pp, B.mode === 'join' ? 'JOINED' : 'SPLIT', hex(stance().blade));
  sfx(B.mode === 'join' ? 520 : 760, 0.08, 'square', 0.05, B.mode === 'join' ? 260 : 1400);
  tutEvent(B.mode === 'join' ? 'staffJoin' : 'staffSplit');
}
export function switchStance(id, silent){
  if (!STANCES[id] || (G.stanceCd > 0 && !silent) || G.stance === id) return;
  if (!silent && !stanceUnlocked(id)){ floater(playerPos(), 'FORM LOCKED', '#ff9a66'); sfx(120, 0.1, 'square', 0.05, 70); return; }
  const from = G.stance;
  G.stance = id;
  G.stanceCd = 0.35;
  if (player.deflectAnim && player.deflectAnim.hold) player.deflectAnim = null;   // (a guard still held is put up again the new form's way: jedi/guardline.js)
  const st = STANCES[id];
  // blade re-tunes to the form
  player.blade.glow.material.color.setHex(bladeColor(st));
  player.blade.light.color.setHex(bladeColor(st));
  applySaberGrip(player, heldGrip(), !!silent);   // Shien turns the hilt over into its reverse grip, and back out of it
  // THE SPLIT / THE JOIN: between the staff and Jar'Kai the hilt comes apart in the hands, or the two lock end to end
  const pair = !silent && ((from === 'staff' && id === 'jarkai') || (from === 'jarkai' && id === 'staff'));
  const join = pair && id === 'staff';
  setSaberStaff(player, isStaff(id) && !join);   // the saber staff: the long hilt and its second blade (snapped in as the blade re-ignites)
  if (player.offSaber) player.offSaber.join = join;   // (the pair locks into the staff at full length, a shoto too)
  setSaberDual(player, isDual(id) || join);     // Jar'Kai: a second saber in the off hand (it ignites with the first)
  if (pair){
    const mode = join ? 'join' : 'split', dur = SPLIT_TIME;
    startSplit(mode, dur);
    player.splitBeat = { at: G.gt + dur * splitBeat(mode), mode };
  } else player.splitBeat = null;
  const lit = !silent && wakeBlade();   // the blade was out (5): the new form lights it, the full snap-hiss (S.reignite below then holds off)
  if (!silent){ if (!lit) reigniteBlade(); startSwitch(); }   // snap-hiss: the blade re-ignites in the new form's colour and turns into its guard
  setStanceHud();
  if (!silent){
    rememberHand();   // (the player's own change: the next mode starts in it)
    const pp = playerPos();
    burst(V3(pp.x, 1.6, pp.z), st.blade, 10, 4, 3);
    floater(pp, st.name, hex(st.blade), 'minor');
    S.reignite(id, from);   // the snap-hiss: the blade drops and lights again, pitched to the new form's hum (audio/saber.js)
  }
}

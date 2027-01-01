// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// Hero swap (Jedi / Mandalorian / clone trooper).

import { BENCH_BUTTON } from '../data/hero-benches.js';
import { G, player, isGunner, recordOf } from '../state.js';
import { syncWeaponMesh } from './mando/weapons.js';
import { syncMandoChips } from '../game/flow.js';
import { renderControls } from '../ui/controls.js';
import { trooperStartKit } from './trooper/kit.js';
import { updateRhythmLamps } from './trooper/rhythm-lamps.js';
import { TROOPER_WEAPONS } from '../data/trooper.js';

/* ---------- HERO SWAP — show one hero's outfit and loadout. The Mandalorian and the trooper are both GUNNERS: they
   share the reticle and the gun HUD (the body's 'mando' class); the trooper adds its own 'trooper' class on top. ---------- */
// whoever the player picks, Six among them: the Jedi's body with Six in it (state.js asSix). setHero alone leaves which of the two it is
export function pickWho(who){ G.who = who === 'six' ? 'six' : null; setHero(who === 'six' ? 'jedi' : who); }
export function setHero(hero){
  G.hero = hero; if (hero !== 'jedi') G.who = null;
  const gunner = isGunner(hero), mando = hero === 'mando', trooper = hero === 'trooper';
  dressHeroParts(hero);
  document.body.classList.toggle('mando', gunner);
  document.body.classList.toggle('trooper', trooper);
  document.body.classList.toggle('six', recordOf(hero) === 'six');   // (Six's colours over the Jedi's look: styles/heroes/six.css)
  document.body.dataset.hero = hero;   // the hero UI's look (styles/heroes/tokens.css), in every mode
  const xh = document.getElementById('xh'), rt = document.getElementById('reticle');
  if (xh) xh.style.display = gunner ? 'none' : '';
  if (rt) rt.style.display = gunner ? 'block' : 'none';
  renderControls(hero);   // the CONTROLS panel follows the picked hero
  const wb = document.getElementById('wbBtn'); if (wb){ (wb.querySelector('.bl') || wb).textContent = BENCH_BUTTON[hero] || 'SABER'; wb.title = trooper ? 'Your armory locker: gear, power pack and squad specialist' : mando ? 'The beskar forge: your armour and its forging' : 'Build your lightsaber'; }   // (ui/kitbench.js, game/ceremony.js)
  const fpl = document.getElementById('fplabel'); if (fpl) fpl.textContent = trooper ? 'FIELD ENERGY' : mando ? 'GADGET POWER' : 'FORCE';
  document.getElementById('hero-jedi').classList.toggle('sel', !gunner && recordOf(hero) !== 'six');
  { const h6 = document.getElementById('hero-six'); if (h6) h6.classList.toggle('sel', recordOf(hero) === 'six'); }
  document.getElementById('hero-mando').classList.toggle('sel', mando);
  const ht = document.getElementById('hero-trooper'); if (ht) ht.classList.toggle('sel', trooper);
  if (trooper) trooperStartKit();   // the DC-15 in hand, frag charges full
  else if (mando && TROOPER_WEAPONS[player.weapon]) player.weapon = 'single';   // back from the trooper: the Mando's own blaster
  syncWeaponMesh();              // show the equipped weapon mesh (or none, off-hero)
  updateRhythmLamps();           // the lamps on the trooper's pack come off with it
  if (gunner) syncMandoChips();   // hide ability chips not yet earned
}
// show just this hero's outfit on the player model (also after a rebuild mid-run: ui/customizer.js refreshWornLook,
// which keeps the kit in hand as it is)
export function dressHeroParts(hero = G.hero){
  const gunner = isGunner(hero), mando = hero === 'mando', trooper = hero === 'trooper';
  if (player.saberHand) player.saberHand.visible = !gunner;
  if (player.mandoParts) for (const m of player.mandoParts) m.visible = mando;
  if (player.trooperParts) for (const m of player.trooperParts) m.visible = trooper;
  if (player.headBare)  for (const m of player.headBare) m.visible = !gunner || !!(mando && player.look && player.look.mando.bareHead);   // (a foundling's bare face: a stand-in's, never yours)
  // the long Jedi ROBE skirt is hidden for the gunners — armoured legs trail straight (no dangling cone in flight)
  if (player.rig && player.rig.skirt) player.rig.skirt.visible = !gunner;
  syncWeaponMesh();
}

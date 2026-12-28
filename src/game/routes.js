// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HERO ROUTES, PLAYED: what all three share (data/routes.js has the numbers, world/routes.js puts them on a map). A file for
// each hero in game/routes/ says what F would do from where he stands; this puts its prompt up, answers the press, and
// marks the nearest way on in the hero's own colour. Runs in every mode, on any map that has routes.

import * as THREE from 'three';
import { G, enemies, player, shared } from '../state.js';
import { playerPos } from '../player/helpers.js';
import { onInteract, INTERACT_KEY } from './interact.js';
import { inputKeys } from '../engine/gamepad.js';
import { scene, camera } from '../engine/renderer.js';
import { showBanner } from '../ui/banners.js';
import { bannerAt, popupHooks } from '../ui/popups.js';
import { stagedOn } from '../engine/killcam.js';
import { INK } from '../world/ink.js';
import { profileOf, saveProfile } from './profile.js';
import { highline } from './routes/highline.js';
import { forcepath } from './routes/forcepath.js';
import { squadposts } from './routes/posts.js';
import { resetArrive } from './routes/arrive.js';
import { D } from '../speeder/state.js';
import { leapOffer } from '../speeder/riders.js';
import { freeOffer } from '../speeder/free.js';

const WAYS = { mando: highline, jedi: forcepath, trooper: squadposts };
const R = { map: null, offer: null, el: null, shown: '', mark: null, t: 0, told: 0 };
const live = () => G.mode === 'play' && !G.paused && !G.cutscene && !G.skillSelect && !G.hub && !player.downed;
const free = () => live() && !player.ride && !player.slamming && !player.saberLock && !player.fin && !player.mantle && !player.hang && !player.grappleActive;

// (way.tip: a key worth telling him about just now, with nothing for F to do)
// (the trooper's is his orders key's, not F's: allies/squad.js squadOrder. His offer has a `key` and nothing to act)
onInteract(() => { const o = R.offer; if (!o || o.key || !(o.ride || free())) return false; R.offer = null; o.act(); return true; }, () => !!R.offer && !R.offer.key);
// where this hero's lesson on it starts, and its foes (game/tutorial.js): { x, z, yaw, foes }, or null where there's none
export const wayLesson = () => { resetArrive(); const w = WAYS[G.hero]; return shared.routes && w ? w.lesson() : null; };
export const resetRoutes = () => { for (const w of Object.values(WAYS)) w.reset(); };
export const routesInfo = () => ({ offer: R.offer && R.offer.words, mark: R.mark && R.mark.visible ? R.mark.position.toArray() : null, sent: forcepath.flying() });   // (tests)

export function updateRoutes(dt){
  if (R.map !== shared.routes){   // another map
    R.map = shared.routes; resetArrive(); resetRoutes();
  }
  const way = WAYS[G.hero], p = playerPos();
  if (dt > 0 || !live()) R.offer = D.free ? (live() && (player.ride || free()) ? freeOffer() : null) : player.ride && player.ride.kind === 'bike' ? live() && leapOffer() : R.map && way ? (free() && way.offer(p)) || (live() && way.tip ? way.tip(p) : null) : null;   // (in the saddle: the rider beside him: speeder/riders.js)
  if (dt > 0 && R.map) for (const w of Object.values(WAYS)) w.update(dt);
  if (R.map && way && !G.training && live()) teach(way, R.offer || (way.first && way.first()));
  draw(way);
  mark(dt, way, p);
}
// the first time a hero stands at one, ever: what it is. It waits for a banner that's up, and is said again another time if
// one cuts it short
function teach(way, near){
  const p = profileOf(), now = performance.now();
  if (p.routeTold) return;
  if (R.told){
    if (bannerAt.t !== R.told) R.told = 0;
    else if (now - R.told > 2600){ p.routeTold = 1; saveProfile(); }
  } else if (near && !popupHooks.bannerUp() && !enemies.some(e => e.fin)){   // (nor over a final boss)
    showBanner(way.told.title, way.told.text(inputKeys), 5, { kicker: 'YOUR WAY' });
    R.told = bannerAt.t;
  }
}
function draw(way){
  const o = R.offer;
  if (!o && !R.el) return;
  const el = R.el || (R.el = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'routep' })));
  const press = o ? inputKeys(o.key || INTERACT_KEY) : '', key = o ? o.words + press : '';
  if (key && key !== R.shown){ R.shown = key; el.innerHTML = '<kbd>' + press + '</kbd><span>' + o.words + '</span>'; el.style.setProperty('--way', way.color); }
  el.classList.toggle('on', !!o);
}

/* THE NEAREST WAY ON: two chevrons over it, in the hero's colour with an ink edge, stepping up as if on a sign */
const chevron = (s) => { const c = new THREE.Shape(); c.moveTo(-0.34 * s, -0.12 * s); c.lineTo(0, 0.18 * s); c.lineTo(0.34 * s, -0.12 * s); c.lineTo(0.34 * s, 0.06 * s); c.lineTo(0, 0.36 * s); c.lineTo(-0.34 * s, 0.06 * s); c.closePath(); return new THREE.ShapeGeometry(c); };
function makeMark(){
  const g = new THREE.Group(), flat = (c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false, fog: false });
  g.userData.lit = [];
  for (let i = 0; i < 2; i++){
    const back = new THREE.Mesh(chevron(1.28), flat(INK)), front = new THREE.Mesh(chevron(1), flat(0xffffff));
    back.position.set(0, i * 0.36 - 0.035, -0.01); front.position.set(0, i * 0.36, 0);
    g.add(back, front); g.userData.lit.push(front.material);
  }
  scene.add(g);
  return g;
}
function mark(dt, way, p){
  const at = R.map && way && live() && !stagedOn() && !shared.handsFull && !player.ride && way.mark ? way.mark(p) : null;
  if (!at){ if (R.mark) R.mark.visible = false; return; }
  const m = R.mark || (R.mark = makeMark());
  R.t += dt;
  m.visible = true;
  const dx = camera.position.x - at.x, dz = camera.position.z - at.z, d = Math.hypot(dx, dz) || 1, out = at.up ? 0.5 : 0;   // (in front of a mast's post, whichever side it's seen from)
  m.position.set(at.x + dx / d * out, at.y, at.z + dz / d * out);
  m.rotation.y = Math.atan2(dx, dz);
  const step = Math.floor(R.t * 3.2) % 4;
  m.userData.lit.forEach((q, i) => q.color.set(way.color).multiplyScalar(step === i || step === i + 1 ? 1 : 0.45));
}

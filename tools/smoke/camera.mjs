// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// WHAT THE CAMERA DOES BY ITSELF, on the BUILT game as every hero: a place opens on its first picture and the lens comes in from it
// to the play view (src/game/first-picture.js), and with nobody to fight the view settles lower and closer (src/engine/calm-view.js).
// Measured on the lens each frame is drawn with, the frames stepped by hand with the drawing off (tools/stepped-page.mjs): it never
// jumps, a touch gets the view back at once, whatever aims does it from the play view all along, the calm view never turns
// the view, and COMFORT has neither. Where a giant stands over the place, the picture and a chapter's title tip up to it (src/world/giants.js).
// A scene spends one real close-up, on one line, and is filmed in its hero's own way (src/data/scene-style.js).
// It wears a film's look by the graphics setting and the switch: soft behind faces, sharp on the place, gone in play (src/engine/film-look.js).
// The camera distance setting moves the lens and nothing else; a pad's recentring brings the view round only while you travel (src/engine/recentre.js).
// Holding O turns the view to the objective and lets it back (src/game/look.js); on COMFORT it cuts there.
//   npm run build && npm run smoke:camera            (HERO=jedi,mando runs just those heroes, ONLY=close the checks with that in their name)

import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, camera, gfx, enemies } = GAME, T = window.T, { P, need, note } = T, DEG = 180 / Math.PI;
  document.getElementById('boot').hidden = true;   // (it lifts on real frames, and there are none here)
  const lens = () => ({ p: camera.position.clone(), f: camera.getWorldDirection(camera.position.clone()) });
  let drawn = null; gfx.composer.render = () => { drawn = lens(); };   // (once it is drawn, the camera goes back to where play has it: playLens)
  const frame = () => { drawn = null; G.paused = false; G.skillSelect = false; player.hp = Math.max(player.hp, 100); __frame(); return drawn || lens(); };
  const run = (n, stop) => { const L = []; for (let i = 0; i < n; i++){ L.push(frame()); if (stop && stop()) break; } return L; };
  const moved = (a, b) => a.p.distanceTo(b.p), turned = (a, b) => Math.acos(Math.min(1, a.f.dot(b.f))) * DEG;
  const most = (L, by) => L.slice(1).reduce((m, l, i) => Math.max(m, by(L[i], l)), 0);
  const picture = () => GAME.picture.now(), stage = () => picture().stage;
  const hold = (key, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key, code: 'Key' + key.toUpperCase(), bubbles: true }));
  // a mission off the list, up to the first frame of its picture
  const place = (going) => { hold('w', !!going); if (G.cutscene) GAME.cutscene.skipScene(); GAME.startMission('refuge', 0); G.mode = 'play'; run(90, () => stage() === 'hold'); return stage() === 'hold'; };
  // two views at rest, in an empty room: nobody about, and somebody there but too far off to do anything else to the lens
  const room = () => { GAME.setSandboxMap('grassland'); GAME.startSandbox(); G.mode = 'play'; GAME.shared.opening.stop(); return run(30).pop(); };
  const foe = (d) => { GAME.spawnEnemy('grunt', { x: P().x + Math.sin(G.yaw) * d, y: 0, z: P().z + Math.cos(G.yaw) * d }); enemies.at(-1).stunT = 99; };

  const covert = () => { hold('w', false); if (G.cutscene) GAME.cutscene.skipScene(); GAME.startMission('covert', 0); G.mode = 'play'; }, pitch = (l) => Math.asin(l.f.y) * DEG;
  // in play, the view turned well away from the objective; and how far off the middle of the view a spot is
  const away = () => { covert(); run(20); GAME.shared.opening.stop(); run(400, () => GAME.look().spot); const s = GAME.look().spot; need(s, 'nowhere to look'); G.yaw = Math.atan2(s.x - P().x, s.z - P().z) + 2.2; player.lastHurt = -9; return { x: s.x, z: s.z }; };
  const bearing = (l, s) => { const d = Math.atan2(s.x - l.p.x, s.z - l.p.z) - Math.atan2(l.f.x, l.f.z); return Math.atan2(Math.sin(d), Math.cos(d)) * DEG; };

  // a chapter's opening, every frame of it: the shot, the lens, and how much of the frame's height the hero's head takes
  const film = (id, each) => {
    if (G.cutscene) GAME.cutscene.skipScene(); GAME.startCampaign(); GAME.startChapter(GAME.chapters().findIndex(c => c.id === id)); G.mode = 'play'; run(20);
    const go = document.querySelector('#chapcard.open [data-go]'); if (go) go.click(); run(60, () => G.cutscene); need(G.cutscene, 'no opening');
    const F = [], head = camera.position.clone();
    for (let i = 0; i < 6000 && G.cutscene; i++){ const l = frame(), s = GAME.cutscene.shotNow(); if (!s) break; if (each) each(); player.rig.head.getWorldPosition(head); F.push({ ...l, ...s, up: l.p.y - head.y, share: 0.62 / (2 * l.p.distanceTo(head) * Math.tan(camera.fov / DEG / 2)) }); }
    return F;
  };
  // (each one's close-up is on the hero: data/scene-style.js KEY_LINES)
  const TALK = { jedi: 'trial-first', mando: 'refuge', trooper: 'archive' };

  window.PLAYS = {
    'a new place opens on its picture'(){
      need(place(), 'refuge opened on the play view'); const squad = GAME.squad.allies.map(a => a.group.position), were = squad.map(p => p.clone());
      const far = Math.max(0, ...squad.map(p => p.distanceTo(P()))); need(far < 7, 'the squad was left behind, ' + far.toFixed(0) + ' m away');
      const L = run(200, () => stage() !== 'hold'), low = L[5].p.y - P().y; need(low < 2, 'the lens is ' + low.toFixed(1) + ' m up'); need(camera.position.distanceTo(L.at(-1).p) > 1, 'what aims, aims from the picture');
      need(squad.every((p, i) => p.distanceTo(were[i]) < 1), 'the squad was still on its way to its places');
      need(L.length > 100 && L.length < 135, 'it held for ' + L.length + ' frames'); need(document.body.classList.contains('pic-on'), 'the HUD is over it');
      const E = [L.at(-1), ...run(200, () => !stage()), ...run(30)]; need(!stage(), 'it never let go'); need(!document.body.classList.contains('pic-on'), 'the HUD never came back');
      const j = most(E, moved), t = most(E, turned); need(j < 0.2 && t < 1.2, 'the way in jumps ' + j.toFixed(2) + ' m, ' + t.toFixed(1) + ' degrees'); note('in ' + (E.length - 31) + ' frames, at most ' + j.toFixed(2) + ' m a frame' + (squad.length ? ', ' + squad.length + ' in place' : ''));
    },
    'a key gets the view back'(){
      need(place(), 'no picture'); run(30); hold('w', true); const L = run(60, () => !stage()); hold('w', false);
      need(L.length < 27, 'it took ' + L.length + ' frames'); need(most(L, moved) < 0.6, 'it jumps ' + most(L, moved).toFixed(2) + ' m'); note(L.length + ' frames');
      need(!place(true), 'a picture for someone already running'); hold('w', false);
    },
    'a story opening ends in it'(){
      GAME.startCampaign(); GAME.startChapter(GAME.chapters().findIndex(c => c.id === 'lothal')); G.mode = 'play'; run(20);
      const go = document.querySelector('#chapcard.open [data-go]'); if (go) go.click(); run(60, () => G.cutscene); need(G.cutscene, 'no opening');
      const L = run(6000, () => !G.cutscene); need(!G.cutscene, 'the opening never ended'); need(stage() === 'ease', 'it cut to play');
      const E = [...L.slice(-8), ...run(150, () => !stage()), frame()], j = most(E, moved); need(j < 0.2, 'a cut of ' + j.toFixed(2) + ' m'); note((L.length / 60).toFixed(0) + ' s of scene, then at most ' + j.toFixed(2) + ' m a frame');
    },
    'it looks up at a giant'(){
      covert(); run(90, () => stage() === 'hold'); const p = picture().p; need(p && p.giant, 'the great statue in the covert was passed over');
      const L = run(300, () => stage() !== 'hold'), up = pitch(L.at(-1)) - pitch(L[0]); need(up > 7, 'it tipped up ' + up.toFixed(0) + ' degrees'); need(L[0].p.y - P().y < 1.8, 'from ' + (L[0].p.y - P().y).toFixed(1) + ' m up');
      const E = [...L, ...run(200, () => !stage()), ...run(20)], j = most(E, moved), t = most(E, turned); need(j < 0.2 && t < 1.2, 'it jumps ' + j.toFixed(2) + ' m, ' + t.toFixed(1) + ' degrees'); note('up ' + up.toFixed(0) + ' degrees in ' + L.length + ' frames');
    },
    'so does a chapter as its title comes up'(){
      GAME.startCampaign(); GAME.startChapter(GAME.chapters().findIndex(c => c.id === 'archive')); G.mode = 'play'; run(20);
      const go = document.querySelector('#chapcard.open [data-go]'); if (go) go.click(); run(60, () => G.cutscene); need(G.cutscene, 'no opening');
      const L = run(255), up = pitch(L.at(-1)) - pitch(L[4]); GAME.cutscene.skipScene(); need(up > 5, 'it tipped up ' + up.toFixed(0) + ' degrees'); need(L[4].p.y - P().y < 2.2, 'from ' + (L[4].p.y - P().y).toFixed(1) + ' m up'); need(most(L.slice(4), moved) < 0.2, 'it jumps'); note('up ' + up.toFixed(0) + ' degrees');
    },
    'one real close-up in a scene'(){
      const F = film(TALK[G.hero]), K = F.filter(f => f.key), end = K.at(-1); need(K.length, 'none'); need(new Set(K.map(f => f.i)).size === 1, 'more than one');
      const rest = Math.max(0, ...F.filter(f => !f.key && f.styled && f.on === 'hero').map(f => f.share)); need(end.share > 0.5, 'the face is ' + (end.share * 100).toFixed(0) + '% of the frame'); need(end.share - rest > 0.15, 'another is nearly as close: ' + (rest * 100).toFixed(0) + '%');
      need(K.length > 100, 'it holds ' + K.length + ' frames'); note('"' + end.line + '" ' + (end.share * 100).toFixed(0) + '% of the frame, the rest at most ' + (rest * 100).toFixed(0) + '%');
    },
    'filmed in the hero\'s own way'(){
      const F = film(G.hero === 'mando' ? 'siege' : TALK[G.hero]), S = F.filter(f => f.styled && !f.key), low = S.filter(f => f.on === 'hero').map(f => f.up), shake = (L) => L.slice(1).reduce((m, f, i) => f.i === L[i].i ? Math.max(m, turned(L[i], f)) : m, 0);
      const two = (L) => shake(L.filter(f => f.kind === 'two')), sway = G.camSway;
      if (G.hero === 'jedi') need(two(S) < 0.02, 'the lens on the pair moves ' + two(S).toFixed(3) + ' degrees a frame');
      if (G.hero === 'mando') need(low.length && Math.max(...low) < -0.3, 'the lens is not under their eyes: ' + Math.max(...low).toFixed(2) + ' m');
      if (G.hero === 'trooper'){
        need(two(S) > 0.03 && two(S) < 0.6, 'the hands holding it: ' + two(S).toFixed(3) + ' degrees a frame'); let b, c; const was = G.camStyle;
        try { G.camSway = 0; b = film('archive'); G.camSway = sway; G.camStyle = 'comfort'; c = film('archive'); } finally { G.camSway = sway; G.camStyle = was; }
        for (const [L, n] of [[b, 'CAMERA SWAY off'], [c, 'COMFORT']]){ need(two(L) < 0.02, n + ' still sways ' + two(L).toFixed(3)); need(L.find(f => f.key).key === 'cut', n + ' still zooms'); }
      }
      note('on the pair, at most ' + two(S).toFixed(3) + ' degrees a frame');
    },
    'a scene wears a film look, and play never does'(){
      const now = GAME.film.now, tier = (q) => { for (let i = 0; i < 4 && localStorage.getItem('jpt_quality') !== q; i++) GAME.cycleQuality(); need(localStorage.getItem('jpt_quality') === q, 'no ' + q + ' graphics'); };
      const stub = gfx.composer.render, looks = () => GAME.photo.passes(), sharp = () => { const s = __drawn(() => { __frame(); const g = document.createElement('canvas'); g.width = 320; g.height = 180; const x = g.getContext('2d', { willReadFrequently: true }); x.drawImage(gfx.renderer.domElement, 0, 0); const d = x.getImageData(0, 0, 320, 180).data; let s = 0; for (let y = 0; y < 90; y++) for (let x = 1; x < 320; x++) if (Math.abs(x - 160) > 60){ const i = (y * 320 + x) * 4; s += Math.abs(d[i + 1] - d[i - 3]); } return s / 1e3; }); gfx.composer.render = stub; return s; };
      let said = '', face = 0, place = 0;
      try {
        tier('high'); GAME.film.force(true); const head = camera.position.clone();
        // (sharp: the edges in the picture beside and above whoever is in it, who is in focus either way)
        // every frame of an opening: soft whenever a face fills it, and the face itself in focus; sharp when it is of the place
        film(TALK[G.hero], () => { const s = GAME.cutscene.shotNow(), f = now(); if (!s || f.k < 1) return;
          if (s.key && s.kind === 'reverse'){ player.rig.head.getWorldPosition(head); const d = head.sub(camera.position).dot(camera.getWorldDirection(head.clone())); face++; need(f.blur > 0.4, 'nothing soft behind a close-up: ' + f.blur.toFixed(2)); need(Math.abs(d - f.near) < 0.5, 'the focus is ' + Math.abs(d - f.near).toFixed(1) + ' m off the face');
            if (!said && face > 40){ const soft = sharp(); GAME.film.force(false); const plain = sharp(); need(now().k === 1 && !now().blur, 'a slow machine keeps the soft background'); GAME.film.force(true); G.filmLook = false; frame(); need(!now().worn && !looks().look, 'switched off, it stays'); G.filmLook = true; need(soft < plain * 0.9, 'the picture is as sharp as without it: ' + soft.toFixed(0) + ' and ' + plain.toFixed(0)); said = 'its edges ' + plain.toFixed(0) + ', then ' + soft.toFixed(0); } }
          if (s.kind === 'goal'){ place++; need(f.blur === 0, 'the place itself is soft'); } });
        need(face > 20 && place > 20, 'no close-up of the hero, or no goal: ' + face + ', ' + place); GAME.shared.opening.stop(); for (let i = 0; i < 12 && (i < 1 || G.cutscene || G.cardUp); i++){ if (G.cutscene) GAME.cutscene.skipScene(); const b = document.querySelector('#meditate.open [data-fork], #meditate.open .go, #meditate.open .btn'); if (b) b.click(); run(60); } need(!now().worn && !Object.values(looks()).some(v => v), 'play still wears it: ' + JSON.stringify(looks()));
        const seen = (q) => { tier(q); let blur = 0, k = 0; film(TALK[G.hero], () => { blur = Math.max(blur, now().blur); k = Math.max(k, now().k); }); return [blur, k]; };
        let [blur, k] = seen('medium'); need(blur === 0 && k === 1, 'MEDIUM: blur ' + blur + ', colour ' + k); [blur, k] = seen('low'); need(!blur && !k, 'LOW wears it');
      } finally { G.filmLook = true; gfx.composer.render = stub; tier('low'); } note(said);
    },
    'O looks to the objective and back'(){
      const spot = away(), rest = run(30).at(-1), yaw = G.yaw; hold('o', true); const L = run(60), there = L.at(-1), off = Math.abs(bearing(there, spot)); need(off < 4, 'it ended up ' + off.toFixed(0) + ' degrees off');
      need(G.yaw === yaw, 'it turned the hero'); need(turned(rest, lens()) < 0.5, 'what aims, aims from the look'); need(document.body.classList.contains('looking'), 'the HUD never heard');
      hold('o', false); const B = run(50); need(moved(B.at(-1), rest) < 0.05 && turned(B.at(-1), rest) < 0.3, 'it never came back'); need(most([rest, ...L, ...B], moved) < 1.6, 'it jumps ' + most([rest, ...L, ...B], moved).toFixed(2) + ' m'); note(L.findIndex(l => Math.abs(bearing(l, spot)) < 6) + ' frames there');
    },
    'turning the view there keeps it, and a foe on you stops it'(){
      const spot = away(); run(30); hold('o', true); run(50); G.yaw += 0.13; const a = run(1).pop(), L = run(20); hold('o', false); const b = run(30).pop();
      need(Math.abs(bearing(b, spot)) < 14, 'the view went back'); need(moved(a, L[0]) < 0.7, 'the hand-over jumps ' + moved(a, L[0]).toFixed(2) + ' m');
      away(); foe(4); run(20); const c = run(1).pop(); hold('o', true); const d = run(40).pop(); hold('o', false); need(turned(c, d) < 5, 'it looked away from a foe at arm\'s length'); T.clear(); run(240);   // (its kill cam over and done with)
    },
    'the view settles with nobody to fight'(){
      const calm = room(); foe(30); const up = run(120), fight = up.at(-1), drop = fight.p.y - calm.p.y; need(drop > 0.35, 'only ' + drop.toFixed(2) + ' m lower');
      need(moved(up[54], fight) < 0.08, 'not back up in 0.9 s'); need(most(up, moved) < 0.12, 'it jumps up ' + most(up, moved).toFixed(2) + ' m'); need(turned(calm, fight) < 0.3, 'it turned the view ' + turned(calm, fight).toFixed(1) + ' degrees');
      T.clear(); const L = run(840); need(moved(L[240], fight) < 0.05, 'down again too soon'); need(moved(L.at(-1), calm) < 0.08, 'it never settled again'); note(drop.toFixed(2) + ' m lower');
    },
    'the duel view, and a body in the way'(){
      room(); const foes = () => enemies.filter(e => !e.dead), at = (d) => { for (const e of foes()) e.group.position.set(P().x + Math.sin(G.yaw) * d, P().y, P().z + Math.cos(G.yaw) * d); };
      const x = (p) => { const v = p.clone(); v.y += 1.2; return v.project(camera).x; };
      const apart = (view) => { G.duelView = view; let L = []; for (let i = 0; i < 240; i++){ at(2.6); L.push(frame()); } return { hero: x(P()), foe: x(foes()[0].group.position), L }; };
      try {
        GAME.spawnEnemy('acolyte', { x: P().x, y: P().y, z: P().z + 3 }); const e = enemies.at(-1); e.hp = e.maxHp = 99999; e.stunT = 99; e.home = { x: P().x, z: P().z };
        const c = apart('centred'), b = apart('beside'); need(most(b.L, moved) < 0.15, 'the view jumps ' + most(b.L, moved).toFixed(2) + ' m on its way');
        if (G.hero === 'jedi'){ need(Math.abs(c.hero - c.foe) < 0.06, 'centred is not centred'); need(b.foe - b.hero > 0.17 && Math.abs(b.foe) < 0.2, 'beside: the hero at ' + b.hero.toFixed(2) + ', the foe at ' + b.foe.toFixed(2)); note('hero ' + b.hero.toFixed(2) + ', foe ' + b.foe.toFixed(2)); }
        else need(Math.abs((c.foe - c.hero) - (b.foe - b.hero)) < 0.03, 'the setting moved a gunner\'s view');
        G.duelView = 'centred';
        // somebody between the lens and the hero: drawn after the world as one see-through body, and all put back once he is out of it
        const was = new Map(); e.group.traverse(o => { if (o.isMesh) was.set(o, [o.material, o.renderOrder]); });
        for (let i = 0; i < 60; i++){ const l = camera.position; e.group.position.set((l.x + P().x) / 2, P().y, (l.z + P().z) / 2); frame(); }
        const thin = [...was].filter(([o, w]) => o.material !== w[0]); need(thin.length && thin.every(([o]) => o.material.transparent && o.renderOrder >= 40), 'he is not see-through');
        for (let i = 0; i < 120; i++){ at(6); frame(); }
        need([...was].every(([o, w]) => !o.parent || (o.material === w[0] && o.renderOrder === w[1])), 'he was not put back as he was');
      } finally { G.duelView = 'centred'; T.clear(); run(60); }
    },
    'a wall at your back never turns the view'(){
      // (dodging along each side of the floor with the lens folded in against it, the mouse left alone. The gunners' lens trails them a little in the open too)
      room(); const H = GAME.shared.arenaHalf - 1, far = G.hero === 'jedi' ? 5 : 16, KEYS = ['a', 'd', 's', 'a', 's', 'd', 'w'], was = G.sandboxGod; let off = 0, near = 9, n = 0; G.sandboxGod = true;
      const key = (k, on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: k, code: k === 'Shift' ? 'ShiftLeft' : k === ' ' ? 'Space' : 'Key' + k.toUpperCase(), bubbles: true })), all = [...new Set(KEYS), 'Shift', ' '];
      try {
        for (const along of [-0.8, 0, 0.8]) for (const [x, z, yaw] of [[H, along * H, -Math.PI / 2], [-H, along * H, Math.PI / 2], [along * H, H, Math.PI], [along * H, -H, 0]]){
          T.clear(); T.put(x, z); G.yaw = yaw; G.pitch = 0.1; foe(5); run(20);
          for (let i = 0; i < 160; i++){
            if (i % 16 === 0){ for (const k of all) key(k, false); key(KEYS[(i / 16) % 7], true); key(i % 48 === 16 ? ' ' : 'Shift', i % 32 === 16); }
            const l = frame(), a = Math.atan2(l.f.x, l.f.z) - G.yaw; if (player.saberLock || G.slowmo < 0.95) continue;
            n++; near = Math.min(near, l.p.distanceTo(P())); off = Math.max(off, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * DEG);
          }
        }
        need(n > 1000 && near < 4, 'the lens was never folded in: ' + near.toFixed(1) + ' m, ' + n + ' frames'); need(off < far, 'the view swung ' + off.toFixed(0) + ' degrees off the way you look'); note('at most ' + off.toFixed(1) + ' degrees, the lens as near as ' + near.toFixed(1) + ' m');
      } finally { for (const k of all) key(k, false); G.sandboxGod = was; T.clear(); run(60); }
    },
    'a blow knocks the view aside without a stutter'(){
      // (struck twice from the side, the second before the first is over: never the whole of the kick in a single frame)
      room(); foe(8); run(120); let step = 0, most = 0, p0 = lens().p; const rest = p0.clone();
      const hit = (side) => { const p = P(), r = GAME.camera.position.clone().set(Math.cos(G.yaw), 0, -Math.sin(G.yaw)); player.camKickT = G.gt; player.camKickX = p.x + r.x * side * 3; player.camKickZ = p.z + r.z * side * 3; };
      for (let i = 0; i < 90; i++){ if (i === 5) hit(1); if (i === 14) hit(-1); const l = frame(); step = Math.max(step, l.p.distanceTo(p0)); most = Math.max(most, l.p.distanceTo(rest)); p0 = l.p.clone(); }
      need(most > 0.08, 'no kick at all: ' + most.toFixed(2) + ' m'); need(step < 0.2, 'the lens hops ' + step.toFixed(2) + ' m in one frame'); need(p0.distanceTo(rest) < 0.03, 'it never settles');
      note(most.toFixed(2) + ' m, at most ' + step.toFixed(2) + ' m a frame');
    },
    'a false mouse jump never turns the view, a real flick always does'(){
      // (src/engine/mouse-clean.js, and the note of it: engine/view-log.js. Walking, with the mouse creeping along; then flicks, one event a frame)
      room(); foe(20); run(60); const move = (x, y = 0) => document.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y, bubbles: true })), D = (a) => Math.atan2(Math.sin(a), Math.cos(a)) * DEG;
      const go = (xs) => { run(20); const y0 = G.yaw; for (const x of xs){ if (x) move(x); frame(); } run(12); return D(G.yaw - y0); }, per = go([10]) / 10, sum = (xs) => xs.reduce((a, b) => a + b, 0) * per, got = [];
      hold('w', true);
      try {
        for (const [xs, real] of [[[4, 4, 683, 4, 4], 16], [[0, -683, 0], 0], [[6, 700, -700, 6], 12], [[-8, 900, -8, -8], -24], [[5, 683, 5, 5, -683, 5], 20]]){
          const d = go(xs); need(Math.abs(d - real * per) < 1.5, 'the jump ' + xs + ' turned it ' + d.toFixed(0) + ' degrees'); }
        for (const xs of [[60, 220, 380, 300, 120, 20], [0, 400, 300, 90], [-180, -420, -160], [90, 130, 160, 170, 140, 60]]){
          const d = go(xs); need(Math.abs(d - sum(xs)) < 1.5, 'the flick ' + xs + ' turned it ' + d.toFixed(0) + ', not ' + sum(xs).toFixed(0)); got.push(d.toFixed(0)); }
        // Chrome's own move of the hidden cursor, in with the hand's in one frame, as a real one looked (tools/shots/real-mouse.mjs): only it goes
        const both = (ps) => { document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, coalescedEvents: ps.map(([x, y]) => new PointerEvent('pointermove', { movementX: x, movementY: y })) })); move(ps.reduce((s, p) => s + p[0], 0)); }, W = innerWidth * 0.36;
        for (const [name, ps, real] of [['going right', [[60, 0], [60, 0], [60 - W * 4, 0], [60, 0], [60, 0]], 240], ['going left', [[-9, 0], [-9, 0], [W - 9, 0], [-9, 0]], -27], ['first of its frame', [[-W * 2, 0], [20, 0], [20, 0]], 40], ['a flick from rest', [[30, 0], [90, 0], [160, 0], [120, 0]], 400], ['turning about', [[60, 0], [20, 0], [-30, 0], [-70, 0]], -20]]){
          run(20); const y0 = G.yaw; both(ps); frame(); run(12); const d = D(G.yaw - y0); need(Math.abs(d - real * per) < 1.5, name + ', it turned ' + d.toFixed(0) + ' degrees, not ' + (real * per).toFixed(0)); }
      } finally { hold('w', false); }
      G.yaw += 1.5; frame(); run(5);   // (something of the game's own turning it: noted as not the mouse)
      const r = GAME.viewReport(); need(/false mouse jump of -?683 px/.test(r), 'no note of it: ' + r); need(/aim 86° · mouse 0 px/.test(r), 'no note of a turn that was not the mouse: ' + r); note('flicks of ' + got.join(', ') + ' degrees whole');
    },
    'the distance setting'(){
      room(); foe(30); const at = (d) => { G.camDist = d; const L = run(150), l = L.at(-1); return { l, L, m: l.p.distanceTo(P()) }; };
      try {
        const n = at(1), far = at(1.5), near = at(0.8), rest = n.m;
        need(far.m > rest + 1.2 && near.m < rest - 0.4, 'it sits at ' + [near, n, far].map(v => v.m.toFixed(1)).join(', ') + ' m'); need(turned(n.l, far.l) < 3 && turned(n.l, near.l) < 3, 'it turned the view');
        need(most(far.L, moved) < 0.15, 'it jumps ' + most(far.L, moved).toFixed(2) + ' m');
        G.camDist = 1; run(60); G.fovPreview = true; G.paused = true; G.camDist = 1.5; drawn = null; __frame(); const p = (drawn || lens()).p.distanceTo(P()); G.fovPreview = false; G.paused = false; need(Math.abs(p - far.m) < 0.4, 'held at a pause, the slider shows ' + p.toFixed(1) + ' m for ' + far.m.toFixed(1));
        if (G.hero !== 'jedi'){ const aim = (d) => { G.camDist = d; let l; for (let i = 0; i < 240; i++){ player.blockHeld = true; l = frame(); } player.blockHeld = false; return l.p.distanceTo(P()); }, a = aim(1), b = aim(1.5); need(Math.abs(a - b) < 0.1, 'aiming sits at ' + a.toFixed(2) + ' and ' + b.toFixed(2) + ' m'); }
        note([near, n, far].map(v => v.m.toFixed(1)).join(', ') + ' m');
      } finally { G.camDist = 1; G.fovPreview = false; player.blockHeld = false; T.clear(); run(60); }
    },
    'a pad can bring the view round'(){
      const b = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), ax = [0, 0, 0, 0], real = navigator.getGamepads, wrap = (v) => Math.atan2(Math.sin(v), Math.cos(v)) * DEG;
      const go = (x, y, n) => { const y0 = G.yaw; ax[0] = x; ax[1] = y; let top = 0; for (let i = 0, was = G.yaw; i < n; i++, was = G.yaw){ frame(); why(); top = Math.max(top, Math.abs(wrap(G.yaw - was))); } return { by: wrap(G.yaw - y0), top }; };
      // (what holds the view off, for how many frames of the last run: said if it turns too little. The trooper's squad stays behind: run into one of them and he stops, and the turn starts over)
      const held = {}, why = () => { const { shared: Q } = GAME, on = { mode: G.mode !== 'play', scene: G.cutscene, opening: Q.opening && Q.opening.on, look: Q.look && Q.look.on, endCam: Q.endCam, hurt: G.gt - (player.lastHurt ?? -9) < 3, struck: G.gt - (player.lastStrikeT ?? -9) < 3, guard: player.blockHeld, aim: player.aiming > 0, fire: player.trigHeld || player.firing, lock: player.lockTarget, cover: player.cover, foes: enemies.length, slow: Math.hypot(player.moveVel.x, player.moveVel.z) < 5, somebody: GAME.persons.standing().some(q => Math.hypot(q.pos.x - P().x, q.pos.z - P().z) < 1.2) }; for (const k in on) if (on[k]) held[k] = (held[k] || 0) + 1; };
      room(); GAME.squad.clearSquad(); run(200); const over = document.getElementById('overlay'), up = over.style.display; over.style.display = 'none'; navigator.getGamepads = () => [{ connected: true, id: 'xbox', buttons: b, axes: ax, mapping: 'standard' }];
      try {
        G.padRecentre = false; need(Math.abs(go(1, 0, 100).by) < 0.01, 'it turned with the setting off');
        G.padRecentre = true; for (const k in held) delete held[k]; const r = go(1, 0, 100); need(r.by < -25, 'running right it turned ' + r.by.toFixed(0) + ' degrees, held off by ' + JSON.stringify(held)); need(r.top < 1.1, 'it turns ' + r.top.toFixed(1) + ' degrees in a frame');
        go(0, 0, 30); const l = go(-1, 0, 100); need(l.by > 25, 'running left it turned ' + l.by.toFixed(0));
        go(0, 0, 30); need(Math.abs(go(0, 1, 100).by) < 1, 'it swung round for a hero running at the camera'); need(Math.abs(go(0, -1, 100).by) < 1, 'it wandered on the way straight ahead');
        go(1, 0, 70); ax[2] = -0.5; const own = go(1, 0, 20); ax[2] = 0; need(own.by > 3, 'the right stick has to fight it'); need(Math.abs(go(1, 0, 35).by) < 0.01, 'it took the view back at once');
        foe(8); go(0, 0, 90); const f = go(1, 0, 90).by; need(Math.abs(f) < 0.01, 'it turned ' + f.toFixed(1) + ' degrees with a foe near, ' + enemies.map(e => e.type + ' ' + e.state + ' ' + e.group.position.distanceTo(P()).toFixed(0) + ' m' + (e.dead ? ' dead' : '')).join()); note(r.by.toFixed(0) + ' and ' + l.by.toFixed(0) + ' degrees in 1.7 s');
      } finally { G.padRecentre = false; ax.fill(0); run(3); over.style.display = up; navigator.getGamepads = real; T.clear(); run(60); }
    },
    'COMFORT has neither'(){
      const was = G.camStyle; G.camStyle = 'comfort';
      try { need(!place(), 'a picture'); const a = room(); foe(30); const b = run(120).pop(); need(moved(a, b) < 0.02, 'the view moved ' + moved(a, b).toFixed(2) + ' m'); } finally { G.camStyle = was; T.clear(); }
      G.camStyle = 'comfort'; try { const spot = away(); run(30); hold('o', true); const l = run(2).pop(); hold('o', false); need(Math.abs(bearing(l, spot)) < 4, 'O turns the view there in place of a cut'); run(5); } finally { G.camStyle = was; }
    },
  };
  window.playOne = (name) => { T.notes.length = 0; try { PLAYS[name](); return { ok: true, say: T.notes.join(', ') }; } catch(e){ hold('w', false); return { ok: false, say: (e.message || e) + '   (' + JSON.stringify({ stage: stage(), w: picture().w, me: P().toArray().map(v => +v.toFixed(1)), foes: enemies.length }) + ')' }; } };
};

const browser = await launchSimBrowser(), errors = []; let failed = 0, ran = 0;
for (const hero of (process.env.HERO || 'jedi,mando,trooper').split(',')){
  const page = await steppedPage(browser, hero, errors); await page.evaluate(install);
  for (const name of await page.evaluate(() => Object.keys(PLAYS))){
    if (process.env.ONLY && !name.includes(process.env.ONLY)) continue;
    const t0 = Date.now(), e0 = errors.length, r = await page.evaluate(n => playOne(n), name), bad = !r.ok || errors.length > e0; ran++; if (bad) failed++;
    console.log((bad ? 'FAIL ' : 'ok   ') + hero.padEnd(8) + name.padEnd(40) + r.say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
    if (errors.length > e0) console.log('     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900));
  }
  await page.close();
}
await browser.close();
console.log(failed || !ran ? '\nCAMERA SMOKE FAILED: ' + failed + ' of ' + ran : '\nall ' + ran + ' camera checks hold');
process.exit(failed || !ran ? 1 : 0);

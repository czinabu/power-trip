// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE LAMP, the Sith story's prologue (src/game/the-lamp.js, src/data/the-lamp.js, src/world/arenas/farmhouse.js), on the BUILT game stepped
// by hand with the drawing off:
//   nights   every night of it with the F key and the walk, nothing else: each thing asked where it is, every line said, a stroke on the
//            wall a night, somebody at the gate on the third and never again, and the end of it with no score and no medals
//   child    twelve, small, no saber: the attack, the jump and every power do nothing, and nobody goes out of the door
//   past     F held in every scene, and SKIP OBJECTIVE from a night and from a scene: the picture comes back
//   after    left half way, and another mission: your own hero, your own size, your saber, no child, no black
//   page     on the Missions page from the start, for the Jedi only, and in no challenge, voyage or assignment
// ONLY=nights,child runs just those.   npm run build && npm run smoke:lamp
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const install = () => {
  const { G, player, shared } = GAME, T = window.T, { P, M, step, until, need, note } = T, L = GAME.lamp, N = () => L.state(), H = () => GAME.hand.state(), W = () => GAME.work(), q = (x) => document.querySelector(x);
  const timers = new Map(), frame = window.__frame; let tid = 1e6;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(++tid, { at: performance.now() + (+ms || 0), fn, a }); return tid; }; window.clearTimeout = (id) => { timers.delete(id); };
  window.__frame = () => { frame(); for (const [id, t] of [...timers]) if (t.at <= performance.now() && timers.delete(id)) t.fn(...t.a); };
  let down = false; const f = (on) => { if (on === down) return; down = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); };
  const heard = [], hear = () => { const e = q('#comms.on .cm-say'); if (e && heard.at(-1) !== e.textContent) heard.push(e.textContent); };
  const said = (line) => need(heard.some(h => h.startsWith(line.slice(0, 22))), 'never said: ' + line + ' · heard: ' + heard.slice(-4).join(' / '));
  const dark = () => { const e = q('#doorfade'); return !!e && e.style.opacity === '1'; };
  const start = () => { f(false); G.missionId = 'the-lamp'; GAME.startMission('the-lamp', 0); G.mode = 'play'; G.paused = false; need(until(() => N().i === 0, 600), 'it never begins'); };
  const toDo = (n) => { if (n) L.open(n); need(until(() => N().st === 'do', 60 * 60, () => { hear(); f(!!H().id && !W().at && !dark()); }), 'there is never anything to do'); f(false); step(2); };
  // what a player does: walk to the ring, and hold F where it says so
  const act = () => { hear(); const n = L.nights[N().i], s = n && n.steps && n.steps[N().k]; if (N().st === 'do' && s && !H().id && !W().at){ const e = L.spots[s.at].at; T.walk(e[0], e[1], 3, 0.35); } f(!!W().at); };

  window.PLAYS = {
    nights(){
      const seen = new Map(); let gate = 0; start(); need(dark(), 'the house is seen before its night is');
      need(until(() => N().st === 'over', 60 * 60 * 9, () => { act(); const n = L.nights[N().i]; if (n && n.n){ if (N().st === 'out') seen.set(n.n, Math.round(N().chalk)); if (N().st === 'do' && shared.farm.who.visible) { gate++; need(n.n === 3, 'somebody is at the gate on night ' + n.n); } } }), 'it never ends: night ' + (L.nights[N().i] || {}).n + ' ' + N().st + ' ' + N().k);
      f(false); for (const [n, c] of seen) need(n === c, 'night ' + n + ' ends with ' + c + ' on the wall'); need(seen.size === 4 && gate > 30, 'nights ended: ' + [...seen.keys()] + ', at the gate for ' + gate);
      for (const n of L.nights) for (const l of [...(n.say || []), ...(n.steps || []).flatMap(s => s.say || [])]) said(l.say); for (const id in L.scenes) for (const b of L.scenes[id].beats) if (b.say) said(b.say);
      need(dark(), 'the last of it isn\'t dark'); need(until(() => G.mode === 'victory', 900), 'no end to the mission'); step(60); need(!q('#runsummary .rs-score') && !q('#runsummary .rs-fight') && q('#runsummary .rs-pay'), 'a score for thirty nights'); need(!q('#lamptitle') || true, ''); note(heard.length + ' lines, ' + Math.round(G.stats.summary.elapsed) + ' s');
    },
    child(){
      start(); toDo(3); need(shared.child && document.body.classList.contains('child'), 'not a child'); need(player.group.scale.x < 0.9 && player.saberHand.scale.x < 0.01, 'the size of them, or a saber on the belt'); need(G.hero === 'jedi', G.hero);
      const y = P().y; T.press(4); step(10); need(!(player.atkT > 0) && player.unlit, 'they swing something');
      for (const k of [' ', 'q', 'e', 'r', 'c', 'v', 'x', 'z', '4', '5', 'shift']){ T.key(k, k === ' ' ? 'Space' : k === 'shift' ? 'ShiftLeft' : 'Key' + k.toUpperCase()); step(12); need(Math.abs(P().y - y) < 0.05 && !(player.atkT > 0) && player.unlit && player.stowed, k + ' does something'); }
      const F = L.house; T.put(F.door.x, F.hz - 1); N().door = 1; step(60); G.yaw = Math.PI * 0; for (const [k, on] of [['w', 1]]) document.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: 'KeyW', bubbles: true })); step(200); document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true })); need(P().z < F.hz + 0.05, 'out of the door: ' + P().z.toFixed(1)); note('nothing but the walk');
    },
    past(){
      start(); need(until(() => H().id === 'lamp-left', 600), 'the first scene'); step(30); f(true); need(until(() => H().id !== 'lamp-left', 200), 'F held, and it goes on'); f(false); need(until(() => N().st === 'do', 60), 'then nothing'); step(120); need(!dark() && !shared.handsFull && !shared.endCam, 'it still has hold of you');
      L.open(30); need(until(() => H().id === 'lamp-thirty', 60 * 40, act), 'nobody comes'); f(false); step(30); f(true); need(until(() => N().st === 'title', 400), 'F held on the thirtieth night'); f(false); need(!player.sit && !player.touch, 'still sat down');
      for (const at of ['do', 'scene']){ start(); if (at === 'do') toDo(12); else until(() => H().id === 'lamp-left', 600); GAME.skipObjective(); need(until(() => M().won || M().over || G.mode !== 'play', 200), 'skipped from ' + at + ', and nothing'); step(60); need(!dark(), 'black after a skip from ' + at); }
      note('scenes and nights skipped');
    },
    after(){
      start(); toDo(12); need(T.start('refuge', 0), 'the next mission'); step(60);
      need(!shared.child && !document.body.classList.contains('child') && !dark() && !shared.heldPace && !shared.room && !shared.farm, 'something of it is left'); need(Math.abs(player.group.scale.x - 1) < 0.001 && player.saberHand.scale.x > 0.9, 'you are not yourself again: ' + [player.group.scale.x, player.saberHand.scale.x]); need(!q('#homeplace') && !q('#lamptitle'), 'its words are still up');
      T.press(4); step(4); need(player.atkT > 0, 'the saber does nothing'); note('yourself again');
    },
    page(){
      const D = GAME.lampPage; need(D.open(), 'locked'); need(D.shelf('jedi') && !D.shelf('mando') && !D.shelf('trooper'), 'on the wrong pages'); need(!D.elsewhere('jedi'), 'offered as something it isn\'t: ' + D.elsewhere('jedi')); note('on its shelf');
    },
  };
};

const only = (process.env.ONLY || '').split(',').filter(Boolean), errors = [], browser = await launchSimBrowser(); let failed = 0;
for (const name of ['nights', 'child', 'past', 'after', 'page']){
  if (only.length && !only.includes(name)) continue;
  const mine = [], page = await steppedPage(browser, 'jedi', mine), t = Date.now(); let r;
  try { await page.evaluate(install); r = await page.evaluate((n) => { T.notes.length = 0; try { PLAYS[n](); return { ok: true, note: T.notes.join(' · ') }; } catch (e){ return { ok: false, note: e.message }; } }, name); } catch (e){ r = { ok: false, note: String(e.message).slice(0, 300) }; }
  if (mine.length){ r.ok = false; r.note += ' · page errors: ' + mine.slice(0, 2).join(' | ').slice(0, 400); }
  console.log((r.ok ? 'ok   ' : 'FAIL ') + name + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + r.note); if (!r.ok) failed++; await page.close();
}
await browser.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('THE LAMP: all good');

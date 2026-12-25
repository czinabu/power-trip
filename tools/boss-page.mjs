// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// A FINAL BOSS ON A PAGE STEPPED BY HAND (tools/stepped-page.mjs), for the tests of those fights. The page's timers run on the
// same clock, and its `T` also has:
//   stage() · prompt()            how far the last blow has got (boss/last-blow.js), and what its prompt says
//   face(foe) · pops()            the hero turned to him · whatever comes up by itself out of the way
//   turn(foe, phase)              into his next phase, by the blow that takes him there (what a retry goes by)
//   beat(foe, d)                  on his knees in his last phase, with the hero d m before him
//   blade(foe) · go(on)           m from the hero's blade to the middle of him (99: no blade in hand) · the way forward held down
//   throne() · toBoss()           the story's last chapter at its boss · on from a mission's start to its boss
// play(page, fn, ...args) runs a test's own function in it.
import { steppedPage } from './stepped-page.mjs';

export async function bossPage(browser, hero, errs){ const page = await steppedPage(browser, hero, errs); await page.evaluate(bladeKit); await page.evaluate(helpers); return page; }
export const play = (page, fn, ...args) => page.evaluate(([src, args]) => { const o = (0, eval)('({' + src + '})'); return o[Object.keys(o)[0]](...args); }, [fn.toString(), args]);

// in the page: bladeGap(foe), as T.blade above (tools/smoke/coop-vexis.mjs has it on a co-op pair's pages too), and bladeTip(), how high the blade's tip is
export function bladeKit(){
  window.bladeTip = () => { const V = GAME.player.group.position.constructor, b = new V(), t = new V(); GAME.duel.bladeSegment(b, t); return t.y - GAME.player.group.position.y; };
  window.bladeGap = (e) => {
    const V = GAME.player.group.position.constructor, b = new V(), t = new V(), q = e.group.position; let d = 99;
    if (GAME.duel.bladeSegment(b, t)) for (let i = 0; i <= 24; i++){ const k = i / 24, y = b.y + (t.y - b.y) * k - q.y; if (y < 2.6 * e.group.scale.y) d = Math.min(d, Math.hypot(b.x + (t.x - b.x) * k - q.x, b.z + (t.z - b.z) * k - q.z)); }
    return d;
  };
}
function helpers(){
  const timers = [], now = () => performance.now(); let id = 1e6;
  window.setTimeout = (cb, ms = 0, ...a) => { timers.push({ id: ++id, at: now() + ms, cb: () => cb(...a) }); return id; };
  window.clearTimeout = (i) => { const k = timers.findIndex(t => t.id === i); if (k >= 0) timers.splice(k, 1); };
  const frame = window.__frame;
  window.__frame = () => { for (const t of timers.slice()) if (t.at <= now()){ const k = timers.indexOf(t); if (k >= 0){ timers.splice(k, 1); t.cb(); } } frame(); };
  const boot = document.getElementById('boot'); if (boot) boot.remove();
  const { G, player } = GAME;
  Object.assign(T, {
    stage: () => { const s = GAME.lastBlowState(); return s ? s.stage : 'none'; },
    blade: (e) => bladeGap(e),
    go: (on) => document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'w', code: 'KeyW', bubbles: true })),
    prompt: () => { const p = document.getElementById('lastblowp'); return p.classList.contains('on') ? p.textContent : ''; },   // (its text as built: this page never closed the menu it jumped from, which hides the HUD)
    face(e){ const p = T.P(), q = e.group.position; G.yaw = Math.atan2(q.x - p.x, q.z - p.z); },
    // whatever comes up by itself out of the way (the choice cards are not: nothing here should ask one)
    pops(){ for (const sel of ['#chapcard.open [data-go]', '#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open [data-next]', '#meditate.open [data-go]', '#armorypick.open [data-go]', '#armory.open [data-go]']){ const b = document.querySelector(sel); if (b && !b.closest('.cc-choice')) b.click(); } },
    // into phase p by the blow that takes him there: his own turn, as it is played
    turn(e, p){ GAME.finaleMove(null); e.hp = Math.min(e.hp, Math.ceil(e.maxHp * e.fin.def.phaseAt[p - 2])); T.need(T.until(() => e.fin.phase === p && !(e.fin.sig && e.fin.sig.id === 'beat'), 900), 'phase ' + p + ' never came'); },
    // brought to his knees in his last phase with the hero in front of him, as the blow that beats him leaves them
    beat(e, d = 2.5){ GAME.finaleMove(null, 3); T.step(4); T.by(e, d); T.face(e); GAME.finaleMove('defeat'); T.need(T.until(() => T.stage() === 'wait', 900), 'he never went to his knees'); T.by(e, d); T.face(e); },
    // the story's last chapter, at its boss (his checkpoint, as a fall to him leaves it)
    throne(){
      GAME.startCampaign(); G.mode = 'play'; T.step(5);
      const list = GAME.chapters(), pos = list.length - 1, c = list[pos];
      if (c.kind !== 'mission') G.checkpoint = { idx: c.level, ch: pos, waveTotal: 24, boss: true, bossWaveTotal: 28 };
      GAME.startChapter(pos, { retry: true }); G.mode = 'play';
      return T.toBoss();
    },
    toBoss(){ for (let i = 0; i < 120 && !GAME.finale; i++){ T.pops(); T.step(30); const M = GAME.missionState(); if (G.mission && M.o && !M.o.finale) GAME.skipObjective(); } T.need(GAME.finale, 'the boss never came'); T.step(90, T.pops); T.need(T.until(() => !G.cardUp && !G.cutscene, 600, T.pops), 'a card stayed up over the fight'); return GAME.finale; },
  });
}

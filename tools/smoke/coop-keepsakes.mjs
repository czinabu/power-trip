// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP KEEPSAKES SMOKE TEST: two browsers on the BUILT game (tools/coop-pair.mjs) in the Jedi's story, whose chapters close
// with a keepsake (game/keepsakes.js) and, at THE BURNING ARCHIVE, the saber ceremony (game/ceremony.js):
//   · a Mandalorian guest is handed the host's keepsake too, on their own record with the host's name, and the story goes on
//   · a Jedi guest builds a saber of their own once the host has built theirs and the Ledger's choice is made
//   GUEST=jedi or mando plays just that half
//   npm run build && npm run smoke:coop-keepsakes
import { coopPair } from '../coop-pair.mjs';

const errors = []; let failed = false; const ONLY = process.env.GUEST;   // (GUEST=mando or jedi: just that half)
const check = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) failed = true; };
let pair = await coopPair({ port: +(process.env.PEER_PORT || 9047), errors });
// (a page handed over is left alone here: the test closes them)
const kept = (id) => `!!document.querySelector('#abilitycard.open .ac-keep') && GAME.keepsakes.taleOf(GAME.G.hero, 'jedi').got['${id}']`;
const next = (p) => p.evaluate(() => { const b = document.querySelector('#abilitycard.open [data-next]'); if (b) b.click(); });
// (never the keepsake's own card: it can open between the look for it and this, and closed here it was never seen)
const tidy = (p) => p.evaluate(() => { if (document.querySelector('#abilitycard.open .ac-keep')) return; for (const s of ['#abilitycard.open [data-next]', '#abilitycard.open [data-pick="0"]', '#meditate.open [data-fork]', '#meditate.open .go', '#armory.open [data-go]']){ const b = document.querySelector(s); if (b) b.click(); } });
async function lesson(guestHero){
  await pair.start('refuge', 0, ['jedi', guestHero]);
  const { host, guest } = pair;
  for (const p of [host, guest]) await p.evaluate(() => { const P = GAME.PROFILE; for (const h of ['jedi', 'mando']){ const r = P.profileOf(h); r.tales = null; r.cleared = {}; r.won = 0; r.keepNews = []; } });
  // (the guest is brought into the story the way a dropped link is mended: net/foes.js. The Jedi's story opens on THE LAST LESSON)
  await host.evaluate(() => { GAME.startCampaign(); GAME.G.mode = 'play'; });
  await guest.evaluate(() => Object.assign(GAME.G, { coopGuest: false, coopWasGuest: true, mode: 'play', chapter: 0 }));
  await pair.until(host, () => GAME.G.chapter >= 0 && !!GAME.missionState().o, 40, 'the chapter beginning');
  await pair.until(guest, () => GAME.G.coopGuest && GAME.G.chapter >= 0 && !!GAME.missionState().o, 40, 'the guest following into it');
  for (let i = 0; i < 80 && !(await host.evaluate(() => /aftermath|chapterdone/.test(GAME.shared.levelPhase))); i++){
    await host.evaluate(() => { if (GAME.G.cutscene) GAME.cutscene.skipScene(); if (GAME.missionState().o) GAME.skipObjective(); }); await host.waitForTimeout(250);
  }
  for (const [name, p] of [['host', host], ['guest', guest]]){
    let got = null;
    for (let i = 0; i < 160 && !got; i++){ got = await p.evaluate(kept('blade')); if (!got){ await tidy(p); for (const q of [host, guest]) await q.evaluate(() => { if (GAME.G.cutscene) GAME.cutscene.skipScene(); }); await p.waitForTimeout(150); } }
    check(!!got, `${guestHero} guest: the ${name} is handed the blade` + (got ? ' (' + JSON.stringify(got.w) + ')' : ''));
    if (got) check(got.w.length === 1, `...with who was there written on it`);
  }
  for (const p of [host, guest]) await next(p);
}
const build = async (p) => {
  await p.keyboard.press('f'); await p.waitForFunction(() => document.getElementById('ceremony').dataset.phase === 'pick', null, { timeout: 30000, polling: 80 });
  for (let i = 0; i < 4; i++) await p.keyboard.press('f');
  await p.keyboard.press('f'); await p.waitForFunction(() => document.getElementById('ceremony').dataset.phase === 'end', null, { timeout: 60000, polling: 80 });
  await p.keyboard.press('f');
  return p.evaluate(() => !GAME.ceremony.on() && GAME.keepsakes.saberBuilt());
};
try {
  if (!ONLY || ONLY === 'mando'){
  await lesson('mando');
  const { host, guest } = pair;
  check(await guest.evaluate(() => GAME.keepsakes.guestShelf('mando').length === 1), 'the Mandalorian has it from a friend\'s story');
  check(await host.evaluate(() => GAME.G.mode === 'play') && await guest.evaluate(() => GAME.G.mode === 'play' && GAME.G.coopGuest), 'the guest is still in the run beside them');
  check(await host.evaluate(() => !GAME.ceremony.on() && !GAME.keepsakes.saberBuilt()), 'nobody builds a saber yet');
  // (or already past all that, at the next chapter's card: `tidy` clicks quickly)
  const road = async (p, what) => { let on = false; for (let i = 0; i < 200 && !on; i++){ await next(p); await tidy(p); on = await p.evaluate(() => document.getElementById('skilltree').style.display === 'flex' || !!GAME.calmTarget() || /chapterdone|travel/.test(GAME.shared.levelPhase) || GAME.G.chapter > 0); await p.waitForTimeout(100); } check(on, what); };
  await road(host, 'the story goes on after it');

  }
  if (!ONLY || ONLY === 'jedi'){
  await pair.close(); pair = await coopPair({ port: +(process.env.PEER_PORT || 9047) + 1, errors, campaign: 'jedi', hero: 'jedi' });
  await pair.chapter('archive', -1); const { host, guest } = pair; for (const p of [host, guest]) await p.evaluate(() => { GAME.PROFILE.profileOf('jedi').tales = null; C.leave = true; });
  await pair.each(host, '() => { if (GAME.shared.levelPhase === "mission" && !(C.t > performance.now())){ C.t = performance.now() + 600; GAME.skipObjective(); C.clear(); } const h = GAME.hand.state(), on = !!h.id; if (on !== !!C.down){ C.down = on; document.dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { key: "f", code: "KeyF", bubbles: true })); } }');
  await pair.until(host, () => GAME.ceremony.on(), 90, 'the host\'s ceremony'); check(await guest.evaluate(() => !GAME.ceremony.on()), 'two Jedi: the host is first');
  check(await build(host), '...and builds it');
  const vote = (p) => p.evaluate(() => { const b = document.querySelector('#chapcard.open [data-go="saved"]') || document.querySelector('#chapcard.open [data-go="go"], #chapcard.open .gv-go'); if (b) b.click(); return GAME.ceremony.on(); });
  let on = false; for (let i = 0; i < 300 && !on; i++){ await vote(host); on = await vote(guest); for (const p of [host, guest]){ await next(p); await tidy(p); } await guest.waitForTimeout(200); }
  check(on, 'the guest\'s own, after the choice'); check(await build(guest), '...and finishes a saber of their own');
  }
} catch(e){ failed = true; console.log('FAIL ' + (e.stack || e)); }
await pair.close();
if (errors.length){ failed = true; console.log('errors on the pages:\n' + [...new Set(errors)].slice(0, 6).join('\n')); }
console.log(failed ? 'COOP KEEPSAKES FAILED' : 'COOP KEEPSAKES OK'); process.exit(failed ? 1 : 0);

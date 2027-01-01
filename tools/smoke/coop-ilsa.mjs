// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// ILSA'S STORY FOR TWO (tools/smoke/ilsa.mjs is it alone): the Jedi hosts, somebody else is the guest, on the BUILT game with
// the drawing off. The host's hands do what a scene asks, and both screens see it and read the same words; everywhere else the
// guest counts as much: the third of a big one, a child's name, Vexis while he is open, going up to the steps.
// ONLY=steps,pages,… runs just those; PEER_PORT=… the signalling port (to run two copies side by side).
//   npm run build && npm run smoke:coop-ilsa
import { coopPair, need } from '../coop-pair.mjs';

const ILSA = 'ILSA VENN', errors = [], ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const GUEST = process.env.GUEST || 'trooper';   // (GUEST=jedi: two Jedi, neither with a lightsaber of their own yet)
const pair = await coopPair({ port: +(process.env.PEER_PORT || 9089), errors, campaign: 'jedi', hero: GUEST, install: () => {
  const key = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'f', code: 'KeyF', bubbles: true }));
  Object.assign(C, { heard: [], f(){ key('keydown'); key('keyup'); }, hold(on){ key(on ? 'keydown' : 'keyup'); }, H: () => GAME.hand.state(), mate: (n) => GAME.squad.allies.find(a => a.def && a.def.name === n), done: () => /aftermath|chapterdone/.test(GAME.shared.levelPhase),
    // what the scene asks of the hands on this screen
    beat(){ const H = GAME.hand.state(); return (H.P && H.P.beats[H.i]) || {}; }, free: () => !GAME.shared.handsFull && !GAME.shared.endCam && !GAME.player.kneel && !GAME.player.touch });
  setInterval(() => { const c = document.querySelector('#comms.on .cm-say'); if (c && C.heard.at(-1) !== c.textContent) C.heard.push(c.textContent); }, 15);
} });
const { until, each } = pair, both = (fn) => Promise.all([pair.host, pair.guest].map(p => p.evaluate(fn))), names = () => [[pair.host, 'host'], [pair.guest, 'guest']];
const all = async (fn, s, what) => { for (const [p, n] of names()) await until(p, fn, s, 'on the ' + n + '\'s screen: ' + what); };
// neither has built a lightsaber · what a Jedi without one holds just now (game/first-blade.js), on every screen that plays one
const none = () => both(() => { GAME.PROFILE.profileOf('jedi').tales = null; }), armed = (arm) => all(`GAME.G.hero !== 'jedi' || GAME.G.arm === '${arm}' && GAME.player.saberHand.visible === ${arm !== 'none'}`, 15, 'holding "' + arm + '"');
const forget = () => both(() => { C.heard.length = 0; });
// both of them have read every one of these
const read = async (lines) => { for (const [p, n] of names()){ const h = await p.evaluate(() => C.heard), miss = lines.filter(l => !h.some(q => q.startsWith(l.slice(0, 22)))); need(!miss.length, 'the ' + n + ' never read: ' + miss[0] + ' · ' + h.slice(-8).join(' / ')); } };
// a scene in the host's hands: up on both screens, the guest stood to one side with nothing to do, and the two of them at the same moment of it
async function inIt(id){
  await all(`C.H().id === '${id}' && GAME.shared.handsFull && !!GAME.shared.endCam`, 20, id + ' beginning');
  const at = await both(() => [C.P().x, C.P().z]); need(Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) > 0.8, 'they are stood in the same place');
  let gap = 9; for (let n = 0; n < 40 && gap > 0.6; n++){ const [a, b] = await both(() => C.H().t); gap = Math.abs(a - b); await pair.host.waitForTimeout(80); } need(gap <= 0.6, 'the two screens stay ' + gap.toFixed(2) + ' s apart');
}
const hands = `() => { const b = C.beat(); if (b.ask && GAME.work().at && C.was !== C.H().i){ C.was = C.H().i; C.f(); } }`;   // (once for each thing it asks)
async function vote(pick, what){
  await all(() => !!document.querySelector('#chapcard.open .cc-choice'), 40, 'being asked ' + what); await both(`document.querySelector('#chapcard.open [data-go="${pick}"]').click()`);
  await all(() => { const b = document.querySelector('#chapcard.open [data-go="go"], #chapcard.open .gv-go'); if (b) b.click(); return !document.querySelector('#chapcard.open .cc-choice'); }, 40, 'their pick settling');
}
// his last fight, from the start of it
async function toVexis(ilsa, vexis){
  if (!pair.host || !pair.guest) await pair.meet();
  await both(() => { C.each = null; C.leave = false; C.tough = true; });
  await pair.host.evaluate((ilsa) => { const { G } = GAME, list = GAME.chapters(), pos = list.length - 1; G.story = { ilsa, ledger: 'saved' }; G.checkpoint = { idx: list[pos].level, ch: pos, waveTotal: 24, boss: true, bossWaveTotal: 28 }; GAME.startChapter(pos, { retry: true }); }, ilsa);
  await until(pair.host, () => !!(GAME.finale && GAME.finale.fin && !GAME.G.cutscene && !GAME.G.skillSelect), 60, 'Vexis'); await until(pair.guest, () => !!(GAME.finale && GAME.finale.net && !GAME.G.cutscene && !GAME.G.skillSelect), 40, 'Vexis on the guest\'s screen');
}
// …he goes to his knees, both say what becomes of him, and it is a year later on both screens
async function toMorning(pick){
  await pair.host.evaluate(() => { for (const e of C.live()) if (e !== GAME.finale) C.hit(e, 99999); GAME.finaleMove('defeat', 3); });
  await all(() => !!GAME.lastBlowState() && GAME.lastBlowState().stage === 'wait', 40, 'him on his knees'); await vote(pick, 'what becomes of him');
  if (pick === 'ended'){ await until(pair.host, () => !!GAME.lastBlowState() && !!GAME.lastBlowState().armed, 20, 'the blow'); await pair.host.evaluate(() => { GAME.lastBlow('strike'); }); }
  await all(() => GAME.dawn.state().st === 2, 45, 'the morning a year later'); return pair.host.evaluate(() => { const a = GAME.dawn.state().A; return [a.x, a.z]; });
}

// the burning archive won, objective by objective
async function toTerrace(){
  await pair.chapter('archive', -1); await forget(); await pair.host.evaluate(() => { C.t = 0; }); await each(pair.host, '() => { if (GAME.shared.levelPhase === "mission" && !(C.t > performance.now())){ C.t = performance.now() + 600; GAME.skipObjective(); C.clear(); } }');
  await until(pair.host, () => C.H().id === 'knighting', 60, 'him coming up'); await each(pair.host);
}

const PLAYS = {
  // the last lesson: the guest sends a bolt back and raises a stone, the host stands under the blade
  async lesson(){
    await pair.chapter('last-lesson', 1); await none(); await forget(); await all('!!GAME.knighting().vael', 30, 'Vael on his feet'); await until(pair.host, 'GAME.knighting().st === "fly"', 60, 'the remotes');
    await until(pair.guest, 'GAME.knighting().R.rem.length > 0', 5, 'the remotes on the guest\'s screen'); await armed('lent'); await all('GAME.G.hero !== "jedi" || !GAME.knighting().vael.S.state.saberHand.visible', 5, 'Vael\'s lent, on both');
    await each(pair.guest, '() => { const r = GAME.knighting().R.rem.find(r => !r.dead); if (r) C.put(r.x, r.z); }'); await until(pair.host, 'C.M().i === 2', 60, 'the guest putting them down'); await each(pair.guest);
    await until(pair.guest, 'GAME.knighting().st === "lift"', 30, 'the stones'); await armed('none'); await all('GAME.knighting().vael.S.state.saberHand.visible', 5, 'Vael having his own back, on both');
    await each(pair.guest, '() => { const K = GAME.knighting(), s = K.st === "lift" && K.stones[K.n]; if (s){ if (C.dist({ x: s.d.at[0], z: s.d.at[1] }) > 2.4) C.put(s.d.at[0] - 1.6, s.d.at[1] - 0.8); C.hold(true); } else C.hold(false); }');
    await until(pair.host, 'C.M().i === 3', 36, 'the guest raising all three'); await each(pair.guest); await pair.guest.evaluate(() => C.hold(false));
    await until(pair.host, 'GAME.knighting().st === "come" || GAME.knighting().st === "tell"', 60, 'his blade'); await until(pair.guest, '!!(GAME.knighting().vael && GAME.knighting().vael.lit)', 5, 'it on the guest\'s screen');
    await each(pair.host, hands); await until(pair.host, 'C.done()', 80, 'the end of the lesson'); await until(pair.guest, '!GAME.missionState().o', 10, 'the end of it on the guest\'s screen'); await read(['I have asked her to be']); need(await both(() => !C.H().id).then(a => a.every(Boolean)), 'somebody is made a Knight already');
    return 'the guest did two of the three, and nobody is a Knight yet';
  },
  // out on the terrace: he comes up, the host builds a lightsaber while the guest is told so and kept, and both see the host knighted
  async knighting(){
    await pair.host.evaluate(() => { GAME.PROFILE.profileOf('jedi').tales = null; }); await toTerrace(); await each(pair.host, hands); await inIt('knighting'); need(!(await pair.guest.evaluate(() => GAME.work().at)), 'the guest is asked for something');
    await until(pair.host, 'GAME.ceremony.on()', 40, 'the pieces'); await until(pair.guest, () => GAME.shared.forgeT > performance.now(), 10, 'the guest being told'); need(await pair.guest.evaluate(() => !GAME.ceremony.on()), 'the guest is building one'); await pair.host.waitForTimeout(3000); need(await pair.guest.evaluate(() => GAME.shared.forgeT > performance.now() && !document.querySelector('#chapcard.open .cc-choice')), 'the guest went on without the host');
    await pair.host.evaluate(() => { C.was = -1; document.querySelector('#ceremony [data-leave]').click(); }); await inIt('knighting');
    const lines = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say)); need(lines.some(l => /a little of each/.test(l)), 'not a word about the new saber'); need(JSON.stringify(lines) === JSON.stringify(await pair.guest.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say))), 'they are told two different things');
    await all('C.H().id !== "knighting"', 90, 'the end of it'); await read(lines); await until(pair.host, () => C.H().id === 'pages', 20, 'the book after it');
    return 'the host built one and was knighted with it, and the guest waited and saw it';
  },
  // she is on both screens; the guest finishes the one she leaves; and the gate is as open on the guest's as on the host's
  async steps(){
    await pair.chapter('siege'); await none(); await armed('vibro'); if (GUEST === 'jedi'){ await pair.guest.evaluate(() => GAME.keepsakes.noteSaberBuilt()); await until(pair.guest, 'GAME.G.arm === ""', 5, 'the guest who has built one having it'); need(await pair.host.evaluate(() => GAME.G.arm === 'vibro'), 'and the host is without'); } await all(`!!C.mate('${ILSA}')`, 40, 'Ilsa'); await until(pair.host, () => GAME.steps().st === 'first', 20, 'the first of it');
    await each(pair.host, '() => { const X = GAME.steps(); C.clear(e => e === X.big); }'); await until(pair.host, () => GAME.steps().st === 'yours', 90, 'her leaving one'); await until(pair.guest, () => C.heard.some(l => /The third one is yours/.test(l)), 10, 'the guest being told so');
    const nid = await pair.host.evaluate(() => GAME.steps().big.nid); await pair.guest.evaluate((n) => { C.nid = n; }, nid); await each(pair.guest, '() => { const e = C.foe(C.nid); if (e && !e.dead){ C.by(e, 1.6); if (!(C.t2 > performance.now())){ C.t2 = performance.now() + 400; C.hit(e, 30); } } }');
    await until(pair.host, () => GAME.steps().big.dead || GAME.steps().st !== 'yours', 12, 'the guest finishing it'); await each(pair.guest); await each(pair.host, '() => C.clear()');
    need((await pair.guest.evaluate(() => GAME.gateOpen())) < 0.05, 'the gate is open on the guest\'s screen already'); await until(pair.host, () => GAME.gateOpen() > 0.9, 60, 'the gate opening'); await until(pair.guest, () => GAME.gateOpen() > 0.9, 8, 'the gate opening on the guest\'s screen'); await all(`!C.mate('${ILSA}')`, 10, 'her having gone in at it');
    return 'the guest finished the one Ilsa left';
  },
  // the book is open on both, it is the host who turns it, and nobody is asked before it is read
  async pages(){
    await toTerrace(); await each(pair.host, '() => { const b = document.querySelector("#ceremony.open [data-leave]"); if (b) b.click(); else if (C.H().id === "knighting") C.hold(true); else if (C.H().id !== "pages") C.hold(false); }');
    await until(pair.host, () => C.H().id === 'pages', 60, 'the book'); await pair.host.evaluate(() => C.hold(false)); await each(pair.host, hands); await inIt('pages'); need(!(await pair.guest.evaluate(() => GAME.work().at)), 'the guest is asked to turn it too');
    const lines = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say)); await vote('saved', 'what becomes of the book'); await read(lines); await all('C.free()', 10, 'hands back'); return lines.length + ' lines, and then the question';
  },
  // the door is on the host, it is as far up on both, and he is behind it on both
  async ship(){
    await pair.chapter('mustafar', -1); await forget(); for (const [p, x] of [[pair.host, 4.5], [pair.guest, 5.6]]) await each(p, `() => { if (!C.H().id && !C.done()) C.put(${x}, 33); }`); await inIt('door');
    await each(pair.host, '() => { const b = C.beat(); C.hold(C.H().id === "door" && !!b.wait && !C.letgo); }'); await pair.host.evaluate(() => { C.letgo = false; }); await until(pair.host, () => C.beat().wait === 'let' && C.H().fill > 0.5, 60, 'it being held up'); const [a, b] = await both(() => C.H().fill); await pair.host.evaluate(() => { C.letgo = true; }); need(Math.abs(a - b) < 0.35, 'it is at ' + a.toFixed(2) + ' on one screen and ' + b.toFixed(2) + ' on the other');
    await all('C.H().id !== "door"', 40, 'the door shutting'); await read(['It only shuts from this side', 'I ran from him once']); await all('GAME.endings().st === 3 && GAME.shared.riding && GAME.player.group.position.y > 15', 10, 'both of you on the ship'); await all('!C.mate("MASTER VAEL")', 8, 'him on the other side of it'); await each(pair.host); await each(pair.guest); await all('GAME.missionState().won || !GAME.missionState().o || C.done()', 40, 'the end of it'); return 'the door was ' + Math.round(a * 100) + '% and ' + Math.round(b * 100) + '% up';
  },
  // both are asked over the same picture, and what they say is what the host's hands do
  async dock(){
    await pair.chapter('chase', -1); await forget(); await until(pair.host, () => { const f = C.M().s && C.M().s.foe; return !!f && f.state !== 'spawn'; }, 30, 'her'); await each(pair.host, '() => { const f = C.M().s && C.M().s.foe; if (f && !f.dead && f.hp > 1) C.hit(f, 99999, 0); }'); await inIt('dock'); await each(pair.host);
    await vote('spared', 'what becomes of her'); await all('C.H().way === "spared" || !C.H().id', 12, 'what they said'); await all('!C.H().id', 40, 'the end of it'); await read(['Go on. He taught me', 'Whatever you choose', 'You dropped your guard']);
    await all('C.free()', 10, 'hands back'); await all('GAME.G.story.ilsa === "spared"', 8, 'it being remembered'); await all(`!!C.mate('${ILSA}')`, 10, 'her walking back with them'); return 'both said spare her, and she walks with both';
  },
  // the guest is the one who hears her out, and says it; it is the host's hero who kneels
  async pell(){
    await pair.chapter('lothal', 3); await forget(); await until(pair.host, () => C.M().s.phase === 'take', 20, 'the last of them'); await each(pair.host, '() => { if (!C.H().id && !GAME.endings().taken) C.put(9, -14); C.clear(); }'); await each(pair.guest, '() => { if (!C.H().id && !GAME.endings().taken) C.put(0.4, -27.4); }');
    await until(pair.guest, 'GAME.work().at === "pell"', 25, 'the guest being able to call her'); await pair.guest.evaluate(() => C.f()); await inIt('pell'); need(await pair.guest.evaluate(() => GAME.missionState().markers.every(m => !m.visible)), 'the marker is stood in the middle of it, on the guest\'s screen');
    await all('!C.H().id', 40, 'the end of it'); await read(['Pell? Pell Andry', '...How do you know my name', 'Somebody wrote it down']); await all('C.free()', 10, 'hands back'); await all('GAME.endings().taken', 10, 'her being with them'); return 'the guest called her';
  },
  // the guest says his name, and he is gone through the gate on both
  async joss(){
    await pair.chapter('chains', 1, { ilsa: 'spared' }); await forget(); await all('!!GAME.roll().joss', 15, 'the boy'); await each(pair.host, '() => { const at = C.M().s && C.M().s.at; if (at) C.put(at[0], at[1]); C.clear(); }'); await until(pair.guest, () => !!(GAME.roll().joss && GAME.roll().joss.seen), 60, 'the guest having him pointed out');
    await each(pair.guest, '() => C.put(4.4, -13.4)'); await until(pair.guest, 'GAME.work().at === "joss"', 12, 'the guest being able to call him'); await pair.guest.evaluate(() => C.f()); await all('GAME.roll().st >= 2', 8, 'him getting up'); await all('GAME.roll().st === 3 && !GAME.roll().joss', 30, 'him getting out'); await read(['You are Joss Tarrin', 'I was not scared']); return 'the guest said it';
  },
  // she is there on both, and the guest's blow lands whole while his guard is gone
  async friend(){
    await toVexis('spared'); await each(pair.host, '() => { const p = GAME.finale.group.position; C.put(p.x + 1, p.z + 9); C.clear((e) => e === GAME.finale); }'); await each(pair.guest, '() => { const p = GAME.finale.group.position; C.put(p.x - 1, p.z + 8); }');
    for (const p of [2, 3]){ await pair.host.evaluate((p) => { const e = GAME.finale; e.hp = Math.min(e.hp, Math.ceil(e.maxHp * e.fin.def.phaseAt[p - 2])); }, p); await until(pair.host, `GAME.finale.fin.phase >= ${p} && !GAME.finale.fin.sig`, 40, 'his ' + p); }
    await until(pair.guest, `!!C.mate('${ILSA}')`, 60, 'Ilsa on the guest\'s screen'); await until(pair.host, () => { const s = GAME.finale.fin.sig; return !!(s && s.id === 'friend' && s.open); }, 20, 'her opening him up'); const hp = await pair.host.evaluate(() => GAME.finale.hp); await pair.guest.evaluate(() => C.hit(GAME.finale, 40)); await until(pair.host, `GAME.finale.hp < ${hp} - 30`, 5, 'the guest\'s blow landing whole while he is open');
    await all(`!C.mate('${ILSA}')`, 30, 'her being gone again'); return 'the guest hit him while he was open';
  },
  // the guest is the one who goes up to them, and both see all of it
  async dawn(){
    await toVexis('spared'); const A = await toMorning('vael'); await forget(); need(await pair.host.evaluate(() => !!GAME.dawn.state().hilt), 'her blade isn\'t in the host\'s hand');
    await each(pair.host, `() => { if (GAME.dawn.state().st === 2) C.put(${A[0]} - 6, ${A[1]} - 9); }`); await each(pair.guest, `() => { if (GAME.dawn.state().st === 2) C.put(${A[0]} + 0.4, ${A[1]} - 2.4); }`); await until(pair.guest, 'GAME.work().at === "dawn"', 10, 'the guest having something to do there'); await both(() => { C.leave = true; }); await pair.guest.evaluate(() => C.f());
    await each(pair.host, hands); await inIt('dawn'); const lines = await pair.host.evaluate(() => C.H().P.beats.filter(b => b.say).map(b => b.say)); await all(() => /YEAR LATER/.test((document.querySelector('#chapcard.open') || {}).textContent), 90, 'the last card'); await read(lines); await all('GAME.dawn.state().st === 4', 5, 'the morning behind it');
    await both(() => { C.leave = false; }); await all(() => GAME.G.mode === 'victory', 25, 'the win'); await pair.part(); return lines.length + ' lines on both screens, and the guest went up';
  },
  // …and the host goes in the middle of it (the page is shut): the rest of it is the guest's, to its last card
  async gone(){
    await toVexis('struck'); const A = await toMorning('ended'); await each(pair.host, `() => { if (GAME.dawn.state().st === 2){ C.put(${A[0]}, ${A[1]} - 2.4); C.f(); } }`); await until(pair.guest, () => !!C.beat().ask, 40, 'the guest seeing the host asked'); await both(() => { C.leave = true; });
    const old = pair.host; pair.host = pair.guest; await old.context().close(); await until(pair.guest, () => /YEAR LATER/.test((document.querySelector('#chapcard.open') || {}).textContent), 90, 'the guest getting to the last card alone'); return 'the guest finished it alone';
  },
};
let failed = 0, ran = 0;
for (const k of Object.keys(PLAYS)) if (!ONLY || ONLY.includes(k)){
  const t0 = Date.now(), e0 = errors.length; let say = '', ok = true; ran++;
  try { say = await PLAYS[k](); } catch(e){ ok = false; say = e.message; }
  if (errors.length > e0){ ok = false; say += '\n     ' + [...new Set(errors.slice(e0))].slice(0, 2).join('\n     ').slice(0, 900); }
  if (!ok){ failed++; await pair.part(); } console.log((ok ? 'ok   ' : 'FAIL ') + k.padEnd(7) + say + '  [' + ((Date.now() - t0) / 1000).toFixed(1) + ' s]');
}
await pair.close();
console.log(failed || !ran ? '\nCO-OP ILSA SMOKE FAILED: ' + failed + ' of ' + ran : '\nher story plays through for two');
process.exit(failed || !ran ? 1 : 0);

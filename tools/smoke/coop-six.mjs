// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CROSSED OUT AS TWO: chapters 12 to 16, the five for whoever walked away, the endings, and the Knight's crossing, played by a host and a guest on
// the BUILT game with the drawing off (tools/coop-pair.mjs). In every one the guest has to see what the host sees: the same people in the same
// places, the same scene, the same answer, with hands that count and a story of their own that none of it touches.
//   stays, ships, nights, road, chair   chapters 12 to 16 · lamps   its two endings · switch, spear, chains, throne   walked away · ends   its two
//   knight   the whole party asked on the dock, and the Knight's first chapter after it · kends   the Knight's two endings · join   a saved run gone on with, and joined
// Every one is a real scene sat through by two browsers, three minutes or so each: by itself it runs USUAL, below. ONLY=ships,road runs those, each
// with a pair of its own, and ONLY=all every one (about 40 minutes: run it after a change to how these chapters reach a guest).
//   npm run build && npm run smoke:coop-six
import { coopPair, need } from '../coop-pair.mjs';

const USUAL = 'join,stays,chair', ONLY = (process.env.ONLY || USUAL).split(',').filter(n => n && n !== 'all'), BACK = { daybook: 'took', bex: 'carried', clerk: 'dragged', tove: 'back', wall: 'back' }, AWAY = { daybook: 'took', bex: 'carried', clerk: 'dragged', tove: 'back', wall: 'away', blade: 'red', vexis: 'vael' };
const install = () => {
  let down = false; const q = (s) => document.querySelector(s);
  const B = window.B = { heard: [], scenes: [], q,
    f(on){ if (on === down) return; down = on; document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { key: 'f', code: 'KeyF', bubbles: true })); },
    // F held, and let go of for a moment now and then (a hold that was missed is begun again)
    hold(ok = true){ B.f(!!(ok && GAME.work().at) && performance.now() % 2600 < 2500); }, tap(ok = true){ B.f(!!ok && performance.now() % 400 < 200); },
    scene: () => GAME.hand.state().id || '', pos: (v) => [+v.x.toFixed(1), +v.z.toFixed(1)],
    // who is there, and where
    folk(N){ const at = (g) => B.pos(g.position); return { kids: Object.fromEntries((N.kids || []).filter(k => k.K && k.m.visible).map(k => [k.K.id, at(k.m)])), who: Object.fromEntries(Object.entries(N.who || {}).filter(([, F]) => F && F.g.visible).map(([k, F]) => [k, at(F.g)])) }; } };
  setInterval(() => { const e = q('#comms.on .cm-say, #storysub.on .cm-say'); if (e && B.heard.at(-1) !== e.textContent) B.heard.push(e.textContent); const s = B.scene(); if (s && B.scenes.at(-1) !== s) B.scenes.push(s); if (!s) B.posed = null; }, 30);
};
const errors = [], port = 9100 + Math.floor(Math.random() * 300);
let pair, host, guest, story = BACK, knight = false;
const wait = (ms) => new Promise(r => setTimeout(r, ms)), at = (p, fn, a) => p.evaluate(fn, a), state = (p, k) => at(p, (k) => B.folk(GAME[k].state()), k);
// each screen plays by itself (a function's source, every 15 ms) until `ok` holds on the host's
async function play(h, g, ok, secs, what){ if (process.env.SAY) console.log('     ' + new Date().toISOString().slice(14, 19) + ' ' + what); await pair.each(host, h); await pair.each(guest, g); const v = await pair.until(host, ok, secs, what); for (const p of [host, guest]){ await pair.each(p, null); await at(p, () => B.f(false)); } return v; }
// a scene, seen through on both, with nobody left behind in it
async function scene(id, secs = 260, during){
  await pair.until(host, `B.scene() === '${id}'`, 60, id + ' beginning'); await pair.until(guest, `B.scenes.includes('${id}')`, 20, id + ' on the guest\'s screen'); if (during) await during();
  const F = '() => B.hold()'; await play(F, null, `B.scene() !== '${id}'`, secs, id + ' ending'); await pair.until(guest, `B.scene() !== '${id}'`, 20, id + ' ending for the guest');
  const t = await at(guest, () => !!(GAME.player.touch && GAME.player.touch.at) || !!GAME.player.sit); need(!t, 'the guest is still posed after ' + id);
}
// the same people stand in the same places on both
async function same(k, what, far = 0.9){
  let bad = ''; for (let n = 0; n < 12; n++){ await wait(350); const [a, b] = await Promise.all([state(host, k), state(guest, k)]); bad = '';
    for (const g of ['kids', 'who']){ for (const id of new Set([...Object.keys(a[g]), ...Object.keys(b[g])])){ const x = a[g][id], y = b[g][id]; if (!x || !y) bad += ` ${id} ${x ? 'only on the host\'s' : 'only on the guest\'s'}`; else if (Math.hypot(x[0] - y[0], x[1] - y[1]) > far) bad += ` ${id} ${x} and ${y}`; } } if (!bad) return Object.keys(a.kids).length + Object.keys(a.who).length; }
  throw new Error(what + ':' + bad);
}
async function begin(id, i, said = {}){
  await pair.chapter(id, i, { ...story, ...said }, {}, !knight); host = pair.host; guest = pair.guest; for (const p of [host, guest]) await at(p, () => { B.f(false); B.heard.length = B.scenes.length = 0; });
}
const obj = (i, secs = 60) => Promise.all([host, guest].map((p, n) => pair.until(p, `GAME.missionState().i >= ${i} && !!GAME.missionState().o`, secs, 'objective ' + i + (n ? ' for the guest' : ''))));
const N = (k, f) => `GAME.${k}.state().${f}`;
// a part that is walked up to (game/crossed.js), and its scene
const go = (kind) => play(`() => { const a = GAME.crossed.parts.get('${kind}').D.at; C.put(a.x, a.z); if (performance.now() % 2000 < 20) C.clear(); }`, null, `B.scene() === '${kind}'`, 90, kind + ' beginning'), up = async (kind) => { await go(kind); await scene(kind, 300); };
// a question in a scene: both are asked, and both are told
async function vote(id, key){
  for (const [p, w] of [[host, 'host'], [guest, 'guest']]) await pair.until(p, `!!document.querySelector('#chapcard.open .cc-opt[data-go="${key}"]')`, 260, 'the ' + w + ' being asked ' + id);
  const say = await at(guest, () => document.querySelector('#chapcard.open').textContent); for (const p of [host, guest]) await at(p, (k) => document.querySelector(`#chapcard.open .cc-opt[data-go="${k}"]`).click(), key);
  for (const p of [host, guest]) await pair.until(p, `(() => { const b = document.querySelector('#chapcard.open .cc-vote .go'); if (b) b.click(); return GAME.G.story.${id} === '${key}' && !document.querySelector('#chapcard.open'); })()`, 30, id + ' being answered'); await wait(900); need(!(await at(guest, (k) => !!document.querySelector(`#chapcard.open .cc-opt[data-go="${k}"]`), key)), 'the guest is asked ' + id + ' twice'); return say;
}
// a duel: the boss is taken down to nothing, whatever it is in the middle of
const beat = (i, ok, secs = 90) => play('() => { const e = C.live().find(e => e.state !== "spawn"); if (e){ e.ward = null; C.by(e, 2); e.hp = Math.min(e.hp, 1); } }', '() => { const e = C.live()[0]; if (e) C.by(e, 3); }', ok, secs, 'the duel of ' + i);

const PLAYS = {
  // the way a party really gets there: a save of it gone on with from the menu. At chapter 11 it stays shut, at 12 it opens, and the guest joins with their own hero
  async join(){
    const solo = await pair.open('solo'), save = await solo.evaluate(async (story) => {
      const nap = (ms) => new Promise(r => setTimeout(r, ms)), read = () => JSON.parse(localStorage.getItem('sw_save_auto') || 'null'); GAME.six.start(); GAME.G.mode = 'play';
      for (let i = 0; i < 400 && !(read() && read().run && read().run.tale === 'six'); i++){ const b = document.querySelector('#chapcard.open [data-go]'); if (b) b.click(); await nap(100); }
      const d = read(); if (!d) return null; GAME.G.story = { ...story };
      return ['thirtieth-night', 'whoever-stays'].map(id => { const e = JSON.parse(JSON.stringify(d)), n = GAME.chapters().findIndex(c => c.id === id), runs = [e.run, ...Object.values(e.kept || {}).filter(k => k.run && k.run.tale === 'six').map(k => k.run)];
        for (const r of runs){ Object.assign(r, { chapter: n, chapterId: id, story: { ...story }, actTwo: 'lothal', closed: false }); delete r.checkpoint; } return [n, JSON.stringify(e)]; });
    }, BACK); await solo.context().close(); need(save && save[0][0] > 0 && save[1][0] === save[0][0] + 1, 'no save to go on with: ' + JSON.stringify(save && save.map(s => s[0])));
    const shut = await pair.open('shut', save[0][1]); need(await shut.evaluate(() => { document.getElementById('hero-six').click(); return GAME.six.saved().chapterId === 'thirtieth-night' && !GAME.six.hostable(); }), 'chapter 11 is open to a party'); await shut.context().close();
    await pair.meet(save[1][1]); ({ host, guest } = pair);
    for (const [p, w] of [[host, 'host'], [guest, 'guest']]) await pair.until(p, `GAME.missionState().def && GAME.missionState().def.id === 'whoever-stays' && !!GAME.missionState().o`, 60, 'chapter 12 for the ' + w);
    const who = await Promise.all([host, guest].map(p => at(p, () => ({ hero: GAME.G.hero, six: GAME.G.storyHero, led: GAME.G.storyLed, wall: GAME.G.story.wall, guest: GAME.G.coopGuest })))); need(who[0].six === 'six' && !who[0].guest && who[1].guest && who[1].led && who[1].hero === (process.env.GUEST || 'mando') && who[1].wall === 'back', 'who they are: ' + JSON.stringify(who)); await same('stays', 'the nine in the ring');
    need(!/"tale":"six"/.test(await at(guest, () => localStorage.getItem('sw_save_auto') || '')), 'the guest\'s own save holds the host\'s story');
  },
  async stays(){
    await begin('whoever-stays', 0); await same('stays', 'the nine in the ring'); const C0 = await at(host, () => GAME.stays.P.ring);
    await play(`() => C.put(${C0[0]} + 1.2, ${C0[1]} + 4)`, null, `B.scene() === 'staymeet'`, 60, 'One coming out'); await scene('staymeet');
    // the stone is the guest's: held while One's back is turned
    await pair.until(host, `${N('stays', 'st')} === 'stone'`, 30, 'the stone'); await same('stays', 'after the first scene');
    await play(`() => C.put(${C0[0]} - 9, ${C0[1]} + 9)`, `() => { const n = GAME.stays.state(); C.put(${C0[0]} + 1.5, ${C0[1]} + 3); B.up = Math.max(B.up || 0, n.h); B.f(n.one.mode === 'walk' && n.h < 0.95); }`, `${N('stays', 'st')} !== 'stone'`, 90, 'the guest holding the stone up'); need(await at(guest, () => B.up) > 0.5, 'the stone never rises for the guest');
    await play(null, `() => { const y = GAME.stays.state().yaw; C.put(${C0[0]} + Math.sin(y) * 5, ${C0[1]} + Math.cos(y) * 5); }`, `${N('stays', 'st')} === 'nod'`, 90, 'the guest getting round to Sefa');
    await play(null, `() => { C.put(${C0[0]} + 1.5, ${C0[1]} + 3); const S = GAME.stays.state().swing; B.saw = Math.max(B.saw || 0, S ? S.n : 0); B.tap(S && S.n === 3 && !S.end); }`, `B.scene() === 'staylist'`, 120, 'the guest\'s nod'); need(await at(guest, () => B.saw) === 3, 'the guest never sees the third swing'); await scene('staylist');
    await obj(1); await same('stays', 'the four', 1.2); await beat('One', `B.scene() === 'staytold'`); await scene('staytold');
    await obj(2); await same('stays', 'the long room'); const night = '() => { const n = GAME.stays.state(), at = n.st === "chalk" ? [-2.6, 29.2] : [0, 29.8]; C.put(...at); if (n.st === "lamp") B.hold(); else B.tap(GAME.work().at); }';
    await play(null, night, `B.scene() === 'staynight'`, 120, 'the guest lighting the lamp'); need(await at(guest, () => GAME.stays.state().lit), 'it is dark on the guest\'s screen'); await scene('staynight');
    await pair.until(host, () => GAME.G.chapter === GAME.chapters().findIndex(c => c.id === 'black-ships'), 120, 'chapter 13'); await pair.until(guest, () => GAME.missionState().def && GAME.missionState().def.id === 'black-ships', 60, 'chapter 13 for the guest');
  },
  async ships(){
    await begin('black-ships', 0); await same('ships', 'the nine at the gate'); await play('() => C.put(0, -34)', null, `B.scene() === 'shipsmeet'`, 60, 'the road'); await scene('shipsmeet');
    await play('() => C.put(0, -42)', '() => { C.put(0, -34); B.hold(); }', `${N('ships', 'st')} === 'lamp'`, 90, 'the guest sinking the stones'); await wait(500); need(await at(guest, () => GAME.shared.ash.stones.every(s => !s.up)), 'the stones are still up for the guest');
    await play('() => C.put(-3.6, -47, 1.2)', null, 'GAME.missionState().i === 1', 90, 'Sefa and the lamp'); await obj(1);
    await play('() => { C.put(4, -40); if (performance.now() % 4000 < 30) C.clear(); }', '() => { const g = GAME.ships.D.HOLD.gate; B.gate = Math.min(B.gate ?? 1, GAME.ships.state().gate); C.put(g[0], g[1] + 0.6, 1.2); B.tap(GAME.work().at); }', 'GAME.missionState().i === 2', 300, 'the gate being held'); need(await at(guest, () => B.gate) < 1, 'nobody cuts at the gate on the guest\'s screen');
    await obj(2); await pair.until(guest, () => !!GAME.ships.state().ship, 20, 'the guest\'s ship');
    // the guest pulls it down while the host stands off; then its light finds the guest, and hurts nobody else
    await play('() => C.put(12, -40)', '() => { const n = GAME.ships.state(), s = GAME.ships.D.FALL.spot, m = n.spot.mode; B.modes = { ...B.modes, [m]: 1 }; const run = n.stage < 3 && m === "fire"; C.put(s[0] + (run ? 9 : 0), s[1]); B.f(!run && !!GAME.work().at); }', `${N('ships', 'down')} > 0`, 260, 'the guest pulling it down');
    const m = await at(guest, () => B.modes); need(m.see && m.fire, 'its light never looks at the guest: ' + JSON.stringify(m)); await pair.until(guest, () => GAME.ships.state().crash > 0, 20, 'it coming down for the guest'); await same('ships', 'all nine in the yard'); await scene('shipsafter', 420);
  },
  async nights(){
    await begin('twenty-seven-nights', 0); await play(null, '() => { const L = GAME.shared.nights.at.lamp; C.put(L[0], L[1] - 1.4); B.hold(); }', `${N('nights', 'st')} === 'chalk'`, 60, 'the guest lighting the lamp');
    await play(null, '() => { const c = GAME.nights.D.CHALK.at; C.put(c[0], c[1]); B.hold(); }', `B.scene() === 'nightsask'`, 120, 'the guest drawing the marks'); need(Math.round(await at(guest, () => GAME.nights.state().n)) >= 26, 'the marks aren\'t on the guest\'s wall'); await scene('nightsask');
    await obj(1); await beat('Vexis', `B.scene() === 'nightsend'`, 120); await scene('nightsend');
  },
  async road(){
    await begin('middle-road', 0); await same('road', 'the nine behind the wreck', 1.2);
    // one of them on each side: nobody has to hold up a plate for it
    const go = 'if (s.st === "wait" && s.spot){ C.put(s.spot[0] + 0.5, s.spot[1]); B.tap(); }', side = (x) => `C.put(${x}, s.lead - 1.2)`;
    await play(`() => { const s = GAME.road.state(); ${go} else if (s.st === 'walk'){ ${side(1.9)}; B.f(false); } else { B.f(false); if (s.st === 'fight') C.clear(); } }`, `() => { const s = GAME.road.state(); ${side(-1.9)}; B.shot = B.shot || s.lines && s.lines.some(l => l.k > 0.5); if (s.shots) B.bolts = 1; }`, 'GAME.missionState().i === 1', 420, 'the two of them getting them across');
    need(!(await at(host, () => GAME.road.state().falls)), 'and they ran back'); const b = await at(guest, () => [B.shot, B.bolts]); need(b[0] && b[1], 'nobody shoots on the guest\'s screen: ' + b); await obj(1); await same('road', 'at the last wreck', 1.2);
    await play('() => C.put(0, (GAME.road.state().spot || [0, 0])[1] - 4)', '() => { const s = GAME.road.state(); C.put(0, s.lead + 1.2); B.hold(); }', `${N('road', 'st')} === 'lamp'`, 60, 'the guest putting a blade out');
    await play('() => C.put(0, (GAME.road.state().z || 0) + 0.4)', '() => { const s = GAME.road.state(); C.put(1.5, (s.z || 0) - 1); B.lamp = B.lamp || s.lamp && s.lamp.g.visible && Math.hypot(s.lamp.g.position.x - GAME.partnerInfo().at?.x || 0) < 9; B.up = s.up; }', `B.scene() === 'roadkast'`, 90, 'the lamp being carried across'); const l = await at(guest, () => [B.lamp, B.up]); need(l[0] && l[1] > 0.9, 'no lamp for the guest, or they never stand up: ' + l); await scene('roadkast');
    await obj(2); await play('() => { if (B.heard.some(h => /could have given/.test(h))) C.put(GAME.road.D.END.at.x, GAME.road.D.END.at.z); }', null, `B.scene() === 'roadend'`, 60, 'the ship'); await same('road', 'on the field', 2.5); await scene('roadend');
  },
  async chair(){
    await begin('empty-chair', 0); await play('() => { const m = GAME.chair.state().markAt; if (m) C.put(...m); B.tap(GAME.work().at); }', null, 'GAME.missionState().i === 1', 90, 'the hall'); await obj(1);
    // the host wakes whoever is walking, the guest whoever it has
    await play('() => { const N = GAME.chair.state(), q = N.folk.find(q => q.mode === "asleep"); if (q && N.wave > 1) C.put(q.m.position.x + 0.8, q.m.position.z); else C.put(18, 18); B.tap(GAME.work().at); }', '() => { const N = GAME.chair.state(), q = N.folk.find(q => q.mode === "held"); B.rings = Math.max(B.rings || 0, N.R.n); B.folk0 = Math.max(B.folk0 || 0, N.folk.length); if (q) C.put(q.m.position.x + 0.8, q.m.position.z); B.hold(!!q && B.rings > 0); }', `B.scene() === 'chairmeet'`, 300, 'everybody being woken');
    const r = await at(guest, () => [B.folk0, B.rings]); need(r[0] >= 8 && r[1] > 0, 'nobody on the guest\'s floor, or no ring ever reaches them: ' + r); await scene('chairmeet');
    await obj(2); await pair.until(host, () => C.live().some(e => e.state === 'chase'), 40, 'One'); await play('() => { const e = C.live()[0]; if (e && !C.S().p) e.hp = Math.min(e.hp, e.maxHp * 0.7); C.put(14, 2); }', '() => C.put(-14, 2)', () => C.S().p === 2, 90, 'One sitting down'); await pair.until(guest, () => !!GAME.chair.state().who.sat && C.S().R.fired > 0, 15, 'One in the chair for the guest');
    await play(null, '() => C.put(0, GAME.missionState().def.objectives[2].twist.foot - 3, 1.2)', () => C.S().p === 0, 30, 'the guest pulling One off it'); await beat('One', `B.scene() === 'chairask'`);
    await vote('chair', 'broke'); await scene('chairask', 300); need(await at(guest, () => GAME.chair.state().apart === 1 && !!GAME.chair.state().mask), 'the chair is whole for the guest');
    need(await at(guest, () => GAME.G.story.chair) === 'broke', 'the guest was told something else');
  },
  async lamps(){
    for (const [id, chair] of [['lamp-road', 'broke'], ['lamp-citadel', 'sat']]){
      await begin(id, 0, { chair }); need(await at(guest, () => GAME.last.state().kids.length) === 9, 'not nine for the guest');
      await play('() => { const q = GAME.last.state(), j = q.D && q.D.jobs[q.k]; if (j && q.k) C.put(...j.at); if (q.k) B.hold(); }', '() => { const q = GAME.last.state(), j = q.D && q.D.jobs[0]; if (j) C.put(...j.at); B.hold(!q.want || q.want < 1); }', `B.scene() === 'lastlamp'`, 90, id + '\'s lamp'); need(await at(guest, () => GAME.last.state().lit) > 0.5, 'dark for the guest'); await scene('lastlamp', 300); await last(/CROSSED OUT.*BACK TO THE ACADEMY/);
    }
  },
  async switch(){
    story = AWAY; await begin('open-door-six', 0); await play('() => { const R = GAME.doorSix.D.ROAD, h = B.heard.length > 1; C.put(R.to[0], h ? R.to[1] : (R.start[1] + R.to[1]) / 2 + 1); }', null, `B.scene() === 'doorkast'`, 90, 'the dyke'); need(await at(guest, () => GAME.doorSix.state().men.filter(Boolean).length) > 3, 'nobody on the guest\'s dyke'); await scene('doorkast');
    await begin('open-door-six', -1); await play('() => { const f = GAME.doorSix.D.FIRE.at; C.put(f.x, f.z - 1.8); }', null, `B.scene() === 'doorfire'`, 60, 'the fire'); await scene('doorfire');
    await begin('jedha-six', 0); await pair.until(guest, () => !!GAME.jedhaSix.state().her, 20, 'Ilsa for the guest'); await play('() => { const M = GAME.missionState(); const s = GAME.jedhaSix.state(); if (s.mark) C.put(s.mark.position.x, s.mark.position.z); }', null, `B.scene() === 'jedhaagain'`, 60, 'the steps'); await scene('jedhaagain');
    await begin('jedha-six', -1); await play('() => { const s = GAME.jedhaSix.state(); if (s.mark) C.put(s.mark.position.x, s.mark.position.z); }', null, `B.scene() === 'jedhawindow'`, 60, 'the window'); await scene('jedhawindow');
  },
  async spear(){
    story = AWAY; await begin('spearhead-six', 0, { blade: undefined }); const hue = (p) => at(p, () => GAME.player.blade ? GAME.player.blade.glow.material.color.getHexString() : ''), was = await hue(guest), mine = await hue(host); await up('spearlist');
    await begin('spearhead-six', -1, { blade: undefined }); await pair.until(host, () => GAME.missionState().o.kind === 'spearblade', 20, 'the last of it'); await go('spearblade'); await vote('blade', 'white'); await scene('spearblade', 200); await wait(800);
    need(await hue(host) !== mine, 'the host\'s blade is still red'); need(await hue(guest) === was, 'and the guest\'s own has changed: ' + was + ' to ' + await hue(guest));
  },
  async chains(){
    story = AWAY; await begin('chains-six', 1); await up('chainsfreed'); await begin('chains-six', 4); await up('chainscounted');
  },
  async throne(){
    story = AWAY; await begin('throne-six', 1, { vexis: undefined }); await up('thronefoot'); await obj(2); await pair.until(host, () => !!GAME.shared.finale && GAME.shared.finale.state !== 'spawn', 60, 'him');
    await play('() => { const e = GAME.shared.finale; if (e && !e.beaten){ C.by(e, 2.4); if (performance.now() % 500 < 20) C.hit(e, 99999); } }', null, () => !!document.querySelector('#chapcard.open .cc-opt[data-go="vael"]'), 200, 'him on his knees'); await vote('vexis', 'vael');
    await onward('thirty-nights', 'the last night');
  },
  async ends(){
    story = AWAY; await begin('thirty-nights', 0); need(await at(guest, () => !!GAME.crossedEnds().him), 'he isn\'t there for the guest'); await play('() => { const n = GAME.crossedEnds(), j = n.k ? [1.35, -22.1] : [3, -25.5]; C.put(...j); B.hold(n.k); }', '() => { const n = GAME.crossedEnds(); C.put(1.15, -24.2); B.hold(n.k === 0); }', `B.scene() === 'cellnight'`, 90, 'the cell'); need(await at(guest, () => GAME.crossedEnds().lit) > 0.5, 'dark for the guest'); await scene('cellnight'); await last(/CROSSED OUT.*BACK TO THE ACADEMY/);
    await begin('other-side', 0, { vexis: 'ended' }); await up('wallname'); await last(/CROSSED OUT.*BACK TO THE ACADEMY/);
  },
  async kends(){
    knight = true; for (const [id, kind, chair] of [['knight-hall', 'knighthall', 'sat'], ['knight-steps', 'knightsteps', 'broke']]){ story = { cross: 'went', chair }; await begin(id, 0); await up(kind); await page(/EPILOGUE/, 'the epilogue'); await pair.part(); }
  },
  async knight(){
    knight = true; story = { ledger: 'saved' }; await begin('chase', -1); await pair.until(host, () => C.live().some(e => e.state !== 'spawn'), 60, 'Ilsa');
    await play('() => { const f = C.M().s && C.M().s.foe; if (f && !f.dead && f.hp > 1) C.hit(f, 99999, 0); }', null, () => !!GAME.shared.sceneAsk || !!document.querySelector('#chapcard.open .cc-opt'), 120, 'the dock'); await vote('ilsa', 'spared');
    const say = await vote('cross', 'went'); need(/whoever is standing next to you/.test(say) && /You all go/.test(say), 'the offer isn\'t put to a party: ' + say.slice(0, 400)); await pair.until(host, () => B.scene() !== 'dockcross', 120, 'the offer ending');
    need(await at(guest, () => B.heard.some(h => /Bring whoever/.test(h))), 'the guest never hears who may come');
    await onward('knight-stays', 'the Knight\'s road');
    need(await at(host, () => GAME.G.story.side) === 'dark', 'the Knight hasn\'t changed sides'); need(!(await at(guest, () => GAME.G.unlocked.dread && !GAME.G.unlocked.barrier)), 'and the guest has'); await same('stays', 'the nine, and Six'); need(await at(guest, () => !!GAME.stays.state().who.six), 'Six isn\'t there for the guest');
  },
};
// the last page of it, on both
const tidy = `(() => { for (const s of ['#abilitycard.open [data-pick="0"]', '#abilitycard.open [data-next]', '#meditate.open [data-fork]', '#meditate.open [data-next]', '#meditate.open .go', '#armorypick.open [data-go]', '#armory.open [data-go]']){ const b = document.querySelector(s); if (b) return b.click(); } if (document.getElementById('skilltree').style.display === 'flex') document.getElementById('continueBtn').click(); })()`;
async function page(re, what){ await pair.each(host, '() => { const c = GAME.calmTarget(); if (c) C.put(c.x, c.z); }'); for (const p of [host, guest]) await at(p, () => { C.leave = true; }); const t0 = Date.now(), up = [false, false]; while (!up[0] || !up[1]){ for (const [i, p] of [host, guest].entries()) up[i] = await p.evaluate(`(${tidy}, ${re}.test((document.querySelector('#chapcard.open') || {}).textContent || ''))`);   // (both, turn by turn: the host waits for whatever the guest has up)
  if (Date.now() - t0 > 90000) throw new Error('never came: ' + what + ' for the ' + (up[0] ? 'guest' : 'host')); await new Promise(r => setTimeout(r, 250)); } }
// on to the next chapter, with the upgrade page and whatever else comes up put away on both screens
async function onward(id, what){ for (const t0 = Date.now(); !(await Promise.all([host, guest].map(p => p.evaluate(`(${tidy}, !!GAME.missionState().o && GAME.missionState().def.id === '${id}')`)))).every(Boolean);){ if (Date.now() - t0 > 100000) throw new Error(what + ' never begins'); for (const p of [host, guest]) await pair.until(p, 'true', 1, ''); await wait(200); } }
async function last(re){ await page(re, 'the last page'); const t = await Promise.all([host, guest].map(p => at(p, () => document.querySelector('#chapcard.open').textContent))); need(t[0] === t[1] && !/AGAIN/.test(t[1]), 'not the same page: ' + t.join(' / ')); await at(guest, () => document.querySelector('#chapcard.open [data-go="1"]').click()); await pair.until(guest, () => GAME.G.mode === 'menu', 20, 'the way out of it'); await pair.part(); }

const jobs = Object.keys(PLAYS).filter(n => !ONLY.length || ONLY.includes(n)); let failed = 0;
pair = await coopPair({ port, errors, install, campaign: 'jedi', hero: process.env.GUEST || 'mando', speed: +(process.env.SPEED || 3) });
for (const n of jobs){
  const t = Date.now(); errors.length = 0; story = BACK; knight = false; let bad = '';
  try { await PLAYS[n](); } catch (e){ bad = String(e.stack || e).split('\n').slice(0, 3).join(' | '); } if (errors.length) bad += ' · page errors: ' + errors.slice(0, 3).join(' | ').slice(0, 900);
  if (bad && pair.host) for (const p of [pair.host, pair.guest]) if (p) console.log('     ' + await p.evaluate(() => JSON.stringify({ phase: GAME.shared.levelPhase, t: GAME.shared.phaseT, ask: GAME.shared.askFirst, pages: [...document.querySelectorAll('.open')].map(e => e.id || e.className).join(), skill: GAME.G.skillSelect, card: (document.querySelector('#chapcard.open') || {}).textContent?.slice(0, 300), calm: GAME.calmTarget(), scene: B.scene(), story: GAME.G.story, hero: GAME.G.storyHero, led: GAME.G.storyLed })).catch(e => e.message));
  console.log((bad ? 'FAIL ' : 'ok   ') + n + ' (' + Math.round((Date.now() - t) / 1000) + ' s) ' + bad); if (bad){ failed++; } await pair.part();
}
await pair.close(); if (failed){ console.error(failed + ' failed'); process.exit(1); } console.log('CROSSED OUT AS TWO: all good'); process.exit(0);

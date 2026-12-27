// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE JEDI'S CALLS TO THE CLONES (src/allies/battalion.js, src/data/battalion.js), on the BUILT game stepped by hand: tapped, everybody gets
// up and goes in with you; held, everybody digs in; and neither one wins the fight.   ONLY=charge,keys runs just those
//   npm run build && npm run smoke:battalion
import { launchSimBrowser } from '../sim-browser.mjs';
import { steppedPage } from '../stepped-page.mjs';

const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null, browser = await launchSimBrowser(), errors = [];
let failed = false;
const setup = () => {
  const { G, squad, enemies } = GAME, W = () => GAME.front.state(), V = (x, y, z) => T.P().clone().set(x, y, z), ev = (type) => document.dispatchEvent(new KeyboardEvent(type, { key: 'h', code: 'KeyH', bubbles: true }));
  window.K = { W, V, B: GAME.battalion, D: GAME.battalion.D,
    tap(){ ev('keydown'); T.step(2); ev('keyup'); T.step(1); }, hold(){ ev('keydown'); T.step(30); ev('keyup'); T.step(1); },
    ready(){ GAME.battalion.resetBattalion(); T.step(2); },
    room(n = 4){ GAME.startSandbox(); G.mode = 'play'; T.step(30); T.clear(); G.spawnQueue.length = 0; squad.clearSquad(); squad.spawnSquad(n); T.put(0, 6); G.yaw = Math.PI; G.pitch = 0; T.step(60); },
    foe(kind, x, z){ GAME.spawnEnemy(kind, V(x, 0, z), {}); const e = enemies.at(-1); e.hp = e.maxHp = 9e4; return e; },
    front(id = 'strike'){ T.need(T.start(id, 0), 'the front never began'); squad.clearSquad(); GAME.front.FRONT.push.first = 1e6; W().pushT = 1e6; T.put(0, 60); T.step(30); },
    ours: (i) => W().men.filter(m => m.side === 0 && m.sec === i && !m.colours && !m.leave && m.st !== 'fall'), out: (i) => { const w = W(), s = w.sec[i]; return Math.max(...K.ours(i).map(m => (m.z - w.D.ours[s.at]) * w.D.ahead)); } };
};
const PARTS = {
  keys: () => {
    K.room(4); const f = K.foe('grunt', 0, -8); T.step(5);
    K.tap(); T.need(K.B.batNow() === 'with', 'a tap is not WITH ME: ' + K.B.batNow()); T.need(/WITH YOU/.test(document.getElementById('squadhud').textContent), 'the panel says nothing');
    K.ready(); K.hold(); T.need(K.B.batNow() === 'hold', 'held is not HOLD THE LINE: ' + K.B.batNow()); T.need(GAME.squad.allies.every(a => a.ord.kind === 'cover'), 'not everybody digs in');
    K.tap(); T.need(K.B.batNow() === 'with' && GAME.squad.allies.every(a => a.ord.kind === 'follow'), 'the charge does not take over from it');
    T.need(T.until(() => !K.B.batNow(), 800), 'it never ends'); T.step(3); T.need(GAME.squad.allies.every(a => !a.bat && a.ord.kind === 'follow'), 'somebody never came back');
    K.tap(); T.need(!K.B.batNow(), 'again at once'); T.need(T.until(() => !K.B.batWait('with'), 1400), 'never ready again'); K.tap(); T.need(K.B.batNow() === 'with', 'not ready when it says so');
    // one man is never the Jedi's to order, and with nobody there it is nothing at all
    T.need(GAME.squad.giveOrder('hold', 0) === false, 'a Jedi ordered one man'); K.ready(); GAME.squad.clearSquad(); K.tap(); T.need(!K.B.batNow(), 'called nobody'); T.need(!document.querySelector('#squadhud .sq-bat') || document.getElementById('squadhud').style.display === 'none', 'offered with nobody there');
  },
  squad: () => {
    K.room(4); const f = K.foe('grunt', 0, -14); f.rooted = true; T.step(20, () => { f.group.position.set(0, 0, -14); });
    K.tap(); T.step(100, () => { f.group.position.set(0, 0, -14); T.walk(0, -4, 6); }); const near = () => GAME.squad.allies.filter(a => T.dist(a.group.position) < 9 && a.group.position.z < T.P().z + 0.5).length;
    T.need(T.until(() => near() === 4, 200, () => { f.group.position.set(0, 0, -14); T.walk(0, -4, 6); }), 'they are not beside you: ' + near()); T.need(GAME.squad.allies.some(a => a.target === f), 'nobody has him');
    // hurt less, dug in
    K.ready(); const a = GAME.squad.allies[0]; a.role = { ...a.role, deflect: 0 }; const cost = () => { a.hp = a.maxHp; a.inCover = false; GAME.squad.hurtAlly(a, 20, T.P()); return a.maxHp - a.hp; }; const plain = cost(); K.hold(); T.need(cost() < plain * 0.7, 'dug in, he is hurt as much');
  },
  officer: () => {
    K.room(2); K.foe('grunt', 0, -14); K.tap(); const w = K.B.batWait('with'); const o = K.foe('officer', 3, -6); T.step(60); T.hit(o, 1e6); T.step(3);
    T.need(K.B.batWait('with') < w - 1 - K.D.with.back + 0.5, 'an officer down is worth nothing: ' + w + ' ' + K.B.batWait('with')); T.need(K.B.batWait('with') >= 0, 'less than ready');
  },
  charge: () => {
    K.front(); const w = K.W(), s = w.sec[1]; s.loss = [1e6, 1e6]; const n = () => w.men.filter(m => m.side === 1 && m.sec === 1 && m.line === s.k && m.st !== 'fall').length;
    T.need(K.out(1) < 5, 'out already'); T.put(s.xc, w.D.ours[0]); K.tap(); T.need(K.B.batNow() === 'with', 'the line has no ears');
    T.need(T.until(() => K.out(1) > 5 && K.out(0) > 5 && K.out(2) > 5, 300), 'not everybody gets up: ' + [0, 1, 2].map(i => K.out(i).toFixed(1)));
    const z = w.D.ours[0] + w.D.ahead * 14; T.put(s.xc, z); T.need(T.until(() => K.out(1) > 11, 300, () => T.put(s.xc, z)), 'they do not come as far as you: ' + K.out(1).toFixed(1)); T.need(K.out(0) < 10, 'the left goes where nobody leads it');
    T.need(T.until(() => !K.B.batNow(), 700, () => T.put(s.xc, z)), 'never over'); T.need(s.k === 0 && s.ph === 'hold' && n() >= K.D.with.leaves - 1, 'the charge won it by itself: ' + n());
    T.put(0, 60); T.need(T.until(() => K.out(1) < 5 && K.ours(1).every(m => m.st !== 'run'), 700), 'they never go back'); T.need(K.ours(1).length >= 4, 'it cost too many');
    // broken while they are out there, the line goes on as ever
    K.ready(); K.tap(); T.step(120); const b = s.backs[0]; T.hit(b.e, 1e6); T.need(T.until(() => s.k === 1 && s.ph === 'hold', 900), 'the line does not go on'); T.note('row left ' + n());
  },
  // with nobody leading it anywhere, call after call: no stretch falls to it
  alone: () => {
    K.front(); const w = K.W(); GAME.enemies.forEach(e => { e.hp = 1e6; }); T.step(5400, () => { for (const s of w.sec) if (s.backs[0].e) s.backs[0].e.hp = 1e6; if (!K.B.batWait('with')) K.tap(); });
    T.need(w.sec.every(s => s.k === 0), 'calls alone took ground: ' + w.sec.map(s => s.k)); T.note('90 s, rows ' + w.sec.map(s => w.men.filter(m => m.side === 1 && m.sec === s.i && m.line === 0).length));
  },
  line: () => {
    K.front('icefront'); const w = K.W(), last = (call) => { K.ready(); const s = w.sec[1]; s.left = 2; s.k = 1; s.ph = 'hold'; T.put(-60, 40); w.pushT = 0; T.need(T.until(() => s.push || w.sec.some(o => o.push), 600), 'no push'); w.pushT = 1e6; const o = w.sec.find(o => o.push);
      T.need(T.until(() => o.push && o.push.ph === 'fight', 900), 'they never get there'); if (call) K.hold(); const t = GAME.G.gt; T.until(() => !o.push, 3600); return GAME.G.gt - t; };
    const a = last(false); K.front('icefront'); const b = last(true); T.need(b > a * 1.35, 'dug in it lasts no longer: ' + a.toFixed(1) + ' ' + b.toFixed(1)); T.note('a push nobody meets: ' + a.toFixed(1) + ' s, dug in ' + b.toFixed(1));
  },
  // every place a Jedi has clones
  modes: () => {
    for (const [name, go] of [['survival', () => { GAME.startEndless(); GAME.G.mode = 'play'; T.step(30); GAME.squad.clearSquad(); GAME.squad.spawnSquad(2); }], ['mission', () => { T.start('refuge', 0); if (!GAME.squad.allies.length) GAME.squad.spawnSquad(2); }], ['sandbox front', () => { GAME.startSandbox(); T.step(30); GAME.squad.clearSquad(); GAME.front.sandbox(); T.need(T.until(() => K.W().on && K.W().men.length > 9, 300), 'no sandbox front'); }]]){
      go(); T.step(40); K.B.resetBattalion(); K.tap(); T.need(K.B.batNow() === 'with', name + ': no call ' + [GAME.G.mode, GAME.player.downed, K.B.batHere(), GAME.G.training, GAME.G.hub, GAME.G.cutscene, K.W().on, K.W().stage, K.W().men.length]); K.B.resetBattalion(); K.hold(); T.need(K.B.batNow() === 'hold', name + ': no holding'); T.note(name);
    }
    GAME.startSandbox(); T.step(20); T.need(!K.B.batNow() && !K.B.batWait('with'), 'a call came along to the next place');
  },
};
const jobs = Object.keys(PARTS).filter(k => !ONLY || ONLY.includes(k));
await Promise.all([0, 1].map(async () => {
  while (jobs.length){
    const name = jobs.shift(), page = await steppedPage(browser, 'jedi', errors), t = Date.now();
    await page.evaluate(setup);
    const why = await page.evaluate(`(() => { try { (${PARTS[name]})(); return ''; } catch(e){ return e.message + (e.message.length < 9 || /is not|undefined/.test(e.message) ? e.stack : ''); } })()`), notes = await page.evaluate(() => T.notes.join(' · '));
    console.log((why ? '✗ ' : '✓ ') + name + (why ? ': ' + why : notes ? ': ' + notes : '') + ' · ' + ((Date.now() - t) / 1000).toFixed(1) + ' s'); if (why) failed = true;
    await page.close();
  }
}));
await browser.close();
if (errors.length){ console.log('errors:\n' + [...new Set(errors)].slice(0, 6).join('\n')); failed = true; }
console.log(failed ? 'BATTALION: FAILED' : 'BATTALION: ok'); process.exit(failed ? 1 : 0);

// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CO-OP, A SERVER THAT NEVER ANSWERS (net/session.js SERVER), on the BUILT game. The matchmaking server here takes the
// call and says nothing:
//   · joining and hosting both give up and say so, instead of showing "Joining…" (or a room code nobody can use) for good
//   · a server that only wakes up later is found by the next try, without the player doing anything
//   · a guest whose game crashes gives the seat back (session.js, THE OTHER SIDE VANISHED)
//   npm run build && npm run smoke:coop-silent

import { chromium } from 'playwright';
import { PeerServer } from 'peer';
import net from 'net';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = 9041, REAL = 9042;
const url = pathToFileURL(path.join(root, 'dist/index.html')).href + '?peerhost=127.0.0.1&peerport=' + PORT;
// the silent server, which can be woken: then it passes everything on to a real one
let awake = false; const held = new Set();
const silent = net.createServer((c) => {
  held.add(c); c.on('error', () => {}); c.on('close', () => held.delete(c));
  if (!awake) return void c.resume();
  const to = net.connect(REAL, '127.0.0.1'); to.on('error', () => c.destroy()); c.on('close', () => to.destroy());
  c.pipe(to).pipe(c);
}).listen(PORT, '127.0.0.1');
PeerServer({ port: REAL, host: '127.0.0.1', path: '/' });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const poll = { timeout: +process.env.POLL_MS || 120000, polling: 250 };

let ok = false, other = null;
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
  await page.addInitScript(() => { try { localStorage.setItem('jpt_quality', 'low'); localStorage.setItem('sw_fullscreen', '0'); localStorage.setItem('sw_asktrain', '1'); } catch(e){} });
  await page.goto(url, { timeout: 120000 });
  await page.waitForFunction(() => window.GAME && window.GAME.coopNet, null, poll);
  const is = (s) => page.waitForFunction((s) => GAME.coopNet.status === s, s, poll);
  const said = () => page.evaluate(() => document.getElementById('coopstatus').textContent);
  const click = (id) => page.evaluate((id) => document.getElementById(id).click(), id);
  const joinIt = async () => { await page.evaluate(() => { document.getElementById('coopcode').value = 'ABCDE'; }); await click('coopjoin'); await is('joining'); };

  await click('mode-coop');
  await joinIt(); await is('failed');
  if (!/matchmaking service/.test(await said())) throw new Error('a join that got no answer says: ' + await said());
  console.log('ok   a join the server never answers gives up and says why');
  await click('coophost'); await is('hosting'); await is('failed');
  if (!/matchmaking service/.test(await said())) throw new Error('a room the server never opened says: ' + await said());
  console.log('ok   so does hosting');
  // the server wakes up during the first try: the next one gets through, and is told there is no such room
  await joinIt(); awake = true; await is('failed');
  if (!/No room with that code/.test(await said())) throw new Error('a server that woke up was not found: ' + await said());
  console.log('ok   a server that wakes up late is found by the next try');
  // A GUEST WHO VANISHES (their game crashes: nothing says goodbye) gives their seat back, and doesn't stand there for good
  await click('coophost'); await is('hosting');
  const code = await page.evaluate(() => GAME.coopNet.code);
  other = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });   // (its own browser, so that only the guest dies)
  const guest = await other.newPage({ viewport: { width: 480, height: 270 } });
  await guest.goto(url, { timeout: 120000 });
  await guest.waitForFunction(() => window.GAME && window.GAME.coopNet, null, poll);
  await guest.evaluate((c) => { document.getElementById('mode-coop').click(); document.getElementById('coopcode').value = c; document.getElementById('coopjoin').click(); }, code);
  await page.waitForFunction(() => GAME.coopNet.guests === 1 && GAME.coopNet.status === 'connected', null, poll);
  guest.goto('chrome://crash').catch(() => {});
  await page.waitForFunction(() => GAME.coopNet.guests === 0 && GAME.coopNet.status === 'hosting', null, { ...poll, timeout: 60000 }).catch(() => { throw new Error('a guest whose game crashed still has a seat a minute later'); });
  console.log('ok   a guest whose game crashes gives the seat back');
  ok = true;
} catch(e){ console.log('FAIL co-op silent server\n' + e.message); }
await browser.close(); if (other) await other.close().catch(() => {});
process.exit(ok ? 0 : 1);

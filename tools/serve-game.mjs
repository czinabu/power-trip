// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE BUILT GAME AT A WEB ADDRESS, for a test that closes the game and opens it again. Opened as a file (file://…), Chromium
// now and then never takes the page's localStorage in: the page reads its own writes back, but they are gone on the next
// load (8 of 30 tries on 2026-12-27; from a web address, 0 of 23). Players have a web address, or the Windows app's own.
//   const url = await serveGame();   // http://127.0.0.1:<any free port>/   (it doesn't keep the test from ending)
import http from 'http';
import { createReadStream } from 'fs';
import { fileURLToPath } from 'url';

const built = fileURLToPath(new URL('../dist/index.html', import.meta.url));
export async function serveGame(){
  const server = http.createServer((req, res) => {
    if (new URL(req.url, 'http://x').pathname !== '/'){ res.statusCode = 204; res.end(); return; }   // (its icon and the like: nothing there, and no error for a test to trip on)
    res.setHeader('content-type', 'text/html; charset=utf-8'); createReadStream(built).pipe(res);
  });
  await new Promise((ok, bad) => { server.once('error', bad); server.listen(0, '127.0.0.1', ok); });
  server.unref();
  return 'http://127.0.0.1:' + server.address().port + '/';
}

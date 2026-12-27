// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// DESKTOP APP (Electron): the same built game as the website, in its own window. Nothing in the game changes for it.
// The built dist/ is copied into game/ (desktop/build.mjs) and served from app://game/, a private origin, so:
//   - saves (localStorage) live in this app's own profile and survive updates
//   - fetch('/api/turn') for co-op's relay credentials is answered here by asking the live website (WEB_URL below),
//     from Node, so there is no cross-origin problem; if that fails the game falls back to STUN, as it does on file://
//   - online co-op (PeerJS + WebRTC) runs exactly as in Chrome, and desktop players and browser players can share a room
//   - a co-op INVITE LINK opens here too: powertrip://join?join=CODE&inv=… (the web page's "open it in the Windows app",
//     src/net/invite.js) starts the app on that invite, or hands it to the copy already open

const { app, BrowserWindow, protocol, net, shell, session, ipcMain } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { startUpdateCheck, updateState, pressUpdate } = require('./updates.cjs');

const GAME_DIR = path.join(__dirname, 'game');
const WEB_URL = (process.env.POWER_TRIP_WEB_URL || 'https://power-trip.vercel.app').replace(/\/+$/, '');

// a standard + secure scheme: a real origin for storage, a secure context for WebRTC, fetch() allowed
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

// the game's audio and music start before the first click, as they do once a browser tab has been played in
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function serveGame(){
  protocol.handle('app', async (req) => {
    const url = new URL(req.url);
    if (url.pathname === '/api/turn'){
      try { return await net.fetch(WEB_URL + '/api/turn', { cache: 'no-store' }); }
      catch(e){ return new Response('{"error":"offline"}', { status: 503, headers: { 'content-type': 'application/json' } }); }
    }
    const rel = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const file = path.normalize(path.join(GAME_DIR, rel));
    if (!file.startsWith(GAME_DIR + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

// a powertrip:// invite among a launch's arguments (Windows passes the link as one), or ''
const PROTOCOL = 'powertrip';
const inviteIn = (argv) => (argv || []).find(a => typeof a === 'string' && a.toLowerCase().startsWith(PROTOCOL + '://')) || '';
const inviteQuery = (link) => { const i = link.indexOf('?'); return i >= 0 ? link.slice(i).replace(/[^\w?&=%.\-]/g, '') : ''; };

function createWindow(invite = ''){
  const win = new BrowserWindow({
    width: 1600, height: 900, minWidth: 960, minHeight: 540,
    title: 'Power Trip', backgroundColor: '#000000', show: false,
    icon: path.join(__dirname, 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  win.removeMenu();   // no menu shortcuts: Ctrl+W, Ctrl+R and friends reach the game as they do in fullscreen Chrome
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  // links (credits, a co-op invite page) open in the player's browser, never inside the game window
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  // F12 opens the developer tools, for bug reports
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F12') win.webContents.toggleDevTools();
  });
  win.loadURL('app://game/index.html' + (invite ? inviteQuery(invite) : ''));   // (the game reads ?join=… as it starts: src/ui/coop-ui.js)
  return win;
}

// one copy at a time: a second launch brings the open window forward
if (!app.requestSingleInstanceLock() && !process.env.POWER_TRIP_MULTI) app.quit();
else {
  app.on('second-instance', (e, argv) => {
    const [win] = BrowserWindow.getAllWindows();
    if (win){
      if (win.isMinimized()) win.restore(); win.focus();
      const invite = inviteIn(argv);   // an invite opened while the game is running: hand it over, the game joins it
      if (invite) win.webContents.send('power-trip:invite', inviteQuery(invite));
    }
  });
  // powertrip:// links open this app (an installed copy registers it too: package.json build.protocols)
  try {
    if (process.defaultApp && process.argv.length >= 2) app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [path.resolve(process.argv[1])]);
    else app.setAsDefaultProtocolClient(PROTOCOL);
  } catch(e){}
  app.setAppUserModelId('com.czinabu.powertrip');   // Windows: notifications carry the game's name and icon
  app.whenReady().then(() => {
    // the game asks for fullscreen, the gamepad, pointer lock and keyboard lock: allow what it asks for, nothing else
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb) =>
      cb(['fullscreen', 'pointerLock', 'keyboardLock', 'clipboard-sanitized-write'].includes(perm)));
    ipcMain.on('power-trip:quit', () => app.quit());   // the game's EXIT GAME button (desktop/preload.cjs)
    serveGame();
    createWindow(inviteIn(process.argv));
    // the game's update button: where the update stands, and a press of it (desktop/updates.cjs)
    ipcMain.handle('power-trip:update-state', () => updateState());
    ipcMain.on('power-trip:update-press', () => pressUpdate());
    startUpdateCheck((s) => { for (const w of BrowserWindow.getAllWindows()) w.webContents.send('power-trip:update', s); });
  });
  app.on('window-all-closed', () => app.quit());
  /* SAVES REACH THE DISK BEFORE THE APP GOES. Chromium writes localStorage out lazily, a few seconds after the game sets it,
     so a save made just before EXIT GAME, the window's X, an update installing on close, or Windows shutting down could
     be lost. Flush it at each of those. */
  const flush = () => { try { session.defaultSession.flushStorageData(); } catch(e){} };
  app.on('before-quit', flush);
  app.on('browser-window-created', (e, win) => win.on('close', flush));
  app.on('session-end', flush);   // (Windows: logging off or shutting down)
  ipcMain.on('power-trip:flush', flush);
}

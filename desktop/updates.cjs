// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// UPDATES for the desktop app. New versions are GitHub Releases on czinabu/power-trip, made by the "Desktop release"
// workflow (.github/workflows/desktop-release.yml). A few seconds after launch, every half hour, and when the player
// presses CHECK FOR UPDATES on the SYSTEM tab (src/ui/update-button.js):
//   - the INSTALLED app (PowerTrip-…-setup.exe) downloads a newer version in the background. The button then restarts
//     into it; otherwise it installs when the game is closed, so the next launch is the new version
//   - the PORTABLE .exe can't replace itself while it runs, so the button downloads the new .exe in the player's browser
// A small Windows notification says when either is there.
// Offline? It just tries again later. A dev run (npm run desktop): nothing happens, and the button stays hidden.
//
// What the button is told (updateState): { state, version?, percent? }, where state is
//   off · idle · checking · current (nothing newer) · downloading · ready (restart to install) · available (portable) · error

const { app, Notification, shell } = require('electron');

const REPO = 'czinabu/power-trip';
const RECHECK_MS = 30 * 60 * 1000;   // how often a running game looks again
const RELEASES = `https://github.com/${REPO}/releases/latest`;
const enabled = () => app.isPackaged && !process.env.POWER_TRIP_NO_UPDATES;
const portable = () => !!process.env.PORTABLE_EXECUTABLE_FILE;

let status = { state: 'off' }, tell = () => {};
let notifiedTag = null, downloadUrl = RELEASES;
function set(state, more){ status = { state, ...more }; tell(status); }

function notify(title, body, onClick){
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, silent: true });
  if (onClick) n.on('click', onClick);
  n.show();
}

// "1.8.12" > "1.8.9"
function newer(a, b){
  const pa = String(a).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++){ if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
  return false;
}

async function checkPortable(){
  const { net } = require('electron');
  const res = await net.fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error('GitHub answered ' + res.status);
  const rel = await res.json();
  if (!rel || !rel.tag_name || !newer(rel.tag_name, app.getVersion())) return set('current');
  const version = rel.tag_name.replace(/^v/, ''), exe = (rel.assets || []).find(a => /-portable\.exe$/.test(a.name));
  downloadUrl = (exe && exe.browser_download_url) || rel.html_url || RELEASES;
  set('available', { version });
  if (rel.tag_name !== notifiedTag){
    notifiedTag = rel.tag_name;
    notify('Power Trip ' + version + ' is out', 'Click to download the new version.', () => shell.openExternal(downloadUrl));
  }
}

let updater = null;
function installedUpdater(){
  if (updater) return updater;   // set up once; later checks reuse it
  updater = require('electron-updater').autoUpdater;
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true;   // installs silently when the game closes
  updater.logger = null;
  let version = '';
  updater.on('update-available', (info) => { version = info.version; set('downloading', { version, percent: 0 }); });
  updater.on('update-not-available', () => set('current'));
  updater.on('download-progress', (p) => {
    const percent = Math.floor(p.percent || 0);
    if (status.state === 'downloading' && percent !== status.percent) set('downloading', { version, percent });
  });
  updater.on('update-downloaded', (info) => {
    set('ready', { version: info.version });
    notify('Power Trip ' + info.version + ' is ready', 'Restart from the SYSTEM tab, or it installs when you close the game.');
  });
  updater.on('error', () => set('error'));   // offline, GitHub down: try again later
  return updater;
}

function check(){
  if (!enabled() || ['checking', 'downloading', 'ready'].includes(status.state)) return;   // busy, or waiting to install
  if (status.state !== 'available') set('checking');   // (a portable copy keeps its download on offer while it looks again)
  Promise.resolve().then(() => portable() ? checkPortable() : installedUpdater().checkForUpdates())
    .catch(() => { if (status.state !== 'available') set('error'); });
}

exports.updateState = () => status;

// the button was pressed: whatever it says at the time
exports.pressUpdate = function pressUpdate(){
  if (status.state === 'ready') updater.quitAndInstall(true, true);   // no installer window, then the game opens again
  else if (status.state === 'available') shell.openExternal(downloadUrl);
  else check();
};

// onState hears every change of updateState()
exports.startUpdateCheck = function startUpdateCheck(onState){
  tell = onState || tell;
  if (!enabled()) return;
  set('idle');
  setTimeout(check, 5000);
  setInterval(check, RECHECK_MS).unref();
};
exports.newer = newer;

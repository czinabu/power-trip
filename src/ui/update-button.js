// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// CHECK FOR UPDATES: a tile on the home screen's SYSTEM tab, in the desktop app only (desktop/updates.cjs does the work and
// says where it stands; this draws it). With a new version waiting the tile moves to the top and the SYSTEM tab is marked.
// It is on the home screen alone, so restarting into an update can never throw a run away.
import { audioInit } from '../audio/sfx.js';

const updates = window.powerTripDesktop && window.powerTripDesktop.updates;
const btn = document.getElementById('updBtn');

// what the tile says in each state: its name, then the line under it
const LOOK = {
  idle:        () => ['CHECK FOR UPDATES', 'See if a new version is out'],
  checking:    () => ['CHECKING', 'Looking for a new version'],
  current:     () => ['UP TO DATE', 'You have the newest version'],
  downloading: (s) => ['DOWNLOADING ' + (s.percent || 0) + '%', 'Version ' + s.version + '. You can keep playing'],
  ready:       (s) => ['RESTART TO UPDATE', 'Version ' + s.version + ' is ready. The game closes and opens again'],
  available:   (s) => ['DOWNLOAD UPDATE', 'Version ' + s.version + ' is out. It downloads in your browser: open that file from now on'],
  error:       () => ['CHECK FOR UPDATES', 'Could not get it. Press to try again'],
};

function show(s){
  const look = s && LOOK[s.state];
  btn.classList.toggle('on', !!look);   // ('off', a dev run: no tile)
  btn.classList.toggle('fresh', !!look && (s.state === 'ready' || s.state === 'available'));
  if (!look) return;
  const [name, says] = look(s);
  btn.querySelector('.bl').textContent = name;
  btn.dataset.says = says;
}

if (updates){
  updates.onState(show);
  updates.state().then(show).catch(() => {});
  btn.addEventListener('click', (e) => { e.stopPropagation(); audioInit(); updates.press(); });
}

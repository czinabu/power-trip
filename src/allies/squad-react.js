// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE SQUAD SEES IT TOO: clones get their heads down while artillery lands, and raise a rifle and shout when the gunship
// has cleared the line. Only the body's carriage: they keep moving and shooting as they were (allies/squad.js runs it for
// every squadmate, the host's and the ones a guest sees).

import { rand } from '../utils.js';
import { bark } from '../fx/barks.js';

const now = { duck: 0, cheer: 0, n: 0 };
const CHEERS = ['THERE IT IS!', 'LINE CLEAR!', 'BEAUTIFUL FLYING!', 'THAT\'S OUR RIDE!'];
export function squadDuck(secs){ now.duck = Math.max(now.duck, secs); }
export function squadCheer(){ now.cheer = 1.5; now.n++; }
export function resetSquadReact(){ now.duck = now.cheer = 0; }
export function tickSquadReact(dt){ now.duck = Math.max(0, now.duck - dt); now.cheer = Math.max(0, now.cheer - dt); }

// before the body is posed: how far down he is, and last frame's raised arm off again
export function reactBefore(a, dt){
  const arm = a.group.userData.weaponArm;
  if (arm && a._rx){ arm.rotation.x -= a._rx; a._rx = 0; }
  const want = now.duck > 0 ? 1 : 0, was = a._duck || 0;
  if (!want && was < 0.002){ if (was){ a._duck = 0; a.stanceLean = 0; a.stanceDrop = 0; } return; }
  a._duck = was + (want - was) * Math.min(1, dt * (want ? 9 : 4));
  a.stanceLean = 0.5 * a._duck; a.stanceDrop = 0.3 * a._duck;
}
// after it: the cheer, each a beat apart
export function reactAfter(a, i, n){
  if (!(now.cheer > 0)) return;
  if (a._cheerN !== now.n){
    a._cheerN = now.n; a._cheerAt = 1.5 - 0.08 - i * 0.12;
    if (now.n % Math.max(1, n) === i) bark(a.group, CHEERS[Math.floor(rand(0, CHEERS.length)) % CHEERS.length], { color: '#bfe8ff' });
  }
  const t = a._cheerAt - now.cheer, arm = a.group.userData.weaponArm;
  if (!arm || t <= 0 || t >= 1.1) return;
  const up = Math.sin(Math.PI * Math.min(1, t / 1.1));
  a._rx = -1.5 * Math.sqrt(up) - 0.22 * Math.sin(t * 16) * up;   // the rifle up over his head, pumped twice
  arm.rotation.x += a._rx;
}

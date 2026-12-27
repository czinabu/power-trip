// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE STORY OVER THE WIRE: how a piece of the story that is played on the field (game/steps.js, game/last-ship.js…) is the same on
// every screen of a party. The host plays it; what the guests' screens need of it goes out under a name, and again every
// second or so for whoever was late (a piece calls tell() itself). A guest's own hands go back the same way.
//
//   tell(k, v)      host: this is how k stands · onTold(k, fn)    a guest's screen: fn(v)
//   reply(k, v)     guest: this hero did that · onReply(k, fn)    the host: fn(v)
//   follows()       this screen is following a host's

import { net, on, send, connected } from '../net/session.js';

const told = {}, replied = {};
export const follows = () => net.role === 'guest';
export const inParty = () => net.role === 'host' && connected();
export function tell(k, v){ if (inParty()) send({ t: 'sw', k, v }); }
export function reply(k, v){ if (follows()) send({ t: 'sr', k, v }); }
export function onTold(k, fn){ told[k] = fn; }
export function onReply(k, fn){ replied[k] = fn; }
on('sw', (m) => { if (follows() && Object.hasOwn(told, m.k)) told[m.k](m.v); });
on('sr', (m) => { if (net.role === 'host' && Object.hasOwn(replied, m.k)) replied[m.k](m.v); });

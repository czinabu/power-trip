// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// The writing thread's own side (audio/writer.js): [kind, args] in, its channels out, handed over and not copied.

import { written } from './writers.js';

self.onmessage = ({ data: [kind, args] }) => { const ch = written(kind, args); self.postMessage(ch, ch.map(d => d.buffer)); };

// POWER TRIP (testing only): metrics for actual or synthetic animation frame traces.
// Distances are world-space metres, time seconds, rotations quaternions [x,y,z,w].
// Reports are diagnostic (don't turn an intentionally fast combat strike into a failed build).
const DEG = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const quantile = (a, p) => {
  if (!a.length) return null;
  const s = a.slice().sort((a, b) => a - b);
  return s[Math.ceil((s.length - 1) * p)];
};
const finite = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
function angle(a, b) {
  if (!finite(a, 4) || !finite(b, 4)) throw Error('invalid quaternion sample');
  const da = Math.hypot(...a), db = Math.hypot(...b);
  if (da < 1e-8 || db < 1e-8) throw Error('zero quaternion sample');
  return 2 * Math.acos(clamp(Math.abs(a.reduce((s, x, i) => s + x * b[i], 0) / (da * db)), 0, 1)) * DEG;
}

/* Joint snap detection compares angular speed, not raw degrees/frame. The central
   isolated spike must be both > 480 deg/s (8 degrees at 60 Hz) and over 2.2x its
   neighbours. A continuous rapid turn should not be flagged. Intentional cuts,
   landings, resets and hit-stop are labelled separately by the recording caller.
   Do not compare the count from different paths/rates as an absolute quality score. */
export function analyzeMotion(frames, jointNames) {
  if (!Array.isArray(frames) || frames.length < 2) throw Error('motion trace requires at least two frames');
  if (new Set(jointNames).size !== jointNames.length || !jointNames.length) throw Error('motion trace requires distinct joints');
  const snap = [], drift = [], touches = [null, null], headTilt = [], headY = [];
  let lockedSamples = 0, excludedSamples = 0, hitStopIntervals = 0;
  const speeds = Array.from({ length: jointNames.length }, () => []);
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i], prev = frames[i - 1], dt = prev ? f.t - prev.t : 0;
    if (!Number.isFinite(f.t) || (prev && !(dt > 0))) throw Error('motion trace clock must strictly advance');
    if (!Array.isArray(f.q) || f.q.length !== jointNames.length || !f.q.every(q => finite(q, 4) && Math.hypot(...q) > 1e-8)) throw Error('missing or invalid joints');
    if (!Array.isArray(f.contacts) || f.contacts.length !== 2 || f.contacts.some(c => c != null && (!finite(c.point, 3) || c.id == null))) throw Error('invalid foot contacts');
    if (!finite(f.headUp, 3) || Math.hypot(...f.headUp) < 1e-8 || !Number.isFinite(f.headY)) throw Error('invalid head sample');
    const slowed = !!(prev && Number.isFinite(f.gameTime) && Number.isFinite(prev.gameTime) && f.gameTime - prev.gameTime < dt * .9);
    if (slowed) hitStopIntervals++;
    const gait = f.mode === 'gait', reset = f.reset === true || slowed;
    if (gait && !reset) {
      headTilt.push(Math.acos(clamp(f.headUp[1] / Math.hypot(...f.headUp), -1, 1)) * DEG);
      headY.push(f.headY);
    }
    for (let j = 0; j < 2; j++) {
      const c = f.contacts[j], T = touches[j];
      // A release, airborne sample, change of lock, or explicit correction ends a
      // contact. The next lock is a new step, not a huge slide from the old anchor.
      if (!gait || reset || !c || c.released) {
        if (T?.n > 1) drift.push(T.max);
        touches[j] = null;
        if (c && (!gait || reset || c.released)) excludedSamples++;
        continue;
      }
      lockedSamples++;
      if (!T || T.id !== c.id) {
        if (T?.n > 1) drift.push(T.max);
        touches[j] = { id: c.id, point: c.point.slice(), max: 0, n: 1 };
      } else {
        T.n++;
        T.max = Math.max(T.max, Math.hypot(c.point[0] - T.point[0], c.point[2] - T.point[2]) * 100);
      }
    }
    if (!prev) continue;
    for (let j = 0; j < jointNames.length; j++) {
      // Ignore frozen-clock samples or cuts explicitly marked by the fixture.
      speeds[j].push({ rate: angle(f.q[j], prev.q[j]) / dt,
        mode: prev.mode === f.mode ? f.mode : 'transition', valid: !reset && !prev.reset, frame: i, t: f.t });
    }
  }
  for (const T of touches) if (T?.n > 1) drift.push(T.max);
  for (let j = 0; j < jointNames.length; j++) {
    const sp = speeds[j];
    // A jump out and back in a single captured pose produces TWO large
    // angular-speed samples, so the single-spike comparison can miss it.
    // Detect that isolated detour separately, compared to the surrounding motion.
    for (let i = 2; i < sp.length - 3; i++) {
      const window = sp.slice(i - 2, i + 4), a = sp[i], b = sp[i + 1];
      if (!window.every(o => o.valid)) continue;
      const near = Math.max((sp[i - 2].rate + sp[i - 1].rate) / 2, (sp[i + 2].rate + sp[i + 3].rate) / 2);
      if (Math.min(a.rate, b.rate) <= Math.max(480, 2.2 * near)) continue;
      const q0 = frames[a.frame - 1].q[j], q1 = frames[a.frame].q[j], q2 = frames[b.frame].q[j];
      const path = angle(q0, q1) + angle(q1, q2);
      if (angle(q0, q2) < path * .2) snap.push({ joint: jointNames[j], frame: a.frame, t: a.t, degPerSec: a.rate, neighbourRate: near, pattern: 'out-and-back', mode: window.every(o => o.mode === 'gait') ? 'gait' : window.every(o => o.mode === 'authored') ? 'authored' : 'transition' });
    }
    for (let i = 2; i < sp.length - 2; i++) {
      const window = sp.slice(i - 2, i + 3);
      if (!window.every(o => o.valid)) continue;
      const near = Math.max((sp[i - 2].rate + sp[i - 1].rate) / 2, (sp[i + 1].rate + sp[i + 2].rate) / 2);
      if (sp[i].rate > 480 && sp[i].rate > 2.2 * near && !snap.some(o => o.joint === jointNames[j] && o.pattern === 'out-and-back' && Math.abs(o.frame - sp[i].frame) <= 1)) {
        snap.push({ joint: jointNames[j], frame: sp[i].frame, t: sp[i].t, degPerSec: sp[i].rate, neighbourRate: near, mode: window.every(o => o.mode === 'gait') ? 'gait' : window.every(o => o.mode === 'authored') ? 'authored' : 'transition' });
      }
    }
  }
  return {
    frames: frames.length, contactsMeasured: drift.length, lockedSamples, excludedSamples, hitStopIntervals,
    footContactDrift: { p95Cm: quantile(drift, .95), maxCm: drift.length ? Math.max(...drift) : null },
    head: { gaitSamples: headTilt.length, tiltP95Deg: quantile(headTilt, .95), tiltMaxDeg: headTilt.length ? Math.max(...headTilt) : null,
      verticalP90SpanCm: headY.length ? (quantile(headY, .95) - quantile(headY, .05)) * 100 : null },
    snaps: snap.sort((a, b) => a.t - b.t),
    snapCounts: Object.fromEntries(['gait', 'transition', 'authored'].map(mode => [mode, snap.filter(s => s.mode === mode).length])),
  };
}

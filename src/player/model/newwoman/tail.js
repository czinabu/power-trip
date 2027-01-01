// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE TAIL OF HER HAIR HANGS AND SWINGS (head.js): one weight on a string at the ribbon, thrown about by whatever her head does and by the air. The row of links down
// the tail takes its swing, more towards the tip and a moment later, so it always lies in one clean curve. It is kept off her skull, her neck and her back.
// All of it is worked out in the world, so any move of hers moves it.

import * as THREE from 'three';

/* metres and seconds. long: the string, and how hard her hair holds it (stiff), how soon it comes to rest (calm), how much of her head's motion throws it, and at most; bend: past here (the cosine of the angle it is lifted by) her hair
   pushes it back (back), or a hard drop leaves it standing on end; nape: nor does it swing on through her neck; air: how the wind takes it; curl: no link turns further than this;
   for each link: share: how much of the swing it takes, `late` later than the one before; keep: how much of her head's own turn it keeps, beside the way she faces; thick: half as thick as it is;
   leap: she was put somewhere else, further than so many metres, or that fast over so many seconds at most (as clothes.js) */
const TAIL = { long: 0.21, stiff: 18, calm: 0.20, thrown: 1.1, most: 16, bend: 0.35, back: 420, nape: 0.16, air: 0.95, curl: 1.9, share: [0, 0.36, 0.90, 1.30, 1.52, 1.66], late: 0.021, keep: [1, 0.97, 0.75, 0.55, 0.45, 0.4], thick: 0.021, leap: [1.1, 40, 0.1] };
const HZ = 240, KEPT = 64, V = (...a) => new THREE.Vector3(...a), Q = () => new THREE.Quaternion();
/* her skull: where its middle is (metres, as she stands at rest), and how big; and how thick what is behind her neck and her back is taken to be */
const SKULL = { at: [0, 1.655, 0.046], r: 0.088 }, NECK = { over: 1.48, r: 0.055 }, BACK = 0.085;

/* rig: her file's; unit: metres to one of its units; bones: all her joints, those of her face too; back: what lies behind her neck and back (press.js behind), in her units */
export function makeTail(rig, unit, bones, back){
  const list = [...rig.joints, ...rig.face.joints], row = rig.face.tail[0], J = row.map(i => bones[i]), n = J.length, of = name => list.findIndex(j => j.n === name), at = i => { const p = V(); for (let k = i; k >= 0; k = list[k].p) p.add(V(...list[k].t)); return p; };
  const head = bones[of('head')], chest = bones[of('chest')], neck = bones[of('neck')], hp = at(of('head')), R = row.map(i => at(i).sub(hp)), off = R.map((r, i) => i ? r.clone().sub(R[i - 1]) : r.clone()), long = off.map(o => o.length()), dirs = off.map(o => o.clone().normalize());
  const balls = [{ on: head, p: V(...SKULL.at).divideScalar(unit).sub(hp), r: SKULL.r / unit, now: V(), thick: 0.8 }], cp = at(of('chest')), np = at(of('neck'));
  for (const [h, y, w] of back){ const high = h * unit > NECK.over, r = (high ? NECK.r : BACK) / unit; for (const x of w ? [-w, -w / 2, 0, w / 2, w] : [0]) balls.push({ on: high ? neck : chest, p: V(x, h, r - y).sub(high ? np : cp), r, now: V(), thick: 1 }); }
  const p = R.map(() => V()), e = R.map(() => V()), T0 = V(), T1 = V(), a = V(), d = V(), b = V(), f = V(), now = V(), acc = V(), speed = V(), s_ = V(0, -1, 0), v = V(), DOWN = V(0, -1, 0), UP = V(0, 1, 0), one = Q();
  const Hq = Q(), last = Q(), HQ = Q(), back_ = Q(), yaw = Q(), q = Q(), w = Q(), past = Array.from({ length: KEPT }, Q); let begun = false, kept = 0, top = 0, scale = 1;      // (scale: one of her units in the world)
  const GLASS = new THREE.Matrix4().makeScale(-1, 1, 1), G = new THREE.Matrix4(); let glass = false; const seen = m => glass ? G.multiplyMatrices(GLASS, m) : m;      // (glass: she is drawn as her mirror image, so all this is worked out in the mirror: newman/man.js)
  const look = () => { T1.copy(R[0]).applyMatrix4(seen(head.matrixWorld)); for (const x of balls) x.now.copy(x.p).applyMatrix4(seen(x.on.matrixWorld)); seen(head.matrixWorld).decompose(a, Hq, b); scale = b.y; };
  const turned = (t, k) => { const ang = 2 * Math.acos(Math.min(1, Math.abs(t.w))), sn = Math.sqrt(Math.max(0, 1 - t.w * t.w)); if (sn < 1e-5) return w.identity(); a.set(t.x, t.y, t.z).multiplyScalar((t.w < 0 ? -1 : 1) / sn); return w.setFromAxisAngle(a, TAIL.curl * Math.tanh(ang * k / TAIL.curl)); };
  function place(){
    a.set(0, 0, 1).applyQuaternion(Hq); yaw.setFromAxisAngle(UP, Math.atan2(a.x, a.z)); p[0].copy(T1);
    for (let i = 1; i < n; i++){
      const K = TAIL.keep[i], ago = Math.min(kept - 1, Math.round(i * TAIL.late * HZ)), then = ago < 0 ? one : past[(top - ago + KEPT) % KEPT];
      b.copy(dirs[i]).applyQuaternion(Hq).multiplyScalar(K).add(d.copy(dirs[i]).applyQuaternion(yaw).multiplyScalar(1 - K)).normalize(); e[i].copy(b).applyQuaternion(turned(then, TAIL.share[i])); p[i].copy(p[i - 1]).addScaledVector(e[i], long[i] * scale);
      if (i > 1) for (const x of balls){ a.copy(p[i]).sub(x.now); const far = a.length(), r = (x.r + TAIL.thick / unit * x.thick) * scale; if (far < r){ p[i].copy(x.now).addScaledVector(a, r / far); e[i].copy(p[i]).sub(p[i - 1]).normalize(); p[i].copy(p[i - 1]).addScaledVector(e[i], long[i] * scale); } }
    }
    q.copy(Hq); for (let i = 0; i < n - 1; i++){ b.copy(dirs[i + 1]).applyQuaternion(q); w.setFromUnitVectors(b, e[i + 1]); back_.copy(q).invert(); q.premultiply(w); J[i].quaternion.copy(back_).multiply(q); }
  }
  /* hangs as it would at rest, in the pose she is in */
  const rest = () => { begun = true; T0.copy(T1); speed.set(0, 0, 0); v.set(0, 0, 0); s_.copy(DOWN); kept = 0; last.copy(Hq); place(); };
  return { again(){ begun = false; },
    /* dt on, once her joints are where they belong. air: the wind about her, [x, y, z] in the world a second */
    step(dt, air, turned = false){
      glass = turned; look(); const u = scale / unit; if (!begun || T1.distanceTo(T0) > Math.max(TAIL.leap[0], TAIL.leap[1] * Math.min(dt, TAIL.leap[2])) * u) return rest(); if (!(dt > 0)) return place();      // (u: a metre in the world)
      const N = Math.max(1, Math.round(dt * HZ)), h = dt / N, len = TAIL.long * u, W = Math.sqrt(TAIL.stiff + 9.8 / TAIL.long);
      for (let s = 1; s <= N; s++){
        HQ.slerpQuaternions(last, Hq, s / N); now.copy(T1).sub(T0).divideScalar(dt); acc.copy(now).sub(speed).multiplyScalar(Math.min(1, h * 40)); speed.add(acc); acc.divideScalar(h).clampLength(0, TAIL.most * u);      // (the head's own speed, without the steps between two pictures)
        a.copy(DOWN).applyQuaternion(HQ).add(DOWN).normalize(); const c = a.dot(s_); f.copy(a).multiplyScalar(TAIL.stiff + (c < TAIL.bend ? (TAIL.bend - c) * TAIL.back / Math.sqrt(Math.max(0.02, 1 - c * c)) : 0)).addScaledVector(s_, -TAIL.stiff);
        b.set(0, 0, 1).applyQuaternion(HQ); const into = s_.dot(b) - TAIL.nape; if (into > 0) f.addScaledVector(b, -into * 900 - Math.max(0, v.dot(b)) * 40);
        f.addScaledVector(d.set(0, -9.8 * u, 0).addScaledVector(acc, -TAIL.thrown), 1 / len).addScaledVector(v, -2 * TAIL.calm * W).addScaledVector(d.set(air[0], air[1], air[2]).sub(speed), TAIL.air / len); f.addScaledVector(s_, -f.dot(s_));
        v.addScaledVector(f, h); s_.addScaledVector(v, h).normalize(); v.addScaledVector(s_, -v.dot(s_)); top = (top + 1) % KEPT; past[top].setFromUnitVectors(DOWN, s_); kept = Math.min(kept + 1, KEPT);
      }
      T0.copy(T1); last.copy(Hq); place();
    } };
}

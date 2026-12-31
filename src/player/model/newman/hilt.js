// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// HOW A HILT HANGS ON HIS BELT, in numbers, and what a robe over it feels of that (belt.js hangs it). By itself, without three.js, for the thread that opens his files (kits.js).

/* from the hips, in rig units, out to his side, up, ahead */
export const BELT = {
  clip: [0.262, 0.12, 0.035],       // the middle of a hilt where it hangs from the belt
  was: { L: 0.172, R: 0.222 },      // how far out the game's own spot has it there, at each hip
  leans: 0.21, ahead: 0.23,         // how it hangs by itself: out (radians), and how much further ahead for each unit down
  thick: [0.042, 0.06], end: 0.3,   // half its thickness and a little air: the grip, and the end from so far down
  most: 0.85, out: 0.025, back: 0.11,   // leaning out by so much more at most; how quickly it is pushed out, and falls back (seconds)
  long: 0.47, aside: 0.055, swells: 0.2,   // how far down it reaches; under a robe: how far beside it the cloth comes back down to him, and how long it takes to lift and settle as a hilt comes and goes (seconds)
  under: 0.012, least: -0.5,        // under a robe that lies closer than that (a stride, the wind): how far beneath it a hilt stays, and leaning in by so much at most,
  deep: 0.2,                        // and after that how far it may be pressed in to him
};

/* a robe lies over the hilts on his belt: for each side, which places of his outside it feels them at and by how much further out it lies there. kit: the robe's (clothes.js); metres, z up, facing -y */
export function underHilt(kit){
  const { Lat: at, Lsp: P, Lst: T, Lreg: patch, Ljb: joints } = kit.at, k = 1 / kit.nums.L.to[0], N = new Float32Array(P.length), [cx, cy, cz] = BELT.clip, u = [0, 0, 0], v = [0, 0, 0];
  for (let t = 0; t < T.length; t += 3){
    const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3; for (let i = 0; i < 3; i++){ u[i] = P[b + i] - P[a + i]; v[i] = P[c + i] - P[a + i]; }
    for (let i = 0; i < 3; i++){ const n = u[(i + 1) % 3] * v[(i + 2) % 3] - u[(i + 2) % 3] * v[(i + 1) % 3]; N[a + i] += n; N[b + i] += n; N[c + i] += n; }
  }
  return [1, -1].map(side => {
    const which = [], more = [];
    for (let i = 0; i < patch.length; i++){
      if (patch[i] === 1 || patch[i] === 2 || patch[i] === 5) continue;      // (his arms and his head)
      const p = at[i] * 3, l = Math.hypot(N[p], N[p + 1], N[p + 2]) || 1; let most = 0;
      for (let down = 0; down <= BELT.long; down += 0.03){
        const x = joints[0] + side * k * (cx + down * Math.tan(BELT.leans)) - P[p], y = joints[1] - k * (cz + down * BELT.ahead) - P[p + 1], z = joints[2] + k * (cy - down) - P[p + 2], r = k * BELT.thick[down > BELT.end ? 1 : 0];
        const out = (x * N[p] + y * N[p + 1] + z * N[p + 2]) / l, aside = Math.sqrt(Math.max(x * x + y * y + z * z - out * out, 0)), w = 1 - Math.min(Math.max((aside - r) / BELT.aside, 0), 1); if (out < -r || out > 0.2) continue;
        most = Math.max(most, (out + Math.sqrt(Math.max(r * r - Math.min(aside, r) ** 2, 0))) * w * w);
      }
      if (most > 0.002){ which.push(i); more.push(most); }
    }
    return [new Int32Array(which), new Float32Array(more)];
  });
}

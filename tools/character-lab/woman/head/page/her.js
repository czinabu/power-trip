// Reads her figure (her.bin from pack.py: a list, then its blocks of numbers) back into what ../stage.js takes
const KIND = { u1: Uint8Array, u2: Uint16Array, u4: Uint32Array, f4: Float32Array };
export async function her(url = './her.bin'){
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(0, true), D = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  const back = ([k, at, size, lo, span], real) => { const a = new KIND[k](b, 4 + n + at, size); if (!real) return a; const f = new Float32Array(size); for (let i = 0; i < size; i++) f[i] = lo + a[i] * span; return f; };
  for (const p of D.parts){ for (const k of ['P', 'N', 'C', 'uv', 'uv1', 'ink', 'w']) if (p[k]) p[k] = back(p[k], true); if (p.w) for (let i = 0; i < p.w.length; i += 4){ const s = p.w[i] + p.w[i + 1] + p.w[i + 2] + p.w[i + 3] || 1; for (let j = 0; j < 4; j++) p.w[i + j] /= s; } p.T = back(p.T); if (p.wi) p.wi = Uint16Array.from(back(p.wi)); }
  for (const L of Object.values(D.moves)) for (const c of L){ c.t = back(c.t, true); c.v = back(c.v, true); } return D;
}

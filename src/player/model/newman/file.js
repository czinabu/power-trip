// POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
// THE NEW MAN'S FILE (public/newman/, written by tools/newman): opened, and its arrays laid out. It is a file of its own beside the page, so only
// who asks for him (?body=new) ever loads it. gzip: 'NMAN', the header's length, the header (JSON), the arrays, each written in the header as
// {a: [type, where, how many, step, table, by]}: with a step the numbers are that many steps, with a table they are places in it; and `by` is how it was
// packed: the bytes in planes, each number the difference from the one `by` places before it (0: itself).

const KIND = { u1: Uint8Array, u2: Uint16Array, u4: Uint32Array, i1: Int8Array, i2: Int16Array, i4: Int32Array, f4: Float32Array };
const RAW = { 1: Uint8Array, 2: Uint16Array, 4: Uint32Array };

function laidOut([type, at, n, step, table, by], bytes, base){
  const K = KIND[type], w = K.BYTES_PER_ELEMENT; let a;
  if (by == null) a = new K(bytes.buffer, bytes.byteOffset + base + at, n);
  else {
    const u = new Uint8Array(n * w), from = base + at;
    for (let b = 0; b < w; b++) for (let i = 0, o = b, p = from + b * n; i < n; i++, o += w) u[o] = bytes[p + i];
    if (by){ const r = new RAW[w](u.buffer); for (let i = 0; i < n; i++){ const e = r[i]; r[i] = (e & 1 ? -(e >>> 1) - 1 : e >>> 1) + (i >= by ? r[i - by] : 0); } }
    a = new K(u.buffer);
  }
  if (!step && !table) return a;
  const out = new Float32Array(n);
  if (table) for (let i = 0; i < n; i++) out[i] = table[a[i]]; else for (let i = 0; i < n; i++) out[i] = a[i] * step;
  return out;
}

export async function openFile(url){
  const got = await fetch(url);
  if (!got.ok) throw new Error(url + ': ' + got.status);
  let b = await got.arrayBuffer();
  if (new Uint8Array(b, 0, 2)[0] === 0x1f) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const bytes = new Uint8Array(b), text = new TextDecoder();
  if (text.decode(bytes.subarray(0, 4)) !== 'NMAN') throw new Error(url + ' is not the new man');   // (a server that answers every address with its page)
  const n = new DataView(b).getUint32(4, true), base = 8 + n;
  const open = v => Array.isArray(v) ? v.map(open) : v && typeof v === 'object' ? (Array.isArray(v.a) ? laidOut(v.a, bytes, base) : Object.fromEntries(Object.entries(v).map(([k, q]) => [k, open(q)]))) : v;
  return open(JSON.parse(text.decode(bytes.subarray(8, 8 + n))));
}

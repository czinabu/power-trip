// The host that shows the live pages serves no .bin file: it answers 415, and a page that works at home stands empty there. So their files of numbers lie beside them as text (as_text.py), and are bytes again here for whoever asks for the .bin
const real = globalThis.fetch;
globalThis.fetch = async (url, ...more) => {
  const name = /^\.\/(\w+)\.bin$/.exec(url)?.[1], got = await (name ? real(`./${name}.json`) : real(url, ...more)); if (!name || !got.ok) return got;
  const s = atob((await got.json()).b), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return new Response(b);
};

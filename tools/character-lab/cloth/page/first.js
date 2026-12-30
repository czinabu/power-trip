// before any of the game's modules load: the one model file they need is in the page, nothing else is asked for
const here = globalThis.fetch.bind(globalThis);
globalThis.fetch = (q, o) => { const u = typeof q === 'string' ? q : q.url; if (/lab-gear\.glb$/.test(u)) return Promise.resolve(new Response(Uint8Array.from(atob(__GEAR__), c => c.charCodeAt(0)))); return /lab-none$/.test(u) ? Promise.reject(new Error('left out')) : here(q, o); };

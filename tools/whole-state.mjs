// THE WHOLE SHAPE FROM THE START, the build's half (src/state.js `whole` says why). Reads the source for every field it ever gives
// the game's three big records (`player.name =`, `G.name +=`, and through a plain other name: `const p = player`, `p.name =`) and
// writes a constructor for each that names them all. Nothing to keep up by hand: a field added tomorrow is found tomorrow.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAst } from 'vite';

const LINE = 'const whole = (name, o) => o;';   // (the line in src/state.js that this replaces)
const ID = '[A-Za-z_$][\\w$]*', SET = '\\s*(?:=(?![=>])|(?:[-+*/%&|^]|\\*\\*|<<|>>>?|&&|\\|\\||\\?\\?)=|\\+\\+|--)';

// what a file calls a record: by its own name (functions are handed `player` under it too; G is somebody else's local in many files, so
// only where it is imported), `import { player as hero } from '../state.js'`, `const p = player`
const plain = (n) => n.replace(/\$/g, '\\$');
function calledHere(src, name, home){
  const names = home || name !== 'G' ? [name] : [];
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"][^'"]*\bstate\.js['"]/g))
    for (const part of m[1].split(',')){ const [a, b] = part.trim().split(/\s+as\s+/); if (a === name) names.push(b || a); }
  for (const n of [...names]) for (const m of src.matchAll(new RegExp(`(?:const|let|var|,)\\s+(${ID})\\s*=\\s*${plain(n)}(?=\\s*[;,\\n])`, 'g'))) names.push(m[1]);
  return [...new Set(names)];
}
export function fieldsGiven(root, name){
  const found = new Set();
  for (const f of readdirSync(root, { recursive: true })){
    if (!f.endsWith('.js')) continue;
    const src = readFileSync(join(root, f), 'utf8'), names = calledHere(src, name, f === 'state.js');
    if (!names.length) continue;
    const N = `(?:${names.map(plain).join('|')})`;
    for (const m of src.matchAll(new RegExp(`(?<![\\w$.])${N}\\.(${ID})${SET}|(?:\\+\\+|--)${N}\\.(${ID})`, 'g'))) found.add(m[1] || m[2]);
    for (const m of src.matchAll(new RegExp(`Object\\.assign\\(${N},\\s*\\{([^{}]*)`, 'g'))) for (const k of m[1].matchAll(new RegExp(`(?:^|,)\\s*(${ID})\\s*(?=[:,]|$)`, 'g'))) found.add(k[1]);
  }
  return found;
}
// the records in state.js: { player: [the fields it starts with, in order] }
export function records(code){
  const out = {}, walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)){ n.forEach(walk); return; }
    if (n.type === 'CallExpression' && n.callee.name === 'whole') out[n.arguments[0].value] = n.arguments[1].properties.map(p => p.key.name ?? p.key.value);
    for (const k in n) if (k !== 'parent') walk(n[k]);
  };
  walk(parseAst(code).body);
  return out;
}
export function wholeState(root){
  return { name: 'whole-state', enforce: 'pre', transform(code, id){
    if (!id.split('?')[0].replace(/\\/g, '/').endsWith('/src/state.js')) return;
    if (!code.includes(LINE)) this.error(`src/state.js no longer has the line "${LINE}", so its records can't be given their whole shape (tools/whole-state.mjs)`);
    const R = records(code), rows = Object.entries(R).map(([name, own]) => {
      const all = [...new Set([...own, ...[...fieldsGiven(root, name)].sort()])].filter(k => /^[A-Za-z_$][\w$]*$/.test(k));
      // (trade: two heroes' records changed over field by field, for state.js tradeRecords)
      return `${JSON.stringify(name)}: class { constructor(o){ ${all.map(k => `this.${k} = undefined;`).join(' ')} Object.assign(this, o); } ` +
        (name === 'player' ? `static fields = ${all.length}; static trade(a, b){ let v; ${all.map(k => `v = a.${k}; a.${k} = b.${k}; b.${k} = v;`).join(' ')} } ` : '') + '}';
    });
    return { code: code.replace(LINE, () => `const SHAPES = { ${rows.join(', ')} }; const whole = (name, o) => new SHAPES[name](o);`), map: null };
  } };
}

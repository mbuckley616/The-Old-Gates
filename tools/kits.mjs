// The catalogue of ready pieces: a picture of every piece of every building kit, drawn by the game, and its row in docs/kits.md.
//
//   node tools/kits.mjs                     draw every sheet into docs/look/kits/ and write the tables of docs/kits.md again
//   node tools/kits.mjs --kit=rooms,farms   draw those sheets only, and write nothing
//   node tools/kits.mjs --out=tests/out/k   the sheets somewhere else, and write nothing
//   node tools/kits.mjs --check             draw nothing: is every piece of every kit in the catalogue?
//
// What a piece is and the one call that draws it are in tools/kits-list.js. All else is found out: its size and what is solid
// by standing it up (tools/kits-page.js), its arguments from the code, who uses it by searching src/world. A kit that gets
// a piece with no line in the list stops this with its name. Only what lies between the two marks in docs/kits.md is written.
import fs from 'node:fs';
import path from 'node:path';
import { root } from './serve.mjs';
import { open } from '../tests/lib/kit.mjs';

const arg = (k) => { const a = process.argv.find((s) => s.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : ''; };
const only = arg('kit') ? arg('kit').split(',') : null, check = process.argv.includes('--check'), whole = !only && !check && !arg('out');
const DOC = path.join(root, 'docs', 'kits.md'), OUT = path.resolve(root, arg('out') || (only ? 'tests/out/kits' : 'docs/look/kits')), WORLD = path.join(root, 'src', 'world');
const MOST = 390 * 1024, MARKS = ['<!-- kits: written by tools/kits.mjs from here -->', '<!-- kits: to here -->'];

// files of the kits that have no sheet, and why
const NO_SHEET = {
  'kit.js': 'the pen all the others draw with (`Mesher`: box, drum, log, roof, gable, cloth, quad, tri) and the surfaces (`SURF`)',
  'roomkit.js': 'what makes a room a room: light, doors, the way in and out. Nothing to stand in it',
  'ironhaven-garrison-kit.js': 'a frame, colours and rolls for the walls and the barracks',
  'coast-guards-kit.js': 'the guards’ bodies and arms: people, not places', 'ironhaven-guards-kit.js': 'the same, for Ironhaven',
  'coast-rooms-palace-kitchen.js': 'not a kit: the palace’s kitchen, which has the letters in its name',
  'ironhaven-kit-house.js': 'the inside of `ironhaven-kit.js`', 'coast-kit-house.js': 'the inside of `coast-kit.js`', 'coast-kit-mat.js': 'the same: its surfaces', 'coast-kit-quarter.js': 'the same: its streets',
  'coast-kit-bits.js': 'the same: windows, doors, arcades, balconies, awnings, signs, vines. Parts of a house’s front, that only a house can carry',
  'mark-kit-house.js': 'the inside of `mark-kit.js`', 'mark-kit-mat.js': 'the same: its surfaces',
};

const files = fs.readdirSync(WORLD).filter((f) => f.endsWith('.js')), text = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(WORLD, f), 'utf8')]));
const isKit = (f) => /kit.*\.js$/.test(f) && f !== 'coast-rooms-palace-kitchen.js' || ['ironhaven-rooms-joinery.js', 'coast-rooms-lane.js', 'coast-rooms-port-home.js'].includes(f);   // (the last two are rooms’ files that lend)
const region = (f) => (/^coast/.test(f) ? 'Coast' : /^(ironhaven|embers)/.test(f) ? 'Ironhaven' : /^mark/.test(f) ? 'Mark' : /^(sea|fog|ship|hull|wreck|boarding|sinking|deckway|crew)/.test(f) ? 'sea' : 'vale');
const imports = (f) => [...text[f].matchAll(/(?:from|import\()\s*'\.\/([\w.-]+)'/g)].map((m) => m[1]).filter((g) => text[g]);
const bare = Object.fromEntries(files.map((f) => [f, text[f].replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^import [^;]*;/gm, '').replace(/^\s*\/\/.*$/gm, '')])), by = Object.fromEntries(files.map((f) => [f, imports(f)]));

const t0 = Date.now(), game = await open({ width: 640, height: 480 }); let failed = [];
try {
  await game.title(); await game.page.evaluate(() => { G.manual = true; G.testing = true; G.noDraw = true; });   // the title's own scene stands still, or it takes all the time there is
  console.log(`the game is up, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  await game.page.addScriptTag({ type: 'module', url: '/tools/kits-page.js' }); await game.page.waitForFunction(() => window.kitSheets, null, { timeout: 60000 });
  // what each file gives, asked of the file itself: its exports, its class's own calls, and how each is called
  const kits = await game.page.evaluate(async () => {
    const sig = (f) => { const s = Function.prototype.toString.call(f); let i = s.indexOf('('), n = 0, j = i; for (; j < s.length; j++) { if ('([{'.includes(s[j])) n++; else if (')]}'.includes(s[j]) && --n === 0) break; } return /^(async\s*)?[\w$]+\s*=>/.test(s) ? '(' + s.split('=>')[0].trim() + ')' : s.slice(i, j + 1).replace(/\s*\/\*.*?\*\//g, ''); };
    const out = []; for (const k of window.kitList()) {
      const M = await import('/src/world/' + k.file), names = {}, calls = {}, own = {};
      for (const n of Object.keys(M)) if (n !== k.cls) { names[n] = 1; if (typeof M[n] === 'function' && !/^class/.test(M[n].toString())) calls[n] = sig(M[n]); }
      if (M.THINGS) { delete names.THINGS; for (const n in M.THINGS) { const as = k.cls || k.id !== 'farms' ? n : 'THINGS.' + n; names[as] = 1; calls[as] = sig(M.THINGS[n]); } }
      if (k.cls) { const P = M[k.cls].prototype; for (const n of Object.getOwnPropertyNames(P)) if (n !== 'constructor') { names[n] = own[n] = 1; const d = Object.getOwnPropertyDescriptor(P, n); if (typeof d.value === 'function') calls[n] = sig(d.value); } for (let Q = Object.getPrototypeOf(P); Q && Q !== Object.prototype; Q = Object.getPrototypeOf(Q)) for (const n of Object.getOwnPropertyNames(Q)) { const d = Object.getOwnPropertyDescriptor(Q, n); if (!calls[n] && typeof d.value === 'function' && n !== 'constructor') { calls[n] = sig(d.value); own[n] = 1; } } }
      out.push({ ...k, names: Object.keys(names), calls, methods: own });
    } return out;
  });
  const base = (n) => n.split(/[ ,]/)[0];
  for (const f of files) if (isKit(f) && !kits.some((k) => k.file === f) && !NO_SHEET[f]) failed.push(`${f}: a kit that is not in the catalogue`);
  for (const k of kits) { const has = new Set([...k.pieces.map(base), ...k.left.flatMap(([n]) => n.split(' '))]); for (const n of k.names) if (!has.has(n)) failed.push(`${k.file}: ${n}: neither a row nor left out with a reason`); for (const n of has) if (!k.call && !k.names.includes(n) && !k.calls[n] && !(k.left.some(([l]) => l.split(' ').includes(n)))) failed.push(`${k.file}: ${n}: in the catalogue, and not in the kit`); }

  // who uses it: the files that reach the kit (or a kit that adds to it, unless that one has its own), by region
  const reach = (k, name) => {
    const own = files.filter((f) => !isKit(f) && by[f].includes(k.file)), set = new Set(own);
    if (k.methods[name]) { for (const f of own) for (const g of by[f]) if (!isKit(g) && region(g) === region(f) && !/^(kit|roomkit)/.test(g)) set.add(g); for (const d of kits) if (d.over === k.id && !(d.cls && d.names.includes(name))) for (const f of reach(d, name)) set.add(f); } else for (const f of files) if (f !== k.file && by[f].includes(k.file)) set.add(f);
    return set;
  };
  const users = (k, piece) => {
    const n = base(piece), word = n.replace('THINGS.', ''), of = (piece.match(/^house, (\w+)/) || [])[1], re = k.id === 'mark-things' ? new RegExp(`['"]${word}['"]`) : of ? new RegExp(`['"]${of}['"]`) : new RegExp(k.methods[n] ? `\\.${word}\\(` : n !== word ? `\\b${word}\\b` : `(?<![.\\w'-])${word}\\b(?![:'])`);
    const where = k.id === 'mark-things' ? files.filter((f) => /^mark-/.test(f) && f !== k.file) : reach(k, n), count = {}; for (const f of where) if (re.test(bare[f])) count[region(f)] = (count[region(f)] || 0) + 1;
    return Object.entries(count).sort((a, b) => b[1] - a[1]).map(([r, c]) => `${r} ${c}`).join(', ') || ((bare[k.file].match(new RegExp(`\\b${word}\\(`, 'g')) || []).length > 1 ? 'only inside its own kit' : 'nobody yet');
  };

  if (!check) {
    fs.mkdirSync(OUT, { recursive: true }); const tables = [], drew = [];
    for (const k of kits.filter((q) => !only || only.includes(q.id))) {
      const t = Date.now(), r = await game.page.evaluate(([id, most]) => window.kitSheets(id, most), [k.id, MOST]); failed.push(...r.bad);
      const names = r.sheets.map((url, i) => { const name = k.id + (r.sheets.length > 1 ? '-' + (i + 1) : '') + '.jpg', data = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, name), data); drew.push(name); if (data.length > 400 * 1024) failed.push(`${name}: ${Math.round(data.length / 1024)} KB`); return name; });
      console.log(`${k.id.padEnd(18)} ${String(r.rows.length).padStart(2)} pieces  ${names.join(' ')}  ${((Date.now() - t) / 1000).toFixed(1)} s`);
      const drawn = (p) => `${p.size}${p.call ? `<br>\`${bar(p.call)}\`` : ''}${p.up ? `<br>from ${p.up[0]} up to ${p.up[1]}` : ''}${p.off ? `<br>z ${p.off[0]} to ${p.off[1]}` : ''}`;
      const bar = (s) => s.replace(/\|/g, '\\|');
      tables.push(`### ${k.title}\n${k.what}\n\n\`src/world/${k.file}\`${k.cls ? `, class \`${k.cls}\`` : ''}${k.over ? `, over *${kits.find((q) => q.id === k.over).title}*` : ''} · ${names.map((n, i) => `[the sheet${names.length > 1 ? ' ' + (i + 1) : ''}](look/kits/${n})`).join(', ')}\n\n\`\`\`js\n${k.begin}\n\`\`\`\n\n| Piece | What it is | Across × deep × high (m) | Solid | Used in |\n|---|---|---|---|---|\n${r.rows.map((p) => { const n = base(p.name), extra = p.name.slice(n.length); if (k.call) return `| \`${k.call.replace('$', p.name.replace('house, ', ''))}\` | ${p.what} | ${drawn(p)} | ${p.solid} | ${users(k, p.name)} |`; return `| \`${n}${bar(k.calls[n] || '')}\`${extra && !/^, (\w+: |[a-z]+$)/.test(extra) ? extra : extra ? ` *${extra.slice(2)}*` : ''} | ${p.what} | ${drawn(p)} | ${p.solid} | ${users(k, p.name)} |`; }).join('\n')}\n\n${k.left.length ? 'Left out: ' + k.left.map(([n, why]) => `${n.split(' ').map((x) => '`' + x + '`').join(' ')} (${why})`).join('; ') + '.\n' : ''}`);
    }
    if (whole && !failed.length) {
      for (const f of fs.readdirSync(OUT)) if (f.endsWith('.jpg') && !drew.includes(f)) fs.unlinkSync(path.join(OUT, f));   // a sheet no kit has any more
      const doc = fs.existsSync(DOC) ? fs.readFileSync(DOC, 'utf8') : MARKS.join('\n'), a = doc.indexOf(MARKS[0]), b = doc.indexOf(MARKS[1]); if (a < 0 || b < a) throw new Error('docs/kits.md has lost its two marks');
      const files0 = `### Kit files with no sheet\n${Object.entries(NO_SHEET).map(([f, why]) => `- \`${f}\`: ${why}.`).join('\n')}\n`;
      fs.writeFileSync(DOC, doc.slice(0, a + MARKS[0].length) + '\n\n' + tables.join('\n') + '\n' + files0 + '\n' + doc.slice(b)); console.log('docs/kits.md written');
    }
  }
  const n = kits.reduce((s, k) => s + k.pieces.length, 0); console.log(`${kits.length} kits, ${n} pieces, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
} catch (e) { failed.push(String(e && e.message || e).slice(0, 600)); } finally { await game.close(); }
if (failed.length) { console.log(failed.map((f) => 'FAIL ' + f).join('\n')); console.log('docs/kits.md was not written'); }
process.exit(failed.length ? 1 : 0);

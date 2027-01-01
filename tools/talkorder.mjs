// Every conversation in the game, read cold (Session 4052; Michael, 29 Dec 2026: "dialog anticipates a specific order of choices to be selected").
//
//   node tools/talkorder.mjs                 every one of them
//   node tools/talkorder.mjs dunstan wat     those whose name or file has one of these words in it
//   node tools/talkorder.mjs --from <file>   from a print of tools/control-room/talk.mjs made before: that takes the minute, not this
//
// A player may take a talk in any order there is, leave it, and come back. So over each line stands what is CERTAIN by then: what was said or picked on every way that
// leads to it in this one talk, and the conditions that must hold. Whatever is not in that list may never have been heard. Read the line as one who knows only the list:
// whose is *him*, what is *it*, who said there was a cloth? It judges nothing. How to mend: a condition first, then a name for a pronoun, and a new line last.
// Under a line that leads nowhere on it says whether the list comes back (Session 4165); beside any other stand the questions of the lists before it, which are not printed.
// The trees and their conditions in plain words are those of the Dialog tab; a new file of talk is added there (tools/control-room/talk.mjs).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2), f = args.indexOf('--from'), file = f >= 0 ? args.splice(f, 2)[1] : null, want = args.map((a) => a.toLowerCase());
const text = file ? fs.readFileSync(file, 'utf8') : execFileSync(process.execPath, [fileURLToPath(new URL('./control-room/talk.mjs', import.meta.url))], { encoding: 'utf8', maxBuffer: 1 << 27, stdio: ['ignore', 'pipe', 'ignore'] });
const docs = JSON.parse(text);

/* what is certain at each node: the same on every way in, worked out until it stops changing */
export function certain(t) {
  const IN = {}, meet = (n, set) => { if (!t.nodes[n]) return false; const old = IN[n]; if (!old) { IN[n] = set; return true; } const now = old.filter((x) => set.includes(x)); if (now.length === old.length) return false; IN[n] = now; return true; };
  const todo = []; for (const s of t.starts || []) if (meet(s.to, [`(${s.when || 'always'})`])) todo.push(s.to);
  while (todo.length) {
    const n = todo.shift(), x = t.nodes[n], here = IN[n].includes(`[${n}]`) ? IN[n] : [...IN[n], `[${n}]`];
    for (const o of x.opts || []) { const more = [`“${o.label}”`, ...(o.when ? [`(${o.when})`] : [])].filter((q) => !here.includes(q)); if (o.to && meet(o.to, [...here, ...more])) todo.push(o.to); }
  }
  return IN;
}
const flat = (s) => String(s).replace(/\s*\n\s*/g, ' / ');
for (const [path, t] of Object.entries(docs).sort((a, b) => (a[1].order || 0) - (b[1].order || 0))) {
  if (!t.nodes || (want.length && !want.some((w) => (path + ' ' + t.name).toLowerCase().includes(w)))) continue;
  const IN = certain(t); console.log(`\n==== ${t.name} · ${t.title || ''} · ${t.src || path}`);
  for (const n in t.nodes) {
    const x = t.nodes[n]; console.log(`[${n}] ${IN[n] ? 'certain: ' + IN[n].join(' ') : 'NOTHING LEADS HERE'}`);
    for (const r of x.tell || []) console.log(`   *${flat(r.text)}*${r.when ? `  (${r.when})` : ''}`);
    for (const r of x.say) console.log(`   ${flat(r.text)}${r.when && r.when !== 'New' ? `  (${r.when})` : ''}`);
    if (x.does && x.does.length) console.log(`     does: ${x.does.join('; ')}`);
    for (const o of x.opts || []) console.log(`   > ${o.label} → ${o.to || 'ends'}${o.when ? `  (${o.when})` : ''}${o.does && o.does.length ? `  {${o.does.join('; ')}}` : ''}`);
    if (x.back !== undefined) console.log(x.back ? '     (and the list it was asked from comes back)' : '     (and the talk ends)');
  }
}

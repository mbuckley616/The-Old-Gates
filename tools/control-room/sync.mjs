// The control room's facts, read from the repository: the build, the jump-ins and the plan by stage.
//
//   node tools/control-room/sync.mjs                 prints them as JSON, one key a document path
//   node tools/control-room/sync.mjs --ref origin/main    reads the files at that commit, not the working copy
//
// The page (tools/control-room/index.html, published as an artifact) cannot read GitHub: whoever fills it in writes
// these documents into its database, whole, and writes by hand only what a person must judge (README.md beside this).
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const at = process.argv.indexOf('--ref');
const ref = at > 0 ? process.argv[at + 1] : '';
const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8' });
const read = (file) => (ref ? git('show', `${ref}:${file}`) : readFileSync(path.join(root, file), 'utf8')).replace(/\r\n/g, '\n');
const SITE = 'https://mbuckley616.github.io/The-Old-Gates/';

// The build: the tag the stamp workflow writes into index.html, and when that commit landed.
function build() {
  const tag = (/<span id="build"[^>]*>build (s\d+)<\/span>/.exec(read('index.html')) || [])[1] || '';
  let when = '', commit = '';
  try { [commit, when] = git('log', '-1', '--format=%h %cI', ref || 'HEAD', '--', 'index.html').trim().split(' '); } catch (e) { /* no git: leave them empty */ }
  return { tag, commit, at: when ? new Date(when).toISOString() : '', url: SITE };
}

// The jump-ins: id, name and the line that says what each sets up.
function jumps() {
  const src = read('src/game/jumps.js'), list = [];
  const re = /^\s+'?([a-z][a-z0-9-]*)'?: \{ name: '([^']+)', what: '([^']+)'/gm;
  for (let m; (m = re.exec(src));) list.push({ id: m[1], name: m[2], what: m[3] });
  /* and the jumps made from a table of [name, what] by id (the four tors, `TOR_JUMPS`; Session 3438) */
  const rows = /^\s+'([a-z][a-z0-9-]*)': \['([^']+)', '([^']+)'\]/gm;
  for (let m; (m = rows.exec(src));) if (!list.some((j) => j.id === m[1])) list.push({ id: m[1], name: m[2], what: m[3] });
  return { list };
}

// The plan: a stage for each "### Stage N" of the backlog's section 6, its line of the trajectory table, and its items.
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const plain = (s) => s.replace(/~~/g, '').replace(/\*\*/g, '').replace(/`/g, '').replace(/\s+/g, ' ').trim();
function stages() {
  const lines = read('docs/backlog.md').split('\n'), table = {}, out = {};
  for (const l of lines) {
    const m = /^\| \*\*(\d+)(?: on)?\. ([^*]+)\*\* \| (.+?) \| (.+?) \|\s*$/.exec(l);
    if (m) table[m[1]] = { gains: cap(plain(m[3])), doneWhen: cap(plain(m[4]).replace(/^milestone: [^.]+\. /, '').replace(/\.$/, '')) };
  }
  let cur = null;
  const close = () => { if (cur && cur.item) { cur.items.push(item(cur.item)); cur.item = null; } };
  for (const l of lines) {
    const head = /^### Stage (\d+)(?: on)? — (.+)$/.exec(l);
    if (head) { close(); cur = out['stages/s' + head[1]] = { n: +head[1], title: head[2].trim(), ...(table[head[1]] || {}), items: [], item: null }; continue; }
    if (/^##+ /.test(l)) { close(); cur = null; continue; }
    if (!cur) continue;
    if (/^- (~~)?\*\*\d+\.\d+ /.test(l)) { close(); cur.item = l; } else if (cur.item && l.startsWith('  ')) cur.item += ' ' + l.trim();
  }
  close();
  let first = true;
  for (const s of Object.values(out)) {
    delete s.item;
    const done = s.items.filter((i) => i.status === 'done').length;
    s.status = s.items.length && done === s.items.length ? 'done' : done || first ? 'now' : 'later';
    if (s.status !== 'done' && !done) first = false;
  }
  return out;
}
function item(text) {
  const m = /^- (~~)?\*\*(\d+\.\d+) ([^*]+?)[.,]?\*\*(.*)$/.exec(text);
  const struck = !!m[1], rest = m[4];
  const lanes = [...rest.matchAll(/\[([a-zA-Z]+)\]/g)].map((x) => x[1].toLowerCase()).slice(0, 4);
  const was = /~~ — done, (Session \d+|[^:.(]+)/.exec(rest);
  const body = plain(rest.replace(/\[[a-zA-Z]+\]/g, '').replace(/\(local\)/g, ''));
  const first = (/^(.+?\.)(\s|$)/.exec(body) || [])[1] || '';
  const note = struck ? (was ? 'Done, ' + was[1].trim() : 'Done') : first.length > 12 && first.length <= 170 ? first.replace(/\.$/, '') : '';
  return { id: m[2], title: plain(m[3]).replace(/:$/, ''), lanes, status: struck ? 'done' : 'open', note: cap(note) };
}

const docs = { 'meta/build': build(), 'meta/jumps': jumps(), ...stages() };
process.stdout.write(JSON.stringify(docs, null, 1) + '\n');

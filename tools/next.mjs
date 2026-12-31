// The first thing a run does, before it opens a page (Session 4135; Michael, 31 Dec 2026: "That should be the first check.").
//   node tools/next.mjs <role>           the brief this role would take, or the word `nothing`
//   node tools/next.mjs <role> --take    the same, and takes it: pushes the branch auto/<role>-<number> and checks it out
//   node tools/next.mjs --check          are the briefs on disk well made?
//   node tools/next.mjs --number         the next free session number
//   node tools/next.mjs --queue          the queue as the control room's document meta/queue
// The queue is one small file a brief, docs/ops/queue/<number>-<name>.md, read from origin/main; docs/team/run.md says what is in one and who
// moves it. Nothing is written down to say that a brief is taken: its branch says it. No model, no package, a few seconds.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), Q = 'docs/ops/queue', MAIN = 'refs/remotes/origin/main';
const ROLES = ['places', 'people', 'rules', 'finisher', 'quests', 'tester', 'writers'], ALONE = ['producer', 'critic'];
const STOPPED = 3 * 3600;   /* a taken brief with no push for three hours was taken by a run that has died */
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).trim();
const quiet = (...a) => { try { return git(...a); } catch { return ''; } };
const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
const end = (s, code = 0) => { console.log(s); process.exit(code); };

function parse(name, text) {
  const m = /^(\d{4})-[\w-]+\.md$/.exec(name), h = /^---\n([\s\S]*?)\n---\n/.exec(text.replace(/\r\n/g, '\n')), b = { name, n: m ? m[1] : '', bad: [] };
  if (!m) b.bad.push('its name is not <four figures>-<name>.md'); if (!h) { b.bad.push('it has no head between two lines of ---'); return b; }
  for (const l of h[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) b[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  b.text = text.replace(/\r\n/g, '\n').slice(h[0].length).trim(); b.title = (/^# (.+)$/m.exec(b.text) || [, name])[1];
  b.order = Number(b.order); b.needs = (b.needs || '').split(',').map((s) => s.trim()).filter(Boolean);
  b.paths = (b.files || '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => ({ p: s.replace(/\+$/, ''), add: s.endsWith('+') }));
  if (!ROLES.includes(b.role)) b.bad.push('role is not one of ' + ROLES.join(', ')); if (!Number.isFinite(b.order)) b.bad.push('order is not a number');
  if (!b.files) b.bad.push('no files'); if (!b.from) b.bad.push('no from: whose word it is');
  for (const w of ['Done when', 'Read']) if (!new RegExp('^\\*\\*' + w + '[.:]', 'm').test(b.text)) b.bad.push('no **' + w + '.**');
  return b;
}
const onDisk = (d) => { const p = path.join(ROOT, d); return fs.existsSync(p) ? fs.readdirSync(p).filter((f) => f.endsWith('.md') && f !== 'README.md') : []; };
const onMain = (d) => lines(quiet('ls-tree', '--name-only', MAIN, d + '/')).filter((f) => f.endsWith('.md') && !f.endsWith('/README.md')).map((f) => f.slice(d.length + 1));

/* two briefs clash when one of them has a file for itself that the other touches. A file marked + is one that each adds a line to */
const under = (a, b) => /[*/]$/.test(a) && b.startsWith(a.replace(/\*$/, '')), within = (a, b) => a === b || under(a, b) || under(b, a);   /* a folder, src/actors/, or a family, src/actors/titan* */
export const clash = (a, b) => { for (const x of a.paths) for (const y of b.paths) if (!(x.add && y.add) && within(x.p, y.p)) return x.p.length > y.p.length ? x.p : y.p; return ''; };

function number() {
  const all = [...onDisk('docs/devlog'), ...onMain('docs/devlog'), ...['', '/done', '/closed'].flatMap((d) => [...onDisk(Q + d), ...onMain(Q + d)])].map((f) => parseInt(f, 10));
  const heads = lines(quiet('ls-remote', '--heads', 'origin', 'refs/heads/claude/*', ...ROLES.map((r) => `refs/heads/auto/${r}-*`))).map((l) => Number((/-(4\d{3}|[5-9]\d{3})$/.exec(l) || [])[1]));
  return Math.max(...[...all, ...heads].filter(Number.isFinite)) + 1;
}

function queue() {
  const now = Math.floor(Date.now() / 1000), all = onMain(Q).map((f) => parse(f, git('show', `${MAIN}:${Q}/${f}`))).filter((b) => !b.bad.length).sort((a, b) => a.order - b.order || a.n - b.n);
  const heads = new Set(lines(git('ls-remote', '--heads', 'origin', ...ROLES.map((r) => `refs/heads/auto/${r}-*`))).map((l) => l.split(/\s+/)[1].replace('refs/heads/', '')));
  for (const b of all) {
    b.branch = `auto/${b.role}-${b.n}`; b.state = 'ready';
    if (heads.has(b.branch)) {
      git('fetch', '-q', '--no-tags', 'origin', `+refs/heads/${b.branch}:refs/remotes/origin/${b.branch}`);
      b.age = now - Number(git('log', '-1', '--format=%ct', `refs/remotes/origin/${b.branch}`));
      const built = !lines(quiet('ls-tree', '--name-only', `refs/remotes/origin/${b.branch}`, `${Q}/${b.name}`)).length;
      b.state = built ? 'built' : b.age < STOPPED ? 'taken' : 'stopped';
    }
  }
  const left = new Set(all.map((b) => b.n)), held = all.filter((b) => b.state !== 'ready');
  for (const b of all) if (b.state === 'ready') {
    const n = b.needs.filter((k) => left.has(k)), c = held.map((h) => [h, clash(b, h)]).find((x) => x[1]);
    b.why = b.waits ? 'waits for ' + b.waits : n.length ? 'needs ' + n.join(', ') : c ? `${c[1]} is with ${c[0].n}` : ''; if (b.why) b.state = 'waiting';
  }
  return all;
}

function take(b) {
  const who = '\n\nCo-Authored-By: Claude <noreply@anthropic.com>', from = b.state === 'stopped' ? `refs/remotes/origin/${b.branch}` : MAIN;
  const sha = git('commit-tree', `${from}^{tree}`, '-p', from, '-m', `${b.state === 'stopped' ? 'Take up again' : 'Take'} ${b.n}: ${b.title}${who}`);
  try { git('push', '-q', 'origin', `${sha}:refs/heads/${b.branch}`); } catch { return false; }   /* another run was first: its branch is not an ancestor of this */
  git('fetch', '-q', '--no-tags', 'origin', `+refs/heads/${b.branch}:refs/remotes/origin/${b.branch}`);
  if (quiet('rev-parse', '--verify', '-q', `refs/heads/${b.branch}`)) { git('checkout', '-q', b.branch); git('merge', '-q', '--ff-only', `origin/${b.branch}`); } else git('checkout', '-q', '-b', b.branch, `origin/${b.branch}`);
  return true;
}
const freeze = () => { try { return execFileSync('gh', ['issue', 'list', '--state', 'open', '--search', 'FREEZE: in:title', '--json', 'number,title,body', '-q', '.[] | "#\\(.number) \\(.title) " + ((.body // "") | split("\\n") | map(select(startswith("Paths:"))) | join(" "))'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000 }).trim(); } catch { return ''; } };

function builder(role, taking) {
  for (let go = 0; go < 4; go++) {
    const mine = queue().filter((b) => b.role === role), busy = mine.find((b) => b.state === 'taken'); if (busy) end(`nothing: another run of this role is on ${busy.n}`);
    const b = mine.find((x) => x.state === 'stopped') || mine.find((x) => x.state === 'ready');
    if (!b) end(`nothing${mine.length ? ': ' + mine.map((x) => `${x.n} ${x.state === 'built' ? 'is built and waits to land' : x.why}`).join('; ') : ''}`);
    if (taking && !take(b)) continue;
    const f = freeze();
    end([`BRIEF ${b.n}, ${b.state === 'stopped' ? 'begun by a run that stopped: read its commits and go on from them' : 'new'}`, `Branch: ${b.branch}${taking ? ' (yours, checked out)' : ' (not taken: add --take)'}`,
      `Files: ${b.files}`, `From: ${b.from}`, ...(f ? ['Frozen now, touch none of it: ' + f] : []), '', b.text].join('\n'));
  }
  end('nothing: each brief was taken by another run first');
}

function critic() {
  const last = onMain('docs/reports').sort().pop(), head = last ? git('show', `${MAIN}:docs/reports/${last}`) : '', to = Number((/read to Session (\d+)/i.exec(head) || [, 0])[1]);
  const since = onMain('docs/devlog').filter((f) => parseInt(f, 10) > to).sort(), seen = [];
  for (const f of since.slice(-120)) { const t = git('show', `${MAIN}:docs/devlog/${f}`), eyes = t.split(/^### Needs eyes/m)[1] || ''; if (/jump/i.test(eyes)) seen.push(((/^## .*$/m.exec(t) || [f])[0]).replace(/^## v80 — /, '').slice(0, 130)); }
  if (!seen.length) end(`nothing: no session since your last report (${last || 'none'}, read to ${to}) left something to look at`);
  end([`REPORT: ${since.length} sessions since ${last || 'the start'} (read to ${to}); ${seen.length}${since.length > 120 ? ' of the newest 120' : ''} left something to look at. The newest:`, ...seen.slice(-40).reverse()].join('\n'));
}

function producer() {
  const all = queue(), by = (s) => all.filter((b) => b.state === s), say = (b) => `  ${b.n} ${b.role}: ${b.title}`, out = [], done = onMain(Q + '/done');
  if (done.length) out.push('LANDED, yours to check against his words:', ...done.map((f) => '  ' + f));
  if (by('stopped').length) out.push('STOPPED for three hours or more (the role takes it up again at its next run):', ...by('stopped').map(say));
  if (by('built').length) out.push('BUILT, waiting to land (red, on hold, or in the checks):', ...by('built').map((b) => `${say(b)}, last push ${Math.round(b.age / 360) / 10} h ago`));
  if (by('taken').length) out.push('BEING BUILT:', ...by('taken').map(say));
  if (by('waiting').length) out.push('WAITING:', ...by('waiting').map((b) => `${say(b)} (${b.why})`));
  out.push('READY for each role: ' + ROLES.map((r) => `${r} ${all.filter((b) => b.role === r && b.state === 'ready').length}`).join(', '), `Next free number: ${number()}`);
  out.push('', `This is what the repository knows. ${done.length || by('stopped').length ? '' : 'Nothing has landed for you to check. '}His desk it cannot see: read it now, as docs/team/producer.md says.`); end(out.join('\n'));
}

function shown() {   /* a row a brief: what is made, who has it, how far it is, and the words of his it came from */
  const words = (b) => ((/^\*\*His words\.\*\* ([\s\S]*?)\n\*\*/m.exec(b.text || '') || [, ''])[1]).replace(/`/g, '').replace(/\s+/g, ' ').slice(0, 260), row = (b, state) => ({ n: b.n, role: b.role, title: b.title, state, ...(b.why ? { why: b.why } : {}), words: words(b), from: (b.from || '').replace(/`|\s*\([^)]*\)/g, '') });
  const from = (d) => onMain(Q + d).sort().slice(-15).map((f) => parse(f, git('show', `${MAIN}:${Q}${d}/${f}`))), S = { ready: 'next', waiting: 'waiting', taken: 'building', stopped: 'building', built: 'landing' };
  end(JSON.stringify({ at: new Date().toISOString(), rows: [...queue().map((b) => row(b, S[b.state])), ...from('/done').map((b) => row(b, 'landed')), ...from('/closed').map((b) => row(b, 'checked'))] }));
}

const role = process.argv[2], taking = process.argv.includes('--take');
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (role === '--check') {
    const all = ['', '/done', '/closed'].flatMap((d) => onDisk(Q + d).map((f) => ({ d, b: parse(f, fs.readFileSync(path.join(ROOT, Q + d, f), 'utf8')) }))), twice = all.filter((x, i) => all.findIndex((y) => y.b.n === x.b.n) !== i);
    const bad = [...all.filter((x) => x.b.bad.length).map((x) => `${x.b.name}: ${x.b.bad.join('; ')}`), ...twice.map((x) => `${x.b.name}: its number is used twice`), ...[...ROLES, ...ALONE].filter((r) => !fs.existsSync(path.join(ROOT, 'docs/team', r + '.md'))).map((r) => `docs/team/${r}.md is missing`)];
    end(bad.length ? bad.join('\n') : `${all.length} briefs, all well made`, bad.length ? 1 : 0);
  }
  if (!['--number', '--queue'].includes(role) && ![...ROLES, ...ALONE].includes(role)) end('usage: node tools/next.mjs <' + [...ROLES, ...ALONE].join('|') + '> [--take]', 2);
  try { git('fetch', '-q', '--no-tags', 'origin', `+refs/heads/main:${MAIN}`); } catch (e) { end('CANNOT TELL: origin could not be read (' + String(e.stderr || e.message).trim().split('\n')[0] + '). This is not the same as nothing: say so and end.', 3); }
  if (role === '--number') end(String(number())); if (role === '--queue') shown(); if (role === 'producer') producer(); if (role === 'critic') critic(); builder(role, taking);
}

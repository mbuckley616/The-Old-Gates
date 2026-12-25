// The test runner.
//   node tests/run.mjs                 every suite (tests/*.test.mjs), one after another
//   node tests/run.mjs smoke saves     the named ones
//   node tests/run.mjs --parse         no browser: every module of the game, the tools and the tests is syntax-checked
//   node tests/run.mjs --plan --base=SHA [--github-output]   what a pull request needs: 'none' when it changes only docs/,
//                                      and every suite there is, as a JSON list (check.yml runs one job for each)
//   --no-retry                         a failed suite is not run a second time
// A suite that fails is run once more: if the retry passes it is called FLAKY (a warning, and still a bug to fix); a suite
// that fails twice is red. This file and tests/lib/ are the harness: a pull request that changes them waits for Michael.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
const args = process.argv.slice(2), flag = (k) => args.includes(`--${k}`);
const value = (k) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : undefined; };

const walk = (dir, out = []) => {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) { if (f.name !== 'tmp' && f.name !== 'out') walk(p, out); } else if (/\.m?js$/.test(f.name)) out.push(p);
  }
  return out;
};

const all = fs.readdirSync(here).filter((f) => f.endsWith('.test.mjs')).map((f) => f.slice(0, -9)).sort();

if (flag('plan')) {
  const base = value('base');
  let mode = 'all', why = 'no base to compare with';
  if (base) {
    const changed = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
    const docs = changed.length > 0 && changed.every((f) => f.startsWith('docs/'));
    mode = docs ? 'none' : 'all'; why = docs ? 'only docs/ changed' : `${changed.length} files changed`;
  }
  console.log(`${mode}: ${why}; suites: ${all.join(', ')}`);
  if (flag('github-output') && process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `mode=${mode}\nsuites=${JSON.stringify(all)}\n`);
  process.exit(0);
}

if (flag('parse')) {
  const files = [...walk(path.join(root, 'src')), ...walk(path.join(root, 'tools')), ...walk(here)];
  let bad = 0;
  for (const f of files) {
    const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
    if (r.status !== 0) { bad++; console.log(`FAIL ${path.relative(root, f)}\n${(r.stderr || '').trim()}`); }
  }
  console.log(bad ? `${bad} of ${files.length} files do not parse` : `${files.length} files parse`);
  process.exit(bad ? 1 : 0);
}

const named = args.filter((a) => !a.startsWith('--'));
const unknown = named.filter((n) => !all.includes(n));
if (unknown.length) { console.error(`no such suite: ${unknown.join(', ')} (there are: ${all.join(', ')})`); process.exit(2); }
const suites = named.length ? named : all;
if (!suites.length) { console.error('no suites found'); process.exit(2); }

const run = (name) => {
  const t = Date.now(), r = spawnSync(process.execPath, [path.join(here, `${name}.test.mjs`)], { stdio: 'inherit', timeout: 15 * 60 * 1000 });
  return { ok: r.status === 0, secs: Math.round((Date.now() - t) / 1000) };
};

const red = [], flaky = [];
for (const name of suites) {
  console.log(`\n=== ${name}`);
  let r = run(name);
  if (!r.ok && !flag('no-retry')) {
    console.log(`--- ${name} failed after ${r.secs} s; once more`);
    r = run(name);
    if (r.ok) flaky.push(name);
  }
  if (!r.ok) red.push(name);
  console.log(`--- ${name}: ${r.ok ? 'passed' : 'FAILED'} in ${r.secs} s`);
}

fs.mkdirSync(path.join(here, 'out'), { recursive: true });
fs.writeFileSync(path.join(here, 'out', 'flaky.txt'), flaky.join('\n') + (flaky.length ? '\n' : ''));
for (const name of flaky) console.log(`${process.env.GITHUB_ACTIONS ? '::warning::' : ''}FLAKY ${name}: failed, then passed on the retry`);
console.log(`\n${suites.length - red.length} of ${suites.length} suites passed${red.length ? `; red: ${red.join(', ')}` : ''}${flaky.length ? `; flaky: ${flaky.join(', ')}` : ''}`);
process.exit(red.length ? 1 : 0);

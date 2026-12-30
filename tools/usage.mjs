// What a session cost, read from its own transcript on this machine. No model is asked anything: it only adds up.
//   node tools/usage.mjs                    this folder's newest session, one line, to paste into the pull request and the devlog's Verified
//   node tools/usage.mjs a.jsonl b.jsonl    those transcripts, a line each and a total
//   --json                                  the same as JSON, one object a line
// `average` and `peak` are how much context a call carried. The dollars are what the API would charge, a yardstick for comparing sessions and
// not a bill: they do not move when a plan's limits are weighted differently for a while, which the weekly meter does. Session 4113.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';

// $ a million tokens: input, output, cache read, cache write for five minutes, for an hour (platform.claude.com/docs, pricing; 30 Dec 2026)
const PRICES = {
  'claude-fable-5-2': [8, 40, 0.2, 10, 16],
  'claude-fable-5-1': [10, 50, 0.25, 12.5, 20],
  'claude-opus-5-6': [4, 20, 0.2, 5, 8],
  'claude-opus-5-5': [4, 20, 0.2, 5, 8],
  'claude-sonnet-5-6': [2, 10, 0.1, 2.5, 4],
  'claude-sonnet-5-5': [2, 10, 0.1, 2.5, 4],
};
const priceOf = (model) => PRICES[Object.keys(PRICES).find((id) => model.startsWith(id))];

export async function read(file) {
  const calls = new Map(); // a reply is written to the transcript once for each of its parts, with the same usage: keep one
  const lines = readline.createInterface({ input: fs.createReadStream(file, { highWaterMark: 1 << 20 }), crlfDelay: Infinity });
  for await (const line of lines) {
    if (!line.includes('"usage"')) continue;
    let j; try { j = JSON.parse(line); } catch { continue; }
    const m = j.message;
    if (j.type !== 'assistant' || !m || !m.usage || !m.id || String(m.model).includes('synthetic')) continue;
    calls.set(m.id, { u: m.usage, model: m.model || 'unknown' });
  }
  const t = { calls: 0, read: 0, wrote: 0, out: 0, peak: 0, ctx: 0, cost: 0, over: 0, models: {}, unpriced: 0 };
  for (const { u, model } of calls.values()) {
    const made = u.cache_creation_input_tokens || 0, hour = (u.cache_creation && u.cache_creation.ephemeral_1h_input_tokens) || 0, five = Math.max(0, made - hour);
    const got = u.cache_read_input_tokens || 0, fresh = u.input_tokens || 0, out = u.output_tokens || 0, ctx = got + made + fresh;
    t.calls++; t.read += got; t.wrote += made + fresh; t.out += out; t.ctx += ctx; t.peak = Math.max(t.peak, ctx);
    if (ctx > 300000) t.over++;
    t.models[model] = (t.models[model] || 0) + 1;
    const p = priceOf(model);
    if (!p) { t.unpriced++; continue; }
    t.cost += (fresh * p[0] + out * p[1] + got * p[2] + five * p[3] + hour * p[4]) / 1e6;
  }
  return t;
}

/* a session and its subagents: theirs lie in a folder of the session's own name, beside it */
export async function session(file) {
  const t = await read(file), dir = file.slice(0, -'.jsonl'.length);
  t.subagents = 0; t.subcost = 0;
  const own = fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.jsonl')) : [];
  for (const f of own) {
    const s = await read(path.join(dir, f));
    if (s.calls) { t.subagents++; t.subcost += s.cost; t.unpriced += s.unpriced; }
  }
  return t;
}

const k = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : Math.round(n / 1e3) + 'k');
export function line(t) {
  const who = Object.entries(t.models).sort((a, b) => b[1] - a[1]).map(([m]) => m.replace('claude-', '')).join(' + ');
  const parts = [`Usage: ${who}, ${t.calls} calls`, `context ${k(t.ctx / t.calls)} average, ${k(t.peak)} peak${t.over ? ` (${t.over} calls over 300k)` : ''}`,
    `read ${k(t.read)}, wrote ${k(t.wrote)}, out ${k(t.out)}`, `about $${(t.cost + t.subcost).toFixed(2)} at API prices`];
  if (t.subagents) parts.push(`$${t.subcost.toFixed(2)} of it ${t.subagents} subagent${t.subagents > 1 ? 's' : ''}`);
  if (t.unpriced) parts.push(`${t.unpriced} calls left out of the dollars: no price here for their model`);
  return parts.join('; ');
}

const args = process.argv.slice(2), json = args.includes('--json');
let list = args.filter((a) => !a.startsWith('--'));
const many = list.length > 1;
if (!list.length) {
  const root = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  const dir = path.join(root, 'projects', process.cwd().replace(/[^a-zA-Z0-9]/g, '-'));
  const here = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl')).map((f) => path.join(dir, f)) : [];
  list = here.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs).slice(0, 1);
  if (!list.length) console.log('Usage: no transcript for this folder in ' + dir);
}
let sum = 0, n = 0;
for (const f of list) {
  const t = await session(f);
  if (!t.calls) { console.log(path.basename(f) + ': no calls in it'); continue; }
  sum += t.cost + t.subcost; n++;
  if (json) console.log(JSON.stringify({ file: path.basename(f), ...t }));
  else console.log((many ? path.basename(f).slice(0, 8) + ' ' : '') + line(t));
}
if (n > 1 && !json) console.log(`${n} sessions, about $${sum.toFixed(2)}, $${(sum / n).toFixed(2)} each`);

// Hands a session the rules of an area (docs/rules/<area>.md, its "Musts") the first time one of its tool calls names a file of that area.
// Why a hook and not `.claude/rules/` with `paths:`: those load on a shell read only when it is one file with no pipe, and nearly every read here
// is a slice cut short (`sed -n 1,60p x.js | cut -c1-300`). Session 4112.
// It never blocks a call and never asks for anything: on any trouble it says nothing. After a compaction the rules come again.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MAX = { bytes: 24000, lines: 200 }; // what CLAUDE.md may grow to before it says so

// the first line that fits names the area
const AREAS = [
  [/^(tests|tools)\/|^src\/(dev|perf|curve)\.js$|^src\/game\/jumps\.js$/, 'checks'],
  [/^src\/core\/(?!input|util|idle|flick)|^src\/(sound|music|voice)\w*\.js$|sounds?\.js$|^src\/world\/[\w-]*folk[\w-]*\.js$|^src\/game\/(voices|talkmood)\.js$/, 'people'],
  [/^src\/actors\/(figure|people|person|gaze|mood|folk|rig|anim|cape|cloaks|gear|arms|scabbard|hang|things|bodyworker)[\w-]*\.js$/, 'people'],
  [/^src\/actors\/|^src\/game\/(combat|moves|shots|weakness|grades|challenge|headshots|metals|gatecast|schools|schoolfield|stoneway|mixed|venom|waterfight|brew|war)\.js$/, 'fights'],
  [/^src\/(world|render|fx)\//, 'places'],
  [/^src\//, 'play'],
];
export const areaOf = (file) => (AREAS.find(([re]) => re.test(file)) || [])[1];

// the files a call names, from the project's root; a folder or a `*` names none
export function filesIn(input = {}) {
  const text = [input.file_path, input.notebook_path, input.command].filter(Boolean).join('\n').replace(/\\/g, '/');
  return [...new Set((text.match(/(?<![\w-])(?:src|tests|tools)\/[\w./-]+\.m?js\b|(?<![\w-])CLAUDE\.md\b/g) || []))];
}
export function musts(area) {
  const page = fs.readFileSync(path.join(ROOT, 'docs/rules', area + '.md'), 'utf8').replace(/\r\n/g, '\n');
  const m = page.match(/^## Musts\n([\s\S]*?)(?=^## |$(?![\s\S]))/m);
  return m ? m[1].trim() : '';
}

function main() {
  const call = JSON.parse(fs.readFileSync(0, 'utf8'));
  const dir = path.join(os.tmpdir(), 'og-area-rules'), id = String(call.session_id || 'none').replace(/[^\w-]/g, '');
  if (call.hook_event_name === 'SessionStart') { // the context was cut down or cleared: what was handed over is gone
    if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.startsWith(id)) fs.rmSync(path.join(dir, f), { force: true });
    return;
  }
  const out = [];
  for (const file of filesIn(call.tool_input)) {
    const what = file === 'CLAUDE.md' ? 'size' : areaOf(file); if (!what) continue;
    const seen = path.join(dir, [id, String(call.agent_id || 'main').replace(/[^\w-]/g, ''), what].join('.'));
    if (fs.existsSync(seen)) continue;
    let say;
    if (what === 'size') {
      const text = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8'), lines = text.split('\n').length, bytes = Buffer.byteLength(text);
      if (bytes <= MAX.bytes && lines <= MAX.lines) continue;
      say = `CLAUDE.md is ${lines} lines and ${bytes} bytes; it is kept under ${MAX.lines} and ${MAX.bytes}, because every session pays for it at every step. Move what only one area or role needs to its page in docs/rules/.`;
    } else say = `The rules for ${file} and its area, from docs/rules/${what}.md. Before you change a file of this area, read the rest of that page too (what has bitten us here).\n\n${musts(what)}`;
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(seen, '');
    out.push(say);
  }
  if (out.length) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: out.join('\n\n') } }));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { try { main(); } catch { /* say nothing */ } }

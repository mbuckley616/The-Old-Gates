// The list in index.html of every module the title needs (Session 3587).
//   node tools/preload.mjs           writes it again
//   node tools/preload.mjs --check   says whether it is whole
// With no bundler a browser learns what to fetch by reading what it has fetched: main.js names forty modules, each of
// those names more, and every step down the chain waits once more on the road to the server, a dozen times over before the
// game can start. A `<link rel="modulepreload">` for each asks for all of them at once. The list is made from the code, by
// following each `import … from` out of ROOTS; what is fetched only when it is wanted (`import('…')`: a town's people, the
// music page) is left to be. The order is the alphabet's, one to a line, so that two sessions' new modules seldom meet.
// Nothing breaks when a module is missing from the list: it is only fetched later, as it was before. So the `smoke` suite
// only prints how many are missing (several pull requests that each add a few, each green alone, would otherwise turn main
// red between them), and fails when the list names a file that is gone. Whoever closes a round of work runs this.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOTS = ['src/main.js', 'src/ui/panels.js', 'src/core/audio.js'];   /* main.js asks for the other two by `import('…')`, always, as it starts */
/* What comes after the start, all at once in its turn (world/far.js; Session 3669): the same list for it, under a `rel` no
   browser knows, so that it waits. The short script under the list in index.html turns it on for a link that opens there, and
   world/far.js when the first frame is out */
const LATE = ['src/game/late-all.js'];   /* and, before those, what every game needs and no start does (game/late.js; Session 3800): "late", turned on in the same way */
const LATER = ['src/world/ironhaven-all.js', 'src/world/coast-all.js'];
/* and what comes before all the rest: what the vale's land is made of, which a thread works on while the others are still coming
   (`beginLand`, index.html; world/landworker.js; Session 3774) */
const FIRST = ['src/world/landworker.js', 'src/world/sheet.js', 'src/world/land.js'];
const OPEN = '<!-- preload: made by tools/preload.mjs, never by hand -->', SHUT = '<!-- /preload -->';

/* every module reached from ROOTS, by its path from the front page */
export function reached(root = HERE, roots = ROOTS) {
  const seen = new Set(), go = (f) => {
    if (seen.has(f)) return; seen.add(f);
    const src = fs.readFileSync(path.join(root, f), 'utf8');
    for (const m of src.matchAll(/\b(?:import|export)\s*(?:[\w$*\s{},]*?\bfrom\s*)?(['"])(\.{1,2}\/[^'"\n]+\.js)\1/g)) go(path.posix.join(path.posix.dirname(f), m[2]));
  };
  roots.forEach(go); return [...seen].sort();
}
export const later = (root = HERE) => { const now = new Set(reached(root)); reached(root, LATE).forEach((f) => now.add(f)); return reached(root, LATER).filter((f) => !now.has(f)); };
export const late = (root = HERE) => { const now = new Set(reached(root)); return reached(root, LATE).filter((f) => !now.has(f)); };
export const listed = (html, rel = 'modulepreload|later?') => [...html.matchAll(new RegExp(`<link rel="(?:${rel})" href="([^"]+)">`, 'g'))].map((m) => m[1]);
/* what the list lacks and what it has that nothing asks for */
export function preloadCheck(root = HERE) {
  const have = listed(fs.readFileSync(path.join(root, 'index.html'), 'utf8')), want = [...new Set([...reached(root, FIRST), ...reached(root)]), ...late(root), ...later(root)], H = new Set(have), W = new Set(want);
  const missing = want.filter((f) => !H.has(f)), gone = have.filter((f) => !fs.existsSync(path.join(root, f))), idle = have.filter((f) => !W.has(f) && !gone.includes(f));
  return { ok: !gone.length, n: have.length, missing, idle, gone };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(HERE, 'index.html');
  if (process.argv.includes('--check')) {
    const c = preloadCheck(), off = c.missing.length + c.idle.length + c.gone.length; console.log(off ? `the preload list is out of date: node tools/preload.mjs writes it again\n${JSON.stringify(c, null, 1)}` : `the preload list is whole: ${c.n} modules`); process.exit(off ? 1 : 0);
  }
  const html = fs.readFileSync(file, 'utf8'), nl = html.includes('\r\n') ? '\r\n' : '\n', soon = reached(HERE, FIRST), list = [...soon, ...reached().filter((f) => !soon.includes(f))], next = late(), more = later();
  const a = html.indexOf(OPEN), b = html.indexOf(SHUT); if (a < 0 || b < a) throw new Error(`index.html has lost the two lines the list stands between: ${OPEN} and ${SHUT}`);
  fs.writeFileSync(file, html.slice(0, a) + [OPEN, ...list.map((f) => `<link rel="modulepreload" href="${f}">`), ...next.map((f) => `<link rel="late" href="${f}">`), ...more.map((f) => `<link rel="later" href="${f}">`)].join(nl) + nl + html.slice(b));
  console.log(`${list.length} modules listed for the start, ${next.length} for any game, ${more.length} for after them`);
}

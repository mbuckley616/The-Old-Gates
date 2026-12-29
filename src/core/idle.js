/* Work done ahead, in the time a frame leaves over (Session 3587). A job is a generator: each `yield` ends a piece of about
   a millisecond, and between pieces the browser may draw, take a key, or stop. Nothing may lean on a job having been done:
   how far it has got depends on the machine. Whoever needs what it makes finishes it on the spot (`for (const _ of job);`)
   and gets the same thing, only later. So it is for what is worked out from the code alone, never from the game's state */
const jobs = [], first = [], soon = []; let asked = false, call = 0;
const LEAVE = 2;   /* milliseconds of the spare time left untouched */
function pump(left, late) {
  asked = false; if (late && soon.length && soon[0].next().done) soon.shift();
  while ((first.length || soon.length || jobs.length) && left() > LEAVE) { const q = first.length ? first : soon.length ? soon : jobs; if (q[0].next().done) q.shift(); }
  ask();
}
function ask() {
  if (asked || !(first.length || soon.length || jobs.length)) return; asked = true;
  if (window.requestIdleCallback) call = requestIdleCallback((d) => pump(() => d.timeRemaining(), d.didTimeout), soon.length ? { timeout: 60 } : undefined);
  else setTimeout(() => { const end = performance.now() + LEAVE + 3; pump(() => end - performance.now()); }, 40);   /* (Safari has no such call: five milliseconds in every forty) */
}
/* the jobs to be done from now on, the first first; whatever was waiting is dropped, and keeps what it had done */
export function inSpareTime(list) { jobs.length = 0; jobs.push(...list); ask(); }
/* one more job, after whatever is waiting. It may be dropped by the next `inSpareTime`, as any job may: whoever asked
   must be able to do without (actors/people.js; Session 3610) */
export function alsoInSpareTime(job) { jobs.push(job); ask(); }
/* the one short job of its kind that goes before all of those and is never dropped by them; the next of its kind takes its place
   (the shaders of what is hidden: `later`, render/post.js; Session 3873) */
export function firstInSpareTime(job) { first.length = 0; first.push(job); ask(); }
/* a short job that is wanted now, before the long ones and never dropped; where frames leave nothing over it still has one of its steps every sixty milliseconds, or on a slow machine it would never come: a square of the small map (ui/minimap.js; Session 3975) */
export function nextInSpareTime(job) { soon.push(job); if (asked && window.requestIdleCallback) { cancelIdleCallback(call); asked = false; } ask(); }
/* what a region wants made before it is gone into, besides its land and what is built there: each a generator, given the region's id and stepped as
   if it were the one loaded (world/regions.js, `ahead`; Session 3880). Here, since those who add to it load in any order */
export const COMING = [];
/* a job done while something is waited for, the screen dark and nobody playing (main.js, as a start waits for its files; Session 3771):
   a few milliseconds at a time, and a turn of the browser's own between them, until `over()` or it is done. How far it got matters
   to nobody, as above. `then` hears that it is over, whichever way */
export function meanwhile(job, over, then) {
  const c = new MessageChannel(), go = () => c.port2.postMessage(0);
  c.port1.onmessage = () => { const end = performance.now() + 8; while (!over() && performance.now() < end) if (job.next().done) { stop(); return; } if (over()) stop(); else go(); }, stop = () => { c.port1.close(); if (then) then(); };
  go();
}

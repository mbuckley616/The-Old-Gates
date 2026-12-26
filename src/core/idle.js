/* Work done ahead, in the time a frame leaves over (Session 3587). A job is a generator: each `yield` ends a piece of about
   a millisecond, and between pieces the browser may draw, take a key, or stop. Nothing may lean on a job having been done:
   how far it has got depends on the machine. Whoever needs what it makes finishes it on the spot (`for (const _ of job);`)
   and gets the same thing, only later. So it is for what is worked out from the code alone, never from the game's state */
const jobs = []; let asked = false;
const LEAVE = 2;   /* milliseconds of the spare time left untouched */
function pump(left) {
  asked = false;
  while (jobs.length && left() > LEAVE) if (jobs[0].next().done) jobs.shift();
  ask();
}
function ask() {
  if (asked || !jobs.length) return; asked = true;
  if (window.requestIdleCallback) requestIdleCallback((d) => pump(() => d.timeRemaining()));
  else setTimeout(() => { const end = performance.now() + LEAVE + 3; pump(() => end - performance.now()); }, 40);   /* (Safari has no such call: five milliseconds in every forty) */
}
/* the jobs to be done from now on, the first first; whatever was waiting is dropped, and keeps what it had done */
export function inSpareTime(list) { jobs.length = 0; jobs.push(...list); ask(); }
/* one more job, after whatever is waiting. It may be dropped by the next `inSpareTime`, as any job may: whoever asked
   must be able to do without (actors/people.js; Session 3610) */
export function alsoInSpareTime(job) { jobs.push(job); ask(); }

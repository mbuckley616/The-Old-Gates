/* global THREE */
/* The shapes of people's bodies, asked for and handed over (Session 3778). To cut one is 2 to 15 ms of sums on a quick
   machine and up to 60 on a slow one, and a street of people was a stutter with each that came close. So they are cut on a
   thread of their own (actors/bodyworker.js) while the game goes on, and actors/people.js dresses somebody in one when it has
   come. Nothing may lean on the thread: `cutNow` makes the same shape on the spot, for a start behind its dark screen, for a
   browser that has no such threads, and for one who has waited too long.

   `ask(q, spec, level, d)`: ask, or ask again (each frame that it is still wanted, with how far off its person is): the nearest
   are sent first, and one not asked for again for a while is not sent at all. `own` is what the person
   wears that is theirs alone (figure-over.js), laid in there too. `q` is the asker's own record of it, begun as {};
   when the shape is there it is `q.geo` */
import { figureGeometry } from './figure-shape.js';
import { withOver } from './figure-over.js';

const SENT = 6, STALE = 40;   /* how many are with the thread at once; frames before one nobody asks for is dropped */
let worker = null, dead = false, frame = 0, ids = 0; const waiting = new Set(), sent = new Map();
const plain = (spec) => { const o = {}; for (const k in spec) if (typeof spec[k] !== 'function') o[k] = spec[k]; return o; };
export const Bodies = {
  cut: 0, now: 0,   /* how many the thread has made, and how many were made on the spot */
  get dead() { return dead; }, get busy() { return waiting.size + sent.size; },
  /* begun with the page's first person, so that it has read its files before anybody walks up */
  begin() {
    if (worker || dead) return; const over = () => { dead = true; for (const q of sent.values()) q.sent = false; sent.clear(); };
    try {
      worker = new Worker(new URL('./bodyworker.js', import.meta.url), { type: 'module' }); worker.onerror = over; worker.onmessageerror = over;
      worker.onmessage = ({ data: d }) => {
        const q = sent.get(d.id); if (!q) return; sent.delete(d.id); q.sent = false; if (q.geo) return; if (d.bad) { q.bad = true; return; }
        const g = new THREE.BufferGeometry(); for (const k in d.at) g.setAttribute(k, new THREE.BufferAttribute(...d.at[k])); g.setIndex(new THREE.BufferAttribute(d.index, 1)); if (d.figure) g.userData.figure = d.figure; q.bones = d.bones; q.geo = g; this.cut++;
      };
    } catch (e) { over(); }
  },
  ask(q, spec, level, d, own) { if (q.geo) return true; q.d = d; q.asked = frame; if (dead || q.bad || q.sent) return false; if (!q.msg) q.msg = { spec: plain(spec), level, own }; waiting.add(q); return false; },
  /* an animal of the farms (actors/farmstock.js), the same way: `q.geo` and `q.bones` */
  askStock(q, kind, far, d) { if (q.geo) return true; q.d = d; q.asked = frame; if (dead || q.bad || q.sent) return false; if (!q.msg) q.msg = { stock: kind, far }; this.begin(); waiting.add(q); return false; },
  /* on the spot, whatever has been asked */
  cutNow(q, spec, level, own) { if (!q.geo) { q.geo = withOver(figureGeometry(spec, level), own); waiting.delete(q); this.now++; } return q.geo; },
  /* once a frame, after everybody has asked */
  send() {
    frame++; if (!waiting.size || dead) return;
    for (const q of waiting) if (q.geo || frame - q.asked > STALE) waiting.delete(q);
    while (sent.size < SENT && waiting.size) { let n = null; for (const q of waiting) if (!n || q.d < n.d) n = q; waiting.delete(n); n.sent = true; const id = ++ids; sent.set(id, n); try { worker.postMessage({ ...n.msg, id }); } catch (e) { sent.delete(id); n.sent = false; n.bad = true; } }
  },
};

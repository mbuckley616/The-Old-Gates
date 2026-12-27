/* A region's land, worked out on a thread beside the game (Session 3774; the Coast's own thread, Session 3771, made one for whoever wants it).
   `?<region>,<k>`: the threads of a region begin at different ends of the same sheets (world/sheet.js), send each slab as it is
   done and are told of the others' (`beginLand`, index.html). It is the region's own code that runs here, `Land.hands` or the
   plan's, so there is nothing of a region's to write twice. A region is worth it when its land needs few files: the vale's
   needs forty and the Coast's three. The Deepwood's and Ironhaven's lean on the whole game: a thread was a second fetching and
   reading it, and the game had done the land alone by then.
   So every file the vale's land imports is loaded here too, on a thread with no page. There is no three.js here either, only a stand-in:
   as it is IMPORTED a file may name THREE and `window`, but nothing it works out for the land may come of them, and it may not touch
   the document, the save, the sound or the address. (What it does when it is called is its own affair.) */
const early = []; let hear = (d) => early.push(d); self.onmessage = ({ data }) => hear(data);
const [id, no] = self.location.search.slice(1).split(','), k = +no;
/* whatever is asked of it is itself: `new THREE.Vector3()`, `THREE.X.prototype.y`. So the forty files need not wait for the largest one of all */
const any = new Proxy(function () {}, { get: (t, p) => (p === Symbol.toPrimitive ? () => NaN : any), set: () => true, apply: () => any, construct: () => any }); self.window = self; self.THREE = any;
const { slab, put } = await import('./sheet.js'), H = id === 'coast' ? (await import('./coast-plan.js')).hands() /* its plan alone: its pieces lay the rest, and have not come */ : await import('./land.js').then((Land) => Land.hands(Land.VALE));
for (const key in H.sheets) { const S = H.sheets[key]; S.way = k ? -1 : 1; S.tell = (s) => { const D = slab(S, s); postMessage({ key, s, D }, [D.buffer]); }; }
hear = ({ s, key, D }) => put(H.sheets[key], s, D, true); early.forEach(hear);
const turn = new MessageChannel(), rest = () => new Promise((go) => { turn.port1.onmessage = go; turn.port2.postMessage(0); });
/* what they lean on goes first, once */
const lean = H.lean(k); if (lean) postMessage({ lean });
let t = performance.now(); for (const _ of H.work(k)) if (performance.now() - t > 5) { await rest(); t = performance.now(); }   /* (a turn of the thread's own, to hear what the others have done) */

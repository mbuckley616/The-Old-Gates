/* The Gilded Coast's own land, worked out on a thread of its own (`aside`, world/coast.js; Session 3771): `own,a,b,n` is the plan's height
   at rows a to b of the land's n corners a side, 2 m apart; `wood,a,b,n` its woods in the middle of the mask's squares, 4 m wide, and the two
   grids it leans on. It asks nothing but the plan */
import { own, forest, grids } from './coast-plan.js';
const [what, ...q] = self.location.search.slice(1).split(','), [a, b, n] = q.map(Number), HALF = 1024, A = new Float64Array((b - a) * n);
const G = what === 'wood' ? grids() : null;
for (let j = a, k = 0; j < b; j++) for (let i = 0; i < n; i++, k++) A[k] = G ? forest((i + 0.5) * 4 - HALF, (j + 0.5) * 4 - HALF) : own(i * 2 - HALF, j * 2 - HALF);
postMessage({ A, grids: G }, [A.buffer, ...(G || []).map((D) => D.buffer)]);

/* The towns whose guards and innkeepers can be asked the way (Session 3787; game/askway.js does the asking). This file only
   holds the tables: a town's is a module of its own beside the town's files, `world/<town>-ways.js`, that calls `addTown`
   with one row and is imported once by whatever loads the town. Nothing else need know of it.

     id       the town's, which a save keeps (`S.c.asked`): never renamed         region   whose land it stands on
     holds    (x, z) => whether one stands in the town
     voice    0, 1 or 2: which wording its people use, all of them the same one (`WORDS`, game/askway.js)
     who      what a soldier there is called on screen, and `title` under it
     ask      the prompt over one, where it is neither 'Talk to the soldier' nor 'Talk to the guard'
     streets  [{ name, pts: [[x, z], ...], wide }], the name as it is said: 'the King’s Way'. Only streets with a name one
              could follow; where none leads to a place the answer is which way it lies
     places   at most a dozen, of which the eight nearest are offered:
                id      kept by a save           label   on the answer and on the map, as the screen already names it
                the     in a sentence: 'the inn'  (`are: true` for more than one)
                room    the id of the room behind its door (`G.rooms`), whose street door is where it is; or
                at      [x, z] where one stands before it
                near    said when no street leads there: 'by the river'
                is      the name of a street, where the place is that street: nobody on it is told of it
                when    () => whether it is there now (a market)
     men      () => soldiers who stand there and are not of the patrol's posts (world/patrol.js), or nothing
     indoors  (x, z) => [x, z] of the street door, where one is asked inside a house that is no zone of its own; else null
     inns     [{ place, bed, let, room or folk }]: who keeps its desk. `bed` is the rest point sold by the night
              (`POINTS`, game/rest.js), `let` the room by the week (`LET`, game/lodging.js); either may be missing. The
              keeper is the first of the people of `room` (world/ironhaven-roomfolk.js), or whoever `folk()` hands back */
export const TOWNS = {};
export function addTown(t) { TOWNS[t.id] = t; return t; }
export const placeIn = (town, id) => { const t = TOWNS[town]; return (t && t.places.find((p) => p.id === id)) || null; };

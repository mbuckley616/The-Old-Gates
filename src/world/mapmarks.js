/* What a region's map marks (Session 3492). The map of a region is drawn from its definition (ui/mapink.js): its land,
   its water, its wood, its roads. What stands on it is marked by whoever built it, one line in the place's own module:

     mapMark('deepwood', 'Hearthwick', 300, 380, 'town');

   The kind chooses the sign inked on the map and the hand its name is written in:
     town    a cluster of roofs, the name large and red     post    a walled square
     fort    a tower                                        stones  a ring of stones
     gate    an arched door                                 cave    a dark mouth
     shrine  a cross                                        camp    a tent
     bridge  two lines across the water (o.to: [x, z], its far end; x and z are its near end)
     way     an arrow off the map's edge (o.yaw: the way it points, as a body faces)
     falls   three short strokes
     wood, water, road, land    no sign, only the name, lettered as the vale's map letters each
   The last argument is optional: `side` puts the name to the 'n', 's', 'e' or 'w' of the sign (by default under it, or
   on it where there is no sign), `turn` leans it (degrees), `small` writes it smaller, `at` is how the map's page says
   you are there ("at Droichead’s bridge") within `near` metres (60 if not given), and `quiet` keeps it off the small
   map. A name is on the map from the start, as the vale's are: nothing is hidden until found.
   A region's own lines for its page are `mapOf(region)`: `sub`, the line under its name; `abroad`, how the page says
   you are in it and near nothing; `rooms`, where a room of the region is shown ({ zone: [x, z, 'Within …'] }). */
export const MAPS = {};
export const mapOf = (region) => MAPS[region] || (MAPS[region] = { marks: [] });
export function mapMark(region, name, x, z, kind = 'post', o) { mapOf(region).marks.push({ name, x, z, kind, ...o }); }
/* the kinds that have no sign */
export const LETTERED = { wood: 'lb-wood', water: 'lb-water', road: 'lb-road', land: 'lb-land' };

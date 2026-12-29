/* The Gilded Coast's two tables of places one may ask the way to: Coeur de Vie, the capital, and Portclare
   (world/ways.js says what a row holds; Session 3787) */
import { addTown } from './ways.js';

addTown({
  id: 'coeur', region: 'coast', voice: 2, who: 'A guard of the city', title: 'On watch',
  holds: (x, z) => x > 70 && x < 690 && z > -690 && z < 300,
  streets: [{ name: 'the Avenue', pts: [[88, -410], [430, -410]], wide: 27 }],
  places: [
    { id: 'hotel', label: 'The Inn on the Avenue', the: 'the inn on the Avenue', room: 'coast-hotel', near: 'on the Avenue' },
    { id: 'shells', label: 'The Inn before the Church', the: 'the inn before the church', room: 'coast-shells', near: 'in the old town' },
    { id: 'canals', label: 'The Inn on the Canals', the: 'the inn on the canals', room: 'coast-inn', near: 'in the Basins, down by the water' },
    { id: 'palace', label: 'The palace', the: 'the palace', at: [430, -357], near: 'on the south side of the Great Court' },
    { id: 'church', label: 'The Great Church', the: 'the Great Church', room: 'coast-church', near: 'at the top of the old town' },
    { id: 'mages', label: 'The Mages’ Court', the: 'the Mages’ Court', at: [330, -600], near: 'at the top of the hill' },
    { id: 'physic', label: 'The Apothecary’s', the: 'the apothecary’s', room: 'coast-physic', near: 'on the Avenue' },
    { id: 'armourer', label: 'The Armourer’s', the: 'the armourer’s', room: 'coast-coeur-armourer', near: 'on the Avenue, by the Great Court' },
    { id: 'basins', label: 'The Basins', the: 'the Basins', are: true, at: [530, 99.5], near: 'down by the sea' },
  ],
  inns: [
    { place: 'hotel', bed: 'coast-hotel-bed', let: 'coast-hotel-room', room: 'coast-hotel' },
    { place: 'shells', bed: 'coast-shells-bed', room: 'coast-shells' },   /* no room is let there by the week */
    { place: 'canals', bed: 'coast-inn-bed', let: 'coast-inn-room', room: 'coast-inn' },
  ],
});
addTown({
  id: 'portclare', region: 'coast', voice: 2, who: 'A guard of the port', title: 'On watch',
  holds: (x, z) => x > 285 && x < 625 && z > 580 && z < 850,
  streets: [{ name: 'the street from the gate', pts: [[341, 603], [446, 708.6]], wide: 7 }, { name: 'the quay', pts: [[443.6, 704], [443.6, 778]], wide: 8 }],
  places: [
    { id: 'inn', label: 'The Inn at Portclare', the: 'the inn', room: 'coast-port-inn', near: 'at the foot of the street from the gate' },
    { id: 'fish', label: 'The Fish Shop', the: 'the fish shop', room: 'coast-fishshop', near: 'by the quay' },
    { id: 'lamps', label: 'The Lamp Shop', the: 'the lamp shop', room: 'coast-chandler', near: 'on the street from the gate' },
    { id: 'office', label: 'The Harbour Office', the: 'the harbour office', room: 'coast-harbour-office', near: 'at the south end of the quay' },
    { id: 'chapel', label: 'The Harbour Chapel', the: 'the harbour chapel', room: 'coast-harbour-chapel', near: 'on the square' },
    { id: 'fort', label: 'The Old Fort', the: 'the old fort', room: 'coast-fort', near: 'on the rise west of the town' },
    { id: 'quay', label: 'The quay', the: 'the quay', is: 'the quay', at: [443.2, 712], near: 'down by the water' },
    { id: 'gate', label: 'The town gate', the: 'the town gate', at: [344.4, 606.8], near: 'at the top of the street' },
  ],
  inns: [{ place: 'inn', let: 'coast-lodging', room: 'coast-port-inn' }],   /* it sells no bed by the night, only the room */
});

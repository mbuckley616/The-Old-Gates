// What the first act's quests give (Session 3700; game/act-one.js), each with its shape in actors/things.js. Their names and words are
// Michael's (the old game's items, and the canon's two lines on Bram's hammer). Nobody is given one but on the act's test links.
import { ITEMS, flag } from './state.js';

const PAGES = [
  'OF BINDING STONES',
  'A commentary on the deep carvings. Academic draft — not for circulation outside the Royal Herald’s office. Aldwyn of Ironhaven, revised.',
  'It is a common error to call the sigils decorative. They are not. Decoration is a later language’s word for something whose purpose has been forgotten. The sigils had a purpose when they were cut.',
  'The purpose was to hold something still. The something is not in the stone. The something is the stone — the world itself, at that point, at that moment.',
  'The three registers are not interchangeable. A sigil carved in the deep tongue binds. The same figure copied in the common tongue is a drawing of a sigil, which is a different object entirely. The academies know this and pretend otherwise.',
  'When you see a sigil that has been overwritten in a later hand, you are looking at an act of war.',
  'I have not yet told Lord Caldric the extent of my findings. I am not yet sure whether that is prudence or cowardice. The two often look the same from inside.',
  '— A., Royal Herald’s Office, spring.',
];
Object.assign(ITEMS, {
  /* four pages, as he wrote them; the book's reader turns them by the room there is */
  of_binding_stones: { name: 'Of Binding Stones', type: 'book', value: 0, text: PAGES.join('\n\n') },
  sealed_paper: { name: 'Sealed Paper', type: 'quest', value: 0 },   /* the leave to go in at the North Door: a label and nothing more, till he has written it (Session 3710) */
  aldwyn_seal: { name: 'Aldwyn’s Seal', type: 'quest', value: 0, desc: 'A wax seal bearing the Royal Mage corps insignia. Aldwyn pressed it into your hand without explanation.' },
  mage_commission: { name: 'Royal Mage Commission', type: 'quest', value: 0, desc: 'A sealed letter of commission from the Royal Mage Corps, signed by Aldwyn and countersealed with Lord Caldric’s wax. Grants authority in matters of anomalous magic and access to royal infrastructure: quartermaster back-rooms, uncatalogued carriage routes, and the academies.' },
  /* two steps past Bram's iron and one past the city's steel mace: the best thing he made */
  forge_hammer: { name: 'The Forge-Man’s Hammer', type: 'weapon', mesh: 'hammer', hand: 'mace', skill: 'blunt', dmg: 21, post: 1.7, value: 0, rare: 3, desc: 'Bram’s last work, recovered from his body in the burned Ashenmoor.' },
});
/* Corwin's strongbox, still in the pack of one whose errand the fire ended: a thing like another from then on, to be put in a chest
   or sold for what a merchant gives for it (the moonwort is a herb, and always was) */
Object.defineProperty(ITEMS.strongbox, 'type', { enumerable: true, configurable: true, get: () => (flag('act') && flag('burned') ? 'misc' : 'quest') });

// What the cook makes for supper (Session 4105; Michael, 29 Dec 2026, C on the crew's page: "One meal for stamina, one for health, one for magicka. It changes your next day"). Three, by name; what you ask
// for he makes every night until you ask for something else, and with nothing asked for he takes them turn about, by the day. It is asked for on the crew's page (ui/crewpage.js) or of Idir himself, at any
// hour but while the table is laid. What each gives is `MEALS` (game/state.js), their words `DISH` (game/crew-words.js), how each looks `drawLaid` (world/crew-berths.js).
import { G } from './ctx.js';
import { S, MEALS, setMeal } from './state.js';
import { SUPPER, atSupper, hers } from './crew.js';

const IDS = ['stew', 'fish', 'soup'];
/* the day of the supper that comes next, or is being had */
const day = () => S.w.day + (G.sky && G.sky.hour >= SUPPER[1] ? 1 : 0);
export const Meals = {
  IDS, laid: atSupper, asked: () => (MEALS[S.w.meal] ? S.w.meal : null),
  /* what is for supper: null with nobody to cook it */
  next() { return hers('idir') ? this.asked() || IDS[day() % 3] : null; },
  /* ask for one; ask for the one you asked for, and it is his to choose again. False while the table is laid */
  ask(id) { if (atSupper() || !hers('idir')) return false; setMeal(S.w.meal === id ? null : id); G.emit('save'); return true; },
};
G.meals = Meals;

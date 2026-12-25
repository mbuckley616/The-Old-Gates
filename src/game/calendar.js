// The calendar (backlog 3.7; Session 3594): one table, and `dateOf`, which turns the day the world is on (`S.w.day`, the
// only thing saved) into a weekday, a date, a month and a year. Every place that shows a date asks here.
// The names are Michael's pick (docs/decisions.md, *The calendar's names*, 2026-10-05, his A; drafted in
// docs/quest_drafts.md, *The Year's Names*). A week is seven days and a month four weeks, so a date keeps its weekday in
// every month; a year is twelve months, 336 days. A new tale opens on the 1st of Reaping, in the 27th year of the Peace.
// Nothing is imported here: the state, the save and the suites may all ask it.
export const DAYS = ['Hearthday', 'Stoneday', 'Beastday', 'Seaday', 'Skyday', 'Weaverday', 'Guestday'];
export const MONTHS = ['Thaw', 'Lambing', 'Sowing', 'Shearing', 'Haysel', 'Highsun', 'Reaping', 'Leaffall', 'Culling', 'Longnight', 'Wolfmonth', 'Lean'];
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const WEEK = 7, MONTH = 28, YEAR = 336, ERA = 'of the Peace';
export const START = { month: 6, year: 27 };
/* one a season, by month (0 is Thaw) and date */
export const FEASTS = [
  { id: 'kindling', name: 'the Kindling', month: 0, date: 1 },
  { id: 'light', name: 'the Long Light', month: 5, date: 19 },
  { id: 'giving', name: 'the Giving', month: 6, date: 23 },
  { id: 'chair', name: 'the Empty Chair', month: 9, date: 28 },
];
/* The markets: the weekday each falls on (0 is Hearthday) and its hours. Ashenmoor's is Beastday, the day of the beasts in
   a village that lives by them, and the third of a new tale: first guesses, both */
export const MARKETS = [{ id: 'ashenmoor', name: 'Ashenmoor', region: 'vale', weekday: 2, from: 8, to: 18.5 }];

const whole = (d) => Math.max(1, Math.floor(Number(d)) || 1);
export function dateOf(day) {
  const d = whole(day), n = d - 1 + START.month * MONTH, month = Math.floor(n / MONTH) % 12, date = (n % MONTH) + 1, wd = (d - 1) % WEEK;
  return { day: d, wd, weekday: DAYS[wd], date, month, monthName: MONTHS[month], season: SEASONS[Math.floor(month / 3)], year: START.year + Math.floor(n / YEAR), feast: FEASTS.find((f) => f.month === month && f.date === date) || null };
}
/* the world's day on which a date falls (it may lie before the tale began: then it is less than 1) */
export const dayOf = (year, month, date) => (year - START.year) * YEAR + (month - START.month) * MONTH + date;
export const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const yearLine = (y) => 'the ' + ordinal(y) + ' year ' + ERA;
export const hourLine = (h) => (h < 5 ? 'before dawn' : h < 11 ? 'morning' : h < 14 ? 'midday' : h < 18 ? 'afternoon' : h < 21 ? 'evening' : 'night');
// ---- the date in words, from the shortest: a save's line, a heading, a moment, and the whole of it
export const dayName = (d) => dateOf(d).weekday;
export const dayShort = (d) => { const q = dateOf(d); return `${q.weekday} ${q.date} ${q.monthName}`; };
export const dayLine = (d) => { const q = dateOf(d); return `${q.weekday}, the ${ordinal(q.date)} of ${q.monthName}`; };
export const dateLine = (d, h) => { const q = dateOf(d); return dayLine(d) + (q.feast ? ', ' + q.feast.name : '') + ' — ' + hourLine(h); };
export const dateFull = (d) => dayLine(d) + ', in ' + yearLine(dateOf(d).year);

export const market = (id) => MARKETS.find((m) => m.id === id);
/* is that place's market standing on this day, at this hour? With no hour: is it that day at all */
export const marketOn = (id, day, hour) => { const m = market(id); return !!m && dateOf(day).wd === m.weekday && (hour === undefined || (hour >= m.from && hour < m.to)); };
/* how many days until the next one, 0 for today */
export const untilMarket = (id, day) => (market(id).weekday - dateOf(day).wd + WEEK) % WEEK;
export const untilFeast = (f, day) => { const q = dateOf(day); return ((f.month - q.month) * MONTH + f.date - q.date + YEAR) % YEAR; };

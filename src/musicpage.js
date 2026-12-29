// index.html?music (Session 3450): every piece of music in the game on one plain page, to listen to without playing.
// Michael judges sound by ear and from options (the glass's piano, 17 Dec 2026), so the seven battle pieces come first,
// each with its lift and its ending on a button. It is laid over the title; the world under it is not drawn while it
// is open, which spares a phone. Nothing here is saved, and no save is touched.

import { G } from './game/ctx.js';
import { PIECES } from './core/battle-scores.js';
import { WOOD } from './core/wood-scores.js';   /* the Deepwood's three (Session 3494) */
import { TOWNS } from './core/town-scores.js';   /* Hearthwick's four (Session 3523) */
import { IRON } from './core/iron-scores.js';   /* Ironhaven's three (Session 3570) */
import { VAULT } from './core/vault-scores.js';   /* the Vault of the Tide's two (Session 3649) */
import { COASTS } from './core/coast-scores.js';   /* the Gilded Coast's four, and what is heard there (Session 3733) */
import { GRAND } from './core/coast-grand.js';   /* the capital's and the cliff's written again (Session 3794) */
import { LISTEN as COAST_AIR, SILENT as COAST_SILENT, join as joinCoast, tuneCoast } from './core/coastsounds.js';
import { MARKS } from './core/mark-scores.js';   /* the Mark's four, and what is heard there (Session 4045) */
import { LISTEN as MARK_AIR, SILENT as MARK_SILENT, join as joinMark, tuneMark } from './core/marksounds.js';
import { LISTEN as MARKIN_AIR, SILENT as MARKIN_SILENT, join as joinMarkIn, tuneMarkIn } from './core/markinsounds.js';   /* and what is heard indoors there (Session 4050) */
import { Battle } from './core/battle.js';
import { KIT } from './core/audio.js';
import { cry } from './actors/leviathan-sounds.js';   /* the Sky Leviathan's own, each on a button (Session 3793) */
import { Wood } from './core/wood.js';
const WALKED = { ...WOOD, ...TOWNS, ...IRON, ...VAULT, ...COASTS, ...GRAND, ...MARKS };
/* the places' sounds, and whose bed each is of */
const LISTEN = { ...COAST_AIR, ...MARK_AIR, ...MARKIN_AIR }, bedOf = (id) => (MARK_AIR[id] ? 'mark' : MARKIN_AIR[id] ? 'markin' : 'coast');

const OTHERS = [
  ['title', 'The title', 'On the title screen.'],
  ['vale', 'The open air', 'Walking the vale. It changes with the hour.'],
  ['village', 'The village', 'In Ashenmoor. Livelier in the evening, slower late at night.'],
  ['gate', 'Inside the gate', 'In the dungeon’s halls when nothing is fighting you.'],
  ['glass', 'The glass (piano)', 'The opening, before a new game: Satie’s Gymnopédie No. 2.'],
  ['list', 'Varek (piano)', 'A draft: when Varek sits down with you. The opening’s piano, in a passage of his own.'],
  ['combat', 'Old battle music', 'What every fight had until now. Still in Settings: Battle music, Old.'],
  ['boss', 'Old boss music', 'What the dungeon boss had until now.'],
];
/* what the Sky Leviathan is heard to do: [the sound, its button, how far off it is, a second one after it and how long after] */
const HERE = { x: 0, y: 0, z: 0 };
const VOICE = [['lv_far', 'Far down the hall', 70], ['lv_song', 'It wakes', 30], ['lv_rumble', 'Its rumble, coming at you (6 s)', 0], ['lv_draw', 'About to dive', 14, 'lv_dive', 1.15], ['lv_pass', 'Going by you', 3], ['lv_fill', 'Its breath, and the wind', 11, 'lv_gust', 1], ['lv_coil', 'Its tail', 6, 'lv_lash', 0.95], ['lv_wrath', 'Its scream when shot', 25], ['lv_tear', 'First wing hit', 5, 'lv_wince', 0], ['lv_pain', 'Second wing hit', 8], ['lv_crash', 'It lands', 7], ['lv_growl', 'On the ground: growl and bite', 4, 'lv_bite', 0.85], ['lv_heave', 'It rolls on you', 4], ['lv_rise', 'It gets up', 7], ['lv_end', 'It dies', 9]];
const CSS = `
#music-page{position:fixed;inset:0;z-index:9999;overflow-y:auto;background:#14110d;color:#e9dfc8;font:17px/1.45 Georgia,'Times New Roman',serif;-webkit-text-size-adjust:100%}
#music-page .mp-in{max-width:760px;margin:0 auto;padding:22px 16px 60px}
#music-page h1{font-size:28px;margin:0 0 4px;font-weight:normal;color:#e8c98a}
#music-page h2{font-size:15px;letter-spacing:.12em;text-transform:uppercase;color:#b89a62;margin:28px 0 8px;font-weight:normal}
#music-page p{margin:6px 0}
#music-page .mp-row{border:1px solid #3a3226;border-radius:8px;padding:12px 14px;margin:10px 0;background:#1b1712}
#music-page .mp-row.is-on{border-color:#e8c98a;background:#231d14}
#music-page .mp-name{font-size:20px;color:#f3e6c8}
#music-page .mp-what{color:#bdb09a;font-size:15px}
#music-page .mp-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
#music-page button,#music-page a.mp-b{font:inherit;font-size:16px;min-height:44px;min-width:76px;padding:8px 14px;border-radius:6px;border:1px solid #6b5a3c;background:#2a2318;color:#f3e6c8;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
#music-page button.is-on{background:#e8c98a;color:#1b1712;border-color:#e8c98a}
#music-page button:disabled{opacity:.4}
#music-page .mp-now{position:sticky;top:0;background:#14110d;padding:8px 0;border-bottom:1px solid #3a3226;color:#e8c98a;font-size:15px;min-height:24px;z-index:1}
`;

export function open() {
  if (document.getElementById('music-page')) return; Wood.add(COASTS); Wood.add(GRAND); Wood.add(MARKS); joinCoast(KIT); joinMark(KIT); joinMarkIn(KIT);
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const style = h('style'); style.textContent = CSS; document.head.appendChild(style);
  const root = h('div'), box = h('div', 'mp-in'), now = h('div', 'mp-now', 'Nothing is playing.'); root.id = 'music-page';
  box.append(h('h1', null, 'The music'), h('p', 'mp-what', 'Every piece in the game. The seven battle pieces come first: play one, try its lift (the fight nearly won or nearly lost), then its ending (the fight is over).'), now);
  const rows = new Map(); let playing = null, lifted = false;
  const snd = () => { const s = G.sound; if (s) { s.init(); if (G.settings) s.setVolume({ master: G.settings.master, music: Math.max(0.6, G.settings.music), sfx: G.settings.sfx, ambience: 0 }); } return s; };
  const mark = () => { for (const [id, r] of rows) { r.el.classList.toggle('is-on', id === playing); r.play.classList.toggle('is-on', id === playing); if (r.lift) { r.lift.disabled = r.end.disabled = id !== playing; r.lift.classList.toggle('is-on', id === playing && lifted); r.lift.textContent = id === playing && lifted ? 'Lift: on' : 'Lift'; } if (r.night) { r.night.classList.toggle('is-on', dark); r.night.textContent = dark ? 'By night: on' : 'By night'; } } };
  /* a place's sounds by themselves (LISTEN): its beds held up for as long as they are on, with no music, and what sounds now and then sent out to the side it is on.
     The title asks for its own air twice a second, so while this page is open it is this that answers */
  let air = null, open_ = {}, beat = null; const S0 = G.sound, asked = S0 && S0.ambience; if (S0) S0.ambience = () => asked.call(S0, air ? open_ : {});
  const hush = () => { clearInterval(beat); beat = null; if (air) { air = null; tuneCoast(COAST_SILENT()); tuneMark(MARK_SILENT()); tuneMarkIn(MARKIN_SILENT()); if (S0) { S0.ambience(); snd(); } } };
  const hear = (id) => {
    const s = snd(); if (!s) return; stop(); const [, , parts, open, ones, grow] = LISTEN[id], t0 = performance.now(), when = ones.map((o) => [o[3], 0]); air = playing = id; s.demo('none'); if (G.settings) s.setVolume({ master: G.settings.master, music: 0, sfx: G.settings.sfx, ambience: Math.max(0.6, G.settings.ambience || 0) }); s.listener(0, 0, 0, 0);
    const go = () => {
      const t = (performance.now() - t0) / 1000, g = grow ? grow(Math.min(1, t / 12)) : null; const bed = bedOf(id); if (bed === 'mark') tuneMark({ ...MARK_SILENT(), ...parts }); else if (bed === 'markin') tuneMarkIn({ ...MARKIN_SILENT(), ...parts }); else tuneCoast({ ...COAST_SILENT(), ...parts, ...(g ? g.parts : {}) }); open_ = { ...open, ...(g ? g.open : {}), [bed]: 1 }; s.ambience();
      ones.forEach(([name, vol, x, , every, times], i) => { const w = when[i]; if (t < w[0]) return; s.play(name, { vol, pitch: name === 'iron_pawl' ? 0.85 : 1, at: { x, y: 1, z: -Math.abs(x) * 0.6 } }); w[1]++; w[0] = every === 1 && ones.length === 3 && name.startsWith('coast_bell') ? 1e9 : times && w[1] % (times * 3) === 0 ? t + 9 : t + every; });
    }; go(); beat = setInterval(go, 60); mark();
  };
  let dark = false;   /* the Deepwood's pieces by night: a button on each */
  const play = (id) => { const s = snd(); if (!s) return; hush(); lifted = false; playing = id; if (WALKED[id]) s.hour(dark ? 1 : 11, dark ? 1 : 0); if (WALKED[id] && WALKED[id].back) Wood.cue(id); s.demo(id); mark(); };
  const stop = () => { hush(); const s = snd(); if (s) s.demo('none'); playing = null; lifted = false; mark(); };
  const row = (id, name, what, war) => {
    const el = h('div', 'mp-row'), btns = h('div', 'mp-btns'), bp = h('button', null, 'Play'), bs = h('button', null, 'Stop');
    bp.addEventListener('click', () => (LISTEN[id] ? hear(id) : play(id))); bs.addEventListener('click', stop);
    el.append(h('div', 'mp-name', name), h('div', 'mp-what', what)); btns.append(bp);
    const r = { el, play: bp };
    if (war === true) {
      r.lift = h('button', null, 'Lift'); r.end = h('button', null, 'Ending');
      r.lift.addEventListener('click', () => { const s = snd(); if (!s || playing !== id) return; lifted = !lifted; s.demo(lifted ? 'lift' : 'unlift'); mark(); });
      r.end.addEventListener('click', () => { const s = snd(); if (s && playing === id) s.demo('end'); });
      btns.append(r.lift, r.end);
    }
    if (war === 'wood') { r.night = h('button', null, 'By night'); r.night.addEventListener('click', () => { dark = !dark; const s = snd(); if (s) s.hour(dark ? 1 : 11, dark ? 1 : 0); mark(); }); btns.append(r.night); }
    btns.append(bs); el.append(btns); rows.set(id, r); return el;
  };
  box.append(h('h2', null, 'New battle music'));
  /* a piece that grows by what happens in the game: a button for each step of it (Session 4050) */
  const grows = (id, what, names, go) => { const btns = h('div', 'mp-btns'), all = names.map((n, i) => { const b = h('button', null, n); b.addEventListener('click', () => { go(i); all.forEach((q) => q.classList.toggle('is-on', q === b)); }); return b; }); all[0].classList.add('is-on'); btns.append(h('span', 'mp-what', what + ': '), ...all); rows.get(id).el.append(btns); };
  for (const [id, P] of Object.entries(PIECES)) box.append(row(id, P.name, P.where, true));
  grows('giant', 'The fight', ['Part one', 'Part two', 'Part three', 'His hand comes down'], (i) => { if (i < 3) return Battle.grow(i + 1, i > 0); const s = snd(); if (!s) return; s.dip(0.88, 1.3); setTimeout(() => { s.play('giant_slam', { vol: 1.2, pitch: 0.5 }); s.play('giant_fall', { vol: 0.5, pitch: 0.6 }); }, 980); });
  { /* each alone, or over the boss music if that is playing: the music steps back for it, as it does in the fight */
    const el = h('div', 'mp-row'), btns = h('div', 'mp-btns'); el.append(h('div', 'mp-name', 'Its voice, one sound at a time'), btns);
    for (const [name, label, d, then, wait] of VOICE) { const b = h('button', null, label); b.addEventListener('click', () => { const s = snd(); if (!s) return; s.listener(0, 0, 0, 0); const at = { x: 0, y: 2, z: -d }; if (name === 'lv_rumble') { const t0 = performance.now(), go = setInterval(() => { const u = (performance.now() - t0) / 6000; if (u >= 1) return clearInterval(go); s.hold('lv_rumble', 0.15 + 0.85 * Math.sin(Math.PI * Math.min(1, u * 0.6)) ** 2, Math.min(1, u * 1.2)); }, 50); return; } cry(name, at, 1, HERE); if (then) setTimeout(() => cry(then, at, 1, HERE), wait * 1000); }); btns.append(b); }
    box.append(h('h2', null, 'The Sky Leviathan: what you hear (new)'), h('p', 'mp-what', 'Remade lower, louder and heavier. Good speakers or headphones will show the most of it. Press Play on The Keeper above first to hear them over the fight’s music.'), el);
  }
  /* two of each to choose between, and the first ones beside them, until Michael has chosen */
  const set = (title, what, ids) => { box.append(h('h2', null, title), h('p', 'mp-what', what)); for (const [id, name, where] of ids) { const P = WALKED[id]; box.append(row(id, name || P.name, where || P.where, 'town')); } };
  set('The Mark’s city by day', 'Written again: slow, low and hard, after the Keep’s. The game plays the new one.', [['mark-day', 'New'], ['mark-day-old', 'The one before']]);
  set('The Mark’s city by night', 'Written again: one cello, alone. The game plays the new one.', [['mark-night', 'New'], ['mark-night-old', 'The one before']]);
  set('The rest of the Mark, the snowy island', 'The open snow and the Keep are as you heard them. The last is hardly music: a hum for the hall where the giant is.', ['mark-snow', 'mark-keep', 'mark-hum'].map((id) => [id]));
  grows('mark-hum', 'His faces awake', ['None', 'One', 'Two', 'Three'], (i) => Wood.grow('mark-hum', i));
  box.append(h('h2', null, 'The Mark: what you hear there (new)'), h('p', 'mp-what', 'Each place by itself, with no music. Ten seconds of each is enough.'));
  for (const [id, L] of Object.entries({ ...MARK_AIR, ...MARKIN_AIR })) box.append(row(id, L[0], L[1], false));
  set('The Gilded Coast: the capital by day (choose one)', 'Two new ones, bigger. The game plays the first until you choose.', [['coast-day-a', '1. Brass and drums'], ['coast-day-b', '2. Strings in three'], ['coast-day', 'The one before', 'Strings and a harpsichord: the one you found too prim.']]);
  set('The Gilded Coast: the capital by night', 'The brass tune, dark, with a pulse under it.', [['coast-night-a', 'New'], ['coast-night', 'The one before']]);
  set('The Gilded Coast: where the country opens (choose one)', 'Each opens for eight seconds, plays its tune once at full size, and settles after about a minute. In the game that happens as you walk up to the cliff’s edge, once a visit.', [['coast-lip-a', '1. Brass'], ['coast-lip-b', '2. Strings and harp'], ['coast-lip', 'The one before']]);
  set('The Gilded Coast: the poor port', 'As it was.', [['coast-port']]);
  box.append(h('h2', null, 'The Gilded Coast: what you hear there (new)'), h('p', 'mp-what', 'Each place by itself, with no music. Ten seconds of each is enough.'));
  for (const [id, L] of Object.entries(COAST_AIR)) box.append(row(id, L[0], L[1], false));
  box.append(h('h2', null, 'The Deepwood (new)'), h('p', 'mp-what', 'Three pieces for walking the second region, one for each part of it. They share four notes: A, up to D, down to C, down to G. On the road they are the first bar of the tune; in the open wood a low clarinet plays them at half the pace; under the great trees one high voice plays them very slowly. Each is thinner by night.'));
  for (const [id, P] of Object.entries(WOOD)) box.append(row(id, P.name, P.where, 'wood'));
  box.append(h('h2', null, 'Hearthwick, the road town (new)'), h('p', 'mp-what', 'One tune, four ways of hearing it. It begins with the same four notes as the road’s tune (A, up to D, down to C, down to G) and then, where the road’s wanders on, comes home. A fiddle and a small drum are new here. Play the evening, then press Play on the inn while it runs: the tune should not start again, only come nearer, as when you walk in at the door.'));
  for (const [id, P] of Object.entries(TOWNS)) box.append(row(id, P.name, P.where, 'town'));
  box.append(h('h2', null, 'Ironhaven, the city (new)'), h('p', 'mp-what', 'Three pieces that share four notes: F, down to C, up to D, up to G. They are the wood’s four turned upside down. On the ridge a far horn plays them alone, and the whole orchestra has them at 0:48 and again at 1:52. By day they begin a tune at a walk. By night the tune stops one note short, and a bell plays the note that is missing. Each ends in half a minute of quiet before it begins again.'));
  for (const [id, P] of Object.entries(IRON)) box.append(row(id, P.name, P.where, id === 'iron-seen' ? 'wood' : 'town'));
  box.append(h('h2', null, 'The Vault of the Tide (new)'), h('p', 'mp-what', 'Two pieces for the drowned hall. The first plays while its water is still: a few low notes, one reed, long gaps. The second plays only while the water drains, begins in the same mood, and is at its largest as the floor comes clear, about a minute in. Press Play on the first, wait a little, then on the second.'));
  for (const [id, P] of Object.entries(VAULT)) box.append(row(id, P.name, P.where, 'town'));
  box.append(h('h2', null, 'The rest of the game'));
  for (const [id, name, what] of OTHERS) box.append(row(id, name, what, false));
  const foot = h('div', 'mp-btns'), home = h('a', 'mp-b', 'To the game'); home.href = location.pathname; foot.append(home); box.append(foot);
  root.append(box); document.body.appendChild(root); mark();
  const drew = G.noDraw; G.noDraw = true; G.musicPage = { play, hear, stop, get playing() { return playing; }, close() { stop(); if (S0) S0.ambience = asked; if (G.sound) G.sound.demo(null); G.noDraw = drew; root.remove(); clearInterval(tick); } };
  /* what is sounding, said plainly: the part of a battle piece, and whether its players are the recorded ones yet */
  const PART = { wait: 'fetching the orchestra…', held: 'held', intro: 'opening', body: 'playing', end: 'ending' };
  const tick = setInterval(() => {
    const s = G.sound, b = s && s.battle ? s.battle() : null;
    if (playing && PIECES[playing]) {
      if (b && !b.piece && !b.part) { playing = null; lifted = false; mark(); now.textContent = 'Nothing is playing.'; return; }
      now.textContent = PIECES[playing].name + ': ' + (b ? (PART[b.part] || '') + (b.part === 'body' ? ', time round ' + (b.lap + 1) + (b.lift ? ', lifted' : '') : '') + (b.recorded ? '' : b.failed ? ' (the recorded notes did not load: this is the stand-in orchestra)' : b.part === 'wait' ? '' : ' (stand-in orchestra until the recorded notes arrive)') : '');
    } else if (playing && WALKED[playing]) { const w = s && s.wood ? s.wood() : null, me = w ? w.pieces[playing] : null; now.textContent = WALKED[playing].name + ': ' + (!me || me.waiting ? 'fetching the players…' : 'playing, time round ' + (me.lap + 1) + (dark && (WOOD[playing] || playing === 'iron-seen') ? ', by night' : '') + (w.recorded ? '' : w.failed ? ' (the recorded notes did not load: these are stand-in instruments)' : ' (stand-in instruments until the recorded notes arrive)')); }
    else if (LISTEN[playing]) now.textContent = LISTEN[playing][0] + ': playing';
    else now.textContent = playing ? (OTHERS.find((o) => o[0] === playing) || [0, ''])[1] + ': playing' : 'Nothing is playing.';
  }, 250);
}

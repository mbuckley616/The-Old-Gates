// The jump-ins of the challenge and of the register of saves (backlog 3.8; Session 3598), handed to game/jumps.js as rows.
// The register's holds three invented characters, laid down on the jump-in's own rows (`Save.lay` refuses the player's):
// each save is a whole one, a real jump-in's place with that jump-in's own setup, so that loading one works. Their
// names and numbers are stand-ins; their pictures are files (ui/register/), drawn from the same places.
import { G } from './ctx.js';
import { S, newGame, earn } from './state.js';
import { Save } from './save.js';
import { Picture } from './picture.js';
import { setChallenge } from './challenge.js';
import { TORS, torFoot } from '../world/layout.js';

const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/* who, slot, the jump-in it stands in (and its picture's name), the day, the level, the gold, how long ago it was written */
const LAID = [
  ['', 's1', 'greywatch', 16, 9, 214, 3 * HOUR], ['', 's2', 'standing-stones', 14, 8, 171, 5 * HOUR], ['', 's3', 'falls-ledge', 9, 5, 96, 1.1 * DAY], ['', 's4', 'hamlet', 3, 2, 31, 3 * DAY], ['', 'back', 'ironhaven-causeway', 19, 10, 260, 40 * MIN],
  ['k1', '', 'tor-top', 6, 4, 58, 5 * DAY], ['k1', 's1', 'crypt', 2, 1, 12, 6 * DAY],
  ['k2', '', 'mill', 5, 3, 40, 21 * DAY],
];
const NAMES = { '': 'Aoife', k1: 'Tadhg', k2: 'Wanderer' };
export const shown = LAID.map((q) => q[2]);

/* `rows`: the other jump-ins, for their places and their setups */
export const saveJumps = (rows, { after }) => {
  const chief = rows['greywatch-chief'];
  const at = (step, name, what, say) => ({ ...chief, name: 'The Outlaw Chief on ' + name, what, say, setup() { chief.setup(); setChallenge(step); } });
  function invent() {
    const c = S.c, w = S.w, now = Date.now();
    for (const [who, slot, id, day, level, gold, was] of LAID) {
      const j = rows[id]; if (!j) continue; newGame(j.make); S.w.hour = j.hour ?? 12; j.setup();
      const [x, z, yaw] = j.at; Object.assign(S.w, { zone: j.zone || 'vale', x, z, y: j.y ?? null, yaw: yaw || 0, day, wrote: now - was }); Object.assign(S.c, { name: NAMES[who], level, gold });
      const e = Save.lay(who, slot, S.c, S.w); if (e) Picture.plant(e.key, e, 'ui/register/' + id + '.jpg');
    }
    S.c = c; S.w = w; S.c.name = NAMES['']; S.c.level = 10; S.w.day = 19;
  }
  return {
    register: { name: 'Your saves', what: 'The page of saves opens by itself over a quiet hill, showing three made-up characters. Your own saves are not touched. Up and down choose, left and right change column, Enter loads. Make a new save on the first row, load one of the others, or delete one: deleting is asked twice. The same page is under Save and Load on the pause, and under Load on the title.', hour: 10.4,
      say: 'The saves open by themselves. These are made up; yours are not touched.',
      get at() { const f = torFoot(TORS.find((t) => t.id === 'tor-knoll')); return [f.at[0], f.at[1], Math.atan2(-(f.face[0] - f.at[0]), -(f.face[1] - f.at[1]))]; },
      setup() { rows.journal.setup(); earn(180, true); S.w.hour = 10.4; invent(); }, open() { after(1.6, () => { if (G.jumped === 'register' && !G.Panels.current) G.Panels.open('register', 'load'); }); } },
    'chief-novice': at(0, 'Novice', 'The Outlaw Chief in the ruined fort, with the challenge set to Novice, the easiest of five: your blows do twice the damage and his do half. Everything else about him is the same. Change it at any time: Esc, then Challenge.', 'The Outlaw Chief on Novice. Esc, then Challenge, to change it.'),
    'chief-master': at(4, 'Master', 'The Outlaw Chief in the ruined fort, with the challenge set to Master, the hardest of five: your blows do half the damage and his do twice as much. Everything else about him is the same. Change it at any time: Esc, then Challenge.', 'The Outlaw Chief on Master. Esc, then Challenge, to change it.'),
  };
};

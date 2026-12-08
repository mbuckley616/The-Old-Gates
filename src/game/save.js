// The save, in two rows: who you are (og2.save.c) and the world you did it in (og2.save.w). They are written
// together and read together, but neither needs the other's shape, so one could travel without the other.
import { G } from './ctx.js';
import { S, newGame } from './state.js';

let KC = 'og2.save.c', KW = 'og2.save.w';
const plain = (v) => v && typeof v === 'object' && !Array.isArray(v);
function merge(into, from) { for (const k in from) { if (plain(from[k]) && plain(into[k])) merge(into[k], from[k]); else into[k] = from[k]; } }

export const Save = {
  // a jump-in keeps rows of its own (game/jumps.js): after this, nothing reads or writes the player's
  rows(prefix) { KC = prefix + '.c'; KW = prefix + '.w'; },
  has() { try { return !!localStorage.getItem(KC) && !!localStorage.getItem(KW); } catch (e) { return false; } },
  write() {
    const p = G.player; if (!G.started || !p || p.dead) return false;
    S.c.hp = p.hp; S.c.flasks = p.flasks; S.c.mp = p.mp;
    S.w.zone = G.zone; S.w.x = p.pos.x; S.w.z = p.pos.z; S.w.yaw = p.yaw; S.w.hour = G.sky.hour;
    try { localStorage.setItem(KC, JSON.stringify(S.c)); localStorage.setItem(KW, JSON.stringify(S.w)); return true; } catch (e) { return false; }
  },
  read() {
    try {
      const c = JSON.parse(localStorage.getItem(KC)), w = JSON.parse(localStorage.getItem(KW)); if (!c || !w) return false;
      newGame(); merge(S.c, c); merge(S.w, w); return true;
    } catch (e) { return false; }
  },
  clear() { try { localStorage.removeItem(KC); localStorage.removeItem(KW); } catch (e) { /* no store */ } },
};

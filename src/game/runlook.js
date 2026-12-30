/* global THREE */
// The jump-ins `run-sprint` and `run-wind` (Session 4094): open ground, a slalom of posts and a hill, to feel how a body runs (actors/stride.js). The use key changes the way he runs, round the ways there are and the old one, so that one can be
// held against another. It stands while its link is open; nothing of it is saved, and the way goes back to the game's own when one leaves.
import { G } from './ctx.js';
import { S } from './state.js';
import { addSpot } from './play.js';
import { RUN, WAYS } from '../actors/stride.js';
import { Zones } from '../world/collide.js';
import { heightAt } from '../world/land.js';
import { Mesher, SURF } from '../world/kit.js';

const IDS = ['run-sprint', 'run-wind'], AT = [12, 158], OWN = RUN.way, ROUND = [OWN, ...Object.keys(WAYS).filter((k) => k !== OWN), 'old'], NAMES = { driving: 'driving: high knees and a strong push', light: 'light: quick feet, upright', heavy: 'heavy: low, wide and rolling', old: 'the old way' };
const next = () => ROUND[(ROUND.indexOf(RUN.way) + 1) % ROUND.length];
export const Field = {
  mesh: null, made: [], spot: null,
  make() {
    if (this.mesh) return; const M = new Mesher(4094), zone = Zones.vale, [X, Z] = AT;
    const post = (x, z, h, r, ink) => { const y = heightAt(x, z); M.ink(ink, SURF.wood, 0.06).box(x, y + h / 2 - 0.2, z, r, h / 2 + 0.2, r); M.ink(0xd8cfb4, SURF.wood, 0.03).box(x, y + h - 0.12, z, r + 0.012, 0.09, r + 0.012); this.made.push(zone.circle(x, z, r + 0.05, y - 1, y + h)); };
    /* the slalom: nine posts, five metres between them, straight ahead; then a gate at the hill's foot */
    for (let i = 0; i < 9; i++) post(X, Z - 16 - i * 5, 1.7, 0.07, i & 1 ? 0x8a4a32 : 0x6d5233); for (const e of [-1, 1]) post(X + e * 2.6, Z - 66, 2.6, 0.1, 0x5c4329);
    this.mesh = M.mesh('run-look'); this.mesh.castShadow = this.mesh.receiveShadow = true; G.scene.add(this.mesh);
    if (!this.spot) addSpot((this.spot = { id: 'run-look', zone: 'vale', x: X, z: Z, r: 3, label: '', when() { if (!Field.mesh) return false; const p = G.player.pos; this.x = p.x; this.z = p.z; this.label = 'Run another way (now: ' + (RUN.way === 'old' ? 'old' : WAYS[RUN.way].name) + ')'; return true; }, act() { RUN.way = next(); G.emit('note', 'Now ' + NAMES[RUN.way] + '.'); } }));
    this.tick = { update: () => { if (!IDS.includes(G.jumped) || G.zone !== 'vale') this.end(); } }; G.actors.push(this.tick);
  },
  end() { if (!this.mesh) return; RUN.way = OWN; G.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; for (const it of this.made) it.dead = true; this.made.length = 0; const i = G.actors.indexOf(this.tick); if (i >= 0) G.actors.splice(i, 1); },
};
const at = [AT[0], AT[1], 0], kit = (carry) => { carry('steel_sword', 'studded_coat'); };
export const runLook = ({ arrived, carry, hand }) => ({
  'run-sprint': { name: 'Running, the new way and the old', what: 'A test: open ground, a line of posts and a hill beyond them. Hold forward and sprint; weave between the posts; turn right about; stop dead; run up the hill and down. The use key changes how you run: driving, light, heavy, and the old way last. Your speed is the same in all four.', hour: 10.5,
    say: 'Hold sprint and weave between the posts. The use key changes the way you run.', at, setup() { arrived(); kit(carry); hand(20, 10, 10, 10, 5, 10, 10); }, open() { Field.make(); } },
  'run-wind': { name: 'Running on the wind, the new way and the old', what: 'A test: the same ground with the wind’s run earned, so that holding sprint gathers speed until the magicka is gone. The use key changes how you run, as on the other.', hour: 10.5,
    say: 'Hold sprint to run on the wind. The use key changes the way you run.', at, setup() { arrived(); kit(carry); hand(20, 10, 10, 10, 5, 10, 10); S.c.swift = true; }, open() { Field.make(); } },
});

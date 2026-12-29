// The recorded voices as a table (Session 3935): which there are, how many takes of each moment, how loud each moment is, and where the files are. The game's use of it is
// core/voicelist.js, whose head is the rule; index.html?voices plays it (src/voicespage.js); tools/voiceset.py makes the files. It imports nothing.
//
// THE RULE FOR EVERY VOICE (Michael, 28 Dec 2026: "We're flirting with a high T / low M rating at the moment, those voices sound like high M"; Session 3996): a high T, never more. A person hurt or
// killed is a breath knocked out or a grunt that falls away: no scream, no gurgle, nothing drawn out. In numbers, for every take of a person's `hurt` and `death`: no longer than 1.5 s; within 10 dB
// of its loudest for no more than 0.65 s; and that time, multiplied by the share of the sound that lies from 1 to 4 kHz, where a scream does, no more than 0.25 s. The three he turned away held on for
// 0.9 to 1.5 s, and came to 0.45 to 0.6. tools/voiceset.py prints all three for every cry and says TOO MUCH; the smoke suite holds the files to the first two.
const DIR = new URL('../../sounds/voices/', import.meta.url).href;
/* the moments, in everyday words */
export const MOMENTS = { hurt: 'Hurt', death: 'Killed', light: 'Quick swing', heavy: 'Heavy swing', jump: 'Jump', land: 'Hard landing', shout: 'Sees you', bellow: 'The chief’s call', growl: 'Growl', bark: 'Bite', yelp: 'Yelp', roar: 'Roar', huff: 'Huff', groan: 'Groan', grunt: 'Grunt', squeal: 'Squeal', bleat: 'Bleat', snort: 'Snort', whinny: 'Whinny' };
/* how many takes there are of each. `turn`: how far a take may be turned up or down, a share of its pitch */
export const VOICES = {
  man: { name: 'You, a man', turn: 0.03, takes: { hurt: 4, death: 2, light: 4, heavy: 3, jump: 2, land: 2 } },
  woman: { name: 'You, a woman', turn: 0.03, takes: { hurt: 4, death: 2, light: 3, heavy: 3, jump: 2, land: 2 } },
  outlaw: { name: 'Outlaws, soldiers and guards: the first voice', turn: 0.03, takes: { hurt: 4, death: 3, light: 3, heavy: 3, shout: 3, bellow: 2 } },
  outlaw2: { name: 'Outlaws, soldiers and guards: the second voice', turn: 0.03, takes: { hurt: 4, death: 3, light: 3, heavy: 3, shout: 3 } },
  wolf: { name: 'A wolf', turn: 0.06, takes: { growl: 4, bark: 3, yelp: 2 } },
  bear: { name: 'A bear', turn: 0.05, takes: { roar: 2, growl: 2, huff: 2, groan: 2 } },
  troll: { name: 'A troll', turn: 0.05, takes: { roar: 3, grunt: 3 } },
  dead: { name: 'The dead', turn: 0.05, takes: { groan: 3, grunt: 2, death: 2 } },
  boar: { name: 'A boar', turn: 0.06, takes: { grunt: 2, squeal: 2 } },
  goat: { name: 'A goat', turn: 0.06, takes: { bleat: 3 } },
  horse: { name: 'A horse', turn: 0.04, takes: { snort: 2, whinny: 1 } },
};
/* how loud each moment is beside the others, in decibels, and how much of the place's echo is on it near by. The game's own sounds of the same moments were measured
   first (tools/sounds.mjs) and these stand about where they did; a blow's effort is under the blade, a death over everything a man does but his shout */
export const LOUD = {
  hurt: [-4, 0.08], death: [0, 0.25], light: [-10, 0.05], heavy: [-6, 0.06], jump: [-12, 0.04], land: [-8, 0.05], shout: [1, 0.25], bellow: [2, 0.4],
  growl: [-1.5, 0.1], bark: [-4, 0.12], yelp: [-4, 0.15], roar: [2, 0.4], huff: [-5, 0.1], groan: [-3, 0.35], grunt: [-6, 0.12], squeal: [-4, 0.15], bleat: [-6, 0.12], snort: [-12, 0.08], whinny: [-9, 0.2],
};
/* THE ONE LINE THAT TAKES A RECORDING OUT, should a maker's leave turn out not to be what we were told. Name a take ('wolf-growl-1'), a moment ('wolf-yelp') or a whole voice ('goat'): it is neither
   fetched nor played any more, here or on the page of voices, and where nothing is left the game's old sound is back. The last column of sounds/voices/CREDITS.md says what to write for each maker.
   Then delete those files */
export const LEFT_OUT = [];
/* what he has not heard yet, named as in LEFT_OUT: marked *new* on the page of voices, with a button that plays only these. Whoever changes a take puts it here, and empties the list of what he has passed */
export const NEW = ['outlaw-death', 'man-death-1', 'woman-death-1', 'wolf-bark', 'wolf-yelp'];
export const isNew = (f) => NEW.some((o) => f === o || f.startsWith(o + '-'));
const out = (f) => LEFT_OUT.some((o) => f === o || f.startsWith(o + '-'));
export const files = (voice, moments = Object.keys(VOICES[voice].takes)) => moments.flatMap((m) => Array.from({ length: VOICES[voice].takes[m] || 0 }, (_, i) => `${voice}-${m}-${i + 1}`)).filter((f) => !out(f));
export const has = (voice, moment) => !!VOICES[voice] && files(voice, [moment]).length > 0;
export const urlOf = (file) => DIR + file + '.mp3';
export const gainOf = (moment) => 10 ** (LOUD[moment][0] / 20);
/* an mp3 has a moment of nothing at its head, and not the same moment in every browser */
export function headOf(b) { const d = b.getChannelData(0), n = Math.min(d.length, Math.round(b.sampleRate * 0.2)); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.004) return Math.max(0, i / b.sampleRate - 0.002); return 0; }

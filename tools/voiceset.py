#!/usr/bin/env python3
"""Makes `sounds/voices/`, the recorded voices of people and creatures, and says how alike each voice's takes are (Session 3935).

    python3 tools/voiceset.py <folder of the makers' packs> [--only=man,wolf-bark,outlaw-death-1] [--dry]

The packs are not in the repository: sounds/voices/CREDITS.md names each, its maker and its page, and the paths in TAKES are as the public
mirrors named there lay them out. Needs numpy, scipy and ffmpeg. `--dry` measures and writes no sound.

One set is what this is for (Michael, 28 Dec 2026: "some of the recorded ones sound too different from one another"). Every take goes one road:
cut to the one sound, turned by its voice's pitch, cleared of rumble, its tail let down to silence where a room or a tape's noise is left in it,
drawn toward the tone its kind has (KIND: the mean of the kind's own takes, over broad bands, never more than LIMIT decibels), brought to one
loudness, and its peak rounded. How loud each moment is in the game is the game's to say (src/core/voicelist.js), so no file carries it.
The table it prints is before and after: how far a voice's takes lie from one another in brightness, in tone and in loudness."""
import glob, json, os, subprocess, sys
import numpy as np
from scipy import signal

SR, LOUD, LIMIT, PULL = 32000, -20.0, 9.0, 0.8
PAIN = (1.5, 0.65, 0.25)      # the most a cry of pain may be: seconds long, seconds held loud, seconds of scream in it
ADV = 'oga-9/voice-clip-pack-male-adventurer-rpg/RPG Male Adventurer/RPG Male Adventurer/%s.wav'
HAEL = 'oga-11/male-gruntyelling-sounds/yelling sounds/yelling sounds/%s.wav'
CICI = 'oga-10/female-rpg-voice-starter-pack/RPG Voice Starter Pack/RPG Voice Starter Pack/Type %s.wav'
GASP = 'oga-10/voice-clip-packs-for-visual-novels-and-rpgs/Free Voice Clips Pack - Mature Female/Free Voice Clips Pack - Mature Female/noises/gasp1.wav'
NOCT = 'oga-8/female-hurt-grunts-groans/female_hurt_grunts_groans_1.ogg'
VULP, SS = 'ss14/Resources/Audio/Voice/Vulpkanin/%s.ogg', 'ss14/Resources/Audio/Animals/%s.ogg'
ANTUM = 'antum/sounds_src/sounds_%s.flac'
HORSE = 'antum/sounds/sounds_horse_%s.ogg'
TROLL, DEAD = 'oga-10/big-scary-troll-sounds/%s.ogg', 'oga-10/zombie-moans/darsycho__zombie-moans_0.ogg'
HOWL = 'antum/sounds/sounds_wolf_howl.ogg'
BEAST = 'oga-11/animal-or-beast-sounds/beast_or_animal/Beast or Animal/%s.wav'


def one(src, a=None, b=None, rate=1.0, gain=1.0, late=0.0, fall=0.0): return (src, a, b, rate, gain, late, fall)      # fall: a long note made a short cry, let down to a third in so many seconds


def many(pat, names, rate=1.0): return [[one(pat % n, rate=rate)] for n in names]


def cuts(src, spans, rate=1.0): return [[one(src, a, b, rate)] for a, b in spans]


# voice: what its kind is (whose tone it is drawn to), how low it goes, and its takes by the moment; a take is one layer or more
TAKES = {
    'man': ('people', 70, {
        'hurt': many(ADV, ['hurt9', 'hurt5', 'hurt1', 'hurt2']),
        'death': [[one(ADV % 'death0', 0.0, 1.42)], [one(ADV % 'death1')]],
        'light': many(ADV, ['attack2', 'attack6', 'attack0', 'attack8']),
        'heavy': many(ADV, ['attackbig1', 'attackbig2', 'attackbig5']),
        'jump': many(ADV, ['jump0', 'jump1']),
        'land': many(ADV, ['hurt7', 'hurt8']),
    }),
    'woman': ('people', 110, {
        'hurt': [[one(GASP, 0.03, 0.6)]] + many(CICI, ['3/damaged1', '3/damaged2', '3/damaged3']),
        'death': cuts(NOCT, [(9.36, 10.28), (11.68, 12.54)]),
        'light': many(CICI, ['2/attack1', '3/attack1', '2/jump3']),
        'heavy': many(CICI, ['2/attack2', '3/attack2', '3/attack3']),
        'jump': many(CICI, ['3/jump2', '2/jump2']),
        'land': many(CICI, ['3/jump3', '3/jump1']),
    }),
    'outlaw': ('people', 70, {
        'hurt': many(HAEL, ['3yell3', '3yell4', '3grunt1', 'yell13']),
        'death': many(HAEL, ['yell3', 'yell8', '3grunt6']),
        'light': many(HAEL, ['3grunt3', '3grunt5', 'yell6']),
        'heavy': many(HAEL, ['3yell8', '3yell5', 'yell12']),
        'shout': many(HAEL, ['3yell2', '3yell11', '3yell12']),
        'bellow': many(HAEL, ['3yell1', 'yell10'], 0.88),
    }),
    'outlaw2': ('people', 70, {
        'hurt': many(HAEL, ['1yell6', '1yell14', '1yell10', '1yell8'], 0.9),
        'death': many(HAEL, ['2yell9', '2yell7', '1yell3'], 0.9),
        'light': many(HAEL, ['1yell1', '1yell7', '1yell2'], 0.9),
        'heavy': many(HAEL, ['1yell12', '1yell16', '1yell11'], 0.9),
        'shout': many(HAEL, ['1yell5', '2yell11', '2yell8'], 0.9),
    }),
    'wolf': ('beasts', 60, {
        'growl': [[one(VULP % 'dog_snarl1', 0.02, 1.98, 0.86), one(ANTUM % 'wolf_snarl', rate=0.94, gain=0.45)],
                  [one(VULP % 'dog_growl1', rate=0.9)], [one(VULP % 'dog_growl2', 0.06, 0.55, 0.9)], [one(VULP % 'dog_growl3', 0.05, 0.58, 0.9)]],
        'bark': [[one(VULP % 'dog_snarl2', 0.45, 0.86, 0.9)], [one(VULP % 'dog_snarl3', 0.70, 1.24, 0.9)], [one(VULP % 'dog_snarl2', 1.00, 1.40, 0.86)]],      # the first growl's own animal, snapping
        'yelp': [[one(HOWL, 1.42, 1.90, 1.5, fall=0.14), one(VULP % 'dog_snarl2', 0.48, 0.78, 1.1, 0.4, fall=0.05)], [one(HOWL, 1.20, 1.88, 1.7, fall=0.11), one(VULP % 'dog_snarl3', 0.74, 1.04, 1.15, 0.35, fall=0.05)]],      # a wolf's howl where it falls, quickened, with the snarl at its head
    }),
    'bear': ('beasts', 45, {
        'roar': [[one(ANTUM % 'bear_01', rate=0.72), one(ANTUM % 'lion_bellow', rate=0.8, gain=0.8)],
                 [one(ANTUM % 'bear_02', rate=0.68), one(ANTUM % 'lion_bellow', rate=0.72, gain=0.8)]],
        'growl': [[one(BEAST % 'Growl 1', 0.13, 1.7, 0.92)], [one(BEAST % 'Growl 2', 0.11, 1.7, 0.95)]],
        'huff': [[one(BEAST % 'Voice 1', rate=0.9)], [one(BEAST % 'Voice 2', rate=0.9)]],
        'groan': [[one(ANTUM % 'bear_01', rate=0.55), one(BEAST % 'Growl 2', 0.6, 2.6, 0.85, 0.6)],
                  [one(ANTUM % 'bear_02', rate=0.52), one(BEAST % 'Growl 1', 0.6, 2.6, 0.85, 0.6)]],
    }),
    'troll': ('beasts', 45, {
        'roar': [[one(TROLL % 'scrapped-troll-sounds', 1.63, 3.76, 0.86), one(ANTUM % 'lion_bellow', rate=0.6, gain=0.6)],
                 [one(TROLL % 'scrapped-troll-sounds', 0.0, 1.29, 0.86), one(ANTUM % 'lion_bellow', rate=0.62, gain=0.6)],
                 [one(TROLL % 'troll-roars_0', 7.06, 8.73, 0.84), one(ANTUM % 'lion_bellow', rate=0.58, gain=0.6)]],
        'grunt': cuts(TROLL % 'troll-idle-noises_0', [(6.91, 8.48), (16.81, 18.77), (3.94, 5.85)], 0.92),
    }),
    'dead': ('beasts', 60, {
        'groan': cuts(DEAD, [(6.65, 8.89), (0.27, 2.79), (3.66, 6.20)], 0.94),
        'grunt': cuts(DEAD, [(9.32, 10.18), (10.43, 11.24)], 0.94),
        'death': cuts(DEAD, [(11.48, 14.27), (14.80, 15.67)], 0.88),
    }),
    'boar': ('beasts', 60, {
        'grunt': [[one('oga/boar-0/boar_0.ogg', rate=0.8)], [one(SS % 'pig_oink', rate=0.7)]],
        'squeal': [[one('oga-8/baby-animals-sounds-pack/**/Squeal.ogg', 0, 1.13, 0.86)], [one('oga-8/baby-animals-sounds-pack/**/Squeal.ogg', 0, 1.13, 0.74)]],
    }),
    'goat': ('beasts', 90, {'bleat': [[one(ANTUM % ('goat_bleat_0%d' % n))] for n in (1, 2, 3)]}),
    'horse': ('beasts', 60, {
        'snort': [[one(HORSE % 'snort_01', 0.31, 1.41)], [one(HORSE % 'snort_02')]],
        'whinny': [[one(HORSE % 'neigh_02')]],
    }),
}

EDGE = np.array([60, 120, 240, 480, 960, 1920, 3840, 7680, 14000.0])      # octaves: broad enough that a pitch is not mistaken for a tone
MID = np.sqrt(EDGE[1:] * EDGE[:-1])


def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def loud(x):
    """how loud it is by the ear's own weights (BS.1770), over its loudest 0.4 s"""
    y = signal.sosfilt(signal.butter(2, 60, 'highpass', fs=SR, output='sos'), x)
    b, a = signal.butter(1, 1500, 'highpass', fs=SR)
    y = y + 0.585 * signal.lfilter(b, a, y)
    n = int(0.4 * SR); c = np.cumsum(np.r_[0, np.pad(y, (0, max(0, n - len(y) + 1))) ** 2])
    return 10 * np.log10((c[n:] - c[:-n]).max() / n + 1e-12)


def env(x, w=0.01):
    n = int(w * SR); m = len(x) // n
    return np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1) + 1e-14)


def trim(x, under=0.03):
    e = env(x); on = np.nonzero(e > e.max() * under)[0]; n = int(0.01 * SR)
    return x[max(0, on[0] - 1) * n:(on[-1] + 3) * n]


def bands(x):
    P = np.abs(np.fft.rfft(x, max(len(x), 8192))) ** 2; f = np.fft.rfftfreq(max(len(x), 8192), 1 / SR)
    return 10 * np.log10(np.array([P[(f >= a) & (f < b)].sum() for a, b in zip(EDGE, EDGE[1:])]) / P[f > 60].sum() + 1e-7)


def bright(x):
    P = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); s = f > 60
    return 2 ** ((P[s] * np.log2(f[s])).sum() / P[s].sum())


def tail(x):
    """how long the last of it takes to go from its loudest to a tenth: a room, or a long breath"""
    e = env(x); k = e.argmax(); on = np.nonzero(e[k:] > e.max() * 0.1)[0]
    return on[-1] * 0.01


def dry(x, floor=-34.0):
    """what lies far under the loudest of it (a tape's hiss, the end of a room) is let down twice as fast as it falls"""
    n = int(0.01 * SR); e = np.convolve(np.pad(env(x), 2, 'edge'), np.ones(5) / 5, 'valid'); d = 20 * np.log10(e / e.max())
    g = np.where(d < floor, 10 ** ((d - floor) / 20), 1.0)
    return x * np.interp(np.arange(len(x)), (np.arange(len(g)) + 0.5) * n, g)


def raw(root, take, low):
    out = np.zeros(0)
    for src, a, b, rate, gain, late, fall in take:
        found = sorted(glob.glob(os.path.join(glob.escape(root), src), recursive=True))
        if not found: raise SystemExit('no such take: ' + src)
        x = load(found[0])
        if a is not None: x = x[int(a * SR):int(b * SR)]
        x = trim(x) if a is None or len(take) == 1 else x
        if rate != 1: x = signal.resample(x, int(len(x) / rate))
        if fall: x = x / np.interp(np.arange(len(x)), np.arange(len(env(x, 0.03))) * int(0.03 * SR), np.maximum(env(x, 0.03), 0.1 * env(x, 0.03).max())); x *= np.exp(-np.arange(len(x)) / SR / fall)
        x = x / (10 ** ((loud(x) - LOUD) / 20)) * gain; n = int(late * SR)
        out = np.pad(out, (0, max(0, n + len(x) - len(out)))); out[n:n + len(x)] += x
    return signal.sosfiltfilt(signal.butter(2, low, 'highpass', fs=SR, output='sos'), out)


def tone(x, want, low):
    g = np.clip(PULL * (want - bands(x)), -LIMIT, LIMIT); g[MID < low] = 0; g -= np.average(g, weights=10 ** (bands(x) / 10) + 1e-3)
    f = np.r_[0, MID, SR / 2]; G = 10 ** (np.r_[g[0], g, g[-1]] / 20)
    grid = np.linspace(0, SR / 2, 513); h = signal.firwin2(1023, grid, np.interp(np.log2(np.maximum(grid, 20)), np.log2(np.maximum(f, 20)), G), fs=SR)
    return signal.fftconvolve(x, h)[511:511 + len(x)]


def finish(x):
    x = signal.sosfiltfilt(signal.butter(2, 11000, 'lowpass', fs=SR, output='sos'), x); x = trim(dry(x), 0.02)
    a, b = int(0.004 * SR), min(len(x) // 3, int(0.06 * SR)); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    for _ in range(4):
        x = x * 10 ** ((LOUD - loud(x)) / 20); k = 0.6; m = np.abs(x); hot = m > k
        x[hot] = np.sign(x[hot]) * (k + 0.3 * np.tanh((m[hot] - k) / 0.3))
    return x


def cry(x):
    """how hard a cry of pain is to hear: its length, how long it is within 10 dB of its loudest, and that time by the share of it from 1 to 4 kHz, where a scream lies"""
    x = trim(x); e = env(x); P = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); held = (e > e.max() * 10 ** -0.5).sum() * 0.01
    return len(x) / SR, held, held * P[(f >= 1000) & (f < 4000)].sum() / P[f > 60].sum()


def spread(v): return f'{min(v):5.0f} to {max(v):5.0f}'


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; only = next((a[7:].split(',') for a in sys.argv if a.startswith('--only=')), None)
    if not args: raise SystemExit(__doc__)
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sounds', 'voices'); made, rows = {}, []
    was = {(v, m, i): raw(args[0], t, low) for v, (_, low, M) in TAKES.items() for m, T in M.items() for i, t in enumerate(T)}
    # a voice's own tone under 700 Hz, where who it is lies; above it, where the room and the microphone lie, half its own and half its kind's
    mean = {v: np.mean([bands(x) for (w, _, _), x in was.items() if w == v], 0) for v in TAKES}
    for v, (kind, low, M) in TAKES.items():
        kin = np.mean([mean[w] for w in TAKES if TAKES[w][0] == kind], 0); share = np.where(MID > 700, 0.5 if kind == 'people' else 0.25, 0.0)
        for m, T in M.items():
            for i, _ in enumerate(T):
                x = was[v, m, i]; own = np.mean([bands(was[v, m, k]) for k in range(len(T))], 0)      # a shout is brighter than a grunt, and is let be
                want = (0.5 * own + 0.5 * mean[v]) * (1 - share) + kin * share
                made[v, m, i] = finish(tone(tone(x, want, low), want, low))
    print(f"{'voice':9}{'takes':>5}  {'brightness, Hz: before':>26}{'after':>18}  {'tone apart, dB: before':>23}{'after':>7}  {'loudness, dB: before':>21}{'after':>7}  tail, s")
    for v, (_, _, M) in TAKES.items():
        def far(D):
            r = []
            for m, T in M.items():
                B = np.array([bands(D[v, m, i])[1:7] for i in range(len(T))]); r += list(np.abs(B - B.mean(0)).mean(1)) if len(T) > 1 else []
            return np.mean(r)
        ks = [k for k in was if k[0] == v]; src = [load_loud(args[0], TAKES[v][2][k[1]][k[2]]) for k in ks]
        rows.append(v); print(f"{v:9}{len(ks):5}  {spread([bright(was[k]) for k in ks]):>26}{spread([bright(made[k]) for k in ks]):>18}  {far(was):23.1f}{far(made):7.1f}  "
                              f"{max(src) - min(src):21.1f}{max(loud(made[k]) for k in ks) - min(loud(made[k]) for k in ks):7.1f}  {max(tail(was[k]) for k in ks):.2f} to {max(tail(made[k]) for k in ks):.2f}")
    print('\ncries of pain (the rule is at the head of src/core/voicetable.js): length, s; held loud, s; of that, scream, s')
    for (v, m, i), x in made.items():
        if TAKES[v][0] == 'people' and m in ('hurt', 'death'): c = cry(x); print(f"{v}-{m}-{i + 1:<3} {c[0]:.2f} {c[1]:.2f} {c[2]:.2f}{'' if c[0] <= PAIN[0] and c[1] <= PAIN[1] and c[2] <= PAIN[2] else '   TOO MUCH'}")
    if '--dry' in sys.argv: return
    total = 0
    for (v, m, i), x in made.items():
        name = f'{v}-{m}-{i + 1}'; f = os.path.join(out, name + '.mp3')
        if only and not any((name + '-').startswith(o + '-') for o in only): continue
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '72k', f],
                       input=np.r_[np.zeros(int(0.01 * SR)), x, np.zeros(int(0.03 * SR))].astype(np.float32).tobytes(), check=True); total += os.path.getsize(f)
    print(len(made), 'files,', total // 1024, 'KB')


def load_loud(root, take): return loud(load(sorted(glob.glob(os.path.join(glob.escape(root), take[0][0]), recursive=True))[0]))


if __name__ == '__main__': main()

"""The workshop tools/elementpieces.py writes its six pieces with (Session 3915): recorded notes, voices, an amplifier, the machine and the room.
Everything is a numpy array of two columns at 44.1 kHz, and every roll comes off a seeded stream, so that a piece is the same each time it is made."""
import os, re, glob, subprocess, functools, zlib
import numpy as np
from scipy import signal as sg
SR = 44100
ROOT = {}   # the libraries, by a short name: filled in by elementpieces.py
rng = lambda *k: np.random.default_rng(zlib.crc32(repr(k).encode()))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
db = lambda x: 10 ** (x / 20)

# ---- arrays
class Bus:
    def __init__(s, secs): s.x = np.zeros((int(secs * SR), 2)); s.wet = np.zeros_like(s.x)
    def add(s, y, t, vol=1, pan=0, wet=0.2):
        y = np.asarray(y); a = int(round(t * SR)); 
        if y.ndim == 1: th = (pan + 1) * np.pi / 4; y = np.stack([y * np.cos(th), y * np.sin(th)], 1) * 1.2
        elif pan: y = y * [min(1, 1 - pan), min(1, 1 + pan)]
        if a < 0: y = y[-a:].copy(); n = min(len(y), 1300); y[:n] = (y[:n].T * np.linspace(0, 1, n)).T; a = 0
        n = min(len(y), len(s.x) - a)
        if n > 0: s.x[a:a + n] += y[:n] * vol; s.wet[a:a + n] += y[:n] * vol * wet
def env(n, a, r): e = np.ones(n); a = min(int(a * SR), n); r = min(int(r * SR), n); e[:a] *= .5 - .5 * np.cos(np.linspace(0, np.pi, a)); e[n - r:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, r)); return e
def curve(n, pts): t, v = zip(*pts); return np.interp(np.arange(n) / SR, t, v)
def ecurve(n, pts): t, v = zip(*pts); return np.exp(np.interp(np.arange(n) / SR, t, np.log(v)))
def mul(x, e): return x * (e[:, None] if x.ndim == 2 else e)
def filt(x, kind, f, order=2): return sg.sosfilt(sg.butter(order, np.clip(np.array(f) / (SR / 2), 1e-4, .98), kind, output='sos'), x, axis=0)
def bell(x, f, g, q=1.0):
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * q); c = np.cos(w); B = np.array([1 + a * A, -2 * c, 1 - a * A]); D = np.array([1 + a / A, -2 * c, 1 - a / A]); return sg.lfilter(B / D[0], D / D[0], x, axis=0)
def sweep(x, f, q, kind='low', step=64):
    """a two-pole filter whose place moves (f: Hz a sample): the coefficients are set again every `step` samples and nothing in it is reset"""
    st = x.ndim == 2; X = x if st else x[:, None]; y = np.empty_like(X); z = np.zeros((1, 2, X.shape[1])); q = np.broadcast_to(q, len(X))
    for i in range(0, len(X), step):
        w = 2 * np.pi * min(max(f[i], 20), SR * .45) / SR; c = np.cos(w); a = np.sin(w) / (2 * q[i]); d = 1 + a
        b = {'low': [(1 - c) / 2, 1 - c, (1 - c) / 2], 'band': [a, 0, -a], 'high': [(1 + c) / 2, -(1 + c), (1 + c) / 2]}[kind]
        y[i:i + step], z = sg.sosfilt([[b[0] / d, b[1] / d, b[2] / d, 1, -2 * c / d, (1 - a) / d]], X[i:i + step], axis=0, zi=z)
    return y if st else y[:, 0]
def noise(n, r, tilt=0.0):
    """tilt 0 is white, 1 pink, 2 brown"""
    X = np.fft.rfft(r.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X *= np.maximum(f, 25) ** (-tilt / 2) * (f > 20); y = np.fft.irfft(X, n); return y / np.std(y) * .2
def spin(x, turn, wide=.8): th = (np.sin(turn) * wide + 1) * np.pi / 4; return np.stack([x * np.cos(th), x * np.sin(th)], 1) * 1.2

# ---- recordings
@functools.lru_cache(400)
def load(path):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(b, np.float32).reshape(-1, 2).astype(float)
    if not np.abs(x).max(): raise ValueError('silent: ' + path)
    return x / np.abs(x).max()
def rate(x, k):
    """played k times as fast"""
    n = len(x); m = int(n / k); return sg.resample(x, max(8, m), axis=0) if abs(k - 1) > 1e-4 else x.copy()
def take(name, a=0, b=None, k=1.0, fade=(.004, .05), peak=None):
    p = name if os.path.exists(name) else glob.glob(ROOT['fx'].format(name))[0]; x = load(p); x = x[int(a * SR):None if b is None else int(b * SR)]; x = rate(x, k); x = x / (np.abs(x).max() + 1e-9); return mul(x, env(len(x), *fade))
def stretch(name, secs, r, k=1.0, grain=.35):
    """a sound that goes on: pieces of a recording taken here and there and laid over one another, so that it never comes round"""
    x = rate(load(name if os.path.exists(name) else glob.glob(ROOT['fx'].format(name))[0]), k); g = int(grain * SR); w = np.sin(np.linspace(0, np.pi, g)) ** 1.0; h = g // 2; n = int(secs * SR); y = np.zeros((n + 2 * g, 2)); w = np.sin(np.linspace(0, np.pi, g))
    for i in range(0, n + g, h): a = r.integers(0, max(1, len(x) - g)); y[i:i + g] += x[a:a + g] * w[:, None]
    y = y[h:h + n]; return y / (np.std(y) + 1e-9) * .2
STEP = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def midi(s): s = s.strip(); return STEP[s[0].upper()] + (1 if '#' in s else -1 if len(s) > 2 and s[1] == 'b' else 0) + 12 * (int(s[-1]) + 1)
# an instrument: [where, the note in a file's name, how far that name is off the note (an octave in most of these)]
KIT = {
    'flute': ('orch', 'Woodwinds/Flute/susvib/LDFlute_susvib_*_v1_1.wav', r'susvib_([A-G]#?\d)_', 12), 'flutes': ('orch', 'Woodwinds/Flute/stac/LDFlute_stac_*_v2_rr*.wav', r'stac_([A-G]#?\d)_', 12), 'flutex': ('orch', 'Woodwinds/Flute/expvib/*_v1_1.wav', r'expvib_([A-G]#?\d)_', 12),
    'recorder': ('more', 'Aerophones/Edge-blown Aerophones/Baroque Tenor Recorder/SusVib/*.wav', r'SusVib_([A-G]#?\d)_', 12), 'altorec': ('more', 'Aerophones/Edge-blown Aerophones/Baroque Alto Recorder/SusVib/*.wav', r'SusVib_([A-G]#?\d)_', 12),
    'clarinet': ('orch', 'Woodwinds/Clarinet/susLong/*_v2_rr1_sum.wav', r'susLong_([A-G]#?\d)_', 12), 'clarinets': ('orch', 'Woodwinds/Clarinet/stac/*_v2_rr*_sum.wav', r'stac_([A-G]#?\d)_', 12), 'bassoon': ('orch', 'Woodwinds/Bassoon/sus/*_v2_1.wav', r'Bassoon_([A-G]#?\d)_', 12), 'oboe': ('orch', 'Woodwinds/Oboe/Vib/*_v1_Main.wav', r'Vib_([A-G]#?\d)_', 12),
    'harp': ('more', 'Chordophones/Composite Chordophones/Concert Harp/KSHarp_*_f*.wav', r'KSHarp_([A-G]#?\d)_', 0),
    'cello': ('orch', 'Strings/Cello Section/susvib/*_v3_1.wav', r'susvib_([A-G]#?\d)_', 12), 'viola': ('orch', 'Strings/Viola Section/susvib/*_v2_1.wav', r'susvib_([A-G]#?\d)_', 12), 'violin': ('orch', 'Strings/Violin Section/susVib/*_v2.wav', r'susVib_([A-G]#?\d)_', 12), 'fiddle': ('orch', 'Strings/Solo Violin/Arco Vib/*_f.wav', r'Vib_([A-G]#?\d)_', 0),
    'bass': ('orch', 'Strings/Solo Contrabass/SusVib/*_v3_rr1.wav', r'SusVib_([A-G]#?\d)_', 12), 'basspizz': ('orch', 'Strings/Solo Contrabass/Pizz/*_v3_rr*.wav', r'Pizz_([A-G]#?\d)_', 12), 'cellopizz': ('orch', 'Strings/Cello Section/pizzT/*_v2_RR*.wav', r'pizzT_([A-G]#?\d)_', 12), 'violapizz': ('orch', 'Strings/Viola Section/pizz/*_v2_rr*.wav', r'pizz_([A-G]#?\d)_', 12), 'violinpizz': ('orch', 'Strings/Violin Section/Pizz/*_v2_rr*.wav', r'Pizz_([A-G]#?\d)_', 12),
    'tuba': ('orch', 'Brass/Tuba/sus/*_v3_rr1_Mid.wav', r'sus_([A-G]#?\d)_', 12), 'tubas': ('orch', 'Brass/Tuba/stac/*_v2_rr*_Sum.wav', r'stac_([A-G]#?\d)_', 12), 'horn': ('orch', 'Brass/F Horn/sus/*_v2_1.wav', r'sus_([A-G]#?\d)_', 12), 'trombone': ('orch', 'Brass/Tenor Trombone/sus/*_v2_1.wav', r'sus_([A-G]#?\d)_', 12), 'trumpet': ('orch', 'Brass/Trumpet/sus/*_v1_rr1.wav', r'sus_([A-G]#?\d)_', 12),
    'piano': ('more', 'Chordophones/Zithers/Grand Piano, Steinway B/Sus/*_vl4_rr1.wav', r'Close_([A-G]#?\d)_', 0), 'chime': ('more', 'Idiophones/Struck Idiophones/Hand Chimes/sus_*.wav', r'sus_([A-G]#?\d)_', 12), 'glass': ('more', 'Idiophones/Friction Idiophones/Wine Glasses/Sustains/Slow/*.wav', r'glass\d_([A-G]#?\d)_', 12), 'vibes': ('more', 'Idiophones/Struck Idiophones/Vibraphone/Bowed/*.wav', r'bowed_([A-G]#?\d)_', 12),
    'greeng': ('guitar', 'Samples/green/ord/twang_*_f_rr*.wav', r'twang_([a-g]b?\d)_', -12), 'blackg': ('guitar', 'Samples/black/ord/twang_*_f_rr*.wav', r'twang_([a-g]b?\d)_', -12), 'greens': ('guitar', 'Samples/green/stac/staccato_*_rr*.wav', r'staccato_([a-g]b?\d)_', -12), 'blacks': ('guitar', 'Samples/black/stac/staccato_*_rr*.wav', r'staccato_([a-g]b?\d)_', -12),
}
@functools.lru_cache(None)
def notes(kind):
    lib, pat, name, off = KIT[kind]; d = {}
    for p in sorted(glob.glob(os.path.join(ROOT[lib], pat))):
        m = re.search(name, os.path.basename(p))
        if m and os.path.getsize(p) > 9000: d.setdefault(midi(m[1]) + off, []).append(p)   # (a few files of a library are cut short: left out)
    if not d: raise ValueError('no notes: ' + kind)
    return d
def pitch(x, near):
    """how far a recording stands off its note, in semitones: the strongest agreement of a comb of eight partials with its spectrum, within a semitone either way"""
    y = x.mean(1) if x.ndim == 2 else x; on = int(np.argmax(np.abs(y) > .2 * np.abs(y).max())); y = y[on + int(.06 * SR):on + int(1.1 * SR)]
    if len(y) < 4000: return 0.
    X = np.abs(np.fft.rfft(y * np.hanning(len(y)), 1 << 18)); f = SR / (1 << 18); c = np.arange(-1, 1.001, .02); s = [sum(np.sqrt(X[int(hz(near + k) * h / f)]) / h ** .3 for h in range(1, 9) if hz(near + k) * h < 9000) for k in c]; return float(c[int(np.argmax(s))])
@functools.lru_cache(4000)
def _note(kind, m, turn, tune):
    d = notes(kind); near = min(d, key=lambda k: (abs(k - m), k)); L = d[near]; x = load(L[turn % len(L)]); y = np.abs(x).max(1); on = max(0, int(np.argmax(y > .03)) - 90); x = x[on:on + 9 * SR]
    off = pitch(x, near) if tune else 0.; x = rate(x, 2 ** ((m - near - off) / 12)); return x / np.abs(x).max()
def note(kind, m, dur, turn=0, cents=0, a=.006, r=.12, tune=True, dc=0):
    x = _note(kind, m, turn, tune); 
    if cents: x = rate(x, 2 ** (cents / 1200))
    x = x[int(dc * SR):]; n = int(dur * SR)
    if n > len(x):   # held on, by going back and forth over its middle
        k = int(.35 * SR); w = np.linspace(0, 1, k)[:, None]
        while n > len(x) and len(x) > 1.6 * SR: a0 = int(.8 * SR); p = x[a0:len(x) - k // 2]; tail = x[-k // 2 - k:-k // 2] if k // 2 else x[-k:]; j = x[:len(x) - k // 2]; x = np.concatenate([j[:-k], j[-k:] * np.sqrt(1 - w) + p[:k] * np.sqrt(w), p[k:]])
    x = x[:n]; return mul(x, env(len(x), a, r))

# ---- the voices: each singer worked out by himself, partial by partial, so that the mouth can move without a filter's noise
MOUTH = {'oo': ([310, 720, 2300, 3000], [1, .3, .03, .02]), 'oh': ([430, 800, 2400, 3000], [1, .5, .06, .04]), 'ah': ([690, 1120, 2520, 3100], [1, .62, .2, .13]), 'eh': ([540, 1700, 2450, 3200], [1, .45, .22, .12]), 'mm': ([240, 900, 2200, 2900], [1, .06, .01, .006])}
def choir(line, secs, who, r, words, loud, rasp=0, wide=.8, vib=1, late=.05, slide=.07):
    """line: [(t, midi)...], held until the next. words: [(t, vowel)...]. loud: [(t, level)...]. who: a list of voices, 'm' or 'w'"""
    n = int(secs * SR); out = np.zeros((n, 2)); C = 147; k = n // C + 2; T = np.arange(k) * C / SR; t = np.arange(n) / SR
    for i, w in enumerate(who):
        size = (1 if w == 'm' else 1.16) * (1 + .05 * (r.random() - .5)); d = r.random() * late; det = r.normal(0, 7) / 100; tk = T - d
        raw = np.array(line)[np.clip(np.searchsorted([a for a, _ in line], tk, 'right') - 1, 0, len(line) - 1), 1]; z = np.exp(-C / SR / (slide * (.7 + .6 * r.random()))); p = sg.lfilter([1 - z], [1, -z], raw, zi=[raw[0] * z])[0]
        held = np.clip((tk - np.array([a for a, _ in line])[np.clip(np.searchsorted([a for a, _ in line], tk, 'right') - 1, 0, None)] - .25) / .6, 0, 1); drift = sg.lfilter([.03], [1, -.97], r.standard_normal(k)) * .25
        f0 = hz(p + det + drift * .6 + vib * held * .22 * np.sin(2 * np.pi * (4.8 + r.random()) * T + r.random() * 6)); shake = 1 + .12 * sg.lfilter([.2], [1, -.8], r.standard_normal(k))
        V = [m for _, m in words]; at = [a for a, _ in words]; F = np.stack([np.interp(tk, at, [MOUTH[v][0][q] for v in V]) for q in range(4)]) * size; A = np.stack([np.interp(tk, at, [MOUTH[v][1][q] for v in V]) for q in range(4)]); lv = np.interp(tk, *zip(*loud)) * shake
        ph = 2 * np.pi * np.cumsum(np.interp(t, T, f0)) / SR; y = np.zeros(n); effort = np.clip(np.interp(tk, *zip(*loud)), .05, 1.2)
        for h in range(1, int(7000 / f0.min()) + 1):
            f = f0 * h; g = sum(A[q] / (1 + ((f - F[q]) / ((55, 75, 120, 160)[q] * size)) ** 2) for q in range(4)) + .015; g = g * h ** (-(1.35 - .35 * effort)) * (f < 7000)
            y += np.interp(t, T, g * lv) * np.sin(h * ph + r.random() * 6)
        air = noise(n, r, .6); air = sum(filt(air, 'band', [F[q].mean() * .85, F[q].mean() * 1.15]) * (.6, .8, 1)[q] for q in range(3)); y += air * np.interp(t, T, lv) * .18
        if rasp: sub = 1 + rasp * np.sign(np.sin(ph / 2)) * (.6 + .4 * np.interp(t, T, shake)); y = np.tanh(filt(y * sub, 'low', 6500) * (1 + 2 * rasp)) / (1 + rasp)
        q = (i / max(1, len(who) - 1) * 2 - 1) * wide * (1 if i % 2 else -1); th = (q + 1) * np.pi / 4; out += np.stack([y * np.cos(th), y * np.sin(th)], 1)
    return out / np.sqrt(len(who)) * .5

# ---- an amplifier with a cabinet: the string goes in clean
def amp(x, gain=28, seed=0):
    x = x.mean(1) if x.ndim == 2 else x; x = filt(x, 'high', 120, 2); x = bell(x, 850, 7, .7); x = sg.resample_poly(x, 8, 1); S = SR * 8
    lp = lambda y, f: sg.sosfilt(sg.butter(1, f / (S / 2), 'low', output='sos'), y); hp = lambda y, f: sg.sosfilt(sg.butter(1, f / (S / 2), 'high', output='sos'), y)
    y = np.tanh(x * gain * .35 + .12) - np.tanh(.12); y = lp(hp(y, 130), 7000); y = np.tanh(y * 5.5 + .2) - np.tanh(.2); y = lp(hp(y, 60), 6000); y = np.tanh(y * 1.8); y = sg.resample_poly(y, 1, 8)
    y = bell(y, 460, -6, .8); y = filt(y, 'high', 72, 2); y = bell(y, 112 + 6 * seed, 3.5, 1.2); y = bell(y, 215, -2.5, 1); y = bell(y, 1500, -1.5, 1); y = bell(y, 2650 + 200 * seed, 6, 1.0); y = filt(y, 'low', 5200, 4); return filt(y, 'low', 6800, 2)

# ---- the machine's parts
def saws(ms, secs, r, spread=11, each=5, cut=9000):
    """bandlimited: every partial by itself, none over `cut`"""
    n = int(secs * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for m in ms:
        for i in range(each):
            f = hz(m + (i - (each - 1) / 2) / max(1, (each - 1) / 2) * spread / 100); K = min(int(cut / f), 60); p = r.random() * 6.28; y = sg.sawtooth(2 * np.pi * f * t + p) if K >= 60 and f < 80 else sum(np.sin(h * (2 * np.pi * f * t + p)) / h for h in range(1, K + 1)) * .64
            th = (((i / max(1, each - 1)) * 2 - 1) * .85 * (1 if i % 2 else -1) + 1) * np.pi / 4; out += np.stack([y * np.cos(th), y * np.sin(th)], 1)
    return out / np.sqrt(len(ms) * each) * .5
def relay(r, big=1.0):
    """two contacts meeting, and the bounce of them four thousandths of a second after: noise a thousandth long into five modes of a small steel thing"""
    n = int(.07 * SR); x = np.zeros(n); 
    for a, v in ((0, 1), (int((.0035 + .002 * r.random()) * SR), .5), (int((.011 + .004 * r.random()) * SR), .22)): x[a:a + 44] += r.standard_normal(44) * np.linspace(1, 0, 44) * v
    t = np.arange(n) / SR; y = np.zeros(n)
    for f, d, g in ((420, .012, .9), (1240, .009, .8), (2310, .008, .7), (3900, .005, .5), (6100, .003, .35)): f *= (1 + .08 * (r.random() - .5)) / big; h = np.exp(-t / (d * big)) * np.sin(2 * np.pi * f * t); y += sg.fftconvolve(x, h)[:n] * g
    y *= env(n, .0004, .02); return y / np.abs(y).max()
def servo(secs, up, r, motor='compressor_motor_01'):
    """a real motor, run up and set down: what it does to its own pitch is what makes it a servo"""
    x = load(glob.glob(ROOT['fx'].format(motor))[0]); n = int(secs * SR); t = np.linspace(0, 1, n); k = up[0] + (up[1] - up[0]) * (.5 - .5 * np.cos(np.pi * np.clip(t * 1.25, 0, 1))); a = int(r.random() * SR); i = a + np.cumsum(k); i = i % (len(x) - 2); j = i.astype(int); q = (i - j)[:, None]; y = x[j] * (1 - q) + x[j + 1] * q
    whine = np.sin(2 * np.pi * np.cumsum(k * 118) / SR) * .5 + np.sin(2 * np.pi * np.cumsum(k * 118 * 6.02) / SR) * .16; y = filt(y, 'band', [350, 5200]) * 1.6 + whine[:, None] * .11; y = mul(y, env(n, .03, .05)); return y / np.abs(y).max()
def glint(f, secs, r, fm=0.0, bend=0.0): n = int(secs * SR); t = np.arange(n) / SR; q = f * (1 + bend * t / secs); p = 2 * np.pi * np.cumsum(q) / SR; return np.sin(p + fm * np.exp(-t * 60) * np.sin(p * 2.76)) * np.sin(np.linspace(0, np.pi, n)) ** 2 * np.linspace(1, .55, n)

# ---- the room, and the measuring
@functools.lru_cache(4)
def room(secs=3.4, dark=1.0):
    r = rng('room', secs); n = int(secs * SR); y = np.zeros((n, 2)); t = np.arange(n) / SR
    for lo, hi, d in ((40, 250, 1.0), (250, 1000, .92), (1000, 3000, .66), (3000, 7000, .38), (7000, 14000, .2)): y += filt(r.standard_normal((n, 2)), 'band', [lo, hi]) * np.exp(-t * 6.9 / (secs * d / dark ** (lo > 900)))[:, None]
    y *= np.clip((t - .022) * 18, 0, 1)[:, None]
    for i in range(10): y[int((.024 + .009 * i + .006 * r.random()) * SR), i % 2] += (-1) ** i * 9 * .8 ** i
    return y / np.sqrt((y ** 2).sum(0).mean())
def hall(x, secs=3.4, dark=1.0): h = room(secs, dark); return np.stack([sg.fftconvolve(x[:, c], h[:, c])[:len(x)] for c in (0, 1)], 1)
def kw(x):
    """weighed as an ear weighs it (BS.1770 at 48 kHz, near enough at 44.1)"""
    y = sg.lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0); return sg.lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0)
def loud(x, win=.4, how='most'):
    e = (kw(x) ** 2).sum(-1) if x.ndim == 2 else 2 * kw(x) ** 2; w = int(win * SR); c = np.cumsum(np.r_[0, e]); s = (c[w::w // 4] - c[:-w:w // 4][:len(c[w::w // 4])]) / w; l = -.691 + 10 * np.log10(s + 1e-12)
    if how == 'most': return float(l.max())
    g = l[l > -60]; g = g[g > -.691 + 10 * np.log10(np.mean(10 ** ((g + .691) / 10))) - 10]; return float(-.691 + 10 * np.log10(np.mean(10 ** ((g + .691) / 10))))

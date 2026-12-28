#!/usr/bin/env python3
"""The voice of the thing in the ice (Session 3963): its scream, and what else comes out of its mouth, mixed from recorded beasts and people into sounds/icebound/. Needs ffmpeg and numpy.

    python3 tools/icescream.py <takes> [--only=scream,roar] [--out=folder] [--measure]

<takes> is a folder of the takes named in `NEED`, as tools/voiceset.py cut them (Session 3935); whose they are is in sounds/icebound/CREDITS.md. All are CC0.
What makes a cry frightening is not how loud it is but how rough: its loudness shaking thirty to a hundred and fifty times a second, which is what the ear hears as alarm. So each take is
run at another speed, on a bent path (`run`), and then shaken at such a rate (`rough`), each layer at its own, so that no two shake together. `--measure` says how much of each file's
shaking is in that band, beside the same for the takes it was made of."""
import os, subprocess, sys
import numpy as np
SR = 32000; NEED = ['troll-roar-1', 'troll-roar-2', 'troll-roar-3', 'troll-grunt-1', 'bear-growl-1', 'bear-growl-2', 'bear-huff-1', 'boar-squeal-1', 'boar-squeal-2', 'dead-death-1', 'dead-groan-1', 'woman-hurt-2']
arg = [a for a in sys.argv[1:] if not a.startswith('--')]; opt = dict(a[2:].split('=', 1) if '=' in a else (a[2:], '1') for a in sys.argv[1:] if a.startswith('--'))
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def trim(x):
    e = np.abs(x) > 0.03 * np.abs(x).max(); i = np.flatnonzero(e); return x[i[0]:i[-1] + 1] / np.abs(x).max()
T = {k: trim(load(os.path.join(arg[0], k + '.mp3'))) for k in NEED}; R = np.random.default_rng(3963)
def curve(n, pts): x, y = zip(*pts); return np.interp(np.arange(n) / SR, x, y)
def run(x, secs, pts, back=False, start=0.0):
    """a take played at the speed `pts` says ((second, speed), ...); turned round and run back through where it ends too soon, so that it goes on"""
    n = int(secs * SR); at = start * SR + np.cumsum(curve(n, pts)); L = len(x) - 1; m = L * 0.8; lo = L * 0.12; at = np.where(at > m, lo + np.abs(((at - m) % (2 * (m - lo))) - (m - lo)), at); x = x[::-1] if back else x; return np.interp(at, np.arange(len(x)), x)
def band(x, lo, hi):
    f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** 6) / np.sqrt(1 + (f / hi) ** 6); return np.fft.irfft(np.fft.rfft(x) * g, len(x))
def rough(x, rate, depth, wander=0.12):
    """its loudness shaken at `rate` a second, unevenly: teeth and not a wave"""
    n = len(x); w = np.interp(np.arange(n), np.linspace(0, n, max(4, int(n / SR * 9))), R.uniform(1 - wander, 1 + wander, max(4, int(n / SR * 9)))); ph = np.cumsum(rate * w) / SR; s = (ph % 1); return x * (1 - depth * np.clip(s * 1.25, 0, 1) ** 0.8)
def drive(x, k): return np.tanh(x * k) / np.tanh(k)
def env(n, pts): return curve(n, pts)
def noise(secs, lo, hi): x = band(R.standard_normal(int(secs * SR)), lo, hi); return x / np.abs(x).max()
def lay(n, *parts):
    o = np.zeros(n)
    for at, x, v in parts: i = int(at * SR); m = min(len(x), n - i); o[i:i + m] += x[:m] * v
    return o
def room(x, secs, wet, seed=1):
    r = np.random.default_rng(seed); n = int(secs * SR); h = r.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / secs); h = band(h, 120, 3800); h[:int(0.028 * SR)] = 0; h /= np.sqrt((h ** 2).sum()); L = len(x) + n; k = 1 << int(np.ceil(np.log2(L))); w = np.fft.irfft(np.fft.rfft(x, k) * np.fft.rfft(h, k), k)[:L]; o = np.zeros(L); o[:len(x)] = x; return o + wet * w
def rms(x): return np.sqrt((x ** 2).mean()) + 1e-9
def norm(x): return x / (np.sqrt(np.convolve(x ** 2, np.ones(3200) / 3200, 'same').max()) * 2.8)
def ends(x, a=0.004, b=0.25): n = len(x); x = x.copy(); i = int(a * SR); j = int(b * SR); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j) ** 1.5; return x

def scream():
    """four seconds and a half: the breath catches, it breaks out over three throats at once, climbs, tears, and goes down into a rattle"""
    S = 4.7; n = int(S * SR)
    # the body of it: the troll's roar, over the lions that are under it, run slow
    low = rough(norm(run(T['troll-roar-1'], S, [(0, .50), (.35, .80), (1.6, .72), (3.0, .60), (S, .36)])), 34, .55); low2 = rough(norm(run(T['troll-roar-3'], S, [(0, .62), (.5, .98), (2.2, .86), (S, .42)])), 47, .5)
    # the scream itself: a pig's, a third of the speed and bent up, twice, a little apart, so that they grind on each other
    p1 = run(T['boar-squeal-1'], S, [(0, .34), (.25, .98), (.9, 1.18), (1.7, 1.02), (2.4, 1.36), (3.2, .78), (S, .3)]); p2 = run(T['boar-squeal-2'], S, [(0, .30), (.3, .72), (1.1, .88), (2.0, .76), (2.6, 1.0), (3.3, .6), (S, .25)])
    hi = norm(rough(norm(band(drive(norm(p1) * 2, 2.6), 420, 9000)), 71, .74) + .95 * rough(norm(band(drive(norm(p2) * 2, 2.6), 380, 9000)), 86, .7))
    # and something in it that might be a person
    w = run(T['woman-hurt-2'], 2.9, [(0, .34), (.5, .52), (1.6, .47), (2.9, .30)]); w = rough(norm(drive(norm(w) * 2, 1.5)), 58, .6); dd = rough(norm(run(T['dead-death-1'], 3.4, [(0, .7), (1, .95), (3.4, .5)])), 63, .5)
    # the air of it, through a long throat, and what it does to the floor
    air = sum(noise(S, c * .86, c * 1.16) * g for c, g in ((520, 1), (1250, .9), (2700, .8), (4100, .4))); air = rough(norm(air), 52, .55); t = np.arange(n) / SR; sub = np.sin(2 * np.pi * np.cumsum(curve(n, [(0, 58), (.4, 41), (3, 33), (S, 26)])) / SR) * (1 - .5 * (np.sin(2 * np.pi * 11 * t) > 0))
    # the rattle it ends in: the bear's growl, slower and slower
    rat = norm(run(T['bear-growl-1'], 1.9, [(0, .62), (1.9, .34)])); k = np.cumsum(curve(len(rat), [(0, 31), (1.9, 11)])) / SR; rat *= .15 + np.exp(-(k % 1) * 5)
    x = lay(n, (0, low * env(n, [(0, .1), (.10, 1), (2.8, .9), (3.9, .5), (S, 0)]), .50), (.04, low2 * env(n, [(0, 0), (.2, 1), (2.6, .85), (3.7, .2), (S, 0)]), .42), (.10, hi * env(n, [(0, 0), (.14, 1), (1.4, .85), (2.1, 1), (3.0, .8), (3.7, .12), (4.1, 0)]), 1.30), (.55, w * env(len(w), [(0, 0), (.3, 1), (2.0, .8), (2.9, 0)]), .62), (.3, dd * env(len(dd), [(0, 0), (.3, 1), (3.4, 0)]), .4),
            (0, air * env(n, [(0, .7), (.15, .5), (2.8, .5), (3.6, .8), (S, 0)]), .42), (0, sub * env(n, [(0, 0), (.08, 1), (2.8, .7), (S, 0)]), .2), (3.0, rat * env(len(rat), [(0, 0), (.4, 1), (1.4, .8), (1.9, 0)]), .75))
    return room(ends(drive(x, 1.5)), 2.4, .28)
def roar(secs=2.5, hold=1.0):
    n = int(secs * SR); a = rough(norm(run(T['troll-roar-2'], secs, [(0, .55), (.25, .82), (secs, .42)])), 38, .55); b = rough(norm(drive(norm(run(T['boar-squeal-2'], secs, [(0, .3), (.3, .74), (1.2, .66), (secs, .28)], start=.1)) * 2, 2.4)), 66, .7); c = rough(norm(run(T['dead-death-1'], secs, [(0, .6), (.4, .8), (secs, .45)])), 51, .5)
    return room(ends(drive(lay(n, (0, a * env(n, [(0, .1), (.08, 1), (hold, .9), (secs, 0)]), .75), (.05, b * env(n, [(0, 0), (.12, 1), (hold, .7), (secs * .8, 0)]), 1.05), (.1, c * env(n, [(0, 0), (.2, 1), (secs, 0)]), .4)), 1.6)), 1.9, .24)
def lunge():
    """as it comes down: a roar with its beginning cut away, thrown at you, and stopped"""
    s = .75; n = int(s * SR); a = rough(norm(run(T['troll-roar-3'], s, [(0, .75), (.2, 1.15), (s, .8)], start=.25)), 57, .6); b = rough(norm(drive(norm(run(T['boar-squeal-1'], s, [(0, .4), (.25, .95), (s, .7)], start=.15)) * 2, 2)), 83, .7); return room(ends(drive(lay(n, (0, a, 1), (0, b, .75), (0, norm(noise(s, 500, 3000)), .3)) * env(n, [(0, .15), (.16, 1), (.5, .9), (s, 0)]), 1.9), b=.08), 1.3, .22)
def maul():
    """with something in its teeth: a growl that does not open its mouth, worrying"""
    s = 2.3; n = int(s * SR); t = np.arange(n) / SR; a = rough(norm(run(T['bear-growl-2'], s, [(0, .62), (1, .72), (s, .6)])), 29, .75); b = rough(norm(run(T['bear-growl-1'], s, [(0, .5), (s, .56)])), 23, .7); c = rough(norm(run(T['troll-grunt-1'], s, [(0, .5), (s, .55)])), 41, .5); sw = .5 + .5 * np.abs(np.sin(np.pi * (t - .41) / .42)) ** .7
    return room(ends(drive(lay(n, (0, a, 1), (0, b, .8), (0, c, .5)) * sw, 1.8)), 1.0, .14)
def yelp():
    s = .55; n = int(s * SR); a = rough(norm(run(T['boar-squeal-2'], s, [(0, .85), (.1, 1.05), (s, .5)], start=.2)), 77, .6); b = rough(norm(run(T['troll-grunt-1'], s, [(0, .9), (s, .55)])), 44, .5); return room(ends(drive(lay(n, (0, a, .8), (0, b, .9)) * env(n, [(0, .2), (.03, 1), (.25, .7), (s, 0)]), 1.5), b=.1), 1.2, .2)
def shaken():
    s = .4; n = int(s * SR); a = rough(norm(run(T['bear-huff-1'], s, [(0, .75), (s, .55)])), 36, .6); t = np.arange(n) / SR; whip = noise(s, 300, 1500) * np.exp(-((t - .12) / .07) ** 2); rag = np.zeros(n)
    for _ in range(9): i = int(R.uniform(.05, .25) * SR); k = int(.02 * SR); rag[i:i + k] += noise(.02, 900, 5000) * np.hanning(k) * R.uniform(.4, 1)
    return room(ends(drive(lay(n, (0, a, .9), (0, whip, .8), (0, rag, .7)), 1.5), b=.1), .8, .12)
def draw():
    """its breath drawn in, for as long as it takes its head to go back: that is the warning, and it stops short before the blow"""
    s = 1.75; n = int(s * SR); g = norm(run(T['troll-roar-1'], s, [(0, .30), (s, .52)], back=True)); h = rough(norm(run(T['dead-groan-1'], s, [(0, .45), (s, .85)], back=True)), 27, .7); air = norm(sum(noise(s, c * .8, c * 1.25) * v for c, v in ((380, 1), (980, .9), (2300, .6)))); up = env(n, [(0, .05), (.4, .3), (1.55, 1), (1.7, .9), (s, 0)])
    return room(ends(drive(lay(n, (0, rough(g, 31, .5), .55), (0, h, .55), (0, rough(air, 21, .45), .8)) * up, 1.4), a=.05, b=.05), 1.0, .16)

MAKE = dict(scream=scream, roar=roar, lunge=lunge, maul=maul, yelp=yelp, shaken=shaken, draw=draw); PEAK = dict(scream=.97, roar=.92, lunge=.95, maul=.8, yelp=.7, shaken=.75, draw=.75)
def alarm(x):
    """how much of a sound's shaking (of its loudness, 1 to 400 a second) is between 30 and 150 a second; and where the middle of its weight lies"""
    k = 32; e = np.sqrt(np.maximum(0, np.convolve(x ** 2, np.ones(k) / k, 'same')[::k])); e = e / e.mean() - 1; F = np.abs(np.fft.rfft(e * np.hanning(len(e)))) ** 2; f = np.fft.rfftfreq(len(e), k / SR); P = np.abs(np.fft.rfft(x)) ** 2; q = np.fft.rfftfreq(len(x), 1 / SR); return F[(f > 30) & (f < 150)].sum() / F[(f > 1) & (f < 400)].sum(), (P * q).sum() / P.sum()
if __name__ == '__main__':
    out = opt.get('out', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sounds', 'icebound')); os.makedirs(out, exist_ok=True)
    if 'measure' in opt:
        for k in ('troll-roar-1', 'boar-squeal-1', 'bear-growl-1'): print(f'{k:14s} (a take)  alarm {alarm(T[k])[0]:.2f}  middle {alarm(T[k])[1]:.0f} Hz')
    for k in opt.get('only', ','.join(MAKE)).split(','):
        x = MAKE[k](); x = band(x, 24, 13000); x *= PEAK[k] / np.abs(x).max(); f = os.path.join(out, k + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '80k', f], input=x.astype(np.float32).tobytes(), check=True); y = load(f); print(f'{k:8s} {len(y) / SR:.2f} s  {os.path.getsize(f) // 1024} KB  alarm {alarm(y)[0]:.2f}  middle {alarm(y)[1]:.0f} Hz  loudest tenth {20 * np.log10(np.sqrt(np.convolve(y ** 2, np.ones(3200) / 3200, "same").max())):.1f} dB')

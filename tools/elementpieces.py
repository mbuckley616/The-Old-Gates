#!/usr/bin/env python3
"""The six pieces heard as a power is given (Session 3915), written here note by note and mixed down to sounds/stones/. Needs ffmpeg, numpy and scipy.

    python3 tools/elementpieces.py <orchestra> <vcsl> <guitars> <effects> [--only=fire,wind] [--kinds=gift,great,wake] [--out=folder] [--measure]
    python3 tools/elementpieces.py --sour=wind      <element>-taken.mp3, for a gate's light taken: made from the files already in sounds/stones/ (Session 3932)

The four folders are libraries as they come from their makers' pages (sounds/stones/CREDITS.md): VSCO 2 CE, VCSL, Black And Green Guitars, and the effects of AntumMT/mod-sounds.

A piece is written once, back from its great beat (`b(k)` is k half seconds before the light is home), and three lengths are cut from it: `gift`, the stone's (the hand
laid on at about 0.45 s, the light home at 4.1), `great`, a great gate's (home at 10.1), and `wake`, a stone turning over (home at 2.2, and left unfinished). Each is four layers:
the element, its instrument, its voices and the machine. A layer is brought to its own loudness (`MIX`), then all four go through one limiter together, so that the four files
of a piece add up to the piece. For the page (index.html?stones) the gift is written out layer by layer besides."""
import sys, os, subprocess, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import elementsound as e
from elementsound import SR, Bus, note, take, stretch, choir, amp, saws, relay, servo, glint, filt, bell, sweep, noise, spin, env, curve, ecurve, mul, hz, db, rng, sg

HOME = {'gift': 4.1, 'great': 10.1, 'wake': 2.2}; LONG = {'gift': 9.6, 'great': 16.2, 'wake': 6.4}; LAYERS = ('element', 'instrument', 'voices', 'machine')
class Time:
    """when things are: H the beat, `b(k)` k half seconds before it, `on(k)` whether that is inside this cut, S where a swell begins"""
    def __init__(s, kind): s.kind, s.H, s.N = kind, HOME[kind], LONG[kind]; s.S = .12; s.full = kind != 'wake'; s.great = kind == 'great'; s.pull = min(5, s.H / .5 - 1.2)
    def b(s, k): return s.H - k * .5
    def on(s, k): return s.b(k) > .2
    def rise(s, lo=.05, mid=.35, stop=.05): return [(0, 0), (s.S, 0), (s.S + .5, lo), (s.b(s.pull), mid), (s.H - stop, 1)]

# ------------------------------------------------------------------ the machine: the same one six times, in each one's key, leaning toward its element
LEAN = {   #  root  the pad over it      cut  air  wob  drive  sub  how its glints are made (from, to Hz; fm; bend)
    'wind':   dict(root=38, pad=(0, 12, 19), cut=1.15, air=.9, wob=.0, drive=0, sub=.8, gl=(1500, 5200, .5, .12)), 'water':  dict(root=36, pad=(0, 12, 19), cut=.85, air=.35, wob=.45, drive=0, sub=.9, gl=(700, 2600, .0, .9)),
    'stone':  dict(root=29, pad=(12, 19, 24), cut=.6, air=.2, wob=.0, drive=.6, sub=1.2, gl=(260, 1300, 2.2, -.2)), 'fire':   dict(root=37, pad=(0, 7, 12), cut=1.1, air=.45, wob=.0, drive=1.6, sub=1, gl=(900, 4200, 1.6, -.3)),
    'shadow': dict(root=35, pad=(0, 6, 13), cut=.62, air=.25, wob=.8, drive=1.1, sub=1.15, gl=(380, 1900, 3.2, -.45)), 'light':  dict(root=33, pad=(12, 24, 31), cut=1.5, air=.45, wob=.0, drive=0, sub=.7, gl=(2200, 7200, .35, .02)),
}
def machine(el, T):
    L, r, B, n = LEAN[el], rng('machine', T.kind), Bus(T.N), int(T.N * SR); H, root, t = T.H, L['root'], np.arange(int(T.N * SR)) / SR; r2 = rng('machine', el, T.kind)
    # it wakes under the hand: a contactor, a small motor, and the hum of something large coming on
    if T.full: B.add(relay(r, 1.7), .44, .42, -.2, .3); B.add(relay(r, 1.1), .56, .26, .25, .3); B.add(servo(.5, (.7, 1.5), r), .6, .15, .1, .2)
    # the sub: a pulse on each half second that leans in later and later, and stops dead before the beat
    k = np.arange(int(T.pull), 0, -1); sub = np.zeros(n)
    f = hz(root) * (2 if root < 31 else 1); s = np.sin(2 * np.pi * f * t) + .28 * np.sin(4 * np.pi * f * t + .4) + .12 * np.sin(6 * np.pi * f * t); pump = 1 - .72 * np.exp(-((t - H) % .5) / .13) * (t > T.b(T.pull)); g = curve(n, [(0, 0), (T.S + .3, 0), (T.b(T.pull), .16), (H - .3, .5), (H - .09, .62), (H - .07, 0)]); B.add(s * g * pump * L['sub'] * .42, 0, 1, 0, 0)
    # the wide thing: fifteen waves a little apart, opened by a filter that climbs in steps with the pulse, gated in sixteenths
    secs = H + 2.6; m = int(secs * SR); w = saws([root + p + (12 if root + p < 40 else 0) for p in L['pad']], secs, rng('saws', el), 13 if el != 'shadow' else 24)
    tt = t[:m] if m <= n else np.arange(m) / SR; up = np.clip((tt - T.S) / (H - T.S), 0, 1); step = np.floor((tt - H) / .5) * .5 + H; ups = np.clip((step - T.S) / (H - T.S), 0, 1); cut = 300 * 13 ** (.45 * up + .55 * ups) * L['cut'] * (1 + .55 * np.exp(-((tt - H) % .125) / .035) * up); cut *= 1 + L['wob'] * .5 * np.sin(2 * np.pi * (3 + 5 * up) * tt * (1 if el != 'shadow' else .62))
    after = tt >= H; cut[after] = L['cut'] * 320 + 5200 * L['cut'] * np.exp(-(tt[after] - H) / .42); y = sweep(sweep(w, cut, .8), cut * 1.1, 2.4 + 1.4 * up)
    if L['drive']: y = np.tanh(y * (1 + 3 * L['drive'])) / (1 + 1.5 * L['drive']) * 1.1
    gate = 1 - up ** .7 * .78 * np.clip(((tt - H) % .125 - .055) / .02, 0, 1); lv = np.where(after, (.95 if T.full else .5) * np.exp(-(tt - H) / (.75 if T.full else .45)), (.1 + .55 * up ** 1.6) * gate); lv *= np.clip((tt - T.S) / .6, 0, 1); lv[(tt > H - .07) & (tt < H)] = 0; lv = sg.sosfiltfilt(sg.butter(1, 240 / (SR / 2), output='sos'), lv); B.add(mul(y, lv), 0, 1.15, 0, .24)
    # the charge: air and a thin tone climbing two octaves and more, wound tighter as it goes, and cut
    m = int((H - .06) * SR); tt = np.arange(m) / SR; up = np.clip((tt - T.b(T.pull)) / (H - T.b(T.pull)), 0, 1); a = noise(m, r2, .5); q = 280 * 16 ** (up ** 1.3); air = sweep(sweep(a, q, 3, 'band'), q * 1.5, 2, 'band') * 3; fl = 1 - .7 * up * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(6 + 26 * up ** 2) / SR)); B.add(spin(air * up ** 1.7 * fl * env(m, .3, .012), 2 * np.pi * np.cumsum(.5 + 2 * up) / SR), 0, .7 * L['air'] + .2, 0, .12)
    p = 2 * np.pi * np.cumsum(hz(root + 24) * 2 ** (2 * up ** 1.5)) / SR; tone = sum(np.sin(p * c + i) for i, c in enumerate((1, 1.004, .4995, 1.4983 if el != 'shadow' else 1.414))) * .25; B.add(spin(np.tanh(tone * 2) * up ** 2 * fl * env(m, .3, .012), 9 * up + 1), 0, .15, 0, .25)
    # glints: hundredths of a second of light, thicker as it nears, each on a partial of the key and none a tune
    lo, hi, fm, bend = L['gl']; P = [hz(root + 12 * o + i) for o in range(9) for i in (0, 7, 14 if el != 'shadow' else 13)]; P = [x for x in P if lo < x < hi]
    x = T.b(T.pull)
    while x < H - .1: u = 1 - (H - x) / (T.pull * .5); B.add(glint(r2.choice(P) * (1 + .004 * r2.normal()), .018 + .05 * r2.random(), r2, fm, bend * (r2.random() + .3)), x, (.06 + .14 * u) * (.4 + r2.random()), r2.uniform(-.95, .95), .3); x += (.11 - .085 * u) * (.4 + 1.2 * r2.random())
    # relays in sixteenths, and the servo's answer at the end of each pull
    for i in range(int(T.pull * 4)):
        x = H - T.pull * .5 + i * .125 if T.pull == int(T.pull) else H - (int(T.pull * 4) - i) * .125; q = round((H - x) / .125); hit = q % 4 == 0 or q % 16 in (3, 6, 9, 13, 14) or q in (1, 2)
        if hit and x < H - .1: B.add(relay(r, 1.35 if q % 4 == 0 else .8 + .3 * r.random()), x, (.5 if q % 4 == 0 else .3) * (.6 + .5 * (1 - (H - x) / H)), (q % 5 - 2) / 2.6, .13)
    for j in range(int(T.pull), 1, -2 if not T.great else -2): B.add(servo(.3, (1.0 + .12 * (T.pull - j), 1.9 + .2 * (T.pull - j)), r), T.b(j) + .16, .13, .35 * (-1) ** j, .15)
    # home: the bolt, a fall of two octaves under it, and it is let go
    big = 1 if T.full else .45; m = int(1.9 * SR); tt = np.arange(m) / SR; q = f * (1 + 2.2 * np.exp(-tt / .045)); y = np.sin(2 * np.pi * np.cumsum(q) / SR) * np.exp(-tt / .5) + .3 * np.sin(4 * np.pi * np.cumsum(q) / SR) * np.exp(-tt / .22); y = np.tanh(y * 1.5) * env(m, .002, .3); B.add(y, H, .5 * big * L['sub'], 0, .05)
    B.add(relay(r, 2.6), H, .6 * big, 0, .4); B.add(relay(r, 1.9), H + .045, .4 * big, -.1, .4); m = int(.9 * SR); a = noise(m, r2, .7); tt = np.arange(m) / SR; B.add(spin(sweep(a, 5200 * np.exp(-tt / .2) + 180, 1.4) * np.exp(-tt / .24) * env(m, .002, .2), tt * 5), H, .85 * big, 0, .3)
    # and it settles: two contacts let go and the motor runs down, and nothing after
    if T.full: B.add(relay(r, 1.3), H + 1.12, .2, .3, .35); B.add(servo(.85, (1.5, .55), r), H + .5, .11, -.25, .3); B.add(relay(r, 1.6), H + 1.37, .24, -.3, .4)
    return B

# ------------------------------------------------------------------ wind. D, with no third at the end. It breathes: in for two beats, in for three, and out
def wind(T):
    H, n, r = T.H, int(T.N * SR), rng('wind', T.kind); t = np.arange(n) / SR; E, I, V = Bus(T.N), Bus(T.N), Bus(T.N)
    up = np.clip((t - T.S) / (H - T.S), 0, 1); out = np.exp(-np.maximum(0, t - H) / (.95 if T.full else .6)); breath = .62 + .38 * np.cos(2 * np.pi * (t - H) / 1.0) ** 1 * (t < H) + .38 * (t >= H); lv = np.where(t < H, (.12 + .88 * up ** 1.5) * breath, out)
    turn = 2 * np.pi * np.cumsum(np.where(t < H, .45 + 3.1 * up ** 2, 3.4 * out + .3)) / SR                                         # the whirl: how fast it goes round you
    # wind is noise through places that move: a low body, and two whistling edges that go up as it tightens and round as it turns
    for tilt, f0, f1, q, vol, ph in ((1.6, 130, 420, .9, 1.1, 0), (1.0, 420, 1500, 3.2, .75, 2.1), (.8, 900, 3300, 5.5, .4, 4.2), (.2, 4200, 8800, 1.2, .22, 1)):
        f = f0 * (f1 / f0) ** (up ** 1.2 * np.where(t < H, 1, out)) * (1 + .24 * np.sin(turn + ph) + .1 * np.interp(t, np.arange(0, T.N + 1, .23), rng('gust', ph).normal(size=len(np.arange(0, T.N + 1, .23))))); y = sweep(noise(n, rng('w', ph), tilt), f, q, 'band'); y /= np.std(y) / .16; E.add(spin(y * lv * (1 + .35 * np.sin(turn + ph + 1)), turn + ph, .9), 0, vol, 0, .18)
    for k in [x for x in (18, 16, 14, 12, 10, 8, 7, 5, 4, 3, 2, 1.25, .75) if T.on(x)] + [0]:                                       # whips: something thin going past the ear, there and gone
        m = int((.34 if k else .6) * SR); tt = np.linspace(0, 1, m); f = (700 + 260 * (8 - min(k, 8))) * (1.9 - 1.25 * tt); y = sweep(noise(m, r, .3), f * 1.6, 4, 'band') * np.sin(np.pi * tt ** .6) ** 2; y /= np.abs(y).max(); s = 1 if int(k * 2) % 2 else -1; E.add(spin(y, (tt - .5) * 3.4 * s, .95), T.b(k) - (.17 if k else 0), .5 if k else .85, 0, .3)
        if T.full and k in (5, 3, 1.25, 0): E.add(take('fireball_03', k=1.25), T.b(k) - .16, .3, .4 * s, .3)
    x = .3                                                                                                                         # dust, grain by grain
    while x < H + 1.4: u = np.interp(x, [0, H, H + 1.4], [.1, 1, 0]); a = int(.0035 * SR); g = filt(r.standard_normal(a * 3), 'band', [3200, 9500]) * np.hanning(a * 3); E.add(g, x, .09 * u * r.random() ** .6, np.sin(np.interp(x, t, turn)) * .9, .1); x += (.022 - .018 * u) * r.exponential(1)
    # the players: a flute and two recorders that chase each other upward, a clarinet and a bassoon that are the breath under them
    hold = [(18, 50, 62), (14, 48, 60), (10, 53, 65), (7, 50, 62), (5, 48, 64), (3, 53, 65), (1.6, 55, 67)]; hold = [h for h in hold if T.on(h[0])]
    if T.kind == 'gift': hold = [(7.4, 50, 62)] + hold[1 if hold and hold[0][0] == 7 else 0:]
    for i, (k, lo, hi) in enumerate(hold): d = (k - (hold[i + 1][0] if i + 1 < len(hold) else .1)) * .5; v = .3 + .055 * max(0, 8 - k); I.add(note('bassoon', lo, d + .1, a=.18, r=.2), T.b(k), v * .45, -.35, .4); I.add(note('clarinet', hi, d + .1, a=.2, r=.2), T.b(k), v * .5, .35, .4); I.add(note('altorec', hi + 7, d + .1, a=.22, r=.2), T.b(k), v * .6, .1, .5)
    D = [62, 64, 65, 67, 69, 72, 74, 76, 77, 79, 81, 84, 86]; run = []
    for k, start, count, per in ((16, 4, 6, 1 / 3), (12, 5, 6, 1 / 3), (9, 3, 6, 1 / 3), (6, 2, 6, 1 / 3), (4, 2, 6, .25), (2.5, 3, 5, .25), (1.25, 4, 9, 1.18 / 9)): run += [(k - i * per, D[min(start + (i if i < 5 or per < .2 else 8 - i), 12)], per) for i in range(count)]
    for i, (k, m, per) in enumerate(x for x in run if T.on(x[0])): v = .38 + .05 * max(0, 6 - k); I.add(note('flutes' if i % 3 else 'flute', m + 12 if m < 74 else m, per * .5 + .09, i, a=.004, r=.07), T.b(k), v * 1.0, .5 * np.sin(i * .9), .45); (I.add(note('recorder', m, per * .5 + .08, a=.012, r=.06), T.b(k) + .055, v * .7, -.5 * np.sin(i * .9), .5) if k < 7 else None)
    if T.full: [I.add(note(kd, m, d, a=.012, r=d * .6), H, v, p, .6) for kd, m, d, v, p in (('flutex', 86, 2.6, .7, .15), ('flute', 81, 2.8, .62, -.25), ('altorec', 74, 2.8, .55, .4), ('clarinet', 69, 3, .32, .3), ('clarinet', 62, 3, .28, -.3), ('bassoon', 50, 3.1, .38, 0), ('bassoon', 38, 2.6, .25, 0))]
    else: [I.add(note(kd, m, 1.7, a=.04, r=1.2), H, v, p, .6) for kd, m, v, p in (('flute', 79, .4, .2), ('clarinet', 64, .4, -.2), ('bassoon', 45, .45, 0))]
    # the voices are breath first and note after: they swell and fall away twice, open on the beat, and are blown out
    who = ['w'] * 6 + ['m'] * 5; swell = [(0, 0), (T.S + .2, 0)] + ([(T.b(k), v) for k, v in ((17, .25), (15.5, .06), (13, .35), (11.5, .08), (9.3, .4), (8.2, .1)) if T.on(k)][::-1] and [(T.b(k), v) for k, v in ((17, .25), (15.5, .06), (13, .35), (11.5, .08), (9.3, .4), (8.2, .1)) if T.on(k)]) + [(T.b(k), v) for k, v in ((6, .32), (5, .1), (3.4, .55), (2.6, .2), (.2, .95)) if T.on(k)] + [(H + .1, 1 if T.full else .6), (H + 1.0, .5), (H + 2.6 if T.full else H + 1.6, 0), (T.N, 0)]
    word = [(0, 'oo'), (T.b(2.4), 'oo'), (H, 'ah'), (H + 1.8, 'oo')]
    for part, ln in (('w', [(0, 69), (T.b(5), 67), (T.b(2.6), 72), (H, 74 if T.full else 71)]), ('m', [(0, 50), (T.b(5), 48), (T.b(2.6), 53), (H, 57 if T.full else 52)]), ('m', [(0, 45), (T.b(2.6), 48), (H, 50 if T.full else 45)])): y = choir(ln, T.N, [w for w in who if w == part], rng('cw', part, ln[0][1]), word, swell); V.add(y, 0, .8, 0, .55)
    a = sweep(noise(n, r, .4), np.interp(t, [0, H, H + 2], [700, 1700, 600]), 1.6, 'band'); V.add(np.stack([a, np.roll(a, 700)], 1) * np.interp(t, *zip(*swell))[:, None], 0, .5, 0, .4)
    return E, I, V

# ------------------------------------------------------------------ water. C minor with its ninth, running in sixteenths without a stop: down the stones, up the stones, and over
def bubbles(B, r, a, b, thick, vol, lo=380, hi=1500):
    """water sings because it holds air: each bubble a note that dies in a few hundredths and goes up a little as it does"""
    x = a
    while x < b: u = thick(x); f = lo * (hi / lo) ** r.random(); d = 22 / f + .008; m = int(d * 5 * SR); tt = np.arange(m) / SR; y = np.sin(2 * np.pi * f * (tt + 1.6 * tt ** 2)) * np.exp(-tt / d) * env(m, .0015, .01); B.add(y, x, vol * u * r.random() ** 1.4, r.uniform(-.9, .9), .2); x += r.exponential(.03 / (.12 + u))
def water(T):
    H, n, r = T.H, int(T.N * SR), rng('water', T.kind); t = np.arange(n) / SR; E, I, V = Bus(T.N), Bus(T.N), Bus(T.N); up = np.clip((t - T.S) / (H - T.S), 0, 1)
    fall = filt(stretch('rain_heavy_02', T.N, rng('fall'), .8), 'high', 130); river = stretch('rain_heavy_02', T.N, rng('river'), .62, .5); river = filt(river, 'band', [170, 900], 1); surge = .75 + .25 * np.sin(2 * np.pi * t * .8 + 1.1 * np.sin(2 * np.pi * t * .31)); body = np.where(t < H, (.1 + .9 * up ** 1.4) * surge, np.interp(t, [H, H + 1.1, H + 2.8, T.N], [1.3, .95, .16, 0]) if T.full else np.interp(t, [H, H + 1, H + 2.4], [.8, .35, 0]))
    cut = np.where(t < H, 1500 + 9000 * up ** 1.3, 1700 + 10000 * np.exp(-np.maximum(0, t - H) / 1.4)); E.add(mul(sweep(fall, cut, .7), body), 0, 1.0, 0, .04); E.add(mul(river, body), 0, .5, 0, .05)
    bubbles(E, r, .3, T.N - 1.6, lambda x: np.interp(x, [0, H, H + .2, H + 2.4, H + 4], [.2, 1, 1, .4, 0]), .5); [E.add(take('rain_heavy_01', 1.3 * i, 1.3 * i + 1.3, 1.5, (.05, .7)), T.b(k), .16 + .04 * (6 - min(k, 5)), .5 * (-1) ** i, .2) for i, k in enumerate((5, 3, 1)) if T.on(k)]
    m = int(1.5 * SR); tt = np.arange(m) / SR; sp = filt(stretch('rain_heavy_02', 1.6, rng('pool'), .7, .3)[:m, 0], 'high', 200) * 1.4 * (.75 * np.exp(-tt / .3) + .5 * np.exp(-((tt - .3) / .2) ** 2)) * env(m, .05, .6); E.add(np.stack([sp, np.roll(sp, 331)], 1), H - .03, .8 if T.full else .4, 0, .12)   # the pool taking all of it
    # the harp: a running figure over four chords, the left hand under it, and at the beat a sweep of the whole of it
    C = {'a': (48, 55, 58, 60, 62, 63, 67, 70, 72, 74, 75, 79), 'b': (44, 51, 55, 58, 60, 63, 67, 68, 72, 75, 79, 80), 'c': (41, 48, 56, 58, 60, 63, 65, 68, 72, 75, 77, 80), 'd': (43, 50, 53, 58, 60, 62, 65, 70, 72, 74, 77, 82)}
    chord = lambda k: 'a' if k > 16 else 'c' if k > 12 else 'b' if k > 8 else 'a' if k > 5 else 'b' if k > 3 else 'c' if k > 1.5 else 'd'; fig = [0, 2, 4, 6, 5, 7, 9, 8, 6, 8, 10, 11, 9, 7, 5, 3]; first = min(T.H / .5 - .9, 19); k = np.floor(first * 4) / 4; i = 0
    while k > .2:
        ch = C[chord(k)]; q = int(round(k * 4)); j = fig[(-q) % 16]; v = np.interp(k, [0, 5, 20], [.95, .5, .3]) * (1.15 if q % 4 == 0 else .85) * r.uniform(.9, 1.1); I.add(note('harp', ch[j], 1.7, i, a=.002, r=1.1), T.b(k) + r.normal(0, .004), v * .62, (j / 11 - .5) * 1.1, .38)
        if q % 8 == 0 or q in (12, 6): I.add(note('harp', ch[0] - (12 if ch[0] > 45 else 0), 2.4, a=.002, r=1.4), T.b(k), v * .8, -.4, .35)
        if k < 2.6: I.add(note('harp', ch[min(11, j + 2)] + 12 if ch[min(11, j + 2)] < 80 else 91, 1.2, i, a=.002, r=.8), T.b(k) + .0625, v * .34, .5, .45)
        k -= .25; i += 1
    if T.full:
        for i, m in enumerate((36, 43, 48, 55, 58, 60, 62, 67, 70, 72, 74, 79, 82, 84, 86, 91)): I.add(note('harp', m, 3.6, i, a=.002, r=2.4), H + i * .021, .85 - .03 * i, (i / 15 - .5) * 1.4, .5)
        for i, m in enumerate((86, 82, 79, 74, 72, 67, 62, 60)): I.add(note('harp', m, 2.2, i, a=.002, r=1.5), H + .62 + i * (.13 + .018 * i), .42 - .035 * i, .5 - .14 * i, .55)
    else: [I.add(note('harp', m, 2.6, i, a=.002, r=1.8), H + i * .05, .6, (i / 4 - .5), .5) for i, m in enumerate((41, 56, 63, 70, 79))]
    # voices that run together as streams do: each part comes in on another's note and slides off it
    W = [w for w in ((0, 72), (T.b(12), 75), (T.b(8), 70), (T.b(5), 74), (T.b(4), 72), (T.b(3), 75), (T.b(2), 77), (T.b(1), 74), (H, 72 if T.full else 74)) if w[0] >= 0]; A = [w for w in ((0, 67), (T.b(10), 68), (T.b(4.5), 67), (T.b(3.5), 68), (T.b(2.5), 72), (T.b(1.5), 68), (T.b(.5), 70), (H, 67 if T.full else 68)) if w[0] >= 0]; M = [w for w in ((0, 48), (T.b(12), 53), (T.b(8), 51), (T.b(5), 48), (T.b(3), 51), (T.b(1.5), 53), (H, 48 if T.full else 53)) if w[0] >= 0]
    lv = [(0, 0), (T.S + .2, 0), (T.b(T.pull), .3), (H - .1, .9), (H + .15, .95 if T.full else .6), (H + 1.4, .5), (H + 3 if T.full else H + 1.8, 0), (T.N, 0)]; wd = [(0, 'oo'), (T.b(3), 'oh'), (H, 'ah'), (H + 1.6, 'oo')]
    for w, ln, sl in (('w', W, .11), ('w', A, .13), ('m', M, .1)): V.add(choir(ln, T.N, [w] * 4, rng('cwa', ln[0][1]), wd, lv, slide=sl, vib=.8), 0, .8 if w == 'w' else .65, 0, .55)
    return E, I, V

# ------------------------------------------------------------------ stone. F, with the flat second over it. Half as fast as the rest: a step, and a step
def rocks(r, big=1.0, many=9):
    B = Bus(1.7 * big + .3); k = .7 / big ** .3   # (only the crumbling of it: a spade struck into gravel, thrown in with it, was heard as gunfire)
    for i in range(many): x = abs(r.normal(0, .2)) * big; B.add(filt(take(f'node_dug_gravel.{r.integers(1, 4)}', k=k * r.uniform(.6, 1.3), fade=(.001, .1)), 'high', 60), x, .8 * r.uniform(.4, 1), r.uniform(-.8, .8), .12)
    return B.x
def stone(T):
    H, n, r = T.H, int(T.N * SR), rng('stone', T.kind); t = np.arange(n) / SR; E, I, V = Bus(T.N), Bus(T.N), Bus(T.N); D = e.ROOT['more'] + '/Membranophones/Struck Membranophones/Frame Drum/HDrum'; up = np.clip((t - T.S) / (H - T.S), 0, 1)
    # rock on rock: a grind that moves in jerks (it holds, and gives), scraped stone over it, blocks breaking on the steps, and roots letting go one after another
    jerk = np.zeros(n); x = .25
    while x < H - .12: u = x / H; d = r.uniform(.2, .5); a, b = int(x * SR), min(n, int((x + d) * SR)); jerk[a:b] = np.maximum(jerk[a:b], (.3 + .9 * u) * r.uniform(.6, 1) * np.linspace(1, .3, b - a)); x += d * .9 + r.uniform(.0, .1)
    jerk = sg.sosfiltfilt(sg.butter(1, 45 / (SR / 2), output='sos'), jerk); g = filt(stretch('scrape_02', T.N, rng('grind'), .55, .5) + .7 * stretch('scrape_03', T.N, rng('grind2'), .4, .6), 'band', [90, 5200], 1); E.add(g * (.35 + .65 * jerk[:, None]) * np.interp(t, [0, .3, H - .1, H], [0, .4, 1, 0])[:, None], 0, .28, 0, .1)
    for k, big in ((17, .5), (13, .6), (9, .6), (7, .5), (5, .7), (3, .85), (1, 1)):
        if T.on(k): E.add(rocks(r, .7 + .3 * big, 9), T.b(k), .9 * big + .2, r.uniform(-.4, .4), .25)
    for i in range(int(5 * H / 4.1)):
        x = H - (i + .5) ** 1.3 * .4 + r.uniform(-.17, .17); 
        if x > .8: E.add(take(f'node_dig_choppy.{1 + i % 3}', k=r.uniform(.7, 1.5), fade=(.001, .06)), x, r.uniform(.15, .4), r.uniform(-.8, .8), .25); m = int(.02 * SR); E.add(filt(r.standard_normal(m) * np.exp(-np.arange(m) / 300), 'band', [500, 2600]), x, .1, r.uniform(-.8, .8), .3)
    creak = take('tree_creak', 0, 3.2, .55, (.2, .3)); E.add(creak[:int(max(.3, H - .5) * SR)], .4, .3, .3, .2)
    big = 1 if T.full else .55; [E.add(rocks(r, 1, 9), H + x, v * big, q, .15) for x, v, q in ((0, 1.2, 0), (.19, .8, -.5), (.41, .65, .5), (.74, .45, -.2), (1.2, .3, .3))]; E.add(take('explosion_distant_01', .2, 3.4, .75, (.002, 1.2)), H, .12 * big, 0, .15)
    for i in range(34 if T.full else 9): E.add(take(f'node_dug_gravel.{1 + i % 3}', k=r.uniform(.6, 1.5)), H + .12 + r.exponential(.55), .5 * r.random(), r.uniform(-.9, .9), .3)
    # frame drums, five hands, and the tuba on the steps between
    hit = lambda s, v, x, vol, pan=0: I.add(filt(take(f'{D}{s}_Hit{"" if v else "Muted"}_v3_rr{1 + int(x * 7) % 2}_Sum.wav', k=.82 if s == 'L' else .9, fade=(.001, .3)), 'high', 45), x + r.normal(0, .004), vol, pan, .3)
    for q in range(int((H - .4) / .125), 0, -1):
        k = q / 4; x = T.b(k); lvl = np.interp(k, [0, 5, 20], [1, .62, .35])
        if q % 8 == 4: hit('L', 1, x, 1.1 * lvl, -.1); hit('L', 1, x + .012, .8 * lvl, .25)
        elif q % 8 == 0: hit('L', 1, x, .7 * lvl, .1)
        elif q % 8 in (1, 6): hit('S', 1, x, .45 * lvl, .45)
        elif q % 8 == 3 or q < 4: hit('S', 0, x, .34 * lvl, -.5)
        if q in (3, 2, 1): hit('L', 1, x, .5 + .15 * (3 - q), .3 * (-1) ** q)
    tub = [(19, 29, 3), (15, 30, 2.6), (11, 29, 2.6), (7.6, 29, 2.2), (5, 29, 1.8), (3, 30, 1.7), (1, 32, .55), (.4, 30, .33)]
    for k, m, d in tub:
        if T.on(k): v = np.interp(k, [0, 5, 20], [1, .75, .5]); I.add(note('tuba', m, d * .5, a=.02, r=.12), T.b(k), v * .95, .1, .3); I.add(note('tuba', m + 12, d * .5, a=.02, r=.12), T.b(k), v * .5, -.2, .3); (I.add(note('trombone', m + 12, d * .5, a=.03, r=.12), T.b(k), v * .4, .35, .3) if k < 6 else None)
    if T.full: [hit('L', 1, H + .008 * i, 1.2, .3 * (i - 1)) for i in range(3)]; [I.add(note(kd, m, 3, a=.015, r=1.9), H, v, p, .4) for kd, m, v, p in (('tuba', 29, 1.1, 0), ('tuba', 41, .7, .15), ('trombone', 41, .5, .4), ('trombone', 48, .45, -.4))]; [hit('L', 1, H + x, v, 0) for x, v in ((1, .5), (2, .25))]
    else: hit('L', 1, H, .9); I.add(note('tuba', 30, 1.6, a=.02, r=1.2), H, .8, 0, .4)
    # men, on the steps: one hard vowel each time, in open fifths, and the last one held
    st = [k for k in (19, 17, 15, 13, 11, 9, 7, 5, 4, 3, 2, 1.5, 1, .5) if T.on(k)]; lv = [(0, 0)]
    for k in st: x = T.b(k); v = np.interp(k, [0, 5, 20], [.95, .6, .35]); d = .34 if k > 2 else .16; lv += [(x - .03, .02), (x + .04, v), (x + d, v * .5), (x + d + .1, .02)]
    lv = sorted(lv) + [(H - .03, .02), (H + .04, 1 if T.full else .55), (H + 1.0, .6), (H + 2.6 if T.full else H + 1.4, 0), (T.N, 0)]; keep = [lv[0]]; [keep.append(p) for p in lv[1:] if p[0] > keep[-1][0]]; ln = [(0, 41)] + [(T.b(k) - .04, 42 if k in (3, 15, 2, .5) else 44 if k == 1 else 41) for k in st] + [(H - .04, 41 if T.full else 42)]
    for off, who in ((0, 5), (7, 4), (-12, 3)): V.add(choir([(a, m + off) for a, m in ln], T.N, ['m'] * who, rng('cs', off), [(0, 'oh'), (H - .3, 'oh'), (H, 'ah'), (H + 1.5, 'oh')], keep, rasp=.14, vib=.35, late=.022, slide=.02), 0, .9 if off != 7 else .7, 0, .5)
    return E, I, V

# ------------------------------------------------------------------ fire. C sharp, the low string let down to it. Two guitars, one each side, each played by itself
def riff(T):
    """sixteenths back from the beat: [how many before it, what, how long]. 0 is the open string cut short under the hand; a number over it is a chord on that step of the string"""
    L = [(20, 'x', 1), (19, 'x', 1), (17, 'x', 1), (16, 3, 1.6), (14, 'x', 1), (13, 'x', 1), (11, 'x', 1), (10, 1, 2), (8, 'x', 1), (7, 'x', 1), (6, 'x', 1), (5, 6, 1.5), (3, 'x', 1), (2.5, 'x', .5), (2, 8, 1.35)]
    if T.great: L += [(76, 0, 11), (64, 3, 7), (56, 1, 7), (48, 0, 3), (45, 'x', 1), (44, 'x', 1), (42, 3, 1.6), (40, 0, 3), (37, 'x', 1), (36, 'x', 1), (34, 1, 1.6), (32, 'x', 1), (31, 'x', 1), (29, 'x', 1), (28, 6, 2), (26, 'x', 1), (25, 'x', 1), (23, 'x', 1), (22, 1, 1.8)]
    if T.kind == 'gift': L += [(28, 0, 6.4)]
    return sorted([x for x in L if H_ok(T, x[0])], reverse=True)
H_ok = lambda T, q: T.H - q * .125 > .3
def guitar(T, side):
    n = int(T.N * SR); s = np.zeros(n + SR * 3); name = ('greeng', 'greens') if side == 0 else ('blackg', 'blacks'); r = rng('hands', side, T.kind); turn = [side * 3]
    def pluck(m, t, d, vol, mute):
        turn[0] += 1; x = note(name[0], m, d + (.02 if mute else .03), turn[0], cents=r.normal(0, 3), a=.0006, r=.02 if mute else .035).mean(1); tt = np.arange(len(x)) / SR
        if mute: x = sg.lfilter([.24], [1, -.76], x) * 1.5 * np.exp(-tt / .075) + filt(x, 'low', 210) * np.exp(-tt / .11) * .8         # the heel of the hand on the bridge: the top is gone at once and the string soon after
        a = int(t * SR); s[a:a + len(x)] += x[:len(s) - a] * vol
    for q, what, d in riff(T):
        t = T.H - q * .125 + r.normal(0, .0025) + (.004 if side else 0); secs = d * .125 - .012
        if what == 'x': [pluck(m, t + i * .0015, max(.1, secs), v, True) for i, (m, v) in enumerate(((37, 1), (44, .55)))]
        else: [pluck(37 + what + o, t + i * .004, secs, v, False) for i, (o, v) in enumerate(((0, .9), (7, .8), (12, .6)))]
    end = 3.6 if T.full else 1.6
    [pluck(37 + (0 if T.full else 1) + o, T.H + i * .005, end, v, False) for i, (o, v) in enumerate(((0, 1), (7, .9), (12, .7), (19, .3)))]
    y = amp(s[:n + SR], 30, side)[:n]; t = np.arange(n) / SR; quiet = np.ones(n); last = 0                                             # between strokes the strings are held and the gate shuts: that is half of the weight
    for q, what, d in riff(T): a = T.H - (q - d) * .125 - .004; quiet[int(a * SR):] = 0; b = [x for x in riff(T) if x[0] < q]; nx = T.H - b[0][0] * .125 if b else T.H; quiet[int((nx - .003) * SR):] = 1
    quiet = sg.sosfiltfilt(sg.butter(1, 130 / (SR / 2), output='sos'), quiet); y *= quiet * np.interp(t, [0, T.H, T.H + end * .45, T.H + end], [1, 1, .8, 0]); return y
def fire(T):
    H, n, r = T.H, int(T.N * SR), rng('fire', T.kind); t = np.arange(n) / SR; E, I, V = Bus(T.N), Bus(T.N), Bus(T.N); up = np.clip((t - T.S) / (H - T.S), 0, 1)
    # a flame under pressure: a roar with a flutter in it (it tears at the nozzle ten to thirty times a second), real fireballs thrown on it, and the crackle of what it lands on
    fl = sg.lfilter([.0028], [1, -.9972], r.standard_normal(n)); fl = np.clip(1 + fl / np.std(fl) * .16, .5, 1.6); jet = stretch('fireball_01', T.N, rng('jet'), .7, .25) + .8 * stretch('fireball_02', T.N, rng('jet2'), .8, .2); rush = noise(n, r, 1.15); f = np.where(t < H, 600 + 2200 * up ** 1.3, 600 + 3000 * np.exp(-np.maximum(0, t - H) / .8)) * fl; rush = sweep(rush, f, .8); low = filt(noise(n, r, 2), 'band', [38, 170]); hiss = filt(noise(n, r, .2), 'band', [2600, 9500])
    lv = np.where(t < H, .07 + .93 * up ** 1.7, np.interp(t, [H, H + .35, H + 1.5, H + 3.1], [1.35, 1, .3, 0]) * (1 if T.full else .6)); lv *= 1 + .5 * np.exp(-((t - H) % 1.0) / .2) * (t < H) * up
    E.add(np.stack([rush, np.roll(rush, 397)], 1) * (lv * fl)[:, None], 0, .7, 0, .1); E.add(mul(jet, lv * fl), 0, 1.6, 0, .06); E.add(low * lv * fl, 0, .4); E.add(np.stack([hiss, np.roll(hiss, 977)], 1) * (lv ** 1.4 * fl ** 2)[:, None], 0, .5)
    for i, k in enumerate(x for x in (16, 12, 8, 7, 5, 3, 1) if T.on(x)): E.add(filt(take(f'fireball_0{2 + i % 2}', k=.8, fade=(.02, .4)), 'low', 6500), T.b(k) - .12, .35 + .07 * (6 - min(k, 6)), .55 * (-1) ** i, .2)
    E.add(filt(take('fireball_01', k=.6, fade=(.002, .7)), 'low', 6500), H - .02, .9 if T.full else .6, 0, .25); E.add(mul(filt(np.tanh(sum(stretch('fire_crackle', T.N, rng('cr', i), k, .8) for i, k in enumerate((1, 1.15, .9))) * .5), 'high', 350), np.interp(t, [0, .4, H, H + 2.5, T.N - .5], [0, .5, .7, .55, 0])), 0, .8, 0, .06)
    for i, s in enumerate((-1, 1)): y = guitar(T, i); I.add(y, 0, 1, .82 * s, .07)
    bd = e.ROOT['orch'] + '/Percussion/BDrumNewhit_v7_rr{}_Sum.wav'                          # one great drum with the low string, and the double bass's own growl under the chords
    for j, (q, what, d) in enumerate(riff(T)):
        x = T.H - q * .125
        if what != 'x' or q % 4 == 0 or d < 1: I.add(filt(take(bd.format(1 + j % 2), 0, .4, 1.15, (.001, .25)), 'low', 3500), x, .62, 0, .08)
        if what != 'x': I.add(np.tanh(note('bass', 37 + what, d * .125, a=.004, r=.04) * 3) * .5, x, .5, 0, .05)
    big = 1 if T.full else .6; I.add(take(bd.format(1), 0, 1.2, 1, (.001, .7)), H, 1.1 * big, 0, .2); I.add(np.tanh(note('bass', 37, 2.6 if T.full else 1.2, a=.004, r=1.4) * 3) * .5, H, .6 * big, 0, .1); I.add(filt(take(e.ROOT['orch'] + '/VSCO 1 Percussion/varMetal/Cymbals/clash/crash_hit_ff_loose.wav', 0, 3.4, .94, (.001, 2)), 'high', 300), H, .45 * big, .1, .15)
    # voices thrown with the chords, from the chest and past where it is comfortable
    st = [(T.H - q * .125, w, d) for q, w, d in riff(T) if w != 'x']; lv = [(0, 0)]; ln = [(0, 49)]
    for x, w, d in st: v = np.interp(x, [0, H], [.5, .95]); lv += [(x - .02, .03), (x + .05, v), (x + max(.09, d * .125 - .03), v * .8), (x + max(.12, d * .125 + .02), .03)]; ln.append((x - .03, 49 + w))
    lv += [(H - .02, .03), (H + .05, 1.05 if T.full else .55), (H + 1.5, .8 * big), (H + 3 if T.full else H + 1.5, 0), (T.N, 0)]; keep = [lv[0]]; [keep.append(p) for p in lv[1:] if p[0] > keep[-1][0]]; ln.append((H - .03, 49 if T.full else 50))
    for off, who, k in ((0, ['m'] * 5, .3), (7, ['m'] * 3 + ['w'], .24), (12, ['w'] * 4, .12), (-12, ['m'] * 3, .3)): V.add(choir([(a, m + off) for a, m in ln], T.N, who, rng('cf', off), [(0, 'ah')], keep, rasp=k, vib=.6, late=.025, slide=.02), 0, .8, 0, .4)
    return E, I, V

# ------------------------------------------------------------------ shadow. B and the C that leans on it, and the F that belongs to neither. The pulse is there and nothing falls on it for long
def shadow(T):
    H, n, r = T.H, int(T.N * SR), rng('shadow', T.kind); t = np.arange(n) / SR; E, I, V = Bus(T.N), Bus(T.N), Bus(T.N); up = np.clip((t - T.S) / (H - T.S), 0, 1); after = np.maximum(0, t - H)
    lv = np.where(t < H, .16 + .84 * up ** 1.3, np.exp(-after / 1.5) if T.full else .7 * np.exp(-after / .8)); slow = 1 + .4 * np.sin(2 * np.pi * (.9 * t + .5 * np.sin(1.3 * t))); low = noise(n, r, 2); low = filt(low, 'band', [30, 150]); low /= np.std(low) / .2; mid = sweep(noise(n, r, 1.5), 130 + 260 * up, 1.6, 'band'); mid /= np.std(mid) / .2
    E.add(np.stack([low, np.roll(low, 1500)], 1) * (lv * slow)[:, None], 0, 1.5, 0, .1); E.add(np.stack([mid, np.roll(mid, 2300)], 1) * (lv * (2 - slow))[:, None], 0, .7, 0, .3); far = stretch('explosion_distant_01', T.N, rng('far'), .4, 1.1); E.add(mul(filt(far, 'low', 700), lv), 0, .55, 0, .2)
    for i, (k, v) in enumerate(((17, .4), (11, .5), (6.5, .6), (3.5, .75))): (E.add(filt(take('thunder_01', .35 * i, 3.6, .5, (.35, 1.5)), 'low', 620), T.b(k), v, .4 * (-1) ** i, .35) if T.on(k) else None)
    m = int(1.5 * SR); rev = take('explosion_distant_01', .1, 1.7, 1, (.002, .5))[::-1][:m]; (E.add(filt(rev, 'low', 1800), H - len(rev) / SR - .03, .6, 0, .3)); E.add(filt(take('explosion_distant_02', 0, 4.5, .62, (.002, 2)), 'low', 900), H, 1.1 if T.full else .5, 0, .3)
    # plucked strings that do not agree, thicker and closer; the piano's bottom under them. Notes a half step apart, a hair apart in time
    S = [(19, 47), (18.25, 48), (16.5, 53), (15.75, 52), (14, 47), (13.5, 54), (12.25, 48), (11, 53), (10.75, 59), (9.5, 60), (8.75, 47), (7.5, 47), (7.25, 48), (6.25, 53), (5.5, 59), (5.25, 60), (4.75, 54), (4.25, 47), (4, 48), (3.5, 65), (3.25, 64), (3, 53), (2.625, 59), (2.375, 60), (2.125, 66), (1.875, 65), (1.625, 71), (1.5, 72), (1.25, 66), (1.125, 77), (1, 76), (.875, 71), (.75, 72), (.625, 78), (.5, 77), (.375, 83), (.25, 84)]
    for i, (k, m) in enumerate(S):
        if not T.on(k): continue
        v = np.interp(k, [0, 5, 20], [.95, .72, .5]); kd = 'cellopizz' if m < 62 else 'violapizz' if m < 74 else 'violinpizz'; w = .55 * np.sin(i * 2.4); I.add(note(kd, m, 1.1, i, a=.001, r=.5), T.b(k), v, w, .35); I.add(note(kd, m + (1 if i % 3 else 6), 1, i + 1, a=.001, r=.5), T.b(k) + .017 + .03 * r.random(), v * .6, -w, .4)
    P = [(18, (23, 24)), (13, (29, 30)), (9, (23, 29)), (7, (23, 24)), (5, (23, 30, 35)), (3, (24, 29, 36)), (2, (23, 28, 34)), (1, (24, 30, 35, 41)), (.5, (25, 31, 42))]
    for k, ch in P:
        if T.on(k): [I.add(note('piano', m, 2.4, a=.001, r=1.2), T.b(k) + .006 * j, .55 * np.interp(k, [0, 5, 20], [1, .7, .5]), -.3 + .25 * j, .25) for j, m in enumerate(ch)]
    big = 1 if T.full else .55; [I.add(note('piano', m, 4.6, a=.001, r=3), H + .004 * j, .8 * big, -.5 + .2 * j, .35) for j, m in enumerate((23, 24, 30, 35, 41, 48))]; [I.add(note(kd, m, 1.4, j, a=.001, r=.9), H + .006 * j, .7 * big, .6 * np.sin(j * 2.1), .5) for j, (kd, m) in enumerate((('basspizz', 35), ('cellopizz', 47), ('cellopizz', 48), ('cellopizz', 53), ('violapizz', 59), ('violapizz', 66), ('violinpizz', 72), ('violinpizz', 77)))]
    if T.full: [I.add(note('violapizz' if m < 74 else 'violinpizz', m, 1.2, a=.001, r=.7), H + x, .34, p, .6) for x, m, p in ((.95, 71, -.5), (1.42, 72, .5), (2.36, 65, .1))]; [I.add(note('piano', m, 3, a=.001, r=2.2), H + 2.0, .3, 0, .5) for m in (24, 30)]
    # voices with nowhere to stand: each slides, slowly, to where the next one was, mouths nearly shut
    lv = [(0, 0), (T.S + .2, 0), (T.b(T.pull), .4), (H - .1, 1), (H + .2, .85 * big), (H + 1.6, .6 * big), (H + 3.6 if T.full else H + 1.8, 0), (T.N, 0)]; wd = [(0, 'mm'), (T.b(3), 'oo'), (H, 'oh'), (H + 1, 'mm')]
    for i, (a, b, c, d) in enumerate(((35, 36, 34, 35), (47, 48, 46, 48), (48, 47, 50, 53), (53, 54, 53, 54), (54, 52, 55, 59), (59, 60, 63, 60))): ln = [(0, a), (T.b(4 + .5 * i % 2), b), (T.b(2 - .3 * (i % 3)), c), (H - .1, d)]; V.add(choir(ln, T.N, ['m'] * 2 if i < 5 else ['w'] * 3, rng('csh', i), wd, lv, slide=.34, vib=.35, late=.12, wide=.9), 0, .62, 0, .7)
    return E, I, V

# ------------------------------------------------------------------ light. A. Somebody gives it, the rest find it, it is as loud as it will be, and it is let down
def light(T):
    H, n, r = T.H, int(T.N * SR), rng('light', T.kind); t = np.arange(n) / SR; E, I, V = Bus(T.N), Bus(T.N), Bus(T.N); up = np.clip((t - T.S) / (H - T.S), 0, 1); M = e.ROOT['more'] + '/Idiophones/Struck Idiophones/'
    # shimmer: rubbed glasses held, bows on metal bars, a tree of bells brushed, and small chimes that twinkle where they like among the partials of A
    g = np.interp(t, [0, .3, T.b(T.pull), H, H + 1.5, T.N - 1], [0, .1, .4, 1, .5, 0]); 
    for m, v, p, w in ((81, .5, -.6, 5.1), (88, .42, .6, 6.3), (93, .26, 0, 7.7)): y = mul(note('glass', m, T.N - .2, a=.5, r=1.5), (g * (1 + .35 * np.sin(2 * np.pi * w * t + p)))[:int((T.N - .2) * SR)]); E.add(y, .05, v, p, .5)
    [E.add(mul(note('vibes', m, T.N - .4, a=.6, r=1.5), g[:int((T.N - .4) * SR)]), .1, .4, p, .5) for m, p in ((69, -.3), (76, .3))]
    x = .25; A = [81, 88, 93, 97, 100, 105, 85, 90, 95]
    while x < T.N - 1.6:
        u = np.interp(x, [0, H, H + .4, H + 3.4], [.12, 1, 1, .1]); f = r.choice(A) + (12 if r.random() < .35 else 0)
        if r.random() < .3 and f <= 97: E.add(note('chime', f, .9, a=.001, r=.7, tune=True), x, .15 * (.4 + u), r.uniform(-.9, .9), .5)
        else: m = int(.5 * SR); tt = np.arange(m) / SR; q = hz(f); E.add((np.sin(2 * np.pi * q * tt) + .4 * np.sin(2 * np.pi * q * 2.756 * tt) * np.exp(-tt / .04) * (q < 6500)) * np.exp(-tt / (.05 + .1 * r.random())) * env(m, .001, .1), x, .085 * (.3 + u) * r.uniform(.4, 1), r.uniform(-1, 1), .5)
        x += r.exponential(.12 - .09 * u)
    for k, j, v in ((14, 1, .3), (9, 3, .3), (6.5, 4, .3), (3, 6, .42), (0, 1, .8 if T.full else .4), (-.05, 10, .5 if T.full else .1)):
        if T.b(k) > .2: E.add(filt(take(f'{M}Bell Tree/Stroke/BellTree_Stroke_{j}_Mid.wav', 0, 5, 1, (.01, 2)), 'high', 1200), T.b(k) - (.25 if k > 0 else 0), v, .3 * (-1) ** j, .4)
    # the orchestra: the oboe has it, then the strings by desks, with their other open strings, then wind, then brass. Nobody is quite together or quite right, until they are
    S = [(18, 'oboe', 69, .55, .0), (13.5, 'fiddle', 69, .3, -.4), (11.5, 'violin', 69, .4, -.5), (10, 'viola', 57, .4, .3), (8.9, 'cello', 45, .4, .5)]
    if T.kind == 'gift': S = [(7.3, 'oboe', 69, .75, 0), (5.9, 'fiddle', 69, .42, -.45)]
    if T.kind == 'wake': S = [(3.7, 'oboe', 69, .75, 0), (2.4, 'violin', 69, .45, -.45), (1.8, 'viola', 57, .5, .3), (1.2, 'cello', 45, .5, .4)]
    else: S += [(5.1, 'violin', 69, .5, -.55), (4.7, 'viola', 57, .5, .3), (4.2, 'cello', 57, .5, .5), (3.9, 'violin', 76, .32, -.35), (3.4, 'cello', 50, .34, .55), (3.1, 'viola', 62, .3, .2), (2.9, 'bass', 33, .6, .6), (2.7, 'clarinet', 69, .4, .15), (2.4, 'violin', 81, .4, -.5), (2.2, 'flute', 81, .4, -.1), (2, 'horn', 57, .5, -.3), (1.7, 'cello', 45, .7, .5), (1.5, 'bassoon', 45, .5, .1), (1.3, 'trombone', 57, .4, .35), (1.2, 'violin', 88, .26, -.4), (1, 'trumpet', 69, .4, .25), (.8, 'horn', 69, .4, -.35), (.7, 'tuba', 33, .5, .3), (.5, 'trumpet', 81, .2, .2)]
    for i, (k, kd, m, v, p) in enumerate(S):
        x = T.b(k) + r.normal(0, .03); d = T.H - x + (3.9 if T.full else 2.1); open_ = m % 12 != 9
        if open_: d = T.H - x - .1 + .1 * r.random()                                                                            # (the fifths, tried and left: only A is there at the beat)
        off = r.normal(0, 13) if i else 0; y = note(kd, m, d, cents=off, a=.09, r=.7 if not open_ else .2); q = len(y); tt = x + np.arange(q) / SR
        if i and not open_: j = int(.9 * SR); w = np.clip(np.arange(q) / j, 0, 1)[:, None]; z = note(kd, m, d, cents=r.normal(0, 2.5), a=.09, r=.7); z = z[:q] if len(z) >= q else np.pad(z, ((0, q - len(z)), (0, 0))); y = y * np.cos(w * np.pi / 2) + z * np.sin(w * np.pi / 2)   # tuned: it comes to where the others are
        lvl = np.interp(tt, [T.b(T.pull), H - .05, H + .35, H + 1.6, H + (4 if T.full else 2)], [.42, 1, 1, .42, 0]); I.add(mul(y, lvl), x, v, p, .42)
        if i % 3 == 1 and not open_ and T.full: [I.add(note(kd, m, .16, a=.02, r=.06, dc=.05), x - .42 + .2 * j, v * .35, p, .4) for j in range(2)]                 # a bow tried on the string first
    # the voices are the same A, in five octaves of people, one row after another, and it opens as a door does
    lv = lambda k, v: [(0, 0), (max(.1, T.b(k)), 0), (H - .05, v), (H + .3, v), (H + 1.7, v * .4), (H + (3.8 if T.full else 1.9), 0), (T.N + .1, 0)]; wd = [(0, 'mm'), (T.b(4), 'oo'), (T.b(1.5), 'oh'), (H, 'ah'), (H + 2.4, 'oo')]
    for k, m, w, v in ((6.5, 57, 'mmmm', .85), (4.6, 69, 'wwwww', .9), (3.2, 45, 'mmmm', .8), (2, 76 if T.full else 69, 'www', .5), (1.2, 81, 'www', .5)): V.add(choir([(0, m)] + ([(H - .12, 81 if m == 76 else m)] if m == 76 else []), T.N, list(w), rng('cl', m, k), wd, lv(min(k, H / .5 - .5), v), vib=.8, late=.1), 0, .8, 0, .7)
    return E, I, V

WRITE = dict(wind=wind, water=water, stone=stone, fire=fire, shadow=shadow, light=light)
# ------------------------------------------------------------------ the mix: how loud each layer is by itself (LUFS, its loudest 0.4 s), and what is taken out of it to leave room for the next
MIX = {'wind': (-19, -17.5, -20, -20.5), 'water': (-19, -17, -20.5, -20.5), 'stone': (-18.5, -17.5, -18.8, -20), 'fire': (-18.8, -17, -18.8, -18.8), 'shadow': (-19, -17.5, -19, -20), 'light': (-21.5, -16.5, -19, -21)}
CARVE = {'wind': [(1000, -4)], 'water': [(700, -3)], 'stone': [(110, -6)], 'fire': [(85, -8), (1600, -2), (700, 3)], 'shadow': [(420, -4)], 'light': [(900, -3)]}   # out of the element, where its instrument is
DARK = {'wind': 1.15, 'water': 1.1, 'stone': .9, 'fire': .8, 'shadow': .75, 'light': 1.35}; WANT = {'gift': -12.0, 'great': -12.0, 'wake': -16.5}; TOP = .86
def make(el, kind):
    T = Time(kind); E, I, V = WRITE[el](T); M = machine(el, T); out = []
    for j, B in enumerate((E, I, V, M)):
        y = B.x + e.hall(B.wet, 3.4 if el != 'fire' else 2.2, DARK[el]) * .9; y = filt(y, 'high', 24 if j in (0, 3) else 34, 2)
        if j == 0: [y := bell(y, f, g, .8) for f, g in CARVE[el]]
        if j == 3: y = bell(y, 700, -2.5, .7)
        if j != 1 and el == 'fire': y = filt(y, 'high', 30, 2)
        out.append(y * db(MIX[el][j] - e.loud(y)))
    s = sum(out); k = db(WANT[kind] - e.loud(s)); out = [y * k for y in out]; s = s * k
    # one limiter over all four, looking five thousandths of a second ahead; then once more to the wanted loudness
    for _ in range(3):
        pk = np.abs(s).max(1); w = int(.005 * SR); need = np.minimum(1, TOP / np.maximum(pk, 1e-9)); need = -sg.lfilter([1], [1], -need); from_ = np.lib.stride_tricks.sliding_window_view(np.pad(need, (w, w), mode='edge'), 2 * w + 1).min(1); g = np.empty_like(from_); q = 1.; rel = np.exp(-1 / (.12 * SR))
        for i, v in enumerate(from_): q = v if v < q else v + (q - v) * rel; g[i] = q
        g = sg.fftconvolve(np.pad(g, (w // 2, w // 2), mode='edge'), np.hanning(w + 1)[:w + 1] / np.hanning(w + 1).sum(), 'valid')[:len(g)]; g = np.minimum(g, 1); out = [mul(y, g) for y in out]; s = sum(out); k = db(WANT[kind] - e.loud(s)); k = min(k, 1.6)
        out = [y * k for y in out]; s = s * k
        if abs(k - 1) < .015 and np.abs(s).max() < TOP * 1.02: break
    tail = curve(len(s), [(0, 0), (.02, 1), (T.N - 1.2, 1), (T.N - .05, 0)]); return [mul(y, tail) for y in out], mul(s, tail)
def write(x, path, rate='160k'):   # (at 80k the crackle of a fire runs together into bangs)
    """twenty thousandths of nothing first, with one dry sample at its head to measure by (elementpiece.js, `lead`)"""
    y = np.concatenate([np.zeros((int(.02 * SR), 2)), x]); y[0:3] = .3; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', path], input=y.astype(np.float32).tobytes(), check=True); return os.path.getsize(path)
def says(x):
    B = [(20, 60), (60, 250), (250, 1000), (1000, 4000), (4000, 16000)]; X = np.abs(np.fft.rfft(x.mean(1))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); s = [10 * np.log10(X[(f >= a) & (f < b)].sum() / X.sum() + 1e-9) for a, b in B]
    j = np.abs(np.diff(x, axis=0)).max(); mid, side = x.mean(1), (x[:, 0] - x[:, 1]) / 2; return f'LUFS {e.loud(x):6.1f} most {e.loud(x, how="all"):6.1f} whole  peak {np.abs(x).max():.2f}  bands ' + ' '.join(f'{v:5.0f}' for v in s) + f'  wide {np.std(side) / (np.std(mid) + 1e-9):.2f}  jump {j:.2f}  ends {np.abs(x[0]).max():.4f} {np.abs(x[-200:]).max():.4f}'
# ------------------------------------------------------------------ the same piece where the light was taken and not given (Session 3932): made from the finished files alone, so it needs none of the four folders
def sour(el, src, to, seed=3932):
    """The great piece, wrong: run slow and unsteady; its voices again, most of a half-tone under themselves; the low end drained out of it as it climbs, holes torn in it, more of them the nearer the
    beat; and at the beat no chord opens: it is pulled down like a tape held by the hand, and one thin line a little under its note is left over it, which breaks off. The machine alone holds."""
    def read(n): y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{src}/{el}{n}.mp3', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float); d = np.abs(y[:int(.12 * SR), 0]); k = int(np.argmax(d)) + int(.02 * SR); return y[k:]
    N, H, r = 14.6, HOME['great'], np.random.default_rng(seed); n = int(N * SR); t = np.arange(n) / SR; rise = np.clip((t - 2) / (H - 2), 0, 1)
    slow = .945 + (.004 + .016 * rise) * np.sin(2 * np.pi * .7 * t) + .010 * rise * np.sin(2 * np.pi * 4.3 * t + 1); slow *= np.where(t < H + .3, 1, np.clip(1 - (t - H - .3) / 1.25, 0, 1) ** 1.4)   # the hand on the tape
    at = np.cumsum(slow) / SR; at += H - at[int(H * SR)]
    def run(y, off=0., cents=0.): p = (H + (at - H) * 2 ** (cents / 1200) - off) * SR; g = np.arange(len(y)); return np.stack([np.interp(p, g, y[:, c], 0, 0) for c in (0, 1)], 1)
    G, off = read('-great'), HOME['great'] - HOME['gift']; whole = run(G); thin = filt(whole, 'high', 210, 2); k = (.15 + .75 * rise)[:, None]; x = whole * (1 - k) + thin * k
    x += .85 * run(read('-voices'), off, -85) * rise[:, None] + .5 * run(read('-instrument'), off, -55) * rise[:, None] + 1.0 * run(read('-machine'), off)
    hole = np.ones(n); u = 3.2
    while u < H - .12: d = r.uniform(.05, .10) + .07 * (u / H) ** 3; a, b = int(u * SR), int((u + d) * SR); w = int(.004 * SR); hole[a:b] = .06; hole[a - w:a] = np.linspace(1, .06, w); hole[b:b + w] = np.linspace(.06, 1, w); u += d + r.uniform(.35, 1.5) * (1.15 - .85 * u / H)
    x *= hole[:, None]; x *= np.where(t < H + .3, 1, np.exp(-(t - H - .3) * 1.5))[:, None]
    end = 14.25; f = 587.33 * 2 ** (-38 / 1200); line = np.where((t > H + .2) & (t < end), 1., 0.) * np.clip((t - H - .2) / 1.1, 0, 1) * (1 - .12 * (np.sin(2 * np.pi * 5.1 * t) > .82)); ph = 2 * np.pi * np.cumsum(f * (1 - .012 * np.clip((t - H) / 4, 0, 1))) / SR
    one = (np.sin(ph) + .35 * np.sin(2 * ph) + .22 * np.sin(ph * 2 ** (1 / 12))) * line; x += .034 * np.stack([one, np.roll(one, int(.007 * SR))], 1)
    for _ in range(3): x *= db(-13.2 - e.loud(x)); x = np.tanh(x / TOP * 1.05) * TOP / 1.02
    x *= curve(n, [(0, 0), (.02, 1), (N - .1, 1), (N - .01, 0)])[:, None] if curve(n, [(0, 0), (1, 1)]).ndim == 1 else curve(n, [(0, 0), (.02, 1), (N - .1, 1), (N - .01, 0)]); size = write(x, f'{to}/{el}-taken.mp3', '144k'); print(f'{el:7}taken  {size // 1024} KB  {says(x)}', flush=True); return x
if __name__ == '__main__':
    if any(a.startswith('--sour=') for a in sys.argv): here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/sounds/stones'; [sour(el, here, here) for el in dict(a[2:].split('=') for a in sys.argv[1:])['sour'].split(',')]; sys.exit()
    F = [a for a in sys.argv[1:] if not a.startswith('--')]; O = dict((a[2:].split('=') + [''])[:2] for a in sys.argv[1:] if a.startswith('--'))
    e.ROOT.update(orch=F[0], more=F[1], guitar=F[2], fx=F[3] + '/sounds*/sounds_{}.*'); here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); to = O.get('out', here + '/sounds/stones'); os.makedirs(to, exist_ok=True)
    for el in O.get('only', ','.join(WRITE)).split(','):
        for kind in O.get('kinds', 'gift,great,wake').split(','):
            L, s = make(el, kind); size = write(s, f'{to}/{el}{"" if kind == "gift" else "-" + kind}.mp3'); print(f'{el:7}{kind:6} {size // 1024} KB  {says(s)}', flush=True)
            if kind == 'gift': [(write(y, f'{to}/{el}-{n}.mp3', '160k' if n == 'element' else '112k'), print(f'       {n:11}{says(y)}', flush=True)) for n, y in zip(LAYERS, L)]

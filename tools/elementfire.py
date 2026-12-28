"""Fire, three ways (Session 3946). Michael of the first one: "the Electric Guitar was too corny sounding though. It needs to be deeper/darker/more intense."

What was wrong with it: chords in the middle of the guitar, open and bright, going up in steps: a tune. Here there is none. Everything stands on one note, E flat at 38.9 Hz, and its
octave; what is written is the rhythm, the stops and one long fall into silence before the light is home. A stroke is a string too low for a guitar (a real one slowed to it, the double
bass with it, and a string worked out in code to hold its bottom still), driven until it is nearly square, cut over 4.2 kHz; the same string broken up (held in steps, a gate that
sputters) laid under it; a sine for the floor; and all of it shut in five thousandths of a second. The drum is worked out, the iron is a real anvil and a real brake drum.

`crush` is slow: a stroke, and room round it. `drive` is fast: sixteenths in threes against the pulse. `engine` has no string in it at all.
A rhythm is a list of strokes: [sixteenths before the beat, what, how many sixteenths long]. 0, 1, 6 are steps over the E flat; 'x' is the string choked under the hand."""
import numpy as np
import elementsound as e
from elementsound import SR, Bus, note, take, stretch, choir, filt, bell, sweep, noise, env, mul, hz, rng, sg
LOW = 27; WAYS = ('crush', 'drive', 'engine')
SCORE = {   # the strokes; the fall [from, to]; the iron; the drum; the holes, in which nothing at all is heard [from, to]
    'crush': dict(L=[(28, 0, 2.6), (24, 'x', .7), (22, 0, 2.2), (19, 'x', .6), (18, 'x', .6), (16, 0, 2.6), (13, 'x', .6), (11, 1, 1.7)], fall=(8, 2.6), iron=(24, 8), drum=(28, 22, 18, 16, 11, 8), holes=[(2.55, 0)]),
    'drive': dict(L=[(q, 0 if g == 0 else 'x', .62 if g == 0 else .5) for q, g in [(28 - i, i % 3) for i in range(15)]] + [(12, 1, .7), (11.5, 'x', .36), (11, 'x', .36), (10, 'x', .5), (9, 0, .7), (8.5, 'x', .36), (8, 'x', .36), (7, 6, 1.1)], fall=(5.5, 2.1), iron=(28, 20, 12, 5.5), drum=(28, 25, 24, 22, 19, 18, 16, 12, 11, 9, 8, 7, 5.5), holes=[(13.45, 12), (2.05, 0)]),
    'engine': dict(L=[(28, 0, 3.4), (24, 0, 1.7), (22, 0, 1.7), (20, 0, 2.5), (17, 1, .8), (15, 0, 3.3), (11, 6, .8), (10, 0, .8), (9, 0, .8), (8, 0, 1.6)], fall=(6, 1.7), iron=(26, 18, 10, 6), drum=(28, 24, 20, 16, 12, 8, 6), holes=[(16.1, 15), (1.65, 0)]),
}
def score(how, T):
    """the gift's bar is said again, quieter, further back, for the long one: and before that the string alone, let ring"""
    S = {k: list(v) if isinstance(v, (list, tuple)) else v for k, v in SCORE[how].items()}; S['fall'] = SCORE[how]['fall']
    if T.great:
        for k in ('L', 'iron', 'drum', 'holes'):
            bar = [x for x in S[k] if 12.5 < (x if np.isscalar(x) else x[0]) <= 28.5]
            for b in (16, 32): S[k] += [x + b if np.isscalar(x) else (x[0] + b, x[1] + b) if k == 'holes' else (x[0] + b,) + tuple(x[1:]) for x in bar]
        S['L'] += [(76, 0, 6), (68, 0, 6)]; S['drum'] += [76, 68]
    ok = lambda q: T.H - q * .125 > .3
    return dict(L=sorted([x for x in S['L'] if ok(x[0])], key=lambda x: -x[0]), fall=S['fall'], iron=[q for q in S['iron'] if ok(q)], drum=[q for q in S['drum'] if ok(q)], holes=S['holes'])
at = lambda T, q: T.H - q * .125
def edges(n, spans, up=.0015, down=.005):
    """open over these spans of seconds and shut between them: what makes a stop a stop"""
    g = np.zeros(n)
    for a, b in spans:
        i, j = max(0, int(a * SR)), min(n, int(b * SR)); 
        if j > i: g[i:j] = np.maximum(g[i:j], env(j - i, up, down))
    return g
def holes(T, how, others=True):
    """for every layer of the piece: nothing is heard in these, the room and the choir and the machine included"""
    n = int(T.N * SR); g = np.ones(n)
    # and between the strokes everything that is not the string steps back, so that a stop is a stop in the whole of it
    if others: g = 1 - .68 * (1 - edges(n, [(a, a + d) for a, d, *_ in path(T, how)[:-1]], .008, .02)) * (np.arange(n) / SR > path(T, how)[0][0]) * (np.arange(n) / SR < T.H)
    for a, b in score(how, T)['holes']:
        if at(T, a) > .3: g *= 1 - edges(n, [(at(T, a), at(T, b) - .001)], .006, .001)
    return g
def climb(T, q): return np.interp(q, [0, 8, 30, 80], [1, .9, .62, .4])
def path(T, how):
    """the strokes with what each does: [start, length, step, loud, choked, falls]. The last is the light, home"""
    S = score(how, T); P = [(at(T, q), d * .125, 0 if w == 'x' else w, climb(T, q) * (.8 if w == 'x' else 1), w == 'x', False) for q, w, d in S['L']]; a, b = S['fall']
    return P + [(at(T, a), (a - b) * .125, 0, 1, False, True), (T.H, 3.4 if T.full else 1.5, 0 if T.full else 1, 1.05 if T.full else .7, False, False)]

# ---- the string, and what is done to it
def string(f, mute, r):
    """partial by partial, each a little sharper than it should be and gone a little sooner, as a slack thick string is. f: Hz a sample"""
    n = len(f); t = np.arange(n) / SR; p = 2 * np.pi * np.cumsum(f) / SR; y = np.zeros(n)
    for h in range(1, 34 if mute else 70): y += np.sin(p * h * np.sqrt(1 + .00022 * h * h) + r.random() * .6) * abs(np.sin(np.pi * h * .13)) / h ** .8 * np.exp(-t * ((9 + 1.9 * h) if mute else (.22 + .045 * h)))
    return y * env(n, .0008, .004)
def bent(x, k):
    """a recording played at a speed that changes"""
    i = np.cumsum(k); i = i[i < len(x) - 2]; j = i.astype(int); q = i - j; y = np.zeros(len(k)); y[:len(i)] = x[j] * (1 - q) + x[j + 1] * q; return y
def strings(P, T, side):
    """one player: [the string at the note, the real one an octave over it]. Each goes through the drive by itself, or the two would only make mud"""
    n = int(T.N * SR); s = np.zeros((2, n)); r = rng('fire string', side, T.kind); G = ('greeng', 'blackg')[side]; G2 = ('greens', 'blacks')[side]
    for i, (a, d, w, v, mute, falls) in enumerate(P):
        a += r.normal(0, .0015); m = int(d * SR); t = np.arange(m) / SR; k = 2 ** (-(19 * (t / d) ** 1.35) / 12) if falls else np.ones(m); c = r.normal(0, 4) / 100 + (.06 if side else -.06); q = int(a * SR); held = np.exp(-t / .055) if mute else 1; y = []
        rec = lambda kind, m_, j=0: bent(note(kind, m_, min(6, d * 1.05 + .1), i + side * 3 + j, cents=c * 100, a=.0008, r=.02).mean(1), k)
        y.append(filt(string(hz(LOW + w + c) * k, mute, r), 'low', 260) * .7 + rec(G, LOW + w) * .9 * held + rec('bass', LOW + 12 + w) * (.25 if mute else .6) * held)
        y.append(rec(G2 if mute else G, LOW + 12 + w) * held + (0 if mute else .35 * rec(G2, LOW + 12 + w, 1) * np.exp(-t / .05)))
        for j in (0, 1): s[j, q:q + m] += (y[j] / (np.abs(y[j]).max() + 1e-9) * v)[:max(0, n - q)]
    return s
def wreck(x, S, hard=1.0):
    """driven twice, with the bottom kept out of the first so that it stays tight; flat-topped and not even about its middle"""
    lp = lambda y, f, o=1: sg.sosfilt(sg.butter(o, f / (S / 2), 'low', output='sos'), y); hp = lambda y, f, o=1: sg.sosfilt(sg.butter(o, f / (S / 2), 'high', output='sos'), y)
    y = np.tanh(hp(x, 95) * 16 * hard + .2) - np.tanh(.2); y = np.clip(lp(hp(y, 70), 5200) * 4.2 * hard, -.82, 1); return lp(y, 9000)
def growl(x, side=0, hard=1.0):
    """two of them side by side: the low one for its weight, the upper for its teeth"""
    y = 0
    for j, z in enumerate(np.atleast_2d(x)):
        z = filt(z, 'high', (45, 85)[j]); z = bell(z, (520, 900)[j] + 60 * side, 8, .7); w = sg.resample_poly(wreck(sg.resample_poly(z, 8, 1), SR * 8, hard * (1, 1.5)[j]), 1, 8)[:len(z)]; y = y + (w if j == 0 else filt(w, 'high', 110) * 1.1)
    y = filt(y, 'high', 58); y = bell(y, 116, 3, .9); y = bell(y, 460, -3, .8); y = bell(y, 1300 + 150 * side, 4, .7); y = bell(y, 2700 + 150 * side, 5, 1.1); return filt(filt(y, 'low', 4400, 6), 'low', 5200, 2)
def broken(x, how=.5, rate=6300, bits=9):
    """the same string held in steps, dropped to every other wave, and let through only while it is loud enough: it spits as it dies"""
    x = filt(x, 'band', [70, 2600], 1); k = SR / rate; i = (np.floor(np.arange(len(x)) / k) * k).astype(int); y = np.round(np.tanh(x[i] * 7) * bits) / bits
    e_ = np.abs(filt(np.abs(x), 'low', 55, 1)); y *= (e_ + .35 * np.abs(filt(x, 'low', 90, 1)) > how * .1 * e_.max() / .3); return filt(filt(y, 'high', 420), 'low', 3900, 4)
def floor_(P, T):
    n = int(T.N * SR); s = np.zeros(n)
    for a, d, w, v, mute, falls in P:
        m = int(d * SR); t = np.arange(m) / SR; f = hz(LOW + w) * (2 ** (-(12 * (t / d) ** 1.35) / 12) if falls else np.ones(m)) * (1 + 1.6 * np.exp(-t / .03)); p = 2 * np.pi * np.cumsum(f) / SR; y = np.tanh(1.5 * np.sin(p)) + .5 * np.sin(2 * p); q = int(a * SR); s[q:q + m] += (y * v * (np.exp(-t / .09) if mute else 1) * env(m, .003, .006))[:max(0, n - q)]
    return s
def motor(P, T, how=0):
    """no string: a saw and a square whose pitch is shaken by their own octave, folded over on themselves, through a mouth that opens and shuts faster and faster"""
    n = int(T.N * SR); s = np.zeros(n); r = rng('fire motor', how); rate = {0: 4, 1: 8, 2: 6}
    for i, (a, d, w, v, _, falls) in enumerate(P):
        m = int(d * SR); t = np.arange(m) / SR; f = hz(LOW + w + (.05 if how else -.05)) * (2 ** (-(19 * (t / d) ** 1.35) / 12) if falls else np.ones(m)); p = 2 * np.pi * np.cumsum(f) / SR; home = a >= T.H - .01
        wob = {True: 2 * np.exp(-t / 1.2) + 2}.get(home, None) if home else 24 * (1 - .7 * t / d) if falls else (4, 8, 12, 16)[i % 4] * np.ones(m); mouth = .5 - .5 * np.cos(2 * np.pi * np.cumsum(wob * np.ones(m)) / SR + .6); mod = (2.6 * mouth + .4) * np.sin(p * 2.0 + .3); y = sum(np.sin((p + mod * .5) * h) / h for h in range(1, 14)) + .7 * np.tanh(6 * np.sin(p * 2.003 + mod)); y = np.sin(y * (1.3 + 1.6 * mouth)); cut = 180 * 11 ** (.12 + .8 * mouth) * (np.exp(-t / 1.5) if home else 1); y = sweep(y, cut, 2.2) + .5 * sweep(y, np.clip(cut * 2.7, 300, 3400), 5, 'band'); q = int(a * SR); s[q:q + m] += (y * v)[:max(0, n - q)]
    return s / np.abs(s).max()

# ---- the drum and the iron
def drum(big=1.0, long=.3):
    m = int(long * SR); t = np.arange(m) / SR; p = 2 * np.pi * np.cumsum(41 + 150 * np.exp(-t / .013) + 55 * np.exp(-t / .05)) / SR; y = np.tanh(2.2 * np.sin(p) * np.exp(-t / (.13 * big))) + .5 * filt(rng('beater').standard_normal(m), 'band', [1400, 4600]) * np.exp(-t / .004); return y * env(m, .0005, min(.12, long * .4))
def iron(r, deep=.7, long=.16):
    """a hammer on an anvil and another on a brake drum, slowed, flattened, and shut before they can ring: struck metal and not a bell"""
    D = e.ROOT['more'] + '/Idiophones/Struck Idiophones/'; m = int(long * SR); y = np.zeros((m, 2))
    for f, k, v in (('Anvil/Anvil_Hit1_v3_rr1_Mid.wav', deep * .8, .8), ('Brake Drum/BrakeDrum2_Hammer3_v3_rr1_Mid.wav', deep, 1), ('Brake Drum/BrakeDrum1_Hammer_v3_rr1_Mid.wav', deep * .56, .8)):
        x = e.load(D + f); x = x[max(0, int(np.argmax(np.abs(x).max(1) > .1)) - 30):]; x = e.rate(x[:3 * SR], k)[:m]; y[:len(x)] += x * v
    t = np.arange(m) / SR; body = np.sin(2 * np.pi * np.cumsum(150 + 160 * np.exp(-t / .02)) / SR) * np.exp(-t / .05); y = np.tanh(filt(y, 'low', 5200) * 2.4 + body[:, None] * .9 + .35 * filt(r.standard_normal((m, 2)), 'band', [700, 4200]) * np.exp(-t / .045)[:, None]); return mul(y, env(m, .0005, .012))

def fire(T, how):
    H, n, r = T.H, int(T.N * SR), rng('fire', how, T.kind); t = np.arange(n) / SR; E, I, V = Bus(T.N), Bus(T.N), Bus(T.N); S, P = score(how, T), path(T, how); up = np.clip((t - T.S) / (H - T.S), 0, 1); big = 1 if T.full else .6; end = P[-1][1]
    # ---- the strokes. After the light is home the last one is pressed down on every half second, less each time, and let go
    open_ = edges(n, [(a, a + d - .004) for a, d, *_ in P[:-1]] + [(H, H + end)]); gone = np.where(t < H, 1, np.interp(t, [H, H + end * .3, H + end], [1, .7, 0]) * (1 - .62 * np.exp(-((t - H) % .5) / .1) * (t > H + .3)))
    kick = np.ones(n); hits = [at(T, q) for q in S['drum']] + [H]
    for x in hits: kick *= 1 - .8 * np.exp(-np.maximum(0, t - x) / .045) * (t >= x)
    shut = open_ * gone; lean = np.where(t < H, np.interp(up, [0, 1], [.5, 1.08]), 1.35); low = floor_(P, T) * shut * kick; raw = [strings(P, T, i) if how != 'engine' else motor(P, T, i) for i in (0, 1)]; Y = np.zeros((n, 2))
    for i, x in enumerate(raw):
        g = growl(x, i, .8 if how != 'engine' else .45); g /= np.std(g[open_ > .5]); b = broken(x if x.ndim == 1 else x.sum(0), .5 if how != 'engine' else .2, 6300 + 900 * i); b /= np.std(b[open_ > .5]) + 1e-9
        Y[:, i] += g * .25 + b * (.075 if how != 'engine' else .13)
    mid = Y.mean(1); wide = (Y[:, 0] - Y[:, 1]) / 2; wide = filt(wide, 'high', 150); Y = np.stack([mid + wide, mid - wide], 1); I.add(Y * (shut * lean * (.35 + .65 * kick))[:, None], 0, 1, 0, .025); I.add(low * np.minimum(lean, 1), 0, .21, 0, 0)
    for q in S['drum']: I.add(drum(.6 if how == 'drive' else 1, .1 if how == 'drive' else .24), at(T, q), .55 * climb(T, q), 0, .02)
    for q in S['iron']: I.add(iron(r, .62 if how != 'engine' else .8), at(T, q), .5 * climb(T, q), 0, .05)
    I.add(drum(1.8, .5), H, .85 * big, 0, .05); I.add(iron(r, .45, .5), H, .6 * big, 0, .2); [I.add(drum(), H + x, v * big, 0, .02) for x, v in ((.5, .4), (1, .32), (1.5, .24), (2, .16)) if x < end - .5]
    # ---- the fire keeps the same time: a blast to each stroke, shut with it; a crack where the iron falls; air pulled in through the fall; and all of it at the beat
    roar = stretch('fireball_01', T.N, rng('jet'), .62, .25) + .8 * stretch('fireball_02', T.N, rng('jet2'), .7, .2); rush = noise(n, r, 1.1); rush = np.stack([rush, np.roll(rush, 397)], 1); fl = sg.lfilter([.0028], [1, -.9972], r.standard_normal(n)); fl = np.clip(1 + fl / np.std(fl) * .2, .4, 1.7)
    blast = np.zeros(n)
    for a, d, w, v, mute, falls in P[:-1]: i, m = int(a * SR), int((d + .02) * SR); m = min(m, n - i); k = np.arange(m) / max(1, m); blast[i:i + m] = np.maximum(blast[i:i + m], v * ((.45 * (1 - k)) if mute else .25 + .75 * k ** 1.5 if falls else (1 - .55 * k)) * env(m, .004, .014))
    after = np.where(t >= H, np.interp(t, [H, H + .3, H + 1.6, H + 3.4], [1.4, .9, .25, 0]) * big, 0); lv = (.06 + .1 * up) * (t < H) * np.clip((t - T.S) / .5, 0, 1) + blast * (.4 + .6 * up) + after
    f = np.where(t < H, 500 + 2300 * blast * (.4 + .6 * up), 500 + 2800 * np.exp(-np.maximum(0, t - H) / .8)) * fl; E.add((roar * 1.6 + sweep(rush, f, .8) * .7) * (lv * fl)[:, None], 0, 1, 0, .04)
    gate = edges(n, [(at(T, q), at(T, q) + .07) for q in np.arange(np.floor((H - .5) / .125), 0, -1) if int(q) % (4 if how == 'crush' else 2) == 0], .002, .02); hiss = filt(noise(n, r, .2), 'band', [2400, 8800]); E.add(np.stack([hiss, np.roll(hiss, 977)], 1) * ((gate * (.25 + .5 * up) + after * .7) * fl)[:, None], 0, .55)      # the nozzle, in time
    crack = filt(np.tanh(sum(stretch('fire_crackle', T.N, rng('cr', i), k, .8) for i, k in enumerate((1, 1.15, .9))) * .6), 'high', 350); E.add(mul(crack, (.3 * up + 1.2 * blast) * (t < H) + np.interp(t, [H, H + 2.5, T.N - .5], [.9, .55, 0]) * (t >= H)), 0, .6, 0, .05)
    for i, q in enumerate(S['iron']): E.add(filt(take(f'fireball_0{2 + i % 2}', k=1.1, fade=(.001, .1)), 'low', 6500)[:int(.3 * SR)], at(T, q), .5 * climb(T, q), .4 * (-1) ** i, .1)
    a, b = S['fall']; m = int((a - b) * .125 * SR); x = filt(take('fireball_01', k=.8, fade=(.002, .1)), 'low', 6500)[::-1]; x = x[-m:] if len(x) >= m else x; E.add(mul(x, env(len(x), .05, .005)), at(T, b) - len(x) / SR, .6, 0, .05); E.add(filt(take('fireball_01', k=.55, fade=(.001, .7)), 'low', 6500), H - .01, 1.1 * big, 0, .2)
    # ---- the same choir, down where the note is: one bare note and its octave, no chord. Thrown with the strokes, or (slow) held under them and leaned on
    if how == 'crush': lv = [(0, 0), (T.S + .2, 0), (T.b(T.pull), .34), (at(T, a), .72), (at(T, b), .98)]; ln = [(0, 39), (at(T, 11) - .05, 40), (at(T, 8) - .05, 39), (at(T, 5), 38), (at(T, 3.6), 37)]
    else:
        lv = [(0, 0)]; ln = [(0, 39)]
        for x, d, w, v, mute, falls in P[:-1]:
            if mute: continue
            lv += [(x - .015, .03), (x + .035, v * (.75 if not falls else .85)), (x + max(.07, d - .02), v * (.55 if not falls else 1)), (x + max(.09, d + .01), .03)]; ln += [(x - .03, 39 + w)] + ([(x + d * .5, 38), (x + d * .8, 37)] if falls else [])
    lv = sorted(lv) + [(H - .012, .02), (H + .035, 1.05 if T.full else .6), (H + 1.4, .75 * big), (H + 3.2 if T.full else H + 1.5, 0), (T.N, 0)]; keep = [lv[0]]; [keep.append(p) for p in lv[1:] if p[0] > keep[-1][0]]; ln = [p for p in ln if p[0] >= 0]; ln.append((H - .03, 39 if T.full else 40))
    for off, who, k in ((0, ['m'] * 5, .34), (12, ['m'] * 4, .26), (24, ['w'] * 3, .1)): V.add(choir([(x, q + off) for x, q in ln], T.N, who, rng('cf', how, off), [(0, 'oh'), (H - .3, 'oh'), (H, 'ah'), (H + 1.6, 'oh')], keep, rasp=k, vib=.3, late=.02, slide=.04 if how == 'crush' else .02), 0, (.9, .85, .4)[off // 12], 0, .35)
    return E, I, V

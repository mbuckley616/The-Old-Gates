"""Fire, two ways (Session 3974). Michael of the three before them (3946): "They all sound very choppy, like the audio is being cut off randomly throughout." They were: every stroke
was shut in five thousandths of a second, and there were silences written in. And of the first of all (3915): "too corny ... deeper/darker/more intense".

So here nothing stops. The rule, and tools/falls.py holds it to it: no layer falls by more than a struck thing falls by itself; whatever sounds is still sounding when the next comes in; no gate, no
silence, no choke. Before the light is home the fire draws its breath, and everything leans in to it and gets louder; the blow lands on top of that, and then it dies away by itself.

One note under all of it, E flat at 38.9 Hz, that leans up a half step and down a half step and comes home. No tune.
`furnace` is a forge as big as a hall: low brass, great slowed bells and gongs, a drum under them, slow. `molten` is one driven string that never lets go and is opened like a door, with drums rolling under it."""
import numpy as np
import elementsound as e
from elementsound import SR, Bus, note, take, stretch, choir, filt, bell, sweep, noise, env, mul, hz, rng, sg
LOW = 27; WAYS = ('furnace', 'molten')
VS = lambda f: e.ROOT['orch'] + '/' + f; VC = lambda f: e.ROOT['more'] + '/' + f
# where the low note leans: [half seconds before home, how far]. Each move is a slide or an overlap, never a stop and a start
LEAN = [(80, 0), (15, 1), (12, 0), (9, -2), (7.8, 0), (4, 1), (2, -1), (0, 0)]
def under(T): return [(max(0, T.b(k)), w) for k, w in LEAN if T.b(k) > 0 or k == max(q for q, _ in LEAN if T.b(q) <= 0)]
def rises(T, t, lo=.16, bend=1.5):
    """how loud: up all the way to the light, and then what is struck there dies by itself"""
    up = np.clip((t - T.S) / (T.H - T.S), 0, 1); return lo + (1 - lo) * up ** bend
def dies(T, t, secs): return np.exp(-np.maximum(0, t - T.H) / (secs if T.full else secs * .5))
def wide(x, by=350): return np.stack([x, np.roll(x, by)], 1)

# ---- a string with no end to it, and what is done to it
def string(f, r, top=60):
    """partial by partial, each a little sharper than it should be and each coming and going by itself, as under a bow that is never lifted. f: Hz a sample"""
    n = len(f); p = 2 * np.pi * np.cumsum(f) / SR; y = np.zeros(n); t = np.arange(n) / SR
    for h in range(1, top): y += np.sin(p * h * np.sqrt(1 + .00016 * h * h) + r.random() * 6) * (abs(np.sin(np.pi * h * .13)) + .15) / h ** .85 * (1 + .45 * np.sin(2 * np.pi * (.15 + .5 * r.random()) * t + r.random() * 6))
    return y / np.std(y) * .2
def wreck(x, S, hard=1.0):
    """driven twice, with the bottom kept out of the first so that it stays tight; flat-topped and not even about its middle"""
    lp = lambda y, f, o=1: sg.sosfilt(sg.butter(o, f / (S / 2), 'low', output='sos'), y); hp = lambda y, f, o=1: sg.sosfilt(sg.butter(o, f / (S / 2), 'high', output='sos'), y)
    y = np.tanh(hp(x, 95) * 16 * hard + .2) - np.tanh(.2); y = np.clip(lp(hp(y, 70), 5200) * 4.2 * hard, -.82, 1); return lp(y, 9000)
def driven(x, hard, cut):
    y = sg.resample_poly(wreck(sg.resample_poly(bell(filt(x, 'high', 40), 700, 6, .7), 8, 1), SR * 8, hard), 1, 8)[:len(x)]; y = filt(y, 'high', 34); y = bell(y, 420, -2, .8); y = bell(y, 1100, 3, .7); y = sweep(sweep(y, cut, .8), cut * 1.3, .9); return filt(y, 'low', 4600, 4)
def pitch_line(T, n, smooth=.16):
    U = under(T); t = np.arange(n) / SR; w = np.array([q for _, q in U])[np.clip(np.searchsorted([a for a, _ in U], t, 'right') - 1, 0, None)].astype(float); a = 1 - np.exp(-1 / (smooth * SR)); return sg.filtfilt([a], [1, a - 1], w)

# ---- struck things. None of them is ever shut: each has its own long end, longer than the time to the next
def boom(big=1.0):
    m = int(2.6 * big * SR); t = np.arange(m) / SR; p = 2 * np.pi * np.cumsum(38.9 + 70 * np.exp(-t / .03) + 26 * np.exp(-t / .13)) / SR; return (np.tanh(1.8 * np.sin(p)) * np.exp(-t / (.42 * big)) + .12 * filt(rng('skin').standard_normal(m), 'low', 1800) * np.exp(-t / .012)) * env(m, .002, .6 * big)
def skin(k, secs, i=0): return take(VS(f'Percussion/BDrumNewhit_v7_rr{1 + i % 2}_Sum.wav'), 0, None, k, (.002, .4))[:int(secs * SR)]
def giant(k, secs, i=0): return take(VS(f'VSCO 1 Percussion/drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_{1 + i % 2}.wav'), 0, None, k, (.002, .4))[:int(secs * SR)]
def gong(which, k, secs, fall): x = take(VS(f'VSCO 1 Percussion/varMetal/Gong/{which}.wav'), 0, secs * k + .5, k, (.003, .5))[:int(secs * SR)]; return mul(x, np.exp(-np.arange(len(x)) / SR / fall) * env(len(x), .001, min(2.5, secs * .5)))
def greatbell(k, secs, fall):
    """an anvil and a brake drum slowed to a quarter: what is left is a bell nobody could lift"""
    y = np.zeros((int(secs * SR), 2))
    for f, q, v in (('Anvil/Anvil_Hit1_v3_rr1_Mid.wav', k, .7), ('Brake Drum/BrakeDrum2_Susp_v2_rr1_Mid.wav', k * 1.12, 1), ('Brake Drum/BrakeDrum1_Susp_v3_rr1_Mid.wav', k * .84, .9)):
        x = e.load(VC('Idiophones/Struck Idiophones/' + f)); x = x[max(0, int(np.argmax(np.abs(x).max(1) > .1)) - 30):]; x = e.rate(x[:int((secs + .2) * q * SR)], q)[:len(y)]; y[:len(x)] += mul(x, env(len(x), .001, min(1.2, len(x) / SR * .6))) * v
    y = filt(y, 'low', 3200); return mul(y / np.abs(y).max(), np.exp(-np.arange(len(y)) / SR / fall) * env(len(y), .003, secs * .4))
def backward(x, secs): x = x[:int(secs * SR)][::-1].copy(); return mul(x, env(len(x), .3, .03))

# ---- the fire itself: a furnace taking air
def flames(T, how):
    H, n = T.H, int(T.N * SR); r = rng('fire', how, T.kind); t = np.arange(n) / SR; E = Bus(T.N); up = np.clip((t - T.S) / (H - T.S), 0, 1); big = 1 if T.full else .55
    fl = sg.lfilter([.0022], [1, -.9978], r.standard_normal(n)); fl = np.clip(1 + fl / np.std(fl) * .13, .6, 1.5); pull = (.5 + .5 * np.sin(2 * np.pi * (t - H) / (1.0 if how == 'molten' else 2.0) + np.pi / 2)) ** 1.5; breath = 1 - .32 * (1 - pull) * (t < H)      # it pulses as bellows do, and never lets go
    lv = np.where(t < H, rises(T, t, .1, 1.35) * breath, (.32 * dies(T, t, .35) + .95 * dies(T, t, 1.25)) * (1 if T.full else .8)) * np.clip(t / .4, 0, 1) ** 1.5
    roar = sum(stretch(f'fireball_0{1 + i % 2}', T.N, rng('jet', how, i), k, .9) for i, k in enumerate((.5, .6, .45, .55, .65, .4))) / 2.2; roar = roar / np.sqrt(np.stack([filt(roar[:, c] ** 2, 'low', 1.2, 1) for c in (0, 1)], 1).clip(2e-4)) * .2;   # (six of it laid over one another and made even: one by itself comes in lumps, and lumps sound like shots)
    E.add(filt(roar, 'low', 5200) * (lv * fl)[:, None], 0, 1.7, 0, .16)
    low = filt(noise(n, r, 2), 'band', [30, 130]); E.add(wide(low / np.std(low) * .2, 1200) * (lv * fl)[:, None], 0, .9, 0, .05)
    f = np.where(t < H, 260 + 2600 * up ** 2.2 * (.7 + .3 * breath), 420 + 2700 * np.exp(-np.maximum(0, t - H) / .9)) * fl; E.add(wide(sweep(noise(n, r, 1.0), f, .9), 397) * (lv * fl)[:, None], 0, 1.0, 0, .16)
    air = sweep(noise(n, r, .5), 300 * 9 ** (up ** 2.5), 1.6, 'band'); E.add(e.spin(air / np.std(air) * .2 * up ** 3 * np.where(t < H, 1, np.exp(-np.maximum(0, t - H) / .25)), 1.5 * t, .6), 0, .75, 0, .2)                                   # the breath it draws before it leaps
    crack = sum(stretch('fire_crackle', T.N, rng('cr', how, i), k, .9) for i, k in enumerate((1, 1.15, 1.3, 1.5, .9))); crack = filt(filt(np.tanh(crack * 3.5) * .3, 'high', 1200), 'low', 7500);   # (its pops held down: they stood out as shots)
    E.add(mul(crack, np.interp(t, [0, .5, H, H + 1.2, H + 3.4, T.N - .4], [0, .3, .6, .4, .1, 0])), 0, .4, 0, .25)
    for i, k in enumerate(q for q in (17, 13, 10, 7, 4.5, 2.5) if T.on(q)): E.add(filt(take(f'fireball_0{2 + i % 2}', k=.5, fade=(.12, .9)), 'low', 4200), T.b(k) - .1, .3 + .05 * (7 - min(k, 7)), .5 * (-1) ** i, .3)
    x = filt(take('fireball_01', k=.5, fade=(.004, 1.2)), 'low', 4600); E.add(x, H - .01, 1.2 * big, 0, .3); E.add(filt(take('fireball_02', k=.36, fade=(.01, 1.8)), 'low', 3000), H + .05, .7 * big, .2, .35); E.add(backward(filt(take('fireball_01', k=.45, fade=(.004, .8)), 'low', 5000), 1.5 if T.full else .9), H - (1.5 if T.full else .9) + .03, .6 * big, -.1, .2)
    return E
def singers(T, how, loud, ln, words):
    V = Bus(T.N)
    for off, who, k, v in ((0, 'mmmmm', .3, 1), (12, 'mmmm', .2, .8), (7, 'mmm', .24, .42), (24, 'www', .05, .22)): V.add(choir([(x, q + off) for x, q in ln], T.N, list(who), rng('cf', how, off), words, loud, rasp=k, vib=.35, late=.08, slide=.16), 0, v, 0, .6)
    return V

# ---- one: a forge as big as a hall
def furnace(T):
    H, n = T.H, int(T.N * SR); t = np.arange(n) / SR; I = Bus(T.N); big = 1 if T.full else .55; U = under(T); lv = np.where(t < H, rises(T, t, .22, 1.3), 1)
    # brass and the great strings, breath over breath: each player begins the next note while the last still sounds. Buzzing trombones come in under them as it opens
    for i, (a, w) in enumerate(U[:-1]):
        d = U[i + 1][0] - a
        for kd, m, v, p, frm in (('bass', 39, .8, .3, 0), ('bass', 27, .8, -.2, 0), ('cello', 39, .5, -.5, 0), ('tuba', 27, .95, 0, 0), ('tuba', 39, .6, .25, 0), ('bonebig', 39, .5, -.4, .3), ('bonebig', 46, .3, .45, .55), ('bonebig', 27, .7, .1, .45), ('horn', 51, .22, -.3, .65)):
            u = (a - T.S) / (H - T.S)
            if u + d / H < frm: continue
            y = note(kd, m + w, d + .55, a=.35 if i else .3, r=.55); tt = a - .12 + np.arange(len(y)) / SR; I.add(mul(y, np.interp(tt, t, lv) * np.clip((tt - H * frm) / .8, 0, 1)), a - .12, v * .8, p, .4)
    # the ground of it: a sine and its octave, never still and never gone
    p = 2 * np.pi * np.cumsum(hz(LOW + pitch_line(T, n))) / SR; I.add((np.tanh(1.4 * np.sin(p)) + .4 * np.sin(2 * p)) * np.where(t < H, rises(T, t, .15, 1.2), dies(T, t, 1.5)) * np.clip(t / .5, 0, 1) * (1 + .12 * np.sin(2 * np.pi * 3.1 * t)), 0, .3, 0, 0)
    # the hammers: slow, and nearer together, each one still ringing when the next falls
    for i, k in enumerate(q for q in (19, 15, 11, 7, 5, 3, 2, 1) if T.on(q)):
        v = np.interp(k, [0, 5, 20], [.95, .6, .35]); I.add(boom(), T.b(k), .34 * v, 0, .05); I.add(filt(giant(.7, 3, i), 'low', 2600), T.b(k), .5 * v, .15 * (-1) ** i, .4); I.add(greatbell((.27, .23)[i % 2], 4, 1.3), T.b(k), .34 * v, .35 * (-1) ** i, .5)
        if k in (15, 7, 3): I.add(gong('gong_hit_mf', .6, 5, 2.2), T.b(k), .4 * v, -.3 * (-1) ** i, .4)
    I.add(backward(gong('gong_hit_ff', .7, 3, 1.1), 1.9 if T.full else 1.1), H - (1.9 if T.full else 1.1) + .02, .45 * big, 0, .3)
    # home
    for kd, m, v, p in (('tuba', 27, 1.0, 0), ('tuba', 39, .6, .2), ('bonebig', 27, .95, -.2), ('bonebig', 39, .7, -.45), ('bonebig', 46, .4, .45), ('horn', 51, .3, .3), ('bass', 27, .9, .3), ('bass', 39, .7, -.3), ('cello', 39, .55, .5)):
        d = 5.2 if T.full else 3; y = note(kd, m, d, a=.03, r=d * .5); tt = np.arange(len(y)) / SR; I.add(mul(y, np.exp(-tt / (1.7 if T.full else .9))), H - .02, v * big, p, .5)
    I.add(boom(1.8), H, .7 * big, 0, .05); I.add(skin(.6, 4), H, .8 * big, 0, .3); I.add(filt(giant(.5, 4), 'low', 2200), H, .8 * big, 0, .4); I.add(greatbell(.2, 5.2, 1.8), H, .7 * big, .1, .5); I.add(gong('gong_hit_fff', .5, 5.4, 2.0), H, .7 * big, -.1, .4)
    ln = [(0 if i == 0 else a, 39 + w) for i, (a, w) in enumerate(U)]; loud = [(0, 0), (T.S + .1, 0), (T.S + .9, .22), (H * .6, .5), (H - .05, 1), (H + .25, 1.05 * big), (H + 1.4, .6 * big), (H + 2.8, .22 * big), (H + 4.6, 0), (T.N + 5, 0)]
    return flames(T, 'furnace'), I, singers(T, 'furnace', loud, ln, [(0, 'mm'), (H * .55, 'oo'), (H - .3, 'oh'), (H + .1, 'ah'), (H + 1.8, 'oh'), (H + 3.4, 'mm')])

# ---- two: the metal itself, running
def molten(T):
    H, n = T.H, int(T.N * SR); t = np.arange(n) / SR; I = Bus(T.N); big = 1 if T.full else .55; w = pitch_line(T, n, .2); up = np.clip((t - T.S) / (H - T.S), 0, 1); r = rng('molten', T.kind); U = under(T)
    # one string and its octave, bowed without an end and driven until it tears. What moves is how far the door is open: a slow swell to each second, wider every time
    swell = .5 - .5 * np.cos(2 * np.pi * (t - H + .72)); wob = .5 + .5 * np.sin(2 * np.pi * np.cumsum(3 + 5 * up ** 2) / SR); cut = np.where(t < H, 170 * 15 ** (.12 + .66 * up ** 1.2 + .16 * swell * up + .06 * wob), 300 + 3100 * np.exp(-np.maximum(0, t - H) / 1.0)); Y = np.zeros((n, 2))
    for i in (0, 1):
        c = .07 if i else -.07; x = string(hz(LOW + w + c), rng('st', i), 60) * 1.0; y = string(hz(LOW + 12 + w - c), rng('st8', i), 40)
        real = np.zeros(n)                                                                    # and a real one under each: the double bass, and the guitar, slowed, struck again and again under its own ringing
        for j, (a, q) in enumerate(U):
            d = (U[j + 1][0] if j + 1 < len(U) else H + 3.6) - a; z = note('bass', 39 + q, d + .5, i + j, a=.3, r=.5, cents=8 * c * 10).mean(1); b = max(0, int((a - .1) * SR)); real[b:b + len(z)] += z[:n - b] * .5
        for j, k in enumerate(np.arange(np.floor(H / .5 - .6), -.01, -1)):
            q = np.interp(T.b(k), t, w); z = note(('greeng', 'blackg')[i], 27 + round(q), 2.6 if k else 4.5, j + 3 * i, a=.02, r=1.4).mean(1); b = int((T.b(k) + .012 * i) * SR); z = z[:n - b]; real[b:b + len(z)] += z * (.4 + .5 * (k < 4))
        g = driven(x * .55 + real * .3, .55, cut); g8 = driven(y * .5 + real * .22, .7, cut * 1.15); Y[:, i] = g / np.std(g[int(H * SR) - SR:int(H * SR)]) + .55 * g8 / np.std(g8[int(H * SR) - SR:int(H * SR)])
    mid = Y.mean(1); side = filt((Y[:, 0] - Y[:, 1]) / 2, 'high', 140); Y = np.stack([mid + side, mid - side], 1); press = 1 - .2 * np.exp(-((t - H) % .5) / .12) * (up > .2)
    I.add(Y * (np.where(t < H, rises(T, t, .2, 1.1), .25 * dies(T, t, .4) + .95 * dies(T, t, 1.45)) * press * np.clip(t / .5, 0, 1))[:, None], 0, .21, 0, .12)
    p = 2 * np.pi * np.cumsum(hz(LOW + w)) / SR; I.add((np.tanh(1.5 * np.sin(p)) + .4 * np.sin(2 * p)) * np.where(t < H, rises(T, t, .15, 1.2), dies(T, t, 1.4)) * np.clip(t / .5, 0, 1) * press, 0, .3, 0, 0)
    # drums that roll: on the half second, then the quarter, then the eighth, all of them ringing
    D = [(k, 1) for k in np.arange(19, -.5, -1) if k > 0] + [(k, .62) for k in np.arange(5.5, 0, -1)] + [(k, .45) for k in np.arange(2.75, 0, -.5)]
    for i, (k, a) in enumerate(d for d in D if T.on(d[0])): v = a * np.interp(k, [0, 4, 20], [1, .62, .35]); I.add(filt(giant((.8, .72, .9)[i % 3], 2.4, i), 'low', 3400), T.b(k) + r.normal(0, .003), .42 * v, .5 * np.sin(i * 2.2), .35); (I.add(boom(.8), T.b(k), .22 * v, 0, .03) if a == 1 else None)
    for i, k in enumerate(q for q in (16, 12, 8, 6, 4, 2) if T.on(q)): I.add(greatbell(.36, 3.4, .9), T.b(k), .22 * np.interp(k, [0, 8, 20], [1, .7, .4]), .4 * (-1) ** i, .4)
    I.add(backward(gong('gong_hit_ff', .8, 3, 1.1), 1.6 if T.full else 1), H - (1.6 if T.full else 1) + .02, .4 * big, 0, .3)
    I.add(boom(1.8), H, .75 * big, 0, .05); I.add(skin(.7, 3.6), H, .8 * big, 0, .3); I.add(filt(giant(.55, 4), 'low', 2600), H, .85 * big, 0, .4); I.add(greatbell(.3, 5, 1.5), H, .5 * big, .1, .5); I.add(gong('gong_hit_ff_hard', .6, 5.2, 1.7), H, .55 * big, -.1, .4); [I.add(filt(giant(.6, 3.4, j), 'low', 2000), H + x, v * big, .2 * (-1) ** j, .4) for j, (x, v) in enumerate(((1, .4), (2, .24)))]
    ln = [(0 if i == 0 else a, 39 + q) for i, (a, q) in enumerate(U)]; sw = [(T.b(k), np.interp(k, [0, 8, 20], [1, .42, .25]) * s) for k in np.arange(np.floor(H / .5 - 1.2), 0, -1) for s in (1,)]
    loud = [(0, 0), (T.S, 0)] + sw + [(H + .2, 1.05 * big), (H + 1.3, .6 * big), (H + 2.7, .2 * big), (H + 4.4, 0), (T.N + 5, 0)]
    return flames(T, 'molten'), I, singers(T, 'molten', loud, ln, [(0, 'mm'), (H * .4, 'oh'), (H - .4, 'oh'), (H + .05, 'ah'), (H + 2, 'oh'), (H + 3.4, 'mm')])
def drawn(x, T):
    """the breath before the leap: over the last second the bottom of it is drawn away by some five decibels, never taken out, and the blow brings it back"""
    t = np.arange(len(x)) / SR; m = .45 * np.clip((t - T.H + (1 if T.full else .6)) / (.95 if T.full else .55), 0, 1) ** 2 * np.clip(1 - (t - T.H + .01) / .03, 0, 1); lo = sg.sosfiltfilt(sg.butter(2, 120 / (SR / 2), output='sos'), x, axis=0); return x - lo * m[:, None]
def fire(T, how): E, I, V = dict(furnace=furnace, molten=molten)[how](T); I.x[:] = drawn(I.x, T); return E, I, V

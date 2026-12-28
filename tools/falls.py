"""Does a sound stop? Every place a file falls by more than so many decibels inside three hundredths of a second and stays down, with its time (Session 3974).

    python3 tools/falls.py sounds/stones/fire*.mp3 [--deep=20]

A struck thing dies by some 5 to 10 dB in that time; a note that is shut, a file that is cut or a silence written in shows as 20 and more. Fire's three of Session 3946 had up to
eleven of them in a layer, and were heard as "cut off randomly"; the five elements he passed have none. Needs ffmpeg and numpy."""
import subprocess, sys
import numpy as np
SR = 44100
def read(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).astype(float)
def level(x, w=.012, hop=.002): c = np.cumsum(np.r_[0, (x ** 2).sum(1)]); n = int(w * SR); i = np.arange(0, len(x) - n, int(hop * SR)); return i / SR + w / 2, 10 * np.log10((c[i + n] - c[i]) / n + 1e-10)
def falls(x, deep=20):
    t, l = level(x); k = 15; top = l.max(); d = l[:-k] - l[k:]; out = []; i = 0
    while i < len(d) - 14:
        if d[i] > deep and l[i] > top - 30 and l[i + k:i + k + 12].max() < l[i] - deep * .8: j = i + int(np.argmax(d[i:i + 15])); out.append((float(t[j]), float(d[j]))); i = j + 20
        else: i += 1
    return out
if __name__ == '__main__':
    deep = float(dict(a[2:].split('=') for a in sys.argv[1:] if a.startswith('--')).get('deep', 20))
    for f in (a for a in sys.argv[1:] if not a.startswith('--')):
        x = read(f); m = int(np.argmax(np.abs(x[:5000, 0]) > .1)); x = x[m + 882:] if np.abs(x[:5000, 0]).max() > .1 else x   # (the mark each file of sounds/stones/ begins with is not of the piece)
        a = falls(x, deep); print(f.split('/')[-1].ljust(28), len(a), 'falls', ' '.join(f'{t:.2f}s by {d:.0f}' for t, d in a))

#!/usr/bin/env python3
"""How the notes in sounds/orchestra/ were made (Session 3450), kept so that the set can be made again or changed.

They are cut from the VSCO 2 Community Edition (github.com/sgossner/VSCO-2-CE, CC0 1.0): this script reads the
library's own .wav files from a folder of them (flattened: '/' and ' ' in a path become '_'), keeps the first seconds
of each note it needs, brings each to one level, and writes a small mono mp3 at 32 kHz. Needs ffmpeg and numpy.

    python3 tools/orchestra.py <folder of the library's wavs> sounds/orchestra
    python3 tools/orchestra.py <folder> sounds/orchestra winds     only the fifteen woodwind notes (Session 3494)
    python3 tools/orchestra.py <folder> sounds/orchestra coast     the Gilded Coast's seventeen (Session 3733), from VCSL and FreePats
    python3 tools/orchestra.py <folder> sounds/orchestra big       the thirty-two a full orchestra wants besides (Session 3794), from VSCO 2 again
    python3 tools/orchestra.py <folder> sounds/orchestra town      only the fiddle's four and the small drum's two (Session 3523)
"""
import sys, os, subprocess, numpy as np
SR = 32000
# name written, the library's file (flattened), kind
P = 'Strings_Cello_Section_'; V = 'Strings_Violin_Section_'; H = 'Brass_F_Horn_sus_MOHorn_sus_'; T = 'Brass_Tenor_Trombone_sus_tenortbn_sus_'; K = 'Percussion_'
SET = [(f'vc{m}', f'{P}susvib_susvib_{n}_v3_1.wav', 'sus') for m, n in [(36, 'C1'), (43, 'G1'), (50, 'D2'), (57, 'A2'), (64, 'E3')]]
SET += [(f'vn{m}', f'{V}susVib_VlnEns_susVib_{n}_v2.wav', 'sus') for m, n in [(55, 'G2'), (62, 'D3'), (69, 'A3'), (76, 'E4'), (83, 'B4')]]
SET += [(f'vcs{m}{"ab"[r]}', f'{P}spic_spic_{n}_v2_RR{r + 1}.wav', 'short') for m, n in [(36, 'C1'), (43, 'G1'), (50, 'D2'), (57, 'A2'), (64, 'E3')] for r in (0, 1)]
SET += [(f'vns{m}', f'{V}Spic_VlnEns_Spic_{n}_v2_rr1.wav', 'shorter') for m, n in [(59, 'B2'), (66, 'F#3'), (72, 'C4'), (79, 'G4')]]
SET += [(f'hn{m}', f'{H}{n}_v3_1.wav', 'brass') for m, n in [(46, 'A#1'), (50, 'D2'), (53, 'F2'), (57, 'A2'), (60, 'C3')]]
SET += [(f'tb{m}', f'{T}{n}_v3_1.wav', 'brass') for m, n in [(41, 'F1'), (46, 'A#1'), (50, 'D2'), (53, 'F2')]]
SET += [('tp41', K + 'Timpani_Timpani1_Hit_v3_rr1_Sum.wav', 'drum'), ('tp47', K + 'Timpani_Timpani2_Hit_v4_rr1_Sum.wav', 'drum'), ('tp50', K + 'Timpani_Timpani3_Hit_v4_rr1_Sum.wav', 'drum'),
        ('bd', K + 'BDrumNewhit_v7_rr1_Sum.wav', 'boom'), ('roll', K + 'Timpani_Rolls_Timpani3_Roll_v5_rr1_Sum.wav', 'roll')]
# the woodwinds, for the Deepwood's music (Session 3494; src/core/wood.js): a flute, a clarinet, a bassoon and an oboe,
# each one player, held, the library's softest take. Measured as the others were: its names run an octave under
WINDS = [(f'fl{m}', f'Woodwinds_Flute_susvib_LDFlute_susvib_{n}_v1_1.wav', 'wind') for m, n in [(60, 'C3'), (69, 'A3'), (76, 'E4'), (84, 'C5')]]
WINDS += [(f'cl{m}', f'Woodwinds_Clarinet_susLong_DCClar_susLong_{n}_v1_rr1_sum.wav', 'wind') for m, n in [(50, 'D2'), (58, 'A#2'), (65, 'F3'), (74, 'D4')]]
WINDS += [(f'bn{m}', f'Woodwinds_Bassoon_sus_PSBassoon_{n}_v1_1.wav', 'wind') for m, n in [(41, 'F1'), (48, 'C2'), (55, 'G2'), (63, 'D#3')]]
WINDS += [(f'ob{m}', f'Woodwinds_Oboe_Vib_Oboe_Vib_{n}_v1_Main.wav', 'wind') for m, n in [(65, 'F3'), (70, 'A#3'), (77, 'F4')]]
# a town's players, for Hearthwick's music (Session 3523; src/core/town-scores.js): one fiddle, held (the library's solo
# violin, whose names are the notes' own), and a small drum struck, two takes
TOWN = [(f'fid{m}', f'Strings_Solo_Violin_Arco_Vib_LLVln_ArcoVib_{n}_f.wav', 'fiddle') for m, n in [(55, 'G3'), (64, 'E4'), (72, 'C5'), (81, 'A5')]]
TOWN += [('taba', 'VSCO_1_Percussion_drums_tenor_tenor_lower_tenor_mf_1.wav', 'tabor'), ('tabb', 'VSCO_1_Percussion_drums_tenor_tenor_lower_tenor_mf_2.wav', 'tabor')]
# the Gilded Coast's players (Session 3733; src/core/coast-scores.js), from two other libraries, both CC0 1.0: a harpsichord
# and a concert harp (Versilian Community Sample Library, github.com/sgossner/VCSL), and a Hohner button accordion recorded
# by Jeff Stauffer (FreePats, github.com/freepats/button-accordion-HN). The folder given is one that holds both, laid
# out as they come. The number is the note as measured; the last field, where there is one, is by how many cents the
# recording stands off it, put right here
Q = 'vcsl/Chordophones/Zithers/Harpsichord, French/Sustains/Harpsi2_Normal_'; Z = 'vcsl/Chordophones/Composite Chordophones/Concert Harp/KSHarp_'; A = 'acc/Button Accordion HN '
COAST = [(f'hc{m}', f'{Q}{n}_rr1_Main.wav', 'quill') for m, n in [(38, 'D1'), (46, 'A#1'), (54, 'F#2'), (62, 'D3'), (70, 'A#3'), (78, 'F#4')]]
COAST += [(f'sq{m}', f'{A}{n}.flac', 'reed', c) for m, n, c in [(47, 'B3', 18), (55, 'G4', 20), (62, 'D5', 24), (67, 'G5', 17), (72, 'C6', 20), (76, 'E6', 22)]]
COAST += [(f'hp{m}', f'{Z}{n}_mf1.wav', 'string') for m, n in [(45, 'A2'), (55, 'G3'), (62, 'D4'), (69, 'A4'), (76, 'E5')]]
# what the first set has not, for music with the whole orchestra in it (Session 3794; the Gilded Coast's): trumpets, a tuba, a double bass,
# violas, the horn's top, the cellos plucked, a marching snare, a great drum, and cymbals clashed and swelling
W = 'VSCO_1_Percussion_'
BIG = [(f'tr{m}', f'Brass_Trumpet_sus_Sum_SHTrumpet_sus_{n}_v3_rr1.wav', 'brass') for m, n in [(60, 'C3'), (67, 'G3'), (70, 'A#3'), (74, 'D4'), (77, 'F4'), (81, 'A4')]]
BIG += [(f'tu{m}', f'Brass_Tuba_sus_Tuba3_sus_{n}_v3_rr1_Mid.wav', 'low') for m, n in [(34, 'A#0'), (39, 'D#1'), (46, 'A#1')]] + [('hh74', f'{H}D4_v1_1.wav', 'brass')]
BIG += [(f'cb{m}', f'Strings_Solo_Contrabass_SusVib_BKCtbss_SusVib_{n}_v3_rr1.wav', 'sus') for m, n in [(30, 'F#0'), (34, 'A#0'), (40, 'E1'), (45, 'A1')]]
BIG += [(f'va{m}', f'Strings_Viola_Section_susvib_ViolaEns_susvib_{n}_v2_1.wav', 'sus') for m, n in [(48, 'C2'), (55, 'G2'), (62, 'D3'), (69, 'A3')]]
BIG += [(f'cp{m}', f'{P}pizzT_pizzT_{n}_v2_RR1.wav', 'plucked') for m, n in [(36, 'C1'), (43, 'G1'), (50, 'D2'), (57, 'A2'), (64, 'E3')]]
BIG += [(f'sn{t}', f'{W}drums_snare_drum3_marching_snare3_{n}.wav', 'snare') for t, n in [('a', 'f_1'), ('b', 'f_2'), ('c', 'p_1'), ('d', 'p_2')]]
BIG += [(f'gd{t}', f'{W}drums_other_ethnic_giant_mallet_EthnicLargeMallet_hit_{n}.wav', 'great') for t, n in [('a', 'ff_1'), ('b', 'ff_2'), ('c', 'mf_1')]]
BIG += [('crash', f'{W}varMetal_Cymbals_clash_crash_hit_ff_loose.wav', 'clash'), ('swell', f'{W}varMetal_Cymbals_susp_susp_hit_softmall_roll2_cresc.wav', 'swell')]
#        seconds kept, lead-in, fade out, level (rms of the held part, or the peak for a struck one)
KIND = {'low': (2.7, 0.01, 0.35, ('rms', 0.1)), 'plucked': (1.5, 0.003, 0.5, ('peak', 0.7)), 'snare': (0.5, 0.002, 0.2, ('peak', 0.7)), 'great': (1.4, 0.002, 0.5, ('peak', 0.8)), 'clash': (3.6, 0.003, 1.6, ('peak', 0.6)), 'swell': (5.5, 0, 1.3, ('peak', 0.6)),
        'quill': (2.6, 0.002, 0.7, ('peak', 0.7)), 'reed': (9, 0.02, 0.2, ('rms', 0.1)), 'string': (3.6, 0.004, 1.2, ('peak', 0.7)), 'sus': (4.4, 0.02, 0.4, ('rms', 0.1)), 'wind': (3.8, 0.03, 0.4, ('rms', 0.1)), 'fiddle': (3.4, 0.012, 0.35, ('rms', 0.1)), 'tabor': (0.9, 0.002, 0.35, ('peak', 0.7)), 'brass': (3.4, 0.01, 0.35, ('rms', 0.1)), 'short': (1.0, 0.004, 0.25, ('peak', 0.7)),
        'shorter': (0.6, 0.004, 0.15, ('peak', 0.7)), 'drum': (2.4, 0.002, 0.8, ('peak', 0.8)), 'boom': (1.7, 0.002, 0.6, ('peak', 0.8)), 'roll': (4.2, 0, 0.5, ('rms', 0.12))}

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def crest(x):
    """where a swelling roll is at its loudest (over a tenth of a second); it is cut so that this comes 4 seconds in, and orchestra.js counts on it"""
    w = SR // 10; e = np.convolve(x ** 2, np.ones(w) / w, 'same'); return max(4 * SR, int(np.argmax(e)))

def turn(y, name):
    """A reed does not begin and end as a bow does: its note is held by going round a piece of itself. The piece is the one, of
    half a second or so, whose two ends are most alike; its end is crossed into what comes before its beginning, and it is written out twice, so
    that going round anywhere past the first join is the same as not going round. Prints the row for `ROUND` (src/core/orchestra.js)"""
    w = int(0.12 * SR); best = (-1, 0, 0); on = int(np.argmax(np.abs(y) > 0.02 * np.abs(y).max()))
    for a in range(int(0.45 * SR), len(y) - int(0.5 * SR) - w, int(0.02 * SR)):
        k = y[a - w:a]; b0 = a + int(0.4 * SR); tail = y[b0 - w:]; m = len(tail) - w
        if m < 10: break
        c = np.correlate(tail, k, 'valid'); e = np.convolve(tail ** 2, np.ones(w), 'valid'); r = c / np.sqrt(e * np.sum(k ** 2) + 1e-9); i = int(np.argmax(r))
        if r[i] > best[0] + 0.002: best = (float(r[i]), a, b0 + i)
    r, a, b = best; k = np.linspace(0, 1, w); lp = y[a:b].copy(); lp[-w:] = y[b - w:b] * (1 - k) + y[a - w:a] * k
    lvl = np.sqrt(np.mean(lp ** 2)); print(f'  {name}: round from {(a - on) / SR:.3f} for {(b - a) / SR:.5f} s, its ends alike {r:.3f}')
    return np.concatenate([y[:a], lp, lp, lp[:int(0.15 * SR)]])

def main(src, out, which=SET):
    total = 0
    for name, file, kind, *off in which:
        secs, lead, fade, (how, level) = KIND[kind]
        x = load(os.path.join(src, file))
        if off: r = 2 ** (off[0] / 1200); x = np.interp(np.arange(0, len(x) - 1, 1 / r), np.arange(len(x)), x).astype(np.float32)   # sharp by so much: played that much slower
        pk = np.abs(x).max()
        on = 2 * SR if kind == 'roll' else crest(x) - 4 * SR if kind == 'swell' else max(0, int(np.argmax(np.abs(x) > 0.06 * pk) - lead * SR))
        y = x[on:on + int(secs * SR)].copy(); n = len(y)
        if kind in ('roll', 'swell'): y[:int(0.03 * SR)] *= np.linspace(0, 1, int(0.03 * SR))
        f = 1 if kind == 'reed' else int(fade * SR); y[n - f:] *= np.linspace(1, 0, f) ** 2
        y *= level / (np.sqrt(np.mean(y[int(0.3 * SR):int(0.6 * n)] ** 2)) if how == 'rms' else np.abs(y).max())
        if np.abs(y).max() > 0.95: y *= 0.95 / np.abs(y).max()
        if kind == 'reed': y = turn(y, name); n = len(y)
        dst = os.path.join(out, name + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '8' if kind in ('wind', 'fiddle') else '4' if kind == 'reed' else '6' if kind in ('sus', 'brass', 'roll') else '5', dst], input=y.astype(np.float32).tobytes(), check=True)
        total += os.path.getsize(dst); print(f'{name:8s} {n / SR:4.1f}s peak {np.abs(y).max():.2f} {os.path.getsize(dst):6d}')
    print(len(which), 'files', total, 'bytes')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], WINDS if sys.argv[3:] == ['winds'] else TOWN if sys.argv[3:] == ['town'] else COAST if sys.argv[3:] == ['coast'] else BIG if sys.argv[3:] == ['big'] else SET)

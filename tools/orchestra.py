#!/usr/bin/env python3
"""How the notes in sounds/orchestra/ were made (Session 3450), kept so that the set can be made again or changed.

They are cut from the VSCO 2 Community Edition (github.com/sgossner/VSCO-2-CE, CC0 1.0): this script reads the
library's own .wav files from a folder of them (flattened: '/' and ' ' in a path become '_'), keeps the first seconds
of each note it needs, brings each to one level, and writes a small mono mp3 at 32 kHz. Needs ffmpeg and numpy.

    python3 tools/orchestra.py <folder of the library's wavs> sounds/orchestra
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
#        seconds kept, lead-in, fade out, level (rms of the held part, or the peak for a struck one)
KIND = {'sus': (4.4, 0.02, 0.4, ('rms', 0.1)), 'brass': (3.4, 0.01, 0.35, ('rms', 0.1)), 'short': (1.0, 0.004, 0.25, ('peak', 0.7)),
        'shorter': (0.6, 0.004, 0.15, ('peak', 0.7)), 'drum': (2.4, 0.002, 0.8, ('peak', 0.8)), 'boom': (1.7, 0.002, 0.6, ('peak', 0.8)), 'roll': (4.2, 0, 0.5, ('rms', 0.12))}

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def main(src, out):
    total = 0
    for name, file, kind in SET:
        secs, lead, fade, (how, level) = KIND[kind]
        x = load(os.path.join(src, file)); pk = np.abs(x).max()
        on = 2 * SR if kind == 'roll' else max(0, int(np.argmax(np.abs(x) > 0.06 * pk) - lead * SR))
        y = x[on:on + int(secs * SR)].copy(); n = len(y)
        if kind == 'roll': y[:int(0.03 * SR)] *= np.linspace(0, 1, int(0.03 * SR))
        f = int(fade * SR); y[n - f:] *= np.linspace(1, 0, f) ** 2
        y *= level / (np.sqrt(np.mean(y[int(0.3 * SR):int(0.6 * n)] ** 2)) if how == 'rms' else np.abs(y).max())
        if np.abs(y).max() > 0.95: y *= 0.95 / np.abs(y).max()
        dst = os.path.join(out, name + '.mp3')
        subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-q:a', '6' if kind in ('sus', 'brass', 'roll') else '5', dst], input=y.astype(np.float32).tobytes(), check=True)
        total += os.path.getsize(dst); print(f'{name:8s} {n / SR:4.1f}s peak {np.abs(y).max():.2f} {os.path.getsize(dst):6d}')
    print(len(SET), 'files', total, 'bytes')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])

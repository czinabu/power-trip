#!/usr/bin/env python3
"""Builds the score's recorded instruments: src/audio/orchestra.mp3 (every note end to end) and orchestra.json (where each
one sits). Run it after changing BANK below:

    apt-get install fluidsynth musescore-general-soundfont ffmpeg ; pip install numpy scipy mido
    python3 tools/orchestra/build.py

The notes come from the MuseScore General SoundFont (MIT, parts public domain / CC0: src/audio/ORCHESTRA-LICENSE.txt).
Each instrument is recorded every few semitones and the game bends the nearest one to pitch. A held instrument (`loop`)
is cut to an attack plus a loop whose seam is crossfaded here, so a note can last as long as the score wants.
A click at 0.1 s marks the start: decoders pad an mp3 by different amounts, and the game measures the shift from it."""
import json, os, subprocess, sys, tempfile
import mido, numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.io import wavfile
from scipy.signal import resample_poly

SF = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
OUT = os.path.join(os.path.dirname(__file__), '../../src/audio/')
SR, RATE = 48000, 32000
MARK = 0.1

# name: (parts, notes, seconds, looped, velocity). parts: [(bank, program, lowest note, highest note)], a note takes the
# first part whose range holds it. drum kits are bank 128
def every(lo, hi, step): return list(range(lo, hi + 1, step))
STR = lambda p: [(50, p, 0, 38), (40, p, 39, 54), (30, p, 55, 62), (20, p, 63, 127)]   # basses, celli, violas, violins
BANK = {
  'str':   (STR(49), every(28, 92, 4), 2.6, True, 92),
  'spic':  (STR(48), every(28, 88, 4), 0.42, False, 118),
  'trem':  (STR(44), every(52, 84, 4), 2.2, True, 96),
  'pizz':  (STR(45), every(36, 84, 6), 0.7, False, 110),
  'cello': ([(0, 42, 0, 127)], every(36, 76, 4), 2.4, True, 100),
  'horn':  ([(0, 60, 0, 127)], every(33, 73, 4), 2.2, True, 100),
  'tpt':   ([(0, 56, 0, 127)], every(52, 84, 4), 1.8, True, 104),
  'tbn':   ([(0, 58, 0, 35), (0, 57, 36, 127)], every(26, 62, 4), 1.8, True, 118),
  'aah':   ([(0, 52, 0, 127)], every(40, 84, 4), 2.4, True, 100),
  'ooh':   ([(0, 53, 0, 127)], every(44, 80, 4), 2.4, True, 100),
  'flute': ([(0, 73, 0, 127)], every(60, 92, 4), 1.8, True, 92),
  'reed':  ([(0, 69, 0, 127)], every(52, 80, 4), 1.8, True, 96),
  'rec':   ([(0, 74, 0, 127)], every(48, 80, 4), 1.8, True, 96),
  'harp':  ([(0, 46, 0, 127)], every(36, 96, 5), 1.5, False, 100),
  'oud':   ([(0, 24, 0, 127)], every(40, 88, 5), 1.2, False, 108),
  'timp':  ([(0, 47, 0, 127)], [33, 38, 43, 48, 53], 1.7, False, 112),
  'taiko': ([(0, 116, 0, 127)], [36, 43], 1.2, False, 118),
  'gran':  ([(8, 116, 0, 127)], [36], 1.8, False, 120),
  'snare': ([(128, 48, 0, 127)], [38], 0.45, False, 104),
  'crash': ([(128, 48, 0, 127)], [49], 2.8, False, 112),
  'tri':   ([(128, 48, 0, 127)], [81], 1.2, False, 100),
  'shake': ([(128, 48, 0, 127)], [70], 0.2, False, 100),
}

def render(tmp, name):
    """every note of an instrument in one pass: a slot each, long enough for the note and its ring"""
    parts, notes, secs, loop, vel = BANK[name]
    slot = secs + 1.4
    T = 480; ev = []
    for i, n in enumerate(notes):
        bank, prog, _, _ = next(p for p in parts if p[2] <= n <= p[3])
        drum = bank == 128; ch = 9 if drum else 0
        t = int(i * slot * 2 * T)   # 120 bpm: two beats a second
        if not drum: ev.append((t, mido.Message('control_change', channel=ch, control=0, value=bank)))
        ev.append((t, mido.Message('program_change', channel=ch, program=prog)))
        ev.append((t + 24, mido.Message('note_on', channel=ch, note=n, velocity=vel)))
        ev.append((t + int((secs + (0.6 if loop else -secs * 0.4)) * 2 * T), mido.Message('note_off', channel=ch, note=n)))
    f = mido.MidiFile(ticks_per_beat=T); tr = mido.MidiTrack(); f.tracks.append(tr); p = 0
    for t, m in ev: m.time = t - p; p = t; tr.append(m)
    tr.append(mido.MetaMessage('end_of_track', time=T * 6))
    b = os.path.join(tmp, name); f.save(b + '.mid')
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.5', '-R', '0', '-C', '0', '-r', str(SR), '-o', 'synth.midi-bank-select=gs',
                    '-o', 'synth.dynamic-sample-loading=1', '-F', b + '.wav', SF, b + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    a = wavfile.read(b + '.wav')[1].astype(np.float64).mean(axis=1) / 32768
    return [cut(a[int((i * slot + 0.02) * SR):int((i * slot + 0.02 + secs + 0.55) * SR)], n, secs, loop, name) for i, n in enumerate(notes)]

def cut(a, n, secs, loop, name):
    thr = abs(a).max() * 0.02; on = max(0, int(np.argmax(abs(a) > thr)) - 48)   # the note starts at the note, not in silence
    a = a[on:]
    L = int(secs * SR); info = [n]
    if loop:
        xf = int(0.35 * SR); s = int(secs * 0.4 * SR)          # the loop runs s..L; its last xf fades into what leads up to s
        w = np.linspace(0, np.pi / 2, xf)
        b = a[:L].copy(); b[L - xf:L] = a[L - xf:L] * np.cos(w) + a[s - xf:s] * np.sin(w)
        a = np.concatenate([b, b[s:s + int(0.05 * SR)]])       # (a little past the seam, for the resampler)
        rms = np.sqrt((b[s:L] ** 2).mean()); a *= 0.12 / rms
        info += [round(s / SR, 5), round(L / SR, 5)]
    else:
        a = a[:L].copy(); f = int(min(0.12, secs * 0.3) * SR); a[-f:] *= np.linspace(1, 0, f) ** 2
        rms = np.sqrt((a[:int(min(0.3, secs) * SR)] ** 2).mean()); a *= 0.12 / rms
    pk = abs(a).max()
    if pk > 0.95: a *= 0.95 / pk
    return info, resample_poly(a, 2, 3)

def main():
    with tempfile.TemporaryDirectory() as tmp:
        with ThreadPoolExecutor(4) as ex: got = dict(zip(BANK, ex.map(lambda k: render(tmp, k), BANK)))
        gap = int(0.06 * RATE); head = np.zeros(int(0.3 * RATE)); head[int(MARK * RATE)] = 0.9
        tape = [head]; at = len(head); idx = {}
        for k, notes in got.items():
            idx[k] = []
            for info, a in notes:
                n = info[0]; row = [n, round(at / RATE, 5), round(len(a) / RATE, 5)] + info[1:]
                idx[k].append(row); tape += [a, np.zeros(gap)]; at += len(a) + gap
        full = np.concatenate(tape); w = os.path.join(tmp, 'all.wav')
        wavfile.write(w, RATE, (np.clip(full, -1, 1) * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-c:a', 'libmp3lame', '-b:a', '64k', '-ac', '1', OUT + 'orchestra.mp3'], check=True)
        with open(OUT + 'orchestra.json', 'w') as f:
            f.write('{\n"rate": %d, "mark": %s, "secs": %.2f,\n"bank": {\n' % (RATE, MARK, len(full) / RATE))
            f.write(',\n'.join('  "%s": %s' % (k, json.dumps(v, separators=(',', ':'))) for k, v in idx.items()) + '\n}\n}\n')
        print('%.0f s, %d notes, %.2f MB' % (len(full) / RATE, sum(map(len, idx.values())), os.path.getsize(OUT + 'orchestra.mp3') / 1e6))
main()

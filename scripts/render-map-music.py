from pathlib import Path
import subprocess

import numpy as np


RATE = 24000
DESTINATION = Path(__file__).resolve().parents[1] / 'src' / 'map-music'
SCORES = {
    'xian': (50, 82, [0, 7, 9, 7, 5, 2, 0, -5], [.0, 1.5, 2.5], 'lute'),
    'beijing': (55, 96, [7, 9, 12, 9, 7, 2, 4, 0], [.0, .75, 2], 'lute'),
    'shanghai': (53, 90, [4, 7, 11, 9, 7, 4, 2, 0], [.5, 1.65, 3], 'keys'),
    'guangzhou': (57, 98, [2, 4, 7, 12, 9, 7, 4, 2], [.0, 1, 2.65], 'bell'),
    'chengdu': (52, 78, [0, 4, 2, 7, 4, 2, 0, -3], [.0, 1.65, 3], 'flute'),
    'chongqing': (50, 106, [0, 3, 5, 7, 10, 7, 5, 3], [.0, .75, 2.5], 'keys'),
    'wuhan': (55, 86, [7, 4, 2, 0, 2, 4, 9, 7], [.0, 1.5, 3], 'flute'),
}


def render(city, root, tempo, motif, accents, voice):
    beat = 60 / tempo
    mix = np.zeros(55 * RATE)

    def add(start, count, pitch, instrument, level):
        offset = round(start * beat * RATE)
        length = min(round(count * beat * RATE), len(mix) - offset)
        if length <= 0:
            return
        time = np.arange(length) / RATE
        frequency = 440 * 2 ** ((pitch - 69) / 12)
        phase = 2 * np.pi * frequency * time
        if instrument == 'drum':
            tone = np.sin(2 * np.pi * (62 * time + 3 * (1 - np.exp(-24 * time))))
            envelope = np.exp(-15 * time)
        elif instrument == 'flute':
            tone = np.sin(phase + .12 * np.sin(29 * time)) + .15 * np.sin(2 * phase)
            envelope = (1 - np.exp(-14 * time)) * np.exp(-1.4 * time)
        else:
            harmonic = {'bass': .16, 'lute': .50, 'keys': .28, 'bell': .38}[instrument]
            ratio = 2.72 if instrument == 'bell' else 2
            tone = np.sin(phase) + harmonic * np.exp(-4*time) * np.sin(ratio*phase)
            tone += harmonic * .5 * np.exp(-8*time) * np.sin(3 * phase)
            envelope = np.exp(-time * (3 if instrument == 'lute' else 2))
        edge = np.minimum(1, time/.009) * np.minimum(1, (time[-1]-time)/.065)
        mix[offset:offset+length] += tone * envelope * level * edge

    for bar in range(int(52 / beat / 4)):
        start = bar * 4
        lower = root + [0, -5, -3, -5][bar % 4]
        add(start, 2, lower-12, 'bass', .34)
        add(start+2, 1.4, lower-5, 'bass', .19)
        if city in ('xian', 'chongqing', 'beijing'):
            add(start, .6, root, 'drum', .30)
            add(start+2.5, .5, root, 'drum', .16)
        for index, offbeat in enumerate(accents):
            degree = motif[(bar * 3 + index) % len(motif)]
            add(start+offbeat, 1.28, root+12+degree, voice, .32)
            if bar > 1:
                add(start+offbeat+.33, .7, lower+7, 'lute', .10)
    add(52/beat, 2.6, root+12, voice, .3)
    add(52/beat, 2.8, root, 'bass', .27)
    delay = round(.16 * RATE)
    mix[delay:] += .13 * mix[:-delay].copy()
    mix[-RATE:] *= np.linspace(1, 0, RATE)
    mix *= .42 / max(np.max(np.abs(mix)), .01)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 's16le', '-ar', str(RATE),
                    '-ac', '1', '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', '48k',
                    str(DESTINATION / (city+'.mp3'))], input=(mix*32767).astype('<i2').tobytes(), check=True)


if __name__ == '__main__':
    DESTINATION.mkdir(exist_ok=True)
    for city, score in SCORES.items():
        render(city, *score)

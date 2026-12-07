import io
import subprocess
import wave
from pathlib import Path

import numpy as np


rate = 32000
beat = 60 / 92
bars = 16
frames = round(rate * bars * 4 * beat)
mix = np.zeros((frames, 2))
random = np.random.default_rng(29)


def place(signal, position, pan=0):
    start = round(position * beat * rate) % frames
    stereo = signal[:, None] * np.sqrt([(1 - pan) / 2, (1 + pan) / 2])
    count = min(len(signal), frames - start)
    mix[start:start + count] += stereo[:count]
    mix[:len(signal) - count] += stereo[count:]


def note(pitch, position, duration, strength, pan=0, bass=False):
    time = np.arange(round(duration * beat * rate)) / rate
    phase = 2 * np.pi * 440 * 2 ** ((pitch - 69) / 12) * time
    attack = 1 - np.exp(-time / (.015 if bass else .005))
    decay = np.exp(-time / (.46 if bass else .37))
    release = np.minimum(1, (time[-1] - time) / .075)
    tone = np.sin(phase) + .33 * np.exp(-time * 6) * np.sin(phase * 2)
    tone += .16 * np.exp(-time * 8) * np.sin(phase * (3 if bass else 3.01))
    place(strength * tone * attack * decay * release, position, pan)


chords = [(50, [57, 62, 66, 71]), (47, [57, 62, 66, 69]),
          (43, [55, 59, 62, 69]), (45, [55, 61, 64, 69])]
phrases = [
    [(0, 69, .8), (1.55, 71, .45), (2, 74, 1.35)],
    [(.55, 73, .55), (1.55, 71, .5), (2.55, 69, 1.15)],
    [(0, 67, 1.3), (1.55, 69, .6), (2.55, 71, .9)],
    [(.55, 69, .8), (2, 64, 1.35)],
]
for bar in range(bars):
    root, chord = chords[bar % 4]
    start = bar * 4
    note(root, start, 1.25, .32, -.08, True)
    note(root + 7, start + 2.55, .86, .21, -.08, True)
    for offset in (.55, 2.05):
        for string, pitch in enumerate(chord):
            note(pitch, start + offset + string * .034, 1.32, .088, -.31 + string * .09)
    if bar not in (3, 8, 14):
        for offset, pitch, duration in phrases[bar % 4]:
            transpose = 0 if bar < 8 else (2 if bar % 4 == 0 else 0)
            note(pitch + transpose, start + offset, duration, .21, .20)
    for offbeat in (1, 3, 3.56):
        time = np.arange(round(.12 * rate)) / rate
        noise = random.normal(size=len(time))
        brush = np.diff(noise, prepend=noise[0]) * np.exp(-time * 43)
        place(brush * (1 - np.exp(-time * 320)) * (.017 if offbeat < 3.5 else .008),
              start + offbeat, -.22)

mix += .11 * np.roll(mix[:, ::-1], round(.12 * rate), axis=0)
mix *= .36 / np.max(np.abs(mix))
stream = io.BytesIO()
with wave.open(stream, 'wb') as output:
    output.setparams((2, 2, rate, 0, 'NONE', 'not compressed'))
    output.writeframes((mix * 32767).astype('<i2').tobytes())
destination = Path(__file__).resolve().parents[1] / 'src' / 'kitchen-music.mp3'
subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', 'pipe:0',
                '-codec:a', 'libmp3lame', '-b:a', '80k', str(destination)],
               input=stream.getvalue(), check=True)

"""Schneidet Schleifen und Einzelklänge und schreibt sie als kleine MP3. Läuft in Blender, das bringt den Kodierer mit."""
import json
import os
import sys

import aud
import numpy as np

CLIPS, SRC, OUT = json.loads(sys.argv[-3]), sys.argv[-2], sys.argv[-1]
# So viel Schleife steht zusätzlich vor und hinter den Sprungstellen. MP3 verschiebt den Ton je nach Browser um einige
# Millisekunden. Weil sich der Klang im Takt der Schleife wiederholt, passt der Sprung trotzdem genau.
LEAD = 0.15


def resample(x, count):
    """Über das Spektrum, also ohne Verlust unterhalb der neuen Grenze. Schleifen bleiben dabei nahtlos."""
    spectrum = np.fft.rfft(x, axis=0)
    out = np.zeros((count // 2 + 1, x.shape[1]), complex)
    n = min(len(out), len(spectrum))
    out[:n] = spectrum[:n]
    return np.fft.irfft(out, count, axis=0) * count / len(x)


def loop(x, start, length, blend):
    """Blendet am Anfang aus dem Stück nach dem Ende herüber, dann geht das Ende ohne Sprung in den Anfang über."""
    y = x[start:start + length].copy()
    t = np.linspace(0, 1, blend)[:, None]
    # Musik wiederholt sich dort gleich, Stimmen nicht. Verschiedenes braucht eine Blende mit gleicher Leistung.
    into, away = (t, 1 - t) if blend < 0.2 * RATE else (np.sin(t * np.pi / 2), np.cos(t * np.pi / 2))
    y[:blend] = y[:blend] * into + x[start + length:start + length + blend] * away
    return y


times = {}
for name, c in CLIPS.items():
    sound = aud.Sound(os.path.join(SRC, f"{name}.wav" if c.get("own") else f"{name}.mp3"))
    RATE = int(sound.specs[0])
    x = sound.data().astype(np.float64)
    if c["channels"] == 1:
        x = x.mean(1, keepdims=True)
    start = int(c["from"] * RATE)
    if "loop" in c:
        y = loop(x, start, round(c["loop"] * RATE), int(c["blend"] * RATE))
        y = resample(y, round(len(y) * c["rate"] / RATE))
        y *= 10 ** (c["db"] / 20) / np.sqrt((y.mean(1) ** 2).mean())
        period, lead = len(y), int(LEAD * c["rate"])
        y = np.concatenate([y[-lead:], y, y[:lead]])
        times[name] = {"lead": LEAD, "period": round(period / c["rate"], 6), "rate": c["rate"]}
    else:
        y = x[start:start + int(c["seconds"] * RATE)]
        fade = int(c["fade"] * RATE)
        y[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
        y = resample(y, round(len(y) * c["rate"] / RATE))
        y *= c["peak"] / abs(y).max()
        times[name] = {"rate": c["rate"]}
    if abs(y).max() > 0.98:
        raise SystemExit(f"{name} übersteuert: {abs(y).max():.2f}")
    path = os.path.join(OUT, f"{name}.mp3")
    aud.Sound.buffer(y.astype(np.float32).copy(order="C"), c["rate"]).write(
        path, c["rate"], c["channels"], aud.FORMAT_S16, aud.CONTAINER_MP3, aud.CODEC_MP3, c["kbit"] * 1000)
    print(f">> {name} {len(y) / c['rate']:.1f} s, Spitze {abs(y).max():.2f}, {os.path.getsize(path) / 1024:.0f} KB")
print(">> ZEITEN", json.dumps(times))

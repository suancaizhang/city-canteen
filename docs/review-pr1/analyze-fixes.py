#!/usr/bin/env python3
"""Analyse the fix-verification screenshots for one run label.

pin:  S1 (mid-drag) vs S2 (after release) -> diff mask isolates the pin;
      PCA and farthest-pair angles are compared with three candidate axes.
puff: A (visit 1, motion on) vs B (visit 3, motion off) -> control, puff visible;
      A vs C (visit 2, motion on, scene rebuilt) -> puff must still be there.
"""
import sys, json, os
import numpy as np
from PIL import Image

label = sys.argv[1] if len(sys.argv) > 1 else 'run'
base = f'/tmp/review/fixes/{label}'
print(f'== analyse {label} ==')


def load(name):
    return np.asarray(Image.open(os.path.join(base, name)).convert('RGB'), dtype=np.int16)


def pin_analysis():
    S1, S2 = load('pin-S1.png'), load('pin-S2.png')
    meta = json.load(open(os.path.join(base, 'pin-meta.json')))
    d = np.abs(S1 - S2).sum(axis=2)
    cx, cy = meta['p1'][0] * 2, meta['p1'][1] * 2
    half = int(max(meta['halfLenPx'] * 2 * 1.3, 150))
    x0, x1 = max(0, int(cx - half)), min(d.shape[1], int(cx + half))
    y0, y1 = max(0, int(cy - half)), min(d.shape[0], int(cy + half))
    sub = d[y0:y1, x0:x1]
    thr = 40
    ys, xs = np.nonzero(sub > thr)
    if len(xs) < 50:
        print(f'pin: mask too small ({len(xs)} px) - measurement unreliable')
        return
    w = (sub[ys, xs] - thr).astype(float)
    X = np.stack([xs.astype(float), ys.astype(float)], axis=1)
    mu = (X * w[:, None]).sum(0) / w.sum()
    Xc = X - mu
    cov = (Xc * w[:, None]).T @ Xc / w.sum()
    evals, evecs = np.linalg.eigh(cov)
    v = evecs[:, int(np.argmax(evals))]
    ang = np.degrees(np.arctan2(v[1], v[0])) % 180
    idx = np.random.RandomState(0).choice(len(xs), size=min(4000, len(xs)), replace=False)
    P = X[idx]
    best, ba = 0.0, None
    for i in range(0, len(P), 7):
        dd = ((P - P[i]) ** 2).sum(1)
        j = int(np.argmax(dd))
        if dd[j] > best:
            best, ba = dd[j], P[j] - P[i]
    ang2 = np.degrees(np.arctan2(ba[1], ba[0])) % 180
    print(f'pin: mask {len(xs)} px, PCA angle {ang:.1f} deg, farthest-pair {ang2:.1f} deg, extent {np.sqrt(best):.0f} px')
    cands = {'worldX': meta['worldX'], 'drift': meta['drift'], 'across': meta['across'], 'stroke': meta['strokeAngle']}
    for tag, got in (('PCA', ang), ('far', ang2)):
        row = '  '.join(
            f'{name}={min(abs(got - a % 180), 180 - abs(got - a % 180)):5.1f}'
            for name, a in cands.items())
        print(f'pin: {tag} deviation -> {row}')
    m = ((sub > thr).astype(np.uint8)) * 255
    Image.fromarray(m).save(os.path.join(base, 'pin-mask.png'))


def puff_analysis():
    # The puff is measured through draw calls (the sprite adds exactly one
    # render call while it lives in the rendered scene); see verify-puff.mjs.
    meta = json.load(open(os.path.join(base, 'puff-meta.json')))
    for key in ('visit1_motion_on', 'visit2_motion_on_rebuilt', 'visit3_motion_off'):
        v = meta[key]
        print(f"puff: {key:26s} calls {v['callsMid']} -> {v['callsLate']}  delta {v['delta']}  "
              f"(motion {v['motion']}, step {v['step']})")
    v1, v2, v3 = (meta[k]['delta'] for k in ('visit1_motion_on', 'visit2_motion_on_rebuilt', 'visit3_motion_off'))
    verdict = 'OK: puff survives the scene rebuild' if v2 == 1 else 'BUG: puff lost after rebuild'
    print(f'puff: control on/off {v1}/{v3}  rebuild {v2}  -> {verdict}')


pin_analysis()
puff_analysis()

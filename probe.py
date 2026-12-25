"""Standalone Hindi ASR probe. No calls to the private Pakka engine."""

import os

os.environ["OPENBLAS_NUM_THREADS"] = "1"
import hashlib
import re
from functools import lru_cache
from pathlib import Path
from unicodedata import normalize

import av
import numpy as np
import onnxruntime as ort
from scipy.signal import resample_poly

VALUES = [7, 60, 15, 50, 20, 30, 12, 22]
WORDS = "सात साठ पंद्रह पचास बीस तीस बारह बाईस".split()
NAMES = dict(zip(WORDS, VALUES)) | {"पन्द्रह": 15, "बाइस": 22}
CHANNELS = ["clean", "phone", "noise10", "noise4", "echo", "bursts"]
MODELS = Path(os.environ.get("PROBE_MODELS", "local/models"))


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def load(p):
    with av.open(str(p)) as f:
        converter = av.AudioResampler(format="s16", layout="mono", rate=16000)
        parts = []
        for frame in f.decode(audio=0):
            parts.extend(x.to_ndarray().ravel() for x in converter.resample(frame))
            if sum(map(len, parts)) > 160000:
                raise ValueError("Clip exceeds 10 s")
        parts.extend(x.to_ndarray().ravel() for x in converter.resample(None))
    y = np.concatenate(parts).astype(float) / 32768
    if not 3200 <= len(y) <= 160000 or np.max(abs(y)) < 1e-5:
        raise ValueError("Expected audible clip, 0.2–10 s")
    return y


def channel(x, c, seed):
    if c not in CHANNELS:
        raise ValueError(c)
    y = x.copy()
    if c == "phone":
        y = resample_poly(resample_poly(y, 1, 2), 2, 1)[: len(x)]
    if c == "echo":
        y += 0.46 * np.pad(x, (1440, 0))[: len(x)]
    if c in ("noise10", "noise4", "bursts"):
        rng = np.random.default_rng(seed + CHANNELS.index(c) * 75001)
        z = rng.normal(size=len(x))
        if c == "bursts":
            z = (
                np.convolve(z, np.ones(5), "same")
                * np.repeat(rng.uniform(0.05, 1, len(x) // 3000 + 1), 3000)[: len(x)]
            )
        db = {"noise10": 10, "noise4": 4, "bursts": 6}[c]
        y += z * np.linalg.norm(x) / np.linalg.norm(z) * 10 ** (-db / 20)
    return np.rint(y * 32767 / max(1, np.max(abs(y)))).astype(np.int16)


@lru_cache
def recognizer():
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    opts.inter_op_num_threads = 1
    m = ort.InferenceSession(
        str(MODELS / "model.int8.onnx"), opts, providers=["CPUExecutionProvider"]
    )
    vocab = {
        int(i): t
        for t, i in (
            line.rsplit(" ", 1)
            for line in (MODELS / "tokens.txt").read_text(encoding="utf8").splitlines()
        )
    }
    edges = 700 * np.expm1(np.linspace(0, np.log1p(8000 / 700), 82))
    freqs = np.fft.rfftfreq(512, 1 / 16000)
    bank = np.array(
        [
            np.maximum(0, np.minimum((freqs - a) / (b - a), (c - freqs) / (c - b)))
            for a, b, c in zip(edges, edges[1:], edges[2:])
        ]
    )
    return m, vocab, bank


def recognize(samples):
    m, vocab, bank = recognizer()
    x = samples.astype(np.float32) / 32768
    x[1:] = x[1:] - 0.97 * x[:-1]
    windows = np.lib.stride_tricks.sliding_window_view(
        np.pad(x, 256, mode="reflect"), 512
    )[::160]
    power = np.abs(np.fft.rfft(windows * np.pad(np.hanning(400), 56))) ** 2
    f = np.log(np.maximum(bank @ power.T, 1e-10))
    f = (f - f.mean(1, keepdims=True)) / (1e-5 + f.std(1, keepdims=True))
    path = m.run(
        None,
        {
            "audio_signal": f.astype("f")[None],
            "length": np.array([f.shape[1]], dtype="int64"),
        },
    )[0][0].argmax(1)
    return (
        "".join(vocab[i] for i in path[np.r_[True, np.diff(path) != 0]] if i != 5632)
        .replace("▁", " ")
        .strip()
    )


def extract(text):
    found = []
    for token in re.split(r"[\s.,!?।]+", normalize("NFC", text)):
        if token in NAMES:
            found.append(NAMES[token])
        elif token.isdecimal():
            found.append(int(token))
    return found[0] if len(found) == 1 else None

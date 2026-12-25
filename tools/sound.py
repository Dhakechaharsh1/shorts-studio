"""Sound desk: makes every sound effect and the music from scratch (no samples, no copyright claims), then mixes under the voice.
usage: python tools/sound.py episodes/<id>   -> out/<id>/mix.wav"""
import json, sys, wave, zlib
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
SR = 48000
def T(d): return np.arange(int(d * SR)) / SR
def filt(x, lo=None, hi=None, o=2):
    if lo and hi: s = butter(o, [lo, hi], "band", fs=SR, output="sos")
    elif lo: s = butter(o, lo, "high", fs=SR, output="sos")
    else: s = butter(o, hi, "low", fs=SR, output="sos")
    return sosfilt(s, x)
def env(t, a, d): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / d)
def sweep(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)
def metal(t, base, ratios, decays, rs): return sum(np.sin(2 * np.pi * base * r * t + rs.random() * 6) * np.exp(-t / d) / (i + 1) ** .6 for i, (r, d) in enumerate(zip(ratios, decays)))
def fade(x, a=.02, b=.08):
    x = x.copy(); n, m = min(len(x), int(a * SR)), min(len(x), int(b * SR)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x
PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22]

def sfx(c, rs):
    k, d, n = c["k"], c.get("d", 1.0), c.get("n", 0); N = lambda t: rs.standard_normal(len(t))
    if k == "snap":
        t = T(.9); return .9 * filt(N(t), 1800) * env(t, .001, .035) + .5 * metal(t, 620, [1, 2.76, 5.4, 8.9], [.22, .14, .08, .05], rs) * env(t, .001, .3) + 1.1 * sweep(120 * np.exp(-t * 9) + 42) * env(t, .002, .14)
    if k == "ping":
        t = T(.6); f = 420 * 2 ** (PENTA[n % 8] / 12) * (1 + .25 * np.exp(-t * 30)); return .55 * (sweep(f) + .5 * sweep(f * 2.76) + .25 * sweep(f * 5.4)) * env(t, .001, .11) + .5 * filt(N(t), 3000) * env(t, .001, .012)
    if k == "wind":
        t = T(d); lfo = 1 + .25 * np.sin(2 * np.pi * 2.3 * t) + .15 * np.sin(2 * np.pi * 5.1 * t); return fade((.5 * filt(N(t), 180, 900) + .22 * filt(N(t), 900, 3500)) * lfo * (.55 + .45 * t / d), .12, .22)
    if k == "grind":
        t = T(d); m = filt(N(t), None, 40); m = .6 + .6 * np.clip(m / m.std() * .5 + .5, 0, 1.5); x = .34 * filt(N(t), 1500, 6500) * m; wob = 1 + .012 * np.sin(2 * np.pi * 7 * t) + .02 * t / d
        for f in (1130, 1690, 2510, 3370): x += .055 * sweep(f * wob * (1 - .12 * t / d)) * m
        return fade(x + .25 * filt(N(t), 60, 240) * m, .03, .16)
    if k in ("thud", "clunk"):
        t = T(.7); b = 88 if k == "thud" else 150; return 1.2 * sweep(b * np.exp(-t * 7) + 40) * env(t, .003, .16) + .5 * filt(N(t), None, 700) * env(t, .001, .05) + (.25 * metal(t, 310, [1, 2.3, 3.9], [.1, .07, .05], rs) if k == "clunk" else 0)
    if k == "clank":
        t = T(1.3); return .55 * metal(t, 470, [1, 1.51, 2.67, 4.1, 5.9, 8.3], [.42, .33, .25, .16, .1, .06], rs) * env(t, .001, .5) + .7 * filt(N(t), 1200) * env(t, .001, .02) + .8 * sweep(150 * np.exp(-t * 12) + 48) * env(t, .002, .12)
    if k in ("whoosh", "swish"):
        L = .55 if k == "whoosh" else .26; t = T(L); p = t / L; x = N(t); out = np.zeros_like(t); H = len(t) // 24 + 1
        for i in range(24):                                   # moving band-pass
            f = 300 + 2600 * np.sin(np.pi * (i + .5) / 24) ** 1.5; seg = slice(i * H, min(len(t), (i + 1) * H)); out[seg] = filt(x, f * .7, f * 1.5)[seg]
        return .55 * filt(out, None, 6000) * np.sin(np.pi * p) ** 2
    if k == "tick":
        t = T(.5); f = 523.25 * 2 ** (PENTA[n % 10] / 12); return .5 * (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t / .03)) * env(t, .002, .12)
    if k == "creak":
        t = T(.6); f = 55 + 45 * np.sin(np.pi * t / .6) + 8 * np.sin(2 * np.pi * 9 * t); return .5 * filt(np.sign(sweep(f)) * (.5 + .5 * rs.random(len(t))), 300, 1900) * np.sin(np.pi * t / .6) ** 2
    if k == "riser":
        t = T(d); p = t / d; return fade((.25 * filt(N(t), 500, 4000) + .16 * sweep(180 * 2 ** (2 * p)) + .1 * sweep(270 * 2 ** (2 * p))) * p ** 2, .05, .05)
    if k == "spin":
        t = T(d); p = t / d; f = 38 + 210 * p ** 1.7; ph = np.cumsum(f) / SR; clicks = np.exp(-((ph % 1) * 14)); return fade((.30 * filt(clicks * N(t), 900, 5000) + .22 * np.sin(2 * np.pi * ph * 4) * .6 + .12 * np.sin(2 * np.pi * ph * 7) + .15 * filt(N(t), 200, 1200)) * (.35 + .65 * p), .1, .02)
    if k == "rumble":
        t = T(d); return fade(.9 * filt(N(t), 35, 130) + .12 * filt(N(t), 200, 700), .25, .3)
    if k == "hiss":
        t = T(.9); return .32 * filt(N(t), 2800, 9000) * env(t, .02, .26)
    if k == "hush":
        t = T(.7); return .3 * filt(N(t), 300, 2500) * np.exp(-t * 6)
    if k == "ding":
        t = T(1.6); o = np.zeros(len(t)); 
        for off, f in ((0, 1046.5), (.26, 830.6)):
            i = int(off * SR); u = t[:len(t) - i]; o[i:] += .34 * (np.sin(2 * np.pi * f * u) + .3 * np.sin(2 * np.pi * f * 2.76 * u) * np.exp(-u / .1)) * env(u, .002, .38)
        return o
    if k == "splash":
        t = T(.9); return .5 * filt(N(t), 500, 5000) * env(t, .01, .18) + .3 * filt(N(t), 150, 600) * env(t, .02, .22)
    if k == "motor":
        t = T(d); return fade(.2 * filt(np.sign(sweep(72 + 2 * np.sin(2 * np.pi * 3 * t))), None, 900) + .1 * filt(N(t), 200, 1500), .15, .2)
    if k == "zap":
        t = T(.35); return .4 * filt(np.sign(sweep(900 * np.exp(-t * 9) + 90)), 200, 6000) * env(t, .001, .1)
    if k == "pop":
        t = T(.18); return .7 * sweep(300 + 700 * np.exp(-t * 40)) * env(t, .002, .035)
    raise SystemExit(f"unknown sound '{k}'")

def music(dur, seed, rs):
    """Light, curious bed: plucked pattern, warm bass, soft pad. Key, chords and pattern change with every episode."""
    r = np.random.default_rng(seed); bpm = int(r.integers(100, 118)); beat = 60 / bpm; key = int(r.integers(-4, 4))
    prog = [[0, 8, 3, 10], [0, 5, 8, 7], [0, 3, 10, 5], [0, 10, 8, 10]][int(r.integers(4))]; qual = {0: (0, 3, 7), 5: (0, 3, 7), 7: (0, 3, 7), 8: (0, 4, 7), 3: (0, 4, 7), 10: (0, 4, 7)}
    L = int((dur + 2) * SR); pl, ba, pa, pc = (np.zeros(L) for _ in range(4)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    pat = r.permutation([0, 1, 2, 1, 3, 2, 1, 2]); vel = .6 + .4 * r.random(8)
    def put(buf, x, at):
        i = int(at * SR)
        if i < L: x = x[:L - i]; buf[i:i + len(x)] += x
    bars = int(dur / (4 * beat)) + 1
    for b in range(bars):
        root = prog[b % 4]; ch = [57 + key + root + q for q in qual[root]] + [69 + key + root]; t0 = b * 4 * beat; full = b >= 2
        t = T(4 * beat * 1.05)
        for m in ch[:3]:
            for det in (-.06, .07): put(pa, fade(filt(((t * hz(m + det)) % 1) - .5, None, 900), .5, .5) * .05, t0)
        for s in range(8):
            if s == 7 and b % 2: continue
            m = ch[pat[s] % 4] + 12; u = T(.5); put(pl, vel[s] * .16 * (np.sin(2 * np.pi * hz(m) * u) + .4 * np.sin(2 * np.pi * hz(m) * 3.98 * u) * np.exp(-u / .025)) * env(u, .002, .13), t0 + s * beat / 2)
        if full:
            for s, ln in ((0, 1.4), (1.5, .45), (2.5, 1.2)):
                u = T(ln * beat); f = hz(33 + key + root + (12 if root < 5 else 0)); put(ba, fade(np.tanh(1.6 * np.sin(2 * np.pi * f * u)), .01, .06) * .17, t0 + s * beat)
            for s in range(8): u = T(.06); put(pc, filt(rs.standard_normal(len(u)), 6500) * env(u, .001, .014) * (.05 if s % 2 else .028), t0 + s * beat / 2)
            for s in (0, 2): u = T(.22); put(pc, sweep(95 * np.exp(-u * 26) + 44) * env(u, .002, .07) * .30, t0 + s * beat)
    x = pl + ba + pa + pc; return x[:int(dur * SR)]

def verb(x, rs, wet=.12, d=.5):
    t = T(d); ir = rs.standard_normal((2, len(t))) * np.exp(-t / (d / 5)); ir = np.stack([filt(i, 250, 6500) for i in ir]); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
    return np.stack([x + wet * fftconvolve(x, i)[:len(x)] for i in ir])

def main(ep_dir):
    ep = json.load(open(f"{ep_dir}/episode.json")); out = f"out/{ep['id']}"; meta = json.load(open(f"{out}/cues.json")); dur = meta["dur"]; seed = zlib.crc32(ep["id"].encode()); rs = np.random.default_rng(seed)
    with wave.open(f"{out}/voice.wav") as f: v = np.frombuffer(f.readframes(f.getnframes()), "<i2") / 32768; vs = f.getframerate()
    v = resample_poly(v, SR // vs, 1); L = int(dur * SR); v = np.pad(v, (0, max(0, L - len(v))))[:L]
    v = filt(v, 75); v = v + .22 * filt(v, 3200, 8000); v /= np.abs(v).max()              # clearer consonants
    e = np.sqrt(np.maximum(filt(v ** 2, None, 9, 1), 1e-10)); g = np.clip(.16 / e, .5, 3.0) ** .7; g = filt(np.where(e > .012, g, 1), None, 14, 1)   # even out loud and soft words
    v = np.tanh(v * g * 1.9) * .86                                                        # gentle limiter
    fx = np.zeros(L + 3 * SR)
    for c in meta["cues"]:
        x = sfx(c, rs) * c.get("g", 1); i = max(0, int(c["t"] * SR)); fx[i:i + len(x)] += x[:len(fx) - i]
    fx = np.tanh(fx[:L] * .8); act = np.clip(np.sqrt(np.maximum(filt(v ** 2, None, 4, 1), 0)) / .08, 0, 1)
    m = music(dur, seed, rs) * (1 - .45 * act); m[:int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))
    V, F, M = np.stack([v, v]) * .88, verb(fx * (1 - .4 * act), rs, .16) * .46, verb(m, rs, .10) * .25
    # every word must sit clearly above the effects and music; dip the bed wherever it does not
    words = json.load(open(f"{out}/timeline.json"))["words"]; duck = np.ones(L); worst = 99; low = []
    for w in words:
        a, b = int(w["s"] * SR), min(L, int(w["e"] * SR)); pv, pb = (V[0, a:b] ** 2).mean(), ((F + M)[0, a:b] ** 2).mean(); snr = 10 * np.log10((pv + 1e-9) / (pb + 1e-9)); worst = min(worst, snr); low.append((round(float(snr)), w['w']))
        if snr < 9: duck[a:b] = np.minimum(duck[a:b], 10 ** ((snr - 9) / 20))
    duck = np.clip(filt(duck, None, 8, 1), .15, 1); mix = V + (F + M) * duck
    mix = np.tanh(mix * 1.05) / 1.05; mix /= max(1, np.abs(mix).max() / .97)
    with wave.open(f"{out}/mix.wav", "wb") as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix.T * 32767).astype("<i2").tobytes())
    rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
    print(f"sound ok: {len(meta['cues'])} effects | voice {rms(v*.88):.1f} dB, effects {rms(F):.1f} dB, music {rms(M):.1f} dB | quietest word was {worst:.0f} dB over the bed before auto-dip", sorted(low)[:6])
if __name__ == "__main__": main(sys.argv[1].rstrip("/"))

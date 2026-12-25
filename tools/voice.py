"""Voice desk: reads the script aloud with Kokoro (free, offline) and writes exact word timings.
usage: python tools/voice.py episodes/<id>      -> out/<id>/voice.wav + timeline.json"""
import json, os, re, sys, wave
import numpy as np
from kokoro_onnx import Kokoro

SR = 24000
MODELS = os.environ.get("STUDIO_MODELS", os.path.expanduser("~/models"))

def model():
    timed = f"{MODELS}/kokoro-timed.onnx"
    if not os.path.exists(timed):          # add a per-sound duration output to the stock model
        import onnx
        from onnx import helper, TensorProto
        m = onnx.load(f"{MODELS}/kokoro-v1.0.onnx")
        m.graph.node.append(helper.make_node("Cast", ["/encoder/Clip_output_0"], ["duration"], to=TensorProto.INT64))
        m.graph.output.append(helper.make_tensor_value_info("duration", TensorProto.INT64, None))
        onnx.save(m, timed)
    return Kokoro(timed, f"{MODELS}/voices-v1.0.bin")

LATE = 0.07      # the model reports sounds about this much after you actually hear them

def align(toks, words_ph):
    """Match n spoken groups to m >= n words by comparing their sounds; a group may hold several words ("of the")."""
    n, m, INF = len(toks), len(words_ph), 1e9
    cost = [[INF] * (m + 1) for _ in range(n + 1)]; prev = {}; cost[0][0] = 0
    for i in range(1, n + 1):
        g = toks[i - 1][2]
        for j in range(i, m + 1):
            for a in range(max(i - 1, j - 4), j):
                w = "".join(words_ph[a:j]); c = cost[i - 1][a] + abs(len(g) - len(w)) + sum(x != y for x, y in zip(g, w)) + .2 * (j - a - 1)
                if c < cost[i][j]: cost[i][j] = c; prev[i, j] = a
    if cost[n][m] >= INF: raise SystemExit("could not line the voice up with the script; rephrase the line")
    res, j = [], m
    for i in range(n, 0, -1):
        a = prev[i, j]; s, e, _ = toks[i - 1]; tot = sum(len(w) + 1 for w in words_ph[a:j]); part, x = [], s
        for q in range(a, j): y = x + (e - s) * (len(words_ph[q]) + 1) / tot; part.append([x, y]); x = y
        res = part + res; j = a
    return res

def main(ep_dir):
    ep = json.load(open(f"{ep_dir}/episode.json"))
    out = f"out/{ep['id']}"; os.makedirs(out, exist_ok=True)
    k = model()
    # Lines that belong to one sentence are read together, so the voice never resets mid-thought.
    groups, cur = [], []
    for ln in ep["lines"]:
        cur.append(ln)
        if re.search(r"[.!?]$", ln["text"]): groups.append(cur); cur = []
    if cur: groups.append(cur)

    audio, words, lines, t = [], [], [], ep.get("lead_in", 0.0)
    if t: audio.append(np.zeros(int(t * SR), np.float32))
    for g in groups:
        text = " ".join(l["text"] for l in g)
        if not re.search(r"[.!?]$", text): text += ","
        a, sr, spoken = k.create_timed(text, voice=ep["voice"], speed=ep.get("speed", 1.0), lang=ep.get("lang", "en-us"),
                                       trim=False, sentence_pause=0.0, clause_pause=0.0)
        a = a.astype(np.float32)
        # spoken = phonemes with times; split on spaces to get words
        toks, buf = [], None
        for p in spoken:
            ph, s, e = p.phoneme if hasattr(p, "phoneme") else p[0], p.start if hasattr(p, "start") else p[1], p.end if hasattr(p, "end") else p[2]
            if ph.strip() == "" or ph in ".,!?;:—…": 
                if ph.strip() == "" and buf: toks.append(buf); buf = None
                continue
            s, e = max(0, s - LATE), max(0, e - LATE); buf = [buf[0], e, buf[2] + ph] if buf else [s, e, ph]
        if buf: toks.append(buf)
        ws = text.rstrip(",").split() if text.endswith(",") and not g[-1]["text"].endswith(",") else text.split()
        toks = align(toks, [re.sub(r"[ .,!?;:]", "", k.tokenizer.phonemize(re.sub(r"[^\w'-]", "", w), ep.get("lang", "en-us"))) or "x" for w in ws]) if len(toks) != len(ws) else [t[:2] for t in toks]
        # trim silence at both ends, keep a natural gap after
        s0, e0 = max(0, toks[0][0] - 0.04), min(len(a) / SR, toks[-1][1] + 0.10)
        clip = a[int(s0 * SR):int(e0 * SR)].copy()
        f = min(240, len(clip) // 4); clip[:f] *= np.linspace(0, 1, f); clip[-f:] *= np.linspace(1, 0, f)
        i = 0
        for l in g:
            n = len(l["text"].split()); seg = toks[i:i + n]
            lines.append({"shot": l["shot"], "text": l["text"], "start": round(t + seg[0][0] - s0, 3), "end": round(t + seg[-1][1] - s0, 3)})
            for w, (a0, a1) in zip(l["text"].split(), seg):
                words.append({"w": w, "s": round(t + a0 - s0, 3), "e": round(t + a1 - s0, 3), "line": len(lines) - 1})
            i += n
        gap = g[-1].get("gap", ep.get("gap", 0.16))
        audio += [clip, np.zeros(int(gap * SR), np.float32)]; t += len(clip) / SR + gap
    x = np.concatenate(audio); x = x / np.abs(x).max() * 0.89
    with wave.open(f"{out}/voice.wav", "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype("<i2").tobytes())
    dur = round(len(x) / SR + ep.get("tail", 0.0), 3)
    json.dump({"id": ep["id"], "duration": dur, "lines": lines, "words": words}, open(f"{out}/timeline.json", "w"), indent=1)
    print(f"voice ok: {dur:.1f}s, {len(words)} words, {len(words)/dur*60:.0f} wpm")

if __name__ == "__main__": main(sys.argv[1].rstrip("/"))

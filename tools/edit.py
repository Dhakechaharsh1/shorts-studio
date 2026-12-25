"""Editor: big phrase captions, joins the shots, adds the sound, writes the finished Short + thumbnail frame.
usage: python tools/edit.py episodes/<id>   -> out/<id>/<id>.mp4"""
import glob, json, re, subprocess, sys
def ts(x): x = max(0, x); return f"{int(x//3600)}:{int(x%3600//60):02d}:{x%60:05.2f}"
def captions(ep, tl, path):
    W = tl["words"]; emph = {re.sub(r"\W", "", w.lower()) for w in ep.get("emphasis", [])}; chunks, phrase = [], []
    WEAK = {"a", "an", "the", "of", "to", "and", "in", "at", "on", "your", "so", "if", "but", "that", "from", "any", "is", "you", "its", "they", "it", "just", "be", "up"}
    def split(ph):                       # best way to cut a phrase: 2-4 words, no lonely words, never end on a weak word
        n = len(ph); best = [0] + [1e9] * n; cut = [0] * (n + 1)
        for j in range(1, n + 1):
            for i in range(max(0, j - 5), j):
                L = len(" ".join(x["w"] for x in ph[i:j])); c = best[i] + 1
                if L > 19: c += 50 * (j - i > 1) + (L - 19)
                if j - i == 1 and n > 1 and L < 8: c += 3
                if L < 9: c += .6
                if j < n and re.sub(r"\W", "", ph[j - 1]["w"].lower()) in WEAK: c += 1.5
                if c < best[j]: best[j] = c; cut[j] = i
        out, j = [], n
        while j: out.insert(0, ph[cut[j]:j]); j = cut[j]
        return out
    for i, w in enumerate(W):
        phrase.append(w)
        if i + 1 == len(W) or re.search(r"[.!?,:;]$", w["w"]) or W[i + 1]["line"] != w["line"]: chunks += split(phrase); phrase = []
    y = ep.get("caption_y", 400); size = ep.get("caption_size", 124); out = [f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,Nunito ExtraLight Black,{size},&H00FFFFFF,&H00FFFFFF,&H00141414,&H64000000,0,0,0,0,100,100,0,0,1,10.5,3,5,60,60,60,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""]
    for i, c in enumerate(chunks):
        s = c[0]["s"] - .03; nx = chunks[i + 1][0] if i + 1 < len(chunks) else None; e = min(nx["s"] - (.03 if nx["line"] == c[0]["line"] else .07), c[-1]["e"] + .45) if nx else tl["duration"]
        t = " ".join((r"{\c&H1C8AFF&}" + x["w"] + r"{\c&HFFFFFF&}") if re.sub(r"\W", "", x["w"].lower()) in emph else x["w"] for x in c); t = re.sub(r"[.,:;]+(?=(\{[^}]*\})?$)", "", t)
        n = len(" ".join(x["w"] for x in c)); fs = f"\\fs{int(size * 20 / n)}" if n > 20 else ""
        out.append(f"Dialogue: 0,{ts(s)},{ts(e)},Cap,,0,0,0,,{{\\pos(540,{y}){fs}\\fscx86\\fscy86\\t(0,70,\\fscx104\\fscy104)\\t(70,130,\\fscx100\\fscy100)}}{t}\n")
    open(path, "w").write("".join(out)); return len(chunks)
def loud(f):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
def master(o, run):
    """Set loudness to -14 LUFS and measure the finished AAC file, so the result is the same on every ffmpeg version."""
    gain, ceil = -14 - loud(f"{o}/mix.wav")[0], -2.0
    for _ in range(5):
        run("-i", f"{o}/mix.wav", "-af", f"volume={gain:.2f}dB,alimiter=limit={10 ** (ceil / 20):.4f}:attack=4:release=60:level=false,aresample=48000", "-c:a", "aac", "-b:a", "192k", f"{o}/sound.m4a")
        I, pk = loud(f"{o}/sound.m4a")
        if pk <= -.8 and abs(I + 14) <= .6: break
        if pk > -.8: ceil -= pk + 1.1
        gain += -14 - I
    print(f"master ok: {I} LUFS, peak {pk} dB")
def main(ep_dir):
    ep = json.load(open(f"{ep_dir}/episode.json")); o = f"out/{ep['id']}"; tl = json.load(open(f"{o}/timeline.json")); meta = json.load(open(f"{o}/cues.json"))
    n = captions(ep, tl, f"{o}/captions.ass"); shots = sorted(f for f in glob.glob(f"{o}/shots/*.mp4") if ".tmp." not in f); want = [f"{i:02d}-{s['id']}" for i, s in enumerate(meta["shots"])]; have = [f.split("/")[-1][:-4] for f in shots]
    if have != want: raise SystemExit(f"missing shots: {sorted(set(want) - set(have))}")
    open(f"{o}/list.txt", "w").write("".join(f"file 'shots/{h}.mp4'\n" for h in have)); run = lambda *a: subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *a], check=True)
    run("-f", "concat", "-safe", "0", "-i", f"{o}/list.txt", "-c", "copy", f"{o}/picture.mp4")
    master(o, run)
    run("-i", f"{o}/picture.mp4", "-i", f"{o}/sound.m4a", "-vf", f"ass={o}/captions.ass:fontsdir=assets/fonts", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-maxrate", "12M", "-bufsize", "18M", "-profile:v", "high", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "copy", "-movflags", "+faststart", "-shortest", f"{o}/{ep['id']}.mp4")
    print(f"edit ok: {n} captions -> {o}/{ep['id']}.mp4")
if __name__ == "__main__": main(sys.argv[1].rstrip("/"))

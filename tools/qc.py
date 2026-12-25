"""Quality inspector: nothing is published unless every check passes.   usage: python tools/qc.py episodes/<id>"""
import json, re, subprocess, sys
def sh(*a): r = subprocess.run(a, capture_output=True, text=True); return r.stdout + r.stderr
def main(ep_dir):
    ep = json.load(open(f"{ep_dir}/episode.json")); o = f"out/{ep['id']}"; f = f"{o}/{ep['id']}.mp4"; bad = []; tl = json.load(open(f"{o}/timeline.json"))
    p = json.loads(sh("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", f)); v = next(s for s in p["streams"] if s["codec_type"] == "video"); a = [s for s in p["streams"] if s["codec_type"] == "audio"]; d = float(p["format"]["duration"])
    def check(ok, msg): print(("  pass  " if ok else "  FAIL  ") + msg); bad.append(msg) if not ok else None
    check((v["width"], v["height"]) == (1080, 1920), f"size {v['width']}x{v['height']}"); check(v["r_frame_rate"] == "30/1", f"frame rate {v['r_frame_rate']}"); check(len(a) == 1, "has one sound track")
    check(20 <= d <= 90, f"length {d:.1f}s"); check(abs(d - tl["duration"]) < .15, "picture and voice are the same length")
    b = sh("ffmpeg", "-hide_banner", "-i", f, "-vf", "blackdetect=d=0.2:pix_th=0.06,freezedetect=n=0.0006:d=1.2", "-af", "silencedetect=n=-45dB:d=1.2,ebur128=peak=true", "-f", "null", "-")
    check("black_start" not in b, "no black gaps"); check("freeze_start" not in b, "picture never freezes" + (": " + ", ".join(re.findall(r"freeze_start: ([\d.]+)", b)) if "freeze_start" in b else "")); check("silence_start" not in b, "no dead air")
    I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", b)[-1]); pk = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", b)[-1]); check(-16 <= I <= -12.5, f"loudness {I} LUFS"); check(pk <= -.3, f"peak {pk} dB")
    wpm = len(tl["words"]) / tl["duration"] * 60; check(140 <= wpm <= 215, f"speaking pace {wpm:.0f} words a minute"); check(tl["lines"][0]["end"] <= 3.6, "the hook lands inside 3.6 seconds"); check(len(ep["title"]) <= 70, "title fits")
    check(len(ep.get("sources", [])) >= 2, f"{len(ep.get('sources', []))} fact sources listed")
    print("QC: " + ("PASSED" if not bad else f"BLOCKED ({len(bad)})")); sys.exit(1 if bad else 0)
if __name__ == "__main__": main(sys.argv[1].rstrip("/"))

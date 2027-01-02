"""Analyst: reads data/stats.json ({"<episode id>": {"views":..,"likes":..,"comments":..}}, copied from Buffer),
re-ranks the topic queue by what people actually watch, and writes data/lessons.md.   usage: python tools/learn.py"""
import datetime as dt, json, math, os
load = lambda p, d: json.load(open(p)) if os.path.exists(p) else d
box, st, topics = load("data/outbox.json", []), load("data/stats.json", {}), json.load(open("queue/topics.json")); now = dt.datetime.now(dt.timezone.utc); B = []
for b in box:
    if not b["live_at"] or b["id"] not in st: continue
    days = (now - dt.datetime.fromisoformat(b["live_at"])).total_seconds() / 86400
    if days > 0: s = st[b["id"]]; v = int(s.get("views") or 0); B.append({"id": b["id"], "title": b["title"], "category": b["category"], "days": days, "views": v, "per_day": round(v / max(.5, days), 1), "likes": int(s.get("likes") or 0), "comments": int(s.get("comments") or 0)})
B.sort(key=lambda b: -b["per_day"]); seen = [b for b in B if b["views"] >= 50]; mean = sum(math.log1p(b["per_day"]) for b in seen) / len(seen) if seen else 0; cat = {}
for b in seen: cat.setdefault(b["category"], []).append(math.log1p(b["per_day"]) - mean)
cat = {c: sum(v) / (len(v) + 3) for c, v in cat.items()}; made = {b["id"] for b in box}      # few videos = small effect
# The 20-video check: a hit is 3 times the normal (middle) video and at least 1,000 views. Videos younger than 3 days are not judged.
old = sorted((b for b in B if b["days"] >= 3), key=lambda b: b["days"])[:20]; mid = sorted(b["views"] for b in old)[len(old) // 2] if old else 0
is_hit = lambda b: b["views"] >= max(1000, 3 * mid); newest = sorted(B, key=lambda b: b["days"])[:5]; hits = [b for b in B if is_hit(b) and (b in old or b in newest)]; hot = {b["category"] for b in newest if is_hit(b)}      # hits come in streaks: push the same kind of topic for five videos
band = lambda a, z: sum(a <= b["views"] < z for b in old); R = []
if old and all(b["views"] < 50 for b in old): R.append(f"NOT SHOWN: all {len(old)} videos older than 3 days have under 50 views. YouTube is not showing them yet, so this says nothing about the ideas. Do not change the format because of it.")
elif old or hits:
    R.append(f"Normal video: {mid} views (middle of the last {len(old)})"); R.append("Hits (3x normal): " + (", ".join(f"{b['title']} ({b['views']})" for b in hits) or "none"))
    if band(500, 2000): R.append(f"Stuck near 1,000 views: {band(500, 2000)} of {len(old)}. People swipe away in the first second: make the opening picture stronger.")
    if band(20000, 50000): R.append(f"On the 30,000 hill: {band(20000, 50000)} of {len(old)}. Good videos: make more of this kind.")
    if hot: R.append("HIT: the next five episodes should share its kind of subject, opening and length. Hot now: " + ", ".join(sorted(hot)))
    elif not hits: R.append("SWITCH: 20 videos and no hit. Change the idea, do not post harder." if len(old) >= 20 else f"Too early to judge: {len(old)} of 20 videos.")
for t in topics:
    t["score"] = round(t["base"] + 4 * cat.get(t["category"], 0) + (2 if t["category"] in hot else 0), 2)
    if t.get("episode") in made: t["status"] = "done"
topics.sort(key=lambda t: ({"ready": 0, "done": 2}.get(t["status"], 1), -t["score"])); json.dump(topics, open("queue/topics.json", "w"), indent=1, ensure_ascii=False)
L = ["# What the numbers say", f"_{dt.date.today()} - {len(B)} videos measured_", ""]
if seen: L += ["Best: " + ", ".join(f"{b['title']} ({b['per_day']:.0f} views/day, {b['likes']} likes)" for b in B[:3]), "Weakest: " + ", ".join(f"{b['title']} ({b['per_day']:.0f} views/day)" for b in B[::-1][:3]), "Categories vs channel average: " + ", ".join(f"{c} {v:+.2f}" for c, v in sorted(cat.items(), key=lambda x: -x[1]))]
else: L.append("Not enough views yet. Topic order is the director's own ranking.")
L += [""] + R + ["", "Next in line: " + "; ".join(t["title"] for t in topics if t["status"] != "done")[:400]]; os.makedirs("data", exist_ok=True); open("data/lessons.md", "w").write("\n".join(L) + "\n"); print("\n".join(L))

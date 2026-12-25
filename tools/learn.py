"""Analyst: reads data/stats.json ({"<episode id>": {"views":..,"likes":..,"comments":..}}, copied from Buffer),
re-ranks the topic queue by what people actually watch, and writes data/lessons.md.   usage: python tools/learn.py"""
import datetime as dt, json, math, os
load = lambda p, d: json.load(open(p)) if os.path.exists(p) else d
box, st, topics = load("data/outbox.json", []), load("data/stats.json", {}), json.load(open("queue/topics.json")); now = dt.datetime.now(dt.timezone.utc); B = []
for b in box:
    if not b["live_at"] or b["id"] not in st: continue
    days = (now - dt.datetime.fromisoformat(b["live_at"])).total_seconds() / 86400
    if days > 0: s = st[b["id"]]; v = int(s.get("views") or 0); B.append({"id": b["id"], "title": b["title"], "category": b["category"], "views": v, "per_day": round(v / max(.5, days), 1), "likes": int(s.get("likes") or 0), "comments": int(s.get("comments") or 0)})
B.sort(key=lambda b: -b["per_day"]); seen = [b for b in B if b["views"] >= 50]; mean = sum(math.log1p(b["per_day"]) for b in seen) / len(seen) if seen else 0; cat = {}
for b in seen: cat.setdefault(b["category"], []).append(math.log1p(b["per_day"]) - mean)
cat = {c: sum(v) / (len(v) + 3) for c, v in cat.items()}; made = {b["id"] for b in box}      # few videos = small effect
for t in topics:
    t["score"] = round(t["base"] + 4 * cat.get(t["category"], 0), 2)
    if t.get("episode") in made: t["status"] = "done"
topics.sort(key=lambda t: ({"ready": 0, "done": 2}.get(t["status"], 1), -t["score"])); json.dump(topics, open("queue/topics.json", "w"), indent=1, ensure_ascii=False)
L = ["# What the numbers say", f"_{dt.date.today()} - {len(B)} videos measured_", ""]
if seen: L += ["Best: " + ", ".join(f"{b['title']} ({b['per_day']:.0f} views/day, {b['likes']} likes)" for b in B[:3]), "Weakest: " + ", ".join(f"{b['title']} ({b['per_day']:.0f} views/day)" for b in B[::-1][:3]), "Categories vs channel average: " + ", ".join(f"{c} {v:+.2f}" for c, v in sorted(cat.items(), key=lambda x: -x[1]))]
else: L.append("Not enough views yet. Topic order is the director's own ranking.")
L += ["", "Next in line: " + "; ".join(t["title"] for t in topics if t["status"] != "done")[:400]]; os.makedirs("data", exist_ok=True); open("data/lessons.md", "w").write("\n".join(L) + "\n"); print("\n".join(L))

"""How many episodes are finished but not live yet.   usage: python tools/stock.py"""
import datetime as dt, glob, json, os
box = {b["id"]: b for b in (json.load(open("data/outbox.json")) if os.path.exists("data/outbox.json") else [])}; now = dt.datetime.now(dt.timezone.utc)
live = {i for i, b in box.items() if b["live_at"] and dt.datetime.fromisoformat(b["live_at"]) <= now}
w = sorted(e["id"] for e in (json.load(open(f)) for f in glob.glob("episodes/*/episode.json")) if e["id"] not in live and e.get("status", "ready") == "ready" and os.path.exists(f"episodes/{e['id']}/scene.js"))
need = 2 + json.load(open("config.json"))["videos_per_day"]
print(f"{len(w)} waiting: {', '.join(w) or '-'}"); print("STOP: enough in stock, make no new episode tonight" if len(w) >= need else "GO: make the next episode")

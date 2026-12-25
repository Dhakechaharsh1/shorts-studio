"""How many finished episodes are waiting to go out.   usage: python tools/stock.py"""
import glob, json, os
done = {x["id"] for x in (json.load(open("data/published.json")) if os.path.exists("data/published.json") else [])}
w = sorted(e["id"] for e in (json.load(open(f)) for f in glob.glob("episodes/*/episode.json")) if e["id"] not in done and e.get("status", "ready") == "ready" and os.path.exists(f"episodes/{e['id']}/scene.js"))
need = 2 + json.load(open("config.json"))["videos_per_day"]
print(f"{len(w)} waiting: {', '.join(w) or '-'}"); print("STOP: enough in stock, make nothing tonight" if len(w) >= need else "GO: make the next episode")

"""Prints the next episodes to make today (finished scripts that are not published yet), best score first."""
import glob, json, os, sys
n = int(sys.argv[1]) if len(sys.argv) > 1 else json.load(open("config.json"))["videos_per_day"]
done = {x["id"] for x in (json.load(open("data/published.json")) if os.path.exists("data/published.json") else [])}; score = {t.get("episode"): t.get("score", t["base"]) for t in json.load(open("queue/topics.json"))}
eps = [e for e in (json.load(open(f)) for f in glob.glob("episodes/*/episode.json")) if e["id"] not in done and e.get("status", "ready") == "ready" and os.path.exists(f"episodes/{e['id']}/scene.js")]
print(" ".join(e["id"] for e in sorted(eps, key=lambda e: (-score.get(e["id"], 0), e["id"]))[:n]))

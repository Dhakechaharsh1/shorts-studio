"""Prints finished episodes that have no video yet.   usage: python tools/pick.py [how many]"""
import glob, json, os, sys
made = {b["id"] for b in (json.load(open("data/outbox.json")) if os.path.exists("data/outbox.json") else [])}
e = sorted(x["id"] for x in (json.load(open(f)) for f in glob.glob("episodes/*/episode.json")) if x["id"] not in made and x.get("status", "ready") == "ready" and os.path.exists(f"episodes/{x['id']}/scene.js"))
print(" ".join(e[:int(sys.argv[1]) if len(sys.argv) > 1 else 3]))

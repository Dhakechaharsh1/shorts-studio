"""Publisher's shelf: finished videos, their public link, and when each one goes live through Buffer.
  python tools/outbox.py add <id>                      after a video is made (run by GitHub)
  python tools/outbox.py next                          videos waiting to be scheduled + the free time slot for each (JSON)
  python tools/outbox.py mark <id> <buffer_post_id> <live_at>   after it was scheduled in Buffer"""
import datetime as dt, json, os, sys
from zoneinfo import ZoneInfo
P = "data/outbox.json"; CFG = json.load(open("config.json")); TZ = ZoneInfo(CFG["timezone"])
def load(): return json.load(open(P)) if os.path.exists(P) else []
def save(x): os.makedirs("data", exist_ok=True); json.dump(x, open(P, "w"), indent=1, ensure_ascii=False)
def text(ep):       # YouTube blocks links in descriptions on unverified channels, so sources are listed by name
    src = "; ".join(s["title"] for s in ep.get("sources", []))
    return f"{ep['description']}\n\nSources: {src}\n\n3D animation made with code. Narration is a synthetic voice.\n\n{' '.join(CFG['hashtags'])}"
GAP, LATEST = dt.timedelta(hours=24, minutes=3), dt.time(21, 0)      # Buffer's free plan sends 1 Short per 24 hours, so each post goes 3 minutes later than the last; past 21:00 it skips a day and starts again at the normal time
def slots(taken, n, now=None):
    now = now or dt.datetime.now(TZ); day = now.date(); out = []; times = sorted(CFG["publish_times"][:CFG["videos_per_day"]]); last = max((dt.datetime.fromisoformat(s) for s in taken), default=None)
    while len(out) < n:
        for t in times:
            h, m = map(int, t.split(":")); x = dt.datetime(day.year, day.month, day.day, h, m, tzinfo=TZ)
            if CFG["videos_per_day"] == 1 and last:
                e = (last.astimezone(dt.timezone.utc) + GAP).astimezone(TZ)
                if e > x:
                    if e.date() != day or e.time() > LATEST: continue
                    x = e
            s = x.isoformat()
            if x > now + dt.timedelta(minutes=30) and s not in taken and len(out) < n: out.append(s); last = x
        day += dt.timedelta(days=1)
    return out
def main(a):
    box = load(); by = {b["id"]: b for b in box}
    if a[0] == "add":
        ep = json.load(open(f"episodes/{a[1]}/episode.json")); repo = os.environ["GITHUB_REPOSITORY"]; e = by.get(a[1]) or {"id": a[1], "buffer_post_id": None, "live_at": None}
        e.update(title=ep["title"], category=ep["category"], text=text(ep), youtube_category_id=CFG["category_id"], url=f"https://github.com/{repo}/releases/download/{a[1]}/{a[1]}.mp4", made_at=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"))
        if a[1] not in by: box.append(e)
        save(box); print("on the shelf:", a[1])
    elif a[0] == "next":
        w = [b for b in box if not b["buffer_post_id"]]; s = slots({b["live_at"] for b in box if b["live_at"]}, len(w)); print(json.dumps([{**b, "live_at": t} for b, t in zip(w, s)], indent=1, ensure_ascii=False))
    elif a[0] == "mark":
        dt.datetime.fromisoformat(a[3]); by[a[1]].update(buffer_post_id=a[2], live_at=a[3]); save(box); print("scheduled:", a[1], a[3])
if __name__ == "__main__": main(sys.argv[1:])

"""Publisher, Analyst and Trend Scout. Uses only the YouTube API (free quota) - no AI credits.
  python tools/youtube.py publish episodes/<id> [--slot 0]   upload, scheduled for the next free publish time
  python tools/youtube.py learn                               read results, re-rank the topic queue, write data/lessons.md
  python tools/youtube.py scout                               what explainers are taking off this week -> data/trends.json
Needs YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN in the environment (GitHub secrets)."""
import datetime as dt, json, os, re, sys, urllib.error, urllib.parse, urllib.request
from zoneinfo import ZoneInfo
API = "https://www.googleapis.com/youtube/v3"; CFG = json.load(open("config.json"))
def load(p, d): return json.load(open(p)) if os.path.exists(p) else d
def save(p, x): os.makedirs("data", exist_ok=True); json.dump(x, open(p, "w"), indent=1, ensure_ascii=False)
def call(url, data=None, headers=None, method=None, raw=False):
    r = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(r, timeout=900) as x: b = x.read(); return (x.headers, b) if raw else json.loads(b or b"{}")
    except urllib.error.HTTPError as e: raise SystemExit(f"YouTube said {e.code}: {e.read().decode()[:600]}")
def auth():
    miss = [k for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN") if not os.environ.get(k)]
    if miss: raise SystemExit("YouTube is not connected yet (missing " + ", ".join(miss) + ")")
    q = urllib.parse.urlencode({"client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"], "refresh_token": os.environ["YT_REFRESH_TOKEN"], "grant_type": "refresh_token"}).encode()
    return {"Authorization": "Bearer " + call("https://oauth2.googleapis.com/token", q)["access_token"]}
def get(path, H, base=API, **q): return call(f"{base}/{path}?{urllib.parse.urlencode(q)}", headers=H)

def right_channel(H):
    """Stop if the keys belong to any channel other than the one in config.json."""
    items = get("channels", H, part="snippet", mine="true").get("items", []); have = items[0]["snippet"].get("customUrl", "") if items else "(no channel)"
    if have.lower().lstrip("@") != CFG["channel"].lower().lstrip("@"): raise SystemExit(f"STOPPED: these keys are for {have}, but config.json says {CFG['channel']}. Nothing was uploaded. Make a new refresh token and pick the right channel.")
    print("channel ok:", have)
def next_slot(slot):
    tz = ZoneInfo(CFG["timezone"]); h, m = map(int, CFG["publish_times"][slot % len(CFG["publish_times"])].split(":")); now = dt.datetime.now(tz); t = now.replace(hour=h, minute=m, second=0, microsecond=0)
    if t < now + dt.timedelta(minutes=20): t += dt.timedelta(days=1)
    return t.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
def body(ep, privacy, at):
    src = "\n".join(f"- {s['title']}: {s['url']}" for s in ep.get("sources", [])); tags = " ".join(CFG["hashtags"])
    desc = f"{ep['description']}\n\nSources:\n{src}\n\n3D animation made with code. Narration is a synthetic voice.\n\n{tags}"
    st = {"privacyStatus": "private" if at else privacy, "selfDeclaredMadeForKids": False, "embeddable": True}
    if at: st["publishAt"] = at
    return {"snippet": {"title": ep["title"], "description": desc[:4900], "tags": ep.get("tags", [])[:15], "categoryId": CFG["category_id"], "defaultLanguage": "en", "defaultAudioLanguage": "en"}, "status": st, "paidProductPlacementDetails": {"hasPaidProductPlacement": False}}
def publish(ep_dir, slot=0, privacy=None):
    ep = json.load(open(f"{ep_dir}/episode.json")); log = load("data/published.json", [])
    if any(x["id"] == ep["id"] for x in log): print("already published:", ep["id"]); return
    H = auth(); right_channel(H); f = f"out/{ep['id']}/{ep['id']}.mp4"; privacy = privacy or CFG["privacy"]; at = next_slot(slot) if privacy == "public" else None; size = os.path.getsize(f)
    B = json.dumps(body(ep, privacy, at)).encode(); h, _ = call("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status,paidProductPlacementDetails", B, {**H, "Content-Type": "application/json", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)}, "POST", raw=True)
    r = json.loads(call(h["Location"], open(f, "rb").read(), {**H, "Content-Type": "video/mp4"}, "PUT", raw=True)[1])
    if privacy != "public": print(f"test upload ({privacy}): https://youtube.com/shorts/{r['id']} - not counted as published, delete it in YouTube Studio when done"); return
    log.append({"id": ep["id"], "video": r["id"], "title": ep["title"], "category": ep["category"], "live_at": at, "privacy": privacy, "uploaded": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")}); save("data/published.json", log); print(f"uploaded https://youtube.com/shorts/{r['id']}  ({'goes live ' + at if at else privacy})")

STOP = set("how does do a an the what happens if when is are to of in on it its and why your you with can shorts short animation explained works work".split())
key = lambda s: {w for w in re.findall(r"[a-z]{3,}", s.lower()) if w not in STOP}
def learn():
    log = load("data/published.json", []); topics = json.load(open("queue/topics.json")); trends = load("data/trends.json", []); board = []
    if log:
        H = auth(); ids = [x["video"] for x in log][-50:]; st = {v["id"]: v["statistics"] for v in get("videos", H, part="statistics", id=",".join(ids))["items"]}
        try: rows = get("reports", H, base="https://youtubeanalytics.googleapis.com/v2", ids="channel==MINE", startDate="2026-01-01", endDate=dt.date.today().isoformat(), metrics="views,averageViewPercentage,subscribersGained,shares", dimensions="video", filters="video==" + ",".join(ids)).get("rows", [])
        except SystemExit as e: print("analytics not available yet:", str(e)[:120]); rows = []
        an = {r[0]: r[1:] for r in rows}
        for x in log:
            if x["video"] not in st: continue
            s = st[x["video"]]; live = dt.datetime.fromisoformat((x["live_at"] or x["uploaded"]).replace("Z", "+00:00")); days = max(.5, (dt.datetime.now(dt.timezone.utc) - live).total_seconds() / 86400); v = int(s.get("viewCount", 0)); a = an.get(x["video"])
            board.append({**x, "views": v, "views_per_day": round(v / days, 1), "like_rate": round(int(s.get("likeCount", 0)) / max(v, 1), 4), "comments": int(s.get("commentCount", 0)), "watched_pct": a and round(a[1], 1), "subs": a and a[2], "shares": a and a[3]})
    save("data/scoreboard.json", sorted(board, key=lambda b: -b["views_per_day"]))
    # how each category does against the channel average, pulled toward 0 while there are few videos
    import math
    seen = [b for b in board if b["views"] >= 50]; mean = sum(math.log1p(b["views_per_day"]) for b in seen) / len(seen) if seen else 0; cat = {}
    for b in seen: cat.setdefault(b["category"], []).append(math.log1p(b["views_per_day"]) - mean)
    cat = {c: sum(v) / (len(v) + 3) for c, v in cat.items()}; hot = [key(t["title"]) for t in trends]
    out_ = {x["id"] for x in log}
    for t in topics: t["status"] = "done" if t.get("episode") in out_ else t["status"]
    for t in topics: t["score"] = round(t["base"] + 4 * cat.get(t["category"], 0) + min(2, .7 * sum(len(key(t["title"]) & h) > 0 for h in hot)), 2)
    topics.sort(key=lambda t: ({"ready": 0, "done": 2}.get(t["status"], 1), -t["score"])); json.dump(topics, open("queue/topics.json", "w"), indent=1, ensure_ascii=False)
    L = ["# What the numbers say", f"_{dt.date.today()} - {len(board)} videos measured_", ""]
    if seen:
        w = [b for b in seen if b["watched_pct"]]; L += ["Best: " + ", ".join(f"{b['title']} ({b['views_per_day']:.0f} views/day)" for b in sorted(seen, key=lambda b: -b["views_per_day"])[:3]), "Weakest: " + ", ".join(f"{b['title']} ({b['views_per_day']:.0f} views/day)" for b in sorted(seen, key=lambda b: b["views_per_day"])[:3])]
        if w: L.append("Watched longest: " + ", ".join(f"{b['title']} ({b['watched_pct']}%)" for b in sorted(w, key=lambda b: -b["watched_pct"])[:3]))
        L.append("Categories vs channel average: " + ", ".join(f"{c} {v:+.2f}" for c, v in sorted(cat.items(), key=lambda x: -x[1])))
    else: L.append("Not enough views yet. Topic order is the director's own ranking.")
    L += ["", "Next in line: " + "; ".join(t["title"] for t in topics if t["status"] != "done")[:400]]; os.makedirs("data", exist_ok=True); open("data/lessons.md", "w").write("\n".join(L) + "\n"); print("\n".join(L))
def scout():
    H = auth(); after = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=10)).strftime("%Y-%m-%dT00:00:00Z"); found = {}
    for q in ("how does it work 3d animation", "how things work engineering shorts", "what happens if explained animation"):
        for i in get("search", H, part="snippet", q=q, type="video", videoDuration="short", order="viewCount", publishedAfter=after, maxResults=25, relevanceLanguage="en")["items"]: found[i["id"]["videoId"]] = i["snippet"]["title"]
    ids = list(found)[:50]; out = [{"title": found[v["id"]], "views": int(v["statistics"].get("viewCount", 0))} for v in get("videos", H, part="statistics", id=",".join(ids))["items"]]; out.sort(key=lambda x: -x["views"]); save("data/trends.json", out[:30]); print(f"{len(out)} trending explainers; top: {out[0]['title'] if out else '-'}")
if __name__ == "__main__":
    a = sys.argv[1:]; opt = lambda k, d=None: a[a.index("--" + k) + 1] if "--" + k in a else d
    {"publish": lambda: publish(a[1].rstrip("/"), int(opt("slot", 0)), opt("privacy")), "learn": learn, "scout": scout}[a[0]]()
